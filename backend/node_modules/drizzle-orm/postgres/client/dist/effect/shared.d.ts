import * as Statement from "effect/sql/Statement";
import { Custom } from "effect/sql/Statement";
import { AuthenticationError, AuthorizationError, ConnectionError, ConstraintError, DeadlockError, LockTimeoutError, SerializationError, SqlError, SqlSyntaxError, StatementTimeoutError, UniqueViolation, UnknownError } from "effect/sql/SqlError";
//#region src/effect/shared.d.ts
interface TransactionOptions {
  readonly isolation?: 'serializable' | 'repeatable read' | 'read committed' | 'read uncommitted' | undefined;
  readonly readOnly?: boolean | undefined;
  readonly deferrable?: boolean | undefined;
}
/** The `set transaction …` statement for `options`, or undefined when they set nothing. */
declare const setTransaction: (options: TransactionOptions) => string | undefined;
declare const classifySqlState: (code: string | undefined, constraint: unknown, props: {
  cause: unknown;
  message: string;
  operation: string;
}) => ConnectionError | AuthenticationError | AuthorizationError | SqlSyntaxError | UniqueViolation | ConstraintError | DeadlockError | SerializationError | LockTimeoutError | StatementTimeoutError | UnknownError;
declare const toSqlError: (cause: unknown, operation: string, conn?: {
  readonly state: string;
}) => SqlError;
/** The Postgres statement compiler: $n placeholders, double-quoted identifiers, and json fragments as jsonb. */
declare const makeCompiler: (transform?: (_: string) => string, transformJson?: boolean) => Statement.Compiler;
interface PostgresJson extends Custom<'PostgresJson', unknown> {}
declare const PostgresJson: (paramA: unknown, paramB: void, paramC: void) => PostgresJson;
//#endregion
export { PostgresJson, TransactionOptions, classifySqlState, makeCompiler, setTransaction, toSqlError };