import { BulkProgress } from "../connection.js";
import { TransactionOptions, makeCompiler, toSqlError } from "./shared.js";
import { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, Pipelined, PostgresQuery, QueryOptions, TypeId, fromPool, layerFrom, layerFromPool } from "./DrizzlePostgresClient.js";
import { PGliteLike } from "../pglite.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
declare namespace pglite_client_d_exports {
  export { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, BulkProgress, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, PGliteClientConfig, PGliteLike, Pipelined, PostgresQuery, QueryOptions, TransactionOptions, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, toSqlError };
}
/** The DrizzlePostgresClientConfig settings that apply to PGlite: a server's connection settings don't, and PGlite
 *  runs one session, so the pool has one connection. */
interface PGliteClientConfig extends Pick<DrizzlePostgresClientConfig, 'idleTimeout' | 'applicationName' | 'spanAttributes' | 'transformResultNames' | 'transformQueryNames' | 'transformJson' | 'metrics' | 'decode' | 'temporal' | 'prepare' | 'pipeline' | 'types'> {}
/** Creates a client over `pg`. Its pool opens now and ends when the scope closes; `pg` stays open. An interrupted
 *  statement runs to the end, as on a server, and the next statement runs after it. */
declare const make: (pg: PGliteLike, config?: PGliteClientConfig) => Effect.Effect<DrizzlePostgresClient & import("effect/sql/SqlClient").SqlClient, import("effect/sql/SqlError").SqlError, import("effect/Scope").Scope | import("effect/reactivity/Reactivity").Reactivity>;
/** A layer over `pg`, with a pool opened when the layer is built and ended when its scope closes. */
declare const layer: (pg: PGliteLike, config?: PGliteClientConfig) => import("effect/Layer").Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError, never>;
/** Like `layer`, with the settings read from Effect Config. */
declare const layerConfig: (pg: PGliteLike, config: Config.Wrap<PGliteClientConfig>) => import("effect/Layer").Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError | Config.ConfigError, never>;
//#endregion
export { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, type BulkProgress, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, PGliteClientConfig, type PGliteLike, Pipelined, PostgresQuery, QueryOptions, type TransactionOptions, TypeId, fromPool, layer, layerConfig, layerFrom, layerFromPool, make, makeCompiler, pglite_client_d_exports, toSqlError };