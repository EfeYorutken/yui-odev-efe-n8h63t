import { addBrand } from "./brand.js";
import { instantFromString } from "./temporal.js";
//#region src/shape-compat.ts
const INT2 = 21;
const INT4 = 23;
const OID = 26;
const INT8 = 20;
const FLOAT4 = 700;
const FLOAT8 = 701;
const NUMERIC = 1700;
const MONEY = 790;
const BOOL = 16;
const TEXT = 25;
const VARCHAR = 1043;
const BPCHAR = 1042;
const CHAR = 18;
const NAME = 19;
const JSON_OID = 114;
const JSONB = 3802;
const BYTEA = 17;
const UUID = 2950;
const DATE = 1082;
const TIME = 1083;
const TIMESTAMP = 1114;
const TIMESTAMPTZ = 1184;
const INTERVAL = 1186;
const INTS = /* @__PURE__ */ new Set([
	INT2,
	INT4,
	OID,
	INT8
]);
const FLOATS = /* @__PURE__ */ new Set([FLOAT4, FLOAT8]);
const TEXTS = /* @__PURE__ */ new Set([
	TEXT,
	VARCHAR,
	BPCHAR,
	CHAR,
	NAME
]);
const INSTANTS = /* @__PURE__ */ new Set([
	DATE,
	TIMESTAMP,
	TIMESTAMPTZ
]);
const JSONS = /* @__PURE__ */ new Set([JSON_OID, JSONB]);
const TYPE_NAME = {
	[INT2]: "int2",
	[INT4]: "int4",
	[OID]: "oid",
	[INT8]: "int8",
	[FLOAT4]: "float4",
	[FLOAT8]: "float8",
	[NUMERIC]: "numeric",
	[MONEY]: "money",
	[BOOL]: "bool",
	[TEXT]: "text",
	[VARCHAR]: "varchar",
	[BPCHAR]: "bpchar",
	[CHAR]: "char",
	[NAME]: "name",
	[JSON_OID]: "json",
	[JSONB]: "jsonb",
	[BYTEA]: "bytea",
	[UUID]: "uuid",
	[DATE]: "date",
	[TIME]: "time",
	[TIMESTAMP]: "timestamp",
	[TIMESTAMPTZ]: "timestamptz",
	[INTERVAL]: "interval"
};
const typeName = (oid) => TYPE_NAME[oid] ?? `type with OID ${oid}`;
/** What the driver throws for a column whose real type can't give the value its shape declares. */
var ShapeMismatchError = class extends Error {
	constructor(column, declared, real, why) {
		super(`@drizzle/postgres: column "${column}" is declared ${declared} in the shape, but the database returned ${typeName(real)}: ${why}`);
		this.name = "ShapeMismatchError";
	}
};
addBrand(ShapeMismatchError, "ShapeMismatchError");
const NUMBER_TEXT = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;
const INTEGER_TEXT = /^[+-]?\d+$/;
const WHOLE_TEXT = /^([+-]?\d+)(?:\.0*)?$/;
const UUID_TEXT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
/** Postgres's binary numeric: int16 ndigits, weight, sign, dscale, then base-10000 digits. Returns its text. */
function numericFromBinary(b) {
	const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
	const ndigits = view.getInt16(0);
	const weight = view.getInt16(2);
	const sign = view.getUint16(4);
	const dscale = view.getInt16(6);
	if (sign === 49152) return "NaN";
	if (sign === 53248) return "Infinity";
	if (sign === 61440) return "-Infinity";
	const group = (i) => i >= 0 && i < ndigits ? view.getInt16(8 + i * 2) : 0;
	let int = weight < 0 ? "0" : String(group(0));
	for (let i = 1; i <= weight; i++) int += String(group(i)).padStart(4, "0");
	let frac = "";
	for (let i = weight + 1; frac.length < dscale; i++) frac += String(group(i)).padStart(4, "0");
	return (sign === 16384 ? "-" : "") + int + (dscale > 0 ? "." + frac.slice(0, dscale) : "");
}
/** The reading of column `c`, declared with OID `c.oid`, whose real type is `real`. Throws when the two can never
*  agree; the returned convert throws when one value can't be represented. Null passes through. */
function reading(c, real) {
	const declared = c.oid;
	const label = typeName(declared) + (c.js ? `:${c.js}` : "");
	const fail = (why) => new ShapeMismatchError(c.name, label, real, why);
	const never = (why) => {
		throw fail(why);
	};
	const binary = c.format === "binary";
	const nullable = (convert) => (v) => v === null || v === void 0 ? v : convert(v);
	const asText = {
		oid: TEXT,
		js: "string"
	};
	const source = () => {
		if (TEXTS.has(real)) return {
			read: asText,
			kind: "text"
		};
		const kind = INTS.has(real) ? "int" : FLOATS.has(real) ? "float" : real === NUMERIC ? "numeric" : real === BOOL ? "bool" : INSTANTS.has(real) ? "instant" : "other";
		if (!binary) return {
			read: asText,
			kind
		};
		if (kind === "numeric") return {
			read: {
				oid: BYTEA,
				format: "binary"
			},
			kind
		};
		if (kind === "instant") return {
			read: {
				oid: real,
				format: "binary",
				js: "ms"
			},
			kind
		};
		if (kind === "other") return never("its binary form can't be read as the declared type");
		return {
			read: {
				oid: real,
				format: "binary"
			},
			kind
		};
	};
	const toNumber = (kind) => nullable((v) => {
		if (typeof v === "number") return v;
		if (typeof v === "bigint") {
			if (v > MAX_SAFE || v < -MAX_SAFE) throw fail(`${v} is beyond what a JS number holds exactly`);
			return Number(v);
		}
		const text = typeof v === "string" ? v : numericFromBinary(v);
		if (kind === "text" && !NUMBER_TEXT.test(text) && text !== "NaN" && !/^-?Infinity$/.test(text)) throw fail(`${JSON.stringify(text)} is not a number`);
		if (real === INT8 && text.length > 15) {
			const big = BigInt(text);
			if (big > MAX_SAFE || big < -MAX_SAFE) throw fail(`${text} is beyond what a JS number holds exactly`);
		}
		return Number(text);
	});
	const toBigInt = (kind) => nullable((v) => {
		if (typeof v === "bigint") return v;
		if (typeof v === "number") {
			if (!Number.isInteger(v)) throw fail(`${v} is not a whole number`);
			return BigInt(v);
		}
		const text = typeof v === "string" ? v : numericFromBinary(v);
		if (kind === "text") {
			if (!INTEGER_TEXT.test(text)) throw fail(`${JSON.stringify(text)} is not an integer`);
			return BigInt(text);
		}
		const whole = WHOLE_TEXT.exec(text);
		if (whole) return BigInt(whole[1]);
		const n = Number(text);
		if (!Number.isInteger(n)) throw fail(`${text} is not a whole number`);
		return BigInt(n);
	});
	const toExactText = (kind) => nullable((v) => {
		const text = v instanceof Uint8Array ? numericFromBinary(v) : String(v);
		if (kind === "text" && !NUMBER_TEXT.test(text) && text !== "NaN" && !/^-?Infinity$/.test(text)) throw fail(`${JSON.stringify(text)} is not a number`);
		return text;
	});
	const numericSource = () => {
		const s = source();
		if (s.kind !== "int" && s.kind !== "float" && s.kind !== "numeric" && s.kind !== "text") return never("it is not a numeric type");
		return s;
	};
	if (TEXTS.has(declared)) {
		if (real === BYTEA) return never("bytes have no text value; read the column as bytea");
		return;
	}
	if (JSONS.has(declared) || c.json) {
		if (JSONS.has(real) || TEXTS.has(real)) return void 0;
		return never("it is not JSON");
	}
	if (c.array) {
		if (TEXTS.has(c.array.elem) && !c.array.custom) return void 0;
		return never("an array must be declared with its own element type, or as text[]");
	}
	if (c.custom) return never("a custom type must match exactly");
	switch (declared) {
		case INT2:
		case INT4:
		case OID:
		case FLOAT4:
		case FLOAT8: {
			const s = numericSource();
			return {
				read: s.read,
				convert: c.js === "string" ? toExactText(s.kind) : toNumber(s.kind)
			};
		}
		case INT8: {
			const s = numericSource();
			return {
				read: s.read,
				convert: c.js === "number" ? toNumber(s.kind) : c.js === "string" ? toExactText(s.kind) : toBigInt(s.kind)
			};
		}
		case NUMERIC: {
			const s = numericSource();
			return {
				read: s.read,
				convert: c.js === "number" ? toNumber(s.kind) : c.js === "bigint" ? toBigInt(s.kind) : toExactText(s.kind)
			};
		}
		case BOOL: {
			const s = source();
			if (s.kind === "int" || s.kind === "float" || s.kind === "numeric") return {
				read: s.read,
				convert: nullable((v) => Boolean(Number(v instanceof Uint8Array ? numericFromBinary(v) : v)))
			};
			if (s.kind === "text") return {
				read: s.read,
				convert: nullable((v) => {
					if (v === "t" || v === "true") return true;
					if (v === "f" || v === "false") return false;
					throw fail(`${JSON.stringify(v)} is not t, f, true or false`);
				})
			};
			return never("it is not a boolean, a number or text");
		}
		case UUID:
			if (!TEXTS.has(real)) return never("it is not a uuid or text");
			return {
				read: asText,
				convert: nullable((v) => {
					if (!UUID_TEXT.test(v)) throw fail(`${JSON.stringify(v)} is not a uuid`);
					return v;
				})
			};
		case DATE:
		case TIMESTAMP:
		case TIMESTAMPTZ: {
			const s = source();
			if (s.kind !== "instant" && s.kind !== "text") return never("it is not a date, a timestamp or text");
			const fromText = (v) => {
				const ms = instantFromString(v);
				if (ms === void 0) throw fail(`${JSON.stringify(v)} is not a date or timestamp`);
				return ms;
			};
			if (c.js === "string") return {
				read: asText,
				convert: nullable((v) => s.kind === "text" ? (fromText(v), v) : v)
			};
			const ms = (v) => typeof v === "number" ? v : fromText(v);
			return {
				read: s.read,
				convert: nullable((v) => c.js === "ms" ? ms(v) : new Date(ms(v)))
			};
		}
		case TIME:
		case INTERVAL:
		case MONEY:
			if (!TEXTS.has(real)) return never(`it is not ${typeName(declared)} or text`);
			return;
		case BYTEA: return never("it is not bytea");
		default: return never("the two types can't be read as each other");
	}
}
let reconciledId = -1;
/** The plan of a shape for the columns the server really returns: `cols` with the real OID filled in for 'unknown'
*  columns, and every column whose declared type differs replaced by one that reads the real type. Returns `cols`
*  itself when nothing differs. Throws a ShapeMismatchError when a column can never give its declared value. */
function reconcileCols(cols, fields) {
	let out;
	for (let i = 0; i < cols.length; i++) {
		const c = cols[i];
		const real = fields[i]?.dataTypeOid;
		if (real === void 0 || real === c.oid) continue;
		let next;
		if (c.oid === 0) next = {
			...c,
			oid: real
		};
		else {
			const r = reading(c, real);
			if (r === void 0) continue;
			const { xform } = c;
			const { convert } = r;
			next = {
				...c,
				oid: r.read.oid,
				js: r.read.js,
				format: r.read.format,
				xform: xform ? (v) => xform(convert(v)) : convert,
				xformId: reconciledId--
			};
		}
		(out ??= cols.slice())[i] = next;
	}
	return out ?? cols;
}
//#endregion
export { ShapeMismatchError, numericFromBinary, reconcileCols };
