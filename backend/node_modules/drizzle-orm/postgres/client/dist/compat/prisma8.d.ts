import { PoolConfig } from "../types.js";
import { Pool } from "../pool.js";
//#region src/compat/prisma8.d.ts
/** The query config Prisma passes, as pg's `QueryConfig` (`types` is ignored: every value is text here). */
interface PrismaPgQueryConfig {
  text: string;
  values?: readonly unknown[];
  name?: string;
  types?: unknown;
}
/** The part of pg's `Result` Prisma reads: rows (objects of server text) and rowCount. */
interface PrismaPgResult {
  rows: Array<Record<string, string | null>>;
  rowCount: number | null;
  command: string | null;
  columns: string[];
}
/** A lease, the client Prisma gets from pool.connect(): pg's `PoolClient` surface, as far as Prisma uses it. */
declare class PrismaPgClient {
  #private;
  constructor(pool: Pool, free?: PrismaPgClient[] | null);
  query(config: string | PrismaPgQueryConfig, values?: readonly unknown[]): Promise<PrismaPgResult>;
  /** Return the lease. `destroy` (Prisma passes it for a connection it gave up on) closes a held connection
   *  instead of returning it to the pool, and the lease is not reused. */
  release(destroy?: unknown): void;
  /** pg clients are EventEmitters; Prisma subscribes to 'error' and 'end', which a lease never emits (its
   *  failures arrive as rejected queries). */
  on(): this;
  off(): this;
  removeListener(): this;
  /** @internal Hand a reused lease out again. */
  _lease(): this;
}
/** pg's `Pool` surface, as far as Prisma 8 uses it. */
declare class PrismaPgPool {
  #private;
  /** The driver pool underneath, for anything Prisma doesn't cover (stats, …). */
  readonly pool: Pool;
  constructor(pool: Pool);
  get totalCount(): number;
  get idleCount(): number;
  get waitingCount(): number;
  get options(): object;
  /** A lease: no connection is checked out until the lease sends BEGIN (see the file header). */
  connect(): Promise<PrismaPgClient>;
  end(): Promise<void>;
  on(): this;
}
/** Create a pool for Prisma 8's `postgres({ binding: { kind: 'pgPool', pool } })`. Accepts a config or a
 *  `postgres://…` connection string. Every value decodes to server text, and every session starts with
 *  Prisma's settings (DateStyle=ISO is the driver's default; lc_monetary=C is added to `options`). */
declare function createPool(config?: string | PoolConfig): PrismaPgPool;
//#endregion
export { PrismaPgClient, PrismaPgPool, PrismaPgQueryConfig, PrismaPgResult, createPool };