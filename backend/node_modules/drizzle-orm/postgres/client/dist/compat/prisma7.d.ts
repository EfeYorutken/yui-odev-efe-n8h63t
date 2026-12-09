import { PoolConfig, QueryOptions } from "../types.js";
import { Pool } from "../pool.js";
//#region src/compat/prisma7.d.ts
/** One SQL statement as Prisma's query engine hands it over. */
interface SqlQuery {
  sql: string;
  args: unknown[];
  argTypes: Array<{
    scalarType: string;
    dbType?: string;
    arity: 'scalar' | 'list';
  }>;
}
interface SqlResultSet {
  columnTypes: number[];
  columnNames: string[];
  rows: unknown[][];
  lastInsertId?: string;
}
type IsolationLevel = 'READ UNCOMMITTED' | 'READ COMMITTED' | 'REPEATABLE READ' | 'SNAPSHOT' | 'SERIALIZABLE';
interface PrismaPgOptions {
  /** The schema Prisma queries, reported by getConnectionInfo(), as adapter-pg's option. */
  schema?: string;
  /** A server-side statement name per query (undefined = unnamed), as adapter-pg's option. */
  statementNameGenerator?: (query: SqlQuery) => string | undefined;
  /** Converts values of user-defined types (OID >= 16384), as adapter-pg's option. */
  userDefinedTypeParser?: (oid: number, value: unknown, adapter: PrismaPgQueryable) => Promise<unknown>;
}
/** The error Prisma unwraps into its own error codes: it checks `name` and reads `cause`. */
declare class DriverAdapterError extends Error {
  name: string;
  cause: Record<string, unknown>;
  constructor(payload: Record<string, unknown>);
}
interface Runner {
  query(sql: string, params: unknown[], opts: QueryOptions): PromiseLike<unknown>;
}
/** queryRaw/executeRaw, shared by the adapter and its transactions. */
declare class PrismaPgQueryable {
  #private;
  readonly provider = "postgres";
  readonly adapterName = "@drizzle-team/postgres/compat-prisma7";
  constructor(runner: Runner, pgOptions: PrismaPgOptions | undefined, typeNames: Pool);
  queryRaw(query: SqlQuery): Promise<SqlResultSet>;
  executeRaw(query: SqlQuery): Promise<number>;
}
/** A transaction: one connection, held from BEGIN until Prisma, after sending COMMIT or ROLLBACK, calls
 *  commit() or rollback(). */
declare class PrismaPgTransaction extends PrismaPgQueryable {
  #private;
  readonly options: {
    usePhantomQuery: boolean;
  };
  constructor(runner: Runner, pgOptions: PrismaPgOptions | undefined, typeNames: Pool, release: () => void);
  commit(): Promise<void>;
  rollback(): Promise<void>;
  createSavepoint(name: string): Promise<void>;
  rollbackToSavepoint(name: string): Promise<void>;
  releaseSavepoint(name: string): Promise<void>;
}
/** The adapter Prisma gets from PrismaPg.connect(). */
declare class PrismaPgAdapter extends PrismaPgQueryable {
  #private;
  readonly pool: Pool;
  constructor(pool: Pool, pgOptions: PrismaPgOptions | undefined, dispose: () => Promise<void>);
  startTransaction(isolationLevel?: IsolationLevel): Promise<PrismaPgTransaction>;
  executeScript(script: string): Promise<void>;
  getConnectionInfo(): {
    schemaName?: string;
    supportsRelationJoins: boolean;
  };
  dispose(): Promise<void>;
  underlyingDriver(): Pool;
}
/** The driver adapter factory for `new PrismaClient({ adapter })`, in place of @prisma/adapter-pg's PrismaPg.
 *  Takes a connection string or a pool config: the pool decodes values the way Prisma expects, so it is
 *  always one this factory creates. */
declare class PrismaPg {
  #private;
  readonly provider = "postgres";
  readonly adapterName = "@drizzle-team/postgres/compat-prisma7";
  constructor(config: string | PoolConfig, options?: PrismaPgOptions);
  connect(): Promise<PrismaPgAdapter>;
  /** For `prisma migrate`: a temporary database, dropped on dispose(). */
  connectToShadowDb(): Promise<PrismaPgAdapter>;
}
//#endregion
export { DriverAdapterError, PrismaPg, PrismaPgAdapter, PrismaPgOptions, PrismaPgQueryable, PrismaPgTransaction, SqlQuery, SqlResultSet };