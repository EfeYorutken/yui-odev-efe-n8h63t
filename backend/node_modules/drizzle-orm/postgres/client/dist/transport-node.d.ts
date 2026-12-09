import { TransportTarget } from "./types.js";
import { Duplex } from "node:stream";
import tls from "node:tls";
//#region src/transport-node.d.ts
type TlsSsl = true | 'require' | 'verify-ca' | 'verify-full' | tls.ConnectionOptions;
/** sslmode string (or tls.ConnectionOptions) → options for tls.connect (caller adds `socket`).
 *  'require'/true encrypt without verifying; 'verify-ca' verifies the chain but not the hostname;
 *  'verify-full' verifies both; an object verifies by default and is fully overridable. */
declare function tlsOptions(ssl: TlsSsl, host: string): tls.ConnectionOptions;
/** Open a TCP (or unix) socket, optionally negotiate PG SSLRequest → TLS, and resolve the byte duplex.
 *  On `signal` abort (connect deadline / failed attempt) it destroys the socket so a stalled handshake
 *  can't leak an open connection (the caller can't reach it — it isn't assigned until this resolves). */
declare function nodeTransport(cfg: TransportTarget, signal: AbortSignal): Promise<Duplex>;
/** Out-of-band CancelRequest on a fresh throwaway connection (mirrors SSL negotiation). Resolves when
 *  the server closes that connection, which it does only after it has signaled the backend. */
declare function nodeCancel(cfg: TransportTarget, key: {
  pid: number;
  secret: number;
}, isQueryRunning: () => boolean): Promise<void>;
//#endregion
export { nodeCancel, nodeTransport, tlsOptions };