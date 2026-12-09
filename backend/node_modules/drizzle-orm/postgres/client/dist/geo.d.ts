import { CustomTypeDef } from "./registry.js";
import { CodegenCol } from "./decode.js";
//#region src/geo.d.ts
declare const OID_POINT = 600;
declare const OID_LINE = 628;
declare const parsePoint: (s: string) => {
  x: number;
  y: number;
};
declare const parsePointTuple: (s: string) => [number, number];
declare const parseLineAbc: (s: string) => {
  a: number;
  b: number;
  c: number;
};
declare const parseLineTuple: (s: string) => [number, number, number];
declare const parseVector: (s: string) => number[];
interface SparseVec {
  dim: number;
  indices: number[];
  values: number[];
}
declare function parseSparsevec(s: string): SparseVec;
declare function sparseToDense(v: SparseVec): number[];
declare const VECTOR_DEF: CustomTypeDef;
declare const HALFVEC_DEF: CustomTypeDef;
declare const SPARSEVEC_DEF: CustomTypeDef;
type AtDecoder = (b: Buffer, o: number, l: number) => unknown;
/** Decoder for a built-in point/line shape column. Claims ONLY explicit parse targets. Bare
 *  declarations ('point', 'line') default to the raw TEXT string via the normal string machinery
 *  (returning null here). Parsing is opt-in per column. */
declare function extAt(col: Pick<CodegenCol, 'oid' | 'js'>): AtDecoder | null;
/** String-leaf for one point/line ARRAY ELEMENT ('{…}' array literals carry element TEXT). It
 *  mirrors extAt's target mapping exactly. null = target not parseable for this type (bare/raw). */
declare function extLeafFor(elem: number, js?: string): ((s: string) => unknown) | null;
//#endregion
export { HALFVEC_DEF, OID_LINE, OID_POINT, SPARSEVEC_DEF, SparseVec, VECTOR_DEF, extAt, extLeafFor, parseLineAbc, parseLineTuple, parsePoint, parsePointTuple, parseSparsevec, parseVector, sparseToDense };