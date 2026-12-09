import { addBrand } from "./brand.js";
import { parseJsonBuffer } from "./jsonparse.js";
import { INSTANT_OIDS, buildDecoders, tagArrayCol } from "./decode.js";
import { parseDataRow } from "./protocol.js";
import { arrayLiteral, setTransactionSnapshotSql } from "./encode.js";
import { PgError } from "./errors.js";
import { RowArena, RowMappers } from "./mapper.js";
import { ARRAY_OID, mergeUnknownCols, shapeTextCols } from "./spec.js";
import { signRequest } from "./sigv4.js";
//#region src/aurora.ts
const SERVICE = "rds-data";
const RESULT_SET_OPTIONS = {
	longReturnType: "STRING",
	decimalReturnType: "STRING"
};
const isBound = (v) => !!v && typeof v === "object" && v.__postgresBind === true;
const mk = (type) => (value, name) => ({
	__postgresBind: true,
	type,
	value,
	name
});
/** Declare a typed bind parameter for the Data API. `bind(value, type, name?)` or `bind.<type>(value, name?)`;
*  pass a `name` to target a `:name` placeholder, otherwise it binds positionally as `:p1`, `:p2`, … */
const bind = Object.assign((value, type, name) => ({
	__postgresBind: true,
	type,
	value,
	name
}), {
	int: mk("int"),
	bigint: mk("bigint"),
	float: mk("float"),
	numeric: mk("numeric"),
	text: mk("text"),
	bool: mk("bool"),
	uuid: mk("uuid"),
	json: mk("json"),
	date: mk("date"),
	time: mk("time"),
	timestamp: mk("timestamp"),
	bytea: mk("bytea")
});
const toB64 = (v) => (Buffer.isBuffer(v) ? v : Buffer.from(v)).toString("base64");
const tsText = (v) => v instanceof Date ? v.toISOString().replace("T", " ").replace("Z", "") : String(v);
const longOrString = (v) => Number.isSafeInteger(Number(v)) ? { longValue: Number(v) } : { stringValue: v.toString() };
function encodeBound(b, name) {
	switch (b.type) {
		case "int": return {
			name,
			value: { longValue: Number(b.value) }
		};
		case "bigint": return {
			name,
			value: longOrString(typeof b.value === "bigint" ? b.value : BigInt(b.value))
		};
		case "float": return {
			name,
			value: { doubleValue: Number(b.value) }
		};
		case "numeric": return {
			name,
			typeHint: "DECIMAL",
			value: { stringValue: String(b.value) }
		};
		case "text": return {
			name,
			value: { stringValue: String(b.value) }
		};
		case "bool": return {
			name,
			value: { booleanValue: !!b.value }
		};
		case "uuid": return {
			name,
			typeHint: "UUID",
			value: { stringValue: String(b.value) }
		};
		case "json": return {
			name,
			typeHint: "JSON",
			value: { stringValue: typeof b.value === "string" ? b.value : JSON.stringify(b.value) }
		};
		case "date": return {
			name,
			typeHint: "DATE",
			value: { stringValue: String(b.value) }
		};
		case "time": return {
			name,
			typeHint: "TIME",
			value: { stringValue: String(b.value) }
		};
		case "timestamp": return {
			name,
			typeHint: "TIMESTAMP",
			value: { stringValue: tsText(b.value) }
		};
		case "bytea": return {
			name,
			value: { blobValue: toB64(b.value) }
		};
	}
}
function encodeRaw(v, name) {
	if (v == null) return {
		name,
		value: { isNull: true }
	};
	if (typeof v === "boolean") return {
		name,
		value: { booleanValue: v }
	};
	if (typeof v === "bigint") return {
		name,
		value: longOrString(v)
	};
	if (typeof v === "number") return {
		name,
		value: Number.isInteger(v) ? { longValue: v } : { doubleValue: v }
	};
	if (Buffer.isBuffer(v)) return {
		name,
		value: { blobValue: v.toString("base64") }
	};
	if (v instanceof Date) return {
		name,
		typeHint: "TIMESTAMP",
		value: { stringValue: tsText(v) }
	};
	if (Array.isArray(v)) return {
		name,
		value: { stringValue: arrayLiteral(v) }
	};
	if (typeof v === "object") return {
		name,
		typeHint: "JSON",
		value: { stringValue: JSON.stringify(v) }
	};
	return {
		name,
		value: { stringValue: String(v) }
	};
}
/** Map a positional params array (raw values and/or `bind()` markers) to Data API SqlParameters. A `bind`
*  with an explicit name binds `:name`; everything else binds positionally as `:p{index+1}`. */
function toParameters(params) {
	return params.map((p, i) => isBound(p) ? encodeBound(p, p.name ?? "p" + (i + 1)) : encodeRaw(p, "p" + (i + 1)));
}
const TYPENAME_OID = {
	bool: 16,
	bytea: 17,
	char: 18,
	name: 19,
	int8: 20,
	int2: 21,
	int4: 23,
	text: 25,
	oid: 26,
	json: 114,
	xml: 142,
	point: 600,
	lseg: 601,
	path: 602,
	box: 603,
	polygon: 604,
	line: 628,
	cidr: 650,
	float4: 700,
	float8: 701,
	circle: 718,
	macaddr8: 774,
	money: 790,
	macaddr: 829,
	inet: 869,
	bpchar: 1042,
	varchar: 1043,
	date: 1082,
	time: 1083,
	timestamp: 1114,
	timestamptz: 1184,
	interval: 1186,
	timetz: 1266,
	bit: 1560,
	varbit: 1562,
	numeric: 1700,
	uuid: 2950,
	jsonb: 3802,
	int4range: 3904,
	numrange: 3906,
	tsrange: 3908,
	tstzrange: 3910,
	daterange: 3912,
	int8range: 3926,
	serial: 23,
	bigserial: 20,
	smallserial: 21
};
function oidForTypeName(t) {
	const direct = TYPENAME_OID[t];
	if (direct !== void 0) return direct;
	if (t.charCodeAt(0) === 95) {
		const elem = TYPENAME_OID[t.slice(1)];
		const arr = elem === void 0 ? void 0 : ARRAY_OID[elem];
		if (arr !== void 0) return arr;
	}
	return 25;
}
const UTC_TYPENAMES = /* @__PURE__ */ new Set([
	"timestamptz",
	"timetz",
	"_timestamptz",
	"_timetz"
]);
const HAS_OFFSET = /[+-]\d\d(?::?\d\d){0,2}( BC)?$/;
const withUtc = (s) => HAS_OFFSET.test(s) || !/^\d/.test(s) ? s : s.endsWith(" BC") ? s.slice(0, -3) + "+00 BC" : s + "+00";
const NEEDS_QUOTE = {
	",": /^$|^null$|[",\\{} \t\n\r\v\f]/i,
	";": /^$|^null$|[";\\{} \t\n\r\v\f]/i
};
const quoteEl = (s, delim) => NEEDS_QUOTE[delim].test(s) ? "\"" + s.replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"" : s;
function arrayToLiteral(a, utc, delim) {
	return "{" + (a.arrayValues ? a.arrayValues.map((x) => arrayToLiteral(x, utc, delim)) : a.stringValues ? a.stringValues.map((s) => quoteEl(utc ? withUtc(s) : s, delim)) : a.longValues ? a.longValues.map(String) : a.doubleValues ? a.doubleValues.map(String) : a.booleanValues ? a.booleanValues.map((b) => b ? "t" : "f") : []).join(delim) + "}";
}
function fieldToText(f, utc, delim) {
	if (f.isNull) return null;
	if (f.stringValue !== void 0) return utc ? withUtc(f.stringValue) : f.stringValue;
	if (f.longValue !== void 0) return String(f.longValue);
	if (f.doubleValue !== void 0) return String(f.doubleValue);
	if (f.booleanValue !== void 0) return f.booleanValue ? "t" : "f";
	if (f.blobValue !== void 0) return "\\x" + Buffer.from(f.blobValue, "base64").toString("hex");
	if (f.arrayValue !== void 0) return arrayToLiteral(f.arrayValue, utc, delim);
	return null;
}
const LONG_BIG = /"longValues?"\s*:\s*(?:\[[-\d,\s]*?)?-?\d{16}/;
function parseBody(b) {
	const s = b.toString("utf8");
	return LONG_BIG.test(s) ? parseJsonBuffer(b, 0, b.length, "string") : JSON.parse(s);
}
const firstKeyword = (sql) => {
	const m = sql.match(/^[\s(]*([a-zA-Z]+)/);
	return m ? m[1].toUpperCase() : null;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TX_SQL = /^\s*(begin|start\s+transaction|commit|end|rollback(?!\s+to\b)|abort|prepare\s+transaction)\b/i;
var AuroraClient = class {
	resourceArn;
	secretArn;
	database;
	region;
	/** The Data API endpoint the client calls. */
	endpoint;
	credentials;
	signOverride;
	fetchImpl;
	maxRetries;
	temporal;
	decoders;
	rowMappers;
	txId;
	spCounter = 0;
	get state() {
		return "ready";
	}
	get inTransaction() {
		return this.txId != null;
	}
	constructor(config) {
		if (!config.resourceArn || !config.secretArn) throw new Error("@drizzle-team/postgres/aurora: resourceArn and secretArn are required");
		this.resourceArn = config.resourceArn;
		this.secretArn = config.secretArn;
		this.database = config.database;
		this.region = config.region ?? config.resourceArn.split(":")[3] ?? "us-east-1";
		this.endpoint = config.endpoint ?? `https://rds-data.${this.region}.amazonaws.com`;
		this.credentials = config.credentials ?? envCredentials();
		this.signOverride = config.sign;
		if (!this.credentials && !this.signOverride) throw new Error("@drizzle-team/postgres/aurora: no AWS credentials — pass { credentials } or set AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY, or provide { sign }");
		const f = config.fetch ?? globalThis.fetch;
		if (!f) throw new Error("@drizzle-team/postgres/aurora: no fetch available — pass { fetch }");
		this.fetchImpl = f;
		this.maxRetries = config.maxRetries ?? 5;
		this.temporal = config.temporal ?? "date";
		this.decoders = buildDecoders(config.types, config.jsonBigints);
		this.rowMappers = new RowMappers(config.decode, this.decoders);
	}
	/** Combine a per-query `timeout` with the caller's `signal` (this entry accepted `timeout` in its
	*  options but never applied it). Not AbortSignal.any — that needs Node 20.3+, package says >= 18. */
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
	async call(op, body, signal) {
		const url = `${this.endpoint}/${op}`;
		const payload = JSON.stringify(body);
		for (let attempt = 0;; attempt++) {
			const headers = this.signOverride ? await this.signOverride({
				method: "POST",
				url,
				body: payload,
				headers: { "Content-Type": "application/json" }
			}) : await signRequest({
				method: "POST",
				url,
				body: payload,
				service: SERVICE,
				region: this.region,
				credentials: this.credentials,
				headers: { "Content-Type": "application/json" }
			});
			const res = await this.fetchImpl(url, {
				method: "POST",
				headers,
				body: payload,
				signal
			});
			if (res.ok) return parseBody(Buffer.from(await res.arrayBuffer()));
			const errType = (res.headers.get("x-amzn-errortype") ?? "").split(":")[0] ?? "";
			let parsed = {};
			try {
				parsed = await res.json() ?? {};
			} catch {}
			if (attempt < this.maxRetries && (errType.includes("DatabaseResuming") || errType.includes("Throttling") || res.status === 429)) {
				await sleep(Math.min(5e3, 200 * 2 ** attempt) * (.5 + Math.random() * .5));
				continue;
			}
			const message = parsed.message ?? `${res.status} ${res.statusText}`;
			if (/\bERROR:|Database error code|SQLSTATE/i.test(message) || errType.includes("Database") || errType.includes("BadRequest") || errType.includes("Statement")) {
				const clean = message.replace(/^Database error code:\s*-?\d+\.\s*Message:\s*/i, "").replace(/^ERROR:\s*/, "");
				throw Object.assign(new PgError({ message: clean }), { awsErrorType: errType });
			}
			throw Object.assign(/* @__PURE__ */ new Error(`@drizzle-team/postgres/aurora: ${errType || "HTTP " + res.status} — ${message}`), { code: errType });
		}
	}
	/** The column plan for a result set: the declared `shape` when given, else the Data API's own
	*  columnMetadata. Mirrors http and neon-http — a shape's 'unknown' (oid 0) columns resolve positionally
	*  against the reported types first, then arrays get tagged and `temporal` is applied. The Data API
	*  always sends TEXT-shaped values, so a shape's binary format request is downgraded. */
	resolveCols(cols) {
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
	/** The column plan for a result set: the declared `shape` when given, else the Data API's own
	*  columnMetadata. A shape's 'unknown' (oid 0) columns resolve positionally against the reported
	*  types first, then arrays get tagged and `temporal` is applied. The Data API always sends
	*  TEXT-shaped values, so a shape's binary format request is downgraded. */
	planCols(meta, shape) {
		const cols = shape ? mergeUnknownCols(shapeTextCols(shape), meta, (m) => oidForTypeName(m.typeName)) : meta.map((c) => ({
			name: c.label ?? c.name ?? "?",
			oid: oidForTypeName(c.typeName)
		}));
		return this.resolveCols(cols.map(tagArrayCol));
	}
	decodeResult(r, sql, mode, shape) {
		const meta = r.columnMetadata;
		if (!meta || !r.records) return {
			rows: [],
			columns: [],
			rowCount: r.numberOfRecordsUpdated ?? null,
			command: firstKeyword(sql)
		};
		let cols;
		let mapper = null;
		const plan = shape ? this.rowMappers.plan(shape, () => this.resolveCols(shapeTextCols(shape).map(tagArrayCol))) : null;
		if (plan && !plan.deferred) {
			cols = plan.cols;
			if (mode === "array" || mode === "object") mapper = this.rowMappers.planMapper(plan, mode);
		} else {
			cols = this.planCols(meta, shape);
			if (mode === "array" || mode === "object") mapper = this.rowMappers.forCols(cols, mode);
		}
		if (shape && cols.length !== meta.length) throw new Error(`@drizzle-team/postgres/aurora: shape declares ${cols.length} column(s) but the statement returned ${meta.length} (${meta.map((c) => c.label ?? c.name).join(", ")}) — a shape is positional, so a mismatch would decode the wrong column`);
		const ncols = cols.length;
		const utc = meta.map((m) => UTC_TYPENAMES.has(m.typeName));
		const delim = meta.map((m) => m.typeName === "_box" ? ";" : ",");
		const arena = new RowArena();
		return {
			rows: r.records.map((rec) => {
				arena.begin();
				for (let i = 0; i < rec.length; i++) arena.push(fieldToText(rec[i], utc[i], delim[i]));
				const b = arena.end(ncols);
				if (mapper) return mapper(b);
				if (mode === "buffer") return parseDataRow(b).map((cell) => cell == null ? null : Buffer.from(cell));
				return Buffer.from(b);
			}),
			columns: cols.map((c) => c.name),
			rowCount: r.records.length,
			command: firstKeyword(sql)
		};
	}
	base() {
		return {
			resourceArn: this.resourceArn,
			secretArn: this.secretArn,
			...this.database ? { database: this.database } : {}
		};
	}
	async query(sql, params = [], opts = {}) {
		const tx = TX_SQL.exec(sql);
		if (tx) throw new Error(`@drizzle-team/postgres/aurora: "${tx[1].toUpperCase()}" bypasses the Data API's transaction threading — outside begin() each statement auto-commits (a textual BEGIN silently does nothing), and inside begin() it would desync the threaded transactionId; use begin(fn)/transaction(fn)`);
		const body = {
			...this.base(),
			sql,
			...params.length ? { parameters: toParameters(params) } : {},
			includeResultMetadata: true,
			resultSetOptions: RESULT_SET_OPTIONS,
			...this.txId ? { transactionId: this.txId } : {}
		};
		const r = await this.call("Execute", body, this.signalFor(opts));
		return this.decodeResult(r, sql, opts.mode ?? (opts.shape ? "object" : "array"), opts.shape);
	}
	/** Bulk-execute ONE statement over many parameter sets (BatchExecuteStatement). For INSERT/UPDATE/DELETE —
	*  it returns no result rows. Each set is a params array (raw values and/or `bind()`), like `query`. */
	async batch(sql, paramSets, opts = {}) {
		const tx = TX_SQL.exec(sql);
		if (tx) throw new Error(`@drizzle-team/postgres/aurora: "${tx[1].toUpperCase()}" bypasses the Data API's transaction threading — use begin(fn)/transaction(fn)`);
		const body = {
			...this.base(),
			sql,
			parameterSets: paramSets.map(toParameters),
			...this.txId ? { transactionId: this.txId } : {}
		};
		return this.call("BatchExecute", body, opts.signal);
	}
	begin(a, b) {
		return typeof a === "function" ? this.runTx(void 0, a) : this.runTx(a, b);
	}
	transaction(a, b) {
		return typeof a === "function" ? this.runTx(void 0, a) : this.runTx(a, b);
	}
	async runTx(options, fn) {
		if (this.txId) {
			const sp = `postgres_sp_${++this.spCounter}`;
			await this.query(`savepoint ${sp}`);
			try {
				const r = await fn(this);
				await this.query(`release savepoint ${sp}`);
				return r;
			} catch (e) {
				try {
					await this.query(`rollback to savepoint ${sp}`);
					await this.query(`release savepoint ${sp}`);
				} catch {}
				throw e;
			}
		}
		const tx = await this.openTransaction();
		try {
			const set = options ? beginOptions(options) : "";
			if (set) await tx.query("set transaction " + set);
			if (typeof options === "object" && options.snapshot != null) await tx.query(setTransactionSnapshotSql(options.snapshot));
			const r = await fn(tx);
			await tx.commitTransaction();
			return r;
		} catch (e) {
			try {
				await tx.rollbackTransaction();
			} catch {}
			throw e;
		}
	}
	/** Starts a Data API transaction (BeginTransaction) and returns a client whose statements run in it. End it with
	*  `commitTransaction()` or `rollbackTransaction()` on that client. For a caller that owns the transaction's
	*  boundaries, like the Effect entry; begin(fn) does both ends for you. */
	async openTransaction() {
		if (this.txId) throw new Error("@drizzle-team/postgres/aurora: openTransaction() on a client that is already in one");
		const { transactionId } = await this.call("BeginTransaction", this.base());
		const tx = Object.create(this);
		tx.txId = transactionId;
		tx.spCounter = 0;
		return tx;
	}
	/** Commits the transaction of a client from `openTransaction()` (CommitTransaction). */
	async commitTransaction() {
		await this.endTransaction("CommitTransaction");
	}
	/** Rolls back the transaction of a client from `openTransaction()` (RollbackTransaction). */
	async rollbackTransaction() {
		await this.endTransaction("RollbackTransaction");
	}
	async endTransaction(op) {
		const transactionId = this.txId;
		if (!transactionId) throw new Error(`@drizzle-team/postgres/aurora: ${op} on a client that is in no transaction`);
		await this.call(op, {
			resourceArn: this.resourceArn,
			secretArn: this.secretArn,
			transactionId
		});
		this.txId = void 0;
	}
	/** No-op — the Data API holds no connection. Present for API symmetry. */
	async end() {}
};
addBrand(AuroraClient, "AuroraClient");
function beginOptions(o) {
	if (typeof o === "string") return o.replace(/[^a-zA-Z ]/g, "").trim();
	const parts = [];
	if (o.isolation) parts.push("isolation level " + o.isolation);
	if (o.readOnly != null) parts.push(o.readOnly ? "read only" : "read write");
	if (o.deferrable != null) parts.push(o.deferrable ? "deferrable" : "not deferrable");
	return parts.join(" ");
}
function envCredentials() {
	const p = typeof process !== "undefined" ? process.env : void 0;
	if (p && p.AWS_ACCESS_KEY_ID && p.AWS_SECRET_ACCESS_KEY) return {
		accessKeyId: p.AWS_ACCESS_KEY_ID,
		secretAccessKey: p.AWS_SECRET_ACCESS_KEY,
		sessionToken: p.AWS_SESSION_TOKEN
	};
}
/** Create an Aurora Data API client. */
async function connect(config) {
	return new AuroraClient(config);
}
/** Alias of `connect` — the Data API is connectionless, so there is no pool to manage. */
function createPool(config) {
	return new AuroraClient(config);
}
//#endregion
export { AuroraClient, PgError, bind, connect, createPool, toParameters };
