import { addBrand } from "./brand.js";
import { defaultDecoders } from "./decode.js";
import { PgError } from "./errors.js";
import { Connection } from "./connection.js";
import { Pool } from "./pool.js";
import { connect as connect$1, createPool as createPool$1 } from "./core.js";
//#region src/pglite.ts
const T_READY = 90;
const T_ERROR = 69;
const T_PARAM = 83;
const TERMINATE = 88;
const PROTOCOL_3 = 196608;
const IDLE = 73;
const enc = new TextEncoder();
const dec = new TextDecoder();
/** A simple-protocol Query message. */
function queryMessage(sql) {
	const body = enc.encode(sql);
	const m = new Uint8Array(6 + body.length);
	const v = new DataView(m.buffer);
	m[0] = 81;
	v.setUint32(1, 5 + body.length);
	m.set(body, 5);
	return m;
}
/** The messages in a block of backend bytes, as [type, whole message] pairs. */
function* messages(b) {
	const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
	for (let i = 0; i + 5 <= b.length;) {
		const end = i + 1 + v.getUint32(i + 1);
		yield [b[i], b.subarray(i, end)];
		i = end;
	}
}
const isStartup = (m) => m.length >= 8 && new DataView(m.buffer, m.byteOffset, m.byteLength).getUint32(4) === PROTOCOL_3;
/** The key/value pairs of a StartupMessage. */
function startupParams(m) {
	const out = /* @__PURE__ */ new Map();
	const parts = dec.decode(m.subarray(8)).split("\0");
	for (let i = 0; i + 1 < parts.length && parts[i]; i += 2) out.set(parts[i], parts[i + 1]);
	return out;
}
/** The `-c name=value` / `--name=value` settings of an `options` startup parameter (backslash escapes a
*  space or a backslash, as the server parses it). */
function optionSettings(options) {
	const words = [];
	let cur = "";
	let has = false;
	for (let i = 0; i < options.length; i++) {
		const ch = options[i];
		if (ch === "\\" && i + 1 < options.length) {
			cur += options[++i];
			has = true;
		} else if (ch === " " || ch === "	" || ch === "\n") {
			if (has) words.push(cur);
			cur = "";
			has = false;
		} else {
			cur += ch;
			has = true;
		}
	}
	if (has) words.push(cur);
	const out = [];
	for (let i = 0; i < words.length; i++) {
		let w = words[i];
		if (w === "-c" && i + 1 < words.length) w = words[++i];
		else if (w.startsWith("-c")) w = w.slice(2);
		else if (w.startsWith("--")) w = w.slice(2);
		else continue;
		const eq = w.indexOf("=");
		if (eq > 0) out.push([w.slice(0, eq).replaceAll("-", "_"), w.slice(eq + 1)]);
	}
	return out;
}
const SESSION_PARAMS = [
	"application_name",
	"DateStyle",
	"IntervalStyle",
	"statement_timeout",
	"idle_in_transaction_session_timeout"
];
const literal = (s) => `'${s.replaceAll("'", "''")}'`;
const sessions = /* @__PURE__ */ new WeakMap();
/** A Postgres socket whose far end is an in-process PGlite. Use it through createPool()/connect(), or
*  pgliteSocket() for a `socket` factory of your own. */
var PGliteSocket = class {
	#pg;
	#session;
	#listeners = /* @__PURE__ */ new Map();
	#queue = [];
	#previous;
	#draining = false;
	#started = false;
	#closing = false;
	#closed = false;
	#status = IDLE;
	#tail = /* @__PURE__ */ new Uint8Array(6);
	#tailLen = 0;
	#releaseTx = null;
	#endSession;
	constructor(pg) {
		this.#pg = pg;
		let session = sessions.get(pg);
		if (!session) sessions.set(pg, session = {
			live: null,
			ended: Promise.resolve()
		});
		if (session.live && !session.live.#closing) throw new Error("@drizzle-team/postgres/pglite: this PGlite already has a driver connection open. PGlite runs one session, so use one pool (or connection) per instance, and end it before opening another");
		this.#session = session;
		session.live = this;
		this.#previous = session.ended;
		session.ended = new Promise((r) => this.#endSession = r);
	}
	on(event, listener) {
		const list = this.#listeners.get(event);
		if (list) list.push(listener);
		else this.#listeners.set(event, [listener]);
		return this;
	}
	once(event, listener) {
		const wrapped = ((...args) => {
			this.off(event, wrapped);
			listener(...args);
		});
		return this.on(event, wrapped);
	}
	off(event, listener) {
		const list = this.#listeners.get(event);
		const i = list ? list.indexOf(listener) : -1;
		if (i >= 0) list.splice(i, 1);
		return this;
	}
	removeListener(event, listener) {
		return this.off(event, listener);
	}
	listenerCount(event) {
		return this.#listeners.get(event)?.length ?? 0;
	}
	#emit(event, arg) {
		const list = this.#listeners.get(event);
		if (!list) return;
		for (const l of list.slice()) l(arg);
	}
	write(data) {
		if (this.#closing) return false;
		if (data.length === 5 && data[0] === TERMINATE) {
			this.#close();
			return true;
		}
		this.#queue.push(data.slice());
		if (!this.#draining) this.#drain();
		return true;
	}
	end(cb) {
		this.#close();
		if (cb) this.once("close", cb);
		return this;
	}
	destroy(err) {
		if (err && !this.#closing) queueMicrotask(() => this.#emit("error", err));
		this.#close();
		return this;
	}
	pause() {}
	resume() {}
	#close() {
		if (this.#closing) return;
		this.#closing = true;
		this.#queue.length = 0;
		if (!this.#draining) this.#drain();
	}
	async #drain() {
		this.#draining = true;
		try {
			await this.#previous;
			if (!this.#started) await this.#pg.waitReady;
			while (this.#queue.length > 0 || this.#closing && !this.#closed) {
				if (!this.#releaseTx) await this.#holdTx();
				await this.#pg.runExclusive(async () => {
					while (this.#queue.length > 0) await this.#run(this.#queue.shift());
					if (this.#closing) await this.#endSessionState();
				});
				if (this.#status === IDLE || this.#closing) this.#dropTx();
				if (this.#closing) return this.#finish();
			}
		} catch (e) {
			this.#dropTx();
			if (!this.#closing) this.#emit("error", e);
			this.#closing = true;
			this.#finish();
		} finally {
			this.#draining = false;
		}
	}
	#holdTx() {
		const lock = this.#pg._runExclusiveTransaction;
		if (!lock) return Promise.resolve();
		return new Promise((held) => {
			lock.call(this.#pg, () => new Promise((release) => {
				this.#releaseTx = release;
				held();
			}));
		});
	}
	#dropTx() {
		const release = this.#releaseTx;
		this.#releaseTx = null;
		release?.();
	}
	async #run(m) {
		if (!this.#started && isStartup(m)) {
			this.#started = true;
			return this.#startup(m);
		}
		this.#started = true;
		this.#tailLen = 0;
		await this.#pg.execProtocolRawStream(m, { onRawData: (d) => {
			this.#track(d);
			if (!this.#closing) this.#emit("data", d.slice());
		} });
		if (this.#tailLen === 6 && this.#tail[0] === T_READY && this.#tail[4] === 5) this.#status = this.#tail[5];
	}
	async #collect(m) {
		const chunks = [];
		let size = 0;
		await this.#pg.execProtocolRawStream(m, { onRawData: (d) => {
			chunks.push(d.slice());
			size += d.length;
		} });
		if (chunks.length === 1) return chunks[0];
		const out = new Uint8Array(size);
		let at = 0;
		for (const c of chunks) {
			out.set(c, at);
			at += c.length;
		}
		return out;
	}
	#track(d) {
		if (d.length >= 6) {
			this.#tail.set(d.subarray(d.length - 6));
			this.#tailLen = 6;
			return;
		}
		const keep = Math.min(this.#tailLen, 6 - d.length);
		this.#tail.copyWithin(0, this.#tailLen - keep, this.#tailLen);
		this.#tail.set(d, keep);
		this.#tailLen = keep + d.length;
	}
	async #startup(m) {
		const params = startupParams(m);
		const settings = [];
		for (const k of SESSION_PARAMS) {
			const v = params.get(k);
			if (v !== void 0 && v !== "") settings.push([k, v]);
		}
		const options = params.get("options");
		if (options) settings.push(...optionSettings(options));
		const reply = await this.#collect(m);
		let applied = [];
		if (settings.length > 0) {
			const sql = `select ${settings.map(([k, v]) => `set_config(${literal(k)}, ${literal(v)}, false)`).join(", ")}`;
			const res = await this.#collect(queryMessage(sql));
			for (const [type, msg] of messages(res)) {
				if (type === T_ERROR) {
					this.#emit("data", msg.slice());
					this.#closing = true;
					this.#queue.length = 0;
					return;
				}
				if (type === T_PARAM) applied.push(msg.slice());
			}
		}
		const out = [];
		for (const [type, msg] of messages(reply)) {
			if (type === T_READY) out.push(...applied);
			out.push(msg);
			if (type === T_READY) applied = [];
		}
		for (const msg of out) this.#emit("data", msg.slice());
	}
	async #endSessionState() {
		if (!this.#started) return;
		if (this.#status !== IDLE) await this.#collect(queryMessage("ROLLBACK"));
		await this.#collect(queryMessage("DISCARD ALL"));
		this.#status = IDLE;
	}
	#finish() {
		if (this.#closed) return;
		this.#closed = true;
		if (this.#session.live === this) this.#session.live = null;
		this.#endSession();
		queueMicrotask(() => this.#emit("close"));
	}
};
/** A `socket` factory for a PGlite instance, for configs that create connections themselves. */
function pgliteSocket(pg) {
	return () => {
		try {
			return Promise.resolve(new PGliteSocket(pg));
		} catch (e) {
			return Promise.reject(e);
		}
	};
}
const NO_TRANSPORT = { connect: () => Promise.reject(/* @__PURE__ */ new Error("@drizzle-team/postgres/pglite: connections go through the PGlite socket")) };
function pgliteConfig(pg, config) {
	return {
		user: "postgres",
		database: "postgres",
		...config,
		socket: pgliteSocket(pg),
		transport: NO_TRANSPORT,
		reconnect: false
	};
}
/** Open a single connection to an in-process PGlite. */
function connect(pg, config = {}) {
	return connect$1(pgliteConfig(pg, config));
}
/** Create a pool on an in-process PGlite: one connection, which queries share (see the file header). */
function createPool(pg, config = {}) {
	if (config.max !== void 0 && config.max !== 1) throw new TypeError(`@drizzle-team/postgres/pglite: max must be 1 (got ${String(config.max)}): PGlite runs one session`);
	const { reconnect: poolReconnect, ...rest } = config;
	return createPool$1({
		...pgliteConfig(pg, rest),
		max: 1,
		reconnect: poolReconnect
	});
}
addBrand(PGliteSocket, "PGliteSocket");
//#endregion
export { Connection, PGliteSocket, PgError, Pool, connect, createPool, defaultDecoders, pgliteSocket };
