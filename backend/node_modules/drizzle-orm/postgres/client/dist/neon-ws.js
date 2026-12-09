import { defaultDecoders } from "./decode.js";
import { PgError } from "./errors.js";
import { relaxChannelBinding, resolveUrl } from "./url.js";
import { Connection, NEON_PROXY } from "./connection.js";
import { Pool } from "./pool.js";
import { connect as connect$1, createPool as createPool$1 } from "./core.js";
import { Duplex } from "node:stream";
//#region src/neon-ws.ts
function wsErrorCause(ev) {
	const e = ev;
	return e?.error ?? (typeof e?.message === "string" ? e.message : void 0);
}
const causeText = (c) => c instanceof Error ? c.message : typeof c === "string" ? c : "";
const withCause = (msg, cause) => {
	const t = causeText(cause);
	return new Error(t ? `${msg}: ${t}` : msg, cause === void 0 ? void 0 : { cause });
};
function toBuffer(data) {
	if (data instanceof ArrayBuffer) return Buffer.from(data);
	if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
	if (typeof data === "string") return Buffer.from(data, "utf8");
	return Buffer.from(data);
}
function duplexFromWebSocket(ws) {
	ws.binaryType = "arraybuffer";
	const duplex = new Duplex({
		allowHalfOpen: false,
		read() {},
		write(chunk, _enc, cb) {
			try {
				ws.send(chunk);
				cb();
			} catch (e) {
				cb(e);
			}
		},
		final(cb) {
			try {
				ws.close();
			} catch {}
			cb();
		},
		destroy(err, cb) {
			try {
				ws.close();
			} catch {}
			cb(err);
		}
	});
	ws.addEventListener("message", (ev) => {
		duplex.push(toBuffer(ev.data));
	});
	ws.addEventListener("close", () => {
		duplex.push(null);
	});
	ws.addEventListener("error", (ev) => {
		if (duplex.destroyed) return;
		if (duplex.listenerCount("error") === 0) duplex.destroy();
		else duplex.destroy(withCause("@drizzle-team/postgres/neon-ws: websocket error", wsErrorCause(ev)));
	});
	return duplex;
}
function neonSocket(config) {
	const c = resolveUrl(config);
	const host = c.host ?? process.env.PGHOST ?? "localhost";
	const port = c.port ?? (Number(process.env.PGPORT) || 5432);
	const WS = config.webSocketConstructor ?? globalThis.WebSocket;
	if (!WS) throw new Error("@drizzle-team/postgres/neon-ws: no WebSocket constructor available — on Node < 22 pass { webSocketConstructor } (e.g. the 'ws' package)");
	const secure = config.secure ?? true;
	const addr = (config.wsProxy ?? ((h) => `${h}/v2`))(host, port);
	const url = `${secure ? "wss" : "ws"}://${addr}`;
	return () => new Promise((resolve, reject) => {
		let settled = false;
		let ws;
		try {
			ws = new WS(url);
		} catch (e) {
			return reject(e);
		}
		const duplex = duplexFromWebSocket(ws);
		ws.addEventListener("open", () => {
			if (!settled) {
				settled = true;
				resolve(duplex);
			}
		});
		ws.addEventListener("error", (ev) => {
			if (settled) return;
			settled = true;
			reject(withCause(`@drizzle-team/postgres/neon-ws: failed to open WebSocket to ${url}`, wsErrorCause(ev)));
		});
		ws.addEventListener("close", (ev) => {
			if (settled) return;
			settled = true;
			reject(/* @__PURE__ */ new Error(`@drizzle-team/postgres/neon-ws: WebSocket to ${url} closed before opening (code ${ev?.code ?? "unknown"}${ev?.reason ? `: ${ev.reason}` : ""})`));
		});
	});
}
/** Open and authenticate a single connection to Neon over its WebSocket proxy. Accepts a config or a
*  `postgres://…neon.tech/db?sslmode=require` connection string. */
function connect(config = {}) {
	const c = typeof config === "string" ? { url: config } : config;
	return connect$1({
		...relaxChannelBinding(c),
		ssl: false,
		socket: Object.assign(neonSocket(c), { [NEON_PROXY]: true })
	});
}
/** Create a lazy connection pool over Neon's WebSocket proxy. Accepts a config or a connection string. */
function createPool(config = {}) {
	const c = typeof config === "string" ? { url: config } : config;
	return createPool$1({
		...relaxChannelBinding(c),
		ssl: false,
		socket: Object.assign(neonSocket(c), { [NEON_PROXY]: true })
	});
}
//#endregion
export { Connection, PgError, Pool, connect, createPool, defaultDecoders };
