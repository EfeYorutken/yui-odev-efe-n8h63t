import { md5Password, parseSaslMechanisms, peerCertDer, scramForChannel } from "./auth.js";
import { addBrand } from "./brand.js";
import { buildDecoders, hasTypeDefinition, pickDecoder, replBinaryFor, replBinaryForCol, tagArrayCol } from "./decode.js";
import { Parser, W, parseDataRow, parseRowDescription } from "./protocol.js";
import { PgError, parseErrorFields } from "./errors.js";
import { shapeCols } from "./spec.js";
import { resolveUrl } from "./url.js";
import { getDefaultTransport, styleStartupParams, viaNeonProxy } from "./connection.js";
//#region src/replication.ts
const PG_EPOCH_US = 946684800000000n;
const lsnToString = (lsn) => `${(lsn >> 32n).toString(16).toUpperCase()}/${(lsn & 4294967295n).toString(16).toUpperCase()}`;
const lsnFromString = (s) => {
	const [hi, lo] = s.split("/");
	return BigInt(parseInt(hi, 16)) << 32n | BigInt(parseInt(lo, 16));
};
const toLsn = (v) => typeof v === "bigint" ? v : lsnFromString(v);
/** The SERVER ended the replication stream (`CopyDone`): clean primary shutdown, failover, or a
*  pooler closing the copy. The consumer must react (re-`start()` or reconnect) — the slot keeps
*  retaining WAL either way — so this is a THROW, not a clean return (`for await` discards return
*  values). The connection has finished the `CopyDone` handshake and is reusable for `start()`. */
var ReplicationStreamEnded = class extends Error {
	reason = "copy-done";
	constructor() {
		super("@drizzle/postgres: server ended the replication stream (CopyDone) — start() again or reconnect to resume");
	}
};
addBrand(ReplicationStreamEnded, "ReplicationStreamEnded");
/** A `CommandComplete`/`ReadyForQuery` frame arrived during copy mode without a preceding server
*  `CopyDone` (`'c'`) — `START_REPLICATION` was accepted but streaming never began. The one known
*  cause: PostgreSQL BUG #18754 (open PG14-18) — a second `START_REPLICATION` on one walsender
*  session never re-arms the `streamingDone` flags left set. Unlike {@link ReplicationStreamEnded} (reusable), this connection hits the same bug again — reconnect instead. */
var ReplicationSessionSpent = class extends Error {
	reason = "session-spent";
	constructor() {
		super("@drizzle/postgres: server ended the session without a CopyDone (PostgreSQL BUG #18754 — a second START_REPLICATION on one walsender connection never re-arms streaming) — reconnect rather than calling start() again on this connection");
	}
};
addBrand(ReplicationSessionSpent, "ReplicationSessionSpent");
/** No message — not even a keepalive — arrived for `receiveTimeoutMs`: the connection is presumed
*  dead. The slot keeps retaining WAL; reconnect and `start()` again, raising `receiveTimeoutMs` if this fires on a healthy link. */
var ReplicationReceiveTimeout = class extends Error {
	ms;
	reason = "receive-timeout";
	constructor(ms) {
		super(`@drizzle/postgres: no message received for ${ms}ms (receiveTimeoutMs) — the connection is presumed dead; reconnect, or raise receiveTimeoutMs relative to the server's wal_sender_timeout`);
		this.ms = ms;
	}
};
addBrand(ReplicationReceiveTimeout, "ReplicationReceiveTimeout");
const SLOT_NAME = /^[a-z0-9_]{1,63}$/;
/** A replication slot name outside Postgres's allowed set (`[a-z0-9_]`, 1-63 chars) — rejected
*  before any `CREATE_REPLICATION_SLOT` / `DROP_REPLICATION_SLOT` / `START_REPLICATION` command is sent. */
var InvalidSlotName = class extends Error {
	slot;
	reason = "invalid-slot-name";
	constructor(slot) {
		super(`@drizzle/postgres: invalid replication slot name ${JSON.stringify(slot)} — Postgres allows only lower-case letters, digits and underscore, 1 to 63 characters`);
		this.slot = slot;
	}
};
addBrand(InvalidSlotName, "InvalidSlotName");
const checkSlot = (s) => {
	if (!SLOT_NAME.test(s)) throw new InvalidSlotName(s);
	return s;
};
/** `command()` or a second `start()` was called while a `start()` stream holds the connection. A
*  `start()` generator reserves the connection from its first `next()` — not merely once the stream
*  goes live — because a second `start()` or `command()` would drain the same message queue the
*  reservation's own catalog probes use. Finish the stream or `end()` the connection, then retry. */
var ReplicationBusy = class extends Error {
	reason = "streaming";
	constructor() {
		super("@drizzle/postgres: a start() stream is already active on this connection — finish the stream (break/return the iterator) or end() the connection before another start() or command()");
	}
};
addBrand(ReplicationBusy, "ReplicationBusy");
/** A named publication in `start()`'s publications list does not exist right now — caught by an
*  unconditional catalog probe before `START_REPLICATION` is sent, since pgoutput itself only
*  reports this lazily (PG14-17) or not at all (PG18). See {@link StartOptions.publications} for
*  the historical-snapshot case this probe can't cover. */
var PublicationMissing = class extends Error {
	publications;
	reason = "publication-missing";
	constructor(publications) {
		super(`@drizzle/postgres: publication ${publications.map((p) => JSON.stringify(p)).join(", ")} does not exist — create it before start(), or remove it from publications`);
		this.publications = publications;
	}
};
addBrand(PublicationMissing, "PublicationMissing");
/** `start({ publications: [] })` — no publication to subscribe. There is no wire form for this:
*  pgoutput reads an empty `publication_names` list as absent. A publication that EXISTS but
*  publishes no tables is a different, legal case — it warns (see {@link ReplicationWarning}) and streams. */
var PublicationEmpty = class extends Error {
	reason = "publications-empty";
	constructor() {
		super("@drizzle/postgres: publications is empty — pgoutput needs at least one publication to stream");
	}
};
addBrand(PublicationEmpty, "PublicationEmpty");
/** A `start({ shapes })` entry could not be resolved: a duplicate `schema.table`, a rejected type
*  or decode target, or a `Collect()` group (can't apply to a single replication row). Thrown
*  before `CREATE_REPLICATION_SLOT` is sent — a deterministic consumer bug, not one that retries away. */
var InvalidReplicationShape = class extends Error {
	reason = "invalid-shape";
	constructor(message) {
		super(message);
	}
};
addBrand(InvalidReplicationShape, "InvalidReplicationShape");
/** Open a logical-replication connection (walsender). One purpose per connection: this cannot
*  run extended-protocol queries — use a normal `connect()` alongside it. */
async function replication(config = {}) {
	const c = new ReplicationConnection(typeof config === "string" ? { url: config } : config);
	await c.connect();
	return c;
}
const deliverWarning = (cb, w) => {
	if (!cb) return;
	try {
		cb(w);
	} catch (e) {
		console.error("@drizzle/postgres: onWarning callback threw", e);
	}
};
const sameValue = (a, b) => {
	if (Object.is(a, b)) return true;
	if (a instanceof Date && b instanceof Date) return Object.is(a.getTime(), b.getTime());
	if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
		const x = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
		const y = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
		if (x.length !== y.length) return false;
		for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
		return true;
	}
	return false;
};
var ReplicationConnection = class {
	cfg;
	decoders;
	socket = null;
	parser = new Parser();
	q = [];
	wake = null;
	err = null;
	ended = false;
	scramState;
	relations = /* @__PURE__ */ new Map();
	shaped = /* @__PURE__ */ new Map();
	lastReceived = 0n;
	flushed = 0n;
	lastDeliveredEnd = 0n;
	lastDeliveredStart = 0n;
	binaryMode = false;
	hydrateToast = true;
	warn;
	warned = /* @__PURE__ */ new Set();
	leafPartitions = /* @__PURE__ */ new Map();
	serverMajor = 0;
	lastMessageAt = 0;
	qPaused = false;
	qBytes = 0;
	maxQueue = Infinity;
	streaming = false;
	copyOpen = false;
	timers = [];
	keepAlive;
	constructor(config = {}) {
		const rc = resolveUrl(config);
		if (rc.channelBinding === "require" && !rc.socket && (!rc.ssl || rc.ssl === "disable")) throw new Error("@drizzle/postgres: channel_binding=require needs TLS — the binding is a property of the TLS channel. Enable `ssl`, or use `channel_binding=prefer` to connect unbound.");
		const user = rc.user || process.env.PGUSER || process.env.USER || process.env.USERNAME || "postgres";
		this.decoders = buildDecoders(rc.types, rc.jsonBigints);
		this.keepAlive = rc.keepAlive;
		this.cfg = {
			host: rc.host || process.env.PGHOST || "localhost",
			port: rc.port || Number(process.env.PGPORT) || 5432,
			user,
			password: rc.password ?? process.env.PGPASSWORD ?? "",
			database: rc.database || process.env.PGDATABASE || user,
			ssl: rc.ssl && rc.ssl !== "disable" ? rc.ssl : false,
			applicationName: rc.applicationName || "postgres-replication",
			connectTimeout: rc.connectTimeout ?? 3e4,
			options: ((o) => {
				if (o?.includes("\0")) throw new Error("@drizzle/postgres: startup parameter options contains NUL byte (0x00)");
				return o;
			})(rc.options),
			channelBinding: rc.channelBinding,
			path: rc.path,
			socket: rc.socket,
			decoders: this.decoders,
			prepare: false,
			binaryParams: false,
			pipelineDepth: 1,
			pipelineAuto: false,
			pipelineFlush: "sync",
			temporal: "date",
			int8: "bigint",
			textValues: false,
			resultFields: false,
			reuseBinaryOids: /* @__PURE__ */ new Set(),
			reconnect: {
				enabled: false,
				base: 0,
				max: 0,
				maxRetries: 0
			},
			plugins: []
		};
	}
	/** Current stream position (highest LSN seen) and acknowledged position, as `'X/Y'` strings. */
	get lastReceivedLsn() {
		return lsnToString(this.lastReceived);
	}
	get flushedLsn() {
		return lsnToString(this.flushed);
	}
	async connect() {
		const transport = this.cfg.socket ? null : getDefaultTransport();
		if (!this.cfg.socket && !transport) throw new Error("@drizzle/postgres: no transport — import Drizzle Postgres (node) or pass config.socket");
		const ac = new AbortController();
		const timer = setTimeout(() => {
			ac.abort();
			this.fail(/* @__PURE__ */ new Error(`replication connect timed out after ${this.cfg.connectTimeout}ms`));
		}, this.cfg.connectTimeout);
		try {
			this.socket = this.cfg.socket ? await this.cfg.socket() : await transport(this.cfg, ac.signal);
			if (this.keepAlive) {
				const delay = typeof this.keepAlive === "object" ? this.keepAlive.initialDelayMs ?? 0 : 0;
				try {
					this.socket.setKeepAlive?.(true, delay);
				} catch {}
			}
			this.socket.on("data", (d) => this.onData(d));
			this.socket.on("error", (e) => this.fail(e));
			this.socket.on("close", () => {
				if (!this.ended) this.fail(this.err ?? /* @__PURE__ */ new Error("replication connection closed unexpectedly"));
			});
			this.socket.write(W.startup({
				user: this.cfg.user,
				database: this.cfg.database,
				application_name: this.cfg.applicationName,
				replication: "database",
				...styleStartupParams(this.cfg.options, false, viaNeonProxy(this.cfg.host, this.cfg.socket))
			}));
			for (;;) {
				const m = await this.next();
				if (!m) throw new Error("@drizzle/postgres: replication connection ended during startup");
				if (m.type === "R") {
					this.auth(m.body);
					continue;
				}
				if (m.type === "E") throw new PgError(parseErrorFields(m.body));
				if (m.type === "Z") break;
			}
		} finally {
			clearTimeout(timer);
		}
	}
	auth(body) {
		const code = body.readInt32BE(0);
		const sock = this.socket;
		switch (code) {
			case 0: return;
			case 3:
				sock.write(W.password(this.cfg.password));
				return;
			case 5:
				sock.write(W.password(md5Password(this.cfg.user, this.cfg.password, body.subarray(4, 8))));
				return;
			case 10:
				this.scramState = scramForChannel(this.cfg.password, parseSaslMechanisms(body), this.cfg.channelBinding ?? "prefer", peerCertDer(this.socket));
				sock.write(W.saslInitial(this.scramState.mechanism, this.scramState.clientFirst));
				return;
			case 11:
				sock.write(W.saslResponse(this.scramState.continue(body.subarray(4).toString("utf8"))));
				return;
			case 12:
				this.scramState.final(body.subarray(4).toString("utf8"));
				return;
			default: throw new Error("unsupported authentication request: " + code);
		}
	}
	onData(d) {
		this.lastMessageAt = Date.now();
		let msgs;
		try {
			msgs = this.parser.push(Buffer.from(d));
		} catch (e) {
			this.fail(e);
			return;
		}
		if (msgs.length) {
			this.q.push(...msgs);
			for (const m of msgs) this.qBytes += m.body.length + 5;
			if (this.qBytes > this.maxQueue && !this.qPaused) {
				this.qPaused = true;
				try {
					this.socket?.pause?.();
				} catch {}
			}
		}
		const w = this.wake;
		this.wake = null;
		w?.();
	}
	fail(e) {
		this.err ??= e;
		const w = this.wake;
		this.wake = null;
		w?.();
	}
	forceResume() {
		if (!this.qPaused) return;
		this.qPaused = false;
		try {
			this.socket?.resume?.();
		} catch {}
	}
	param(b) {
		let z = 0;
		while (b[z] !== 0) z++;
		if (b.toString("latin1", 0, z) !== "server_version") return;
		let e = z + 1;
		while (b[e] !== 0) e++;
		this.serverMajor = parseInt(b.toString("latin1", z + 1, e), 10) || 0;
	}
	/** Next protocol message; null once {@link ReplicationConnection.end} was called and the queue
	*  is drained — so a parked consumer finishes deterministically instead of waiting for a keepalive timer over a dead socket. */
	async next() {
		for (;;) {
			const m = this.q.shift();
			if (m) {
				this.qBytes -= m.body.length + 5;
				if (this.qPaused && this.qBytes < this.maxQueue / 2) this.forceResume();
				if (m.type === "S") {
					this.param(m.body);
					continue;
				}
				if (m.type === "K" || m.type === "N" || m.type === "A") continue;
				return m;
			}
			if (this.err) throw this.err;
			if (this.ended) return null;
			await new Promise((r) => {
				this.wake = r;
			});
		}
	}
	frame(type, payload) {
		const head = Buffer.allocUnsafe(5);
		head.write(type, 0, "latin1");
		head.writeInt32BE(payload.length + 4, 1);
		this.socket?.write(Buffer.concat([head, payload]));
	}
	async exitCopyModeIfOpen() {
		if (!this.copyOpen) return;
		this.copyOpen = false;
		try {
			this.frame("c", Buffer.alloc(0));
			for (;;) {
				const n = await this.next();
				if (!n || n.type === "Z") break;
			}
		} catch {}
	}
	/** Simple-protocol command: the walsender grammar (`IDENTIFY_SYSTEM`, `CREATE_REPLICATION_SLOT`, …)
	*  or plain SQL — the logical walsender accepts both. Rows come back as text. */
	async command(sql) {
		if (this.streaming) throw new ReplicationBusy();
		return this.run(sql);
	}
	async run(sql) {
		await this.exitCopyModeIfOpen();
		this.frame("Q", Buffer.from(sql + "\0", "utf8"));
		let columns = [];
		const rows = [];
		let err = null;
		for (;;) {
			const m = await this.next();
			if (!m) throw new Error("@drizzle/postgres: replication connection ended");
			if (m.type === "T") columns = parseRowDescription(m.body).map((f) => f.name);
			else if (m.type === "D") rows.push(parseDataRow(m.body).map((c) => c === null ? null : c.toString("utf8")));
			else if (m.type === "E") err = new PgError(parseErrorFields(m.body));
			else if (m.type === "Z") break;
			else if (m.type === "W") {
				this.q.unshift(m);
				this.qBytes += m.body.length + 5;
				break;
			}
		}
		if (err) throw err;
		return {
			columns,
			rows
		};
	}
	async identify() {
		const r = await this.command("IDENTIFY_SYSTEM");
		const row = Object.fromEntries(r.columns.map((c, i) => [c, r.rows[0][i]]));
		return {
			systemId: row.systemid,
			timeline: Number(row.timeline),
			xlogpos: row.xlogpos,
			dbname: row.dbname ?? null
		};
	}
	async createSlot(name, opts = {}) {
		checkSlot(name);
		const snap = opts.snapshot === "export" ? "EXPORT_SNAPSHOT" : "NOEXPORT_SNAPSHOT";
		const r = await this.command(`CREATE_REPLICATION_SLOT ${name}${opts.temporary ? " TEMPORARY" : ""} LOGICAL pgoutput ${snap}`);
		const row = Object.fromEntries(r.columns.map((c, i) => [c, r.rows[0][i]]));
		return {
			slot: row.slot_name,
			consistentPoint: row.consistent_point,
			snapshot: row.snapshot_name ?? null
		};
	}
	async dropSlot(name, opts = {}) {
		checkSlot(name);
		await this.command(`DROP_REPLICATION_SLOT ${name}${opts.wait ? " WAIT" : ""}`);
	}
	/** Consumer acknowledgement: everything <= the value is durably processed — ack a commit's
	*  `endLsn`. Forgiving: a value inside the LAST delivered commit's record (`[lsn, endLsn)`) counts
	*  as that commit's `endLsn`, so acking `e.lsn` by mistake still fully acks a sequential stream.
	*  Advances the slot's `confirmed_flush` (releases WAL) on the next status message. */
	ack(lsn) {
		let v = toLsn(lsn);
		if (v >= this.lastDeliveredStart && v < this.lastDeliveredEnd) v = this.lastDeliveredEnd;
		if (v > this.flushed) {
			this.flushed = v;
			this.sendStatus();
		}
	}
	/** `START_REPLICATION`: an async stream of decoded {@link ReplicationEvent}s (proto v1 + messages).
	*  Tuple values decode via the driver's text decoder catalog (`config.types` honored).
	*  At-least-once: unacked events replay after a reconnect — dedupe by commit LSN. */
	/** Whether the ACTIVE `start()` stream negotiated binary tuples (resolved `'auto'` included). */
	get binaryTuples() {
		return this.binaryMode;
	}
	async *start(opts) {
		if (this.streaming) throw new ReplicationBusy();
		this.streaming = true;
		const onAbort = () => this.end();
		try {
			checkSlot(opts.slot);
			if (opts.signal?.aborted) return;
			const from = opts.from !== void 0 ? toLsn(opts.from) : 0n;
			const pubs = opts.publications.map((p) => `"${p.replace(/"/g, "\"\"")}"`).join(",").replace(/'/g, "''");
			this.shaped.clear();
			this.relations.clear();
			this.warned.clear();
			for (const s of opts.shapes ?? []) {
				const schema = s.schema ?? "public";
				if (this.shaped.has(schema + "\0" + s.table)) throw new InvalidReplicationShape(`@drizzle/postgres: duplicate replication shape for ${schema}.${s.table}`);
				let cols;
				try {
					cols = shapeCols(s.shape);
				} catch (e) {
					throw e instanceof Error ? new InvalidReplicationShape(e.message) : e;
				}
				for (const c of cols) if (c.path) throw new InvalidReplicationShape(`@drizzle/postgres: replication shape for ${schema}.${s.table}: Collect() groups several result columns and can't apply to a replication row (group ${JSON.stringify(c.path[0])})`);
				const keys = new Set(cols.map((c) => c.name));
				for (const k of Object.keys(s.columns ?? {})) if (!keys.has(k)) throw new Error(`@drizzle/postgres: replication shape for ${schema}.${s.table}: columns maps ${JSON.stringify(k)} but the shape has no such key`);
				if (s.key && s.key.length === 0) throw new Error(`@drizzle/postgres: replication shape for ${schema}.${s.table}: key is an empty array — declare at least one shape key or omit key`);
				for (const k of s.key ?? []) if (!keys.has(k)) throw new Error(`@drizzle/postgres: replication shape for ${schema}.${s.table}: key lists ${JSON.stringify(k)} but the shape has no such key`);
				this.shaped.set(schema + "\0" + s.table, {
					cols,
					columns: s.columns,
					key: s.key
				});
			}
			if (opts.publications.length === 0) throw new PublicationEmpty();
			const pubLits = opts.publications.map((p) => `'${p.replace(/'/g, "''")}'`).join(",");
			const pubProbe = await this.run(`select n.name, p.oid is not null as present, coalesce(t.cnt, 0)::text from unnest(array[${pubLits}]::text[]) as n(name) left join pg_publication p on p.pubname = n.name left join (select pubname, count(*)::int as cnt from pg_publication_tables group by 1) t on t.pubname = n.name`);
			const missingPubs = [];
			for (const row of pubProbe.rows) {
				const [name, present, tables] = row;
				if (present !== "t") {
					missingPubs.push(name);
					continue;
				}
				if (tables === "0") deliverWarning(opts.onWarning, {
					kind: "publication-empty",
					publication: name,
					message: `@drizzle/postgres: publication ${JSON.stringify(name)} exists but publishes no tables — the stream will start but deliver nothing until it does`
				});
			}
			if (missingPubs.length) throw new PublicationMissing(missingPubs);
			const leaves = /* @__PURE__ */ new Map();
			if (opts.onWarning) {
				const leafProbe = await this.run(`select distinct pt.schemaname, pt.tablename, p.pubname from pg_publication p join pg_publication_tables pt on pt.pubname = p.pubname join pg_namespace n on n.nspname = pt.schemaname join pg_class c on c.relnamespace = n.oid and c.relname = pt.tablename where not p.pubviaroot and c.relispartition and p.pubname in (${pubLits})`);
				for (const row of leafProbe.rows) {
					const [schema, table, pub] = row;
					leaves.set(schema + "\0" + table, pub);
				}
			}
			this.leafPartitions = leaves;
			const want = opts.binary ?? "auto";
			let bin = want === true;
			if (want === "auto" && this.serverMajor >= 14) {
				const lits = opts.publications.map((p) => `'${p.replace(/'/g, "''")}'`).join(",");
				const probe = await this.run(`select distinct a.atttypid from pg_publication_tables pt join pg_namespace n on n.nspname = pt.schemaname join pg_class c on c.relnamespace = n.oid and c.relname = pt.tablename join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped where pt.pubname in (${lits})`);
				bin = probe.rows.length > 0 && probe.rows.every((r) => replBinaryFor(Number(r[0]), this.decoders) !== null) && [...this.shaped.values()].every(({ cols }) => cols.every((c) => c.oid === 0 && !hasTypeDefinition(c) || replBinaryForCol(c, this.decoders) !== null));
			}
			this.binaryMode = bin;
			this.hydrateToast = opts.hydrateToast !== false;
			this.warn = opts.onWarning;
			if (opts.signal?.aborted) return;
			const mqb = opts.maxQueueBytes ?? 67108864;
			this.maxQueue = Number.isFinite(mqb) && mqb > 0 ? mqb : mqb === Infinity ? Infinity : 67108864;
			opts.signal?.addEventListener("abort", onAbort, { once: true });
			const sql = `START_REPLICATION SLOT ${opts.slot} LOGICAL ${lsnToString(from)} (proto_version '1', publication_names '${pubs}'${opts.messages === false ? "" : ", messages 'true'"}${bin ? ", binary 'true'" : ""})`;
			this.frame("Q", Buffer.from(sql + "\0", "utf8"));
			let setupErr = null;
			for (;;) {
				const m = await this.next();
				if (!m) return;
				if (m.type === "W") {
					this.copyOpen = true;
					break;
				}
				if (m.type === "E") {
					setupErr = new PgError(parseErrorFields(m.body));
					continue;
				}
				if (m.type === "Z") throw setupErr ?? /* @__PURE__ */ new Error("@drizzle/postgres: START_REPLICATION returned no CopyBothResponse");
			}
			opts.onReady?.();
			const idleAck = opts.idleAck !== false;
			this.timers.push(setInterval(() => this.sendStatus(), opts.statusIntervalMs ?? 1e4));
			this.lastMessageAt = Date.now();
			const recvMs = opts.receiveTimeoutMs ?? 0;
			if (recvMs > 0) this.timers.push(setInterval(() => {
				if (this.qPaused) {
					this.lastMessageAt = Date.now();
					return;
				}
				if (Date.now() - this.lastMessageAt >= recvMs) this.fail(new ReplicationReceiveTimeout(recvMs));
			}, Math.max(250, Math.min(recvMs / 2, 5e3))));
			for (;;) {
				const m = await this.next();
				if (!m) return;
				if (m.type === "E") throw new PgError(parseErrorFields(m.body));
				if (m.type === "c") {
					this.copyOpen = false;
					try {
						this.frame("c", Buffer.alloc(0));
						for (;;) {
							const n = await this.next();
							if (!n || n.type === "Z") break;
						}
					} catch {}
					throw new ReplicationStreamEnded();
				}
				if (m.type === "C" || m.type === "Z") {
					this.copyOpen = false;
					if (m.type === "C") for (;;) {
						const n = await this.next();
						if (!n || n.type === "Z") break;
					}
					throw new ReplicationSessionSpent();
				}
				if (m.type !== "d") continue;
				const p = m.body;
				if (p[0] === 107) {
					const walEnd = p.readBigUInt64BE(1);
					if (walEnd > this.lastReceived) this.lastReceived = walEnd;
					if (idleAck && this.flushed >= this.lastDeliveredEnd && walEnd > this.flushed) this.flushed = walEnd;
					if (p[17] === 1) this.sendStatus();
					continue;
				}
				if (p[0] !== 119) continue;
				const walStart = p.readBigUInt64BE(1);
				if (walStart > this.lastReceived) this.lastReceived = walStart;
				const e = this.decode(p.subarray(25));
				if (e) {
					if (e.kind === "commit") {
						const end = lsnFromString(e.endLsn);
						if (end > this.lastDeliveredEnd) {
							this.lastDeliveredStart = lsnFromString(e.lsn);
							this.lastDeliveredEnd = end;
						}
					}
					yield e;
				}
			}
		} finally {
			this.streaming = false;
			this.warn = void 0;
			this.forceResume();
			this.maxQueue = Infinity;
			this.qBytes = this.q.reduce((n, m) => n + m.body.length + 5, 0);
			this.clearTimers();
			opts.signal?.removeEventListener("abort", onAbort);
		}
	}
	sendStatus() {
		const b = Buffer.allocUnsafe(34);
		b.write("r", 0, "latin1");
		b.writeBigUInt64BE(this.lastReceived, 1);
		b.writeBigUInt64BE(this.flushed, 9);
		b.writeBigUInt64BE(this.flushed, 17);
		b.writeBigUInt64BE(BigInt(Date.now()) * 1000n - PG_EPOCH_US, 25);
		b[33] = 0;
		try {
			this.frame("d", b);
		} catch {}
	}
	decode(b) {
		const tag = String.fromCharCode(b[0]);
		let off = 1;
		const cstr = () => {
			let e = off;
			while (b[e] !== 0) e++;
			const s = b.toString("utf8", off, e);
			off = e + 1;
			return s;
		};
		const ts = (us) => new Date(Number((us + PG_EPOCH_US) / 1000n));
		const tsUs = (us) => Number(us + PG_EPOCH_US);
		const tuple = (rel) => {
			const n = b.readInt16BE(off);
			off += 2;
			const row = {};
			const unchanged = [];
			for (let i = 0; i < n; i++) {
				const name = rel.names[i] ?? String(i);
				const k = b[off];
				off += 1;
				if (k === 110) row[name] = null;
				else if (k === 117) unchanged.push(name);
				else {
					const len = b.readInt32BE(off);
					off += 4;
					if (k === 98) {
						const bd = rel.bin?.[i];
						if (!bd) throw new Error(`@drizzle/postgres: binary tuple value for ${rel.info.schema}.${rel.info.table}.${name} (oid ${rel.info.columns[i]?.oid}) has no binary decoder for its declared/default decode — start() without binary:true, use a binary-capable shape target, or override config.types for this type`);
						row[name] = bd(b, off, len);
					} else {
						const dec = rel.decoders[i];
						row[name] = dec ? dec(b, off, len) : b.toString("utf8", off, off + len);
					}
					off += len;
				}
			}
			return {
				row,
				unchanged
			};
		};
		const rel = (id) => {
			const r = this.relations.get(id);
			if (!r) throw new Error(`@drizzle/postgres: unannounced relation ${id} — no Relation message was received for it (protocol desync)`);
			return r;
		};
		switch (tag) {
			case "B": return {
				kind: "begin",
				finalLsn: lsnToString(b.readBigUInt64BE(1)),
				commitTime: ts(b.readBigUInt64BE(9)),
				commitTimeUs: tsUs(b.readBigUInt64BE(9)),
				xid: b.readInt32BE(17)
			};
			case "C": return {
				kind: "commit",
				lsn: lsnToString(b.readBigUInt64BE(2)),
				endLsn: lsnToString(b.readBigUInt64BE(10)),
				commitTime: ts(b.readBigUInt64BE(18)),
				commitTimeUs: tsUs(b.readBigUInt64BE(18))
			};
			case "R": {
				const id = b.readInt32BE(off);
				off += 4;
				const schema = cstr(), table = cstr();
				const replicaIdentity = String.fromCharCode(b[off]);
				off += 1;
				const n = b.readInt16BE(off);
				off += 2;
				const columns = [];
				for (let i = 0; i < n; i++) {
					const key = b[off] === 1;
					off += 1;
					const cname = cstr();
					const oid = b.readInt32BE(off);
					off += 8;
					columns.push({
						name: cname,
						oid,
						key
					});
				}
				const info = {
					schema,
					table,
					replicaIdentity,
					columns
				};
				this.relations.set(id, this.relEntry(info));
				this.warnPartition(schema, table);
				return {
					kind: "relation",
					relation: info
				};
			}
			case "I": {
				const r = rel(b.readInt32BE(off));
				off += 5;
				const t = tuple(r);
				return {
					kind: "insert",
					schema: r.info.schema,
					table: r.info.table,
					new: t.row
				};
			}
			case "U": {
				const r = rel(b.readInt32BE(off));
				off += 4;
				let old = null, oldKind = null;
				let k = String.fromCharCode(b[off]);
				off += 1;
				if (k === "K" || k === "O") {
					oldKind = k === "K" ? "key" : "full";
					old = tuple(r).row;
					k = String.fromCharCode(b[off]);
					off += 1;
				}
				if (oldKind !== "full") this.warnIdentity(r, "update");
				const t = tuple(r);
				if (this.hydrateToast && old && oldKind === "full") {
					for (const name of t.unchanged) if (name in old) t.row[name] = old[name];
				}
				let keyChanged;
				if (r.key) keyChanged = oldKind === "key" ? true : oldKind === null ? false : r.key.some((name) => !t.unchanged.includes(name) && !sameValue(old[name], t.row[name]));
				const base = {
					kind: "update",
					schema: r.info.schema,
					table: r.info.table,
					new: t.row,
					unchanged: t.unchanged,
					...r.key ? { keyChanged } : {}
				};
				return old ? {
					...base,
					old,
					oldKind
				} : {
					...base,
					old: null,
					oldKind: null
				};
			}
			case "D": {
				const r = rel(b.readInt32BE(off));
				off += 4;
				const k = String.fromCharCode(b[off]);
				off += 1;
				const oldKind = k === "K" ? "key" : "full";
				if (oldKind !== "full") this.warnIdentity(r, "delete");
				return {
					kind: "delete",
					schema: r.info.schema,
					table: r.info.table,
					old: tuple(r).row,
					oldKind
				};
			}
			case "T": {
				const n = b.readInt32BE(off);
				off += 4;
				const flags = b[off];
				off += 1;
				const tables = [];
				for (let i = 0; i < n; i++) {
					const r = rel(b.readInt32BE(off));
					off += 4;
					tables.push({
						schema: r.info.schema,
						table: r.info.table
					});
				}
				return {
					kind: "truncate",
					tables,
					cascade: (flags & 1) !== 0,
					restartIdentity: (flags & 2) !== 0
				};
			}
			case "M": {
				const transactional = b[off] === 1;
				off += 1;
				const lsn = lsnToString(b.readBigUInt64BE(off));
				off += 8;
				const prefix = cstr();
				const len = b.readInt32BE(off);
				off += 4;
				return {
					kind: "message",
					transactional,
					prefix,
					content: Buffer.from(b.subarray(off, off + len)),
					lsn
				};
			}
			case "O":
			case "Y": return null;
			default: throw new Error(`@drizzle/postgres: unknown pgoutput message '${tag}'`);
		}
	}
	warnIdentity(r, ctx) {
		if (!this.warn) return;
		const { schema, table, replicaIdentity } = r.info;
		const key = "replica-identity\0" + schema + "\0" + table;
		if (this.warned.has(key)) return;
		this.warned.add(key);
		const detail = ctx === "update" ? "the old row is absent or carries only identity-key columns (non-key columns read null meaning not-carried), and unchanged TOASTed columns cannot be filled into new" : "the old row carries only the identity key";
		deliverWarning(this.warn, {
			kind: "replica-identity",
			schema,
			table,
			replicaIdentity,
			message: `@drizzle/postgres: ${schema}.${table} ${ctx} arrived without a full old row (replica identity '${replicaIdentity}') — ${detail}; set REPLICA IDENTITY FULL to receive the full old row`
		});
	}
	warnPartition(schema, table) {
		if (!this.warn) return;
		const pub = this.leafPartitions.get(schema + "\0" + table);
		if (pub === void 0) return;
		const key = "partition-relation\0" + schema + "\0" + table;
		if (this.warned.has(key)) return;
		this.warned.add(key);
		deliverWarning(this.warn, {
			kind: "partition-relation",
			schema,
			table,
			publication: pub,
			message: `@drizzle/postgres: ${schema}.${table} events arrive under the partition's own name because publication ${JSON.stringify(pub)} does not set publish_via_partition_root — create it with publish_via_partition_root = true to receive events under the root's name`
		});
	}
	/** Per-column decoders + output keys for an announced relation. Shape-declared columns decode via
	*  their declared spec — same resolution as a `query() { shape }` — keyed by the SHAPE key
	*  ({@link TableShape.columns} maps key -> SQL column when they differ); the rest via {@link pickDecoder}'s defaults. */
	relEntry(info) {
		const shape = this.shaped.get(info.schema + "\0" + info.table);
		const names = info.columns.map((c) => c.name);
		const bySql = /* @__PURE__ */ new Map();
		if (shape) {
			for (const sc of shape.cols) {
				const sql = shape.columns?.[sc.name] ?? sc.name;
				const i = info.columns.findIndex((c) => c.name === sql);
				if (i < 0) throw new Error(`@drizzle/postgres: replication shape for ${info.schema}.${info.table} declares column ${JSON.stringify(sc.name)}${sql !== sc.name ? ` (-> ${JSON.stringify(sql)})` : ""} but the relation has: ${info.columns.map((c) => c.name).join(", ")}`);
				const prev = bySql.get(sql);
				if (prev) throw new Error(`@drizzle/postgres: replication shape for ${info.schema}.${info.table}: ${JSON.stringify(prev.name)} and ${JSON.stringify(sc.name)} both map to column ${JSON.stringify(sql)}`);
				bySql.set(sql, sc);
				names[i] = sc.name;
			}
			const dup = names.find((n, i) => names.indexOf(n) !== i);
			if (dup !== void 0) throw new Error(`@drizzle/postgres: replication shape for ${info.schema}.${info.table}: output key ${JSON.stringify(dup)} collides with another column — map one of them via columns`);
		}
		const xf = (d, f) => (b, o, l) => f(d(b, o, l));
		const decoders = info.columns.map((c) => {
			const sc = bySql.get(c.name);
			if (!sc) return pickDecoder(tagArrayCol({
				name: c.name,
				oid: c.oid
			}), this.decoders);
			const d = pickDecoder(tagArrayCol({
				...sc,
				oid: sc.oid === 0 ? c.oid : sc.oid,
				format: void 0
			}), this.decoders);
			return sc.xform ? xf(d, sc.xform) : d;
		});
		const bin = this.binaryMode ? info.columns.map((c) => {
			const sc = bySql.get(c.name);
			if (!sc) return replBinaryFor(c.oid, this.decoders);
			const d = sc.oid === 0 && !sc.json && !hasTypeDefinition(sc) ? replBinaryFor(c.oid, this.decoders) : replBinaryForCol(sc, this.decoders);
			return d && sc.xform ? xf(d, sc.xform) : d;
		}) : null;
		if (bin) {
			const i = bin.findIndex((d) => d === null);
			if (i >= 0) throw new Error(`@drizzle/postgres: binary tuple value for ${info.schema}.${info.table}.${names[i]} (oid ${info.columns[i]?.oid}) has no binary decoder for its declared/default decode — start() without binary:true, use a binary-capable shape target, or override config.types for this type`);
		}
		return {
			info,
			names,
			decoders,
			bin,
			key: shape?.key
		};
	}
	clearTimers() {
		for (const t of this.timers) clearInterval(t);
		this.timers.length = 0;
	}
	end() {
		this.ended = true;
		this.clearTimers();
		this.forceResume();
		try {
			this.socket?.write(W.terminate());
		} catch {}
		try {
			this.socket?.end();
		} catch {}
		const w = this.wake;
		this.wake = null;
		w?.();
	}
};
addBrand(ReplicationConnection, "ReplicationConnection");
/** The flat event stream -> per-transaction {@link TransactionBatch}es. begin/commit are consumed
*  onto the envelope (never placed in `events[]`); commit fields land only on the `done:true`
*  chunk. A throw mid-transaction discards buffered events, so nothing partial is ackable.
*
*  A non-transactional `pg_logical_emit_message` arrives outside any begin/commit pair, so there
*  is no batch to hold it and it is DROPPED; a transactional one stays in `events[]`.
*  `maxQueueBytes` bounds the socket's undelivered queue, NOT the assembled batch, so it is not
*  batch memory safety. Unbounded unless `opts.maxEvents` is set, which chunks an oversized
*  transaction into `done:false` pieces then a final `done:true` chunk carrying the commit fields
*  — a transaction that is an exact multiple of `maxEvents` still ends in an empty `done:true` chunk to deliver them. */
async function* batchTransactions(stream, opts = {}) {
	const max = opts.maxEvents && opts.maxEvents > 0 ? opts.maxEvents : Infinity;
	let xid = 0;
	let events = [];
	for await (const e of stream) {
		if (e.kind === "begin") {
			xid = e.xid;
			events = [];
			continue;
		}
		if (e.kind === "commit") {
			yield {
				xid,
				events,
				done: true,
				commitLsn: e.lsn,
				endLsn: e.endLsn,
				commitTime: e.commitTime,
				commitTimeUs: e.commitTimeUs
			};
			events = [];
			continue;
		}
		if (e.kind === "message" && !e.transactional) continue;
		events.push(e);
		if (events.length >= max) {
			yield {
				xid,
				events,
				done: false
			};
			events = [];
		}
	}
}
//#endregion
export { InvalidReplicationShape, InvalidSlotName, PublicationEmpty, PublicationMissing, ReplicationBusy, ReplicationConnection, ReplicationReceiveTimeout, ReplicationSessionSpent, ReplicationStreamEnded, batchTransactions, lsnFromString, lsnToString, replication };
