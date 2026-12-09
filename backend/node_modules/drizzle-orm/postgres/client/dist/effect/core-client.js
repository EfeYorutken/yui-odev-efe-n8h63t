import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { Pool } from "../pool.js";
import { makeCompiler, toSqlError } from "./shared.js";
import { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layerFrom, layerFromPool } from "./DrizzlePostgresClient.js";
import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import { makeWithOwnPool, toPoolConfig } from "./owned-pool.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
//#region src/effect/core-client.ts
var core_client_exports = /* @__PURE__ */ __exportAll({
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
/** Creates a client with its own pool, which dials with the DrizzlePostgresTransport from context. The pool opens
*  now and ends when the scope closes. */
const make = (config) => Effect.flatMap(Effect.service(DrizzlePostgresTransport), (transport) => makeWithOwnPool(config, () => new Pool({
	...toPoolConfig(config),
	transport
})));
/** A layer with its own pool, opened when the layer is built and ended when its scope closes. It needs
*  a DrizzlePostgresTransport, such as `DrizzlePostgresTransport.layer` from the runtime's entry point. */
const layer = (config) => layerFrom(make(config));
/** Like `layer`, with the settings read from Effect Config. */
const layerConfig = (config) => layerFrom(Effect.flatMap(Config.unwrap(config), make));
//#endregion
export { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, core_client_exports, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, toSqlError };
