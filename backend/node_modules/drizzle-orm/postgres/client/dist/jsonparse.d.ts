import { JsonBigints } from "./decode.js";
//#region src/jsonparse.d.ts
/** Cheap pre-scan: true if b[start, end) MIGHT contain an integer literal JSON.parse would
 *  round (a run of >= 16 consecutive ASCII digits). No allocation, no parse, early-exit on the
 *  first hit. NEVER a false negative for a PG-rendered bigint (so correctness is preserved);
 *  false positives — a 16-digit-but-safe int, or a long digit run inside a string — only cost
 *  a slow path. Lets a decoder fast-path the common (no-bigint) case through native JSON.parse. */
declare function mayHaveBigInt(b: Buffer, start: number, end: number): boolean;
/** Parse the JSON value in b[start, end) with bigint-safe integers. Trusts well-formed JSON. */
declare function parseJsonBuffer(b: Buffer, start: number, end: number, big?: JsonBigints): unknown;
//#endregion
export { mayHaveBigInt, parseJsonBuffer };