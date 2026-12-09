import { addBrand } from "./brand.js";
//#region src/errors.ts
const FIELD = {
	S: "severityLocal",
	V: "severity",
	C: "code",
	M: "message",
	D: "detail",
	H: "hint",
	P: "position",
	p: "internalPosition",
	q: "internalQuery",
	W: "where",
	s: "schema",
	t: "table",
	c: "column",
	d: "dataType",
	n: "constraint",
	F: "file",
	L: "line",
	R: "routine"
};
var PgError = class extends Error {
	code;
	severity;
	detail;
	hint;
	position;
	constraint;
	/** The column the error is about (Postgres' `c` field), when the server names one. */
	column;
	/** The server source line that raised the error (Postgres' `L` field). */
	line;
	/** A cancel request for an earlier query in the pipeline most likely stopped this query. */
	isLateCancel;
	/** Set by `batch()`: the position, in the set passed in, of the query that failed. */
	failedQueryIndex;
	constructor(fields) {
		super(fields.message ?? "PostgreSQL error");
		this.name = "PgError";
		this.column = fields.column;
		this.line = fields.line;
		Object.assign(this, fields);
	}
};
addBrand(PgError, "PgError");
/** Parse the body of an 'E'/'N' message: a run of (code-byte + cstring), terminated by \0. */
function parseErrorFields(body) {
	const out = {};
	let i = 0;
	while (i < body.length && body[i] !== 0) {
		const code = String.fromCharCode(body[i]);
		i += 1;
		let end = i;
		while (end < body.length && body[end] !== 0) end += 1;
		out[FIELD[code] ?? code] = body.toString("utf8", i, end);
		i = end + 1;
	}
	return out;
}
const CONNECTION_LOST = Symbol.for("@drizzle-team/postgres/connectionLost");
/** Marks `error` as a failure because the connection was lost: the query may or may not have run. */
function markConnectionLost(error) {
	if (typeof error === "object" && error !== null && !(CONNECTION_LOST in error)) try {
		Object.defineProperty(error, CONNECTION_LOST, { value: true });
	} catch {}
	return error;
}
/** Whether a query failed because its connection was lost, as {@link markConnectionLost} marks it. */
function isConnectionLost(error) {
	return typeof error === "object" && error !== null && CONNECTION_LOST in error;
}
//#endregion
export { PgError, isConnectionLost, markConnectionLost, parseErrorFields };
