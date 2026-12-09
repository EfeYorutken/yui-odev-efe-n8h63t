import { BatchMetrics, BatchResult, BatchRunOptions, PoolConfig, QueryOptions, QueryResult, TxOptions } from "./types.js";
import { Cursor, CursorOptions } from "./cursor.js";
import { Connection, TxFn } from "./connection.js";
import { ReplicateHandle, ReplicateOptions } from "./cdc.js";
import { VercelPoolSurface } from "./compat/vercel.js";
//#region src/pool.d.ts
interface Pool extends VercelPoolSurface {}
declare class Pool {
  constructor(config?: string | PoolConfig);
  /** Whether this pool's connections go through a transaction-mode pooler (PgBouncer, Supavisor, a Neon
   *  `-pooler` host): detected from the host and port, or stated by the `pooler` option or a `?pooler=` /
   *  `?pgbouncer=` URL flag (ADR 0019). Not to be confused with a pooled connection, which is any
   *  connection this pool opened. */
  readonly behindPooler: boolean;
  /** Whether queries may use server-side named statements: the `prepare` option, else off behind a pooler.
   *  A `{ name }` on a query is dropped when this is false. */
  readonly prepare: boolean;
  get size(): number;
  get idleCount(): number;
  get waiting(): number;
  get isDown(): boolean;
  /** Why the pool is currently `down` (or last was): the newest probe failure, else the error that
   *  tripped the breaker. `null` when healthy. The same error rides as `cause` on a recovery timeout. */
  get lastError(): Error | null;
  /** Run `fn` with the txGuard lifted — for the rare deliberate "I want a SEPARATE connection here, one
   *  that outlives this transaction's rollback" (an audit row that must survive). Uses run(), never
   *  enterWith()/disable(), which Workers' AsyncLocalStorage omits. */
  outsideTransaction<T>(fn: () => T | Promise<T>): Promise<T>;
  /** Start a managed CDC session, the same as {@link replicate}. The replication connection uses the
   *  connection settings of this pool, so `options` has no `url`. The session does not use a pool
   *  connection, and `end()` does not stop it. */
  replicate(options: Omit<ReplicateOptions, 'url'>): ReplicateHandle;
  acquire(): Promise<Connection<{
    pooled: true;
  }>>;
  release(conn: Connection): void;
  /** @internal Run one standalone query: shared with other queries when the pool pipelines, else on
   *  a connection checked out for it alone. */
  _run(sql: string, params: unknown[], opts: QueryOptions, onConnection?: (c: Connection) => void): Promise<QueryResult<never>>;
  /** Build a LAZY query. It does NOT run until awaited, `.execute()`d, or passed to `pool.batch(...)`.
   *  Awaiting it (or `.execute()`) runs it as a one-shot autocommit query, pipelined with other callers'
   *  queries on the least-loaded connection (see the pipelining note at the top of this file). Its value
   *  is composition: hand un-run queries to `pool.batch`. */
  query(sql: string, params?: unknown[], opts?: QueryOptions): PoolQuery;
  /** Run a query NOW and return a Promise. The eager sibling of `query()` —
   *  use it for fire-and-forget or when you don't want lazy semantics. `pool.execute(x)` ≡ `pool.query(x).execute()`. */
  execute(sql: string, params?: unknown[], opts?: QueryOptions): Promise<QueryResult<never>>;
  /** Run a set of `query()` objects as ONE ATOMIC transaction on a single connection, in ONE round trip:
   *  BEGIN, the queries and COMMIT are pipelined back-to-back in a single socket write — or the transaction
   *  rolls back and the call rejects if ANY fails (all-or-nothing). Results in input order. Reach for
   *  pipeline() when the queries are independent (no atomicity), or parallel() to fan out.
   *  Pipelines even with `pipeline: false` and behind a transaction pooler.
   *  `options` configure the transaction, as for `begin(options, fn)` (isolation, readOnly, deferrable,
   *  snapshot).
   *  A query's own error carries `failedQueryIndex` (its position in `queries`); an error from the snapshot
   *  import or COMMIT (e.g. a deferred constraint) belongs to no query and has none.
   *  With `metrics` on, the results carry the batch's telemetry as `results.metrics` (see BatchMetrics):
   *  each query's metrics plus what the batch did as a whole, such as its round trips and how many
   *  statements the server parsed or reused. */
  batch(queries: PoolQuery[], options: BatchRunOptions & {
    metrics: true | 'ms' | 'us';
  }): Promise<BatchResult & {
    metrics: BatchMetrics;
  }>;
  batch(queries: PoolQuery[], options?: BatchRunOptions): Promise<BatchResult>;
  /** Pipeline a set of queries on ONE connection with NO transaction: sent back-to-back (~1 round trip),
   *  each its OWN autocommit — a failure does NOT roll back the others. Use batch() when you need
   *  all-or-nothing atomicity. Never rejects for a query error: waits for every query and resolves with one
   *  `Promise.allSettled`-style entry per query, in input order — the same shape as `parallel()`.
   *  Pipelines even with `pipeline: false`, which only covers independent queries. Behind a transaction
   *  pooler it sends one query per round trip, since each is its own transaction. */
  pipeline(queries: PoolQuery[]): Promise<PromiseSettledResult<QueryResult<never>>[]>;
  /** Run a set of queries concurrently, FANNED OUT across connections (parallel backends): each takes a
   *  free connection, or opens one while the pool is below max; once every connection is busy they
   *  pipeline on the least-loaded ones. No atomicity, and it NEVER rejects: it waits for every query to settle and
   *  resolves with one `Promise.allSettled`-style entry per query, in input order — `{ status: 'fulfilled',
   *  value }` for a result or `{ status: 'rejected', reason }` for that query's error. */
  parallel(queries: PoolQuery[]): Promise<PromiseSettledResult<QueryResult<never>>[]>;
  /** Batch-insert via unnest on one checked-out connection — see Connection.bulkInsert. */
  bulkInsert(...args: Parameters<Connection['bulkInsert']>): Promise<QueryResult<never>>;
  /** Bulk-UPDATE by key on one checked-out connection — see Connection.bulkUpdate. */
  bulkUpdate(...args: Parameters<Connection['bulkUpdate']>): Promise<QueryResult<never>>;
  /** COPY FROM STDIN on one checked-out connection — see Connection.copyFrom. */
  copyFrom(...args: Parameters<Connection['copyFrom']>): Promise<QueryResult<never>>;
  /** Bulk-load rows with COPY on one checked-out connection — see Connection.copyMany. */
  copyMany(...args: Parameters<Connection['copyMany']>): Promise<QueryResult<never>>;
  /** Server-side cursor on a DEDICATED pooled connection — created synchronously; the
   *  connection is checked out on the first next() and released when the cursor is drained,
   *  closed, or aborted by its guards. */
  cursor<Row = Record<string, unknown>>(opts: CursorOptions): Cursor<Row>;
  /** Check out a dedicated connection (e.g. for a transaction). `release()` is idempotent. */
  connect(): Promise<{
    client: Connection<{
      pooled: true;
    }>;
    release: () => void;
  }>;
  /** Run `fn` inside a transaction on a reserved pool connection: checks out a connection, sends BEGIN
   *  (with optional isolation/mode options), runs the callback, then COMMITs (returning its value) or
   *  ROLLBACKs and rethrows — and always releases the connection. A nested `tx.begin(...)` uses a SAVEPOINT.
   *  `transaction()` is an alias. Queries issued concurrently inside pipeline on the one reserved connection. */
  begin<T>(fn: TxFn<T>): Promise<T>;
  begin<T>(options: TxOptions, fn: TxFn<T>): Promise<T>;
  transaction<T>(fn: TxFn<T>): Promise<T>;
  transaction<T>(options: TxOptions, fn: TxFn<T>): Promise<T>;
  end(): Promise<void>;
}
/** A lazy, awaitable query returned by `pool.query(...)`. Nothing runs until you `await` it, call
 *  `.execute()`, or pass it to `pool.batch(...)`. Execution is memoized — awaiting more than once runs
 *  it once. Standalone (`await` / `.execute()`) it runs on a shared, pipelined connection; `pool.batch(...)` runs
 *  it on a shared connection via `runOn` so a set pipelines on one connection, BEGIN and COMMIT included. */
declare class PoolQuery implements PromiseLike<QueryResult<never>> {
  constructor(pool: Pool, sql: string, params: unknown[], opts: QueryOptions);
  /** Inspect WITHOUT executing: the statement exactly as it will be sent (side-effect-free — the
   *  query stays lazy). Preview a set with `queries.map(q => q.toSQL())`; note pool.batch()
   *  additionally wraps the set in BEGIN … COMMIT on one connection. */
  toSQL(): {
    sql: string;
    params: unknown[];
    options: QueryOptions;
  };
  /** Run now, returning the Promise. Idempotent — the same Promise every call. */
  execute(): Promise<QueryResult<never>>;
  /** Run on an ALREADY checked-out connection (pool.batch uses this to pipeline a set on one connection).
   *  Enqueues synchronously — pool.batch relies on that to keep the set contiguous between BEGIN and COMMIT. */
  runOn(conn: Connection, metrics?: true | 'ms' | 'us'): Promise<QueryResult<never>>;
  then<R1 = QueryResult<never>, R2 = never>(onF?: ((v: QueryResult<never>) => R1 | PromiseLike<R1>) | null, onR?: ((e: unknown) => R2 | PromiseLike<R2>) | null): Promise<R1 | R2>;
  catch<R = never>(onR?: ((e: unknown) => R | PromiseLike<R>) | null): Promise<QueryResult<never> | R>;
  finally(fn?: (() => void) | null): Promise<QueryResult<never>>;
}
//#endregion
export { Pool, PoolQuery };