import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { createPool } from "../pglite.js";
import { makeCompiler, toSqlError } from "./shared.js";
import { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layerFrom, layerFromPool } from "./DrizzlePostgresClient.js";
import { makeWithOwnPool } from "./owned-pool.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Duration from "effect/Duration";
//#region src/effect/pglite-client.ts
var pglite_client_exports = /* @__PURE__ */ __exportAll({
	BulkInputError: () => BulkInputError,
	BulkPartialError: () => BulkPartialError,
	DrizzlePostgresClient: () => DrizzlePostgresClient,
	Pipelined: () => Pipelined,
	TypeId: () => TypeId,
	fromPool: () => fromPool,
	layer: () => layer,
	layerConfig: () => layerConfig,
	layerFrom: () => layerFrom,
	layerFromPool: () => layerFromPool,
	make: () => make,
	makeCompiler: () => makeCompiler,
	toSqlError: () => toSqlError
});
/** Creates a client over `pg`. Its pool opens now and ends when the scope closes; `pg` stays open. An interrupted
*  statement runs to the end, as on a server, and the next statement runs after it. */
const make = (pg, config = {}) => makeWithOwnPool(config, () => createPool(pg, {
	idleTimeoutMillis: config.idleTimeout === void 0 ? void 0 : Duration.toMillis(config.idleTimeout),
	applicationName: config.applicationName,
	decode: config.decode,
	temporal: config.temporal,
	prepare: config.prepare,
	pipeline: config.pipeline,
	types: config.types
}));
/** A layer over `pg`, with a pool opened when the layer is built and ended when its scope closes. */
const layer = (pg, config) => layerFrom(make(pg, config));
/** Like `layer`, with the settings read from Effect Config. */
const layerConfig = (pg, config) => layerFrom(Effect.flatMap(Config.unwrap(config), (resolved) => make(pg, resolved)));
//#endregion
export { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, pglite_client_exports, toSqlError };
