import { addBrand } from "./brand.js";
import { INSTANT_OIDS, buildDecoders, tagArrayCol } from "./decode.js";
import { Parser, parseCommandComplete } from "./protocol.js";
import { encodeJsonParams, setTransactionSnapshotSql } from "./encode.js";
import { PgError, parseErrorFields } from "./errors.js";
import { RowMappers } from "./mapper.js";
import { mergeUnknownCols, resolveParamTypes, shapeTextCols } from "./spec.js";
import "./buffer-polyfill.js";
//#region src/http.ts
const TX_SQL = /^\s*(begin|start\s+transaction|commit|end|rollback(?!\s+to\b)|abort|prepare\s+transaction)\b/i;
const FNV_PRIME = 1099511628211n;
const FNV_MASK = 18446744073709551615n;
function fnv1a64(b) {
	let h = 14695981039346656037n;
	for (let i = 0; i < b.length; i++) {
		h ^= BigInt(b[i]);
		h = h * FNV_PRIME & FNV_MASK;
	}
	return h.toString(16).padStart(16, "0");
}
var HttpClient = class {
	cfg;
	fetchImpl;
	decoders;
	rowMappers;
	sendDesc;
	descCache = /* @__PURE__ */ new Map();
	constructor(config) {
		if (!config.url) throw new Error("@drizzle-team/postgres/http: config.url (the gateway /query endpoint) is required");
		this.cfg = config;
		const f = config.fetch ?? globalThis.fetch;
		if (!f) throw new Error("@drizzle-team/postgres/http: no fetch available — pass { fetch }");
		this.fetchImpl = f;
		this.decoders = buildDecoders(config.types, config.jsonBigints);
		this.rowMappers = new RowMappers(config.decode, this.decoders);
		this.sendDesc = config.desc !== false;
	}
	async headers() {
		const h = {
			"Content-Type": "application/json",
			Accept: "application/vnd.minipg.pgwire"
		};
		const t = typeof this.cfg.token === "function" ? await this.cfg.token() : this.cfg.token;
		if (t) h["Authorization"] = "Bearer " + t;
		return h;
	}
	/** Combine a per-query `timeout` with the caller's `signal`. NOT AbortSignal.any: that is Node 20.3+
	*  while this package supports Node >= 18, where it is undefined and passing both would throw. The
	*  driver's own expiry aborts with a tagged error so callers can tell it from an external abort. */
	signalFor(o) {
		if (o.timeout == null) return o.signal;
		if (!o.signal) return AbortSignal.timeout(o.timeout);
		const ac = new AbortController();
		const sig = o.signal;
		if (sig.aborted) ac.abort(sig.reason);
		else sig.addEventListener("abort", () => ac.abort(sig.reason), { once: true });
		setTimeout(() => ac.abort(Object.assign(/* @__PURE__ */ new Error(`query timed out after ${o.timeout}ms`), { code: "QUERY_TIMEOUT" })), o.timeout);
		return ac.signal;
	}
	async post(body, opts) {
		const res = await this.fetchImpl(this.cfg.url, {
			method: "POST",
			headers: await this.headers(),
			body: JSON.stringify(body),
			signal: this.signalFor(opts)
		});
		const ct = res.headers.get("content-type") ?? "";
		if (!ct.includes("vnd.minipg.pgwire")) throw new Error(`@drizzle-team/postgres/http: unexpected response content-type ${JSON.stringify(ct || "(none)")} — expected application/vnd.minipg.pgwire (is the url the gateway's /query endpoint?)`);
		const buf = Buffer.from(await res.arrayBuffer());
		const msgs = new Parser().push(buf);
		if (!res.ok) {
			const e = msgs.find((m) => m.type === "E");
			throw e ? new PgError(parseErrorFields(e.body)) : /* @__PURE__ */ new Error(`@drizzle-team/postgres/http: HTTP ${res.status} ${res.statusText}`);
		}
		return msgs;
	}
	split(msgs, sqls) {
		const results = [];
		let cur = {
			fields: null,
			desc: null,
			rows: [],
			command: null,
			rowCount: null,
			error: null
		};
		let trailing = null;
		const push = () => {
			results.push(cur);
			cur = {
				fields: null,
				desc: null,
				rows: [],
				command: null,
				rowCount: null,
				error: null
			};
		};
		for (const m of msgs) switch (m.type) {
			case "T": {
				cur.fields = this.rowMappers.fieldsFor(m.body);
				cur.desc = m.body;
				const i = results.length;
				if (i < sqls.length && !this.descCache.get(sqls[i])?.desc.equals(m.body)) this.descCache.set(sqls[i], {
					hash: fnv1a64(Buffer.from(m.body.buffer, m.body.byteOffset - 5, m.body.length + 5)),
					fields: cur.fields,
					desc: Buffer.from(m.body)
				});
				break;
			}
			case "D":
				cur.rows.push(m.body);
				break;
			case "C":
				parseCommandComplete(m.body, cur);
				push();
				break;
			case "I":
				push();
				break;
			case "E": {
				const err = new PgError(parseErrorFields(m.body));
				if (results.length >= sqls.length) trailing = err;
				else {
					cur.error = err;
					push();
				}
				break;
			}
			case "n":
			case "s": break;
			case "R":
			case "K":
			case "S":
			case "Z": throw new Error(`@drizzle-team/postgres/http: connection-level frame '${m.type}' in the response — the gateway must never forward it; refusing to parse`);
		}
		return {
			results,
			trailing
		};
	}
	planCols(fields, shape) {
		return this.resolveCols(shape ? mergeUnknownCols(shapeTextCols(shape), fields, (f) => f.dataTypeOid) : fields.map((f) => ({
			name: f.name,
			oid: f.dataTypeOid
		})));
	}
	resolveCols(cols) {
		const temporal = this.cfg.temporal ?? "date";
		const int8 = this.cfg.int8 ?? "bigint";
		return cols.map((c0) => {
			const c = tagArrayCol(c0);
			if (temporal === "string") {
				if (!c.js && !c.json && INSTANT_OIDS.has(c.oid)) return {
					...c,
					js: "string",
					format: "text"
				};
				if (c.array && !c.array.js && INSTANT_OIDS.has(c.array.elem)) return {
					...c,
					array: {
						...c.array,
						js: "string"
					}
				};
			}
			if (int8 !== "bigint" && !c.js && !c.json) {
				if (c.oid === 20) return {
					...c,
					js: int8
				};
				if (c.array && c.array.elem === 20 && !c.array.js) return {
					...c,
					array: {
						...c.array,
						js: int8
					}
				};
			}
			return c;
		});
	}
	mapperFor(fields, desc, shape, mode) {
		if (shape) {
			const plan = this.rowMappers.plan(shape, () => this.resolveCols(shapeTextCols(shape)));
			if (!plan.deferred) return {
				mapper: this.rowMappers.planMapper(plan, mode),
				columns: plan.cols.map((c) => c.name)
			};
		} else if (desc !== null) return {
			mapper: this.rowMappers.forDesc(desc, false, mode, () => this.planCols(fields, void 0)),
			columns: fields.map((f) => f.name)
		};
		const cols = this.planCols(fields, shape);
		return {
			mapper: this.rowMappers.forCols(cols, mode),
			columns: cols.map((c) => c.name)
		};
	}
	decode(r, sql, mode, shape) {
		if (r.error) throw r.error;
		const m = mode ?? (shape ? "object" : "array");
		const cached = r.fields ? void 0 : this.descCache.get(sql);
		const fields = r.fields ?? cached?.fields ?? null;
		if (!fields) {
			if (r.rows.length > 0) throw new Error("@drizzle-team/postgres/http: rows arrived with no RowDescription and no cached descriptor — desc elision desync (the gateway omitted T for a statement this client never saw)");
			return {
				rows: [],
				columns: [],
				rowCount: r.rowCount,
				command: r.command
			};
		}
		if (m === "array" || m === "object") {
			const { mapper, columns } = this.mapperFor(fields, r.desc ?? cached?.desc ?? null, shape, m);
			return {
				rows: r.rows.map((b) => mapper(b)),
				columns,
				rowCount: r.rowCount,
				command: r.command
			};
		}
		const cols = this.planCols(fields, shape);
		return {
			rows: r.rows.map((b) => m === "buffer" ? parseDataRowCells(b) : Buffer.from(b)),
			columns: cols.map((c) => c.name),
			rowCount: r.rowCount,
			command: r.command
		};
	}
	guard(sql) {
		const tx = TX_SQL.exec(sql);
		if (tx) throw new Error(`@drizzle-team/postgres/http: "${tx[1].toUpperCase()}" is transaction control — the GATEWAY owns the transaction boundary; use batch([...], { isolation }) for atomicity`);
		if (this.cfg.token == null) return;
	}
	checkTypes(types, nParams, sql) {
		if (!types) return void 0;
		const oids = resolveParamTypes(types);
		if (types.length !== nParams) throw new Error(`@drizzle-team/postgres/http: ${nParams} param value(s) but ${types.length} type(s) declared for ${JSON.stringify(sql.slice(0, 40))}`);
		return oids;
	}
	async query(sql, params = [], opts = {}) {
		this.guard(sql);
		const oids = this.checkTypes(opts.types, params.length, sql);
		const body = {
			sql,
			params: encodeJsonParams(params, oids)
		};
		if (opts.types) body.types = opts.types;
		const cached = this.sendDesc ? this.descCache.get(sql) : void 0;
		if (cached) body.desc = cached.hash;
		const { results, trailing } = this.split(await this.post(body, opts), [sql]);
		if (trailing) throw trailing;
		if (results.length !== 1) throw new Error(`@drizzle-team/postgres/http: expected 1 result, got ${results.length} — refusing to mis-attribute`);
		return this.decode(results[0], sql, opts.mode, opts.shape);
	}
	/** Atomic batch: BEGIN…COMMIT on one gateway connection. Any failure — including one that fires AT
	*  COMMIT (deferred constraint, serializable 40001) — rejects the whole call with the FIRST error;
	*  every result set is discarded (they describe undone work). */
	async batch(queries, opts = {}) {
		const oids = queries.map((q) => {
			this.guard(q.sql);
			return this.checkTypes(q.types, (q.params ?? []).length, q.sql);
		});
		const head = opts.snapshot != null ? [{
			sql: setTransactionSnapshotSql(opts.snapshot),
			params: []
		}] : [];
		const body = {
			mode: "batch",
			queries: [...head, ...queries.map((q, i) => ({
				sql: q.sql,
				params: encodeJsonParams(q.params ?? [], oids[i]),
				...q.types ? { types: q.types } : {}
			}))]
		};
		if (opts.isolation) body.isolation = opts.isolation;
		if (opts.readOnly != null) body.readOnly = opts.readOnly;
		if (opts.deferrable != null) body.deferrable = opts.deferrable;
		const sqls = [...head.map((q) => q.sql), ...queries.map((q) => q.sql)];
		const split = this.split(await this.post(body, opts), sqls);
		const { trailing } = split;
		const results = split.results.slice(head.length);
		const headError = split.results.slice(0, head.length).find((r) => r.error)?.error;
		if (headError) throw headError;
		const failedQueryIndex = results.findIndex((r) => r.error);
		if (failedQueryIndex !== -1) {
			const err = results[failedQueryIndex].error;
			err.failedQueryIndex = failedQueryIndex;
			throw err;
		}
		if (trailing) throw trailing;
		if (results.length !== queries.length) throw new Error(`@drizzle-team/postgres/http: ${queries.length} statements but ${results.length} results — refusing to mis-attribute`);
		return results.map((r, i) => this.decode(r, queries[i].sql, queries[i].mode, queries[i].shape));
	}
	/** Pipelined, NO transaction: each statement autocommits, so statement i can fail while the others
	*  committed. Never rejects for a statement error: returns one `Promise.allSettled`-style outcome per
	*  statement, in input order — the same shape as `parallel()`. */
	async pipeline(queries, opts = {}) {
		const oids = queries.map((q) => {
			this.guard(q.sql);
			return this.checkTypes(q.types, (q.params ?? []).length, q.sql);
		});
		const body = {
			mode: "pipeline",
			queries: queries.map((q, i) => ({
				sql: q.sql,
				params: encodeJsonParams(q.params ?? [], oids[i]),
				...q.types ? { types: q.types } : {}
			}))
		};
		const { results, trailing } = this.split(await this.post(body, opts), queries.map((q) => q.sql));
		if (trailing) throw trailing;
		if (results.length !== queries.length) throw new Error(`@drizzle-team/postgres/http: ${queries.length} statements but ${results.length} results — refusing to mis-attribute`);
		return results.map((r, i) => {
			if (r.error) return {
				status: "rejected",
				reason: r.error
			};
			try {
				return {
					status: "fulfilled",
					value: this.decode(r, queries[i].sql, queries[i].mode, queries[i].shape)
				};
			} catch (e) {
				return {
					status: "rejected",
					reason: e
				};
			}
		});
	}
	/** Concurrent, NO transaction: each statement is its OWN request (and autocommit), all in flight at
	*  once. Never rejects for a statement error: waits for every request and returns one
	*  `Promise.allSettled`-style outcome per statement, in input order. */
	parallel(queries, opts = {}) {
		return Promise.allSettled(queries.map((q) => this.query(q.sql, q.params ?? [], {
			mode: q.mode,
			shape: q.shape,
			types: q.types,
			timeout: opts.timeout,
			signal: opts.signal
		})));
	}
	/** No-op — HTTP holds no connection. Present for API symmetry. */
	async end() {}
};
addBrand(HttpClient, "HttpClient");
function parseDataRowCells(b) {
	const n = b.readUInt16BE(0);
	const out = new Array(n);
	let off = 2;
	for (let i = 0; i < n; i++) {
		const len = b.readInt32BE(off);
		off += 4;
		if (len === -1) out[i] = null;
		else {
			out[i] = Buffer.from(b.subarray(off, off + len));
			off += len;
		}
	}
	return out;
}
/** Create a gateway client. HTTP is connectionless — there is no pool to manage, so the factory
*  is just `client()`. */
function client(config) {
	return new HttpClient(config);
}
//#endregion
export { HttpClient, PgError, client };
