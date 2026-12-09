import { ShapeMapper } from "./shape.js";
import { ParamType, ShapeSpec } from "./spec.js";
import { BatchOptions, Decoder, QueryResult, ResultMode } from "./types.js";
import { PgError } from "./errors.js";
//#region src/http.d.ts
interface HttpConfig {
  /** The gateway's query endpoint, e.g. 'https://db.example.com/query'. */
  url: string;
  /** Bearer token (or async getter) — the entire identity; nothing about the upstream is the client's business. */
  token?: string | (() => string | Promise<string>);
  /** Custom fetch (defaults to the global). */
  fetch?: typeof fetch;
  /** Per-OID decoder overrides (same as the wire driver). */
  types?: Record<number, Decoder>;
  jsonBigints?: 'number' | 'string' | 'bigint';
  /** date/timestamp(tz) default decode: 'date' (JS Date, default) or 'string' (exact PG text). */
  temporal?: 'date' | 'string';
  /** int8 decode target: 'bigint' (default — same as every other entry), 'string' (lossless and
   *  JSON-serialisable, for Response.json(rows)) or 'number' (lossy above 2^53). */
  int8?: 'string' | 'bigint' | 'number';
  decode?: 'auto' | 'jit' | 'interpreted';
  /** Descriptor elision (default true): echo a hash of each statement's T frame so the gateway may
   *  omit it next time. Hash = FNV-1a 64 over the raw T frame, 16 lowercase hex chars — the gateway
   *  must use the SAME algorithm or the optimization silently never engages (always harmless). */
  desc?: boolean;
}
interface HttpQueryOptions {
  mode?: ResultMode;
  shape?: ShapeSpec | ShapeMapper;
  /** Declared parameter types for Parse (Drizzle Postgres aliases or raw OIDs) — validated locally, sent as given. */
  types?: readonly ParamType[];
  timeout?: number;
  signal?: AbortSignal;
}
interface HttpBatchQuery {
  sql: string;
  params?: unknown[];
  types?: readonly ParamType[];
  mode?: ResultMode;
  shape?: ShapeSpec | ShapeMapper;
}
type HttpBatchOptions = BatchOptions & {
  timeout?: number;
  signal?: AbortSignal;
};
/** pipeline(): per-statement outcomes — statement i failed while the others committed (autocommit). */
/** One statement's outcome from `pipeline()` — the same shape `parallel()` returns. */
type HttpPipelineResult = PromiseSettledResult<QueryResult>;
declare class HttpClient {
  constructor(config: HttpConfig);
  /** Combine a per-query `timeout` with the caller's `signal`. NOT AbortSignal.any: that is Node 20.3+
   *  while this package supports Node >= 18, where it is undefined and passing both would throw. The
   *  driver's own expiry aborts with a tagged error so callers can tell it from an external abort. */
  /** One statement. Rejects with the backend's PgError when the statement failed (an E under 200 is normal). */
  query(sql: string, params: unknown[], opts: HttpQueryOptions & {
    mode: 'object';
  }): Promise<QueryResult<Record<string, unknown>>>;
  query(sql: string, params: unknown[], opts: HttpQueryOptions & {
    shape: ShapeSpec | ShapeMapper;
  }): Promise<QueryResult<Record<string, unknown>>>;
  query(sql: string, params?: unknown[], opts?: HttpQueryOptions): Promise<QueryResult>;
  /** Atomic batch: BEGIN…COMMIT on one gateway connection. Any failure — including one that fires AT
   *  COMMIT (deferred constraint, serializable 40001) — rejects the whole call with the FIRST error;
   *  every result set is discarded (they describe undone work). */
  batch(queries: HttpBatchQuery[], opts?: HttpBatchOptions): Promise<QueryResult[]>;
  /** Pipelined, NO transaction: each statement autocommits, so statement i can fail while the others
   *  committed. Never rejects for a statement error: returns one `Promise.allSettled`-style outcome per
   *  statement, in input order — the same shape as `parallel()`. */
  pipeline(queries: HttpBatchQuery[], opts?: {
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<PromiseSettledResult<QueryResult>[]>;
  /** Concurrent, NO transaction: each statement is its OWN request (and autocommit), all in flight at
   *  once. Never rejects for a statement error: waits for every request and returns one
   *  `Promise.allSettled`-style outcome per statement, in input order. */
  parallel(queries: HttpBatchQuery[], opts?: {
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<PromiseSettledResult<QueryResult>[]>;
  /** No-op — HTTP holds no connection. Present for API symmetry. */
  end(): Promise<void>;
}
/** Create a gateway client. HTTP is connectionless — there is no pool to manage, so the factory
 *  is just `client()`. */
declare function client(config: HttpConfig): HttpClient;
//#endregion
export { type Decoder, HttpBatchOptions, HttpBatchQuery, HttpClient, HttpConfig, HttpPipelineResult, HttpQueryOptions, PgError, type QueryResult, type ResultMode, client };