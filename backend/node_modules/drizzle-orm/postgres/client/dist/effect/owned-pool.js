import { toSqlError } from "./shared.js";
import { fromPool } from "./DrizzlePostgresClient.js";
import * as Effect from "effect/Effect";
import * as Redacted from "effect/Redacted";
import * as Duration from "effect/Duration";
//#region src/effect/owned-pool.ts
const toMillis = (duration) => duration === void 0 ? void 0 : Duration.toMillis(duration);
/** The pool settings for `config`, without a transport. */
const toPoolConfig = (config) => ({
	url: config.url && Redacted.value(config.url),
	host: config.host,
	port: config.port,
	path: config.path,
	ssl: config.ssl,
	database: config.database,
	user: config.username,
	password: config.password && Redacted.value(config.password),
	connectTimeout: toMillis(config.connectTimeout),
	idleTimeoutMillis: toMillis(config.idleTimeout),
	max: config.maxConnections,
	applicationName: config.applicationName,
	decode: config.decode,
	temporal: config.temporal,
	prepare: config.prepare,
	pooler: config.pooler,
	pipeline: config.pipeline,
	types: config.types
});
/** A client over the pool that `create` returns. The pool opens now and ends when the scope closes. */
const makeWithOwnPool = (config, create) => fromPool({
	...config,
	acquire: Effect.acquireRelease(Effect.try({
		try: create,
		catch: (e) => toSqlError(e, "connect")
	}), (pool) => Effect.promise(() => pool.end()))
});
//#endregion
export { makeWithOwnPool, toPoolConfig };
