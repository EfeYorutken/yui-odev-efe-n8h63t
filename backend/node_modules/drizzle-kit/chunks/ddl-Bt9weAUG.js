
import { N as trimChar, a as parseParams, l as parse, n as escapeForSqlTemplate, o as unescapeFromSqlDefault, p as assertUnreachable, r as escapeForTsLiteral, s as hash, t as escapeForSqlDefault, u as stringify } from "./grammar-B3vKKcPp.js";
import { t as create } from "./dialect-DzNtZVGv.js";
//#region src/dialects/mssql/grammar.ts
const getDefaultOptions = (x) => {
	return defaults.options[x] ? Object.values(defaults.options[x]).join(",") : null;
};
const getFloatPrecisionFrom = (x) => {
	return 1 <= x && x <= 24 ? 24 : 25 <= x && x <= 53 ? 53 : x;
};
const defaults = {
	options: {
		numeric: {
			precision: 18,
			scale: 0
		},
		decimal: {
			precision: 18,
			scale: 0
		},
		time: { precision: 7 },
		float: { precision: 53 },
		varchar: { length: 1 },
		char: { length: 1 },
		nvarchar: { length: 1 },
		nchar: { length: 1 },
		datetime2: { precision: 7 },
		datetimeoffset: { precision: 7 },
		binary: { length: 1 },
		varbinary: { length: 1 }
	},
	max_int_value: 2147483647,
	min_int_value: -2147483648
};
const defaultNameForPK = (table) => {
	const desired = `${table}_pkey`;
	return desired.length > 128 ? `${hash(desired)}_pkey` : desired;
};
const defaultNameForUnique = (table, column) => {
	const desired = `${table}_${column.join("_")}_key`;
	return desired.length > 128 ? table.length < 110 ? `${table}_${hash(desired)}_key` : `${hash(desired)}_key` : desired;
};
const defaultNameForFK = (table, columns, tableTo, columnsTo) => {
	const desired = `${table}_${columns.join("_")}_${tableTo}_${columnsTo.join("_")}_fk`;
	return desired.length > 128 ? table.length < 110 ? `${table}_${hash(desired)}_fk` : `${hash(desired)}_fk` : desired;
};
const defaultNameForDefault = (table, column) => {
	const desired = `${table}_${column}_default`;
	return desired.length > 128 ? table.length < 110 ? `${table}_${hash(desired)}__default` : `${hash(desired)}__default` : desired;
};
const parseFkAction = (type) => {
	switch (type) {
		case "NO_ACTION": return "NO ACTION";
		case "SET_NULL": return "SET NULL";
		case "CASCADE": return "CASCADE";
		case "SET_DEFAULT": return "SET DEFAULT";
		default: throw new Error(`Unknown foreign key type: ${type}`);
	}
};
const viewAsStatementRegex = /\bAS\b\s*\(?\s*([\s\S]*?SELECT[\s\S]*?)\)?(?=\s+WITH CHECK OPTION\b|\s*;?$)/i;
const parseViewSQL = (sql) => {
	if (!sql) return "";
	const match = sql.match(viewAsStatementRegex);
	return match ? match[1] : null;
};
const viewMetadataRegex = /\bwith\b\s+([^)]*\bview_metadata\b[^)]*)(\s+as\b|\s*,)/i;
const parseViewMetadataFlag = (sql) => {
	if (!sql) return false;
	return sql.match(viewMetadataRegex) ? true : false;
};
const bufferToBinary = (str) => {
	return "0x" + str.toString("hex").toUpperCase();
};
const parseDefault = (type, def) => {
	return typeFor(type).defaultFromIntrospect(def);
};
const commutativeTypes = [
	["char", `char(${getDefaultOptions("char")})`],
	["nchar", `nchar(${getDefaultOptions("nchar")})`],
	["varchar", `varchar(${getDefaultOptions("varchar")})`],
	["nvarchar", `nvarchar(${getDefaultOptions("nvarchar")})`],
	["datetime2", `datetime2(${getDefaultOptions("datetime2")})`],
	["datetimeoffset", `datetimeoffset(${getDefaultOptions("datetimeoffset")})`],
	["time", `time(${getDefaultOptions("time")})`],
	["binary", `binary(${getDefaultOptions("binary")})`],
	["varbinary", `varbinary(${getDefaultOptions("varbinary")})`],
	["decimal", `decimal(${getDefaultOptions("decimal")})`],
	["numeric", `numeric(${getDefaultOptions("numeric")})`],
	["float", `float(${getDefaultOptions("float")})`]
];
const typesCommutative = (left, right, mode) => {
	for (const it of commutativeTypes) {
		const leftIn = it.some((x) => x === left);
		const rightIn = it.some((x) => x === right);
		if (leftIn && rightIn) return true;
	}
	if (mode === "push") {
		if (left.replace(",0)", ")") === right.replace(",0)", ")")) return true;
		if (left === "real" && right.startsWith("float")) {
			const rightOptions = parseParams(right).join(",");
			if (Number(rightOptions) <= 24) return true;
		}
		if (right.startsWith("float") && right === "float") {
			const leftOptions = parseParams(left).join(",");
			if (Number(leftOptions) <= 24) return true;
		}
		if (right.startsWith("float") && right.startsWith("float")) {
			const leftOptions = parseParams(left).join(",");
			const rightOptions = parseParams(right).join(",");
			if (getFloatPrecisionFrom(Number(leftOptions)) === getFloatPrecisionFrom(Number(rightOptions))) return true;
		}
	}
	return false;
};
const checkNumber = (it) => {
	const check = Number(it);
	if (Number.isNaN(check)) return "NaN";
	if (check >= Number.MIN_SAFE_INTEGER && check <= Number.MAX_SAFE_INTEGER) return "number";
	return "bigint";
};
const Int = {
	is: (type) => type === "int",
	drizzleImport: () => "int",
	defaultFromDrizzle: (value) => {
		return `((${String(value)}))`;
	},
	defaultFromIntrospect: (value) => {
		const tmp = value.replace(".))", "))");
		if (checkNumber(trimChar(trimChar(tmp, ["(", ")"]), ["(", ")"])) === "NaN") return value;
		return tmp;
	},
	toTs: (_type, value) => {
		if (!value) return { default: "" };
		value = value.substring(1, value.length - 1);
		const trimmed = trimChar(value, ["(", ")"]);
		if (checkNumber(trimmed) === "NaN") return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		return { default: trimmed };
	}
};
const TinyInt = {
	is: (type) => type === "tinyint",
	drizzleImport: () => "tinyint",
	defaultFromDrizzle: Int.defaultFromDrizzle,
	defaultFromIntrospect: Int.defaultFromIntrospect,
	toTs: Int.toTs
};
const SmallInt = {
	is: (type) => type === "smallint",
	drizzleImport: () => "smallint",
	defaultFromDrizzle: Int.defaultFromDrizzle,
	defaultFromIntrospect: Int.defaultFromIntrospect,
	toTs: Int.toTs
};
const BigInt = {
	is: (type) => type === "bigint",
	drizzleImport: () => "bigint",
	defaultFromDrizzle: (value) => {
		return `((${String(value)}))`;
	},
	defaultFromIntrospect: Int.defaultFromIntrospect,
	toTs: (_type, value) => {
		if (value === null) return {
			options: { mode: "number" },
			default: ""
		};
		value = value.substring(1, value.length - 1);
		const tmp = value.replaceAll(".)", ")");
		const trimmed = trimChar(tmp, ["(", ")"]);
		const numType = checkNumber(trimmed);
		if (numType === "NaN") return {
			options: { mode: "bigint" },
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		if (numType === "number") return {
			options: { mode: "number" },
			default: trimmed
		};
		if (numType === "bigint") return {
			options: { mode: "bigint" },
			default: `${trimmed}n`
		};
		assertUnreachable(numType);
	}
};
const Bit = {
	is: (type) => type === "bit",
	drizzleImport: () => "bit",
	defaultFromDrizzle: (value) => {
		return String(value) === "true" ? "((1))" : "((0))";
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (_type, value) => {
		if (value === null) return { default: "" };
		value = value.substring(1, value.length - 1);
		if (value === "(1)") return { default: "true" };
		if (value === "(0)") return { default: "false" };
		return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
	}
};
const Char = {
	is: (type) => type === "char" || type.startsWith("char("),
	drizzleImport: () => "char",
	defaultFromDrizzle: (value) => {
		return `('${escapeForSqlDefault(String(value))}')`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		let optionsToSet;
		const param = parseParams(type)[0];
		if (param) optionsToSet = { length: param === "max" ? "max" : Number(param) };
		if (!value) return {
			default: "",
			options: optionsToSet
		};
		value = value.substring(1, value.length - 1);
		const isTSQLStringLiteral = (str) => {
			if (!/^'.*'$/.test(str.trim())) return false;
			const inner = str.trim().slice(1, -1);
			return !/[^']'[^']/.test(inner);
		};
		if (isTSQLStringLiteral(value)) {
			value = value.substring(1, value.length - 1);
			const unescaped = unescapeFromSqlDefault(value);
			const escaped = escapeForTsLiteral(unescaped);
			return {
				options: optionsToSet,
				default: escaped
			};
		}
		return {
			options: optionsToSet,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
	}
};
const NChar = {
	is: (type) => type === "nchar" || type.startsWith("nchar("),
	drizzleImport: () => "nchar",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	toTs: Char.toTs
};
const Varchar = {
	is: (type) => type === "varchar" || type.startsWith("varchar("),
	drizzleImport: () => "varchar",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	toTs: Char.toTs
};
const NVarchar = {
	is: (type) => type === "nvarchar" || type.startsWith("nvarchar("),
	drizzleImport: () => "nvarchar",
	defaultFromDrizzle: (value) => {
		let result;
		if (typeof value === "string") result = escapeForSqlDefault(value);
		else if (typeof value === "object" || Array.isArray(value)) result = stringify(value, (_, value) => {
			if (typeof value !== "string") return value;
			return value.replaceAll("'", "''");
		});
		else throw new Error(`unexpected default: ${value}`);
		return `('${result}')`;
	},
	defaultFromIntrospect: Char.defaultFromIntrospect,
	toTs: (type, value) => {
		let optionsToSet;
		const param = parseParams(type)[0];
		if (param) optionsToSet = { length: param === "max" ? "max" : Number(param) };
		if (!value) return {
			default: "",
			options: optionsToSet
		};
		value = value.substring(1, value.length - 1);
		const isTSQLStringLiteral = (str) => {
			if (!/^'.*'$/.test(str.trim())) return false;
			const inner = str.trim().slice(1, -1);
			return !/[^']'[^']/.test(inner);
		};
		if (!isTSQLStringLiteral(value)) return {
			options: optionsToSet,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		try {
			const parsed = parse(trimChar(value, "'"), (_, v) => {
				if (typeof v === "string") return unescapeFromSqlDefault(v);
				return v;
			});
			return {
				default: stringify(parsed, void 0, void 0, true),
				options: {
					mode: "json",
					...optionsToSet
				}
			};
		} catch {}
		value = value.substring(1, value.length - 1);
		const unescaped = unescapeFromSqlDefault(value);
		const escaped = escapeForTsLiteral(unescaped);
		return {
			options: optionsToSet,
			default: escaped
		};
	}
};
const Text = {
	is: (type) => type === "text" || type.startsWith("text("),
	drizzleImport: () => "text",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	toTs: Char.toTs
};
const NText = {
	is: (type) => type === "ntext" || type.startsWith("ntext("),
	drizzleImport: () => "ntext",
	defaultFromDrizzle: Text.defaultFromDrizzle,
	defaultFromIntrospect: Text.defaultFromIntrospect,
	toTs: Text.toTs
};
const Decimal = {
	is: (type) => type === "decimal" || type.startsWith("decimal("),
	drizzleImport: () => "decimal",
	defaultFromDrizzle: (value) => {
		return `((${String(value)}))`;
	},
	defaultFromIntrospect: (value) => {
		const tmp = value.replace(".))", "))");
		if (checkNumber(trimChar(trimChar(tmp, ["(", ")"]), ["(", ")"])) === "NaN") return value;
		return tmp;
	},
	toTs: (type, value) => {
		const optionsToSet = {};
		const params = parseParams(type);
		if (params.length) {
			const [p, s] = params;
			if (p) optionsToSet["precision"] = Number(p);
			if (s) optionsToSet["scale"] = Number(s);
		}
		if (!value) return {
			options: optionsToSet,
			default: ""
		};
		value = value.substring(1, value.length - 1);
		const trimmed = trimChar(value, ["(", ")"]);
		const numType = checkNumber(trimmed);
		if (numType === "NaN") return {
			options: {
				...optionsToSet,
				mode: "bigint"
			},
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		if (numType === "number") return {
			options: {
				...optionsToSet,
				mode: "number"
			},
			default: trimmed
		};
		if (numType === "bigint") return {
			options: {
				...optionsToSet,
				mode: "bigint"
			},
			default: `${trimmed}n`
		};
		assertUnreachable(numType);
	}
};
const Numeric = {
	is: (type) => type === "numeric" || type.startsWith("numeric("),
	drizzleImport: () => "numeric",
	defaultFromDrizzle: Decimal.defaultFromDrizzle,
	defaultFromIntrospect: Decimal.defaultFromIntrospect,
	toTs: Decimal.toTs
};
const Float = {
	is: (type) => type === "float" || type.startsWith("float("),
	drizzleImport: () => "float",
	defaultFromDrizzle: (value) => {
		return `((${String(value)}))`;
	},
	defaultFromIntrospect: (value) => {
		const tmp = value.replace(".))", "))");
		if (checkNumber(trimChar(trimChar(tmp, ["(", ")"]), ["(", ")"])) === "NaN") return value;
		return tmp;
	},
	toTs: (type, value) => {
		const param = parseParams(type)[0];
		const optionsToSet = { precision: Number(param) };
		if (!value) return {
			default: "",
			options: optionsToSet
		};
		value = value.substring(1, value.length - 1);
		const trimmed = trimChar(value, ["(", ")"]);
		if (checkNumber(trimmed) === "NaN") return {
			options: optionsToSet,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options: optionsToSet,
			default: trimmed
		};
	}
};
const Real = {
	is: (type) => type === "real" || type.startsWith("real("),
	drizzleImport: () => "real",
	defaultFromDrizzle: Float.defaultFromDrizzle,
	defaultFromIntrospect: Float.defaultFromIntrospect,
	toTs: (_type, value) => {
		if (!value) return { default: "" };
		value = value.substring(1, value.length - 1);
		const trimmed = trimChar(value, ["(", ")"]);
		const numType = checkNumber(trimmed);
		if (numType === "NaN") return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		if (numType === "number") return { default: trimmed };
		if (numType === "bigint") return { default: `${trimmed}n` };
		assertUnreachable(numType);
	}
};
const Datetime = {
	is: (type) => type === "datetime" || type.startsWith("datetime("),
	drizzleImport: () => "datetime",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `('${value.toISOString().replace("T", " ").replace("Z", "")}')`;
		return `('${String(value)}')`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (_type, value) => {
		const options = { mode: "string" };
		if (!value) return {
			default: "",
			options
		};
		if (value === "(getdate())") return {
			default: ".defaultGetDate()",
			options
		};
		value = value.substring(1, value.length - 1);
		if (isNaN(Date.parse(value.substring(1, value.length - 1)))) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		return {
			default: value,
			options
		};
	}
};
const DateType = {
	is: (type) => type === "date" || type.startsWith("date("),
	drizzleImport: () => "date",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `('${value.toISOString().split("T")[0]}')`;
		return `('${String(value)}')`;
	},
	defaultFromIntrospect: Datetime.defaultFromIntrospect,
	toTs: Datetime.toTs
};
const Datetime2 = {
	is: (type) => type === "datetime2" || type.startsWith("datetime2("),
	drizzleImport: () => "datetime2",
	defaultFromDrizzle: Datetime.defaultFromDrizzle,
	defaultFromIntrospect: Datetime.defaultFromIntrospect,
	toTs: (type, value) => {
		const options = {
			mode: "string",
			precision: defaults.options.datetime2.precision
		};
		const param = parseParams(type)[0];
		if (param) options["precision"] = Number(param);
		if (!value) return {
			default: "",
			options
		};
		value = value.substring(1, value.length - 1);
		if (isNaN(Date.parse(value.substring(1, value.length - 1)))) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		return {
			default: value,
			options
		};
	}
};
const Datetimeoffset = {
	is: (type) => type === "datetimeoffset" || type.startsWith("datetimeoffset("),
	drizzleImport: () => "datetimeoffset",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `('${value.toISOString()}')`;
		return `('${String(value)}')`;
	},
	defaultFromIntrospect: Datetime.defaultFromIntrospect,
	toTs: (type, value) => {
		const options = {
			mode: "string",
			precision: defaults.options.datetimeoffset.precision
		};
		const param = parseParams(type)[0];
		if (param) options["precision"] = Number(param);
		if (!value) return {
			default: "",
			options
		};
		if (value === "(getdate())") return {
			default: ".defaultGetDate()",
			options
		};
		value = value.substring(1, value.length - 1);
		if (isNaN(Date.parse(value.substring(1, value.length - 1)))) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		return {
			default: value,
			options
		};
	}
};
const Time = {
	is: (type) => type === "time" || type.startsWith("time("),
	drizzleImport: () => "time",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `('${value.toISOString().split("T")[1].replace("Z", "")}')`;
		return `('${String(value)}')`;
	},
	defaultFromIntrospect: Datetime.defaultFromIntrospect,
	toTs: (type, value) => {
		const options = {
			mode: "string",
			precision: defaults.options.time.precision
		};
		const param = parseParams(type)[0];
		if (param) options["precision"] = Number(param);
		if (!value) return {
			default: "",
			options
		};
		value = value.substring(1, value.length - 1);
		if (isNaN(Date.parse(value.substring(1, value.length - 1)))) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		return {
			default: value,
			options
		};
	}
};
const Binary = {
	is: (type) => type === "binary" || type.startsWith("binary("),
	drizzleImport: () => "binary",
	defaultFromDrizzle: (value) => {
		if (Buffer.isBuffer(value)) return `(${bufferToBinary(value)})`;
		throw Error("unexpected binary default");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const optionsToSet = { length: defaults.options.binary.length };
		const param = parseParams(type)[0];
		if (param) optionsToSet["length"] = param === "max" ? "max" : Number(param);
		return {
			options: optionsToSet,
			default: value ? `sql\`${escapeForSqlTemplate(value.substring(1, value.length - 1))}\`` : ""
		};
	}
};
const Varbinary = {
	is: (type) => type === "varbinary" || type.startsWith("varbinary("),
	drizzleImport: () => "varbinary",
	defaultFromDrizzle: Binary.defaultFromDrizzle,
	defaultFromIntrospect: Binary.defaultFromIntrospect,
	toTs: Binary.toTs
};
const Custom = {
	is: () => {
		throw Error("Mocked");
	},
	drizzleImport: () => "customType",
	defaultFromDrizzle: (value) => {
		return `('${String(value)}')`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		return {
			default: `sql\`${escapeForSqlTemplate(String(value))}\``,
			customType: type
		};
	}
};
const typeFor = (sqlType) => {
	if (Int.is(sqlType)) return Int;
	if (TinyInt.is(sqlType)) return TinyInt;
	if (SmallInt.is(sqlType)) return SmallInt;
	if (BigInt.is(sqlType)) return BigInt;
	if (Bit.is(sqlType)) return Bit;
	if (Char.is(sqlType)) return Char;
	if (NChar.is(sqlType)) return NChar;
	if (Varchar.is(sqlType)) return Varchar;
	if (NVarchar.is(sqlType)) return NVarchar;
	if (Text.is(sqlType)) return Text;
	if (NText.is(sqlType)) return NText;
	if (Decimal.is(sqlType)) return Decimal;
	if (Numeric.is(sqlType)) return Numeric;
	if (Float.is(sqlType)) return Float;
	if (Real.is(sqlType)) return Real;
	if (DateType.is(sqlType)) return DateType;
	if (Datetime.is(sqlType)) return Datetime;
	if (Datetime2.is(sqlType)) return Datetime2;
	if (Datetimeoffset.is(sqlType)) return Datetimeoffset;
	if (Time.is(sqlType)) return Time;
	if (Binary.is(sqlType)) return Binary;
	if (Varbinary.is(sqlType)) return Varbinary;
	return Custom;
};
//#endregion
//#region src/dialects/mssql/ddl.ts
const mssqlIdentity = {
	schemas: (r) => JSON.stringify([r.name]),
	tables: (r) => JSON.stringify([r.schema, r.name]),
	columns: (r) => JSON.stringify([
		r.schema,
		r.table,
		r.name
	]),
	pks: (r) => JSON.stringify([
		r.schema,
		r.table,
		r.name
	]),
	fks: (r) => JSON.stringify([
		r.schema,
		r.table,
		r.name
	]),
	indexes: (r) => JSON.stringify([
		r.schema,
		r.table,
		r.name
	]),
	uniques: (r) => JSON.stringify([
		r.schema,
		r.table,
		r.name
	]),
	checks: (r) => JSON.stringify([
		r.schema,
		r.table,
		r.name
	]),
	defaults: (r) => JSON.stringify([
		r.schema,
		r.table,
		r.name
	]),
	views: (r) => JSON.stringify([r.schema, r.name])
};
const createDDLV1 = () => create({
	schemas: { name: "string" },
	tables: {
		schema: "string",
		name: "string"
	},
	columns: {
		schema: "string",
		table: "string",
		name: "string",
		type: "string",
		notNull: "boolean",
		generated: {
			type: ["persisted", "virtual"],
			as: "string"
		},
		identity: {
			increment: "number",
			seed: "number"
		}
	},
	pks: {
		schema: "string",
		table: "string",
		name: "string",
		nameExplicit: "boolean",
		columns: "string[]"
	},
	fks: {
		schema: "string",
		table: "string",
		name: "string",
		columns: "string[]",
		nameExplicit: "boolean",
		schemaTo: "string",
		tableTo: "string",
		columnsTo: "string[]",
		onUpdate: [
			"NO ACTION",
			"CASCADE",
			"SET NULL",
			"SET DEFAULT"
		],
		onDelete: [
			"NO ACTION",
			"CASCADE",
			"SET NULL",
			"SET DEFAULT"
		]
	},
	indexes: {
		schema: "string",
		table: "string",
		name: "string",
		columns: "string[]",
		isUnique: "boolean",
		where: "string?"
	},
	uniques: {
		schema: "string",
		table: "string",
		name: "string",
		nameExplicit: "boolean",
		columns: "string[]"
	},
	checks: {
		schema: "string",
		table: "string",
		name: "string",
		value: "string"
	},
	defaults: {
		schema: "string",
		table: "string",
		name: "string",
		column: "string",
		nameExplicit: "boolean",
		default: "string?"
	},
	views: {
		schema: "string",
		name: "string",
		definition: "string",
		encryption: "boolean?",
		schemaBinding: "boolean?",
		viewMetadata: "boolean?",
		checkOption: "boolean?"
	}
}, {
	identity: mssqlIdentity,
	edges: {
		tables: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		views: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		columns: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}],
		checks: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}],
		pks: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: { list: "columns" }
			}
		}],
		uniques: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: { list: "columns" }
			}
		}],
		indexes: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: { list: "columns" }
			}
		}],
		defaults: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: "column"
			}
		}],
		fks: [
			{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			},
			{
				to: "columns",
				map: {
					schema: "schema",
					table: "table",
					name: { list: "columns" }
				}
			},
			{
				to: "tables",
				map: {
					schema: "schemaTo",
					name: "tableTo"
				}
			},
			{
				to: "columns",
				map: {
					schema: "schemaTo",
					table: "tableTo",
					name: { list: "columnsTo" }
				}
			}
		]
	}
});
const createDDL = () => create({
	schemas: { name: "string" },
	tables: {
		schema: "string",
		name: "string"
	},
	columns: {
		schema: "string",
		table: "string",
		name: "string",
		type: "string",
		notNull: "boolean",
		generated: {
			type: ["persisted", "virtual"],
			as: "string"
		},
		identity: {
			increment: "number",
			seed: "number"
		}
	},
	pks: {
		schema: "string",
		table: "string",
		name: "string",
		nameExplicit: "boolean",
		columns: "string[]"
	},
	fks: {
		schema: "string",
		table: "string",
		name: "string",
		columns: "string[]",
		nameExplicit: "boolean",
		schemaTo: "string",
		tableTo: "string",
		columnsTo: "string[]",
		onUpdate: [
			"NO ACTION",
			"CASCADE",
			"SET NULL",
			"SET DEFAULT"
		],
		onDelete: [
			"NO ACTION",
			"CASCADE",
			"SET NULL",
			"SET DEFAULT"
		]
	},
	indexes: {
		schema: "string",
		table: "string",
		name: "string",
		columns: [{
			value: "string",
			isExpression: "boolean"
		}],
		isUnique: "boolean",
		where: "string?"
	},
	uniques: {
		schema: "string",
		table: "string",
		name: "string",
		nameExplicit: "boolean",
		columns: "string[]"
	},
	checks: {
		schema: "string",
		table: "string",
		name: "string",
		value: "string"
	},
	defaults: {
		schema: "string",
		table: "string",
		name: "string",
		column: "string",
		nameExplicit: "boolean",
		default: "string?"
	},
	views: {
		schema: "string",
		name: "string",
		definition: "string",
		encryption: "boolean?",
		schemaBinding: "boolean?",
		viewMetadata: "boolean?",
		checkOption: "boolean?"
	}
}, {
	identity: mssqlIdentity,
	edges: {
		tables: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		views: [{
			to: "schemas",
			map: { name: "schema" }
		}],
		columns: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}],
		checks: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}],
		pks: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: { list: "columns" }
			}
		}],
		uniques: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: { list: "columns" }
			}
		}],
		indexes: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: {
					list: "columns",
					pick: "value",
					skipWhen: "isExpression"
				}
			}
		}],
		defaults: [{
			to: "tables",
			map: {
				schema: "schema",
				name: "table"
			}
		}, {
			to: "columns",
			map: {
				schema: "schema",
				table: "table",
				name: "column"
			}
		}],
		fks: [
			{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			},
			{
				to: "columns",
				map: {
					schema: "schema",
					table: "table",
					name: { list: "columns" }
				}
			},
			{
				to: "tables",
				map: {
					schema: "schemaTo",
					name: "tableTo"
				}
			},
			{
				to: "columns",
				map: {
					schema: "schemaTo",
					table: "tableTo",
					name: { list: "columnsTo" }
				}
			}
		]
	}
});
const fullTableFromDDL = (table, ddl) => {
	const filter = {
		schema: table.schema,
		table: table.name
	};
	const columns = ddl.columns.list(filter);
	const pk = ddl.pks.one(filter);
	const fks = ddl.fks.list(filter);
	const uniques = ddl.uniques.list(filter);
	const checks = ddl.checks.list(filter);
	const indexes = ddl.indexes.list(filter);
	const defaults = ddl.defaults.list(filter);
	return {
		...table,
		columns,
		pk,
		fks,
		uniques,
		checks,
		indexes,
		defaults
	};
};
const interimToDDL = (interim) => {
	const errors = [];
	const ddl = createDDL();
	for (const it of interim.schemas) if (ddl.schemas.push(it).status === "CONFLICT") errors.push({
		type: "schema_duplicate",
		name: it.name
	});
	for (const table of interim.tables) {
		const res = ddl.tables.push(table);
		if (res.status === "CONFLICT") errors.push({
			type: "table_duplicate",
			name: table.name,
			schema: res.data.schema
		});
	}
	for (const column of interim.columns) {
		const { isPK: _1, isUnique: _2, pkName: _3, uniqueName: _4, ...rest } = column;
		const res = ddl.columns.push(rest);
		if (res.status === "CONFLICT") errors.push({
			type: "column_duplicate",
			table: column.table,
			name: column.name,
			schema: res.data.schema
		});
	}
	for (const index of interim.indexes) {
		if (ddl.indexes.push(index).status === "CONFLICT") errors.push({
			type: "index_duplicate",
			schema: index.schema,
			table: index.table,
			name: index.name
		});
		ddl.indexes.push(index);
	}
	for (const unique of interim.uniques) {
		if (ddl.uniques.one({
			schema: unique.schema,
			name: unique.name
		})) errors.push({
			type: "constraint_duplicate",
			schema: unique.schema,
			table: unique.table,
			name: unique.name
		});
		ddl.uniques.push(unique);
	}
	for (const fk of interim.fks) {
		if (ddl.fks.one({
			schema: fk.schema,
			name: fk.name
		})) errors.push({
			type: "constraint_duplicate",
			name: fk.name,
			table: fk.table,
			schema: fk.schema
		});
		ddl.fks.push(fk);
	}
	for (const pk of interim.pks) {
		if (ddl.pks.one({
			schema: pk.schema,
			name: pk.name
		})) errors.push({
			type: "constraint_duplicate",
			name: pk.name,
			table: pk.table,
			schema: pk.schema
		});
		ddl.pks.push(pk);
	}
	for (const column of interim.columns.filter((it) => it.isPK)) {
		const name = column.pkName !== null ? column.pkName : defaultNameForPK(column.table);
		if (ddl.pks.one({
			schema: column.schema,
			table: column.table,
			name
		}) !== null) continue;
		ddl.pks.push({
			table: column.table,
			name,
			nameExplicit: column.pkName !== null,
			columns: [column.name],
			schema: column.schema
		});
	}
	for (const column of interim.columns.filter((it) => it.isUnique)) {
		const name = column.uniqueName !== null ? column.uniqueName : defaultNameForUnique(column.table, [column.name]);
		if (ddl.uniques.one({
			schema: column.schema,
			table: column.table,
			name
		}) !== null) continue;
		ddl.uniques.push({
			schema: column.schema,
			table: column.table,
			name,
			nameExplicit: column.uniqueName !== null,
			columns: [column.name]
		});
	}
	for (const columnDefault of interim.defaults) if (ddl.defaults.push(columnDefault).status === "CONFLICT") errors.push({
		type: "constraint_duplicate",
		schema: columnDefault.schema,
		table: columnDefault.table,
		name: columnDefault.name
	});
	for (const check of interim.checks) {
		if (ddl.checks.one({
			schema: check.schema,
			name: check.name
		})) errors.push({
			type: "constraint_duplicate",
			schema: check.schema,
			table: check.table,
			name: check.name
		});
		ddl.checks.push(check);
	}
	for (const view of interim.views) if (ddl.views.push(view).status === "CONFLICT") errors.push({
		type: "view_name_duplicate",
		schema: view.schema,
		name: view.name
	});
	return {
		ddl,
		errors
	};
};
//#endregion
export { defaultNameForDefault as a, defaultNameForUnique as c, parseViewMetadataFlag as d, parseViewSQL as f, interimToDDL as i, parseDefault as l, typesCommutative as m, createDDLV1 as n, defaultNameForFK as o, typeFor as p, fullTableFromDDL as r, defaultNameForPK as s, createDDL as t, parseFkAction as u };
