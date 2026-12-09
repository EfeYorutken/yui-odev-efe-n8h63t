import { Field } from "./types.js";
import { CodegenCol } from "./decode.js";
//#region src/shape-compat.d.ts
/** What the driver throws for a column whose real type can't give the value its shape declares. */
declare class ShapeMismatchError extends Error {
  constructor(column: string, declared: string, real: number, why: string);
}
/** Postgres's binary numeric: int16 ndigits, weight, sign, dscale, then base-10000 digits. Returns its text. */
declare function numericFromBinary(b: Uint8Array): string;
/** The plan of a shape for the columns the server really returns: `cols` with the real OID filled in for 'unknown'
 *  columns, and every column whose declared type differs replaced by one that reads the real type. Returns `cols`
 *  itself when nothing differs. Throws a ShapeMismatchError when a column can never give its declared value. */
declare function reconcileCols(cols: CodegenCol[], fields: readonly Field[]): CodegenCol[];
//#endregion
export { ShapeMismatchError, numericFromBinary, reconcileCols };