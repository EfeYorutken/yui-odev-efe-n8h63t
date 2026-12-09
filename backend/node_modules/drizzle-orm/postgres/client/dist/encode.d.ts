import { ParamsEncoder, Writer } from "./protocol.js";
//#region src/encode.d.ts
interface EncodedParam {
  format: number;
  bytes: Buffer | null;
}
/** A value that is bytes, as a Buffer over the same memory: a Buffer, any other Uint8Array (how Deno, Workers and
 *  browsers hold bytes), or an ArrayBuffer. Anything else is not bytes. */
declare const bytesOf: (v: unknown) => Buffer | undefined;
/** Encode a JS param value for a Bind message. Kept for compatibility (tests, W.bind); the hot
 *  path uses the zero-alloc write-through `encodeValueInto` below. */
declare function encodeParam(v: unknown): EncodedParam;
/** Write-through param encoding: ONE value straight into the Bind message being built in `w`
 *  (int32 length + payload), TEXT format, byte-identical to encodeParam — but with zero
 *  intermediate allocations (no String() for safe integers, no Buffer.from, no wrapper object).
 *  Returns the format code used: 0, or 1 for the Buffer (bytea) passthrough. */
declare function encodeValueInto(w: Writer, v: unknown): number;
/** True when every column of this OID list can be COPY-BINARY encoded (else use text format). */
declare const copyBinarySupported: (oids: readonly number[]) => boolean;
type CopyRow = readonly unknown[] | Readonly<Record<string, unknown>>;
/** Rows -> COPY BINARY payload chunks (header + tuples + trailer). Strict per-column typing:
 *  a value that doesn't fit its declared type rejects with the row/column named. */
declare function copyRowsBinary(oids: readonly number[], names: readonly string[], rows: readonly CopyRow[], chunkBytes?: number): Generator<Buffer>;
/** Rows -> COPY text-format payload chunks (tab-separated, \N for NULL). Write-through into ONE reused
 *  Writer — no per-line string, no parts.join(''), no per-cell .replace(). Universal: the server parses
 *  each field with the column type's input function. */
declare function copyRowsText(names: readonly string[], rows: readonly CopyRow[], chunkBytes?: number): Generator<Buffer>;
/** JS array -> PG text array literal ('{…}'), the fallback when an element can't go binary.
 *  Handles nesting (multidimensional), NULLs, and quoted-element escaping. */
declare function arrayLiteral(arr: readonly unknown[]): string;
/** Write-through equivalent of w.lpStr(arrayLiteral(arr)): int32 length + '{…}' bytes, no JS string. */
declare function arrayLiteralInto(w: Writer, arr: readonly unknown[]): void;
/** Compile the per-statement param plan from cached ParameterDescription OIDs. Returns null when
 *  no param has a binary encoder (pure-text statement — callers keep the plain path). */
declare function compileParamPlan(oids: readonly number[]): ParamsEncoder | null;
type BindEncoder = (w: Writer, params: readonly unknown[]) => void;
/** Returns null (=> caller uses the generic write-through plan) when the row width exceeds JIT_MAX_PERIOD. */
declare function compileBindEncoder(name: string, oids: readonly number[], resultFormat: number | number[]): BindEncoder | null;
/** Parameter bytes already in Bind form. The driver writes formats + values VERBATIM — it encodes
 *  nothing, so bytes produced remotely (e.g. by another Drizzle Postgres's encodeValueInto) cross unchanged. */
interface RawParams {
  readonly __rawParams: true;
  /** Bind format codes: [] = all text, one entry = applies to every parameter, else one per parameter. */
  readonly formats: readonly number[];
  /** The exact Bind value bytes; null = SQL NULL. */
  readonly values: readonly (Uint8Array | null)[];
}
/** Wrap pre-encoded parameter bytes for query(sql, rawParams({...}), opts). Combine with
 *  `params: ['text','int8']` to pin the OIDs in Parse, and mode:'wire' for a no-conversion
 *  gateway path. Only the formats/values length relationship is validated — the caller owns
 *  the bytes' correctness, exactly as with 'wire' on the way back. */
declare function rawParams(spec: {
  formats?: readonly number[];
  values: readonly (Uint8Array | null)[];
}): RawParams;
declare const isRawParams: (x: unknown) => x is RawParams;
/** JS value -> JSON-transportable text parameter (the HTTP protocols' request encoding — mirrors the
 *  wire driver's semantics: bytea as \x hex, Date ISO, BigInt decimal string, ARRAYS as a PG '{…}'
 *  literal (encodeParam/encodeValueInto do the same — NOT JSON), other objects as JSON text).
 *  Shared by @drizzle-team/postgres/neon-http and @drizzle-team/postgres/http.
 *
 *  `declaredOid` is the param's DECLARED type when the caller pinned one (`types: [...]`): a declared
 *  json/jsonb wins over the value's shape, so a JS array bound to a json param goes out as JSON text —
 *  exactly what the wire path's binEncoderFor(114/3802) does. */
declare function encodeJsonParam(v: unknown, declaredOid?: number): unknown;
/** encodeJsonParam over a whole param list. Use this instead of `params.map(encodeJsonParam)` — map
 *  would pass the INDEX as `declaredOid`. `oids` (from resolveParamTypes) is optional and positional. */
declare const encodeJsonParams: (params: readonly unknown[], oids?: readonly number[]) => unknown[];
/** `set transaction snapshot '…'` — the id is quoted as a literal. */
declare function setTransactionSnapshotSql(snapshot: string): string;
//#endregion
export { BindEncoder, EncodedParam, RawParams, arrayLiteral, arrayLiteralInto, bytesOf, compileBindEncoder, compileParamPlan, copyBinarySupported, copyRowsBinary, copyRowsText, encodeJsonParam, encodeJsonParams, encodeParam, encodeValueInto, isRawParams, rawParams, setTransactionSnapshotSql };