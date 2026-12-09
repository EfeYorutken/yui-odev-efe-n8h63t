import { BatchOptions, QueryResult } from "../types.js";
import { HttpBatchQuery, HttpClient, HttpQueryOptions } from "../http.js";
import { NeonHttpClient } from "../neon-http.js";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { SqlError } from "effect/sql/SqlError";
import * as Result from "effect/Result";
//#region src/effect/DrizzlePostgresHttpClient.d.ts
declare const TypeId = "~@drizzle/postgres/DrizzlePostgresHttpClient";
type TypeId = typeof TypeId;
/** Drizzle Postgres over HTTP. Every statement is a request; `batch` and `pipeline` send theirs in one request
 *  (Neon runs a pipeline as one request per statement). Interrupting an Effect aborts its request. */
interface DrizzlePostgresHttpClient {
  readonly [TypeId]: TypeId;
  readonly kind: 'gateway' | 'neon';
  /** The client that sends the requests. */
  readonly client: HttpClient | NeonHttpClient;
  /** Runs one statement, which commits on its own. The result type follows `mode`. */
  readonly query: HttpQuery;
  /** Runs the statements as one transaction, all or nothing, and gives their results in order. A failure fails the
   *  whole batch, with the first error. */
  readonly batch: (queries: ReadonlyArray<HttpStatement>, options?: BatchOptions) => Effect.Effect<Array<QueryResult>, SqlError>;
  /** Runs the statements without a transaction, so each commits on its own, and gives each one's outcome in order:
   *  its result, or its error. Fails only when the request as a whole does. */
  readonly pipeline: (queries: ReadonlyArray<HttpStatement>) => Effect.Effect<Array<Result.Result<QueryResult, SqlError>>, SqlError>;
}
/** One statement of `batch` or `pipeline`. `types` declares parameter types for the gateway; Neon infers them. */
type HttpStatement = HttpBatchQuery;
/** The query options without the ones that Effect replaces: interrupt the Effect to cancel it. */
type HttpStatementOptions = Omit<HttpQueryOptions, 'signal' | 'timeout'>;
interface HttpQuery {
  (sql: string, params: unknown[], options: (HttpStatementOptions & {
    mode: 'object';
  }) | (HttpStatementOptions & {
    mode?: 'object';
    shape: NonNullable<HttpStatementOptions['shape']>;
  })): Effect.Effect<QueryResult<Record<string, unknown>>, SqlError>;
  (sql: string, params?: unknown[], options?: HttpStatementOptions & {
    mode?: 'array';
  }): Effect.Effect<QueryResult<unknown[]>, SqlError>;
}
declare const DrizzlePostgresHttpClient: Context.Service<DrizzlePostgresHttpClient, DrizzlePostgresHttpClient>;
interface FromClientOptions {
  readonly spanAttributes?: Record<string, unknown> | undefined;
}
/** Creates the service over a client. `kind` says which one it is. */
declare const fromClient: (kind: "gateway" | "neon", client: HttpClient | NeonHttpClient, options?: FromClientOptions & {
  readonly host?: string | undefined;
}) => DrizzlePostgresHttpClient;
/** A layer over a client that the caller created. */
declare const layerFromClient: (kind: "gateway" | "neon", client: HttpClient | NeonHttpClient, options?: FromClientOptions) => Layer.Layer<DrizzlePostgresHttpClient, never, never>;
//#endregion
export { DrizzlePostgresHttpClient, FromClientOptions, HttpQuery, HttpStatement, HttpStatementOptions, TypeId, fromClient, layerFromClient };