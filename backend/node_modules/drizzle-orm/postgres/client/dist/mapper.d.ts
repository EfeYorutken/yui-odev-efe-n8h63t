import { Decoder, Field } from "./types.js";
import { CodegenCol } from "./decode.js";
//#region src/mapper.d.ts
/** Decodes one DataRow body. `start` is where the body begins in `body` (default 0): the wire transports
 *  pass the socket chunk and an offset, so no view is made per row. */
type RowMapper = (body: Buffer, start?: number) => unknown;
type RowMapperFactory = (cols: CodegenCol[], mode: 'array' | 'object', map: Map<number, Decoder>) => RowMapper;
/** Can this runtime compile functions from strings? (false under strict CSP / Cloudflare Workers.) */
declare function isEvalAvailable(): boolean;
/** Pick the mapper strategy for a `decode` setting (uncached: RowMappers caches). `'jit'` on a no-eval runtime throws (fail fast). */
declare function buildMapperFactory(decode?: 'auto' | 'jit' | 'interpreted', hasEval?: boolean): RowMapperFactory;
type Mode = 'array' | 'object';
/** A declared shape (or queryTyped column list), resolved once: its columns, the result formats to
 *  request, and the mapper per mode. `deferred`: it has 'unknown' columns, so the mapper is built per
 *  query from the real OIDs. */
interface ShapePlan {
  cols: CodegenCol[];
  resultFormat: number[];
  deferred: boolean;
  object?: RowMapper;
  array?: RowMapper;
  /** The plan for each column layout the server answered with: this plan itself when the real types are the
   *  declared ones, else its columns reconciled with them (shape-compat.ts). Keyed by the fields array, which
   *  fieldsFor shares between results of one layout. */
  byFields?: WeakMap<readonly Field[], ReconciledPlan>;
}
type ReconciledPlan = Pick<ShapePlan, 'cols' | 'object' | 'array'>;
/** Values remembered under the exact bytes that described them: a RowDescription body, or /neon-http's
 *  `fields` JSON. A lookup compares bytes in place, so a repeat costs no string, no hash and no parse.
 *  The bytes are copied on `add`, so the caller's buffer may be a view that is reused afterwards. */
declare class SeenBytes<V> {
  /** The entry whose bytes sit at `raw[at…]`. `end` is where they must stop. Pass -1 when the end is not
   *  known yet: that is only right for bytes that delimit themselves (one whole JSON value), where a
   *  match at `at` cannot be the start of a longer value. */
  find(raw: Buffer, at: number, end: number): {
    bytes: Buffer;
    value: V;
  } | undefined;
  add(raw: Buffer, at: number, end: number, value: V): void;
}
declare class RowArena {
  begin(): void;
  push(s: string | null): void;
  /** A cell whose bytes already are its PG text: `src[start…end)`. */
  pushSlice(src: Buffer, start: number, end: number): void;
  end(ncols: number): Buffer;
}
/** Row mappers for one client: a standalone Connection, a Pool (shared by its connections), or an HTTP
 *  client. Never process-wide: two clients may point at different databases, where the same type (an
 *  extension type, enum, domain) has a different OID. Lookups, cheapest first:
 *    plan    — a declared shape object -> its plan (identity, no key)
 *    forDesc — a RowDescription's raw bytes -> mapper (one map per text/binary × mode)
 *    fieldsFor — a RowDescription's raw bytes -> its parsed fields
 *    forCols — resolved columns -> mapper (one map per mode); the only place mappers are compiled
 *  (Named statement re-executions skip all of these: their mappers sit in slots on the connection's
 *  prepared-statement entries.) */
declare class RowMappers {
  readonly shapes: WeakMap<object, ShapePlan>;
  constructor(decode: 'auto' | 'jit' | 'interpreted' | undefined, decoders: Map<number, Decoder>, hasEval?: boolean);
  /** Mapper for resolved columns. */
  forCols(cols: CodegenCol[], mode: Mode): RowMapper;
  /** The parsed fields of a RowDescription body. A description seen before returns the array parsed
   *  the first time, so every result with that layout shares one array. It is frozen for that reason. */
  fieldsFor(desc: Buffer): Field[];
  /** Mapper for a RowDescription body. `cols` resolves its columns, called only on a miss. */
  forDesc(desc: Buffer, binary: boolean, mode: Mode, cols: () => CodegenCol[]): RowMapper;
  /** The same, for a column description the caller already holds as a string (the RowDescription
   *  bytes as latin1, or /neon-http's `fields` JSON). Any string works if it determines the columns
   *  exactly; one client must use one kind of string. */
  forDescKey(key: string, binary: boolean, mode: Mode, cols: () => CodegenCol[]): RowMapper;
  /** The plan for a declared shape. `resolve` turns it into columns, called only on a miss. */
  plan(shape: object, resolve: () => CodegenCol[]): ShapePlan;
  /** The columns of a shape plan as the server really returns them: 'unknown' ones filled in, and one whose
   *  declared type differs read by its real type. The work is done once per plan and column layout; after that
   *  this is one WeakMap lookup. Throws a ShapeMismatchError for a column that can't give its declared value. */
  reconciled(p: ShapePlan, fields: readonly Field[], resolve: (cols: CodegenCol[]) => CodegenCol[]): ReconciledPlan;
  /** The mapper of {@link reconciled} in `mode`, compiled once. */
  reconciledMapper(plan: ReconciledPlan, mode: Mode): RowMapper;
  /** The mapper for a non-deferred plan in `mode`, compiled once per plan. */
  planMapper(p: ShapePlan, mode: Mode): RowMapper;
}
//#endregion
export { RowArena, RowMapper, RowMapperFactory, RowMappers, SeenBytes, ShapePlan, buildMapperFactory, isEvalAvailable };