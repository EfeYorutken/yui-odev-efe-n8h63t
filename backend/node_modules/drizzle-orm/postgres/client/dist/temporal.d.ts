//#region src/temporal.d.ts
declare const PG_EPOCH_MS = 946684800000;
declare const nonIsoTemporal: (text: string) => Error;
/** Inline-code version of `throw nonIsoTemporal(text)` for generated mappers, which have no helper scope. */
declare const nonIsoTemporalThrow: (textExpr: string) => string;
declare const Y400_MS = 12622780800000;
/** Inline-code version. Reads bytes `buf[start..end)` and assigns `out` (number, NaN for ±infinity) and
 *  `ok` (false when the text isn't the grammar above); `out`/`ok` must be declared by the caller. Locals
 *  live in a block, so the snippet can be spliced anywhere (generated mappers, json scanner). */
declare function instantSnippet(buf: string, start: string, end: string, out: string, ok: string): string;
/** Buffer version: epoch ms, NaN for ±infinity, undefined when `b[o..o+l)` isn't PG ISO temporal text. */
declare function instantFromBytes(b: Uint8Array, o: number, l: number): number | undefined;
/** String version of instantFromBytes. */
declare function instantFromString(s: string): number | undefined;
/** int64 µs since 2000-01-01 (big-endian at b[o]) -> epoch ms, floored, exact over the whole Date range
 *  without BigInt: hi*2^32 = 1000*(hi*4294967) + hi*296, so the division only touches the small part.
 *  (hi*2^32 + lo as one double loses µs past 2^53 ≈ year 2285 and can round across a ms/second.)
 *  ±infinity (int64 max/min) and anything else past ±8.64e15 ms lands out of Date range. */
declare function binTimestampMs(b: Uint8Array, o: number): number;
/** Inline-code version of binTimestampMs — an expression over the `hi`/`lo` locals declared by RD64. */
declare const BIN_TS_MS_EXPR = "hi * 4294967 + Math.floor((hi * 296 + lo) / 1000) + 946684800000";
//#endregion
export { BIN_TS_MS_EXPR, PG_EPOCH_MS, Y400_MS, binTimestampMs, instantFromBytes, instantFromString, instantSnippet, nonIsoTemporal, nonIsoTemporalThrow };