import { PgError, isConnectionLost } from "../errors.js";
import * as Statement from "effect/sql/Statement";
import { AuthenticationError, AuthorizationError, ConnectionError, ConstraintError, DeadlockError, LockTimeoutError, SerializationError, SqlError, SqlSyntaxError, StatementTimeoutError, UniqueViolation, UnknownError } from "effect/sql/SqlError";
//#region src/effect/shared.ts
const ISOLATION_LEVELS = /* @__PURE__ */ new Set([
	"serializable",
	"repeatable read",
	"read committed",
	"read uncommitted"
]);
/** The `set transaction …` statement for `options`, or undefined when they set nothing. */
const setTransaction = (options) => {
	const parts = [];
	if (options.isolation !== void 0) {
		if (!ISOLATION_LEVELS.has(options.isolation)) throw new Error(`DrizzlePostgresClient: the isolation level "${options.isolation}" is unknown. Use serializable, repeatable read, read committed or read uncommitted.`);
		parts.push(`isolation level ${options.isolation}`);
	}
	if (options.readOnly !== void 0) parts.push(options.readOnly ? "read only" : "read write");
	if (options.deferrable !== void 0) parts.push(options.deferrable ? "deferrable" : "not deferrable");
	return parts.length ? "set transaction " + parts.join(" ") : void 0;
};
const classifySqlState = (code, constraint, props) => {
	if (code !== void 0) {
		if (code.startsWith("08")) return new ConnectionError(props);
		if (code.startsWith("28")) return new AuthenticationError(props);
		if (code === "42501") return new AuthorizationError(props);
		if (code.startsWith("42")) return new SqlSyntaxError(props);
		if (code === "23505") {
			const name = typeof constraint === "string" && constraint.trim() !== "" ? constraint.trim() : "unknown";
			return new UniqueViolation({
				...props,
				constraint: name
			});
		}
		if (code.startsWith("23")) return new ConstraintError(props);
		if (code === "40P01") return new DeadlockError(props);
		if (code === "40001") return new SerializationError(props);
		if (code === "55P03") return new LockTimeoutError(props);
		if (code === "57014") return new StatementTimeoutError(props);
	}
	return new UnknownError(props);
};
const toSqlError = (cause, operation, conn) => {
	const isConnectionLost$1 = conn !== void 0 && conn.state !== "ready" || isConnectionLost(cause);
	const message = cause instanceof Error ? cause.message : String(cause);
	if (cause instanceof PgError && !isConnectionLost$1) {
		if (cause.code === "42601" && /multiple commands/.test(message)) return new SqlError({ reason: new SqlSyntaxError({
			cause,
			message: "SQL with several statements is not supported: Drizzle Postgres sends each query as one statement. Run the statements one by one.",
			operation
		}) });
		return new SqlError({ reason: classifySqlState(cause.code, cause.constraint, {
			cause,
			message,
			operation
		}) });
	}
	const props = {
		cause,
		message,
		operation
	};
	if (isConnectionLost$1 || conn === void 0) return new SqlError({ reason: new ConnectionError(props) });
	return new SqlError({ reason: new UnknownError(props) });
};
/** The Postgres statement compiler: $n placeholders, double-quoted identifiers, and json fragments as jsonb. */
const makeCompiler = (transform, transformJson = true) => {
	const transformValue = transformJson && transform ? Statement.defaultTransforms(transform).value : void 0;
	return Statement.makeCompiler({
		dialect: "pg",
		placeholder: (i) => `$${i}`,
		onIdentifier: transform ? (value, withoutTransform) => escape(withoutTransform ? value : transform(value)) : escape,
		onRecordUpdate(placeholders, valueAlias, valueColumns, values, returning) {
			return [`(values ${placeholders}) AS ${valueAlias}${valueColumns}${returning ? ` RETURNING ${returning[0]}` : ""}`, returning ? values.flat().concat(returning[1]) : values.flat()];
		},
		onCustom(type, placeholder, withoutTransform) {
			const value = withoutTransform || transformValue === void 0 ? type.paramA : transformValue(type.paramA);
			return [`${placeholder(void 0)}::jsonb`, [JSON.stringify(value)]];
		}
	});
};
const escape = Statement.defaultEscape("\"");
const PostgresJson = Statement.custom("PostgresJson");
//#endregion
export { PostgresJson, classifySqlState, makeCompiler, setTransaction, toSqlError };
