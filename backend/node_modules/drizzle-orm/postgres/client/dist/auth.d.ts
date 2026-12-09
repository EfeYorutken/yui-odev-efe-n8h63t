//#region src/auth.d.ts
/** 'md5' + md5( md5(password + user) + salt ) */
declare function md5Password(user: string, password: string, salt: Buffer): string;
interface Scram {
  mechanism: 'SCRAM-SHA-256' | 'SCRAM-SHA-256-PLUS';
  clientFirst: string;
  continue(serverFirst: string): string;
  final(serverFinal: string): void;
}
interface ScramOptions {
  /** Channel-binding data for SCRAM-SHA-256-PLUS: the tls-server-end-point hash of the server's
   *  certificate. Present -> the -PLUS mechanism with gs2 header 'p=tls-server-end-point,,'. */
  cbData?: Buffer;
  /** gs2 flag when NOT binding: 'n' = client cannot bind (default); 'y' = client CAN bind but the
   *  server didn't offer -PLUS — RFC 5802's downgrade detection: a server that DID offer it must
   *  reject 'y', catching a MITM that stripped the mechanism list. */
  gs2?: 'n' | 'y';
}
/** Minimal SCRAM-SHA-256[-PLUS] client state machine. The channel binding rides in two places:
 *  the gs2 header on client-first, and the c= attribute of client-final = base64(gs2 header +
 *  binding data) — inside the signed auth message, so a MITM can't rewrite either. */
declare function scram(password: string, opts?: ScramOptions): Scram;
/** tls-server-end-point binding data for a DER certificate, or null when the signature algorithm
 *  is unsupported (Ed25519, RSA-PSS — libpq/OpenSSL can't derive a hash for those either). */
declare function tlsServerEndPoint(der: Buffer): Buffer | null;
/** Peer-certificate DER from a (maybe-)TLS socket, or null when unavailable. Tries
 *  getPeerX509Certificate() first — Bun implements it while its getPeerCertificate(false)
 *  returns an EMPTY object — then getPeerCertificate(true), which works on both runtimes. */
declare function peerCertDer(sock: unknown): Buffer | null;
/** AuthenticationSASL body (AFTER the int32 code): NUL-separated mechanism names, empty-terminated. */
declare function parseSaslMechanisms(body: Buffer): string[];
/** Pick and build the SCRAM state for a connection: bind to the TLS channel when the transport
 *  exposes the server certificate AND the server offers -PLUS; otherwise plain SCRAM with the
 *  honest gs2 flag ('y' when we COULD have bound — the downgrade tripwire). `mode` is the
 *  channel_binding stance; 'require' throws with the exact reason it can't be satisfied. */
declare function scramForChannel(password: string, mechanisms: string[], mode: 'disable' | 'prefer' | 'require', certDer: Buffer | null): Scram;
//#endregion
export { Scram, ScramOptions, md5Password, parseSaslMechanisms, peerCertDer, scram, scramForChannel, tlsServerEndPoint };