import { CustomMarker } from "./registry.js";
import { ShapeMapper } from "./shape.js";
import { CollectMarker, JsonMarker, NullableMarker, SpecEntries, TransformMarker } from "./json.js";
import { CodegenCol } from "./decode.js";
//#region src/spec.d.ts
declare const TYPE_OID: {
  int2: number;
  smallint: number;
  int4: number;
  int: number;
  integer: number;
  serial: number;
  oid: number;
  int8: number;
  bigint: number;
  float4: number;
  real: number;
  float8: number;
  'double precision': number;
  numeric: number;
  decimal: number;
  money: number;
  bool: number;
  boolean: number;
  text: number;
  varchar: number;
  bpchar: number;
  char: number;
  name: number;
  json: number;
  jsonb: number;
  bytea: number;
  uuid: number;
  date: number;
  time: number;
  timestamp: number;
  timestamptz: number;
  interval: number;
  point: number;
  line: number;
  box: number;
};
/** A known PG type alias (e.g. 'int4', 'bigint', 'timestamptz'). */
type PgType = keyof typeof TYPE_OID;
declare const ARRAY_OID: Record<number, number>;
/** A declared param type: a PG alias, its array form, or a raw OID. */
type ParamType = number | PgType | `${PgType}[]`;
/** Resolve ONE declared param type ('int8', 'text[]', or a raw OID) to its wire OID. */
declare function paramTypeOid(t: number | string): number;
declare function resolveParamTypes(ts: readonly (number | string)[]): readonly number[];
type TemporalType = 'date' | 'timestamp' | 'timestamptz';
type IntType = 'int8' | 'bigint';
type NumericType = 'numeric' | 'decimal';
type BigNumericType = 'numeric' | 'decimal';
type Float4Type = 'float4' | 'real';
type TextType = 'text' | 'varchar' | 'bpchar' | 'char' | 'name';
/** A column's type in a shape: a PG alias, plus the JS-target overrides valid for it (autocompletes to the
 *  known list). e.g. `'bigint'` -> BigInt, `'bigint:number'` -> JS number, `'timestamptz:ms'` -> epoch ms,
 *  `'float4:precise'` -> exact stored f32, `'float4:pretty'` -> PG's canonical shortest decimal. */
type TypeSpec = 'unknown' | `point${'' | '[]'}${'' | ':xy' | ':tuple' | ':string'}` | `line${'' | '[]'}${'' | ':abc' | ':tuple' | ':string'}` | `vector${'' | '[]'}${'' | ':array' | ':f32' | ':string'}` | `halfvec${'' | '[]'}${'' | ':array' | ':f32' | ':string'}` | `sparsevec${'' | '[]'}${'' | ':sparse' | ':array' | ':string'}` | PgType | `${PgType}:string` | `${TemporalType}:${'date' | 'ms'}` | `${IntType}:${'number' | 'bigint'}` | `${NumericType}:number` | `${BigNumericType}${'' | '[]'}:bigint` | `${Float4Type}:${'precise' | 'pretty'}` | `${TextType}:latin1` | `${PgType}[]` | `${PgType}[]:string` | `${TemporalType}[]:${'date' | 'ms'}` | `${IntType}[]:${'number' | 'bigint'}` | `${NumericType}[]:number` | `${TextType}[]:latin1`;
/** A shape column's value: TypeSpec, a Json()/Jsonb() marker (one json cell), a Collect() group (several
 *  result columns -> nested object), a Transform() (per-column decode-time fn), or a Nullable() wrapper. */
type ShapeValue = TypeSpec | JsonMarker | CollectMarker | TransformMarker | NullableMarker | CustomMarker;
/** The ordered entries form of a row shape: [column name, value] tuples. Order-safe for ANY key —
 *  the escape hatch for integer-string column names the object form must reject (see specEntries). */
type ShapeEntries = SpecEntries<ShapeValue>;
/** A row shape: column name -> value, as an object literal or ordered [name, value] entries. */
type ShapeSpec = Record<string, ShapeValue> | ShapeEntries;
/** The same value type as ShapeSpec, but over KNOWN keys `K`. The public shape-taking functions use this
 *  generic form (`fn<K extends string>(spec: ShapeOf<K>)`) so editors offer value autocomplete — TypeScript
 *  does NOT surface value completions through a `Record<string, …>` index signature, but does through a
 *  mapped type over inferred keys. Same constraint either way; only the completion UX differs. */
type ShapeOf<K extends string> = { [P in K]: TypeSpec | JsonMarker | CollectMarker | TransformMarker | NullableMarker | CustomMarker; };
/** Resolve a ShapeSpec into columns (name + wire OID + optional JS target / JSON marker / array / nesting path
 *  / transform). Collect() flattens into several path-tagged columns; Transform() attaches an xform closure;
 *  Nullable() marks a Collect field non-required. Emitted in DFS pre-order = the SELECT's wire column order. */
declare function shapeCols(spec: ShapeSpec): CodegenCol[];
/** Fill 'unknown' (oid 0) shape columns with the REAL type OIDs the server reported, positionally.
 *  `'unknown'` is the shape contract for "you tell me: use the OID from the result", so EVERY transport
 *  must run this before planning decoders — otherwise the column decodes as raw text (count(*) as "2",
 *  `jsonb -> 'k'` as "\"v\"", …). The field shape differs per transport (wire/http: `dataTypeOid`,
 *  neon-http: `dataTypeID`), so the OID is read through `oidOf`. Allocation-free when nothing defers. */
declare function mergeUnknownCols<F>(cols: CodegenCol[], fields: readonly F[], oidOf: (f: F) => number): CodegenCol[];
/** A shape's columns with binary downgraded to text, for the HTTP drivers: their protocols only carry text. */
declare function shapeTextCols(shape: ShapeSpec | ShapeMapper): CodegenCol[];
//#endregion
export { ARRAY_OID, ParamType, PgType, ShapeEntries, ShapeOf, ShapeSpec, ShapeValue, TypeSpec, mergeUnknownCols, paramTypeOid, resolveParamTypes, shapeCols, shapeTextCols };