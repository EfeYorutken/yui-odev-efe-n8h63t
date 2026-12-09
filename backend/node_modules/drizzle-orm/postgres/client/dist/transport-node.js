import { W } from "./protocol.js";
import net from "node:net";
import tls from "node:tls";
//#region src/transport-node.ts
/** sslmode string (or tls.ConnectionOptions) → options for tls.connect (caller adds `socket`).
*  'require'/true encrypt without verifying; 'verify-ca' verifies the chain but not the hostname;
*  'verify-full' verifies both; an object verifies by default and is fully overridable. */
function tlsOptions(ssl, host) {
	const isIP = !!net.isIP(host);
	const servername = isIP ? void 0 : host;
	let o;
	if (ssl === true || ssl === "require") o = {
		servername,
		rejectUnauthorized: false
	};
	else if (ssl === "verify-ca") o = {
		servername,
		rejectUnauthorized: true,
		checkServerIdentity: () => void 0
	};
	else if (ssl === "verify-full") o = {
		servername,
		rejectUnauthorized: true
	};
	else o = {
		servername,
		rejectUnauthorized: true,
		...ssl
	};
	if (o.rejectUnauthorized !== false && isIP && !o.servername && !o.checkServerIdentity) o.checkServerIdentity = (_s, cert) => tls.checkServerIdentity(host, cert);
	return o;
}
/** Open a TCP (or unix) socket, optionally negotiate PG SSLRequest → TLS, and resolve the byte duplex.
*  On `signal` abort (connect deadline / failed attempt) it destroys the socket so a stalled handshake
*  can't leak an open connection (the caller can't reach it — it isn't assigned until this resolves). */
function nodeTransport(cfg, signal) {
	if (typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers") return Promise.reject(Object.assign(/* @__PURE__ */ new Error("@drizzle/postgres: the node TCP transport cannot run on Cloudflare Workers — import from '@drizzle-team/postgres/cf' (cloudflare:sockets); the root entry only routes there when the bundler applies the `workerd` export condition"), { fatal: true }));
	return new Promise((resolve, reject) => {
		const sock = cfg.path ? net.connect({ path: cfg.path }) : net.connect({
			host: cfg.host,
			port: cfg.port
		});
		let tlsSock;
		signal.addEventListener("abort", () => {
			try {
				sock.destroy();
			} catch {}
			try {
				tlsSock?.destroy();
			} catch {}
			reject(/* @__PURE__ */ new Error("connect aborted"));
		}, { once: true });
		sock.once("error", reject);
		sock.once("connect", () => {
			if (!cfg.ssl || cfg.path) return resolve(sock);
			sock.write(W.sslRequest());
			sock.once("data", (buf) => {
				const res = String.fromCharCode(buf[0]);
				if (res === "S") try {
					const secure = tls.connect({
						socket: sock,
						...tlsOptions(cfg.ssl, cfg.host)
					}, () => resolve(secure));
					tlsSock = secure;
					secure.once("error", reject);
				} catch (e) {
					sock.destroy();
					reject(Object.assign(e, { fatal: true }));
				}
				else if (res === "N") reject(Object.assign(/* @__PURE__ */ new Error("server does not support TLS"), { fatal: true }));
				else reject(Object.assign(/* @__PURE__ */ new Error("unexpected SSL response byte: " + res), { fatal: true }));
			});
		});
	});
}
/** Out-of-band CancelRequest on a fresh throwaway connection (mirrors SSL negotiation). Resolves when
*  the server closes that connection, which it does only after it has signaled the backend. */
function nodeCancel(cfg, key, isQueryRunning) {
	return new Promise((resolve, reject) => {
		const cancel = W.cancelRequest(key.pid, key.secret);
		const send = (s) => {
			if (!isQueryRunning()) {
				resolve();
				return s.destroy();
			}
			try {
				s.write(cancel);
			} catch (e) {
				reject(e);
			}
		};
		const host = cfg.address ?? cfg.host;
		const plain = net.connect(cfg.path ? { path: cfg.path } : {
			host,
			port: cfg.port
		}, () => {
			if (!cfg.ssl || cfg.path) return send(plain);
			plain.write(W.sslRequest());
			plain.once("data", (b) => {
				if (String.fromCharCode(b[0]) === "S") {
					const t = tls.connect({
						socket: plain,
						...tlsOptions(cfg.ssl, cfg.host)
					}, () => send(t));
					t.on("error", reject);
				} else send(plain);
			});
		});
		plain.setTimeout(cfg.connectTimeout, () => plain.destroy(/* @__PURE__ */ new Error("cancel request timed out")));
		plain.on("error", reject);
		plain.on("close", () => resolve());
	});
}
//#endregion
export { nodeCancel, nodeTransport, tlsOptions };
