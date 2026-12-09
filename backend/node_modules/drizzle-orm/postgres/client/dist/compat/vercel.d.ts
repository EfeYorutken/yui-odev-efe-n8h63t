import { Pool } from "../pool.js";
//#region src/compat/vercel.d.ts
/** The attachDatabasePool() detection surface, merged into Pool's type (declaration merge in pool.ts). */
interface VercelPoolSurface {
  /** pg-compat: attachDatabasePool() reads the idle timeout from here. */
  readonly options: {
    idleTimeoutMillis: number;
  };
  /** EventEmitter-style subscription (only `'release'` is emitted). */
  on(event: string, listener: (...args: unknown[]) => void): Pool;
}
/** Graft the surface onto a pool instance. Returns the notifier the pool calls on every
 *  release() — listener errors never break the pool. */
declare function installVercelCompat(pool: Pool, idleTimeoutMillis: number): () => void;
//#endregion
export { VercelPoolSurface, installVercelCompat };