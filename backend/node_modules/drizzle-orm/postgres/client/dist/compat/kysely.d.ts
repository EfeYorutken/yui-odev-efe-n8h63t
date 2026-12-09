import { PoolConfig } from "../types.js";
import { Connection } from "../connection.js";
import { Pool } from "../pool.js";
//#region src/compat/kysely.d.ts
type Held = {
  conn: Connection<{
    pooled: true;
  }>;
  release: () => void;
};
type Opts = {
  mode: 'object';
  name?: string;
};
declare class StatementNames {
  #private;
  opts(sql: string): Opts;
}
/** The result PostgresDialect reads. `command` is whatever Postgres reported ('CREATE TABLE', …); the type
 *  lists the ones Kysely inspects, as Kysely's own PostgresQueryResult does. */
interface KyselyQueryResult<R> {
  command: 'UPDATE' | 'DELETE' | 'INSERT' | 'SELECT' | 'MERGE' | 'COMMIT' | 'ROLLBACK';
  rowCount: number;
  rows: R[];
}
/** The client a lease hands to Kysely: pg's `PoolClient` surface, as far as PostgresDialect uses it. */
declare class KyselyClient {
  #private;
  /** Read by PostgresDialect for its abort strategies; absent, so it asks the server (and the lease pins). */
  readonly processID: undefined;
  constructor(pool: Pool, names?: StatementNames | null);
  query<R = Record<string, unknown>>(sql: string, params?: readonly unknown[]): Promise<KyselyQueryResult<R>>;
  query<R>(cursor: KyselyCursor<R>): KyselyCursor<R>;
  /** Return the lease. `destroy` (Kysely passes it after a failed ROLLBACK) closes a held connection
   *  instead of returning it to the pool. */
  release(destroy?: boolean): void;
  /** @internal The held connection, if the lease has one. */
  get _conn(): Connection<{
    pooled: true;
  }> | null;
  /** @internal Check a connection out for the rest of the lease. */
  _hold(): Promise<Held>;
  /** @internal */
  get _pool(): Pool;
}
/** pg-cursor's surface for PostgresDialect's `cursor` option, which `.stream()` needs. Rows arrive in the
 *  chunk size Kysely asks for on the first read. */
declare class KyselyCursor<R = Record<string, unknown>> {
  #private;
  constructor(sql: string, params?: readonly unknown[]);
  /** @internal Called by KyselyClient.query(cursor). */
  _attach(client: KyselyClient): this;
  read(rowCount: number): Promise<R[]>;
  close(): Promise<void>;
}
/** pg's `Pool` surface, as far as PostgresDialect uses it. */
declare class KyselyPool {
  #private;
  /** The driver pool underneath, for anything Kysely doesn't cover (pool.query, stats, …). */
  readonly pool: Pool;
  constructor(pool: Pool, options?: KyselyPoolOptions);
  /** Read by PostgresDialect only to build a control client, which this pool doesn't offer. */
  get options(): object;
  /** A lease: no connection is checked out until the lease needs one session (see the file header). */
  connect(): Promise<KyselyClient>;
  end(): Promise<void>;
}
interface KyselyPoolOptions {
  /** Give each distinct SQL text a server-side statement name, so Postgres parses and plans it once per
   *  connection. Default: the pool's `prepare` — on, except behind a transaction pooler or with
   *  `prepare: false`, where the driver sends every query unnamed. Every distinct SQL stays prepared on the
   *  connections that ran it. */
  autoName?: boolean;
}
/** Create a pool for Kysely's PostgresDialect. Accepts a config or a `postgres://…` connection string;
 *  `int8` defaults to 'string', as Kysely's types expect. */
declare function createPool(config?: string | PoolConfig, options?: KyselyPoolOptions): KyselyPool;
//#endregion
export { KyselyCursor as Cursor, KyselyCursor, KyselyClient, KyselyPool, KyselyPoolOptions, KyselyQueryResult, createPool };