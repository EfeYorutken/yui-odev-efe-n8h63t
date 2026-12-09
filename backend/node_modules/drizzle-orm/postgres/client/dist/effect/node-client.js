import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { makeCompiler, toSqlError } from "./shared.js";
import { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layerFrom, layerFromPool } from "./DrizzlePostgresClient.js";
import { provideTransport } from "./provide-transport.js";
import { layer as layer$1 } from "./node-transport.js";
//#region src/effect/node-client.ts
var node_client_exports = /* @__PURE__ */ __exportAll({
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
const { make, layer, layerConfig } = provideTransport(layer$1);
//#endregion
export { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, node_client_exports, toSqlError };
