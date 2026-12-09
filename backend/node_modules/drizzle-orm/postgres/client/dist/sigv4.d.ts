//#region src/sigv4.d.ts
interface AwsCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  /** Session token for temporary/STS credentials — sent + signed as x-amz-security-token. */
  sessionToken?: string;
}
/** Current UTC time as an SigV4 basic-format timestamp `YYYYMMDDTHHMMSSZ`. */
declare function amzDateNow(): string;
interface SigV4Input {
  method: string;
  /** Canonical URI path (e.g. `/Execute`). */
  path: string;
  /** Canonical query string source (raw, un-sorted `k=v&…`) — usually empty for POST APIs. */
  query?: string;
  /** Headers to sign; MUST include host (and content-type for JSON). Case-insensitive. */
  headers: Record<string, string>;
  body: string;
  service: string;
  region: string;
  credentials: AwsCredentials;
  amzDate: string;
  /** SHA-256 of `body` as hex, when the caller has already computed it. */
  payloadHash?: string;
}
/** Low-level SigV4: compute the Authorization header + intermediates for an already-assembled header set.
 *  Exposed so it can be tested directly against AWS's published signing vectors. */
declare function signV4(i: SigV4Input): Promise<{
  authorization: string;
  signature: string;
  canonicalHash: string;
  signedHeaders: string;
}>;
interface SignRequestInput {
  method: string;
  url: string;
  body: string;
  service: string;
  region: string;
  credentials: AwsCredentials;
  /** Extra headers to sign + send (e.g. content-type). */
  headers?: Record<string, string>;
  /** Override the request timestamp (testing). Defaults to now. */
  amzDate?: string;
}
/** Sign a full HTTP request and return the complete header set to send. Adds host, x-amz-date,
 *  x-amz-content-sha256, x-amz-security-token (if a session token), and Authorization. `host` is signed
 *  but NOT returned (fetch sets it). */
declare function signRequest(i: SignRequestInput): Promise<Record<string, string>>;
//#endregion
export { AwsCredentials, SigV4Input, SignRequestInput, amzDateNow, signRequest, signV4 };