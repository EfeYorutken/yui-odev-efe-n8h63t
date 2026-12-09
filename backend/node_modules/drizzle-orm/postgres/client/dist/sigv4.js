//#region src/sigv4.ts
const enc = new TextEncoder();
function toHex(b) {
	const u = b instanceof Uint8Array ? b : new Uint8Array(b);
	let s = "";
	for (let i = 0; i < u.length; i++) s += u[i].toString(16).padStart(2, "0");
	return s;
}
async function sha256Hex(data) {
	return toHex(await crypto.subtle.digest("SHA-256", enc.encode(data)));
}
const HMAC = {
	name: "HMAC",
	hash: "SHA-256"
};
function hmacKey(raw) {
	return crypto.subtle.importKey("raw", raw, HMAC, false, ["sign"]);
}
async function hmac(key, data) {
	return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}
const MAX_SIGNING_KEYS = 8;
const signingKeys = /* @__PURE__ */ new Map();
async function signingKey(secret, date, region, service) {
	const id = `${date}\n${region}\n${service}\n${secret}`;
	let key = signingKeys.get(id);
	if (key === void 0) {
		let k = await hmac(await hmacKey(enc.encode("AWS4" + secret)), date);
		k = await hmac(await hmacKey(k), region);
		k = await hmac(await hmacKey(k), service);
		key = await hmacKey(await hmac(await hmacKey(k), "aws4_request"));
		if (signingKeys.size >= MAX_SIGNING_KEYS) signingKeys.clear();
		signingKeys.set(id, key);
	}
	return key;
}
/** Current UTC time as an SigV4 basic-format timestamp `YYYYMMDDTHHMMSSZ`. */
function amzDateNow() {
	return (/* @__PURE__ */ new Date()).toISOString().replace(/[:-]|\.\d{3}/g, "");
}
/** Low-level SigV4: compute the Authorization header + intermediates for an already-assembled header set.
*  Exposed so it can be tested directly against AWS's published signing vectors. */
async function signV4(i) {
	const date = i.amzDate.slice(0, 8);
	const payloadHash = i.payloadHash ?? await sha256Hex(i.body);
	const lc = {};
	for (const k of Object.keys(i.headers)) lc[k.toLowerCase()] = i.headers[k];
	const names = Object.keys(lc).sort();
	const canonicalHeaders = names.map((n) => `${n}:${lc[n].trim().replace(/\s+/g, " ")}\n`).join("");
	const signedHeaders = names.join(";");
	const canonicalQuery = (i.query ?? "") === "" ? "" : i.query.split("&").map((p) => {
		const eq = p.indexOf("=");
		const k = eq < 0 ? p : p.slice(0, eq);
		const v = eq < 0 ? "" : p.slice(eq + 1);
		return [encodeURIComponent(decodeURIComponent(k)), encodeURIComponent(decodeURIComponent(v))];
	}).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(([k, v]) => `${k}=${v}`).join("&");
	const canonicalHash = await sha256Hex([
		i.method,
		i.path || "/",
		canonicalQuery,
		canonicalHeaders,
		signedHeaders,
		payloadHash
	].join("\n"));
	const scope = `${date}/${i.region}/${i.service}/aws4_request`;
	const stringToSign = [
		"AWS4-HMAC-SHA256",
		i.amzDate,
		scope,
		canonicalHash
	].join("\n");
	const signature = toHex(await hmac(await signingKey(i.credentials.secretAccessKey, date, i.region, i.service), stringToSign));
	return {
		authorization: `AWS4-HMAC-SHA256 Credential=${i.credentials.accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
		signature,
		canonicalHash,
		signedHeaders
	};
}
/** Sign a full HTTP request and return the complete header set to send. Adds host, x-amz-date,
*  x-amz-content-sha256, x-amz-security-token (if a session token), and Authorization. `host` is signed
*  but NOT returned (fetch sets it). */
async function signRequest(i) {
	const u = new URL(i.url);
	const amzDate = i.amzDate ?? amzDateNow();
	const payloadHash = await sha256Hex(i.body);
	const toSign = {
		...i.headers,
		host: u.host,
		"x-amz-date": amzDate,
		"x-amz-content-sha256": payloadHash
	};
	if (i.credentials.sessionToken) toSign["x-amz-security-token"] = i.credentials.sessionToken;
	const { authorization } = await signV4({
		method: i.method,
		path: u.pathname,
		query: u.search.replace(/^\?/, ""),
		headers: toSign,
		body: i.body,
		service: i.service,
		region: i.region,
		credentials: i.credentials,
		amzDate,
		payloadHash
	});
	const out = {
		...i.headers,
		"X-Amz-Date": amzDate,
		"X-Amz-Content-Sha256": payloadHash,
		Authorization: authorization
	};
	if (i.credentials.sessionToken) out["X-Amz-Security-Token"] = i.credentials.sessionToken;
	return out;
}
//#endregion
export { amzDateNow, signRequest, signV4 };
