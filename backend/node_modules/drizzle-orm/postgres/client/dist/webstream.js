import { W } from "./protocol.js";
import { Duplex } from "node:stream";
//#region src/webstream.ts
/** Postgres' STARTTLS exchange over a plaintext socket: send the 8-byte SSLRequest, read the
*  one-byte reply, fail closed on anything but a bare 'S'. Postgres has NO implicit TLS — a
*  `secureTransport: 'on'` socket would send a TLS ClientHello where the server expects a startup
*  packet. Lives here (not cf.ts) so unit tests can import it without the cloudflare:sockets specifier. */
async function negotiateSslRequest(readable, writable) {
	const reader = readable.getReader();
	const writer = writable.getWriter();
	try {
		await writer.write(W.sslRequest());
		const { value, done } = await reader.read();
		if (done || !value || value.byteLength === 0) throw new Error("@drizzle-team/postgres/cf: connection closed during the SSLRequest exchange");
		const b = value[0];
		if (b === 78) throw Object.assign(/* @__PURE__ */ new Error("@drizzle-team/postgres/cf: server refused TLS ('N' to SSLRequest) — sslmode=require cannot proceed (is ssl enabled server-side?)"), { fatal: true });
		if (b !== 83) throw Object.assign(/* @__PURE__ */ new Error(`@drizzle-team/postgres/cf: unexpected SSLRequest reply 0x${b.toString(16)} — not a Postgres server?`), { fatal: true });
		if (value.byteLength > 1) throw new Error("@drizzle-team/postgres/cf: unexpected data after the SSLRequest reply — refusing to upgrade");
	} finally {
		reader.releaseLock();
		writer.releaseLock();
	}
}
/** Sends a CancelRequest and waits until the server closes the connection, which it does only after it
*  has signaled the backend. Sends nothing when the query has ended. */
async function sendCancelRequest(readable, writable, key, isQueryRunning) {
	if (!isQueryRunning()) return;
	const reader = readable.getReader();
	const writer = writable.getWriter();
	try {
		await writer.write(W.cancelRequest(key.pid, key.secret));
		while (!(await reader.read()).done);
	} finally {
		reader.releaseLock();
		writer.releaseLock();
	}
}
function duplexFromWeb(readable, writable) {
	const reader = readable.getReader();
	const writer = writable.getWriter();
	reader.closed?.catch(() => {});
	let pumping = false;
	const duplex = new Duplex({
		allowHalfOpen: false,
		read() {
			if (pumping) return;
			pumping = true;
			(async () => {
				try {
					for (;;) {
						const { value, done } = await reader.read();
						if (done) {
							pumping = false;
							duplex.push(null);
							return;
						}
						if (value === void 0 || value.byteLength === 0) continue;
						if (!duplex.push(Buffer.from(value.buffer, value.byteOffset, value.byteLength))) {
							pumping = false;
							return;
						}
					}
				} catch (e) {
					pumping = false;
					if (!duplex.destroyed) duplex.destroy(e);
				}
			})();
		},
		write(chunk, _enc, cb) {
			writer.write(chunk).then(() => cb(), (e) => cb(e));
		},
		final(cb) {
			if (!writer.close) return cb();
			writer.close().then(() => cb(), () => cb());
		},
		destroy(err, cb) {
			reader.cancel?.().catch(() => {});
			writer.abort?.().catch(() => {});
			cb(err);
		}
	});
	return duplex;
}
//#endregion
export { duplexFromWeb, negotiateSslRequest, sendCancelRequest };
