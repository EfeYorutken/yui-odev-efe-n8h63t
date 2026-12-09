import { ShapeMapper } from "./shape.js";
import { ParamType, PgType, ShapeEntries, ShapeOf, ShapeSpec } from "./spec.js";
import { Plugin } from "./plugin.js";
import { BatchOptions, CancelOptions, ConnectConfig, ConnectionTypeConfig, Decoder, Field, PostgresSocket, QueryResult, StreamOptions, Transport, TxOptions } from "./types.js";
import { CodegenCol } from "./decode.js";
import { RawParams } from "./encode.js";
import { RowMappers } from "./mapper.js";
import { Cursor, CursorOptions } from "./cursor.js";
import { Duplex } from "node:stream";
//#region src/connection.d.ts
type ConnState = 'idle' | 'connecting' | 'ready' | 'reconnecting' | 'closed';
type TransportFactory = (cfg: NormalizedConfig, signal: AbortSignal) => Promise<Duplex>;
type CancelFn = NonNullable<Transport['cancel']>;
declare function registerDefaultTransport(transport: TransportFactory, cancel: CancelFn): void;
/** The transport that the runtime entry registered, or null under ./core. Replication dials with it. */
declare function getDefaultTransport(): TransportFactory | null;
interface NormalizedConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  ssl: Exclude<NonNullable<ConnectConfig['ssl']>, 'disable'>;
  applicationName: string;
  connectTimeout: number;
  decoders: Map<number, Decoder>;
  options?: string;
  statementTimeout?: number;
  idleInTransactionSessionTimeout?: number;
  channelBinding?: 'disable' | 'prefer' | 'require';
  prepare: boolean;
  binaryParams: boolean;
  pipelineDepth: number;
  pipelineAuto: boolean;
  pipelineFlush: 'sync' | 'microtask';
  temporal: 'date' | 'string';
  int8: 'bigint' | 'string' | 'number';
  textValues: boolean;
  resultFields: boolean;
  reuseBinaryOids: Set<number>;
  reconnect: {
    enabled: boolean;
    base: number;
    max: number;
    maxRetries: number | null;
  };
  transport?: Transport;
  socket?: () => PostgresSocket | Promise<PostgresSocket>;
  path?: string;
  plugins: Plugin[];
  isBehindPooler?: boolean;
  viaNeonProxy?: boolean;
}
/** Per-chunk progress for bulkInsert/bulkUpdate/copyMany. Fired as each chunk is CONFIRMED
 *  by the server (FIFO, so cumulative fields are monotone). */
interface BulkProgress {
  rows: number;
  totalRows: number;
  affected: number;
  bytes: number;
  elapsedMs: number;
  chunk: number;
  chunks: number;
}
/** A COPY FROM STDIN payload source: any (async) iterable of raw COPY-format bytes/strings —
 *  arrays of chunks, generators, Node Readable streams. Chunks need not align with row boundaries. */
type CopySource = Iterable<string | Uint8Array> | AsyncIterable<string | Uint8Array>;
/** @internal Whether bulkInsert/bulkUpdate (`chunk` defaults to the adaptive size) or copyMany (`chunk` defaults to
 *  one COPY) sends the rows as more than one statement. Only then does `atomic` need a transaction. */
declare function bulkIsChunked(operation: 'bulkInsert' | 'bulkUpdate' | 'copyMany', names: readonly string[], rows: readonly (readonly unknown[] | Readonly<Record<string, unknown>>)[], chunk: number | undefined): boolean;
/** One open transaction or savepoint. Postgres nests savepoints in the order they are created, and releasing or
 *  rolling back to one also ends every savepoint made after it. So the nested transactions that are opened
 *  directly in one level run one at a time, in call order: each waits on `tail` for the one before it. A nested
 *  transaction opened inside another one's callback belongs to that one's level and doesn't wait for it. */
interface TransactionLevel {
  readonly conn: object;
  open: boolean;
  tail: Promise<unknown> | undefined;
}
/** The transaction or savepoint whose callback the calling code runs in. */
declare const transactionLevel: () => TransactionLevel | undefined;
/** Runs `fn` as code of `level`: a nested transaction that `fn` opens belongs to it. For a caller whose async
 *  context doesn't follow its control flow, as an Effect fiber's doesn't. */
declare const inTransactionLevel: <T>(level: TransactionLevel, fn: () => T) => T;
/** The callback run inside begin()/transaction(), given the transaction-scoped connection. */
type TxFn<T, Config extends ConnectionTypeConfig = ConnectionTypeConfig> = (tx: Connection<Config>) => T | Promise<T>;
declare const RESULT_FIELDS: unique symbol;
/** The server's column descriptions of a socket query result, or undefined for results from other entries. */
declare const resultFields: (result: object) => Field[] | undefined;
declare const NEON_PROXY: unique symbol;
declare function viaNeonProxy(host: string, socket: unknown): boolean;
declare function styleStartupParams(options: string | undefined, behindPooler: boolean, neonProxy: boolean): {
  options?: string;
  DateStyle?: string;
  IntervalStyle?: string;
};
/** Whether TLS verification rejected the server certificate for a reason that a retry cannot fix. */
declare function isUntrustedCertificate(err: unknown): boolean;
/** The starting pipeline depth of a connection built from `config` (1 = no pipelining). Resolves the
 *  host and port the way the Connection constructor does, so pooler detection matches. */
declare function pipelineDepthOf(config: ConnectConfig): number;
/** Whether a (url-resolved) config's connections go through a transaction pooler: the `pooler` option (or
 *  `?pooler=` / `?pgbouncer=` in its URL), else detected from the host and port. The one place a Connection
 *  and a Pool both read it from. */
declare function behindPoolerOf(config: ConnectConfig): boolean;
/** Whether a (url-resolved) config's connections use server-side named statements: `prepare`, else off
 *  behind a transaction pooler that doesn't keep them across backends (all but Neon's and PlanetScale's). */
declare function prepareOf(config: ConnectConfig): boolean;
declare class Connection<Config extends ConnectionTypeConfig = ConnectionTypeConfig> {
  readonly cfg: NormalizedConfig;
  state: ConnState;
  serverParams: Record<string, string>;
  backendKey: {
    pid: number;
    secret: number;
  } | null;
  txStatus: string;
  /** True if the connection is inside (or in a failed) transaction. */
  get inTransaction(): boolean;
  /** Live scheduler snapshot: how many queries are queued, in flight now, and the max ever in flight
   *  at once (a nonzero-above-1 max confirms pipelining actually engaged). */
  /** @internal Socket writes and round trips so far, which pool.batch compares to report a batch's own. */
  get _wireCounters(): {
    writes: number;
    roundTrips: number;
  };
  /** @internal Issue `fn`'s queries as one explicit pipeline: they are not held to `pipelineDepth`, so
   *  `pipeline: false` does not turn them into one round trip each. Behind a transaction pooler they
   *  stay at the depth: each is its own transaction, and the pooler may give the next one another
   *  backend while it is already on the wire. `fn` must enqueue synchronously. */
  _pipelined<T>(fn: () => T): T;
  /** @internal Queries queued or in flight. The pool reads it to pick the least-loaded connection. */
  get _load(): number;
  get stats(): {
    queued: number;
    inflight: number;
    maxInflight: number;
    pipelineDepth: number;
    writes: number;
  };
  /** Recent network round-trip samples in ms (oldest→newest, up to RTT_WINDOW). Seeded at connect
   *  from the auth-handshake legs (the polluted startup→first-response leg is skipped), then kept
   *  fresh by each query's time-to-first-byte. `min` ≈ the network floor; `avg` smooths jitter.
   *  Handy for tuning things like pipelining. All fields are null/empty until the first sample. */
  get rtt(): {
    avg: number | null;
    min: number | null;
    last: number | null;
    count: number;
    samples: number[];
  };
  /** @param decode - @internal a pool's decode state, shared by all of its connections */
  constructor(config?: ConnectConfig, decode?: DecodeState);
  /** Cached JIT Bind+Execute+Sync encoder for a binary plan. Keyed by plan identity (stable per
   *  statement/paramTypes); recompiled only if the statement name or result-format changes for that plan. */
  connect(): Promise<this>;
  /** Pending while a canceled query is still draining. Resolves when the connection is safe to reuse,
   *  or when it was closed because a cancel request might still reach a later query. */
  get cancelSettled(): Promise<void> | undefined;
  query<K extends string>(sql: string, params: readonly unknown[], opts: {
    shape: ShapeOf<K> | ShapeEntries | ShapeMapper;
    mode?: 'object';
    name?: string;
    metrics?: boolean | 'ms' | 'us';
    debug?: boolean;
  } & CancelOptions<Config>): Promise<QueryResult<Record<string, unknown>>>;
  query(sql: string, params?: readonly unknown[] | RawParams, opts?: {
    name?: string;
    snapshot?: string;
    params?: readonly ParamType[];
    mode?: 'array';
    metrics?: boolean | 'ms' | 'us';
    debug?: boolean;
    trace?: boolean;
    shape?: ShapeSpec | ShapeMapper;
    binary?: boolean;
  } & CancelOptions<Config>): Promise<QueryResult<unknown[]>>;
  query(sql: string, params: readonly unknown[] | RawParams, opts: {
    name?: string;
    snapshot?: string;
    params?: readonly ParamType[];
    mode: 'object';
    metrics?: boolean | 'ms' | 'us';
    debug?: boolean;
    trace?: boolean;
    shape?: ShapeSpec | ShapeMapper;
    binary?: boolean;
  } & CancelOptions<Config>): Promise<QueryResult<Record<string, unknown>>>;
  query(sql: string, params: readonly unknown[] | RawParams, opts: {
    name?: string;
    params?: readonly ParamType[];
    mode: 'wire';
    metrics?: boolean | 'ms' | 'us';
    trace?: boolean;
  } & CancelOptions<Config>): Promise<Uint8Array[]>;
  query(sql: string, params: readonly unknown[] | RawParams, opts: {
    name?: string;
    snapshot?: string;
    params?: readonly ParamType[];
    mode: 'buffer';
    metrics?: boolean | 'ms' | 'us';
    debug?: boolean;
    trace?: boolean;
    binary?: boolean;
  } & CancelOptions<Config>): Promise<QueryResult<(Buffer | null)[]>>;
  query(sql: string, params: readonly unknown[] | RawParams, opts: {
    name?: string;
    snapshot?: string;
    params?: readonly ParamType[];
    mode: 'raw';
    metrics?: boolean | 'ms' | 'us';
    debug?: boolean;
    trace?: boolean;
    binary?: boolean;
  } & CancelOptions<Config>): Promise<QueryResult<Buffer>>;
  /** Run a query whose result columns are declared upfront (name + wire OID + per-column format/target).
   *  Requests the given wire formats from the server (binary for `format:'binary'` columns) and decodes
   *  with a typed mapper — enabling the binary result format for supported types without a Describe round
   *  trip. `columns` MUST match the SELECT's result columns (count + order). */
  queryTyped(sql: string, params: unknown[], columns: CodegenCol[], opts?: {
    mode?: 'array' | 'object';
    metrics?: boolean | 'ms' | 'us';
    debug?: boolean;
    trace?: boolean;
  } & CancelOptions<Config>): Promise<QueryResult<never>>;
  /** Batch-insert rows via `insert into t (…) select * from unnest($1::x[], …)` — ONE prepared
   *  statement regardless of row count, params encoded as BINARY arrays from the first
   *  execution (declared types), transaction-pooler safe. Rows are arrays (column order) or
   *  records (keyed by column name). Large batches AUTO-CHUNK adaptively per batch (~1024
   *  cells and <=~32KB per statement, row size sampled from the batch; explicit `chunk` wins)
   *  (giant single unnest statements make the server materialize whole arrays first) — the
   *  chunks pipeline on this connection and the call stays ATOMIC: it wraps itself in a
   *  transaction unless one is already open. `atomic: false` flips to the WAL-friendly mode:
   *  chunks run SEQUENTIALLY and each COMMITS on its own — incremental WAL flushes and short
   *  transactions instead of one giant end-of-load flush; a failure stops at the chunk
   *  boundary, keeps prior chunks, and the error carries `insertedRows`. `returning` rows
   *  concatenate across chunks in input order. `chunk` overrides the chunk size; `metrics`
   *  applies to unchunked calls.
   *
   *  `defaults: true` opts OUT of unnest into a multi-row VALUES insert so per-cell column
   *  DEFAULTs can be requested: a cell that is `undefined` (or a missing object key) emits the
   *  literal `DEFAULT` keyword (the server applies the column default — a constant, `now()`,
   *  `nextval(…)`, anything), while an explicit `null` still inserts SQL NULL. (The unnest path
   *  can't express this: it sends every column, so an undefined there becomes NULL and OVERRIDES
   *  the default.) Trade-off: the statement text encodes the DEFAULT positions and the chunk size, so
   *  there is no single immutable statement to prepare: a text goes out unnamed the first time and is
   *  prepared under a name once it repeats, and the named ones of a connection are kept within a memory
   *  budget, the least recently used closed on the server (see valuesStatement). Params go out text-encoded with server type inference (no declared OIDs); every other option
   *  (chunking, atomic/WAL, returning, onProgress) behaves the same. */
  bulkInsert(table: string, columns: Readonly<Record<string, PgType>>, rows: readonly (readonly unknown[] | Readonly<Record<string, unknown>>)[], opts?: {
    returning?: string;
    name?: string;
    chunk?: number;
    atomic?: boolean;
    defaults?: boolean;
    metrics?: boolean | 'ms' | 'us';
    onProgress?: (p: BulkProgress) => void;
  } & CancelOptions<Config>): Promise<QueryResult<never>>;
  /**
   * The server-side name a `bulkInsert({ defaults: true })` statement is sent under, if it gets one.
   *
   * The text of such a statement holds which cells are DEFAULT and how many rows the chunk has, so the number of
   * distinct texts has no bound: rows that leave out different columns, or batches of different sizes, give a new
   * text almost every call. A name for every text is a prepared statement for every text, kept by the server until
   * the connection closes (measured: 387 MB of backend memory after 6,000 distinct 64-row statements). No names at
   * all means the server parses a repeating statement every time, which is up to 1.9x slower. So:
   * - a text is sent unnamed the first time it is seen, and named from the second time on: a text that never
   *   repeats leaves nothing behind
   * - the named statements of a connection stay within VALUES_NAMES_BUDGET of estimated server memory. When a
   *   new one does not fit, the least recently used ones are dropped here and closed on the server (the Close
   *   goes out in front of the next statement, in the same write)
   * - a statement with an execution queued or in flight is never dropped: that execution may reach the server
   *   after the Close would. If that leaves no room, the new text is sent unnamed
   */
  /** Bulk-UPDATE rows matched by key column(s):
   *  `update t set c = u.c, … from unnest($1::…[], …) u(cols…) where t.k = u.k`.
   *  `columns` declares key + SET columns together (one record, like bulkInsert); `by` names
   *  the key subset (string or array — composite keys allowed); the remaining columns are SET.
   *  Same engine as bulkInsert: ONE immutable prepared statement, binary array params,
   *  adaptive per-batch chunking, atomic by default; `atomic: false` = WAL-friendly per-chunk
   *  commits (a failure keeps prior chunks; the error carries `updatedRows`). rowCount = rows
   *  actually updated — keys that match nothing simply don't count. Caveats: a key appearing
   *  TWICE in one call is indeterminate (Postgres silently picks one winner) — dedupe first;
   *  NULL keys never match (SQL `=`); `returning` rows arrive in server order, not input order. */
  bulkUpdate(table: string, columns: Readonly<Record<string, PgType>>, rows: readonly (readonly unknown[] | Readonly<Record<string, unknown>>)[], opts: {
    by: string | readonly string[];
    returning?: string;
    name?: string;
    chunk?: number;
    atomic?: boolean;
    metrics?: boolean | 'ms' | 'us';
    onProgress?: (p: BulkProgress) => void;
  } & CancelOptions<Config>): Promise<QueryResult<never>>;
  /** COPY FROM STDIN. `sql` must be a `COPY … FROM STDIN` statement; `source` yields raw
   *  COPY-format payload (text/csv/binary, matching the SQL) as strings or bytes — chunk
   *  boundaries need not align with rows, and Node Readable streams / generators work as-is.
   *  Runs SOLO on the connection (pipelined queries wait for it). Resolves with the server's
   *  `COPY n` row count. For a rows-in-memory one-liner see copyMany(). */
  copyFrom(sql: string, source: CopySource, opts?: {
    metrics?: boolean | 'ms' | 'us';
  } & CancelOptions<Config>): Promise<QueryResult<never>>;
  /** Bulk-load rows with COPY — the fastest insert path. Uses FORMAT BINARY when every column
   *  type supports it (strict client-side typing; a mismatched value rejects with its row and
   *  column named), else the universal text format (the server parses/validates each field).
   *  COPY is all-or-nothing (one bad row aborts the whole load) and has no ON CONFLICT /
   *  RETURNING — for those, COPY into a temp/unlogged table and `insert … select`.
   *  `chunk` splits huge loads into one COPY statement per chunk (default: one COPY, which is
   *  fastest); with `atomic: false` each chunk COMMITS on its own — the WAL-friendly mode for
   *  very large loads (incremental WAL flushes, short transactions; a failure keeps prior
   *  chunks and the error carries `insertedRows`), otherwise chunks share one transaction. */
  copyMany(table: string, columns: Readonly<Record<string, PgType>>, rows: readonly (readonly unknown[] | Readonly<Record<string, unknown>>)[], opts?: {
    format?: 'binary' | 'text';
    chunk?: number;
    atomic?: boolean;
    metrics?: boolean | 'ms' | 'us';
    onProgress?: (p: BulkProgress) => void;
  } & CancelOptions<Config>): Promise<QueryResult<never>>;
  /** Server-side cursor over a SELECT on THIS connection — created synchronously, opened
   *  lazily on the first next(). Owns the connection's transaction while open (like begin()):
   *  don't interleave other transactional work until it's closed/drained. For a dedicated
   *  connection per cursor, use pool.cursor(). */
  cursor<Row = Record<string, unknown>>(opts: CursorOptions): Cursor<Row>;
  /** Run `fn` inside a transaction on THIS connection. Sends BEGIN (with optional isolation/mode options),
   *  runs the callback with the transaction-scoped connection (`tx === this`), then COMMITs and resolves
   *  with the callback's return value — or ROLLBACKs and rethrows if it throws. A begin() while already in
   *  a transaction nests via SAVEPOINT (partial rollback). `transaction()` is an alias. Queries issued
   *  concurrently inside (e.g. Promise.all) pipeline on this one connection. */
  begin<T>(fn: TxFn<T, Config>): Promise<T>;
  begin<T>(options: TxOptions, fn: TxFn<T, Config>): Promise<T>;
  transaction<T>(fn: TxFn<T, Config>): Promise<T>;
  transaction<T>(options: TxOptions, fn: TxFn<T, Config>): Promise<T>;
  /** @internal The engine behind `pool.batch`: a whole transaction in ONE round trip. BEGIN (built from
   *  `options`, plus `set transaction snapshot` when one is given), every statement `issue` enqueues, and
   *  COMMIT are dispatched back-to-back in the SAME tick, so under pipelining they leave in a single socket
   *  write and settle on a single round trip — where begin() pays three (await BEGIN, run the body, await
   *  COMMIT). Atomic exactly like begin(): a failing statement aborts the transaction, every statement behind
   *  it fails with 25P02, and the trailing COMMIT becomes a ROLLBACK server-side — nothing is left open. A
   *  statement that never reaches the wire (client-side encode failure, …) can't abort anything server-side,
   *  so its group flips `failed` and the trailing COMMIT is serialized as ROLLBACK instead (see BatchGroup).
   *  Rejects with the first rejection to fire: statements settle in wire order, so a 25P02 fallout never
   *  masks the error that caused it, and a failed snapshot import or COMMIT (e.g. a deferred constraint)
   *  surfaces as itself. Resolves with the statements' results, in order. `issue` MUST enqueue synchronously:
   *  a statement issued after an `await` lands behind COMMIT, outside the transaction. The statements
   *  pipeline at any depth, including `pipeline: false` and behind a transaction pooler (one transaction
   *  keeps one backend).
   *  Allocation-lean by design (batches are hot): no Promise.allSettled records or intermediate arrays — one
   *  results array, one shared rejection handler, and one `then` per statement. */
  pipelinedTransaction<T>(options: BatchOptions | undefined, issue: (conn: Connection<Config>) => Promise<T>[]): Promise<T[]>;
  stream<Row = unknown[]>(sql: string, params?: readonly unknown[], opts?: StreamOptions & CancelOptions<Config>): AsyncIterableIterator<Row>;
  /** COPY … TO STDOUT as a RAW byte relay — the sending half of a direct copy pipe:
   *
   *      await target.copyFrom('copy t from stdin (format binary)',
   *                            source.copyTo('copy t to stdout (format binary)'))
   *
   *  Chunks are opaque bytes with NO row/boundary alignment guarantee (copyFrom is equally
   *  boundary-agnostic); nothing is decoded, so memory stays bounded regardless of table size.
   *  Buffered bytes above `highWaterMark` (default 512KB) pause the socket where the transport
   *  supports pause/resume (node does); `result` resolves with the final 'COPY n' tag. Runs SOLO
   *  on the connection like copyFrom — pool users should check a connection out. On a pooled
   *  connection, break/return() cancels the COPY like timeout/signal do (CancelRequest where the
   *  transport has one, else the grace-timer teardown). On a single connection or inside a
   *  transaction, it ends without a cancel. The driver drops the remaining frames while the server
   *  finishes the copy. A single connection cannot cancel, and a cancel inside a transaction would
   *  abort the transaction. COPY accepts no $n params — any dynamic values must be inlined with care. */
  copyTo(sql: string, opts?: {
    highWaterMark?: number;
  } & CancelOptions<Config>): AsyncIterableIterator<Uint8Array> & {
    result: Promise<{
      command: string | null;
      rowCount: number | null;
    }>;
  };
  end(): Promise<void>;
}
/** Decoder map + row mapper cache. A pool builds one and hands it to every connection it opens, so a
 *  shape compiles once per pool. Never shared across pools/clients: they may point at different databases,
 *  where the same type (an extension type, enum, domain) has a different OID. */
interface DecodeState {
  decoders: Map<number, Decoder>;
  rowMappers: RowMappers;
}
declare function createDecodeState(config: ConnectConfig): DecodeState;
/** Creates a connection that a pool owns. Only such a connection cancels its queries. */
declare function createPooledConnection(config: ConnectConfig, decode?: DecodeState): Connection<{
  pooled: true;
}>;
//#endregion
export { BulkProgress, Connection, CopySource, DecodeState, NEON_PROXY, NormalizedConfig, RESULT_FIELDS, TransactionLevel, TxFn, behindPoolerOf, bulkIsChunked, createDecodeState, createPooledConnection, getDefaultTransport, inTransactionLevel, isUntrustedCertificate, pipelineDepthOf, prepareOf, registerDefaultTransport, resultFields, styleStartupParams, transactionLevel, viaNeonProxy };