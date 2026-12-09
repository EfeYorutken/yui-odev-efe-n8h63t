import { QueryResult } from "../types.js";
import { AuroraClient, AuroraConfig, AuroraQueryOptions as AuroraQueryOptions$1 } from "../aurora.js";
import { TransactionOptions } from "./shared.js";
import * as Config from "effect/Config";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Reactivity from "effect/reactivity/Reactivity";
import * as Redacted from "effect/Redacted";
import * as Client from "effect/sql/SqlClient";
import { SqlError } from "effect/sql/SqlError";
declare namespace DrizzleAuroraClient_d_exports {
  export { AuroraQuery, AuroraQueryOptions, DrizzleAuroraClient, DrizzleAuroraClientConfig, FromClientOptions, TransactionOptions, TypeId, fromClient, layer, layerConfig, layerFromClient, make };
}
declare const TypeId = "~@drizzle/postgres/DrizzleAuroraClient";
type TypeId = typeof TypeId;
/** A SqlClient over the Aurora Data API. Its layers provide it under both this service and SqlClient. */
interface DrizzleAuroraClient extends Client.Base {
  readonly [TypeId]: TypeId;
  readonly config: DrizzleAuroraClientConfig;
  /** The Data API client that runs statements outside transactions. */
  readonly client: AuroraClient;
  /** SqlClient.withTransaction with transaction settings, in a Data API transaction. A nested call becomes a
   *  savepoint and ignores the settings, because they apply to the whole transaction. */
  readonly withTransaction: <R, E, A>(self: Effect.Effect<A, E, R>, options?: TransactionOptions) => Effect.Effect<A, E | SqlError, R>;
  /** Runs one statement with the Aurora client's options. The result type follows `mode`. Inside withTransaction it
   *  runs in the transaction. */
  readonly query: AuroraQuery;
  /** Runs the Effects in one transaction, one statement at a time (the Data API runs a transaction's statements in
   *  turn), all or nothing. */
  readonly batch: <A, E, R>(effects: Iterable<Effect.Effect<A, E, R>>) => Effect.Effect<Array<A>, E | SqlError, R>;
  /** Runs the Effects concurrently, without a transaction, so each statement commits on its own. Every statement
   *  runs to the end, and the first failure in statement order fails the result. Inside withTransaction they run in
   *  the transaction, in turn. */
  readonly pipeline: <A, E, R>(effects: Iterable<Effect.Effect<A, E, R>>) => Effect.Effect<Array<A>, E | SqlError, R>;
  /** BatchExecuteStatement: one statement over many parameter sets, for insert, update and delete. Inside
   *  withTransaction it runs in the transaction. */
  readonly batchExecute: (sql: string, paramSets: unknown[][]) => Effect.Effect<{
    updateResults: Array<{
      generatedFields: unknown[];
    }>;
  }, SqlError>;
}
/** The Aurora client's query options without the ones that Effect replaces: interrupt the Effect to cancel it. */
type AuroraQueryOptions = Omit<AuroraQueryOptions$1, 'signal' | 'timeout'>;
interface AuroraQuery {
  (sql: string, params: unknown[], options: AuroraQueryOptions & {
    mode: 'buffer';
  }): Effect.Effect<QueryResult<(Buffer | null)[]>, SqlError>;
  (sql: string, params: unknown[], options: AuroraQueryOptions & {
    mode: 'raw';
  }): Effect.Effect<QueryResult<Buffer>, SqlError>;
  (sql: string, params: unknown[], options: (AuroraQueryOptions & {
    mode: 'object';
  }) | (AuroraQueryOptions & {
    mode?: 'object';
    shape: NonNullable<AuroraQueryOptions['shape']>;
  })): Effect.Effect<QueryResult<Record<string, unknown>>, SqlError>;
  (sql: string, params?: unknown[], options?: AuroraQueryOptions & {
    mode?: 'array';
  }): Effect.Effect<QueryResult<unknown[]>, SqlError>;
}
declare const DrizzleAuroraClient: Context.Service<DrizzleAuroraClient, DrizzleAuroraClient & Client.SqlClient>;
/** The Aurora client's settings, with the AWS secrets as Redacted, plus the SqlClient settings. */
interface DrizzleAuroraClientConfig extends Omit<AuroraConfig, 'credentials'> {
  readonly credentials?: {
    readonly accessKeyId: string;
    readonly secretAccessKey: Redacted.Redacted;
    readonly sessionToken?: Redacted.Redacted | undefined;
  } | undefined;
  readonly spanAttributes?: Record<string, unknown> | undefined;
  readonly transformResultNames?: ((str: string) => string) | undefined;
  readonly transformQueryNames?: ((str: string) => string) | undefined;
  readonly transformJson?: boolean | undefined;
}
/** The client settings that apply on top of an existing AuroraClient. */
type FromClientOptions = Pick<DrizzleAuroraClientConfig, 'spanAttributes' | 'transformResultNames' | 'transformQueryNames' | 'transformJson'>;
/** Creates a client over an AuroraClient. */
declare const fromClient: (base: AuroraClient, options?: (FromClientOptions & Partial<DrizzleAuroraClientConfig>) | undefined) => Effect.Effect<DrizzleAuroraClient & Client.SqlClient, never, Reactivity.Reactivity>;
/** Creates a client with its own AuroraClient. The Data API holds no connections, so there is nothing to close. */
declare const make: (config: DrizzleAuroraClientConfig) => Effect.Effect<DrizzleAuroraClient & Client.SqlClient, SqlError, Reactivity.Reactivity>;
/** A layer with its own AuroraClient. */
declare const layer: (config: DrizzleAuroraClientConfig) => Layer.Layer<DrizzleAuroraClient | Client.SqlClient, SqlError, never>;
/** Like `layer`, with the settings read from Effect Config. */
declare const layerConfig: (config: Config.Wrap<DrizzleAuroraClientConfig>) => Layer.Layer<DrizzleAuroraClient | Client.SqlClient, SqlError | Config.ConfigError, never>;
/** A layer over an AuroraClient that the caller created. */
declare const layerFromClient: (client: AuroraClient, options?: FromClientOptions) => Layer.Layer<DrizzleAuroraClient | Client.SqlClient, never, never>;
//#endregion
export { AuroraQuery, AuroraQueryOptions, DrizzleAuroraClient, DrizzleAuroraClientConfig, DrizzleAuroraClient_d_exports, FromClientOptions, type TransactionOptions, TypeId, fromClient, layer, layerConfig, layerFromClient, make };