//#region src/runtime.d.ts
/** Cloudflare Workers raw-TCP module (requires the `nodejs_compat` flag for Buffer/node:crypto/node:stream). */
declare module 'cloudflare:sockets' {
  interface CfSocket {
    readable: unknown; // ReadableStream<Uint8Array>
    writable: unknown; // WritableStream<Uint8Array>
    opened: Promise<unknown>;
    /** Settles when the socket closes; REJECTS with the failure (workerd reports TLS handshake
     *  errors here — `opened` can stay pending forever on a failed startTls). */
    closed: Promise<unknown>;
    close(): Promise<void>;
    /** Upgrade a `secureTransport: 'starttls'` socket to TLS. Both stream locks must be released
     *  first; workerd rejects the `expectedServerHostname` option (SNI = the connect() hostname). */
    startTls(): CfSocket;
  }
  export function connect(address: {
    hostname: string;
    port: number;
  } | string, options?: {
    secureTransport?: 'off' | 'on' | 'starttls';
    allowHalfOpen?: boolean;
  }): CfSocket;
}