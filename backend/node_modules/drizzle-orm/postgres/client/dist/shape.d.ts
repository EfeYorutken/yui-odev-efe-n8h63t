import { ShapeEntries, ShapeOf, ShapeSpec } from "./spec.js";
import { CodegenCol } from "./decode.js";
//#region src/shape.d.ts
interface ShapeMapper {
  /** Decode all DataRow bodies of a result set into rows (object or array per `mode`). */
  (rows: Buffer[]): unknown[];
  /** The generated mapper source (the JIT mapper over the whole result set). */
  readonly $source: string;
  /** The resolved columns (name + OID + overrides). */
  readonly $cols: ReadonlyArray<CodegenCol>;
  /** Return the generated mapper source (for pretty/colorize/inspection). */
  $mapper(): string;
  /** Print the generated mapper to stdout. */
  $printMapper(): void;
}
/** Build a callable, codegen-compiled whole-result-set mapper from a declared shape.
 *  Generic over the column names so editors autocomplete each value to the known type list. */
declare function Shape<K extends string>(spec: ShapeOf<K> | ShapeEntries, mode?: 'object' | 'array'): ShapeMapper;
//#endregion
export { Shape, ShapeMapper, type ShapeSpec };