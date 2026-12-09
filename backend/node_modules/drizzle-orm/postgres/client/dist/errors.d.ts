//#region src/errors.d.ts
interface PgErrorFields {
  severity?: string;
  code?: string;
  message?: string;
  detail?: string;
  hint?: string;
  position?: string;
  schema?: string;
  table?: string;
  column?: string;
  constraint?: string;
  [k: string]: string | undefined;
}
declare class PgError extends Error {
  code?: string;
  severity?: string;
  detail?: string;
  hint?: string;
  position?: string;
  constraint?: string;
  /** The column the error is about (Postgres' `c` field), when the server names one. */
  column?: string;
  /** The server source line that raised the error (Postgres' `L` field). */
  line?: string;
  /** A cancel request for an earlier query in the pipeline most likely stopped this query. */
  isLateCancel?: boolean;
  /** Set by `batch()`: the position, in the set passed in, of the query that failed. */
  failedQueryIndex?: number;
  [k: string]: unknown;
  constructor(fields: PgErrorFields);
}
/** Parse the body of an 'E'/'N' message: a run of (code-byte + cstring), terminated by \0. */
declare function parseErrorFields(body: Buffer): PgErrorFields;
/** Marks `error` as a failure because the connection was lost: the query may or may not have run. */
declare function markConnectionLost<E>(error: E): E;
/** Whether a query failed because its connection was lost, as {@link markConnectionLost} marks it. */
declare function isConnectionLost(error: unknown): boolean;
//#endregion
export { PgError, PgErrorFields, isConnectionLost, markConnectionLost, parseErrorFields };