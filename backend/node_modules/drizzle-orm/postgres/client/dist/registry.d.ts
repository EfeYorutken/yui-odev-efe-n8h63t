//#region src/registry.d.ts
/** Cell decoders in the driver's internal zero-copy form. */
type RawCell = (b: Buffer, o: number, l: number) => unknown;
interface CustomTypeDef {
  readonly name: string;
  readonly ascii: boolean;
  readonly delim: string;
  readonly targets: Record<string, (text: string) => unknown>;
  readonly rawTargets: Record<string, RawCell>;
}
interface CustomMarker {
  readonly __customType: CustomTypeDef;
  readonly target?: string;
  readonly isArray?: boolean;
}
declare const isCustomMarker: (x: unknown) => x is CustomMarker;
/** A defineType() handle: call it for a scalar column marker, `.array()` for an array column. */
interface CustomType<T extends string> {
  (target?: T): CustomMarker;
  array(target?: T): CustomMarker;
  readonly def: CustomTypeDef;
}
declare function defineType<K extends string = never, R extends string = never>(name: string, spec: {
  ascii?: boolean;
  delim?: string;
  targets?: Record<K, (text: string) => unknown>;
  rawTargets?: Record<R, RawCell>;
}): CustomType<K | R>;
/** Zero-copy cell decoder for a column that carries a defineType() definition, or null when it has
 *  none. Bare/unknown target -> the raw text string. */
declare function customAt(col: {
  custom?: CustomTypeDef;
  js?: string;
}): RawCell | null;
/** String-leaf for one ARRAY ELEMENT of a custom type (array literals carry element text). */
declare function customLeafFor(def: CustomTypeDef, target?: string): (s: string) => unknown;
//#endregion
export { CustomMarker, CustomType, CustomTypeDef, RawCell, customAt, customLeafFor, defineType, isCustomMarker };