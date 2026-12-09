import { createHash, createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
//#region src/auth.ts
const md5hex = (buf) => createHash("md5").update(buf).digest("hex");
/** 'md5' + md5( md5(password + user) + salt ) */
function md5Password(user, password, salt) {
	const inner = md5hex(Buffer.concat([Buffer.from(password, "utf8"), Buffer.from(user, "utf8")]));
	return "md5" + md5hex(Buffer.concat([Buffer.from(inner, "utf8"), salt]));
}
const saslprep = (s) => s.normalize("NFKC");
const xor = (a, b) => {
	const o = Buffer.alloc(a.length);
	for (let i = 0; i < a.length; i++) o[i] = a[i] ^ b[i];
	return o;
};
const hmac = (key, str) => createHmac("sha256", key).update(str).digest();
const sha256 = (buf) => createHash("sha256").update(buf).digest();
/** Minimal SCRAM-SHA-256[-PLUS] client state machine. The channel binding rides in two places:
*  the gs2 header on client-first, and the c= attribute of client-final = base64(gs2 header +
*  binding data) — inside the signed auth message, so a MITM can't rewrite either. */
function scram(password, opts = {}) {
	const clientNonce = randomBytes(18).toString("base64");
	const clientFirstBare = `n=*,r=${clientNonce}`;
	const gs2Header = opts.cbData ? "p=tls-server-end-point,," : `${opts.gs2 ?? "n"},,`;
	const cAttr = Buffer.concat([Buffer.from(gs2Header, "utf8"), opts.cbData ?? Buffer.alloc(0)]).toString("base64");
	let serverSignature = null;
	return {
		mechanism: opts.cbData ? "SCRAM-SHA-256-PLUS" : "SCRAM-SHA-256",
		clientFirst: `${gs2Header}${clientFirstBare}`,
		continue(serverFirst) {
			const attrs = {};
			for (const p of serverFirst.split(",")) attrs[p[0]] = p.slice(2);
			const nonce = attrs.r, saltB64 = attrs.s, iterStr = attrs.i;
			if (!nonce.startsWith(clientNonce)) throw new Error("SCRAM: server nonce mismatch");
			const iterations = parseInt(iterStr, 10);
			if (!(iterations > 0 && iterations <= 1e5)) throw new Error(`SCRAM: bad iteration count ${iterStr}`);
			const salt = Buffer.from(saltB64, "base64");
			const saltedPassword = pbkdf2Sync(saslprep(password), salt, iterations, 32, "sha256");
			const clientKey = hmac(saltedPassword, "Client Key");
			const storedKey = sha256(clientKey);
			const clientFinalNoProof = `c=${cAttr},r=${nonce}`;
			const authMessage = `${clientFirstBare},${serverFirst},${clientFinalNoProof}`;
			const clientProof = xor(clientKey, hmac(storedKey, authMessage));
			serverSignature = hmac(hmac(saltedPassword, "Server Key"), authMessage);
			return `${clientFinalNoProof},p=${clientProof.toString("base64")}`;
		},
		final(serverFinal) {
			const part = serverFinal.split(",").find((p) => p.startsWith("v="));
			if (!part || !serverSignature) throw new Error("SCRAM: missing server signature");
			const got = Buffer.from(part.slice(2), "base64");
			if (got.length !== serverSignature.length || !timingSafeEqual(got, serverSignature)) throw new Error("SCRAM: server signature verification failed");
		}
	};
}
const SIG_OID_HASH = {
	"2a864886f70d010104": "sha256",
	"2a864886f70d010105": "sha256",
	"2a864886f70d01010b": "sha256",
	"2a864886f70d01010c": "sha384",
	"2a864886f70d01010d": "sha512",
	"2a864886f70d01010e": "sha224",
	"2a8648ce3d0401": "sha256",
	"2a8648ce3d040302": "sha256",
	"2a8648ce3d040303": "sha384",
	"2a8648ce3d040304": "sha512"
};
/** tls-server-end-point binding data for a DER certificate, or null when the signature algorithm
*  is unsupported (Ed25519, RSA-PSS — libpq/OpenSSL can't derive a hash for those either). */
function tlsServerEndPoint(der) {
	try {
		const hdr = (o) => {
			let l = der[o + 1];
			if (l < 128) return {
				len: l,
				body: o + 2
			};
			const n = l & 127;
			l = 0;
			for (let i = 0; i < n; i++) l = l * 256 + der[o + 2 + i];
			return {
				len: l,
				body: o + 2 + n
			};
		};
		const tbs = hdr(hdr(0).body);
		const sig = hdr(tbs.body + tbs.len);
		if (der[sig.body] !== 6) return null;
		const oid = hdr(sig.body);
		const algo = SIG_OID_HASH[der.subarray(oid.body, oid.body + oid.len).toString("hex")];
		return algo ? createHash(algo).update(der).digest() : null;
	} catch {
		return null;
	}
}
/** Peer-certificate DER from a (maybe-)TLS socket, or null when unavailable. Tries
*  getPeerX509Certificate() first — Bun implements it while its getPeerCertificate(false)
*  returns an EMPTY object — then getPeerCertificate(true), which works on both runtimes. */
function peerCertDer(sock) {
	try {
		const s = sock;
		const x = typeof s?.getPeerX509Certificate === "function" ? s.getPeerX509Certificate()?.raw : void 0;
		if (x) return x;
		return (typeof s?.getPeerCertificate === "function" ? s.getPeerCertificate(true)?.raw : void 0) ?? null;
	} catch {
		return null;
	}
}
/** AuthenticationSASL body (AFTER the int32 code): NUL-separated mechanism names, empty-terminated. */
function parseSaslMechanisms(body) {
	const out = [];
	let o = 4;
	while (o < body.length) {
		const z = body.indexOf(0, o);
		if (z <= o) break;
		out.push(body.toString("utf8", o, z));
		o = z + 1;
	}
	return out;
}
/** Pick and build the SCRAM state for a connection: bind to the TLS channel when the transport
*  exposes the server certificate AND the server offers -PLUS; otherwise plain SCRAM with the
*  honest gs2 flag ('y' when we COULD have bound — the downgrade tripwire). `mode` is the
*  channel_binding stance; 'require' throws with the exact reason it can't be satisfied. */
function scramForChannel(password, mechanisms, mode, certDer) {
	const plusOffered = mechanisms.includes("SCRAM-SHA-256-PLUS");
	const cb = mode !== "disable" && certDer ? tlsServerEndPoint(certDer) : null;
	if (mode === "require") {
		if (!certDer) throw new Error("@drizzle/postgres: channel_binding=require — this transport does not expose the server certificate, so tls-server-end-point cannot be computed. The built-in node TLS transport does; a custom `socket` must resolve to a stream carrying `getPeerX509Certificate()` or `getPeerCertificate(true)` with a `raw` DER. Use `channel_binding=prefer` to connect unbound.");
		if (!cb) throw new Error("@drizzle/postgres: channel_binding=require — cannot compute tls-server-end-point for this server certificate (unsupported signature algorithm, e.g. Ed25519/RSA-PSS). Use `channel_binding=prefer` to connect unbound.");
		if (!plusOffered) throw new Error("@drizzle/postgres: channel_binding=require — the server did not offer SCRAM-SHA-256-PLUS. Use `channel_binding=prefer` to connect unbound.");
	}
	if (cb && plusOffered) return scram(password, { cbData: cb });
	return scram(password, { gs2: cb ? "y" : "n" });
}
//#endregion
export { md5Password, parseSaslMechanisms, peerCertDer, scram, scramForChannel, tlsServerEndPoint };
