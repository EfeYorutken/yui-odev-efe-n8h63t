import { md5Password, peerCertDer, scramForChannel } from "./auth.js";
import { addBrand } from "./brand.js";
import { ASCII_TEXT, BINARY_FAST, INSTANT_OIDS, buildDecoders, decoderFor, hasTypeDefinition, tagArrayCol } from "./decode.js";
import { Parser, W, Writer, parseCommandComplete, parseDataRow, parseParameterDescription, writeBindRaw, writeBindWith, writeClose, writeDescribe, writeExecute, writeParse, writeQuery, writeSync } from "./protocol.js";
import { compileBindEncoder, compileParamPlan, copyBinarySupported, copyRowsBinary, copyRowsText, encodeValueInto, isRawParams, setTransactionSnapshotSql } from "./encode.js";
import { PgError, markConnectionLost, parseErrorFields } from "./errors.js";
import { RowMappers, isEvalAvailable } from "./mapper.js";
import { paramTypeOid, resolveParamTypes, shapeCols } from "./spec.js";
import { resolveUrl } from "./url.js";
import { Cursor } from "./cursor.js";
import { AsyncLocalStorage } from "node:async_hooks";
//#region src/connection.ts
const OPTION_KEYS = /* @__PURE__ */ new Set([
	"name",
	"snapshot",
	"mode",
	"params",
	"shape",
	"binary",
	"metrics",
	"debug",
	"timeout",
	"signal",
	"cancel",
	"trace"
]);
let defaultTransport = null;
let defaultCancel = null;
function registerDefaultTransport(transport, cancel) {
	defaultTransport = transport;
	defaultCancel = cancel;
}
/** The transport that the runtime entry registered, or null under ./core. Replication dials with it. */
function getDefaultTransport() {
	return defaultTransport;
}
const RTT_WINDOW = 5;
const DEFAULT_PIPELINE_DEPTH = 100;
const AUTO_DEPTH_PER_MS = 100;
const MAX_AUTO_DEPTH = 4096;
const autoDepth = (rttMs) => Math.min(MAX_AUTO_DEPTH, Math.max(DEFAULT_PIPELINE_DEPTH, Math.ceil(AUTO_DEPTH_PER_MS * rttMs)));
const FLUSH_THRESHOLD = 65536;
const VALUES_NAMES_BUDGET = 16777216;
const valuesStatementCost = (sql) => 4096 + 50 * sql.length;
const VALUES_SEEN_CHARS = 1048576;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sameFormats = (a, b) => {
	if (typeof a === "number" || typeof b === "number") return a === b;
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
	return true;
};
const parseKey = (t) => t.paramTypes && t.paramTypes.length ? t.sql + "\0" + t.paramTypes.join(",") : t.sql;
const qIdent = (s) => "\"" + s.replace(/"/g, "\"\"") + "\"";
function defaultChunk(names, rows) {
	if (rows.length === 0) return 64;
	const row = rows[0];
	let b = 24;
	for (let c = 0; c < names.length; c++) {
		const v = Array.isArray(row) ? row[c] : row[names[c]];
		b += typeof v === "string" ? v.length + 4 : v instanceof Uint8Array ? v.byteLength + 4 : 12;
	}
	return Math.max(16, Math.min(64, Math.floor(32768 / b)));
}
/** @internal Whether bulkInsert/bulkUpdate (`chunk` defaults to the adaptive size) or copyMany (`chunk` defaults to
*  one COPY) sends the rows as more than one statement. Only then does `atomic` need a transaction. */
function bulkIsChunked(operation, names, rows, chunk) {
	if (operation === "copyMany") return chunk !== void 0 && chunk > 0 && rows.length > chunk;
	return rows.length > Math.max(1, chunk ?? defaultChunk(names, rows));
}
function bulkCasts(names, columns) {
	const casts = new Array(names.length);
	const oids = new Array(names.length);
	for (let i = 0; i < names.length; i++) {
		const alias = columns[names[i]];
		oids[i] = paramTypeOid(alias + "[]");
		casts[i] = `$${i + 1}::${alias.toLowerCase()}[]`;
	}
	return {
		casts,
		oids
	};
}
function pivotRows(names, rows, start, end) {
	const cols = new Array(names.length);
	for (let c = 0; c < names.length; c++) cols[c] = new Array(end - start);
	for (let r = start; r < end; r++) {
		const row = rows[r];
		if (Array.isArray(row)) for (let c = 0; c < names.length; c++) cols[c][r - start] = row[c];
		else for (let c = 0; c < names.length; c++) cols[c][r - start] = row[names[c]];
	}
	return cols;
}
function mergeResults(rs) {
	return {
		rows: [].concat(...rs.map((r) => r.rows)),
		columns: rs[0]?.columns ?? [],
		rowCount: rs.reduce((s, r) => s + (r.rowCount ?? 0), 0),
		command: rs[0]?.command ?? null
	};
}
let transactionLevels;
/** The transaction or savepoint whose callback the calling code runs in. */
const transactionLevel = () => transactionLevels?.getStore();
/** Runs `fn` as code of `level`: a nested transaction that `fn` opens belongs to it. For a caller whose async
*  context doesn't follow its control flow, as an Effect fiber's doesn't. */
const inTransactionLevel = (level, fn) => (transactionLevels ??= new AsyncLocalStorage()).run(level, fn);
const ignore = () => {};
function beginClause(o) {
	if (o == null) return "begin";
	if (typeof o === "string") {
		const s = o.replace(/[^a-zA-Z ]/g, "").trim();
		return s ? "begin " + s : "begin";
	}
	const parts = [];
	if (o.isolation) parts.push("isolation level " + o.isolation);
	if (o.readOnly != null) parts.push(o.readOnly ? "read only" : "read write");
	if (o.deferrable != null) parts.push(o.deferrable ? "deferrable" : "not deferrable");
	return parts.length ? "begin " + parts.join(" ") : "begin";
}
function transactionPoolerDetected(host, port) {
	if (host.includes("-pooler.")) return true;
	if (port === 6543) return true;
	if (port === 6432) return true;
	if (/^pooled\.db\.prisma\.io$/i.test(host)) return true;
	if (process.env.VERCEL || process.env.VERCEL_ENV) return true;
	return false;
}
const keepsNamedStatements = (host, port) => host.includes("-pooler.") && /\.(?:neon\.tech|vercel-storage\.com)$/i.test(host) || planetscalePgBouncer(host, port);
const planetscalePgBouncer = (host, port) => port === 6432 && /\.pg\.psdb\.cloud$/i.test(host);
const poolerPipelines = planetscalePgBouncer;
const RESULT_FIELDS = Symbol.for("drizzle-postgres.resultFields");
/** The server's column descriptions of a socket query result, or undefined for results from other entries. */
const resultFields = (result) => result[RESULT_FIELDS];
const NEON_PROXY = Symbol.for("drizzle-postgres.neonProxy");
function viaNeonProxy(host, socket) {
	return /\.neon\.tech$|\.vercel-storage\.com$/i.test(host) || !!socket?.[NEON_PROXY];
}
function styleStartupParams(options, behindPooler, neonProxy) {
	const date = !options || !/datestyle/i.test(options);
	const interval = (neonProxy || !behindPooler) && (!options || !/intervalstyle/i.test(options));
	if (!neonProxy) return {
		options,
		DateStyle: date ? "ISO" : void 0,
		IntervalStyle: interval ? "postgres" : void 0
	};
	const set = [
		options,
		date && "-c DateStyle=ISO",
		interval && "-c IntervalStyle=postgres"
	].filter(Boolean);
	return { options: set.length ? set.join(" ") : void 0 };
}
function isFatalAuth(err) {
	const code = err?.code;
	if (code === "28P01" || code === "28000" || code === "3D000") return true;
	return !!err?.fatal || isUntrustedCertificate(err);
}
const UNTRUSTED_CERTIFICATE_CODES = /* @__PURE__ */ new Set([
	"DEPTH_ZERO_SELF_SIGNED_CERT",
	"SELF_SIGNED_CERT_IN_CHAIN",
	"UNABLE_TO_VERIFY_LEAF_SIGNATURE",
	"UNABLE_TO_GET_ISSUER_CERT",
	"UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
	"CERT_UNTRUSTED",
	"CERT_REVOKED",
	"ERR_TLS_CERT_ALTNAME_INVALID"
]);
/** Whether TLS verification rejected the server certificate for a reason that a retry cannot fix. */
function isUntrustedCertificate(err) {
	const e = err;
	if (e?.code !== void 0 && UNTRUSTED_CERTIFICATE_CODES.has(e.code)) return true;
	const message = e?.message ?? "";
	return e?.name === "InvalidData" && message.includes("invalid peer certificate") && !/Expired|NotValidYet/.test(message);
}
const resolvePipeline = (p, offByPooler) => p === false || p == null && offByPooler ? {
	depth: 1,
	auto: false
} : typeof p === "object" && typeof p.depth === "number" ? {
	depth: Math.max(1, p.depth),
	auto: false
} : {
	depth: DEFAULT_PIPELINE_DEPTH,
	auto: true
};
/** The starting pipeline depth of a connection built from `config` (1 = no pipelining). Resolves the
*  host and port the way the Connection constructor does, so pooler detection matches. */
function pipelineDepthOf(config) {
	return resolvePipeline(config.pipeline, pipelineOffByPooler(config)).depth;
}
/** Whether the pooler in front of a config's connections turns the `pipeline` default off: any transaction
*  pooler but one known to take pipelined queries. */
function pipelineOffByPooler(config) {
	const host = config.host || process.env.PGHOST || "localhost";
	const port = config.port || Number(process.env.PGPORT) || 5432;
	return behindPoolerOf(config) && !poolerPipelines(host, port);
}
/** Whether a (url-resolved) config's connections go through a transaction pooler: the `pooler` option (or
*  `?pooler=` / `?pgbouncer=` in its URL), else detected from the host and port. The one place a Connection
*  and a Pool both read it from. */
function behindPoolerOf(config) {
	const host = config.host || process.env.PGHOST || "localhost";
	const port = config.port || Number(process.env.PGPORT) || 5432;
	return config.pooler ?? transactionPoolerDetected(host, port);
}
/** Whether a (url-resolved) config's connections use server-side named statements: `prepare`, else off
*  behind a transaction pooler that doesn't keep them across backends (all but Neon's and PlanetScale's). */
function prepareOf(config) {
	if (config.prepare !== void 0) return config.prepare;
	if (!behindPoolerOf(config)) return true;
	const host = config.host || process.env.PGHOST || "localhost";
	const port = config.port || Number(process.env.PGPORT) || 5432;
	return keepsNamedStatements(host, port);
}
const pooledConnections = /* @__PURE__ */ new WeakSet();
const cancelNeedsPoolError = () => Object.assign(/* @__PURE__ */ new Error("Canceling a query needs a pooled connection. Create the connection with createPool, or remove timeout and signal."), { code: "CANCEL_NEEDS_POOL" });
const NO_STATEMENTS = [];
function defaultUser() {
	return process.env.USER || process.env.USERNAME || process.env.LOGNAME || "postgres";
}
function readCstrings(buf) {
	const out = [];
	let i = 0;
	while (i < buf.length && buf[i] !== 0) {
		let e = i;
		while (e < buf.length && buf[e] !== 0) e++;
		out.push(buf.toString("utf8", i, e));
		i = e + 1;
	}
	return out;
}
function makeRow(cells, body, mode, fields, decoders) {
	switch (mode) {
		case "raw": return Buffer.from(body);
		case "buffer": return cells.map((c) => c == null ? null : Buffer.from(c));
		case "object": {
			const o = Object.create(null);
			for (let i = 0; i < fields.length; i++) {
				const f = fields[i];
				const c = cells[i];
				o[f.name] = c == null ? null : decoderFor(f.dataTypeOid, decoders)(c);
			}
			return o;
		}
		default: {
			const r = new Array(fields.length);
			for (let i = 0; i < fields.length; i++) {
				const f = fields[i];
				const c = cells[i];
				r[i] = c == null ? null : decoderFor(f.dataTypeOid, decoders)(c);
			}
			return r;
		}
	}
}
var Connection = class {
	cfg;
	state = "idle";
	serverParams = {};
	backendKey = null;
	txStatus = "I";
	/** True if the connection is inside (or in a failed) transaction. */
	get inTransaction() {
		return this.txStatus === "T" || this.txStatus === "E";
	}
	get current() {
		return this.inflight[0] ?? null;
	}
	/** Live scheduler snapshot: how many queries are queued, in flight now, and the max ever in flight
	*  at once (a nonzero-above-1 max confirms pipelining actually engaged). */
	/** @internal Socket writes and round trips so far, which pool.batch compares to report a batch's own. */
	get _wireCounters() {
		return {
			writes: this._flushes,
			roundTrips: this._roundTrips
		};
	}
	/** @internal Issue `fn`'s queries as one explicit pipeline: they are not held to `pipelineDepth`, so
	*  `pipeline: false` does not turn them into one round trip each. Behind a transaction pooler they
	*  stay at the depth: each is its own transaction, and the pooler may give the next one another
	*  backend while it is already on the wire. `fn` must enqueue synchronously. */
	_pipelined(fn) {
		if (this.cfg.isBehindPooler && !poolerPipelines(this.cfg.host, this.cfg.port)) return fn();
		const was = this.explicitPipeline;
		this.explicitPipeline = true;
		try {
			return fn();
		} finally {
			this.explicitPipeline = was;
		}
	}
	/** @internal Queries queued or in flight. The pool reads it to pick the least-loaded connection. */
	get _load() {
		return this.queue.length + this.inflight.length;
	}
	get stats() {
		return {
			queued: this.queue.length,
			inflight: this.inflight.length,
			maxInflight: this._maxInflight,
			pipelineDepth: this.cfg.pipelineDepth,
			writes: this._flushes
		};
	}
	/** Recent network round-trip samples in ms (oldest→newest, up to RTT_WINDOW). Seeded at connect
	*  from the auth-handshake legs (the polluted startup→first-response leg is skipped), then kept
	*  fresh by each query's time-to-first-byte. `min` ≈ the network floor; `avg` smooths jitter.
	*  Handy for tuning things like pipelining. All fields are null/empty until the first sample. */
	get rtt() {
		const s = this.rttSamples;
		if (s.length === 0) return {
			avg: null,
			min: null,
			last: null,
			count: 0,
			samples: []
		};
		let sum = 0, min = Infinity;
		for (const x of s) {
			sum += x;
			if (x < min) min = x;
		}
		return {
			avg: sum / s.length,
			min,
			last: s[s.length - 1],
			count: s.length,
			samples: s.slice()
		};
	}
	recordRtt(ms) {
		if (!Number.isFinite(ms) || ms < 0) return;
		this.rttSamples.push(ms);
		if (this.rttSamples.length > RTT_WINDOW) this.rttSamples.shift();
		if (ms < this.rttFloor) {
			this.rttFloor = ms;
			if (this.cfg.pipelineAuto) this.cfg.pipelineDepth = autoDepth(ms);
		}
	}
	markPing() {
		this.lastPingAt = performance.now();
	}
	pong() {
		if (this.lastPingAt > 0) {
			this.recordRtt(performance.now() - this.lastPingAt);
			this.lastPingAt = 0;
		}
	}
	socket = null;
	parser = new Parser();
	queue = [];
	batchGroup = null;
	batchTail = false;
	explicitPipeline = false;
	inflight = [];
	outbuf = new Writer();
	flushScheduled = false;
	writeBackedUp = false;
	_maxInflight = 0;
	_flushes = 0;
	_roundTrips = 0;
	unflushed = 0;
	spCounter = 0;
	txRoot;
	rttSamples = [];
	rttFloor = Infinity;
	lastPingAt = 0;
	prepared = /* @__PURE__ */ new Map();
	staleStatements = /* @__PURE__ */ new Set();
	parseInflight = /* @__PURE__ */ new Map();
	paramPlanCache = /* @__PURE__ */ new WeakMap();
	jitEncodeCache = /* @__PURE__ */ new Map();
	jitEncode = false;
	insertMeta = /* @__PURE__ */ new Map();
	valuesNames = /* @__PURE__ */ new Map();
	valuesCost = 0;
	valuesSeq = 0;
	valuesSeen = /* @__PURE__ */ new Set();
	valuesSeenChars = 0;
	pendingCloses = [];
	rowMappers;
	scramState;
	pendingCancel = null;
	isRetiring = false;
	lateCancel = null;
	cancelDone;
	connecting = false;
	connectAbort;
	connTimer;
	connectPromise;
	attemptResolve;
	attemptReject;
	ended = false;
	everConnected = false;
	instrumented = false;
	/** @param decode - @internal a pool's decode state, shared by all of its connections */
	constructor(config = {}, decode) {
		config = resolveUrl(config);
		if (config.channelBinding === "require" && !config.socket && (!config.ssl || config.ssl === "disable")) throw new Error("@drizzle/postgres: channel_binding=require needs TLS — the binding is a property of the TLS channel. Enable `ssl`, or use `channel_binding=prefer` to connect unbound.");
		const user = config.user || process.env.PGUSER || defaultUser();
		const host = config.host || process.env.PGHOST || "localhost";
		if (host.includes("@")) throw new Error("@drizzle/postgres: the host contains \"@\", so it looks like a connection URL or includes credentials. Pass a connection URL as `url`, and credentials as `user` and `password`.");
		const port = config.port || Number(process.env.PGPORT) || 5432;
		const behindPooler = behindPoolerOf(config);
		this.cfg = {
			host,
			port,
			user,
			password: config.password ?? process.env.PGPASSWORD ?? "",
			database: config.database || process.env.PGDATABASE || user,
			ssl: config.ssl && config.ssl !== "disable" ? config.ssl : false,
			applicationName: config.applicationName || "drizzle-postgres",
			connectTimeout: config.connectTimeout ?? 3e4,
			options: ((o) => {
				if (o?.includes("\0")) throw new Error("@drizzle/postgres: startup parameter options contains NUL byte (0x00)");
				return o;
			})(config.options),
			statementTimeout: config.statementTimeout,
			idleInTransactionSessionTimeout: config.idleInTransactionSessionTimeout,
			channelBinding: config.channelBinding,
			prepare: prepareOf(config),
			binaryParams: config.binaryParams ?? true,
			...((r) => ({
				pipelineDepth: r.depth,
				pipelineAuto: r.auto
			}))(resolvePipeline(config.pipeline, pipelineOffByPooler(config))),
			pipelineFlush: typeof config.pipeline === "object" && config.pipeline.flush || "microtask",
			temporal: config.temporal ?? "date",
			int8: config.int8 ?? "bigint",
			textValues: config.textValues ?? false,
			resultFields: config[RESULT_FIELDS] === true,
			decoders: decode?.decoders ?? buildDecoders(config.types, config.jsonBigints),
			reuseBinaryOids: config.textValues ? /* @__PURE__ */ new Set() : new Set([...BINARY_FAST].filter((oid) => !(config.types && oid in config.types))),
			reconnect: ((rc) => {
				const o = rc && typeof rc === "object" ? rc : {};
				return {
					enabled: rc === true || rc != null && typeof rc === "object",
					base: o.baseMs ?? 100,
					max: o.maxMs ?? 5e3,
					maxRetries: o.maxRetries ?? null
				};
			})(config.reconnect),
			socket: config.socket,
			transport: config.transport,
			path: config.path,
			plugins: config.plugins ?? [],
			isBehindPooler: behindPooler,
			viaNeonProxy: viaNeonProxy(host, config.socket)
		};
		this.instrumented = this.cfg.plugins.length > 0;
		const hasEval = isEvalAvailable();
		this.rowMappers = decode?.rowMappers ?? new RowMappers(config.decode, this.cfg.decoders, hasEval);
		const encMode = config.encode ?? "auto";
		if (encMode === "jit" && !hasEval) throw new Error("@drizzle/postgres: encode:'jit' needs eval (new Function), which this runtime disallows — use encode:'interpreted' or 'auto'");
		this.jitEncode = encMode === "interpreted" ? false : encMode === "jit" ? true : hasEval;
		Object.defineProperty(this.cfg, "password", {
			value: this.cfg.password,
			enumerable: false,
			writable: true,
			configurable: true
		});
	}
	/** Cached JIT Bind+Execute+Sync encoder for a binary plan. Keyed by plan identity (stable per
	*  statement/paramTypes); recompiled only if the statement name or result-format changes for that plan. */
	jitFor(plan, name, oids, rf) {
		const je = this.jitEncodeCache.get(plan);
		if (je !== void 0 && je.name === name && (je.rf === rf || sameFormats(je.rf, rf))) {
			je.rf = rf;
			return je.jit;
		}
		const jit = compileBindEncoder(name, oids, rf);
		this.jitEncodeCache.set(plan, {
			jit,
			name,
			rf
		});
		return jit;
	}
	rejectTask(t, err) {
		t.stopCopy?.();
		if (t.stream) t.streamError?.(err);
		else t.reject?.(err);
	}
	beginPerf(t, params, metrics) {
		if (!this.instrumented && !metrics) return;
		t.wantMetrics = !!metrics;
		t.metricsUnit = metrics === "us" ? "us" : "ms";
		t.metricsRound = metrics === "ms" || metrics === "us";
		t.perf = {
			t0: performance.now(),
			decodeMs: 0,
			sent: 0,
			recv: 0
		};
		t.info = {
			sql: t.sql,
			statementName: t.name,
			paramCount: Array.isArray(params) ? params.length : 0,
			database: this.cfg.database,
			host: this.cfg.host,
			prepared: false
		};
	}
	fireStart(t) {
		const p = t.perf;
		if (!p) return;
		if (t.info) t.info.backendPid = this.backendKey?.pid;
		if (this.instrumented && p.states === void 0) p.states = this.cfg.plugins.map((pl) => pl.onQueryStart?.(t.info));
	}
	fireEnd(t, err) {
		const p = t.perf;
		if (!p || t._instrDone) return p?.metrics;
		t._instrDone = true;
		const end = performance.now();
		const start = p.tStart ?? p.t0, wrote = p.tWrite ?? start;
		const unit = t.metricsUnit ?? "ms";
		const c = t.metricsRound ? unit === "us" ? (x) => Math.round(x * 1e3) : (x) => Math.round(x) : (x) => x;
		const m = {
			unit,
			queueWait: c(start - p.t0),
			write: c(wrote - start),
			ttfb: c(p.tFirst !== void 0 ? p.tFirst - wrote : 0),
			download: c(p.tFirst !== void 0 ? end - p.tFirst : 0),
			decode: c(p.decodeMs),
			total: c(end - p.t0),
			bytesSent: p.sent,
			bytesReceived: p.recv,
			rowCount: t.rowCount ?? (t.rows ? t.rows.length : null),
			columnCount: t.fields?.length ?? 0,
			command: t.command ?? null,
			statementName: t.name,
			prepared: t.info?.prepared ?? false,
			...err ? { error: err } : {}
		};
		p.metrics = m;
		const info = t.info;
		for (let i = 0; i < this.cfg.plugins.length; i++) {
			const pl = this.cfg.plugins[i], st = p.states?.[i];
			try {
				if (err) pl.onQueryError?.(st, info, err, m);
				else pl.onQueryEnd?.(st, info, m);
			} catch {}
		}
		return m;
	}
	connect() {
		if (this.connectPromise) return this.connectPromise;
		this.connectPromise = this.establish().then(() => this, (err) => {
			if (!this.everConnected) {
				this.state = "closed";
				this.rejectQueue(err);
			}
			throw err;
		});
		return this.connectPromise;
	}
	establish() {
		return new Promise((resolve, reject) => {
			this.attemptResolve = resolve;
			this.attemptReject = reject;
			this.connecting = true;
			this.state = this.everConnected ? "reconnecting" : "connecting";
			this.parser = new Parser();
			this.scramState = void 0;
			this.connTimer = setTimeout(() => this.failAttempt(/* @__PURE__ */ new Error(`connect timeout after ${this.cfg.connectTimeout}ms`)), this.cfg.connectTimeout);
			const ac = new AbortController();
			this.connectAbort = ac;
			const transport = this.cfg.transport;
			const connect = transport ? transport.connect.bind(transport) : defaultTransport;
			const factory = this.cfg.socket ?? (connect ? () => connect(this.cfg, ac.signal) : null);
			if (!factory) return this.failAttempt(Object.assign(/* @__PURE__ */ new Error("no transport: import from @drizzle-team/postgres/node (net/tls), or pass config.transport or config.socket"), { fatal: true }));
			Promise.resolve(factory()).then((s) => {
				const sock = s;
				if (!this.connecting) {
					try {
						sock.destroy();
					} catch {}
					return;
				}
				this.socket = sock;
				this.writeBackedUp = false;
				this.attachSocket(sock);
				this.afterTransport();
			}, (e) => this.failAttempt(e));
		});
	}
	attachSocket(sock) {
		let lastErr;
		sock.on("error", (e) => {
			lastErr = e;
		});
		sock.on("close", () => {
			if (sock === this.socket) this.onSocketDown(lastErr ?? /* @__PURE__ */ new Error("connection terminated unexpectedly"));
		});
	}
	afterTransport() {
		const sock = this.socket;
		sock.on("data", (c) => this.onData(c));
		sock.write(W.startup({
			user: this.cfg.user,
			database: this.cfg.database,
			application_name: this.cfg.applicationName,
			client_encoding: "UTF8",
			...styleStartupParams(this.cfg.options, !!this.cfg.isBehindPooler, !!this.cfg.viaNeonProxy),
			statement_timeout: this.cfg.statementTimeout != null ? String(Math.floor(this.cfg.statementTimeout)) : void 0,
			idle_in_transaction_session_timeout: this.cfg.idleInTransactionSessionTimeout != null ? String(Math.floor(this.cfg.idleInTransactionSessionTimeout)) : void 0
		}));
	}
	onData(chunk) {
		const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
		const cur = this.current;
		if (cur && cur._wAt !== void 0 && cur._rttDone !== true) {
			cur._rttDone = true;
			this.recordRtt(performance.now() - cur._wAt);
		}
		const p = cur?.perf;
		if (p) {
			if (p.tFirst === void 0) p.tFirst = performance.now();
			p.recv += buf.length;
		}
		try {
			this.parser.feed(buf, this.onMessage);
		} catch (e) {
			return this.onSocketDown(e);
		}
	}
	onMessage = (type, buf, start, end) => {
		if (type === 68 && this.current?.wire === void 0) return this.dataRow(buf, start, end);
		this.handle(String.fromCharCode(type), buf.subarray(start, end));
	};
	handle(type, body) {
		const wire = this.current?.wire;
		if (wire !== void 0 && (type === "T" || type === "D" || type === "C" || type === "E" || type === "I")) {
			const t = this.current;
			const start = body.byteOffset - 5, end = body.byteOffset + body.length;
			if (t._wireBuf === body.buffer && t._wireStart !== void 0 && start === t._wireEnd) t._wireEnd = end;
			else {
				if (t._wireBuf !== void 0) wire.push(Buffer.from(t._wireBuf, t._wireStart, t._wireEnd - t._wireStart));
				t._wireBuf = body.buffer;
				t._wireStart = start;
				t._wireEnd = end;
			}
		}
		switch (type) {
			case "R": return this.auth(body);
			case "S": {
				const z = body.indexOf(0);
				this.serverParams[body.toString("utf8", 0, z)] = body.toString("utf8", z + 1, body.indexOf(0, z + 1));
				return;
			}
			case "K":
				this.backendKey = {
					pid: body.readInt32BE(0),
					secret: body.readInt32BE(4)
				};
				return;
			case "Z": return this.ready(body);
			case "G": {
				const t = this.current;
				if (t && t.copySource) this.pumpCopy(t);
				else try {
					this.socket?.write(Buffer.concat([W.copyFail("use copyFrom() for COPY FROM STDIN"), W.sync()]));
				} catch {}
				return;
			}
			case "W":
				try {
					this.socket?.write(Buffer.concat([W.copyFail("CopyBoth is not supported by postgres"), W.sync()]));
				} catch {}
				return;
			case "H": {
				const t = this.current;
				if (t && !t.copyOut && !t.error) t.error = /* @__PURE__ */ new Error("@drizzle/postgres: this statement is COPY … TO STDOUT — use copyTo() (a plain query() cannot return the copy payload and would silently discard it)");
				return;
			}
			case "d": {
				const t = this.current;
				if (t?.onCopyData && !t.cancelled && !t.error && !t.settled) t.onCopyData(body);
				return;
			}
			case "c": return;
			case "t":
				if (this.current) this.current._paramOids = parseParameterDescription(body);
				return;
			case "T":
				if (this.current) {
					this.current.fields = this.rowMappers.fieldsFor(body);
					if (this.current.wire) {
						if (this.current._cacheName) this.cacheStatement(this.current);
						return;
					}
					if (this.current._typed && this.current._plan) try {
						this.applyShape(this.current, this.current.fields);
					} catch (e) {
						this.current.error = e;
					}
					else if (!this.current._typed) {
						const t = this.current;
						const bin = !!t.binary;
						const fields = t.fields;
						const cols = () => fields.map((f) => bin ? {
							name: f.name,
							oid: f.dataTypeOid,
							format: "binary"
						} : {
							name: f.name,
							oid: f.dataTypeOid
						});
						try {
							if ((t.mode === "array" || t.mode === "object") && !t.debug) t.mapper = this.rowMappers.forDesc(body, bin, t.mode, () => this.resolveCols(cols()));
							else this.assignMapper(t, cols());
						} catch (e) {
							t.error = e;
						}
					}
					if (this.current._cacheName) this.cacheStatement(this.current);
				}
				return;
			case "n":
				if (this.current) {
					this.current.fields = [];
					if (this.current._cacheName) this.cacheStatement(this.current);
				}
				return;
			case "D": return;
			case "C":
				if (this.current && wire === void 0) parseCommandComplete(body, this.current);
				return;
			case "E": {
				const err = new PgError(parseErrorFields(body));
				if (this.connecting) return this.failAttempt(err);
				if (this.current) this.current.error = err;
				return;
			}
			case "N": return;
			case "A": return;
			default: return;
		}
	}
	cacheStatement(t) {
		this.prepared.set(t._cacheName, {
			sql: t.sql,
			fields: t.fields ?? [],
			paramOids: t._paramOids
		});
		this.parseInflight.delete(t._cacheName);
	}
	auth(body) {
		const code = body.readInt32BE(0);
		const sock = this.socket;
		switch (code) {
			case 0:
				this.pong();
				return;
			case 3:
				this.markPing();
				sock.write(W.password(this.cfg.password));
				return;
			case 5:
				this.markPing();
				sock.write(W.password(md5Password(this.cfg.user, this.cfg.password, body.subarray(4, 8))));
				return;
			case 10: {
				const mechs = readCstrings(body.subarray(4));
				if (!mechs.includes("SCRAM-SHA-256")) return this.failAttempt(Object.assign(/* @__PURE__ */ new Error("unsupported SASL mechanisms: " + mechs.join(", ")), { fatal: true }));
				try {
					this.scramState = scramForChannel(this.cfg.password, mechs, this.cfg.channelBinding ?? "prefer", peerCertDer(this.socket));
				} catch (e) {
					return this.failAttempt(Object.assign(e, { fatal: true }));
				}
				this.markPing();
				sock.write(W.saslInitial(this.scramState.mechanism, this.scramState.clientFirst));
				return;
			}
			case 11:
				this.pong();
				this.markPing();
				sock.write(W.saslResponse(this.scramState.continue(body.subarray(4).toString("utf8"))));
				return;
			case 12:
				this.pong();
				try {
					this.scramState.final(body.subarray(4).toString("utf8"));
				} catch (e) {
					this.failAttempt(Object.assign(e, { fatal: true }));
				}
				return;
			default: return this.failAttempt(Object.assign(/* @__PURE__ */ new Error("unsupported authentication request: " + code), { fatal: true }));
		}
	}
	ready(body) {
		this.txStatus = body.length ? String.fromCharCode(body[0]) : "I";
		if (this.connecting) {
			this.connecting = false;
			this.everConnected = true;
			this.state = "ready";
			clearTimeout(this.connTimer);
			this.connectAbort = void 0;
			if (this.instrumented) for (const pl of this.cfg.plugins) try {
				pl.onConnect?.({
					database: this.cfg.database,
					host: this.cfg.host,
					backendPid: this.backendKey?.pid
				});
			} catch {}
			const r = this.attemptResolve;
			this.attemptResolve = this.attemptReject = void 0;
			r?.();
			this.processQueue();
		} else this.finishTask();
	}
	resolveCols(cols) {
		const tsString = this.cfg.temporal === "string";
		const int8 = this.cfg.int8;
		if (this.cfg.textValues) return cols.map((c) => {
			if (c.js || c.json || hasTypeDefinition(c)) return tagArrayCol(c);
			return ASCII_TEXT.has(c.oid) ? {
				name: c.name,
				oid: 25,
				js: "latin1",
				format: "text"
			} : {
				name: c.name,
				oid: 25,
				format: "text"
			};
		});
		return cols.map((c0) => {
			const c = tagArrayCol(c0);
			if (int8 !== "bigint" && !c.json) {
				if (c.oid === 20 && !c.js) return {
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
			if (!tsString) return c;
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
			return c;
		});
	}
	applyShape(t, fields) {
		if (t.mode !== "array" && t.mode !== "object") return;
		const plan = this.rowMappers.reconciled(t._plan, fields, (cols) => this.resolveCols(cols));
		t.mapper = this.rowMappers.reconciledMapper(plan, t.mode);
		if (t.debug) t._debugCols = plan.cols;
	}
	assignMapper(t, cols) {
		t.mapper = this.getMapper(cols, t.mode);
		if (t.debug) t._debugCols = cols;
	}
	statementMappers(cols) {
		const resolved = this.resolveCols(cols);
		return {
			cols: resolved,
			resultFormat: resolved.map((c) => c.format === "binary" ? 1 : 0)
		};
	}
	buildDebug(t) {
		const src = t.mapper?.source;
		const cols = t._debugCols ?? (t.fields ?? []).map((f) => ({
			name: f.name,
			oid: f.dataTypeOid
		}));
		return {
			sql: t.sql,
			mode: t.mode,
			statementName: t.name,
			reusedPreparedStatement: !!t._reused,
			...t._repreparedSqlChanged ? { repreparedSqlChanged: true } : {},
			decode: t.mapper ? src ? "jit" : "interpreted" : "none",
			...src ? { mapperSource: src } : {},
			columns: cols.map((c) => ({
				name: c.name,
				oid: c.oid,
				format: c.format === "binary" ? "binary" : "text",
				...c.js ? { js: c.js } : {},
				...c.json ? { json: true } : {}
			})),
			...t._retries ? {
				retries: t._retries,
				retriedErrors: t._retryErrors
			} : {}
		};
	}
	getMapper(cols, mode) {
		if (mode !== "array" && mode !== "object") return void 0;
		return this.rowMappers.forCols(this.resolveCols(cols), mode);
	}
	dataRow(buf, start, end) {
		const t = this.current;
		if (!t || t.cancelled || t.error || t.settled) return;
		let row;
		const p = t.perf;
		const s = p ? performance.now() : 0;
		try {
			if (t.mapper) row = t.mapper(buf, start);
			else {
				const body = buf.subarray(start, end);
				row = makeRow(parseDataRow(body), body, t.mode, t.fields ?? [], this.cfg.decoders);
			}
		} catch (e) {
			t.error = e;
			return;
		}
		if (p) p.decodeMs += performance.now() - s;
		if (t.onRow) t.onRow(row);
		else t.rows.push(row);
	}
	processQueue() {
		if (this.state !== "ready") return;
		if (this.isRetiring) {
			if (this.inflight.length === 0) this.retire();
			return;
		}
		while (this.queue.length && (this.inflight.length < this.cfg.pipelineDepth || this.queue[0].explicit) && !this.writeBackedUp && this.canStartNext()) {
			this.startTask(this.queue.shift());
			if (this.outbuf.mark() >= FLUSH_THRESHOLD) this.flushWrites();
		}
		if (this.cfg.pipelineFlush === "microtask" && (this.cfg.pipelineDepth > 1 || this.explicitPipeline) && this.outbuf.mark() < FLUSH_THRESHOLD) this.scheduleFlush();
		else this.flushWrites();
	}
	scheduleFlush() {
		if (this.flushScheduled) return;
		this.flushScheduled = true;
		queueMicrotask(() => {
			this.flushScheduled = false;
			this.flushWrites();
		});
	}
	canStartNext() {
		if (this.pendingCancel) return false;
		if (this.inflight.length === 0) return true;
		const head = this.inflight[0];
		if (head.stream || head.copySource) return false;
		const next = this.queue[0];
		return !next.stream && !next.copySource;
	}
	async pumpCopy(t) {
		const CHUNK = 1 << 18;
		const w = new Writer(266240);
		let open = false;
		const flush = async () => {
			if (open) {
				w.end();
				open = false;
			}
			if (w.mark() === 0) return;
			const bytes = Buffer.from(w.slice());
			w.reset();
			if (t.perf) t.perf.sent += bytes.length;
			await this.writeRaw(bytes);
		};
		const stopped = new Promise((resolve) => {
			t.stopCopy = () => resolve("stopped");
		});
		const src = t.copySource;
		const it = Symbol.asyncIterator in src ? src[Symbol.asyncIterator]() : src[Symbol.iterator]();
		try {
			for (;;) {
				const step = t.settled ? "stopped" : await Promise.race([it.next(), stopped]);
				if (step === "stopped" || t.settled || t.error || t.cancelled) {
					Promise.resolve(it.return?.()).catch(() => {});
					break;
				}
				if (step.done) break;
				const chunk = step.value;
				const buf = typeof chunk === "string" ? Buffer.from(chunk, "utf8") : Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength);
				if (buf.length === 0) continue;
				if (!open) {
					w.start("d");
					open = true;
				}
				w.bytes(buf);
				if (w.mark() >= CHUNK) await flush();
			}
			if (t.settled || t.error || t.cancelled) {
				w.reset();
				open = false;
				w.start("f");
				w.cstr("COPY aborted by client");
				w.end();
			} else {
				if (open) {
					w.end();
					open = false;
				}
				w.start("c");
				w.end();
			}
			await flush();
		} catch (e) {
			Promise.resolve(it.return?.()).catch(() => {});
			try {
				this.socket?.write(W.copyFail(`COPY aborted: ${e instanceof Error ? e.message : String(e)}`));
			} catch {}
		}
	}
	writeRaw(bytes) {
		const s = this.socket;
		if (!s) return Promise.reject(markConnectionLost(/* @__PURE__ */ new Error("connection is closed")));
		if (s.write(bytes)) return Promise.resolve();
		return new Promise((resolve, reject) => {
			const ok = () => {
				cleanup();
				resolve();
			};
			const bad = (e) => {
				cleanup();
				reject(e instanceof Error ? e : /* @__PURE__ */ new Error("socket closed during COPY"));
			};
			const cleanup = () => {
				s.off("drain", ok);
				s.off("close", bad);
				s.off("error", bad);
			};
			s.once("drain", ok);
			s.once("close", bad);
			s.once("error", bad);
		});
	}
	flushWrites() {
		if (this.outbuf.mark() === 0) return;
		const bytes = Buffer.from(this.outbuf.slice());
		this.outbuf.reset();
		this._flushes++;
		if (this.inflight.length <= this.unflushed) this._roundTrips++;
		this.unflushed = 0;
		const s = this.socket;
		if (s && !s.write(bytes) && !this.writeBackedUp) {
			this.writeBackedUp = true;
			const resume = () => {
				off();
				if (this.writeBackedUp) {
					this.writeBackedUp = false;
					this.processQueue();
				}
			};
			const stop = () => {
				off();
				this.writeBackedUp = false;
			};
			const off = () => {
				s.off("drain", resume);
				s.off("close", stop);
				s.off("error", stop);
			};
			s.once("drain", resume);
			s.once("close", stop);
			s.once("error", stop);
		}
	}
	startTask(t) {
		if (t.perf) t.perf.tStart = performance.now();
		const w = this.outbuf;
		const mark = w.mark();
		if (t.groupEnd && t.group.failed) t.sql = "rollback";
		let parsedName;
		let parseSkipped = false;
		let closesWritten;
		try {
			if (t.copySource || t.copyOut) writeQuery(w, t.sql);
			else {
				if (!Array.isArray(t.params)) throw new TypeError("@drizzle/postgres: params must be an array — pass options as the THIRD argument: query(sql, [], opts)");
				if (this.pendingCloses.length !== 0) {
					for (const closed of this.pendingCloses) {
						writeClose(w, "S", closed);
						this.prepared.delete(closed);
					}
					closesWritten = this.pendingCloses;
					this.pendingCloses = [];
				}
				const name = t.name ?? "";
				let reuse = false;
				let entry;
				if (t.name) {
					const cached = this.prepared.get(t.name);
					if (cached && cached.sql === t.sql) {
						reuse = true;
						entry = cached;
						t.fields = cached.fields;
						if (t._typed) {
							if (t._plan) this.applyShape(t, cached.fields);
						} else if (t.binary && (t.mode === "array" || t.mode === "object")) {
							const m = cached.binary ??= this.statementMappers(cached.fields.map((f) => ({
								name: f.name,
								oid: f.dataTypeOid,
								format: "binary"
							})));
							t.mapper = m[t.mode] ??= this.rowMappers.forCols(m.cols, t.mode);
							if (t.debug) t._debugCols = m.cols;
						} else if (t.mode === "array" || t.mode === "object") {
							const m = cached.reuse ??= this.statementMappers(cached.fields.map((f) => this.cfg.reuseBinaryOids.has(f.dataTypeOid) ? {
								name: f.name,
								oid: f.dataTypeOid,
								format: "binary"
							} : {
								name: f.name,
								oid: f.dataTypeOid
							}));
							t.mapper = m[t.mode] ??= this.rowMappers.forCols(m.cols, t.mode);
							t.resultFormat = m.resultFormat;
							if (t.debug) t._debugCols = m.cols;
						} else if (t.binary) this.assignMapper(t, cached.fields.map((f) => ({
							name: f.name,
							oid: f.dataTypeOid,
							format: "binary"
						})));
						else this.assignMapper(t, cached.fields.map((f) => ({
							name: f.name,
							oid: f.dataTypeOid
						})));
					} else if (cached) {
						writeClose(w, "S", t.name);
						this.prepared.delete(t.name);
						t._repreparedSqlChanged = true;
					}
				}
				if (!reuse) {
					if (t.name && this.staleStatements.has(t.name)) {
						writeClose(w, "S", t.name);
						this.staleStatements.delete(t.name);
					}
					const myKey = parseKey(t);
					const inflightKey = t.name ? this.parseInflight.get(t.name) : void 0;
					if (t.name && inflightKey === myKey) parseSkipped = true;
					if (!t.name || inflightKey !== myKey) {
						if (t.name && inflightKey !== void 0) {
							writeClose(w, "S", t.name);
							this.parseInflight.delete(t.name);
						}
						writeParse(w, name, t.sql, t.paramTypes);
						if (t.name) parsedName = t.name;
					}
					writeDescribe(w, "S", name);
					if (t.name) t._cacheName = t.name;
				}
				t._reused = reuse || parseSkipped;
				if (t.info) t.info.prepared = t._reused;
				let enc = encodeValueInto;
				let planOids;
				if (this.cfg.binaryParams && !t.raw) {
					if (reuse && entry.paramOids) {
						if (entry.plan === void 0) entry.plan = compileParamPlan(entry.paramOids);
						if (entry.plan) {
							enc = entry.plan;
							planOids = entry.paramOids;
						}
					} else if (t.paramTypes) {
						let plan = this.paramPlanCache.get(t.paramTypes);
						if (plan === void 0) {
							plan = compileParamPlan(t.paramTypes);
							this.paramPlanCache.set(t.paramTypes, plan);
						}
						if (plan) {
							enc = plan;
							planOids = t.paramTypes;
						}
					}
				}
				const rf = t.resultFormat ?? 0;
				if (t.raw) {
					writeBindRaw(w, "", name, t.raw.formats, t.raw.values, rf);
					writeExecute(w, "", 0);
					writeSync(w);
				} else {
					const jitEnc = this.jitEncode && planOids !== void 0 && t.params.length === planOids.length ? this.jitFor(enc, name, planOids, rf) : null;
					if (jitEnc) jitEnc(w, t.params);
					else {
						writeBindWith(w, "", name, t.params, enc, rf);
						writeExecute(w, "", 0);
						writeSync(w);
					}
				}
				if (parsedName) this.parseInflight.set(parsedName, parseKey(t));
			}
			if (t.perf) t.perf.sent = w.mark() - mark;
		} catch (e) {
			w.rewind(mark);
			if (closesWritten) this.pendingCloses = closesWritten.concat(this.pendingCloses);
			if (t.group) t.group.failed = true;
			this.rejectTask(t, e);
			return;
		}
		this.inflight.push(t);
		if (this.inflight.length > this._maxInflight) this._maxInflight = this.inflight.length;
		this.unflushed++;
		if (t.timeout != null) t.timer = setTimeout(() => this.cancelTask(t, Object.assign(/* @__PURE__ */ new Error(`query timed out after ${t.timeout}ms`), { code: "QUERY_TIMEOUT" })), t.timeout);
		t._wAt = performance.now();
		if (t.perf) {
			t.perf.tWrite = t._wAt;
			this.fireStart(t);
		}
	}
	armSignal(task) {
		if (!this.canCancel(task)) {
			task.settled = true;
			this.rejectTask(task, cancelNeedsPoolError());
			return true;
		}
		const sig = task.signal;
		if (!sig) return false;
		const settle = (r) => {
			task.settled = true;
			this.rejectTask(task, r);
		};
		if (sig.aborted) {
			settle(sig.reason ?? Object.assign(/* @__PURE__ */ new Error("query aborted"), { name: "AbortError" }));
			return true;
		}
		const onAbort = () => this.cancelTask(task, sig.reason ?? Object.assign(/* @__PURE__ */ new Error("query aborted"), { name: "AbortError" }));
		sig.addEventListener("abort", onAbort, { once: true });
		task.signalCleanup = () => sig.removeEventListener("abort", onAbort);
		return false;
	}
	get isPooled() {
		return pooledConnections.has(this);
	}
	canCancel(opts) {
		return this.isPooled || opts.timeout == null && opts.signal === void 0 || opts.cancel === false;
	}
	cancelTask(task, reason) {
		if (task.settled) return;
		task.settled = true;
		if (task.timer) clearTimeout(task.timer);
		const idx = this.inflight.indexOf(task);
		if (idx >= 0) {
			this.fireEnd(task, reason);
			this.rejectTask(task, reason);
			if (idx === 0 && task.cancel !== false) {
				if (!task.copySource) this.sendCancelRequest(task);
				task.graceTimer = setTimeout(() => {
					try {
						this.socket?.destroy();
					} catch {}
				}, 5e3);
			}
		} else {
			const i = this.queue.indexOf(task);
			if (i >= 0) this.queue.splice(i, 1);
			task.signalCleanup?.();
			this.rejectTask(task, reason);
		}
	}
	sendCancelRequest(head) {
		const key = this.backendKey;
		const cancel = this.cfg.transport ? this.cfg.transport.cancel?.bind(this.cfg.transport) : defaultCancel;
		if (!key || !cancel) return;
		if (this.pendingCancel) this.isRetiring = true;
		const pending = {
			head,
			isSkipped: false,
			isConfirmed: false,
			hasFailed: false
		};
		this.pendingCancel = pending;
		const { host, port, path, ssl, connectTimeout } = this.cfg;
		const address = this.cfg.socket ? void 0 : this.socket?.remoteAddress;
		const target = {
			host,
			port,
			path,
			ssl,
			connectTimeout,
			...address ? { address } : {}
		};
		const isQueryRunning = () => {
			pending.isSkipped = this.pendingCancel !== pending || pending.head === null;
			return !pending.isSkipped;
		};
		let timer;
		const deadline = new Promise((_, reject) => {
			timer = setTimeout(() => reject(/* @__PURE__ */ new Error("cancel request timed out")), this.cfg.connectTimeout);
		});
		Promise.race([cancel(target, key, isQueryRunning), deadline]).finally(() => clearTimeout(timer)).then(() => {
			if (pending.isSkipped) return this.skipCancel(pending);
			pending.isConfirmed = true;
			if (this.pendingCancel === pending && !pending.head) this.resolveCanceledHead(pending);
		}, () => {
			pending.hasFailed = true;
			if (this.pendingCancel === pending && !pending.head) this.resolveCanceledHead(pending);
		});
	}
	/** Pending while a canceled query is still draining. Resolves when the connection is safe to reuse,
	*  or when it was closed because a cancel request might still reach a later query. */
	get cancelSettled() {
		if (!this.pendingCancel && !this.isRetiring) return void 0;
		if (!this.cancelDone) {
			let resolve;
			const promise = new Promise((r) => {
				resolve = r;
			});
			this.cancelDone = {
				promise,
				resolve
			};
		}
		return this.cancelDone.promise;
	}
	skipCancel(pending) {
		if (this.pendingCancel !== pending || this.isRetiring) return;
		if (this.lateCancel?.pending === pending) this.lateCancel = null;
		this.clearPendingCancel();
		this.processQueue();
	}
	clearPendingCancel() {
		if (this.pendingCancel?.timer) clearTimeout(this.pendingCancel.timer);
		this.pendingCancel = null;
		this.isRetiring = false;
		const done = this.cancelDone;
		this.cancelDone = void 0;
		done?.resolve();
	}
	endCanceledHead(t) {
		const pending = this.pendingCancel;
		pending.head = null;
		const isStopped = t.error?.code === "57014";
		if (!isStopped && this.inflight.length > 0) this.lateCancel = {
			pending,
			suspects: new Set(this.inflight)
		};
		if (this.isRetiring) return;
		if (isStopped) return this.clearPendingCancel();
		this.resolveCanceledHead(pending);
		if (this.pendingCancel === pending && !this.isRetiring) pending.timer = setTimeout(() => {
			if (this.pendingCancel === pending) {
				this.isRetiring = true;
				this.processQueue();
			}
		}, Math.min(this.cfg.connectTimeout, 5e3));
	}
	resolveCanceledHead(pending) {
		if (this.isRetiring) return;
		if (pending.hasFailed || pending.isConfirmed && this.cfg.isBehindPooler) {
			this.isRetiring = true;
			this.processQueue();
		} else if (pending.isConfirmed) {
			this.clearPendingCancel();
			this.processQueue();
		}
	}
	checkLateCancel(t) {
		const late = this.lateCancel;
		late.suspects.delete(t);
		const err = t.error;
		if (err?.code === "57014" && !t.settled) {
			err.isLateCancel = true;
			err.hint = "A cancel request for an earlier query in the pipeline most likely reached the server after that query ended, and it stopped this query. The server rolled this query back, so it can run again.";
			late.suspects.clear();
			if (this.pendingCancel === late.pending && !this.isRetiring) this.clearPendingCancel();
		}
		if (late.suspects.size === 0) this.lateCancel = null;
	}
	retire() {
		try {
			this.socket?.write(W.terminate());
		} catch {}
		this.onSocketDown(/* @__PURE__ */ new Error("@drizzle/postgres: the connection was closed because a cancel request could still stop a later query on it. Run the query again on a new connection."));
	}
	finishTask() {
		const t = this.inflight.shift() ?? null;
		if (!t) {
			this.processQueue();
			return;
		}
		if (this.lateCancel?.suspects.has(t)) this.checkLateCancel(t);
		if (t === this.pendingCancel?.head) this.endCanceledHead(t);
		if (t.error && t._cacheName && !this.prepared.has(t._cacheName)) {
			if (this.parseInflight.get(t._cacheName) === parseKey(t)) this.parseInflight.delete(t._cacheName);
			this.staleStatements.add(t._cacheName);
		}
		if (t.name && t.error) {
			const code = t.error.code;
			if (code === "0A000" || code === "26000") {
				this.prepared.delete(t.name);
				this.staleStatements.add(t.name);
				if (!t.settled && !t.stream && (!t._typed || t._plan) && !t.wire && !this.inTransaction && (t._retries ?? 0) < 1) {
					t._retries = (t._retries ?? 0) + 1;
					(t._retryErrors ??= []).push(code);
					if (t.timer) clearTimeout(t.timer);
					if (t.graceTimer) clearTimeout(t.graceTimer);
					t.error = void 0;
					t.rows = [];
					t.command = void 0;
					t.rowCount = void 0;
					t.fields = void 0;
					t._debugCols = void 0;
					t._reused = void 0;
					t._paramOids = void 0;
					if (t.perf) t.perf.tFirst = void 0;
					if (!t.binary && !t._typed) t.resultFormat = void 0;
					this.queue.push(t);
					this.processQueue();
					return;
				}
			}
		}
		if (t.timer) clearTimeout(t.timer);
		if (t.graceTimer) clearTimeout(t.graceTimer);
		t.signalCleanup?.();
		if (!t.settled) {
			if (t.wire && (!t.error || t.error instanceof PgError)) {
				if (t._wireBuf !== void 0) {
					t.wire.push(Buffer.from(t._wireBuf, t._wireStart, t._wireEnd - t._wireStart));
					t._wireBuf = void 0;
				}
				this.fireEnd(t, t.error);
				t.resolve?.(t.wire);
			} else if (t.error) {
				if (t.debug) t.error.debug = this.buildDebug(t);
				this.fireEnd(t, t.error);
				this.rejectTask(t, t.error);
			} else if (t.stream) {
				this.fireEnd(t);
				t.streamEnd?.({
					command: t.command,
					rowCount: t.rowCount
				});
			} else {
				const m = this.fireEnd(t);
				const fields = t.fields ?? [];
				const res = {
					rows: t.rows,
					columns: fields.map((f) => f.name),
					rowCount: t.rowCount ?? null,
					command: t.command ?? null
				};
				if (this.cfg.resultFields) res[RESULT_FIELDS] = fields;
				if (t.wantMetrics && m) res.metrics = m;
				if (t.debug) res.debug = this.buildDebug(t);
				t.resolve?.(res);
			}
		}
		this.processQueue();
	}
	settlePending(e) {
		this.outbuf.reset();
		this.unflushed = 0;
		this.parseInflight.clear();
		this.lateCancel = null;
		while (this.inflight.length) {
			const t = this.inflight.shift();
			if (t.timer) clearTimeout(t.timer);
			if (t.graceTimer) clearTimeout(t.graceTimer);
			t.signalCleanup?.();
			if (!t.settled) {
				const reason = t.error ?? e;
				this.fireEnd(t, reason);
				this.rejectTask(t, reason);
			}
		}
		while (this.queue.length) {
			const t = this.queue.shift();
			t.signalCleanup?.();
			if (!t.settled) this.rejectTask(t, e);
		}
	}
	rejectQueue(err) {
		while (this.queue.length) {
			const t = this.queue.shift();
			this.rejectTask(t, err);
		}
	}
	failAttempt(err) {
		if (!this.connecting) return;
		this.connecting = false;
		clearTimeout(this.connTimer);
		try {
			this.connectAbort?.abort();
		} catch {}
		this.connectAbort = void 0;
		const dead = this.socket;
		this.socket = null;
		try {
			dead?.destroy();
		} catch {}
		const rj = this.attemptReject;
		this.attemptResolve = this.attemptReject = void 0;
		rj?.(err);
	}
	onSocketDown(err) {
		if (this.state === "closed") return;
		if (this.connecting) return this.failAttempt(err);
		this.clearPendingCancel();
		const dead = this.socket;
		this.socket = null;
		try {
			dead?.destroy();
		} catch {}
		this.outbuf.reset();
		this.unflushed = 0;
		while (this.inflight.length) {
			const t = this.inflight.shift();
			if (t.timer) clearTimeout(t.timer);
			if (t.graceTimer) clearTimeout(t.graceTimer);
			t.signalCleanup?.();
			if (!t.settled) {
				const reason = markConnectionLost(t.error ?? err);
				this.fireEnd(t, reason);
				this.rejectTask(t, reason);
			}
		}
		if (this.cfg.reconnect.enabled && !this.ended) {
			this.state = "reconnecting";
			this.prepared.clear();
			this.staleStatements.clear();
			this.parseInflight.clear();
			this.pendingCloses.length = 0;
			this.startReconnect(err);
		} else {
			this.state = "closed";
			this.rejectQueue(markConnectionLost(err));
		}
	}
	async startReconnect(lastErr) {
		const { base, max, maxRetries } = this.cfg.reconnect;
		for (let attempt = 0;; attempt++) {
			if (this.ended || this.state === "closed") return;
			if (maxRetries != null && attempt >= maxRetries) {
				this.state = "closed";
				this.rejectQueue(markConnectionLost(/* @__PURE__ */ new Error(`reconnect failed after ${attempt} attempts: ${lastErr.message}`)));
				return;
			}
			await sleep(Math.min(max, base * 2 ** attempt) * (.5 + Math.random() * .5));
			if (this.ended || this.state === "closed") return;
			if (this.instrumented) for (const pl of this.cfg.plugins) try {
				pl.onReconnect?.({
					attempt,
					error: lastErr
				});
			} catch {}
			try {
				await this.establish();
				return;
			} catch (e) {
				lastErr = e;
				if (isFatalAuth(e)) {
					this.state = "closed";
					this.rejectQueue(e);
					return;
				}
			}
		}
	}
	query(sql, params = [], opts = {}) {
		if (params && !Array.isArray(params) && typeof params === "object" && Object.keys(opts).length === 0) {
			const keys = Object.keys(params);
			if (keys.length > 0 && keys.every((k) => OPTION_KEYS.has(k))) {
				opts = params;
				params = [];
			}
		}
		if (opts.snapshot) {
			if (!this.canCancel(opts)) return Promise.reject(cancelNeedsPoolError());
			if (this.inTransaction) return Promise.reject(/* @__PURE__ */ new Error("snapshot queries need a fresh transaction — use them outside begin()"));
			const { snapshot, ...rest } = opts;
			const parts = [
				this.query("begin isolation level repeatable read read only"),
				this.query(`set transaction snapshot '${snapshot.replace(/'/g, "''")}'`),
				this.query(sql, params, rest),
				this.query("commit")
			];
			return Promise.allSettled(parts).then((r) => {
				for (const s of r) if (s.status === "rejected") throw s.reason;
				return r[2].value;
			});
		}
		const p = new Promise((resolve, reject) => {
			if (this.state === "closed") return reject(markConnectionLost(/* @__PURE__ */ new Error("connection is closed")));
			if (typeof sql !== "string") return reject(/* @__PURE__ */ new TypeError("@drizzle/postgres: sql must be a string — the builder-chunks array form was removed; join your fragments into one $1/$2-parameterized string"));
			const text = sql;
			let name = opts.name;
			if (!this.cfg.prepare) name = void 0;
			const mode = opts.mode ?? (opts.shape ? "object" : "array");
			let raw;
			if (isRawParams(params)) {
				raw = params;
				params = [];
			}
			const nParams = raw ? raw.values.length : params.length;
			if (opts.params && nParams !== opts.params.length) return reject(/* @__PURE__ */ new Error(`@drizzle/postgres: ${nParams} param value(s) but ${opts.params.length} type(s) declared in params:[…] — they must match one-to-one`));
			const task = {
				sql: text,
				params,
				raw,
				name,
				mode,
				rows: [],
				resolve,
				reject,
				timeout: opts.timeout,
				signal: opts.signal,
				cancel: opts.cancel === false && (opts.signal !== void 0 || opts.timeout != null) ? false : void 0,
				debug: opts.debug,
				paramTypes: opts.params && resolveParamTypes(opts.params),
				group: this.batchGroup,
				groupEnd: this.batchTail,
				explicit: this.explicitPipeline
			};
			if (mode === "wire") {
				if (opts.shape || opts.binary) return reject(/* @__PURE__ */ new Error("@drizzle/postgres: mode:'wire' returns undecoded backend frames — shape/binary decode options don't apply (and binary would make the frames lie about their format)"));
				task.wire = [];
			} else if (opts.shape) {
				const shape = opts.shape;
				const plan = this.rowMappers.plan(shape, () => this.resolveCols(typeof shape === "function" ? shape.$cols : shapeCols(shape)));
				task._plan = plan;
				if (plan.deferred) task._shapeCols = plan.cols;
				else if (mode === "array" || mode === "object") {
					task.mapper = this.rowMappers.planMapper(plan, mode);
					if (opts.debug) task._debugCols = plan.cols;
				} else this.assignMapper(task, plan.cols);
				task.resultFormat = plan.resultFormat;
				task._typed = true;
			} else if (opts.binary) {
				task.binary = true;
				task.resultFormat = 1;
			}
			this.beginPerf(task, params, opts.metrics);
			if (this.armSignal(task)) return;
			this.queue.push(task);
			this.processQueue();
		});
		return opts.trace ? this.retraced(p) : p;
	}
	/** Run a query whose result columns are declared upfront (name + wire OID + per-column format/target).
	*  Requests the given wire formats from the server (binary for `format:'binary'` columns) and decodes
	*  with a typed mapper — enabling the binary result format for supported types without a Describe round
	*  trip. `columns` MUST match the SELECT's result columns (count + order). */
	queryTyped(sql, params, columns, opts = {}) {
		const p = new Promise((resolve, reject) => {
			if (this.state === "closed") return reject(markConnectionLost(/* @__PURE__ */ new Error("connection is closed")));
			const mode = opts.mode ?? "object";
			const plan = this.rowMappers.plan(columns, () => this.resolveCols(columns));
			const cols = plan.cols;
			const task = {
				sql,
				params,
				mode,
				rows: [],
				resolve,
				reject,
				timeout: opts.timeout,
				signal: opts.signal,
				debug: opts.debug,
				mapper: this.rowMappers.planMapper(plan, mode),
				resultFormat: plan.resultFormat,
				_typed: true,
				explicit: this.explicitPipeline
			};
			if (opts.debug) task._debugCols = cols;
			this.beginPerf(task, params, opts.metrics);
			if (this.armSignal(task)) return;
			this.queue.push(task);
			this.processQueue();
		});
		return opts.trace ? this.retraced(p) : p;
	}
	/** Batch-insert rows via `insert into t (…) select * from unnest($1::x[], …)` — ONE prepared
	*  statement regardless of row count, params encoded as BINARY arrays from the first
	*  execution (declared types), transaction-pooler safe. Rows are arrays (column order) or
	*  records (keyed by column name). Large batches AUTO-CHUNK adaptively per batch (~1024
	*  cells and <=~32KB per statement, row size sampled from the batch; explicit `chunk` wins)
	*  (giant single unnest statements make the server materialize whole arrays first) — the
	*  chunks pipeline on this connection and the call stays ATOMIC: it wraps itself in a
	*  transaction unless one is already open. `atomic: false` flips to the WAL-friendly mode:
	*  chunks run SEQUENTIALLY and each COMMITS on its own — incremental WAL flushes and short
	*  transactions instead of one giant end-of-load flush; a failure stops at the chunk
	*  boundary, keeps prior chunks, and the error carries `insertedRows`. `returning` rows
	*  concatenate across chunks in input order. `chunk` overrides the chunk size; `metrics`
	*  applies to unchunked calls.
	*
	*  `defaults: true` opts OUT of unnest into a multi-row VALUES insert so per-cell column
	*  DEFAULTs can be requested: a cell that is `undefined` (or a missing object key) emits the
	*  literal `DEFAULT` keyword (the server applies the column default — a constant, `now()`,
	*  `nextval(…)`, anything), while an explicit `null` still inserts SQL NULL. (The unnest path
	*  can't express this: it sends every column, so an undefined there becomes NULL and OVERRIDES
	*  the default.) Trade-off: the statement text encodes the DEFAULT positions and the chunk size, so
	*  there is no single immutable statement to prepare: a text goes out unnamed the first time and is
	*  prepared under a name once it repeats, and the named ones of a connection are kept within a memory
	*  budget, the least recently used closed on the server (see valuesStatement). Params go out text-encoded with server type inference (no declared OIDs); every other option
	*  (chunking, atomic/WAL, returning, onProgress) behaves the same. */
	bulkInsert(table, columns, rows, opts = {}) {
		const names = Object.keys(columns);
		if (names.length === 0) return Promise.reject(/* @__PURE__ */ new Error("bulkInsert: columns must not be empty"));
		if (opts.defaults) {
			const prefix = `insert into ${table.split(".").map(qIdent).join(".")} (${names.map(qIdent).join(",")}) values `;
			const suffix = opts.returning ? ` returning ${opts.returning}` : "";
			const makeChunk = (start, end) => {
				const params = [];
				const tuples = new Array(end - start);
				for (let r = start; r < end; r++) {
					const row = rows[r];
					const isArr = Array.isArray(row);
					const cells = new Array(names.length);
					for (let c = 0; c < names.length; c++) {
						const v = isArr ? row[c] : row[names[c]];
						if (v === void 0) cells[c] = "DEFAULT";
						else {
							params.push(v);
							cells[c] = "$" + params.length;
						}
					}
					tuples[r - start] = "(" + cells.join(",") + ")";
				}
				const sql = prefix + tuples.join(",") + suffix;
				const statement = this.valuesStatement(sql);
				return {
					sql,
					params,
					name: statement?.name,
					oids: void 0,
					statement
				};
			};
			return this.runBulk("bulkInsert", names, rows, opts, "insertedRows", makeChunk);
		}
		const key = "I\0" + table + "\0" + names.join("\0") + "\0" + names.map((n) => columns[n]).join("\0") + (opts.returning ? "\0" + opts.returning : "");
		let meta = this.insertMeta.get(key);
		if (!meta) {
			const { casts, oids } = bulkCasts(names, columns);
			meta = {
				sql: `insert into ${table.split(".").map(qIdent).join(".")} (${names.map(qIdent).join(",")}) select * from unnest(${casts.join(",")})` + (opts.returning ? ` returning ${opts.returning}` : ""),
				oids,
				name: "_im" + this.insertMeta.size
			};
			this.insertMeta.set(key, meta);
		}
		const m = meta;
		return this.runBulk("bulkInsert", names, rows, opts, "insertedRows", (start, end) => ({
			sql: m.sql,
			params: pivotRows(names, rows, start, end),
			name: opts.name ?? m.name,
			oids: m.oids
		}));
	}
	/**
	* The server-side name a `bulkInsert({ defaults: true })` statement is sent under, if it gets one.
	*
	* The text of such a statement holds which cells are DEFAULT and how many rows the chunk has, so the number of
	* distinct texts has no bound: rows that leave out different columns, or batches of different sizes, give a new
	* text almost every call. A name for every text is a prepared statement for every text, kept by the server until
	* the connection closes (measured: 387 MB of backend memory after 6,000 distinct 64-row statements). No names at
	* all means the server parses a repeating statement every time, which is up to 1.9x slower. So:
	* - a text is sent unnamed the first time it is seen, and named from the second time on: a text that never
	*   repeats leaves nothing behind
	* - the named statements of a connection stay within VALUES_NAMES_BUDGET of estimated server memory. When a
	*   new one does not fit, the least recently used ones are dropped here and closed on the server (the Close
	*   goes out in front of the next statement, in the same write)
	* - a statement with an execution queued or in flight is never dropped: that execution may reach the server
	*   after the Close would. If that leaves no room, the new text is sent unnamed
	*/
	valuesStatement(sql) {
		if (!this.cfg.prepare) return void 0;
		const known = this.valuesNames.get(sql);
		if (known) {
			this.valuesNames.delete(sql);
			this.valuesNames.set(sql, known);
			return known;
		}
		if (!this.valuesSeen.delete(sql)) {
			this.valuesSeen.add(sql);
			this.valuesSeenChars += sql.length;
			for (const oldest of this.valuesSeen) {
				if (this.valuesSeenChars <= VALUES_SEEN_CHARS) break;
				this.valuesSeen.delete(oldest);
				this.valuesSeenChars -= oldest.length;
			}
			return;
		}
		this.valuesSeenChars -= sql.length;
		const cost = valuesStatementCost(sql);
		for (const [text, statement] of this.valuesNames) {
			if (this.valuesCost + cost <= VALUES_NAMES_BUDGET) break;
			if (statement.uses > 0) continue;
			this.valuesNames.delete(text);
			this.valuesCost -= statement.cost;
			this.pendingCloses.push(statement.name);
		}
		if (this.valuesCost + cost > VALUES_NAMES_BUDGET) return void 0;
		const statement = {
			name: "_iv" + this.valuesSeq++,
			cost,
			uses: 0
		};
		this.valuesNames.set(sql, statement);
		this.valuesCost += cost;
		return statement;
	}
	/** Bulk-UPDATE rows matched by key column(s):
	*  `update t set c = u.c, … from unnest($1::…[], …) u(cols…) where t.k = u.k`.
	*  `columns` declares key + SET columns together (one record, like bulkInsert); `by` names
	*  the key subset (string or array — composite keys allowed); the remaining columns are SET.
	*  Same engine as bulkInsert: ONE immutable prepared statement, binary array params,
	*  adaptive per-batch chunking, atomic by default; `atomic: false` = WAL-friendly per-chunk
	*  commits (a failure keeps prior chunks; the error carries `updatedRows`). rowCount = rows
	*  actually updated — keys that match nothing simply don't count. Caveats: a key appearing
	*  TWICE in one call is indeterminate (Postgres silently picks one winner) — dedupe first;
	*  NULL keys never match (SQL `=`); `returning` rows arrive in server order, not input order. */
	bulkUpdate(table, columns, rows, opts) {
		const names = Object.keys(columns);
		if (names.length === 0) return Promise.reject(/* @__PURE__ */ new Error("bulkUpdate: columns must not be empty"));
		const by = typeof opts.by === "string" ? [opts.by] : [...opts.by ?? []];
		if (by.length === 0) return Promise.reject(/* @__PURE__ */ new Error("bulkUpdate: `by` must name at least one key column"));
		for (const k of by) if (!names.includes(k)) return Promise.reject(/* @__PURE__ */ new Error(`bulkUpdate: \`by\` column "${k}" is not in columns`));
		const set = names.filter((n) => !by.includes(n));
		if (set.length === 0) return Promise.reject(/* @__PURE__ */ new Error("bulkUpdate: no SET columns (every column is in `by`)"));
		const key = "U\0" + table + "\0" + names.join("\0") + "\0" + names.map((n) => columns[n]).join("\0") + "\0" + by.join("\0") + (opts.returning ? "\0" + opts.returning : "");
		let meta = this.insertMeta.get(key);
		if (!meta) {
			const { casts, oids } = bulkCasts(names, columns);
			const pos = (c) => `_c${names.indexOf(c)}`;
			meta = {
				sql: `update ${table.split(".").map(qIdent).join(".")} _t set ${set.map((c) => `${qIdent(c)} = _u.${pos(c)}`).join(", ")} from unnest(${casts.join(",")}) as _u(${names.map((n) => pos(n)).join(",")}) where ${by.map((k) => `_t.${qIdent(k)} = _u.${pos(k)}`).join(" and ")}` + (opts.returning ? ` returning ${opts.returning}` : ""),
				oids,
				name: "_um" + this.insertMeta.size
			};
			this.insertMeta.set(key, meta);
		}
		const m = meta;
		return this.runBulk("bulkUpdate", names, rows, opts, "updatedRows", (start, end) => ({
			sql: m.sql,
			params: pivotRows(names, rows, start, end),
			name: opts.name ?? m.name,
			oids: m.oids
		}));
	}
	runBulk(label, names, rows, opts, errProp, makeChunk) {
		if (!this.canCancel(opts)) return Promise.reject(cancelNeedsPoolError());
		const t0 = performance.now();
		const onProgress = opts.onProgress;
		const track = onProgress ? {
			rows: 0,
			affected: 0,
			bytes: 0,
			chunk: 0
		} : null;
		const report = (chunkRows, r, chunks) => {
			if (!track || !onProgress) return;
			track.rows += chunkRows;
			track.affected += r.rowCount ?? 0;
			track.bytes += r.metrics?.bytesSent ?? 0;
			track.chunk += 1;
			try {
				onProgress({
					rows: track.rows,
					totalRows: rows.length,
					affected: track.affected,
					bytes: track.bytes,
					elapsedMs: performance.now() - t0,
					chunk: track.chunk,
					chunks
				});
			} catch {}
		};
		const run = (start, end, metrics) => {
			const c = makeChunk(start, end);
			const p = this.query(c.sql, c.params, {
				name: c.name,
				params: c.oids,
				timeout: opts.timeout,
				signal: opts.signal,
				metrics
			});
			const statement = c.statement;
			if (statement) {
				statement.uses++;
				const release = () => {
					statement.uses--;
				};
				p.then(release, release);
			}
			return p;
		};
		const chunkMetrics = onProgress ? "us" : void 0;
		const chunk = Math.max(1, opts.chunk ?? defaultChunk(names, rows));
		if (rows.length <= chunk) {
			const p = run(0, rows.length, opts.metrics ?? chunkMetrics);
			return onProgress ? p.then((r) => {
				report(rows.length, r, 1);
				return r;
			}) : p;
		}
		const nChunks = Math.ceil(rows.length / chunk);
		if (opts.atomic === false) {
			if (this.inTransaction) return Promise.reject(/* @__PURE__ */ new Error(`${label}: atomic:false inside an open transaction has no effect — chunks could not commit`));
			return (async () => {
				const rs = [];
				let done = 0;
				for (let i = 0; i < rows.length; i += chunk) try {
					const hi = Math.min(i + chunk, rows.length);
					const r = await run(i, hi, chunkMetrics);
					rs.push(r);
					done += r.rowCount ?? 0;
					report(hi - i, r, nChunks);
				} catch (e) {
					throw Object.assign(e, { [errProp]: done });
				}
				return mergeResults(rs);
			})();
		}
		const issueAll = () => {
			const ps = [];
			for (let i = 0; i < rows.length; i += chunk) {
				const hi = Math.min(i + chunk, rows.length);
				const p = run(i, hi, chunkMetrics);
				ps.push(onProgress ? p.then((r) => {
					report(hi - i, r, nChunks);
					return r;
				}) : p);
			}
			return ps;
		};
		return (this.inTransaction ? Promise.all(issueAll()) : this.pipelinedTransaction(void 0, issueAll)).then(mergeResults);
	}
	/** COPY FROM STDIN. `sql` must be a `COPY … FROM STDIN` statement; `source` yields raw
	*  COPY-format payload (text/csv/binary, matching the SQL) as strings or bytes — chunk
	*  boundaries need not align with rows, and Node Readable streams / generators work as-is.
	*  Runs SOLO on the connection (pipelined queries wait for it). Resolves with the server's
	*  `COPY n` row count. For a rows-in-memory one-liner see copyMany(). */
	copyFrom(sql, source, opts = {}) {
		return new Promise((resolve, reject) => {
			if (this.state === "closed") return reject(markConnectionLost(/* @__PURE__ */ new Error("connection is closed")));
			const task = {
				sql,
				params: [],
				mode: "array",
				rows: [],
				resolve,
				reject,
				timeout: opts.timeout,
				signal: opts.signal,
				copySource: source,
				group: this.batchGroup
			};
			this.beginPerf(task, [], opts.metrics);
			if (this.armSignal(task)) return;
			this.queue.push(task);
			this.processQueue();
		});
	}
	/** Bulk-load rows with COPY — the fastest insert path. Uses FORMAT BINARY when every column
	*  type supports it (strict client-side typing; a mismatched value rejects with its row and
	*  column named), else the universal text format (the server parses/validates each field).
	*  COPY is all-or-nothing (one bad row aborts the whole load) and has no ON CONFLICT /
	*  RETURNING — for those, COPY into a temp/unlogged table and `insert … select`.
	*  `chunk` splits huge loads into one COPY statement per chunk (default: one COPY, which is
	*  fastest); with `atomic: false` each chunk COMMITS on its own — the WAL-friendly mode for
	*  very large loads (incremental WAL flushes, short transactions; a failure keeps prior
	*  chunks and the error carries `insertedRows`), otherwise chunks share one transaction. */
	copyMany(table, columns, rows, opts = {}) {
		const names = Object.keys(columns);
		if (names.length === 0) return Promise.reject(/* @__PURE__ */ new Error("copyMany: columns must not be empty"));
		if (!this.canCancel(opts)) return Promise.reject(cancelNeedsPoolError());
		let oids;
		try {
			oids = names.map((n) => paramTypeOid(columns[n]));
		} catch (e) {
			return Promise.reject(e);
		}
		const format = opts.format ?? (copyBinarySupported(oids) ? "binary" : "text");
		const sql = `copy ${table.split(".").map(qIdent).join(".")} (${names.map(qIdent).join(",")}) from stdin${format === "binary" ? " (format binary)" : ""}`;
		const enc = (part) => format === "binary" ? copyRowsBinary(oids, names, part) : copyRowsText(names, part);
		const t0 = performance.now();
		const onProgress = opts.onProgress;
		const cOpts = {
			metrics: onProgress ? "us" : opts.metrics,
			timeout: opts.timeout,
			signal: opts.signal
		};
		const track = onProgress ? {
			rows: 0,
			bytes: 0,
			chunk: 0
		} : null;
		const report = (chunkRows, r, chunks) => {
			if (!track || !onProgress) return;
			track.rows += chunkRows;
			track.bytes += r.metrics?.bytesSent ?? 0;
			track.chunk += 1;
			try {
				onProgress({
					rows: track.rows,
					totalRows: rows.length,
					affected: track.rows,
					bytes: track.bytes,
					elapsedMs: performance.now() - t0,
					chunk: track.chunk,
					chunks
				});
			} catch {}
		};
		const chunk = opts.chunk ?? 0;
		if (chunk <= 0 || rows.length <= chunk) {
			const p = this.copyFrom(sql, enc(rows), cOpts);
			return onProgress ? p.then((r) => {
				report(rows.length, r, 1);
				return r;
			}) : p;
		}
		const nChunks = Math.ceil(rows.length / chunk);
		const lazy = (part) => ({ [Symbol.iterator]: () => enc(part)[Symbol.iterator]() });
		const runSeq = async () => {
			const rs = [];
			let inserted = 0;
			for (let i = 0; i < rows.length; i += chunk) try {
				const part = rows.slice(i, i + chunk);
				const r = await this.copyFrom(sql, enc(part), cOpts);
				rs.push(r);
				inserted += r.rowCount ?? 0;
				report(part.length, r, nChunks);
			} catch (e) {
				if (opts.atomic === false) throw Object.assign(e, { insertedRows: inserted });
				throw e;
			}
			return mergeResults(rs);
		};
		if (opts.atomic === false) {
			if (this.inTransaction) return Promise.reject(/* @__PURE__ */ new Error("copyMany: atomic:false inside an open transaction has no effect — chunks could not commit"));
			return runSeq();
		}
		if (this.inTransaction) return runSeq();
		return this.pipelinedTransaction(void 0, (conn) => {
			const ps = [];
			for (let i = 0; i < rows.length; i += chunk) {
				const part = rows.slice(i, i + chunk);
				const p = conn.copyFrom(sql, lazy(part), cOpts);
				ps.push(onProgress ? p.then((r) => {
					report(part.length, r, nChunks);
					return r;
				}) : p);
			}
			return ps;
		}).then(mergeResults);
	}
	/** Server-side cursor over a SELECT on THIS connection — created synchronously, opened
	*  lazily on the first next(). Owns the connection's transaction while open (like begin()):
	*  don't interleave other transactional work until it's closed/drained. For a dedicated
	*  connection per cursor, use pool.cursor(). */
	cursor(opts) {
		return new Cursor(async () => ({
			conn: this,
			release: () => {}
		}), opts);
	}
	begin(a, b) {
		return typeof a === "function" ? this.runTx(void 0, a) : this.runTx(a, b);
	}
	transaction(a, b) {
		return typeof a === "function" ? this.runTx(void 0, a) : this.runTx(a, b);
	}
	/** @internal The engine behind `pool.batch`: a whole transaction in ONE round trip. BEGIN (built from
	*  `options`, plus `set transaction snapshot` when one is given), every statement `issue` enqueues, and
	*  COMMIT are dispatched back-to-back in the SAME tick, so under pipelining they leave in a single socket
	*  write and settle on a single round trip — where begin() pays three (await BEGIN, run the body, await
	*  COMMIT). Atomic exactly like begin(): a failing statement aborts the transaction, every statement behind
	*  it fails with 25P02, and the trailing COMMIT becomes a ROLLBACK server-side — nothing is left open. A
	*  statement that never reaches the wire (client-side encode failure, …) can't abort anything server-side,
	*  so its group flips `failed` and the trailing COMMIT is serialized as ROLLBACK instead (see BatchGroup).
	*  Rejects with the first rejection to fire: statements settle in wire order, so a 25P02 fallout never
	*  masks the error that caused it, and a failed snapshot import or COMMIT (e.g. a deferred constraint)
	*  surfaces as itself. Resolves with the statements' results, in order. `issue` MUST enqueue synchronously:
	*  a statement issued after an `await` lands behind COMMIT, outside the transaction. The statements
	*  pipeline at any depth, including `pipeline: false` and behind a transaction pooler (one transaction
	*  keeps one backend).
	*  Allocation-lean by design (batches are hot): no Promise.allSettled records or intermediate arrays — one
	*  results array, one shared rejection handler, and one `then` per statement. */
	pipelinedTransaction(options, issue) {
		if (this.inTransaction) return Promise.reject(/* @__PURE__ */ new Error("batch needs a fresh transaction — the connection is already inside one"));
		const group = { failed: false };
		const beginSql = beginClause(options);
		const snapSql = options?.snapshot != null ? setTransactionSnapshotSql(options.snapshot) : null;
		const wasExplicit = this.explicitPipeline;
		this.explicitPipeline = true;
		const begin = this.query(beginSql);
		const snap = snapSql !== null ? this.query(snapSql) : null;
		const before = this.queue.length + this.inflight.length;
		let body;
		let failed = false, firstError;
		this.batchGroup = group;
		try {
			body = issue(this);
		} catch (e) {
			body = NO_STATEMENTS;
			failed = true;
			firstError = e;
		}
		if (failed || this.queue.length + this.inflight.length - before !== body.length) group.failed = true;
		this.batchTail = true;
		const tail = this.query("commit");
		this.batchGroup = null;
		this.batchTail = false;
		this.explicitPipeline = wasExplicit;
		const results = new Array(body.length);
		return new Promise((resolve, reject) => {
			let pending = body.length + (snap ? 3 : 2);
			const done = () => {
				if (--pending !== 0) return;
				if (failed) reject(firstError);
				else resolve(results);
			};
			const onError = (e) => {
				if (!failed) {
					failed = true;
					firstError = e;
				}
				done();
			};
			begin.then(done, onError);
			if (snap) snap.then(done, onError);
			for (let i = 0; i < body.length; i++) body[i].then((v) => {
				results[i] = v;
				done();
			}, onError);
			tail.then(done, onError);
		});
	}
	async runLevel(fn, root) {
		const level = {
			conn: this,
			open: true,
			tail: void 0
		};
		if (root) this.txRoot = level;
		try {
			return await inTransactionLevel(level, () => fn(this));
		} finally {
			level.open = false;
			if (root) this.txRoot = void 0;
		}
	}
	async runSavepoint(fn) {
		const sp = `postgres_sp_${++this.spCounter}`;
		await this.query(`savepoint ${sp}`);
		try {
			const r = await this.runLevel(fn, false);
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
	runTx(options, fn) {
		if (!this.inTransaction) return this.runOuterTx(options, fn);
		const here = transactionLevel();
		const level = here !== void 0 && here.conn === this && here.open ? here : this.txRoot ??= {
			conn: this,
			open: true,
			tail: void 0
		};
		const result = level.tail === void 0 ? this.runSavepoint(fn) : level.tail.then(() => this.runSavepoint(fn));
		const tail = result.then(ignore, ignore);
		level.tail = tail;
		tail.then(() => {
			if (level.tail === tail) level.tail = void 0;
		});
		return result;
	}
	async runOuterTx(options, fn) {
		await this.query(beginClause(options));
		let result;
		let commit;
		try {
			if (typeof options === "object" && options.snapshot != null) await this.query(setTransactionSnapshotSql(options.snapshot));
			result = await this.runLevel(fn, true);
			commit = await this.query("commit");
		} catch (e) {
			try {
				await this.query("rollback");
			} catch {}
			throw e;
		}
		if (commit.command === "ROLLBACK") throw new Error("COMMIT rolled back the transaction, because a statement in it failed earlier and its error was caught. Nothing in the transaction was saved.");
		return result;
	}
	async retraced(p) {
		try {
			return await p;
		} catch (err) {
			if (!(err instanceof Error)) throw err;
			const fresh = new Error(err.message);
			Object.setPrototypeOf(fresh, Object.getPrototypeOf(err));
			Object.assign(fresh, err);
			fresh.name = err.name;
			const inner = (err.stack ?? "").split("\n").slice(1).join("\n");
			if (inner && fresh.stack) fresh.stack += "\n    --- driver internals ---\n" + inner;
			throw fresh;
		}
	}
	stream(sql, params = [], opts = {}) {
		const self = this;
		const buf = [];
		let waiting = null;
		let done = false, err = null, paused = false;
		const HWM = opts.highWaterMark ?? 200;
		const t = {
			sql,
			params,
			name: opts.name,
			mode: opts.mode ?? "array",
			stream: true,
			rows: [],
			timeout: opts.timeout,
			signal: opts.signal,
			onRow(row) {
				buf.push(row);
				if (waiting) {
					const w = waiting;
					waiting = null;
					w.resolve({
						value: buf.shift(),
						done: false
					});
				} else if (buf.length > HWM && self.socket && !paused) {
					paused = true;
					self.socket.pause();
				}
			},
			streamEnd() {
				done = true;
				if (waiting) {
					const w = waiting;
					waiting = null;
					w.resolve({
						value: void 0,
						done: true
					});
				}
			},
			streamError(e) {
				err = e;
				if (waiting) {
					const w = waiting;
					waiting = null;
					w.reject(e);
				}
			}
		};
		if (this.state === "closed") err = markConnectionLost(/* @__PURE__ */ new Error("connection is closed"));
		else if (!this.armSignal(t)) {
			this.queue.push(t);
			this.processQueue();
		}
		return {
			[Symbol.asyncIterator]() {
				return this;
			},
			next() {
				if (buf.length) {
					const v = buf.shift();
					if (paused && buf.length < HWM / 2) {
						paused = false;
						self.socket?.resume();
					}
					return Promise.resolve({
						value: v,
						done: false
					});
				}
				if (err) return Promise.reject(err);
				if (done) return Promise.resolve({
					value: void 0,
					done: true
				});
				return new Promise((resolve, reject) => {
					waiting = {
						resolve,
						reject
					};
				});
			},
			return() {
				t.cancelled = true;
				if (!done && !err && !self.inTransaction && self.isPooled) self.cancelTask(t, Object.assign(/* @__PURE__ */ new Error("stream closed early"), { name: "AbortError" }));
				if (paused) {
					paused = false;
					try {
						self.socket?.resume();
					} catch {}
				}
				return Promise.resolve({
					value: void 0,
					done: true
				});
			}
		};
	}
	/** COPY … TO STDOUT as a RAW byte relay — the sending half of a direct copy pipe:
	*
	*      await target.copyFrom('copy t from stdin (format binary)',
	*                            source.copyTo('copy t to stdout (format binary)'))
	*
	*  Chunks are opaque bytes with NO row/boundary alignment guarantee (copyFrom is equally
	*  boundary-agnostic); nothing is decoded, so memory stays bounded regardless of table size.
	*  Buffered bytes above `highWaterMark` (default 512KB) pause the socket where the transport
	*  supports pause/resume (node does); `result` resolves with the final 'COPY n' tag. Runs SOLO
	*  on the connection like copyFrom — pool users should check a connection out. On a pooled
	*  connection, break/return() cancels the COPY like timeout/signal do (CancelRequest where the
	*  transport has one, else the grace-timer teardown). On a single connection or inside a
	*  transaction, it ends without a cancel. The driver drops the remaining frames while the server
	*  finishes the copy. A single connection cannot cancel, and a cancel inside a transaction would
	*  abort the transaction. COPY accepts no $n params — any dynamic values must be inlined with care. */
	copyTo(sql, opts = {}) {
		const self = this;
		let chunks = [];
		let buffered = 0;
		let waiting = null;
		let done = false, err = null, paused = false;
		const HWM = opts.highWaterMark ?? 524288;
		let resolveResult, rejectResult;
		const result = new Promise((res, rej) => {
			resolveResult = res;
			rejectResult = rej;
		});
		result.catch(() => {});
		const resume = () => {
			if (paused) {
				paused = false;
				try {
					self.socket?.resume?.();
				} catch {}
			}
		};
		const drain = () => {
			const v = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks);
			chunks = [];
			buffered = 0;
			resume();
			return v;
		};
		const t = {
			sql,
			params: [],
			mode: "array",
			rows: [],
			stream: true,
			copyOut: true,
			timeout: opts.timeout,
			signal: opts.signal,
			onCopyData(chunk) {
				if (waiting) {
					const w = waiting;
					waiting = null;
					w.resolve({
						value: chunk,
						done: false
					});
					return;
				}
				chunks.push(chunk);
				buffered += chunk.length;
				if (buffered > HWM && !paused && self.socket) {
					paused = true;
					try {
						self.socket.pause?.();
					} catch {}
				}
			},
			streamEnd(s) {
				done = true;
				resolveResult({
					command: s.command ?? null,
					rowCount: s.rowCount ?? null
				});
				if (waiting) {
					const w = waiting;
					waiting = null;
					w.resolve({
						value: void 0,
						done: true
					});
				}
			},
			streamError(e) {
				err = e;
				rejectResult(e);
				if (waiting) {
					const w = waiting;
					waiting = null;
					w.reject(e);
				}
			}
		};
		if (this.state === "closed") {
			err = markConnectionLost(/* @__PURE__ */ new Error("connection is closed"));
			rejectResult(err);
		} else if (!this.armSignal(t)) {
			this.queue.push(t);
			this.processQueue();
		}
		const it = {
			[Symbol.asyncIterator]() {
				return it;
			},
			next() {
				if (chunks.length) return Promise.resolve({
					value: drain(),
					done: false
				});
				if (err) return Promise.reject(err);
				if (done) return Promise.resolve({
					value: void 0,
					done: true
				});
				return new Promise((resolve, reject) => {
					waiting = {
						resolve,
						reject
					};
				});
			},
			return() {
				const isRunning = !done && !err;
				t.cancelled = true;
				chunks = [];
				buffered = 0;
				resume();
				done = true;
				if (isRunning && !self.inTransaction && self.isPooled) self.cancelTask(t, Object.assign(/* @__PURE__ */ new Error("copy closed early"), { name: "AbortError" }));
				return Promise.resolve({
					value: void 0,
					done: true
				});
			},
			result
		};
		return it;
	}
	async end() {
		if (this.state === "closed") return;
		this.ended = true;
		clearTimeout(this.connTimer);
		const e = /* @__PURE__ */ new Error("connection ended (end() called)");
		try {
			this.socket?.write(W.terminate());
		} catch {}
		this.state = "closed";
		if (this.connecting) {
			this.connecting = false;
			const rj = this.attemptReject;
			this.attemptResolve = this.attemptReject = void 0;
			rj?.(e);
		}
		this.settlePending(e);
		this.clearPendingCancel();
		await new Promise((r) => {
			let fin = false;
			let safety;
			const done = () => {
				if (fin) return;
				fin = true;
				if (safety !== void 0) clearTimeout(safety);
				r();
			};
			try {
				this.socket?.end(done);
			} catch {
				done();
			}
			if (!fin) safety = setTimeout(done, 1e3);
		});
		try {
			this.socket?.destroy();
		} catch {}
	}
};
addBrand(Connection, "Connection");
function createDecodeState(config) {
	const decoders = buildDecoders(config.types, config.jsonBigints);
	return {
		decoders,
		rowMappers: new RowMappers(config.decode, decoders)
	};
}
/** Creates a connection that a pool owns. Only such a connection cancels its queries. */
function createPooledConnection(config, decode) {
	const conn = new Connection(config, decode);
	pooledConnections.add(conn);
	return conn;
}
//#endregion
export { Connection, NEON_PROXY, RESULT_FIELDS, behindPoolerOf, bulkIsChunked, createDecodeState, createPooledConnection, getDefaultTransport, inTransactionLevel, isUntrustedCertificate, pipelineDepthOf, prepareOf, registerDefaultTransport, resultFields, styleStartupParams, transactionLevel, viaNeonProxy };
