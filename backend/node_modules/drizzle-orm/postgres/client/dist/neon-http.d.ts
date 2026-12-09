import { ShapeMapper } from "./shape.js";
import { ShapeSpec } from "./spec.js";
import { BatchOptions, Decoder, QueryResult, ResultMode } from "./types.js";
import { defaultDecoders } from "./decode.js";
import { PgError } from "./errors.js";
//#region src/neon-http.d.ts
type JsonBigints = 'number' | 'string' | 'bigint';
/** Config for the Neon HTTP driver. Pass a `postgres://…neon.tech/db?sslmode=require` connection string
 *  (as `url` or the first arg) — it carries the credentials Neon's endpoint needs. */
interface NeonHttpConfig {
  url?: string;
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database?: string;
  /** Per-OID decoder overrides (same as the wire driver). */
  types?: Record<number, Decoder>;
  /** Oversized-integer handling inside json/jsonb values. */
  jsonBigints?: JsonBigints;
  /** date/timestamp(tz) default decode: 'date' (JS Date) or 'string' (exact PG text). */
  temporal?: 'date' | 'string';
  /** Row-decode strategy: 'auto' (default), 'jit', or 'interpreted'. */
  decode?: 'auto' | 'jit' | 'interpreted';
  /** Override the SQL endpoint URL (string) or builder `(host, port) => url`. Default derives it from the
   *  host: replace the first label with `api.` (or `apiauth.` when `authToken` is set) + `/sql`. */
  fetchEndpoint?: string | ((host: string, port: number) => string);
  /** Bearer token (or async getter) for Neon Authorize / RLS — sent as `Authorization: Bearer …`. */
  authToken?: string | (() => string | Promise<string>);
  /** Custom fetch implementation (defaults to the global `fetch`). */
  fetch?: typeof fetch;
}
interface NeonHttpQueryOptions {
  mode?: ResultMode;
  /** Decode with a declared column shape (typed/JSON targets). Binary formats are ignored — HTTP is text. */
  shape?: ShapeSpec | ShapeMapper;
  timeout?: number;
  signal?: AbortSignal;
}
type NeonTxOptions = BatchOptions & {
  timeout?: number;
  signal?: AbortSignal;
};
/** One query in a `transaction([...])` batch. */
interface NeonTxQuery {
  sql: string;
  params?: unknown[];
  mode?: ResultMode;
  shape?: ShapeSpec | ShapeMapper;
}
declare class NeonHttpClient {
  /** For API symmetry with the wire driver — an HTTP client is always "ready" (no socket). */
  get state(): 'ready';
  constructor(config?: string | NeonHttpConfig);
  /** Run one SQL statement over HTTP and return a QueryResult. `sql` may be a string or builder chunks. */
  query(sql: string, params: unknown[], opts: {
    shape: ShapeSpec | ShapeMapper;
    mode?: 'object';
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<Record<string, unknown>>>;
  query(sql: string, params?: unknown[], opts?: {
    mode?: 'array';
    shape?: ShapeSpec | ShapeMapper;
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<unknown[]>>;
  query(sql: string, params: unknown[], opts: {
    mode: 'object';
    shape?: ShapeSpec | ShapeMapper;
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<Record<string, unknown>>>;
  query(sql: string, params: unknown[], opts: {
    mode: 'buffer';
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<(Buffer | null)[]>>;
  query(sql: string, params: unknown[], opts: {
    mode: 'raw';
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<Buffer>>;
  /** Run a set of queries as ONE ATOMIC transaction in a single request (BEGIN…COMMIT server-side, or
   *  ROLLBACK on any error). Results in input order. This is the transaction primitive for stateless HTTP;
   *  the interactive `begin(fn)` form is not available (use @drizzle-team/postgres/neon-ws for that). */
  transaction(queries: NeonTxQuery[], opts?: NeonTxOptions): Promise<QueryResult[]>;
  /** Concurrent, NO transaction: each statement is its OWN request (and autocommit), all in flight at
   *  once. Never rejects for a statement error: waits for every request and returns one
   *  `Promise.allSettled`-style outcome per statement, in input order */
  parallel(queries: NeonTxQuery[], opts?: {
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<PromiseSettledResult<QueryResult<never>>[]>;
  /** No-op — HTTP holds no connection. Present for API symmetry. */
  end(): Promise<void>;
}
/** Create a Neon HTTP client. Accepts a connection string or a config object. */
declare function connect(config?: string | NeonHttpConfig): Promise<NeonHttpClient>;
/** Alias of `connect` — HTTP is connectionless, so there is no pool to manage (returns the same client). */
declare function createPool(config?: string | NeonHttpConfig): NeonHttpClient;
//#endregion
export { NeonHttpClient, NeonHttpConfig, NeonHttpQueryOptions, NeonTxOptions, NeonTxQuery, PgError, connect, createPool, defaultDecoders };