import { Duplex } from "node:stream";
//#region src/webstream.d.ts
/** Postgres' STARTTLS exchange over a plaintext socket: send the 8-byte SSLRequest, read the
 *  one-byte reply, fail closed on anything but a bare 'S'. Postgres has NO implicit TLS — a
 *  `secureTransport: 'on'` socket would send a TLS ClientHello where the server expects a startup
 *  packet. Lives here (not cf.ts) so unit tests can import it without the cloudflare:sockets specifier. */
declare function negotiateSslRequest(readable: unknown, writable: unknown): Promise<void>;
/** Sends a CancelRequest and waits until the server closes the connection, which it does only after it
 *  has signaled the backend. Sends nothing when the query has ended. */
declare function sendCancelRequest(readable: unknown, writable: unknown, key: {
  pid: number;
  secret: number;
}, isQueryRunning: () => boolean): Promise<void>;
declare function duplexFromWeb(readable: unknown, writable: unknown): Duplex;
//#endregion
export { duplexFromWeb, negotiateSslRequest, sendCancelRequest };