import { addBrand } from "./brand.js";
import { INSTANT_OIDS, buildDecoders, defaultDecoders, tagArrayCol } from "./decode.js";
import { parseDataRow } from "./protocol.js";
import { encodeJsonParams, setTransactionSnapshotSql } from "./encode.js";
import { PgError } from "./errors.js";
import { RowArena, RowMappers, SeenBytes } from "./mapper.js";
import { mergeUnknownCols, shapeTextCols } from "./spec.js";
import { resolveUrl } from "./url.js";
//#region src/neon-http.ts
const ISO_HEADER = {
	serializable: "Serializable",
	"repeatable read": "RepeatableRead",
	"read committed": "ReadCommitted",
	"read uncommitted": "ReadUncommitted"
};
function defaultEndpoint(host, jwt) {
	return `https://${host.replace(/^[^.]+\./, jwt ? "apiauth." : "api.")}/sql`;
}
function buildConnString(r) {
	const u = encodeURIComponent(r.user ?? "postgres");
	const p = r.password != null && r.password !== "" ? ":" + encodeURIComponent(r.password) : "";
	const port = r.port ? ":" + r.port : "";
	return `postgresql://${u}${p}@${r.host}${port}/${encodeURIComponent(r.database ?? r.user ?? "postgres")}`;
}
let scanEscaped = false;
function scanString(buf, i) {
	scanEscaped = false;
	i++;
	for (; i < buf.length; i++) {
		const c = buf[i];
		if (c === 92) {
			scanEscaped = true;
			i += buf[i + 1] === 117 ? 5 : 1;
			continue;
		}
		if (c === 34) return i + 1;
	}
	return i;
}
function endOfValue(buf, i) {
	const c = buf[i];
	if (c === 34) return scanString(buf, i);
	if (c === 123 || c === 91) {
		const open = c, close = c === 123 ? 125 : 93;
		let depth = 0;
		for (; i < buf.length; i++) {
			const d = buf[i];
			if (d === 34) {
				i = scanString(buf, i) - 1;
				continue;
			} else if (d === open) depth++;
			else if (d === close) {
				if (--depth === 0) return i + 1;
			}
		}
		return i;
	}
	for (; i < buf.length; i++) {
		const d = buf[i];
		if (d === 44 || d === 125 || d === 93 || d <= 32) return i;
	}
	return i;
}
function skipWs(buf, i) {
	while (i < buf.length) {
		const c = buf[i];
		if (c === 32 || c === 9 || c === 10 || c === 13) i++;
		else break;
	}
	return i;
}
const TX_SQL = /^\s*(begin|start\s+transaction|commit|end|rollback(?!\s+to\b)|abort|prepare\s+transaction)\b/i;
const FKEY = Buffer.from("\"fields\":");
const RKEY = Buffer.from("\"rows\":");
function strField(buf, key, from) {
	const i = buf.indexOf(key, from);
	if (i < 0) return null;
	const j = skipWs(buf, i + key.length);
	if (buf[j] !== 34) return null;
	return JSON.parse(buf.toString("utf8", j, scanString(buf, j)));
}
function numField(buf, key, from) {
	const i = buf.indexOf(key, from);
	if (i < 0) return null;
	let j = skipWs(buf, i + key.length), e = j;
	while (e < buf.length) {
		const c = buf[e];
		if (c === 44 || c === 125 || c <= 32) break;
		e++;
	}
	const s = buf.toString("latin1", j, e);
	return s === "null" ? null : Number(s);
}
var NeonHttpClient = class {
	endpoint;
	connString;
	authToken;
	fetchImpl;
	temporal;
	decoders;
	rowMappers;
	seenFields = {
		array: new SeenBytes(),
		object: new SeenBytes()
	};
	/** For API symmetry with the wire driver — an HTTP client is always "ready" (no socket). */
	get state() {
		return "ready";
	}
	constructor(config = {}) {
		const c = typeof config === "string" ? { url: config } : config;
		const r = resolveUrl(c);
		const host = r.host ?? process.env.PGHOST;
		if (!host) throw new Error("@drizzle-team/postgres/neon-http: no host — pass a Neon connection string (url) or { host }");
		this.connString = c.url ?? buildConnString(r);
		this.endpoint = typeof c.fetchEndpoint === "function" ? c.fetchEndpoint(host, r.port ?? 5432) : c.fetchEndpoint ?? defaultEndpoint(host, !!c.authToken);
		this.authToken = c.authToken;
		const f = c.fetch ?? globalThis.fetch;
		if (!f) throw new Error("@drizzle-team/postgres/neon-http: no fetch available — pass { fetch } (global fetch exists on Node ≥18, Bun, Deno, CF, browsers)");
		this.fetchImpl = f;
		this.temporal = c.temporal ?? "date";
		this.decoders = buildDecoders(c.types, c.jsonBigints);
		this.rowMappers = new RowMappers(c.decode, this.decoders);
	}
	async headers() {
		const h = {
			"Content-Type": "application/json",
			"Neon-Connection-String": this.connString,
			"Neon-Raw-Text-Output": "true",
			"Neon-Array-Mode": "true"
		};
		if (this.authToken) {
			const t = typeof this.authToken === "function" ? await this.authToken() : this.authToken;
			if (t) h["Authorization"] = "Bearer " + t;
		}
		return h;
	}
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
	async post(body, headers, signal) {
		const res = await this.fetchImpl(this.endpoint, {
			method: "POST",
			headers,
			body: JSON.stringify(body),
			signal
		});
		if (!res.ok) {
			let parsed;
			try {
				parsed = await res.json();
			} catch {}
			const e = parsed;
			if (e && (e.message || e.code)) throw new PgError(e);
			throw new Error(`@drizzle-team/postgres/neon-http: HTTP ${res.status} ${res.statusText}${parsed ? " — " + JSON.stringify(parsed) : ""}`);
		}
		return res;
	}
	planCols(fields, shape) {
		return this.resolveCols(shape ? mergeUnknownCols(shapeTextCols(shape), fields, (f) => f.dataTypeID) : fields.map((f) => ({
			name: f.name,
			oid: f.dataTypeID
		})));
	}
	resolveCols(cols) {
		cols = cols.map(tagArrayCol);
		if (this.temporal !== "string") return cols;
		return cols.map((c) => !c.js && !c.json && INSTANT_OIDS.has(c.oid) ? {
			...c,
			js: "string",
			format: "text"
		} : c.array && !c.array.js && INSTANT_OIDS.has(c.array.elem) ? {
			...c,
			array: {
				...c.array,
				js: "string"
			}
		} : c);
	}
	planFor(fields, fieldsJson, shape, mode) {
		if (mode !== "array" && mode !== "object") return {
			mapper: null,
			columns: this.planCols(fields, shape).map((c) => c.name)
		};
		if (shape) {
			const plan = this.rowMappers.plan(shape, () => this.resolveCols(shapeTextCols(shape)));
			if (!plan.deferred) return {
				mapper: this.rowMappers.planMapper(plan, mode),
				columns: plan.cols.map((c) => c.name)
			};
		} else if (fieldsJson !== null) return {
			mapper: this.rowMappers.forDescKey(fieldsJson, false, mode, () => this.planCols(fields, void 0)),
			columns: fields.map((f) => f.name)
		};
		const cols = this.planCols(fields, shape);
		return {
			mapper: this.rowMappers.forCols(cols, mode),
			columns: cols.map((c) => c.name)
		};
	}
	rowFrom(mode, mapper, body) {
		if (mapper) return mapper(body);
		if (mode === "buffer") return parseDataRow(body).map((c) => c == null ? null : Buffer.from(c));
		return Buffer.from(body);
	}
	decodeSingleRaw(raw, mode, shape) {
		const fvs = skipWs(raw, raw.indexOf(FKEY) + FKEY.length);
		let fve = 0;
		let mapper = null;
		let columns;
		const seen = shape === void 0 && (mode === "array" || mode === "object") ? this.seenFields[mode] : null;
		const hit = seen?.find(raw, fvs, -1);
		if (hit) {
			fve = fvs + hit.bytes.length;
			({mapper, columns} = hit.value);
		} else {
			fve = endOfValue(raw, fvs);
			const fieldsJson = raw.toString("utf8", fvs, fve);
			const fields = JSON.parse(fieldsJson);
			({mapper, columns} = this.planFor(fields, fieldsJson, shape, mode));
			seen?.add(raw, fvs, fve, {
				mapper,
				columns
			});
		}
		let i = skipWs(raw, raw.indexOf(RKEY, fve) + RKEY.length) + 1;
		const ncols = columns.length;
		const rb = new RowArena();
		const rows = [];
		for (;;) {
			i = skipWs(raw, i);
			let c = raw[i];
			while (c === 44) {
				i = skipWs(raw, i + 1);
				c = raw[i];
			}
			if (c === 93) {
				i++;
				break;
			}
			i++;
			rb.begin();
			for (let col = 0; col < ncols; col++) {
				i = skipWs(raw, i);
				c = raw[i];
				while (c === 44) {
					i = skipWs(raw, i + 1);
					c = raw[i];
				}
				if (c === 110) {
					rb.push(null);
					i += 4;
				} else {
					const qs = i, se = scanString(raw, i);
					if (scanEscaped) rb.push(JSON.parse(raw.toString("utf8", qs, se)));
					else rb.pushSlice(raw, qs + 1, se - 1);
					i = se;
				}
			}
			i = skipWs(raw, i);
			if (raw[i] === 93) i++;
			rows.push(this.rowFrom(mode, mapper, rb.end(ncols)));
		}
		return {
			rows,
			columns,
			rowCount: numField(raw, "\"rowCount\":", i),
			command: strField(raw, "\"command\":", i)
		};
	}
	decodeParsed(result, mode, shape) {
		const { mapper, columns } = this.planFor(result.fields, null, shape, mode);
		const ncols = columns.length;
		const rb = new RowArena();
		const rows = result.rows.map((row) => {
			rb.begin();
			for (let c = 0; c < ncols; c++) rb.push(row[c] ?? null);
			return this.rowFrom(mode, mapper, rb.end(ncols));
		});
		return {
			rows,
			columns,
			rowCount: result.rowCount ?? rows.length,
			command: result.command ?? null
		};
	}
	async query(sql, params = [], opts = {}) {
		const mode = opts.mode ?? (opts.shape ? "object" : "array");
		const query = sql;
		const tx = TX_SQL.exec(query);
		if (tx) throw new Error(`@drizzle-team/postgres/neon-http: "${tx[1].toUpperCase()}" does NOTHING over stateless HTTP — every query() runs in its OWN session, so hand-rolled BEGIN…COMMIT gives zero atomicity with no error; use transaction([...]) for an atomic batch, or @drizzle-team/postgres/neon-ws for interactive transactions`);
		const res = await this.post({
			query,
			params: encodeJsonParams(params)
		}, await this.headers(), this.signalFor(opts));
		return this.decodeSingleRaw(Buffer.from(await res.arrayBuffer()), mode, opts.shape);
	}
	/** Run a set of queries as ONE ATOMIC transaction in a single request (BEGIN…COMMIT server-side, or
	*  ROLLBACK on any error). Results in input order. This is the transaction primitive for stateless HTTP;
	*  the interactive `begin(fn)` form is not available (use @drizzle-team/postgres/neon-ws for that). */
	async transaction(queries, opts = {}) {
		if (typeof queries === "function") throw new Error("@drizzle-team/postgres/neon-http: interactive transaction(fn) is not available over stateless HTTP — pass an ARRAY of queries for an atomic batch, or use @drizzle-team/postgres/neon-ws for interactive transactions");
		for (const q of queries) {
			const tx = TX_SQL.exec(q.sql);
			if (tx) throw new Error(`@drizzle-team/postgres/neon-http: "${tx[1].toUpperCase()}" inside transaction([...]) — the batch is ALREADY wrapped in BEGIN…COMMIT server-side; a nested one would silently break its atomicity`);
		}
		const headers = await this.headers();
		if (opts.isolation) headers["Neon-Batch-Isolation-Level"] = ISO_HEADER[opts.isolation];
		if (opts.readOnly != null) headers["Neon-Batch-Read-Only"] = String(opts.readOnly);
		if (opts.deferrable != null) headers["Neon-Batch-Deferrable"] = String(opts.deferrable);
		const head = opts.snapshot != null ? [{
			query: setTransactionSnapshotSql(opts.snapshot),
			params: []
		}] : [];
		const body = { queries: [...head, ...queries.map((q) => ({
			query: q.sql,
			params: encodeJsonParams(q.params ?? [])
		}))] };
		return (await (await this.post(body, headers, this.signalFor(opts))).json()).results.slice(head.length).map((r, i) => {
			const q = queries[i];
			return this.decodeParsed(r, q.mode ?? (q.shape ? "object" : "array"), q.shape);
		});
	}
	/** Concurrent, NO transaction: each statement is its OWN request (and autocommit), all in flight at
	*  once. Never rejects for a statement error: waits for every request and returns one
	*  `Promise.allSettled`-style outcome per statement, in input order */
	parallel(queries, opts = {}) {
		const run = this.query;
		return Promise.allSettled(queries.map((q) => run.call(this, q.sql, q.params ?? [], {
			mode: q.mode,
			shape: q.shape,
			timeout: opts.timeout,
			signal: opts.signal
		})));
	}
	/** No-op — HTTP holds no connection. Present for API symmetry. */
	async end() {}
};
addBrand(NeonHttpClient, "NeonHttpClient");
/** Create a Neon HTTP client. Accepts a connection string or a config object. */
async function connect(config = {}) {
	return new NeonHttpClient(config);
}
/** Alias of `connect` — HTTP is connectionless, so there is no pool to manage (returns the same client). */
function createPool(config = {}) {
	return new NeonHttpClient(config);
}
//#endregion
export { NeonHttpClient, PgError, connect, createPool, defaultDecoders };
