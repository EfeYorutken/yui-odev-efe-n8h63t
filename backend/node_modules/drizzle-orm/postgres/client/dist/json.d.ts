import { CustomMarker } from "./registry.js";
import { ShapeEntries, ShapeOf, ShapeSpec, TypeSpec } from "./spec.js";
//#region src/json.d.ts
interface JsonMarker {
  readonly __json: 'object' | 'array';
  readonly type: 'json' | 'jsonb';
  readonly spec: JsonSpec;
}
/** The ordered ENTRIES form of a spec: [key, value] tuples. Every spec-taking API accepts it
 *  alongside the object literal. It exists because an array cannot lose declaration order —
 *  JS enumerates integer-string object keys ('0', '2024') FIRST in numeric order, so a column
 *  named like one is only declarable this way (the object form throws on such keys). */
type SpecEntries<V> = ReadonlyArray<readonly [string, V]>;
/** A nested JSON shape: field name -> TypeSpec (PG alias, optionally `:number`/`:string`; `'pg[]'`
 *  for a JSON array of scalars), a nested Json()/Jsonb()/JsonArray, or a Transform(type, fn)
 *  applied to the decoded field value. Object form or ordered [key, value] entries. */
type JsonSpec = Record<string, TypeSpec | JsonMarker | TransformMarker> | SpecEntries<TypeSpec | JsonMarker | TransformMarker>;
/** Spec entries in DECLARED order — the ONE way every consumer iterates a spec. Entries arrays
 *  pass through (order is theirs; duplicate keys throw); object literals go through
 *  Object.entries with a guard: an integer-string key was ALREADY moved to the front by JS
 *  before Drizzle Postgres could see the object, so positional matching can't be trusted -> throw. */
declare function specEntries<V>(s: Record<string, V> | SpecEntries<V>): SpecEntries<V>;
type JsonSpecInput<K extends string> = ShapeOf<K> | SpecEntries<TypeSpec | JsonMarker | TransformMarker>;
/** Declare a `json` column that is a single object of a known shape (keys in declared order). */
declare function Json<K extends string>(spec: JsonSpecInput<K>): JsonMarker;
/** Declare a `json` column that is an array of objects of a known shape (json_agg). */
declare function JsonArray<K extends string>(spec: JsonSpecInput<K>): JsonMarker;
/** Declare a `jsonb` column that is a single object (keys read in jsonb's sorted order). */
declare function Jsonb<K extends string>(spec: JsonSpecInput<K>): JsonMarker;
/** Declare a `jsonb` column that is an array of objects of a known shape (jsonb_agg). */
declare function JsonbArray<K extends string>(spec: JsonSpecInput<K>): JsonMarker;
declare function isJsonMarker(x: unknown): x is JsonMarker;
/** Group several flat result columns (an ORM join) into ONE nested object per row. Multi-column nesting.
 *  `Collect` ALWAYS returns an object — a LEFT-JOIN miss (all fields NULL) yields an object with null fields,
 *  not null. Use `CollectNullable` when you want the whole group to become `null` on a miss. */
interface CollectMarker {
  readonly __collect: true;
  readonly nullable: boolean;
  readonly spec: ShapeSpec;
}
declare function Collect<K extends string>(spec: ShapeOf<K> | ShapeEntries): CollectMarker;
/** Like Collect(), but the whole group decodes to `null` on a LEFT-JOIN miss: when any REQUIRED field is NULL,
 *  or — when every field is Nullable() — when ALL fields are NULL. */
declare function CollectNullable<K extends string>(spec: ShapeOf<K> | ShapeEntries): CollectMarker;
declare const isCollectMarker: (x: unknown) => x is CollectMarker;
/** A per-column DECODE-TIME transform: the cell decodes per `type`, then `fn(decoded)` runs during assembly.
 *  `fn` is NOT called for a NULL cell — null passes through unchanged (so fn never has to null-check).
 *  e.g. id: Transform('bigint:number', BigInt), or name: Transform('text', s => s.toUpperCase()). */
interface TransformMarker {
  readonly __transform: true;
  readonly id: number;
  readonly type: TypeSpec;
  readonly fn: (v: never) => unknown;
}
declare function Transform<T extends TypeSpec, R>(type: T, fn: (v: never) => R): TransformMarker;
declare const isTransformMarker: (x: unknown) => x is TransformMarker;
/** Inside a Collect: mark a field as legitimately nullable — excluded from the group's required-presence check. */
interface NullableMarker {
  readonly __nullable: true;
  readonly inner: TypeSpec | TransformMarker | JsonMarker | CustomMarker;
}
declare function Nullable(inner: TypeSpec | TransformMarker | JsonMarker | CustomMarker): NullableMarker;
declare const isNullableMarker: (x: unknown) => x is NullableMarker;
type JsTarget = 'number' | 'string' | 'latin1' | 'date' | 'ms' | 'bigint' | 'precise' | 'pretty' | 'tuple' | 'xy' | 'abc' | 'array' | 'f32' | 'sparse' | 'hex' | 'wkb' | 'geojson';
/** Split a "<pgtype>" or "<pgtype>:number|string|latin1|date|ms|bigint|precise|pretty" spec into PG type + JS-target override. */
declare function splitType(s: string): {
  pg: string;
  js?: JsTarget;
};
declare function float4Target(pg: string, js?: JsTarget): 'precise' | 'pretty' | null;
/** True if anywhere in the shape there's a field whose exact value JSON.parse can't produce
 *  (a precision type left as string). A `:number` override opts out — Number is JSON.parse-safe.
 *  Array fields ('bigint[]') are judged by their ELEMENT type. */
declare function specHasPrecision(spec: JsonSpec): boolean;
/** Reject Json() field specs that would silently mis-decode: arrays of arbitrary-JSON elements
 *  ('json[]'/'jsonb[]'/'unknown[]') have no scalar element read. Called at shape-build time. */
declare function validateJsonSpec(spec: JsonSpec): void;
/** True if the shape has any Transform field (anywhere) — the decoded value must be visited by its fn. */
declare function specHasTransform(spec: JsonSpec): boolean;
/** True if the shape has any field the interpreted (no-eval) path must fix up after JSON.parse — a
 *  :ms/:date temporal (ISO string -> Date/number) or an int8/bigint (number/string -> BigInt), scalar
 *  or array element. Only shapes that answer true need the post-parse walk below. */
declare function specNeedsWalk(spec: JsonSpec): boolean;
/** Build a recursive post-JSON.parse walk that converts the shape's :ms/:date (ISO string -> Date/number)
 *  and int8/bigint (number/string -> BigInt) fields in place. The interpreted path decodes shaped json with
 *  JSON.parse, then applies this to match the jit scanner. NB: for int8 > 2^53 JSON.parse already lost
 *  precision, so BigInt(that) is a BigInt of the ROUNDED value — exact only with jsonBigints preserving it
 *  as a string. Access is by key, so jsonb's sorted wire order is irrelevant. */
declare function buildJsonWalk(marker: JsonMarker): (v: unknown) => unknown;
/** Post-decode walk applying ONLY the Transform fns (base values already decoded by the JIT scanner or
 *  JSON.parse). Recurses into nested json that has transforms; null passes through (fn never sees null). */
declare function buildJsonTransformWalk(marker: JsonMarker): (v: unknown) => unknown;
declare const JSON_RUNTIME = "  let jb, jp, je; // shaped-JSON cursor: buffer, position, end";
type JsonPlan = ({
  fast: true;
} | {
  fast: false;
  inline: (target: string) => string;
}) & {
  transformWalk?: (v: unknown) => unknown;
};
/** Plan the top-level markers. Fast (no exact value needed) -> { fast: true } (JSON.parse at the call
 *  site). Otherwise -> { fast: false, inline } where `inline(v)` emits the positional scan code that
 *  assigns the decoded value into `v`, spliced directly at the column site (no per-shape function, so the
 *  jb/jp/je cursor stays a local — ~2x faster than closure-captured __jN parsers). */
declare function genJsonParsers(markers: JsonMarker[]): {
  plan: Map<JsonMarker, JsonPlan>;
};
//#endregion
export { Collect, CollectMarker, CollectNullable, JSON_RUNTIME, JsTarget, Json, JsonArray, JsonMarker, JsonPlan, JsonSpec, Jsonb, JsonbArray, Nullable, NullableMarker, SpecEntries, Transform, TransformMarker, buildJsonTransformWalk, buildJsonWalk, float4Target, genJsonParsers, isCollectMarker, isJsonMarker, isNullableMarker, isTransformMarker, specEntries, specHasPrecision, specHasTransform, specNeedsWalk, splitType, validateJsonSpec };