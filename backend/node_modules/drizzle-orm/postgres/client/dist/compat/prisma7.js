import { addBrand } from "../brand.js";
import { parseArrayLiteral } from "../decode.js";
import { RESULT_FIELDS, resultFields } from "../connection.js";
import { Pool } from "../pool.js";
//#region src/compat/prisma7.ts
const ADAPTER_NAME = "@drizzle-team/postgres/compat-prisma7";
const FIRST_NORMAL_OBJECT_ID = 16384;
/** Prisma's ColumnTypeEnum (@prisma/driver-adapter-utils), by value. */
const C = {
	Int32: 0,
	Int64: 1,
	Float: 2,
	Double: 3,
	Numeric: 4,
	Boolean: 5,
	Text: 7,
	Date: 8,
	Time: 9,
	DateTime: 10,
	Json: 11,
	Bytes: 13,
	Uuid: 15,
	Int32Array: 64,
	Int64Array: 65,
	FloatArray: 66,
	DoubleArray: 67,
	NumericArray: 68,
	BooleanArray: 69,
	CharacterArray: 70,
	TextArray: 71,
	DateArray: 72,
	TimeArray: 73,
	DateTimeArray: 74,
	JsonArray: 75,
	BytesArray: 77,
	UuidArray: 78
};
const COLUMN_TYPES = new Map([
	[21, C.Int32],
	[23, C.Int32],
	[20, C.Int64],
	[26, C.Int64],
	[700, C.Float],
	[701, C.Double],
	[16, C.Boolean],
	[1082, C.Date],
	[1083, C.Time],
	[1266, C.Time],
	[1114, C.DateTime],
	[1184, C.DateTime],
	[1700, C.Numeric],
	[790, C.Numeric],
	[114, C.Json],
	[3802, C.Json],
	[2950, C.Uuid],
	...[
		1042,
		25,
		1043,
		1560,
		1562,
		869,
		650,
		142,
		19
	].map((oid) => [oid, C.Text]),
	[17, C.Bytes],
	[1005, C.Int32Array],
	[1007, C.Int32Array],
	[1021, C.FloatArray],
	[1022, C.DoubleArray],
	[1231, C.NumericArray],
	[791, C.NumericArray],
	[1e3, C.BooleanArray],
	[1002, C.CharacterArray],
	...[
		1014,
		1009,
		1015,
		1563,
		1561,
		1041,
		651,
		143
	].map((oid) => [oid, C.TextArray]),
	[1182, C.DateArray],
	[1183, C.TimeArray],
	[1115, C.DateTimeArray],
	[1185, C.DateTimeArray],
	[199, C.JsonArray],
	[3807, C.JsonArray],
	[1001, C.BytesArray],
	[2951, C.UuidArray],
	[1016, C.Int64Array],
	[1028, C.Int64Array]
]);
const OFFSET = /[+-]\d{2}(:\d{2})?$/;
const text = (b) => b.toString("utf8");
const timestamp = (s) => `${s.replace(" ", "T")}+00:00`;
const timestamptz = (s) => s.replace(" ", "T").replace(OFFSET, "+00:00");
const timetz = (s) => s.replace(OFFSET, "");
const money = (s) => s.slice(1);
const same = (s) => s;
const arrayOf = (leaf) => {
	const parse = parseArrayLiteral(leaf);
	return (b) => parse(text(b));
};
const DECODERS = {
	1082: text,
	1182: arrayOf(same),
	1114: (b) => timestamp(text(b)),
	1115: arrayOf(timestamp),
	1184: (b) => timestamptz(text(b)),
	1185: arrayOf(timestamptz),
	1266: (b) => timetz(text(b)),
	790: (b) => money(text(b)),
	791: arrayOf(money),
	114: text,
	199: arrayOf(same),
	3802: text,
	3807: arrayOf(same),
	1561: arrayOf(same),
	1563: arrayOf(same),
	143: arrayOf(same),
	1041: arrayOf(same),
	651: arrayOf(same),
	1002: text
};
/** The error Prisma unwraps into its own error codes: it checks `name` and reads `cause`. */
var DriverAdapterError = class extends Error {
	name = "DriverAdapterError";
	cause;
	constructor(payload) {
		super(typeof payload["message"] === "string" ? payload["message"] : void 0);
		this.cause = payload;
	}
};
const pad = (n, z = 2) => String(n).padStart(z, "0");
const formatDateTime = (d) => {
	const ms = d.getUTCMilliseconds();
	return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}${ms ? "." + String(ms).padStart(3, "0") : ""}`;
};
const formatDate = (d) => `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const formatTime = (d) => {
	const ms = d.getUTCMilliseconds();
	return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}${ms ? "." + String(ms).padStart(3, "0") : ""}`;
};
function mapArg(arg, argType) {
	if (arg === null) return null;
	if (Array.isArray(arg) && argType?.arity === "list") return arg.map((v) => mapArg(v, argType));
	if (typeof arg === "string" && argType?.scalarType === "datetime") arg = new Date(arg);
	if (arg instanceof Date) switch (argType?.dbType) {
		case "TIME":
		case "TIMETZ": return formatTime(arg);
		case "DATE": return formatDate(arg);
		default: return formatDateTime(arg);
	}
	if (typeof arg === "string" && argType?.scalarType === "bytes") return Buffer.from(arg, "base64");
	if (ArrayBuffer.isView(arg)) return Buffer.from(arg.buffer, arg.byteOffset, arg.byteLength);
	return arg;
}
const TLS_ERRORS = /* @__PURE__ */ new Set([
	"UNABLE_TO_GET_ISSUER_CERT",
	"UNABLE_TO_GET_CRL",
	"UNABLE_TO_DECRYPT_CERT_SIGNATURE",
	"UNABLE_TO_DECRYPT_CRL_SIGNATURE",
	"UNABLE_TO_DECODE_ISSUER_PUBLIC_KEY",
	"CERT_SIGNATURE_FAILURE",
	"CRL_SIGNATURE_FAILURE",
	"CERT_NOT_YET_VALID",
	"CERT_HAS_EXPIRED",
	"CRL_NOT_YET_VALID",
	"CRL_HAS_EXPIRED",
	"ERROR_IN_CERT_NOT_BEFORE_FIELD",
	"ERROR_IN_CERT_NOT_AFTER_FIELD",
	"ERROR_IN_CRL_LAST_UPDATE_FIELD",
	"ERROR_IN_CRL_NEXT_UPDATE_FIELD",
	"DEPTH_ZERO_SELF_SIGNED_CERT",
	"SELF_SIGNED_CERT_IN_CHAIN",
	"UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
	"UNABLE_TO_VERIFY_LEAF_SIGNATURE",
	"CERT_CHAIN_TOO_LONG",
	"CERT_REVOKED",
	"INVALID_CA",
	"INVALID_PURPOSE",
	"CERT_UNTRUSTED",
	"CERT_REJECTED",
	"HOSTNAME_MISMATCH",
	"ERR_TLS_CERT_ALTNAME_FORMAT",
	"ERR_TLS_CERT_ALTNAME_INVALID"
]);
const SOCKET_ERRORS = /* @__PURE__ */ new Set([
	"ENOTFOUND",
	"ECONNREFUSED",
	"ECONNRESET",
	"ETIMEDOUT"
]);
const str = (v) => typeof v === "string" ? v : void 0;
const quoted = (s) => s?.split("\"").at(1);
const keyFields = (detail) => str(detail)?.match(/Key \(([^)]+)\)/)?.at(1)?.split(", ");
function mapPgError(e) {
	const message = String(e.message);
	switch (e.code) {
		case "22001": return {
			kind: "LengthMismatch",
			column: e["column"]
		};
		case "22003": return {
			kind: "ValueOutOfRange",
			cause: message
		};
		case "22P02": return {
			kind: "InvalidInputValue",
			message
		};
		case "23505": {
			const fields = keyFields(e["detail"]);
			const constraint = str(e["constraint"]);
			let table = str(e["table"]);
			if (table === void 0 && fields !== void 0 && fields.length > 0) {
				const suffix = `_${fields.join("_")}_key`;
				if (constraint?.endsWith(suffix)) table = constraint.slice(0, -suffix.length);
			}
			return {
				kind: "UniqueConstraintViolation",
				constraint: constraint ? { index: constraint } : fields !== void 0 ? { fields } : void 0,
				table
			};
		}
		case "23502": {
			const fields = keyFields(e["detail"]);
			return {
				kind: "NullConstraintViolation",
				constraint: fields !== void 0 ? { fields } : void 0
			};
		}
		case "23503":
		case "23001": {
			const column = str(e["column"]), constraint = str(e["constraint"]);
			return {
				kind: e.code === "23503" ? "ForeignKeyConstraintViolation" : "RestrictViolation",
				constraint: column ? { fields: [column] } : constraint ? { index: constraint } : void 0
			};
		}
		case "3D000": return {
			kind: "DatabaseDoesNotExist",
			db: quoted(message.split(" ").at(1))
		};
		case "28000": return {
			kind: "DatabaseAccessDenied",
			db: quoted(message.split(",").find((s) => s.startsWith(" database")))
		};
		case "28P01": return {
			kind: "AuthenticationFailed",
			user: quoted(message.split(" ").pop())
		};
		case "40001":
		case "40P01": return { kind: "TransactionWriteConflict" };
		case "42P01": return {
			kind: "TableDoesNotExist",
			table: quoted(message.split(" ").at(1))
		};
		case "42703": return {
			kind: "ColumnNotFound",
			column: (message.match(/^column (.+) does not exist$/)?.at(1))?.replace(/"((?:""|[^"])*)"/g, (_, id) => id.replaceAll("\"\"", "\""))
		};
		case "42P04": return {
			kind: "DatabaseAlreadyExists",
			db: quoted(message.split(" ").at(1))
		};
		case "53300": return {
			kind: "TooManyConnections",
			cause: message
		};
		default: return {
			kind: "postgres",
			code: e.code ?? "N/A",
			severity: e["severity"] ?? "N/A",
			message,
			detail: e["detail"],
			column: e["column"],
			hint: e["hint"]
		};
	}
}
const isUndefOrString = (v) => v === void 0 || typeof v === "string";
/** adapter-pg's convertDriverError: a mapped error, or the error itself when it isn't one it knows. */
function convertDriverError(error) {
	const e = error;
	if (typeof e.code === "string" && typeof e["syscall"] === "string" && typeof e["errno"] === "number" && SOCKET_ERRORS.has(e.code)) switch (e.code) {
		case "ENOTFOUND":
		case "ECONNREFUSED": return {
			kind: "DatabaseNotReachable",
			host: e["address"] ?? e["hostname"],
			port: e["port"]
		};
		case "ECONNRESET": return { kind: "ConnectionClosed" };
		default: return { kind: "SocketTimeout" };
	}
	if (typeof e.code === "string" && TLS_ERRORS.has(e.code) || typeof e.code !== "string" && (e.message === "The server does not support SSL connections" || e.message === "There was an error establishing an SSL connection")) return {
		kind: "TlsConnectionError",
		reason: e.message
	};
	if (typeof e.code === "string" && typeof e.message === "string" && typeof e["severity"] === "string" && isUndefOrString(e["detail"]) && isUndefOrString(e["column"]) && isUndefOrString(e["hint"])) return {
		originalCode: e.code,
		originalMessage: e.message,
		...mapPgError(e)
	};
	throw error;
}
const rethrow = (error) => {
	throw new DriverAdapterError(convertDriverError(error));
};
/** queryRaw/executeRaw, shared by the adapter and its transactions. */
var PrismaPgQueryable = class {
	provider = "postgres";
	adapterName = ADAPTER_NAME;
	runner;
	pgOptions;
	#typeNames;
	constructor(runner, pgOptions, typeNames) {
		this.runner = runner;
		this.pgOptions = pgOptions;
		this.#typeNames = typeNames;
	}
	async queryRaw(query) {
		const result = await this.#run(query);
		const fields = resultFields(result) ?? [];
		const columnTypes = new Array(fields.length);
		for (let i = 0; i < fields.length; i++) {
			const oid = fields[i].dataTypeOid;
			const type = COLUMN_TYPES.get(oid) ?? (oid >= FIRST_NORMAL_OBJECT_ID ? C.Text : void 0);
			if (type === void 0) throw new DriverAdapterError({
				kind: "UnsupportedNativeDataType",
				type: await this.#typeName(oid)
			});
			columnTypes[i] = type;
		}
		const udt = this.pgOptions?.userDefinedTypeParser;
		if (udt) for (let i = 0; i < fields.length; i++) {
			const oid = fields[i].dataTypeOid;
			if (oid < FIRST_NORMAL_OBJECT_ID || oid in DECODERS) continue;
			for (const row of result.rows) row[i] = await udt(oid, row[i], this);
		}
		return {
			columnNames: result.columns,
			columnTypes,
			rows: result.rows
		};
	}
	async executeRaw(query) {
		return (await this.#run(query)).rowCount ?? 0;
	}
	async #run(query) {
		const params = query.args.map((arg, i) => mapArg(arg, query.argTypes[i]));
		const opts = { mode: "array" };
		const name = this.pgOptions?.statementNameGenerator?.(query);
		if (name) opts.name = name;
		try {
			return await this.runner.query(query.sql, params, opts);
		} catch (error) {
			return rethrow(error);
		}
	}
	async #typeName(oid) {
		try {
			return (await this.#typeNames.query("select typname from pg_type where oid = $1", [oid])).rows[0]?.[0] ?? "Unknown";
		} catch {
			return "Unknown";
		}
	}
};
/** A transaction: one connection, held from BEGIN until Prisma, after sending COMMIT or ROLLBACK, calls
*  commit() or rollback(). */
var PrismaPgTransaction = class extends PrismaPgQueryable {
	options = { usePhantomQuery: false };
	#release;
	constructor(runner, pgOptions, typeNames, release) {
		super(runner, pgOptions, typeNames);
		this.#release = release;
	}
	async commit() {
		this.#release();
	}
	async rollback() {
		this.#release();
	}
	async createSavepoint(name) {
		await this.executeRaw({
			sql: `SAVEPOINT ${name}`,
			args: [],
			argTypes: []
		});
	}
	async rollbackToSavepoint(name) {
		await this.executeRaw({
			sql: `ROLLBACK TO SAVEPOINT ${name}`,
			args: [],
			argTypes: []
		});
	}
	async releaseSavepoint(name) {
		await this.executeRaw({
			sql: `RELEASE SAVEPOINT ${name}`,
			args: [],
			argTypes: []
		});
	}
};
/** The adapter Prisma gets from PrismaPg.connect(). */
var PrismaPgAdapter = class extends PrismaPgQueryable {
	pool;
	#dispose;
	constructor(pool, pgOptions, dispose) {
		super(pool, pgOptions, pool);
		this.pool = pool;
		this.#dispose = dispose;
	}
	async startTransaction(isolationLevel) {
		let held;
		try {
			held = await this.pool.connect();
		} catch (error) {
			return rethrow(error);
		}
		const tx = new PrismaPgTransaction(held.client, this.pgOptions, this.pool, held.release);
		try {
			await tx.executeRaw({
				sql: "BEGIN",
				args: [],
				argTypes: []
			});
			if (isolationLevel) await tx.executeRaw({
				sql: `SET TRANSACTION ISOLATION LEVEL ${isolationLevel}`,
				args: [],
				argTypes: []
			});
			return tx;
		} catch (error) {
			held.release();
			throw error;
		}
	}
	async executeScript(script) {
		for (const stmt of script.split(";").map((s) => s.trim()).filter((s) => s.length > 0)) try {
			await this.pool.query(stmt);
		} catch (error) {
			rethrow(error);
		}
	}
	getConnectionInfo() {
		return {
			schemaName: this.pgOptions?.schema,
			supportsRelationJoins: true
		};
	}
	dispose() {
		return this.#dispose();
	}
	underlyingDriver() {
		return this.pool;
	}
};
/** The driver adapter factory for `new PrismaClient({ adapter })`, in place of @prisma/adapter-pg's PrismaPg.
*  Takes a connection string or a pool config: the pool decodes values the way Prisma expects, so it is
*  always one this factory creates. */
var PrismaPg = class {
	provider = "postgres";
	adapterName = ADAPTER_NAME;
	#config;
	#options;
	constructor(config, options) {
		const c = typeof config === "string" ? { url: config } : config;
		this.#config = {
			...c,
			int8: "string",
			types: {
				...c.types,
				...DECODERS
			},
			[RESULT_FIELDS]: true
		};
		this.#options = options;
	}
	async connect() {
		const pool = new Pool(this.#config);
		return new PrismaPgAdapter(pool, this.#options, () => pool.end());
	}
	/** For `prisma migrate`: a temporary database, dropped on dispose(). */
	async connectToShadowDb() {
		const main = await this.connect();
		const database = `prisma_migrate_shadow_db_${globalThis.crypto.randomUUID()}`;
		await main.executeScript(`CREATE DATABASE "${database}"`);
		const pool = new Pool({
			...this.#config,
			database
		});
		return new PrismaPgAdapter(pool, void 0, async () => {
			await pool.end();
			await main.executeScript(`DROP DATABASE "${database}"`);
			await main.dispose();
		});
	}
};
addBrand(DriverAdapterError, "DriverAdapterError");
addBrand(PrismaPgQueryable, "PrismaPgQueryable");
addBrand(PrismaPgTransaction, "PrismaPgTransaction");
addBrand(PrismaPgAdapter, "PrismaPgAdapter");
addBrand(PrismaPg, "PrismaPg");
//#endregion
export { DriverAdapterError, PrismaPg, PrismaPgAdapter, PrismaPgQueryable, PrismaPgTransaction };
