//#region src/url.ts
const redactUrl = (url) => url.replace(/(:\/\/[^:/?#@\s]*:)[^@/?#\s]*(@)/, "$1***$2");
function decodePart(s, what, url) {
	try {
		return decodeURIComponent(s);
	} catch {
		throw new Error(`@drizzle/postgres: the ${what} in connection string ${redactUrl(url)} has an invalid percent-escape — write a literal "%" as "%25" and percent-encode other reserved characters`);
	}
}
function urlFlag(value, param) {
	if (value === "true") return true;
	if (value === "false") return false;
	throw new Error(`@drizzle/postgres: invalid ${param} value ${JSON.stringify(value)} (expected \`true\` | \`false\`)`);
}
/** Parse `postgres://user:pass@host:port/db?sslmode=…` into a partial config. Supports the userinfo,
*  host/port, database, and the `sslmode`/`application_name`/`connect_timeout`/`options`/`channel_binding`/
*  `pooler`/`pgbouncer`/`prepare` params, plus a unix-socket `?host=/path`. Percent-encoded userinfo/database
*  are decoded; IPv6 brackets are stripped. */
function parseConnectionString(url) {
	let u;
	try {
		u = new URL(url);
	} catch {
		if (!/^postgres(?:ql)?:\/\//i.test(url.trim())) throw new Error(`@drizzle/postgres: invalid connection string — it must start with "postgres://" or "postgresql://" (received: ${redactUrl(url)})`);
		throw new Error(`@drizzle/postgres: could not parse connection string ${redactUrl(url)} — check the host/port, and percent-encode any reserved characters in the username/password ("@"→"%40", ":"→"%3A", "/"→"%2F")`);
	}
	if (u.protocol !== "postgres:" && u.protocol !== "postgresql:") throw new Error(`@drizzle/postgres: unsupported connection string scheme "${u.protocol}" — it must start with "postgres://" or "postgresql://" (received: ${redactUrl(url)})`);
	const out = {};
	const q = u.searchParams;
	if (u.username) out.user = decodePart(u.username, "username", url);
	if (u.password) out.password = decodePart(u.password, "password", url);
	const unix = q.get("host");
	if (unix && unix.startsWith("/")) out.path = unix;
	else if (u.hostname) out.host = u.hostname.replace(/^\[|\]$/g, "");
	if (u.port) out.port = Number(u.port);
	const db = u.pathname.replace(/^\//, "");
	if (db) out.database = decodePart(db, "database", url);
	const appName = q.get("application_name");
	if (appName) out.applicationName = appName;
	const ct = q.get("connect_timeout");
	if (ct) out.connectTimeout = Number(ct) * 1e3;
	const options = q.get("options");
	if (options) out.options = options;
	const cb = q.get("channel_binding");
	if (cb) {
		if (cb !== "disable" && cb !== "prefer" && cb !== "require") throw new Error(`@drizzle/postgres: invalid channel_binding value ${JSON.stringify(cb)} (expected \`disable\` | \`prefer\` | \`require\`)`);
		out.channelBinding = cb;
	}
	const pooler = q.get("pooler") ?? q.get("pgbouncer");
	if (pooler !== null) out.pooler = urlFlag(pooler, q.get("pooler") !== null ? "pooler" : "pgbouncer");
	const prepare = q.get("prepare");
	if (prepare !== null) out.prepare = urlFlag(prepare, "prepare");
	const sslmode = q.get("sslmode") ?? q.get("ssl");
	if (sslmode) {
		if (sslmode === "disable") out.ssl = false;
		else if (sslmode === "verify-ca") out.ssl = "verify-ca";
		else if (sslmode === "verify-full") out.ssl = "verify-full";
		else out.ssl = "require";
	}
	return out;
}
/** If `config.url` is set, use the parsed connection string as DEFAULTS beneath the explicit fields, then
*  drop `url`. Idempotent (no `url` -> returned unchanged). Explicit config always overrides url-derived. */
function resolveUrl(config) {
	if (!config.url) return config;
	const out = { ...parseConnectionString(config.url) };
	for (const k of Reflect.ownKeys(config)) {
		if (k === "url") continue;
		const v = config[k];
		if (v !== void 0) out[k] = v;
	}
	return out;
}
/** The channel_binding stance a config resolves to, from the field or from inside its `url`. */
function effectiveChannelBinding(config) {
	return config.channelBinding ?? (config.url ? parseConnectionString(config.url).channelBinding : void 0);
}
/** Drop `channel_binding=require` down to `'prefer'`. SCRAM channel binding hashes the server
*  certificate, and behind Neon's WebSocket proxy there is no certificate to hash — the proxy terminates
*  TLS and speaks plaintext to the compute, so the server never offers SCRAM-SHA-256-PLUS. Neon also
*  prints `?sslmode=require&channel_binding=require` on every connection string it issues, so treating it
*  as fatal would reject the provider's own default URL.
*
*  This is exactly what Neon's own drivers do: `@neondatabase/serverless` always selects plain
*  `SCRAM-SHA-256` and hardcodes the gs2 header `n,,` (`c=biws`), and never reads `channel_binding` out of
*  the connection string at all. Relaxed, @drizzle-team/postgres/neon-ws puts the identical bytes on the wire.
*
*  Only for the Neon entries — a general-purpose transport that cannot bind should say so; see
*  `refuseChannelBinding`. `disable`/`prefer` pass through untouched. */
function relaxChannelBinding(config) {
	return effectiveChannelBinding(config) === "require" ? {
		...config,
		channelBinding: "prefer"
	} : config;
}
/** Refuse `channel_binding=require` on a transport that cannot compute tls-server-end-point, naming the
*  runtime limit that makes it impossible. Unlike the Neon entries — which point at one provider whose own
*  drivers ignore the parameter — @drizzle-team/postgres/cf and @drizzle-team/postgres/deno dial any Postgres, so a caller who asked for
*  binding gets told it cannot happen rather than being silently downgraded.
*
*  Thrown from the entry function, before a Pool exists, so it surfaces immediately; `fatal` keeps the
*  breaker from treating it as an outage on any path that does reach a pool. */
function refuseChannelBinding(config, entry, limit) {
	if (effectiveChannelBinding(config) !== "require") return config;
	throw Object.assign(/* @__PURE__ */ new Error(`postgres/${entry}: channel_binding=require cannot be honoured — ${limit}, so SCRAM's tls-server-end-point cannot be computed. Use \`channel_binding=prefer\` (or drop the parameter) to connect unbound, or \`@drizzle-team/postgres/node\` for a bound connection.`), { fatal: true });
}
//#endregion
export { parseConnectionString, refuseChannelBinding, relaxChannelBinding, resolveUrl };
