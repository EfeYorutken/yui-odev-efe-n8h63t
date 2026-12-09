
import { N as trimChar, a as parseParams, l as parse, o as unescapeFromSqlDefault, p as assertUnreachable, r as escapeForTsLiteral, s as hash, t as escapeForSqlDefault, u as stringify } from "./grammar-B3vKKcPp.js";
//#region src/dialects/mysql/grammar.ts
const checkNumber = (it) => {
	const check = Number(it);
	if (Number.isNaN(check)) return "NaN";
	if (check >= Number.MIN_SAFE_INTEGER && check <= Number.MAX_SAFE_INTEGER) return "number";
	return "bigint";
};
const escapeBacktickAndInterpolation = (sql) => {
	return sql.replaceAll("`", "\\`").replaceAll("${", "\\${");
};
const IntOps = {
	defaultFromDrizzle: function(value) {
		if (typeof value === "number") return String(value);
		return String(value);
	},
	defaultFromIntrospect: function(value) {
		return value;
	}
};
const Int = {
	is: (type) => /^(?:int)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "int",
	defaultFromDrizzle: IntOps.defaultFromDrizzle,
	defaultFromIntrospect: IntOps.defaultFromIntrospect,
	toTs: (type, value) => {
		const options = type.includes("unsigned") ? { unsigned: true } : void 0;
		const check = Number(value);
		if (Number.isNaN(check)) return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(value)}\``
		};
		return {
			options,
			default: value ?? ""
		};
	}
};
const Boolean = {
	is: (type) => type === "tinyint(1)" || type === "boolean",
	drizzleImport: () => "boolean",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return value === "1" || value === "true" ? "true" : "false";
	},
	toTs: (_, value) => {
		return { default: value ?? "" };
	}
};
const TinyInt = {
	is: (type) => /^(?:tinyint)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "tinyint",
	defaultFromDrizzle: IntOps.defaultFromDrizzle,
	defaultFromIntrospect: IntOps.defaultFromIntrospect,
	toTs: Int.toTs
};
const SmallInt = {
	is: (type) => /^(?:smallint)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "smallint",
	defaultFromDrizzle: IntOps.defaultFromDrizzle,
	defaultFromIntrospect: IntOps.defaultFromIntrospect,
	toTs: Int.toTs
};
const MediumInt = {
	is: (type) => /^(?:mediumint)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "mediumint",
	defaultFromDrizzle: IntOps.defaultFromDrizzle,
	defaultFromIntrospect: IntOps.defaultFromIntrospect,
	toTs: Int.toTs
};
const BigInt = {
	is: (type) => /^(?:bigint)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "bigint",
	defaultFromDrizzle: (value) => {
		if (typeof value === "bigint") return `${value}`;
		if (typeof value === "number") return value.toString();
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = type.includes("unsigned") ? { unsigned: true } : {};
		if (value === null) return {
			options: {
				...options,
				mode: "number"
			},
			default: ""
		};
		const trimmed = trimChar(value, "'");
		const numType = checkNumber(trimmed);
		if (numType === "NaN") return {
			options: {
				...options,
				mode: "number"
			},
			default: `sql\`${escapeBacktickAndInterpolation(value)}\``
		};
		if (numType === "number") return {
			options: {
				...options,
				mode: "number"
			},
			default: trimmed
		};
		if (numType === "bigint") return {
			options: {
				...options,
				mode: "bigint"
			},
			default: `${trimmed}n`
		};
		assertUnreachable(numType);
	}
};
const Serial = {
	is: (type) => /^(?:serial)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "serial",
	defaultFromDrizzle: (_value) => {
		return "";
	},
	defaultFromIntrospect: (value) => value,
	toTs: (_type, _value) => {
		return { default: "" };
	}
};
const Decimal = {
	is: (type) => /^(?:numeric|decimal)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "decimal",
	defaultFromDrizzle: (value) => {
		return `(${String(value)})`;
	},
	defaultFromIntrospect: (value) => value,
	toTs: (type, value) => {
		const options = type.includes("unsigned") || type.includes("UNSIGNED") ? { unsigned: true } : {};
		const [precision, scale] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		if (scale) options["scale"] = Number(scale);
		if (!value) return {
			options,
			default: ""
		};
		const numType = checkNumber(value);
		if (numType === "NaN") return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(value)}\``
		};
		if (numType === "number") return {
			options: {
				...options,
				mode: "number"
			},
			default: value
		};
		if (numType === "bigint") return {
			options: {
				...options,
				mode: "bigint"
			},
			default: `${value}n`
		};
		assertUnreachable(numType);
	}
};
const Real = {
	is: (type) => /^(?:real)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "real",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return trimChar(trimChar(trimChar(value, "("), ")"), "'");
	},
	toTs: (type, value) => {
		const options = type.includes("unsigned") || type.includes("UNSIGNED") ? { unsigned: true } : {};
		const [precision, scale] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		if (scale) options["scale"] = Number(scale);
		if (!value) return {
			options,
			default: ""
		};
		const numType = checkNumber(value);
		if (numType === "NaN") return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(value)}\``
		};
		if (numType === "number") return {
			options,
			default: value
		};
		if (numType === "bigint") return {
			options,
			default: `${value}n`
		};
		assertUnreachable(numType);
	}
};
const Double = {
	is: (type) => /^(?:double)(?:[\s(].*)?$/i.test(type) || /^(?:double precision)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "double",
	defaultFromDrizzle: Real.defaultFromDrizzle,
	defaultFromIntrospect: Real.defaultFromIntrospect,
	toTs: Real.toTs
};
const Float = {
	is: (type) => /^(?:float)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "float",
	defaultFromDrizzle: Real.defaultFromDrizzle,
	defaultFromIntrospect: Real.defaultFromIntrospect,
	toTs: Real.toTs
};
const Char = {
	is: (type) => /^(?:char)(?:[\s(].*)?$/i.test(type) || /^(?:character)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "char",
	defaultFromDrizzle: (value) => {
		return `'${escapeForSqlDefault(String(value))}'`;
	},
	defaultFromIntrospect: (value) => {
		if (value.startsWith("(")) return value;
		const trimmed = trimChar(value, "'");
		return `'${escapeForSqlDefault(trimmed)}'`;
	},
	toTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		if (value.startsWith("(")) return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(value)}\``
		};
		return {
			options,
			default: escapeForTsLiteral(unescapeFromSqlDefault(trimChar(value, "'")))
		};
	}
};
const Varchar = {
	is: (type) => {
		return /^(?:varchar)(?:[\s(].*)?$/i.test(type) || /^(?:nvarchar)(?:[\s(].*)?$/i.test(type) || /^(?:character varying)(?:[\s(].*)?$/i.test(type);
	},
	drizzleImport: () => "varchar",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	toTs: Char.toTs
};
const TinyText = {
	is: (type) => /^\s*tinytext\s*$/i.test(type),
	drizzleImport: () => "tinytext",
	defaultFromDrizzle: (value) => {
		return `('${escapeForSqlDefault(value)}')`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		if (value.startsWith("(") || !value.startsWith("'")) return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(value)}\``
		};
		const trimmed = trimChar(value, "'");
		return {
			options,
			default: value ? escapeForTsLiteral(unescapeFromSqlDefault(trimmed)) : ""
		};
	}
};
const MediumText = {
	is: (type) => /^\s*mediumtext\s*$/i.test(type),
	drizzleImport: () => "mediumtext",
	defaultFromDrizzle: TinyText.defaultFromDrizzle,
	defaultFromIntrospect: TinyText.defaultFromIntrospect,
	toTs: TinyText.toTs
};
const Text = {
	is: (type) => /^\s*text\s*$/i.test(type),
	drizzleImport: () => "text",
	defaultFromDrizzle: TinyText.defaultFromDrizzle,
	defaultFromIntrospect: TinyText.defaultFromIntrospect,
	toTs: TinyText.toTs
};
const LongText = {
	is: (type) => /^\s*longtext\s*$/i.test(type),
	drizzleImport: () => "longtext",
	defaultFromDrizzle: TinyText.defaultFromDrizzle,
	defaultFromIntrospect: TinyText.defaultFromIntrospect,
	toTs: TinyText.toTs
};
const TinyBlob = {
	is: (type) => /^\s*tinyblob\s*$/i.test(type),
	drizzleImport: () => "tinyblob",
	defaultFromDrizzle: (value) => {
		if (typeof Buffer !== "undefined" && typeof Buffer.isBuffer === "function" && Buffer.isBuffer(value)) return `(0x${value.toString("hex").toLowerCase()})`;
		if (Array.isArray(value) || typeof value === "object" || typeof value === "string") return Text.defaultFromDrizzle(value);
		throw new Error("unexpected");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		if (value === null) return { default: "" };
		if (typeof Buffer !== "undefined" && value.startsWith("0x")) return {
			options: { mode: "buffer" },
			default: `Buffer.from("${Buffer.from(value.slice(2, value.length), "hex").toString("utf-8").replaceAll("\\", "\\\\").replace("\"", "\\\"")}")`
		};
		const { default: stringDef } = Text.toTs(type, value);
		return {
			default: stringDef,
			options: { mode: "string" }
		};
	}
};
const MediumBlob = {
	is: (type) => /^\s*mediumblob\s*$/i.test(type),
	drizzleImport: () => "mediumblob",
	defaultFromDrizzle: TinyBlob.defaultFromDrizzle,
	defaultFromIntrospect: TinyBlob.defaultFromIntrospect,
	toTs: TinyBlob.toTs
};
const LongBlob = {
	is: (type) => /^\s*longblob\s*$/i.test(type),
	drizzleImport: () => "longblob",
	defaultFromDrizzle: TinyBlob.defaultFromDrizzle,
	defaultFromIntrospect: TinyBlob.defaultFromIntrospect,
	toTs: TinyBlob.toTs
};
const Blob = {
	is: (type) => /^\s*blob\s*$/i.test(type),
	drizzleImport: () => "blob",
	defaultFromDrizzle: TinyBlob.defaultFromDrizzle,
	defaultFromIntrospect: TinyBlob.defaultFromIntrospect,
	toTs: TinyBlob.toTs
};
const Binary = {
	is: (type) => /^(?:binary)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "binary",
	defaultFromDrizzle: TinyText.defaultFromDrizzle,
	defaultFromIntrospect: (value) => {
		if (value.startsWith("0x")) {
			if (typeof Buffer !== "undefined") return `'${Buffer.from(value.slice(2), "hex").toString("utf-8")}'`;
			const matches = value.slice(2).match(/.{1,2}/g) ?? [];
			const bytes = new Uint8Array(matches.map((b) => parseInt(b, 16)));
			return `'${new TextDecoder().decode(bytes)}'`;
		}
		return value;
	},
	toTs: TinyText.toTs
};
const Varbinary = {
	is: (type) => /^(?:varbinary)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "varbinary",
	defaultFromDrizzle: (value) => {
		if (typeof Buffer !== "undefined") return `(0x${Buffer.from(value).toString("hex").toLowerCase()})`;
		const bytes = new TextEncoder().encode(value);
		return `(0x${Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("")})`;
	},
	defaultFromIntrospect: (value) => value,
	toTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			default: "",
			options
		};
		let trimmed = value.startsWith("(") ? value.substring(1, value.length - 1) : value;
		trimmed = trimChar(value, "'");
		if (trimmed.startsWith("0x")) {
			if (typeof Buffer !== "undefined") trimmed = Buffer.from(trimmed.slice(2), "hex").toString("utf-8");
			else {
				const matches = trimmed.slice(2).match(/.{1,2}/g) ?? [];
				const bytes = new Uint8Array(matches.map((b) => parseInt(b, 16)));
				trimmed = new TextDecoder().decode(bytes);
			}
			return {
				options,
				default: `"${trimmed.replaceAll("\"", "\\\"")}"`
			};
		} else return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(value)}\``
		};
	}
};
const Json = {
	is: (type) => /^\s*json\s*$/i.test(type),
	drizzleImport: () => "json",
	defaultFromDrizzle: (value) => {
		return `('${stringify(value, (key, value) => {
			if (typeof value !== "string") return value;
			return value.replaceAll("'", "''");
		})}')`;
	},
	defaultFromIntrospect: (value) => value,
	toTs: (_, def) => {
		if (!def) return { default: "" };
		const trimmed = trimChar(def, "'");
		try {
			const parsed = parse(trimmed);
			return { default: stringify(parsed, (_, value) => {
				if (typeof value !== "string") return value;
				return value.replaceAll("''", "'");
			}, void 0, true) };
		} catch {}
		return { default: `sql\`${escapeBacktickAndInterpolation(def)}\`` };
	}
};
const Timestamp = {
	is: (type) => /^(?:timestamp)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "timestamp",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `'${value.toISOString().replace("T", " ").slice(0, 23)}'`;
		return `'${value}'`;
	},
	defaultFromIntrospect: (value) => {
		if (!isNaN(Date.parse(value))) return `'${value}'`;
		return value;
	},
	toTs: (type, def) => {
		const options = {};
		const [fsp] = parseParams(type);
		if (fsp) options["fsp"] = Number(fsp);
		if (!def) return {
			options,
			default: ""
		};
		const trimmed = trimChar(def, "'");
		if (trimmed === "now()" || trimmed === "(now())" || trimmed === "(CURRENT_TIMESTAMP)" || trimmed === "CURRENT_TIMESTAMP") return {
			options,
			default: ".defaultNow()"
		};
		if (trimmed.includes("now(") || trimmed.includes("CURRENT_TIMESTAMP(") || isNaN(new Date(trimmed).getTime())) return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(trimmed)}\``
		};
		if (fsp && Number(fsp) > 3) return {
			options,
			default: `sql\`'${escapeBacktickAndInterpolation(trimmed)}'\``
		};
		return {
			options,
			default: `new Date("${trimmed}Z")`
		};
	}
};
const DateTime = {
	is: (type) => /^(?:datetime)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "datetime",
	defaultFromDrizzle: Timestamp.defaultFromDrizzle,
	defaultFromIntrospect: Timestamp.defaultFromIntrospect,
	toTs: (type, def) => {
		const options = {};
		const [fsp] = parseParams(type);
		if (fsp) options["fsp"] = Number(fsp);
		if (!def) return {
			options,
			default: ""
		};
		const trimmed = trimChar(def, "'");
		if (trimmed.includes("now") || trimmed.includes("CURRENT_TIMESTAMP") || isNaN(new Date(trimmed).getTime())) return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(trimmed)}\``
		};
		if (fsp && Number(fsp) > 3) return {
			options,
			default: `sql\`'${escapeBacktickAndInterpolation(trimmed)}'\``
		};
		return {
			options,
			default: `new Date("${trimmed}Z")`
		};
	}
};
const Time = {
	is: (type) => /^(?:time)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "time",
	defaultFromDrizzle: (value) => {
		return `'${String(value)}'`;
	},
	defaultFromIntrospect: (value) => {
		if (!value.startsWith("'")) return `'${value}'`;
		return value;
	},
	toTs: (type, def) => {
		const options = {};
		const [fsp] = parseParams(type);
		if (fsp) options["fsp"] = Number(fsp);
		if (!def) return {
			options,
			default: ""
		};
		return {
			options,
			default: `"${trimChar(def, "'")}"`
		};
	}
};
const Date_ = {
	is: (type) => /^\s*date\s*$/i.test(type),
	drizzleImport: () => "date",
	defaultFromDrizzle: (value) => {
		if (value instanceof Date) return `'${value.toISOString().split("T")[0]}'`;
		return `'${value}'`;
	},
	defaultFromIntrospect: (value) => {
		if (!value.startsWith("'")) return `'${value}'`;
		return value;
	},
	toTs: (type, def) => {
		const options = {};
		const [fsp] = parseParams(type);
		if (fsp) options["fsp"] = Number(fsp);
		if (!def) return {
			options,
			default: ""
		};
		return {
			options,
			default: `new Date("${trimChar(def, "'")}")`
		};
	}
};
const Year = {
	is: (type) => /^\s*year\s*$/i.test(type),
	drizzleImport: () => "year",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, def) => {
		const options = {};
		const [fsp] = parseParams(type);
		if (fsp) options["fsp"] = Number(fsp);
		if (!def) return {
			options,
			default: ""
		};
		if (!/^\d{4}$/.test(def)) return {
			options,
			default: `sql\`${escapeBacktickAndInterpolation(def)}\``
		};
		return {
			options,
			default: `${def}`
		};
	}
};
const Enum = {
	is: (type) => /^(?:enum)(?:[\s(].*)?$/i.test(type),
	drizzleImport: (vendor) => vendor === "mysql" ? "mysqlEnum" : "singlestoreEnum",
	defaultFromDrizzle: (value) => {
		return `'${escapeForSqlDefault(value)}'`;
	},
	defaultFromIntrospect: (value) => {
		return `'${escapeForSqlDefault(value)}'`;
	},
	toTs: (_, def) => {
		if (!def) return { default: "" };
		return { default: escapeForTsLiteral(unescapeFromSqlDefault(trimChar(def, "'"))) };
	}
};
const Custom = {
	is: () => {
		throw Error("Mocked");
	},
	drizzleImport: () => "customType",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, def) => {
		if (!def) return {
			default: "",
			customType: type
		};
		return {
			default: escapeForTsLiteral(unescapeFromSqlDefault(trimChar(def, "'"))),
			customType: type
		};
	}
};
const typeFor = (sqlType) => {
	if (Boolean.is(sqlType)) return Boolean;
	if (TinyInt.is(sqlType)) return TinyInt;
	if (SmallInt.is(sqlType)) return SmallInt;
	if (MediumInt.is(sqlType)) return MediumInt;
	if (Int.is(sqlType)) return Int;
	if (BigInt.is(sqlType)) return BigInt;
	if (Serial.is(sqlType)) return Serial;
	if (Decimal.is(sqlType)) return Decimal;
	if (Real.is(sqlType)) return Real;
	if (Double.is(sqlType)) return Double;
	if (Float.is(sqlType)) return Float;
	if (Char.is(sqlType)) return Char;
	if (Varchar.is(sqlType)) return Varchar;
	if (TinyText.is(sqlType)) return TinyText;
	if (MediumText.is(sqlType)) return MediumText;
	if (Text.is(sqlType)) return Text;
	if (LongText.is(sqlType)) return LongText;
	if (Binary.is(sqlType)) return Binary;
	if (Varbinary.is(sqlType)) return Varbinary;
	if (Json.is(sqlType)) return Json;
	if (Timestamp.is(sqlType)) return Timestamp;
	if (DateTime.is(sqlType)) return DateTime;
	if (Date_.is(sqlType)) return Date_;
	if (Time.is(sqlType)) return Time;
	if (Year.is(sqlType)) return Year;
	if (Enum.is(sqlType)) return Enum;
	if (TinyBlob.is(sqlType)) return TinyBlob;
	if (MediumBlob.is(sqlType)) return MediumBlob;
	if (LongBlob.is(sqlType)) return LongBlob;
	if (Blob.is(sqlType)) return Blob;
	return Custom;
};
const defaultNameForFK = (fk) => {
	const desired = `${fk.table}_${fk.columns.join("_")}_${fk.tableTo}_${fk.columnsTo.join("_")}_fkey`;
	return desired.length > 63 ? fk.table.length < 45 ? `${fk.table}_${hash(desired)}_fkey` : `${hash(desired)}_fkey` : desired;
};
const nameForUnique = (tableName, columns) => {
	return `${columns.join("_")}_unique`;
};
const stripCollation = (defaultValue) => {
	const escaped = "utf8mb4".replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
	const regex = new RegExp(`_${escaped}(?=(?:\\\\['"]|['"]))`, "g");
	return defaultValue.replace(regex, "").replaceAll("\\'", "'").replaceAll("\\\\'", "''");
};
const parseEnum = (it) => {
	return Array.from(it.matchAll(/'((?:[^']|'')*)'/g), (m) => m[1]);
};
const parseDefaultValue = (columnType, value) => {
	if (value === null || typeof value === "undefined") return null;
	value = stripCollation(value);
	const grammarType = typeFor(columnType);
	if (grammarType) return grammarType.defaultFromIntrospect(value);
	console.error(`unknown default: ${columnType} ${value}`);
	return null;
};
const commutativeTypes = [
	["tinyint(1)", "boolean"],
	["binary(1)", "binary"],
	["char(1)", "char"]
];
const commutative = (left, right, mode = "default") => {
	for (const it of commutativeTypes) {
		const leftIn = it.some((x) => x === left);
		const rightIn = it.some((x) => x === right);
		if (leftIn && rightIn) return true;
	}
	const timeDefaultValueRegex = /^\(?(?:now|CURRENT_TIMESTAMP)(?:\((\d*)\))?\)?$/;
	const leftMatch = left.match(timeDefaultValueRegex);
	const rightMatch = right.match(timeDefaultValueRegex);
	if (leftMatch && rightMatch) {
		if ((leftMatch[1] ?? "") === (rightMatch[1] ?? "")) return true;
	}
	if (left.replace(", ", ",") === right.replace(", ", ",")) return true;
	if (mode === "push") {
		if (left === "double" && right === "real") return true;
		if (left.startsWith("double(") && right.startsWith("real(") && right.replace("real", "double") === left) return true;
		if (left.startsWith("real(") && right.startsWith("double(") && right.replace("double", "real") === left) return true;
		if (left.replace(",0)", ")") === right.replace(",0)", ")")) return true;
	}
	if (left.startsWith("float(") && right === "float" || right.startsWith("float(") && left === "float") return true;
	return false;
};
const commutativeCharSetAndCollation = [
	{
		collation: "armscii8_bin",
		charSet: "armscii8",
		isDefault: false
	},
	{
		collation: "armscii8_general_ci",
		charSet: "armscii8",
		isDefault: true
	},
	{
		collation: "ascii_bin",
		charSet: "ascii",
		isDefault: false
	},
	{
		collation: "ascii_general_ci",
		charSet: "ascii",
		isDefault: true
	},
	{
		collation: "big5_bin",
		charSet: "big5",
		isDefault: false
	},
	{
		collation: "big5_chinese_ci",
		charSet: "big5",
		isDefault: true
	},
	{
		collation: "binary",
		charSet: "binary",
		isDefault: true
	},
	{
		collation: "cp1250_bin",
		charSet: "cp1250",
		isDefault: false
	},
	{
		collation: "cp1250_croatian_ci",
		charSet: "cp1250",
		isDefault: false
	},
	{
		collation: "cp1250_czech_cs",
		charSet: "cp1250",
		isDefault: false
	},
	{
		collation: "cp1250_general_ci",
		charSet: "cp1250",
		isDefault: true
	},
	{
		collation: "cp1250_polish_ci",
		charSet: "cp1250",
		isDefault: false
	},
	{
		collation: "cp1251_bin",
		charSet: "cp1251",
		isDefault: false
	},
	{
		collation: "cp1251_bulgarian_ci",
		charSet: "cp1251",
		isDefault: false
	},
	{
		collation: "cp1251_general_ci",
		charSet: "cp1251",
		isDefault: true
	},
	{
		collation: "cp1251_general_cs",
		charSet: "cp1251",
		isDefault: false
	},
	{
		collation: "cp1251_ukrainian_ci",
		charSet: "cp1251",
		isDefault: false
	},
	{
		collation: "cp1256_bin",
		charSet: "cp1256",
		isDefault: false
	},
	{
		collation: "cp1256_general_ci",
		charSet: "cp1256",
		isDefault: true
	},
	{
		collation: "cp1257_bin",
		charSet: "cp1257",
		isDefault: false
	},
	{
		collation: "cp1257_general_ci",
		charSet: "cp1257",
		isDefault: true
	},
	{
		collation: "cp1257_lithuanian_ci",
		charSet: "cp1257",
		isDefault: false
	},
	{
		collation: "cp850_bin",
		charSet: "cp850",
		isDefault: false
	},
	{
		collation: "cp850_general_ci",
		charSet: "cp850",
		isDefault: true
	},
	{
		collation: "cp852_bin",
		charSet: "cp852",
		isDefault: false
	},
	{
		collation: "cp852_general_ci",
		charSet: "cp852",
		isDefault: true
	},
	{
		collation: "cp866_bin",
		charSet: "cp866",
		isDefault: false
	},
	{
		collation: "cp866_general_ci",
		charSet: "cp866",
		isDefault: true
	},
	{
		collation: "cp932_bin",
		charSet: "cp932",
		isDefault: false
	},
	{
		collation: "cp932_japanese_ci",
		charSet: "cp932",
		isDefault: true
	},
	{
		collation: "dec8_bin",
		charSet: "dec8",
		isDefault: false
	},
	{
		collation: "dec8_swedish_ci",
		charSet: "dec8",
		isDefault: true
	},
	{
		collation: "eucjpms_bin",
		charSet: "eucjpms",
		isDefault: false
	},
	{
		collation: "eucjpms_japanese_ci",
		charSet: "eucjpms",
		isDefault: true
	},
	{
		collation: "euckr_bin",
		charSet: "euckr",
		isDefault: false
	},
	{
		collation: "euckr_korean_ci",
		charSet: "euckr",
		isDefault: true
	},
	{
		collation: "gb18030_bin",
		charSet: "gb18030",
		isDefault: false
	},
	{
		collation: "gb18030_chinese_ci",
		charSet: "gb18030",
		isDefault: true
	},
	{
		collation: "gb18030_unicode_520_ci",
		charSet: "gb18030",
		isDefault: false
	},
	{
		collation: "gb2312_bin",
		charSet: "gb2312",
		isDefault: false
	},
	{
		collation: "gb2312_chinese_ci",
		charSet: "gb2312",
		isDefault: true
	},
	{
		collation: "gbk_bin",
		charSet: "gbk",
		isDefault: false
	},
	{
		collation: "gbk_chinese_ci",
		charSet: "gbk",
		isDefault: true
	},
	{
		collation: "geostd8_bin",
		charSet: "geostd8",
		isDefault: false
	},
	{
		collation: "geostd8_general_ci",
		charSet: "geostd8",
		isDefault: true
	},
	{
		collation: "greek_bin",
		charSet: "greek",
		isDefault: false
	},
	{
		collation: "greek_general_ci",
		charSet: "greek",
		isDefault: true
	},
	{
		collation: "hebrew_bin",
		charSet: "hebrew",
		isDefault: false
	},
	{
		collation: "hebrew_general_ci",
		charSet: "hebrew",
		isDefault: true
	},
	{
		collation: "hp8_bin",
		charSet: "hp8",
		isDefault: false
	},
	{
		collation: "hp8_english_ci",
		charSet: "hp8",
		isDefault: true
	},
	{
		collation: "keybcs2_bin",
		charSet: "keybcs2",
		isDefault: false
	},
	{
		collation: "keybcs2_general_ci",
		charSet: "keybcs2",
		isDefault: true
	},
	{
		collation: "koi8r_bin",
		charSet: "koi8r",
		isDefault: false
	},
	{
		collation: "koi8r_general_ci",
		charSet: "koi8r",
		isDefault: true
	},
	{
		collation: "koi8u_bin",
		charSet: "koi8u",
		isDefault: false
	},
	{
		collation: "koi8u_general_ci",
		charSet: "koi8u",
		isDefault: true
	},
	{
		collation: "latin1_bin",
		charSet: "latin1",
		isDefault: false
	},
	{
		collation: "latin1_danish_ci",
		charSet: "latin1",
		isDefault: false
	},
	{
		collation: "latin1_general_ci",
		charSet: "latin1",
		isDefault: false
	},
	{
		collation: "latin1_general_cs",
		charSet: "latin1",
		isDefault: false
	},
	{
		collation: "latin1_german1_ci",
		charSet: "latin1",
		isDefault: false
	},
	{
		collation: "latin1_german2_ci",
		charSet: "latin1",
		isDefault: false
	},
	{
		collation: "latin1_spanish_ci",
		charSet: "latin1",
		isDefault: false
	},
	{
		collation: "latin1_swedish_ci",
		charSet: "latin1",
		isDefault: true
	},
	{
		collation: "latin2_bin",
		charSet: "latin2",
		isDefault: false
	},
	{
		collation: "latin2_croatian_ci",
		charSet: "latin2",
		isDefault: false
	},
	{
		collation: "latin2_czech_cs",
		charSet: "latin2",
		isDefault: false
	},
	{
		collation: "latin2_general_ci",
		charSet: "latin2",
		isDefault: true
	},
	{
		collation: "latin2_hungarian_ci",
		charSet: "latin2",
		isDefault: false
	},
	{
		collation: "latin5_bin",
		charSet: "latin5",
		isDefault: false
	},
	{
		collation: "latin5_turkish_ci",
		charSet: "latin5",
		isDefault: true
	},
	{
		collation: "latin7_bin",
		charSet: "latin7",
		isDefault: false
	},
	{
		collation: "latin7_estonian_cs",
		charSet: "latin7",
		isDefault: false
	},
	{
		collation: "latin7_general_ci",
		charSet: "latin7",
		isDefault: true
	},
	{
		collation: "latin7_general_cs",
		charSet: "latin7",
		isDefault: false
	},
	{
		collation: "macce_bin",
		charSet: "macce",
		isDefault: false
	},
	{
		collation: "macce_general_ci",
		charSet: "macce",
		isDefault: true
	},
	{
		collation: "macroman_bin",
		charSet: "macroman",
		isDefault: false
	},
	{
		collation: "macroman_general_ci",
		charSet: "macroman",
		isDefault: true
	},
	{
		collation: "sjis_bin",
		charSet: "sjis",
		isDefault: false
	},
	{
		collation: "sjis_japanese_ci",
		charSet: "sjis",
		isDefault: true
	},
	{
		collation: "swe7_bin",
		charSet: "swe7",
		isDefault: false
	},
	{
		collation: "swe7_swedish_ci",
		charSet: "swe7",
		isDefault: true
	},
	{
		collation: "tis620_bin",
		charSet: "tis620",
		isDefault: false
	},
	{
		collation: "tis620_thai_ci",
		charSet: "tis620",
		isDefault: true
	},
	{
		collation: "ucs2_bin",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_croatian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_czech_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_danish_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_esperanto_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_estonian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_general_ci",
		charSet: "ucs2",
		isDefault: true
	},
	{
		collation: "ucs2_general_mysql500_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_german2_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_hungarian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_icelandic_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_latvian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_lithuanian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_persian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_polish_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_romanian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_roman_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_sinhala_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_slovak_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_slovenian_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_spanish2_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_spanish_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_swedish_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_turkish_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_unicode_520_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_unicode_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ucs2_vietnamese_ci",
		charSet: "ucs2",
		isDefault: false
	},
	{
		collation: "ujis_bin",
		charSet: "ujis",
		isDefault: false
	},
	{
		collation: "ujis_japanese_ci",
		charSet: "ujis",
		isDefault: true
	},
	{
		collation: "utf16_bin",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_croatian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_czech_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_danish_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_esperanto_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_estonian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_general_ci",
		charSet: "utf16",
		isDefault: true
	},
	{
		collation: "utf16_german2_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_hungarian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_icelandic_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_latvian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_lithuanian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_persian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_polish_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_romanian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_roman_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_sinhala_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_slovak_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_slovenian_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_spanish2_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_spanish_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_swedish_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_turkish_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_unicode_520_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_unicode_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16_vietnamese_ci",
		charSet: "utf16",
		isDefault: false
	},
	{
		collation: "utf16le_bin",
		charSet: "utf16le",
		isDefault: false
	},
	{
		collation: "utf16le_general_ci",
		charSet: "utf16le",
		isDefault: true
	},
	{
		collation: "utf32_bin",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_croatian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_czech_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_danish_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_esperanto_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_estonian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_general_ci",
		charSet: "utf32",
		isDefault: true
	},
	{
		collation: "utf32_german2_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_hungarian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_icelandic_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_latvian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_lithuanian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_persian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_polish_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_romanian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_roman_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_sinhala_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_slovak_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_slovenian_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_spanish2_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_spanish_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_swedish_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_turkish_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_unicode_520_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_unicode_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf32_vietnamese_ci",
		charSet: "utf32",
		isDefault: false
	},
	{
		collation: "utf8mb3_bin",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_croatian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_czech_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_danish_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_esperanto_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_estonian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_general_ci",
		charSet: "utf8mb3",
		isDefault: true
	},
	{
		collation: "utf8mb3_general_mysql500_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_german2_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_hungarian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_icelandic_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_latvian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_lithuanian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_persian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_polish_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_romanian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_roman_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_sinhala_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_slovak_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_slovenian_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_spanish2_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_spanish_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_swedish_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_tolower_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_turkish_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_unicode_520_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_unicode_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb3_vietnamese_ci",
		charSet: "utf8mb3",
		isDefault: false
	},
	{
		collation: "utf8mb4_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: true
	},
	{
		collation: "utf8mb4_0900_as_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_0900_bin",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_bg_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_bg_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_bin",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_bs_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_bs_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_croatian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_cs_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_cs_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_czech_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_danish_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_da_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_da_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_de_pb_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_de_pb_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_eo_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_eo_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_esperanto_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_estonian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_es_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_es_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_es_trad_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_es_trad_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_et_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_et_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_general_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_german2_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_gl_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_gl_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_hr_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_hr_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_hungarian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_hu_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_hu_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_icelandic_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_is_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_is_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_ja_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_ja_0900_as_cs_ks",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_latvian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_la_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_la_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_lithuanian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_lt_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_lt_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_lv_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_lv_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_mn_cyrl_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_mn_cyrl_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_nb_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_nb_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_nn_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_nn_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_persian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_pl_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_pl_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_polish_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_romanian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_roman_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_ro_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_ro_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_ru_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_ru_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sinhala_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sk_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sk_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_slovak_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_slovenian_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sl_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sl_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_spanish2_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_spanish_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sr_latn_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sr_latn_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sv_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_sv_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_swedish_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_tr_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_tr_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_turkish_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_unicode_520_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_unicode_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_vietnamese_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_vi_0900_ai_ci",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_vi_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	},
	{
		collation: "utf8mb4_zh_0900_as_cs",
		charSet: "utf8mb4",
		isDefault: false
	}
];
const charSetAndCollationCommutative = (left, right) => {
	if (!left.charSet && !left.collation && !right.charSet && !right.collation) return true;
	const normalize = (input) => {
		let { charSet, collation } = input;
		if (!charSet && collation) {
			const match = commutativeCharSetAndCollation.find((x) => x.collation === collation);
			if (!match) return null;
			charSet = match.charSet;
		}
		if (charSet && !collation) {
			const match = commutativeCharSetAndCollation.find((x) => x.charSet === charSet && x.isDefault);
			if (!match) return null;
			collation = match.collation;
		}
		if (charSet && collation) {
			if (!commutativeCharSetAndCollation.find((x) => x.charSet === charSet && x.collation === collation)) return null;
		}
		return {
			charSet,
			collation
		};
	};
	const leftNorm = normalize(left);
	const rightNorm = normalize(right);
	if (!leftNorm || !rightNorm) return false;
	return leftNorm.charSet === rightNorm.charSet && leftNorm.collation === rightNorm.collation;
};
//#endregion
export { commutative as a, nameForUnique as c, typeFor as d, charSetAndCollationCommutative as i, parseDefaultValue as l, Enum as n, defaultNameForFK as o, Varbinary as r, escapeBacktickAndInterpolation as s, Binary as t, parseEnum as u };
