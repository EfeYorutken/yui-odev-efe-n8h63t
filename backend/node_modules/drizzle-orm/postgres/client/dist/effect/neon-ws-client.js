import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { createPool } from "../neon-ws.js";
import { makeCompiler, toSqlError } from "./shared.js";
import { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layerFrom, layerFromPool } from "./DrizzlePostgresClient.js";
import { makeWithOwnPool, toPoolConfig } from "./owned-pool.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
//#region src/effect/neon-ws-client.ts
var neon_ws_client_exports = /* @__PURE__ */ __exportAll({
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
/** Creates a client with its own pool over Neon's WebSocket proxy. The pool opens now and ends when the scope
*  closes. */
const make = (config) => makeWithOwnPool(config, () => createPool({
	...toPoolConfig(config),
	webSocketConstructor: config.webSocketConstructor,
	wsProxy: config.wsProxy,
	secure: config.secure
}));
/** A layer with its own pool, opened when the layer is built and ended when its scope closes. */
const layer = (config) => layerFrom(make(config));
/** Like `layer`, with the settings read from Effect Config. */
const layerConfig = (config) => layerFrom(Effect.flatMap(Config.unwrap(config), make));
//#endregion
export { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, neon_ws_client_exports, toSqlError };
