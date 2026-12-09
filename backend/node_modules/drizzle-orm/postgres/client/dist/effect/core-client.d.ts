import { BulkProgress } from "../connection.js";
import { TransactionOptions, makeCompiler, toSqlError } from "./shared.js";
import { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, Pipelined, PostgresQuery, QueryOptions, TypeId, fromPool, layerFrom, layerFromPool } from "./DrizzlePostgresClient.js";
import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
declare namespace core_client_d_exports {
  export { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, BulkProgress, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, Pipelined, PostgresQuery, QueryOptions, TransactionOptions, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, toSqlError };
}
/** Creates a client with its own pool, which dials with the DrizzlePostgresTransport from context. The pool opens
 *  now and ends when the scope closes. */
declare const make: (config: DrizzlePostgresClientConfig) => Effect.Effect<DrizzlePostgresClient & import("effect/sql/SqlClient").SqlClient, import("effect/sql/SqlError").SqlError, import("effect/Scope").Scope | import("effect/reactivity/Reactivity").Reactivity | DrizzlePostgresTransport>;
/** A layer with its own pool, opened when the layer is built and ended when its scope closes. It needs
 *  a DrizzlePostgresTransport, such as `DrizzlePostgresTransport.layer` from the runtime's entry point. */
declare const layer: (config: DrizzlePostgresClientConfig) => import("effect/Layer").Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError, DrizzlePostgresTransport>;
/** Like `layer`, with the settings read from Effect Config. */
declare const layerConfig: (config: Config.Wrap<DrizzlePostgresClientConfig>) => import("effect/Layer").Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError | Config.ConfigError, DrizzlePostgresTransport>;
//#endregion
export { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, type BulkProgress, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, Pipelined, PostgresQuery, QueryOptions, type TransactionOptions, TypeId, core_client_d_exports, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, toSqlError };