import { PgType } from "../spec.js";
import { ConnectConfig, QueryOptions as QueryOptions$1, QueryResult } from "../types.js";
import { RawParams } from "../encode.js";
import { CursorOptions } from "../cursor.js";
import { BulkProgress, Connection } from "../connection.js";
import { Pool } from "../pool.js";
import { TransactionOptions, makeCompiler, toSqlError } from "./shared.js";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Reactivity from "effect/reactivity/Reactivity";
import * as Redacted from "effect/Redacted";
import * as Client from "effect/sql/SqlClient";
import { Fragment } from "effect/sql/Statement";
import * as Stream from "effect/Stream";
import { SqlError } from "effect/sql/SqlError";
import * as Duration from "effect/Duration";
import * as Cause from "effect/Cause";
import * as Scope from "effect/Scope";
//#region src/effect/DrizzlePostgresClient.d.ts
declare const TypeId = "~@drizzle/postgres/DrizzlePostgresClient";
type TypeId = typeof TypeId;
/** A SqlClient that runs on Drizzle Postgres. Its layers provide it under both this service and SqlClient. */
interface DrizzlePostgresClient extends Client.Base {
  readonly [TypeId]: TypeId;
  readonly config: DrizzlePostgresClientConfig;
  /** The Drizzle Postgres pool that runs every statement. */
  readonly pool: Pool;
  /** Binds a value as jsonb, with the same signature as PgClient.json. */
  readonly json: (value: unknown) => Fragment;
  /** SqlClient.withTransaction with transaction settings. A nested call becomes a savepoint and
   *  ignores the settings, because they apply to the whole transaction. */
  readonly withTransaction: <R, E, A>(self: Effect.Effect<A, E, R>, options?: TransactionOptions) => Effect.Effect<A, E | SqlError, R>;
  /** Runs one Drizzle Postgres query with Drizzle Postgres's options. The result type follows `mode`, as in the async entry
   *  point. Inside withTransaction it runs on the transaction's connection. */
  readonly query: PostgresQuery;
  /** Runs the Effects as a Batch: one transaction, every statement pipelined on its connection, all or nothing.
   *  A tuple of Effects gives a tuple of results, as in Effect.all. */
  readonly batch: <const Arg extends Iterable<Effect.Effect<any, any, any>>>(effects: Arg) => BatchResult<Arg>;
  /** Runs the Effects as a Pipeline: concurrently on one connection, without a transaction, so each
   *  statement commits on its own. An interrupted statement that waits behind another one still runs
   *  on the server. Inside withTransaction it uses the transaction's connection. A tuple of Effects gives a
   *  tuple of results, as in Effect.all. */
  readonly pipeline: <const Arg extends Iterable<Effect.Effect<any, any, any>>>(effects: Arg) => BatchResult<Arg>;
  /** Connection.bulkInsert as an Effect. Inside withTransaction it uses the transaction's connection, and inside a
   *  Pipeline the Pipeline's one. A call whose rows go out in more than one chunk with `atomic` (the default)
   *  outside a transaction runs them in a transaction of its own, which the Pipeline's other statements stay out of. */
  readonly bulkInsert: <R = never>(table: string, columns: BulkColumns, rows: BulkRows, options?: BulkInsertOptions<R>) => Effect.Effect<QueryResult<never>, BulkError, R>;
  /** Connection.bulkUpdate as an Effect, with the connection and transaction rules of bulkInsert. */
  readonly bulkUpdate: <R = never>(table: string, columns: BulkColumns, rows: BulkRows, options: BulkUpdateOptions<R>) => Effect.Effect<QueryResult<never>, BulkError, R>;
  /** Connection.copyMany as an Effect, with the connection and transaction rules of bulkInsert. */
  readonly copyMany: <R = never>(table: string, columns: BulkColumns, rows: BulkRows, options?: CopyManyOptions<R>) => Effect.Effect<QueryResult<never>, BulkError, R>;
  /** COPY … FROM STDIN with the COPY payload read from a Stream. An interrupt or a failed source sends
   *  CopyFail, so no rows from the COPY remain. */
  readonly copyFrom: <E, R>(sql: string, source: Stream.Stream<Uint8Array | string, E, R>) => Effect.Effect<QueryResult<never>, SqlError | E, R>;
  /** COPY … TO STDOUT as a Stream of raw bytes. Closing the Stream early cancels the COPY on the server,
   *  except inside a transaction, where the rest of the COPY is read and dropped. */
  readonly copyTo: (sql: string, options?: {
    readonly highWaterMark?: number;
  }) => Stream.Stream<Uint8Array, SqlError>;
  /** A server-side cursor on a dedicated connection, as a Stream of row batches of up to `fetchSize` rows. */
  readonly cursor: <Row = Record<string, unknown>>(options: CursorOptions) => Stream.Stream<Row[], SqlError>;
}
/** The result of `batch` and `pipeline`: the results in the order of the Effects, or the first failure. */
type BatchResult<Arg extends Iterable<Effect.Effect<any, any, any>>> = Effect.All.Return<Arg, {}> extends Effect.Effect<infer A, infer E, infer R> ? Effect.Effect<A, E | SqlError, R> : never;
/** `true` while an Effect runs inside `batch` or `pipeline`. The statements there share one connection and
 *  reach it in the order that they are sent. Code that runs before a statement must not wait for async work,
 *  or the statement can reach the connection after a statement that started later. */
declare const Pipelined: Context.Reference<boolean>;
type BulkColumns = Readonly<Record<string, PgType>>;
type BulkRows = readonly (readonly unknown[] | Readonly<Record<string, unknown>>)[];
/** A bulk call's options without the ones that Effect replaces (interrupt the Effect to cancel it), and with
 *  `onProgress` as an Effect. */
type EffectBulkOptions<O, R> = Omit<O, 'signal' | 'timeout' | 'onProgress'> & {
  /** Runs after each chunk is confirmed, one at a time and in chunk order. The call returns after the last one. */
  readonly onProgress?: ((progress: BulkProgress) => Effect.Effect<void, never, R>) | undefined;
};
type BulkInsertOptions<R = never> = EffectBulkOptions<NonNullable<Parameters<Connection['bulkInsert']>[3]>, R>;
type BulkUpdateOptions<R = never> = EffectBulkOptions<Parameters<Connection['bulkUpdate']>[3], R>;
type CopyManyOptions<R = never> = EffectBulkOptions<NonNullable<Parameters<Connection['copyMany']>[3]>, R>;
declare const BulkInputError_base: new <A extends Record<string, any> = {}>(args: import("effect/Types").VoidIfEmpty<{ readonly [P in keyof A as P extends "_tag" ? never : P]: A[P]; }>) => Cause.YieldableError & {
  readonly _tag: "BulkInputError";
} & Readonly<A>;
/** Input that a bulk call rejects before the server sees it: empty columns, a `by` column that is not in
 *  `columns`, a value that can't be encoded as its column's type, or `atomic: false` inside a transaction. */
declare class BulkInputError extends BulkInputError_base<{
  readonly operation: string;
  readonly message: string;
  readonly cause?: unknown;
}> {}
declare const BulkPartialError_base: new <A extends Record<string, any> = {}>(args: import("effect/Types").VoidIfEmpty<{ readonly [P in keyof A as P extends "_tag" ? never : P]: A[P]; }>) => Cause.YieldableError & {
  readonly _tag: "BulkPartialError";
} & Readonly<A>;
/** A failed chunk of a bulk call with `atomic: false` whose rows went out in more than one chunk. The chunks
 *  before it committed on their own: `committedRows` of the input rows stay written. */
declare class BulkPartialError extends BulkPartialError_base<{
  readonly operation: string;
  readonly message: string;
  readonly committedRows: number;
  readonly error: SqlError | BulkInputError;
}> {}
type BulkError = SqlError | BulkInputError | BulkPartialError;
/** Drizzle Postgres query options without the ones that Effect replaces: interrupt the Effect to cancel it. */
type QueryOptions = Omit<QueryOptions$1, 'signal' | 'timeout' | 'trace'>;
type Params = unknown[] | RawParams;
interface PostgresQuery {
  (sql: string, params: Params, options: QueryOptions & {
    mode: 'wire';
  }): Effect.Effect<Uint8Array[], SqlError>;
  (sql: string, params: Params, options: QueryOptions & {
    mode: 'buffer';
  }): Effect.Effect<QueryResult<(Buffer | null)[]>, SqlError>;
  (sql: string, params: Params, options: QueryOptions & {
    mode: 'raw';
  }): Effect.Effect<QueryResult<Buffer>, SqlError>;
  (sql: string, params: Params, options: (QueryOptions & {
    mode: 'object';
  }) | (QueryOptions & {
    mode?: 'object';
    shape: NonNullable<QueryOptions['shape']>;
  })): Effect.Effect<QueryResult<Record<string, unknown>>, SqlError>;
  (sql: string, params?: Params, options?: QueryOptions & {
    mode?: 'array';
  }): Effect.Effect<QueryResult<unknown[]>, SqlError>;
  (sql: string, params: Params, options: QueryOptions & {
    mode: 'array' | 'object';
  }): Effect.Effect<QueryResult<unknown[] | Record<string, unknown>>, SqlError>;
}
declare const DrizzlePostgresClient: Context.Service<DrizzlePostgresClient, DrizzlePostgresClient & Client.SqlClient>;
/** Effect-style names and types, as in @effect/sql-pg, plus the Drizzle Postgres settings that have no Effect equivalent. */
interface DrizzlePostgresClientConfig {
  readonly url?: Redacted.Redacted | undefined;
  readonly host?: string | undefined;
  readonly port?: number | undefined;
  /** A unix-domain socket path, used instead of host and port. */
  readonly path?: string | undefined;
  /** The driver's own setting, with the driver's meaning: `true` and `'require'` encrypt without verifying the
   *  server certificate, `'verify-ca'` and `'verify-full'` verify it, an object goes to `tls.connect`. In
   *  @effect/sql-pg `true` verifies: that is `'verify-full'` here. */
  readonly ssl?: ConnectConfig['ssl'] | undefined;
  readonly database?: string | undefined;
  readonly username?: string | undefined;
  readonly password?: Redacted.Redacted | undefined;
  readonly connectTimeout?: Duration.Input | undefined;
  readonly idleTimeout?: Duration.Input | undefined;
  readonly maxConnections?: number | undefined;
  readonly applicationName?: string | undefined;
  readonly spanAttributes?: Record<string, unknown> | undefined;
  readonly transformResultNames?: ((str: string) => string) | undefined;
  readonly transformQueryNames?: ((str: string) => string) | undefined;
  readonly transformJson?: boolean | undefined;
  /** Adds Drizzle Postgres's per-query timings and sizes to each statement span, and turns on Effect's
   *  SpanPropagationEnabled for the layer. Off by default, and then the driver collects no timings. */
  readonly metrics?: boolean | undefined;
  readonly decode?: ConnectConfig['decode'];
  readonly temporal?: ConnectConfig['temporal'];
  readonly prepare?: ConnectConfig['prepare'];
  readonly pooler?: ConnectConfig['pooler'];
  readonly pipeline?: ConnectConfig['pipeline'];
  readonly types?: ConnectConfig['types'];
}
/** The client settings that apply on top of an existing pool. */
type FromPoolOptions = Pick<DrizzlePostgresClientConfig, 'spanAttributes' | 'transformResultNames' | 'transformQueryNames' | 'transformJson' | 'metrics'>;
/** Creates a client over the pool that `acquire` yields, as `PgClient.fromPool` does. `acquire` runs in
 *  the client's scope, so `Effect.acquireRelease` ties the pool's lifetime to it, and `Effect.succeed`
 *  passes a pool that the caller owns and keeps open. */
declare const fromPool: (options: FromPoolOptions & {
  readonly acquire: Effect.Effect<Pool, SqlError, Scope.Scope>;
}) => Effect.Effect<DrizzlePostgresClient & Client.SqlClient, SqlError, Scope.Scope | Reactivity.Reactivity>;
/** Maps a Drizzle Postgres failure to a SqlError. A failure that leaves the connection closed, or that the driver
 *  marks as one that lost its connection, is a ConnectionError. */
declare const layerFrom: <E, R>(build: Effect.Effect<DrizzlePostgresClient & Client.SqlClient, E, R>) => Layer.Layer<Client.SqlClient | DrizzlePostgresClient, E, Exclude<Exclude<R, Scope.Scope>, Reactivity.Reactivity>>;
/** A layer over a pool that the caller owns. Closing the layer's scope leaves the pool open. */
declare const layerFromPool: (pool: Pool, options?: FromPoolOptions) => Layer.Layer<Client.SqlClient | DrizzlePostgresClient, SqlError, never>;
//#endregion
export { BatchResult, BulkColumns, BulkError, BulkInputError, BulkInsertOptions, BulkPartialError, type BulkProgress, BulkRows, BulkUpdateOptions, CopyManyOptions, DrizzlePostgresClient, DrizzlePostgresClientConfig, FromPoolOptions, Pipelined, PostgresQuery, QueryOptions, type TransactionOptions, TypeId, fromPool, layerFrom, layerFromPool, makeCompiler, toSqlError };