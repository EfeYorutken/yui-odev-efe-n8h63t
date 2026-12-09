import { BulkProgress } from "../connection.js";
import { TransactionOptions, makeCompiler, toSqlError } from "./shared.js";
import { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, Pipelined, PostgresQuery, QueryOptions, TypeId, fromPool, layerFrom, layerFromPool } from "./DrizzlePostgresClient.js";
import { NeonWsExtra } from "../neon-ws.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
declare namespace neon_ws_client_d_exports {
  export { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, BulkProgress, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, NeonWsClientConfig, Pipelined, PostgresQuery, QueryOptions, TransactionOptions, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, toSqlError };
}
/** DrizzlePostgresClientConfig without `ssl` and `path`: the WebSocket carries the TLS (see `secure`), and the
 *  proxy is reached by host. */
interface NeonWsClientConfig extends Omit<DrizzlePostgresClientConfig, 'ssl' | 'path'>, NeonWsExtra {}
/** Creates a client with its own pool over Neon's WebSocket proxy. The pool opens now and ends when the scope
 *  closes. */
declare const make: (config: NeonWsClientConfig) => Effect.Effect<DrizzlePostgresClient & import("effect/sql/SqlClient").SqlClient, import("effect/sql/SqlError").SqlError, import("effect/Scope").Scope | import("effect/reactivity/Reactivity").Reactivity>;
/** A layer with its own pool, opened when the layer is built and ended when its scope closes. */
declare const layer: (config: NeonWsClientConfig) => import("effect/Layer").Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError, never>;
/** Like `layer`, with the settings read from Effect Config. */
declare const layerConfig: (config: Config.Wrap<NeonWsClientConfig>) => import("effect/Layer").Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError | Config.ConfigError, never>;
//#endregion
export { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, type BulkProgress, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, NeonWsClientConfig, Pipelined, PostgresQuery, QueryOptions, type TransactionOptions, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, neon_ws_client_d_exports, toSqlError };