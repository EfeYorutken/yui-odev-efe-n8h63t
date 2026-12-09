import { ConnectConfig, PoolConfig, PostgresSocket } from "./types.js";
import { defaultDecoders } from "./decode.js";
import { Connection } from "./connection.js";
import { PgError } from "./errors.js";
import { Pool } from "./pool.js";
//#region src/pglite.d.ts
/** The part of a PGlite instance this entry uses (PGlite 0.3 and later). */
interface PGliteLike {
  /** Settles once the instance has started (`new PGlite()` starts it in the background). */
  waitReady?: Promise<unknown>;
  execProtocolRawStream(message: Uint8Array, options: {
    syncToFs?: boolean;
    onRawData: (data: Uint8Array) => void;
  }): Promise<unknown>;
  /** PGlite's query lock. */
  runExclusive<T>(fn: () => Promise<T>): Promise<T>;
  /** PGlite's transaction lock, which pg.query() and pg.transaction() take before the query lock. */
  _runExclusiveTransaction?<T>(fn: () => Promise<T>): Promise<T>;
}
/** Config for createPool()/connect() on a PGlite: a server's connection settings don't apply. */
type Target = 'url' | 'host' | 'port' | 'path' | 'ssl' | 'socket' | 'transport' | 'channelBinding' | 'password';
type PGliteConnectConfig = Omit<ConnectConfig, Target>;
type PGlitePoolConfig = Omit<PoolConfig, Target | 'max'> & {
  /** Always 1: PGlite runs one session (see the file header). */
  max?: 1;
};
type Listener = (...args: never[]) => void;
/** A Postgres socket whose far end is an in-process PGlite. Use it through createPool()/connect(), or
 *  pgliteSocket() for a `socket` factory of your own. */
declare class PGliteSocket implements PostgresSocket {
  #private;
  constructor(pg: PGliteLike);
  on(event: string, listener: Listener): this;
  once(event: string, listener: Listener): this;
  off(event: string, listener: Listener): this;
  removeListener(event: string, listener: Listener): this;
  listenerCount(event: string): number;
  write(data: Uint8Array): boolean;
  end(cb?: () => void): this;
  destroy(err?: Error): this;
  pause(): void;
  resume(): void;
}
/** A `socket` factory for a PGlite instance, for configs that create connections themselves. */
declare function pgliteSocket(pg: PGliteLike): () => Promise<PostgresSocket>;
/** Open a single connection to an in-process PGlite. */
declare function connect(pg: PGliteLike, config?: PGliteConnectConfig): Promise<Connection<{
  pooled: false;
}>>;
/** Create a pool on an in-process PGlite: one connection, which queries share (see the file header). */
declare function createPool(pg: PGliteLike, config?: PGlitePoolConfig): Pool;
//#endregion
export { type ConnectConfig, Connection, PGliteConnectConfig, PGliteLike, PGlitePoolConfig, PGliteSocket, PgError, Pool, type PoolConfig, connect, createPool, defaultDecoders, pgliteSocket };