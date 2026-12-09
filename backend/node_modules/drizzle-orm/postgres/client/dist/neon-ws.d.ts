import { ConnectConfig, PoolConfig } from "./types.js";
import { defaultDecoders } from "./decode.js";
import { Connection } from "./connection.js";
import { PgError } from "./errors.js";
import { Pool } from "./pool.js";
//#region src/neon-ws.d.ts
interface WSLike {
  binaryType: string;
  send(data: ArrayBufferView | ArrayBuffer): void;
  close(code?: number, reason?: string): void;
  addEventListener(type: 'open', cb: () => void): void;
  addEventListener(type: 'close', cb: (ev: {
    code?: number;
    reason?: string;
  }) => void): void;
  addEventListener(type: 'error', cb: (ev: unknown) => void): void;
  addEventListener(type: 'message', cb: (ev: {
    data: unknown;
  }) => void): void;
}
type WebSocketCtor = new (url: string) => WSLike;
/** Neon-WebSocket-specific options, layered on top of the usual ConnectConfig / PoolConfig. */
interface NeonWsExtra {
  /** WebSocket constructor. Defaults to the global `WebSocket` (Node ≥22, Bun, Deno, Cloudflare Workers,
   *  browsers). On older Node, pass the `ws` package's constructor: `{ webSocketConstructor: WebSocket }`. */
  webSocketConstructor?: WebSocketCtor;
  /** Build the proxy address (scheme-less) from host+port. Default `host => `${host}/v2`` — Neon's
   *  per-endpoint WS proxy, routed by the TLS SNI of the host (which encodes the endpoint id). */
  wsProxy?: (host: string, port: number) => string;
  /** Use `wss://` (default true). Set false only for a local/plaintext proxy in development. */
  secure?: boolean;
}
type NeonConnectConfig = ConnectConfig & NeonWsExtra;
type NeonPoolConfig = PoolConfig & NeonWsExtra;
/** Open and authenticate a single connection to Neon over its WebSocket proxy. Accepts a config or a
 *  `postgres://…neon.tech/db?sslmode=require` connection string. */
declare function connect(config?: string | NeonConnectConfig): Promise<Connection<{
  pooled: false;
}>>;
/** Create a lazy connection pool over Neon's WebSocket proxy. Accepts a config or a connection string. */
declare function createPool(config?: string | NeonPoolConfig): Pool;
//#endregion
export { type ConnectConfig, Connection, NeonConnectConfig, NeonPoolConfig, NeonWsExtra, PgError, Pool, type PoolConfig, connect, createPool, defaultDecoders };