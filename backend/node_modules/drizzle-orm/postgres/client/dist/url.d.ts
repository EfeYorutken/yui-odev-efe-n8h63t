import { ConnectConfig } from "./types.js";
//#region src/url.d.ts
/** Parse `postgres://user:pass@host:port/db?sslmode=…` into a partial config. Supports the userinfo,
 *  host/port, database, and the `sslmode`/`application_name`/`connect_timeout`/`options`/`channel_binding`/
 *  `pooler`/`pgbouncer`/`prepare` params, plus a unix-socket `?host=/path`. Percent-encoded userinfo/database
 *  are decoded; IPv6 brackets are stripped. */
declare function parseConnectionString(url: string): Partial<ConnectConfig>;
/** If `config.url` is set, use the parsed connection string as DEFAULTS beneath the explicit fields, then
 *  drop `url`. Idempotent (no `url` -> returned unchanged). Explicit config always overrides url-derived. */
declare function resolveUrl<T extends ConnectConfig>(config: T): T;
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
declare function relaxChannelBinding<T extends ConnectConfig>(config: T): Omit<T, 'channelBinding'> & Pick<ConnectConfig, 'channelBinding'>;
/** Refuse `channel_binding=require` on a transport that cannot compute tls-server-end-point, naming the
 *  runtime limit that makes it impossible. Unlike the Neon entries — which point at one provider whose own
 *  drivers ignore the parameter — @drizzle-team/postgres/cf and @drizzle-team/postgres/deno dial any Postgres, so a caller who asked for
 *  binding gets told it cannot happen rather than being silently downgraded.
 *
 *  Thrown from the entry function, before a Pool exists, so it surfaces immediately; `fatal` keeps the
 *  breaker from treating it as an outage on any path that does reach a pool. */
declare function refuseChannelBinding<T extends ConnectConfig>(config: T, entry: string, limit: string): T;
//#endregion
export { parseConnectionString, refuseChannelBinding, relaxChannelBinding, resolveUrl };