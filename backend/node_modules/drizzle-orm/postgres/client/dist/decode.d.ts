import { CustomTypeDef } from "./registry.js";
import { JsTarget, JsonMarker } from "./json.js";
import { Decoder } from "./types.js";
//#region src/decode.d.ts
/** OID -> decoder. Anything not listed (int8=20, numeric=1700, timestamps, arrays,
 *  uuid, ...) falls back to a UTF-8 string. */
declare const defaultDecoders: Map<number, Decoder>;
type JsonBigints = 'number' | 'string' | 'bigint';
declare const jsonSourceSupported: boolean;
/** The json/jsonb decoder for a given jsonBigints mode. 'number' = plain native JSON.parse.
 *  'string'/'bigint' keep integers past 2^53 exact (see bigintJsonParser). Order-independent (covers
 *  jsonb). Only whole integers are preserved; high-precision *decimals* still need a declared
 *  Json({x:'numeric'}). */
declare function jsonDecoder(mode: JsonBigints): Decoder;
declare function buildDecoders(overrides?: Record<number, Decoder>, jsonBigints?: JsonBigints): Map<number, Decoder>;
declare const decoderFor: (oid: number, map: Map<number, Decoder>) => Decoder;
declare const ELEM_OID: Record<number, number>;
type Leaf = (s: string) => unknown;
/** Parse a PG array text literal ('{…}') into a nested JS array (inverse of arrayLiteral). Honors nesting,
 *  empty {}, unquoted bare NULL -> null, quoted backslash-escaped elements, and a leading [lb:ub]= prefix.
 *  `delim` is the element type's typdelim — ',' for almost everything, but ':' for PostGIS
 *  geometry/geography and ';' for box, which emit '{a:b}' / '{a;b}'. */
declare function parseArrayLiteral(decodeLeaf: Leaf, delim?: string): (text: string) => unknown[];
/** Whole-value Decoder for an array column, by ELEMENT type (works for extension elements whose
 *  array OID is per-database — the shape's declared element drives the decode). */
declare function arrayDecoderForElem(elem: number | undefined, js?: string, custom?: CustomTypeDef): Decoder;
/** Same, keyed by a STATIC array OID (built-in types). */
declare function arrayDecoderFor(arrayOid: number, js?: string): Decoder;
/** `true` if the column or its array element carries a defineType() or pgvector definition. */
declare function hasTypeDefinition(col: Pick<CodegenCol, 'custom' | 'array'>): boolean;
/**
 * Bind array parser to known array OIDs
 */
declare function tagArrayCol(col: CodegenCol): CodegenCol;
type Target = JsTarget | 'date' | 'ms';
/** A column to decode: name + wire OID, optional JS-target override, shaped-JSON marker, and the WIRE
 *  format the value arrives in ('text' default, or 'binary' when the query requested binary for it). */
interface CodegenCol {
  name: string;
  oid: number;
  js?: Target;
  json?: JsonMarker;
  format?: 'text' | 'binary';
  array?: {
    elem: number;
    js?: Target;
    custom?: CustomTypeDef;
  };
  custom?: CustomTypeDef;
  path?: readonly string[];
  groupNullable?: readonly boolean[];
  xform?: (v: unknown) => unknown;
  xformId?: number;
  nullable?: boolean;
}
declare const ASCII_SAFE: Set<number>;
declare const ASCII_TEXT: Set<number>;
declare const BINARY_FAST: Set<number>;
declare const INSTANT_OIDS: Set<number>;
declare function defaultJs(oid: number): 'number' | 'string' | 'bool' | 'json' | 'bytea' | 'helper';
declare const INT_OIDS: Set<number>;
type RowBuilder = ((body: Buffer, start?: number) => unknown) & {
  source: string;
};
declare function rowBuilderSource(cols: CodegenCol[], mode: 'array' | 'object', custom?: Set<number>): {
  source: string;
  helperCols: CodegenCol[];
  xforms: Array<(v: unknown) => unknown>;
};
declare function resultSetSource(cols: CodegenCol[], mode: 'array' | 'object', custom?: Set<number>): {
  source: string;
  helperCols: CodegenCol[];
  xforms: Array<(v: unknown) => unknown>;
};
/** Compile a cached, monomorphic single-row builder (v2). */
declare function compileRow(cols: CodegenCol[], mode: 'array' | 'object', map: Map<number, Decoder>): RowBuilder;
type ResultSetMapper = ((rows: Buffer[]) => unknown[]) & {
  source: string;
};
/** Compile a cached, monomorphic WHOLE-RESULT-SET mapper (v2). */
declare function compileResultSet(cols: CodegenCol[], mode: 'array' | 'object', map: Map<number, Decoder>): ResultSetMapper;
/** Decode a cell in place from (buffer, offset, length) — no per-cell subarray. */
type CellDecoder = (b: Buffer, o: number, l: number) => unknown;
/** Resolve the CellDecoder for a column, mirroring decode2's dispatch exactly. */
declare function pickDecoder(col: CodegenCol, map: Map<number, Decoder>): CellDecoder;
/** Binary-tuple decoder for a replication column, or null when the type has no binary read
 *  (or a config.types text override claims the oid — binary bytes can't honor it). */
declare function replBinaryFor(oid: number, map: Map<number, Decoder>): CellDecoder | null;
/** Binary-tuple decoder for a shaped replication column, or null when binary can't honor the
 *  declaration. Json() markers reuse the text decode path (the payload is the json text). */
declare function replBinaryForCol(col: CodegenCol, map: Map<number, Decoder>): CellDecoder | null;
//#endregion
export { ASCII_SAFE, ASCII_TEXT, BINARY_FAST, CellDecoder, CodegenCol, ELEM_OID, INSTANT_OIDS, INT_OIDS, JsonBigints, ResultSetMapper, RowBuilder, Target, arrayDecoderFor, arrayDecoderForElem, buildDecoders, compileResultSet, compileRow, decoderFor, defaultDecoders, defaultJs, hasTypeDefinition, jsonDecoder, jsonSourceSupported, parseArrayLiteral, pickDecoder, replBinaryFor, replBinaryForCol, resultSetSource, rowBuilderSource, tagArrayCol };