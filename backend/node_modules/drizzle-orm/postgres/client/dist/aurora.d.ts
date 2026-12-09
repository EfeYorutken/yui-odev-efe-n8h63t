import { ShapeMapper } from "./shape.js";
import { ShapeSpec } from "./spec.js";
import { Decoder, QueryResult, ResultMode, TxOptions } from "./types.js";
import { PgError } from "./errors.js";
import { AwsCredentials } from "./sigv4.js";
//#region src/aurora.d.ts
type BindType = 'int' | 'bigint' | 'float' | 'numeric' | 'text' | 'bool' | 'uuid' | 'json' | 'date' | 'time' | 'timestamp' | 'bytea';
interface Bound {
  readonly __postgresBind: true;
  type: BindType;
  value: unknown;
  name?: string;
}
/** Declare a typed bind parameter for the Data API. `bind(value, type, name?)` or `bind.<type>(value, name?)`;
 *  pass a `name` to target a `:name` placeholder, otherwise it binds positionally as `:p1`, `:p2`, … */
declare const bind: ((value: unknown, type: BindType, name?: string) => Bound) & {
  int: (value: unknown, name?: string) => Bound;
  bigint: (value: unknown, name?: string) => Bound;
  float: (value: unknown, name?: string) => Bound;
  numeric: (value: unknown, name?: string) => Bound;
  text: (value: unknown, name?: string) => Bound;
  bool: (value: unknown, name?: string) => Bound;
  uuid: (value: unknown, name?: string) => Bound;
  json: (value: unknown, name?: string) => Bound;
  date: (value: unknown, name?: string) => Bound;
  time: (value: unknown, name?: string) => Bound;
  timestamp: (value: unknown, name?: string) => Bound;
  bytea: (value: unknown, name?: string) => Bound;
};
type FieldValue = {
  longValue: number;
} | {
  stringValue: string;
} | {
  doubleValue: number;
} | {
  booleanValue: boolean;
} | {
  blobValue: string;
} | {
  isNull: true;
};
interface SqlParameter {
  name: string;
  typeHint?: string;
  value: FieldValue;
}
/** Map a positional params array (raw values and/or `bind()` markers) to Data API SqlParameters. A `bind`
 *  with an explicit name binds `:name`; everything else binds positionally as `:p{index+1}`. */
declare function toParameters(params: unknown[]): SqlParameter[];
interface AuroraConfig {
  /** Aurora cluster ARN. Required. */
  resourceArn: string;
  /** Secrets Manager secret ARN holding the DB credentials. Required. */
  secretArn: string;
  database?: string;
  /** AWS region. Defaults to the region parsed from resourceArn. */
  region?: string;
  /** AWS credentials. Defaults to AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY / AWS_SESSION_TOKEN env vars. */
  credentials?: AwsCredentials;
  /** Override the endpoint URL. Defaults to https://rds-data.<region>.amazonaws.com. */
  endpoint?: string;
  /** Bring-your-own signer (e.g. an aws4fetch client or the AWS SDK) — returns the headers to send.
   *  When set, the built-in WebCrypto SigV4 is bypassed. */
  sign?: (req: {
    method: string;
    url: string;
    body: string;
    headers: Record<string, string>;
  }) => Record<string, string> | Promise<Record<string, string>>;
  /** Custom fetch (defaults to the global fetch). */
  fetch?: typeof fetch;
  /** How many times to retry a resuming (Aurora v2 wake-up) or throttled call. Default 5. */
  maxRetries?: number;
  types?: Record<number, Decoder>;
  jsonBigints?: 'number' | 'string' | 'bigint';
  temporal?: 'date' | 'string';
  decode?: 'auto' | 'jit' | 'interpreted';
}
interface AuroraQueryOptions {
  mode?: ResultMode;
  /** Declare the result columns up front (same spec as the wire driver's `shape`): decode targets come
   *  from YOUR declaration instead of the Data API's reported types, and the mapper is compiled per
   *  shape. Positional — entry i describes column i. `'unknown'` defers one column to the reported
   *  type. Implies mode:'object' unless mode says otherwise. */
  shape?: ShapeSpec | ShapeMapper;
  timeout?: number;
  signal?: AbortSignal;
}
/** Callback run inside begin()/transaction() with the transaction-scoped client. */
type AuroraTxFn<T> = (tx: AuroraClient) => T | Promise<T>;
declare class AuroraClient {
  /** The Data API endpoint the client calls. */
  readonly endpoint: string;
  get state(): 'ready';
  get inTransaction(): boolean;
  constructor(config: AuroraConfig);
  /** Combine a per-query `timeout` with the caller's `signal` (this entry accepted `timeout` in its
   *  options but never applied it). Not AbortSignal.any — that needs Node 20.3+, package says >= 18. */
  /** The column plan for a result set: the declared `shape` when given, else the Data API's own
   *  columnMetadata. Mirrors http and neon-http — a shape's 'unknown' (oid 0) columns resolve positionally
   *  against the reported types first, then arrays get tagged and `temporal` is applied. The Data API
   *  always sends TEXT-shaped values, so a shape's binary format request is downgraded. */
  /** The column plan for a result set: the declared `shape` when given, else the Data API's own
   *  columnMetadata. A shape's 'unknown' (oid 0) columns resolve positionally against the reported
   *  types first, then arrays get tagged and `temporal` is applied. The Data API always sends
   *  TEXT-shaped values, so a shape's binary format request is downgraded. */
  /** Run one SQL statement via the Data API. `params` may mix raw values and `bind()` markers. */
  query(sql: string, params: unknown[], opts: {
    shape: ShapeSpec | ShapeMapper;
    mode?: 'object';
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<Record<string, unknown>>>;
  query(sql: string, params: unknown[], opts: {
    mode: 'object';
    shape?: ShapeSpec | ShapeMapper;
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
    mode: 'buffer';
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<(Buffer | null)[]>>;
  query(sql: string, params: unknown[], opts: {
    mode: 'raw';
    timeout?: number;
    signal?: AbortSignal;
  }): Promise<QueryResult<Buffer>>;
  /** Bulk-execute ONE statement over many parameter sets (BatchExecuteStatement). For INSERT/UPDATE/DELETE —
   *  it returns no result rows. Each set is a params array (raw values and/or `bind()`), like `query`. */
  batch(sql: string, paramSets: unknown[][], opts?: {
    signal?: AbortSignal;
  }): Promise<{
    updateResults: Array<{
      generatedFields: unknown[];
    }>;
  }>;
  /** Run `fn` inside a Data API transaction (BeginTransaction → threaded transactionId → Commit, or
   *  Rollback + rethrow on error). A nested begin() uses a SAVEPOINT. `transaction()` is an alias. */
  begin<T>(fn: AuroraTxFn<T>): Promise<T>;
  begin<T>(options: TxOptions, fn: AuroraTxFn<T>): Promise<T>;
  transaction<T>(fn: AuroraTxFn<T>): Promise<T>;
  transaction<T>(options: TxOptions, fn: AuroraTxFn<T>): Promise<T>;
  /** Starts a Data API transaction (BeginTransaction) and returns a client whose statements run in it. End it with
   *  `commitTransaction()` or `rollbackTransaction()` on that client. For a caller that owns the transaction's
   *  boundaries, like the Effect entry; begin(fn) does both ends for you. */
  openTransaction(): Promise<AuroraClient>;
  /** Commits the transaction of a client from `openTransaction()` (CommitTransaction). */
  commitTransaction(): Promise<void>;
  /** Rolls back the transaction of a client from `openTransaction()` (RollbackTransaction). */
  rollbackTransaction(): Promise<void>;
  /** No-op — the Data API holds no connection. Present for API symmetry. */
  end(): Promise<void>;
}
/** Create an Aurora Data API client. */
declare function connect(config: AuroraConfig): Promise<AuroraClient>;
/** Alias of `connect` — the Data API is connectionless, so there is no pool to manage. */
declare function createPool(config: AuroraConfig): AuroraClient;
//#endregion
export { AuroraClient, AuroraConfig, AuroraQueryOptions, AuroraTxFn, type AwsCredentials, BindType, Bound, PgError, bind, connect, createPool, toParameters };