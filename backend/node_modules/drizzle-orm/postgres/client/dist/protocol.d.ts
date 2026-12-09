import { Field } from "./types.js";
import { EncodedParam } from "./encode.js";
//#region src/protocol.d.ts
declare const W: {
  startup(params: Record<string, string | undefined>): Buffer;
  password: (s: string) => Buffer<ArrayBuffer>;
  saslInitial(mechanism: string, clientFirst: string): Buffer;
  saslResponse: (clientFinal: string) => Buffer<ArrayBuffer>;
  parse(name: string, sql: string): Buffer;
  bind(portal: string, statement: string, params: EncodedParam[], resultFormat?: number): Buffer;
  describe: (kind: "S" | "P", name: string) => Buffer<ArrayBuffer>;
  execute: (portal: string, maxRows?: number) => Buffer<ArrayBuffer>;
  close: (kind: "S" | "P", name: string) => Buffer<ArrayBuffer>;
  sync: () => Buffer<ArrayBuffer>;
  flush: () => Buffer<ArrayBuffer>;
  terminate: () => Buffer<ArrayBuffer>;
  copyFail: (reason: string) => Buffer<ArrayBuffer>;
  sslRequest: () => Buffer<ArrayBuffer>;
  cancelRequest: (pid: number, secret: number) => Buffer<ArrayBuffer>;
};
declare class Writer {
  constructor(size?: number);
  reset(): void;
  byte(n: number): void;
  int16(n: number): void;
  int32(n: number): void;
  cstr(s: string): void;
  bytes(b: Buffer): void;
  /** utf8 bytes, NO length prefix — for USER text that may be non-ASCII (array string elements, JSON, COPY strings). */
  str(s: string): void;
  /** latin1 bytes (1/char), NO length prefix — KNOWN-ASCII only (digits, keywords, ISO dates, hex, escapes):
   *  skips utf8's multi-byte encoding path. WRONG for non-ASCII text — use str() there. */
  asc(s: string): void;
  patch16(pos: number, n: number): void;
  patch32(pos: number, n: number): void;
  /** int32 length + raw bytes. */
  lpBytes(b: Buffer): void;
  /** int32 length + utf8 bytes; the length is BACK-PATCHED after buf.write (single pass — no
   *  Buffer.byteLength pre-walk of the string). */
  lpStr(s: string): void;
  /** int32 length + latin1 bytes — KNOWN-ASCII text values (number/bigint String() output); skips utf8 encoding. */
  lpAsc(s: string): void;
  /** A SAFE integer as text-format ASCII digits — matches String(v) byte-for-byte, zero string alloc. */
  lpAsciiInt(v: number): void;
  /** Binary int8/timestamp(tz): int32 len=8 + big-endian int64 as signed-high/unsigned-low 32-bit
   *  halves — exact for every SAFE integer (incl. negatives), no BigInt allocation. */
  lpI64(v: number): void;
  lpI64Big(v: bigint): void;
  /** Binary float8: int32 len=8 + big-endian IEEE double. */
  lpF8(v: number): void;
  start(type: string): void;
  end(): void;
  slice(): Buffer;
  mark(): number;
  rewind(off: number): void;
}
declare function writeParse(w: Writer, name: string, sql: string, paramOids?: readonly number[]): void;
declare function writeDescribe(w: Writer, kind: 'S' | 'P', name: string): void;
declare function writeBind(w: Writer, portal: string, statement: string, params: EncodedParam[], resultFormat?: number | number[]): void;
/** One param value written straight into the Bind message being built in `w` (int32 length +
 *  payload, or int32 -1 for NULL). Returns the format code actually used (0 text / 1 binary) —
 *  per-value, so a binary encoder can fall back to text when the JS value doesn't match. */
type ParamsEncoder = (w: Writer, v: unknown, i: number) => number;
/** Bind with WRITE-THROUGH param encoding: values serialize directly into the Writer via `enc`
 *  (no EncodedParam array / per-value Buffers). Format codes are reserved up front and
 *  back-patched as each value reports the format it chose. */
declare function writeBindWith(w: Writer, portal: string, statement: string, params: readonly unknown[], enc: ParamsEncoder, resultFormat?: number | number[]): void;
/** Bind with PRE-ENCODED parameters (rawParams()): format codes + value bytes written VERBATIM.
 *  `formats` uses Bind's own convention — 0 entries = all text, 1 = one code for every parameter,
 *  else one per parameter. No validation beyond length framing: the caller supplied the bytes and
 *  owns their correctness, exactly as with mode:'wire' on the way back. */
declare function writeBindRaw(w: Writer, portal: string, statement: string, formats: readonly number[], values: readonly (Uint8Array | null)[], resultFormat?: number | number[]): void;
declare function writeExecute(w: Writer, portal: string, maxRows?: number): void;
declare function writeClose(w: Writer, kind: 'S' | 'P', name: string): void;
declare function writeSync(w: Writer): void;
/** Simple-protocol Query ('Q') — used for COPY FROM STDIN, where simple protocol has the
 *  cleanest state machine (no Sync bookkeeping; errors always drain to ReadyForQuery). */
declare function writeQuery(w: Writer, sql: string): void;
interface RawMessage {
  type: string;
  body: Buffer;
}
/** One complete message, in place: its type byte and where its body sits in `buf`. `buf` is the chunk
 *  that carried it (or the one buffer a cut message was joined into), so `start - 5` is the frame start. */
type MessageSink = (type: number, buf: Buffer, start: number, end: number) => void;
/** Incremental parser: feed socket chunks, get complete messages. */
declare class Parser {
  /** Calls `sink` for each complete message, in order. Nothing is made per message: no object and no
   *  view, which is most of what parsing a small row costs. The caller makes a view when it needs one. */
  feed(chunk: Buffer, sink: MessageSink): void;
  /** The same, as a list of messages with a view per body. For callers that keep the messages. */
  push(chunk: Buffer): RawMessage[];
}
/** Decode a RowDescription ('T') body into field descriptors. */
declare function parseRowDescription(body: Buffer): Field[];
/** Decode a CommandComplete ('C') body into `command` and `rowCount` (null when the tag has no count). */
declare function parseCommandComplete(body: Buffer, into: {
  command?: string | null;
  rowCount?: number | null;
}): void;
/** Decode a ParameterDescription ('t') body into param-type OIDs. */
declare function parseParameterDescription(body: Buffer): number[];
/** Decode a DataRow ('D') body into raw (Buffer|null) field values. */
declare function parseDataRow(body: Buffer): (Buffer | null)[];
//#endregion
export { MessageSink, ParamsEncoder, Parser, RawMessage, W, Writer, parseCommandComplete, parseDataRow, parseParameterDescription, parseRowDescription, writeBind, writeBindRaw, writeBindWith, writeClose, writeDescribe, writeExecute, writeParse, writeQuery, writeSync };