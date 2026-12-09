
import { N as trimChar, l as parse, n as escapeForSqlTemplate, p as assertUnreachable, r as escapeForTsLiteral, u as stringify } from "./grammar-B3vKKcPp.js";
//#region src/dialects/sqlite/grammar.ts
const viewAsStatementRegex = new RegExp(`\\bAS\\b\\s+(WITH.+|SELECT.+)$`, "is");
const isNonConstantDefault = (def) => {
	if (!def) return false;
	let it = def.trim();
	while (it.startsWith("(") && it.endsWith(")")) it = it.slice(1, -1).trim();
	return !/^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[+-]?0x[0-9a-f]+|'(?:[^']|'')*'|x'[0-9a-f]*'|null|true|false)$/i.test(it);
};
/**
* Removes SQL comments (line comments and block comments) from a DDL string so
* parsers don't pick up commented-out constraints.
* String literals (single/double quotes, backticks, `[...]`) are preserved untouched.
*/
const stripSqlComments = (sql) => {
	let result = "";
	let i = 0;
	const len = sql.length;
	while (i < len) {
		const char = sql[i];
		if (char === "'" || char === "\"" || char === "`" || char === "[") {
			const close = char === "[" ? "]" : char;
			result += char;
			i++;
			while (i < len) {
				result += sql[i];
				if (sql[i] === close) {
					if (close !== "]" && sql[i + 1] === close) {
						result += sql[i + 1];
						i += 2;
						continue;
					}
					i++;
					break;
				}
				i++;
			}
			continue;
		}
		if (char === "-" && sql[i + 1] === "-") {
			while (i < len && sql[i] !== "\n") i++;
			continue;
		}
		if (char === "/" && sql[i + 1] === "*") {
			i += 2;
			while (i < len && !(sql[i] === "*" && sql[i + 1] === "/")) i++;
			i += 2;
			continue;
		}
		result += char;
		i++;
	}
	return result;
};
const nameForForeignKey = (fk) => {
	return `fk_${fk.table}_${fk.columns.join("_")}_${fk.tableTo}_${fk.columnsTo.join("_")}_fk`;
};
const nameForUnique = (table, columns) => {
	return `${table}_${columns.join("_")}_unique`;
};
const nameForPk = (table) => {
	return `${table}_pk`;
};
const intAffinities = [
	"int",
	"integer",
	"tiniint",
	"smallint",
	"mediumint",
	"bigint",
	"unsigned big int",
	"int2",
	"int8"
];
const Int = {
	is(type) {
		return intAffinities.indexOf(type.toLowerCase()) >= 0;
	},
	drizzleImport: () => "integer",
	defaultFromDrizzle: (value, mode) => {
		if (typeof value === "bigint") return `'${value.toString()}'`;
		if (value instanceof Date) return (mode === "timestamp" ? value.getTime() / 1e3 : value.getTime()).toFixed(0);
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		const it = trimChar(value, "'");
		const check = Number(it);
		if (Number.isNaN(check)) return value;
		if (check >= Number.MIN_SAFE_INTEGER && check <= Number.MAX_SAFE_INTEGER) return it;
		return it;
	},
	toTs: (value) => {
		if (!value) return "";
		if (value === "true" || value === "false") return {
			def: value,
			options: { mode: "boolean" }
		};
		const check = Number(value);
		if (Number.isNaN(check)) return `sql\`${escapeForSqlTemplate(value)}\``;
		if (check >= Number.MIN_SAFE_INTEGER && check <= Number.MAX_SAFE_INTEGER) return value;
		return `${value}n`;
	}
};
const realAffinities = [
	"real",
	"double",
	"double precision",
	"float"
];
const Real = {
	is: function(type) {
		return realAffinities.indexOf(type.toLowerCase()) >= 0;
	},
	drizzleImport: function() {
		return "real";
	},
	defaultFromDrizzle: function(value) {
		return String(value);
	},
	defaultFromIntrospect: function(value) {
		return value;
	},
	toTs: function(value) {
		if (!value) return "";
		const check = Number(value);
		if (Number.isNaN(check)) return `sql\`${value}\``;
		return value;
	}
};
const numericAffinities = [
	"numeric",
	"decimal",
	"boolean",
	"date",
	"datetime"
];
const Numeric = {
	is: function(type) {
		const lowered = type.toLowerCase();
		return numericAffinities.indexOf(lowered) >= 0 || lowered.startsWith("numeric(") || lowered.startsWith("decimal(");
	},
	drizzleImport: function() {
		return "numeric";
	},
	defaultFromDrizzle: function(value, _mode) {
		if (typeof value === "string") return `'${value}'`;
		if (typeof value === "bigint") return `'${value.toString()}'`;
		if (typeof value === "number") return `${value.toString()}`;
		throw new Error(`unexpected: ${value} ${typeof value}`);
	},
	defaultFromIntrospect: function(value, type) {
		const lowered = type.toLowerCase();
		if (lowered.startsWith("boolean") || lowered.startsWith("numeric")) return value.toLowerCase() === "true" ? "1" : value.toLowerCase() === "false" ? "0" : value;
		return value;
	},
	toTs: function(value) {
		if (!value) return "";
		const check = Number(value);
		if (Number.isNaN(check)) return { def: `sql\`${value}\`` };
		if (check >= Number.MIN_SAFE_INTEGER && check <= Number.MAX_SAFE_INTEGER) return {
			def: value,
			options: { mode: "number" }
		};
		return {
			def: `${value}n`,
			options: { mode: "bigint" }
		};
	}
};
const textAffinities = [
	"text",
	"character",
	"varchar",
	"varying character",
	"nchar",
	"native character",
	"nvarchar",
	"clob"
];
const Text = {
	is: function(type) {
		const lowered = type.toLowerCase();
		return textAffinities.indexOf(lowered) >= 0 || lowered.startsWith("text(") || lowered.startsWith("character(") || lowered.startsWith("varchar(") || lowered.startsWith("varying character(") || lowered.startsWith("nchar(") || lowered.startsWith("native character(") || lowered.startsWith("nvarchar(") || lowered.startsWith("clob(");
	},
	drizzleImport: function() {
		return "text";
	},
	defaultFromDrizzle: function(value, _mode) {
		let result;
		if (typeof value === "string") result = value.replaceAll("\\", "\\\\").replaceAll("'", "''");
		else if (typeof value === "object" || Array.isArray(value)) result = stringify(value, (_, value) => {
			if (typeof value !== "string") return value;
			return value.replaceAll("'", "''");
		});
		else throw new Error(`unexpected default: ${value}`);
		return `'${result}'`;
	},
	defaultFromIntrospect: function(value) {
		return value;
	},
	toTs: function(value) {
		if (value === null) return "";
		if (!value.startsWith("'")) return `sql\`${escapeForSqlTemplate(value)}\``;
		try {
			const parsed = parse(trimChar(value, "'"), (_, v) => {
				if (typeof v === "string") return v.replaceAll("''", "'");
				return v;
			});
			return {
				def: stringify(parsed, void 0, void 0, true),
				options: { mode: "json" }
			};
		} catch {}
		return `"${trimChar(value, "'").replaceAll("''", "'").replaceAll("\"", "\\\"")}"`;
	}
};
const Blob = {
	is: function(type) {
		const lowered = type.toLowerCase();
		return lowered === "blob" || lowered.startsWith("blob");
	},
	drizzleImport: function() {
		return "blob";
	},
	defaultFromDrizzle: function(value) {
		if (typeof value === "bigint") return `'${value.toString()}'`;
		if (typeof Buffer !== "undefined" && typeof Buffer.isBuffer === "function" && Buffer.isBuffer(value)) return `X'${value.toString("hex").toUpperCase()}'`;
		if (Array.isArray(value) || typeof value === "object") return Text.defaultFromDrizzle(value);
		throw new Error("unexpected");
	},
	defaultFromIntrospect: function(value) {
		return value;
	},
	toTs: function(value, type) {
		if (value === null) return "";
		if (typeof Buffer !== "undefined" && value.startsWith("X'")) return `Buffer.from("${Buffer.from(value.slice(2, value.length - 1), "hex").toString("utf-8").replaceAll("\\", "\\\\").replaceAll("\"", "\\\"")}")`;
		try {
			const trimmed = trimChar(value, "'");
			const num = Number(trimmed);
			if (!Number.isNaN(num)) {
				if (num >= Number.MIN_SAFE_INTEGER && num <= Number.MAX_SAFE_INTEGER) return String(num);
				else return `${trimmed}n`;
			}
		} catch {}
		return Text.toTs(value, type);
	}
};
const Custom = {
	is: (_type) => {
		throw Error("Mocked");
	},
	drizzleImport: () => "customType",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	toTs: function(value, type) {
		if (!value) return {
			def: "",
			customType: type
		};
		return {
			def: escapeForTsLiteral(value),
			customType: type
		};
	}
};
const typeFor = (sqlType) => {
	if (Int.is(sqlType)) return Int;
	if (Real.is(sqlType)) return Real;
	if (Numeric.is(sqlType)) return Numeric;
	if (Text.is(sqlType)) return Text;
	if (Blob.is(sqlType)) return Blob;
	return Custom;
};
function sqlTypeFrom(sqlType) {
	const lowered = sqlType.toLowerCase();
	if ([
		"int",
		"tinyint",
		"smallint",
		"mediumint",
		"bigint",
		"unsigned big int"
	].some((it) => lowered.startsWith(it))) return "integer";
	if ([
		"character",
		"varchar",
		"varying character",
		"national varying character",
		"nchar",
		"native character",
		"nvarchar",
		"text",
		"clob"
	].some((it) => lowered.startsWith(it))) {
		const match = lowered.match(/\d+/);
		if (match) return `text(${match[0]})`;
		return "text";
	}
	if (lowered.startsWith("blob")) return "blob";
	if ([
		"real",
		"double",
		"double precision",
		"float"
	].some((it) => lowered.startsWith(it))) return "real";
	if ([
		"numeric",
		"decimal",
		"boolean",
		"date",
		"datetime"
	].some((it) => lowered.startsWith(it))) return "numeric";
	return sqlType;
}
const parseDefault = (type, it) => {
	if (it === null) return null;
	const grammarType = typeFor(type);
	if (grammarType) return grammarType.defaultFromIntrospect(it, type);
	const trimmed = trimChar(it, "'");
	if (/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(trimmed)) {
		const n = Number(it);
		if (n >= Number.MIN_SAFE_INTEGER && n <= Number.MAX_SAFE_INTEGER) return trimmed;
		return `'${trimmed}'`;
	}
	if ([
		"CURRENT_TIME",
		"CURRENT_DATE",
		"CURRENT_TIMESTAMP"
	].includes(it)) return `(${it})`;
	return `(${it})`;
};
const parseViewSQL = (sql) => {
	const match = sql.match(viewAsStatementRegex);
	return match ? match[1] : null;
};
function extractGeneratedColumns(rawInput) {
	const input = stripSqlComments(rawInput);
	const columns = {};
	const regex = /["'`[]?(\w+)["'`\]]?\s+(\w+)\s+GENERATED\s+ALWAYS\s+AS\s*\(/gi;
	let match;
	while ((match = regex.exec(input)) !== null) {
		const columnName = match[1];
		let startIndex = regex.lastIndex - 1;
		let depth = 1;
		let endIndex = startIndex + 1;
		while (endIndex < input.length && depth > 0) {
			const char = input[endIndex];
			if (char === "(") depth++;
			else if (char === ")") depth--;
			endIndex++;
		}
		const expression = input.slice(startIndex, endIndex).trim();
		const typeMatch = input.slice(endIndex).match(/\b(STORED|VIRTUAL)\b/i);
		columns[columnName] = {
			as: expression,
			type: typeMatch ? typeMatch[1].toLowerCase() : "virtual"
		};
	}
	return columns;
}
/**
* Parses `CREATE [UNIQUE] INDEX [name] ON [table] (<columns>) [WHERE <predicate>]`.
* `pragma_index_info` reports NULL as a name of an expression column, so the ddl
* is the only source of the expression itself
*/
function parseSqliteIndex(rawSql) {
	const sql = stripSqlComments(rawSql).replace(/(\r\n|\n|\r)/gm, " ");
	const result = {
		columns: [],
		where: null
	};
	let started = false;
	let depth = 0;
	let quote = null;
	let column = "";
	let i = 0;
	const push = () => {
		const trimmed = column.trim();
		if (trimmed) result.columns.push(trimmed);
		column = "";
	};
	for (; i < sql.length; i++) {
		const char = sql[i];
		if (quote) {
			if (started) column += char;
			if (char !== quote) continue;
			if (quote !== "]" && sql[i + 1] === quote) {
				if (started) column += sql[i + 1];
				i += 1;
				continue;
			}
			quote = null;
			continue;
		}
		if (char === "'" || char === "\"" || char === "`" || char === "[") {
			quote = char === "[" ? "]" : char;
			if (started) column += char;
			continue;
		}
		if (char === "(") {
			depth += 1;
			if (started) column += char;
			started = true;
			continue;
		}
		if (char === ")") {
			depth -= 1;
			if (depth === 0) {
				push();
				break;
			}
			column += char;
			continue;
		}
		if (char === "," && depth === 1) {
			push();
			continue;
		}
		if (started) column += char;
	}
	if (!started) return result;
	const where = sql.slice(i + 1).match(/^\s*WHERE\s+([\s\S]+?)\s*;?\s*$/i);
	result.where = where ? where[1] : null;
	return result;
}
/**
* Tells whether a key part of an index ddl is a plain reference to `column`, `\`code\``, `[code]`,
* `"code"` and `code` all reference the same column, while `code DESC` or `lower(code)` do not
*/
const isColumnRef = (keyPart, column) => {
	return keyPart.replace(/^(?:\[|`|")/, "").replace(/(?:\]|`|")$/, "").toLowerCase() === column.toLowerCase();
};
/**
* Parses a SQLite DDL string to find primary key and unique constraints
* Handles quoted with [], ``, "", or no quotes
*/
function parseSqliteDdl(rawDdl) {
	const ddl = stripSqlComments(rawDdl);
	const result = {
		pk: {
			name: null,
			columns: []
		},
		uniques: [],
		checks: []
	};
	const cleanIdentifier = (identifier) => {
		return identifier.trim().replace(/^(?:\[|`|")/, "").replace(/(?:\]|`|")$/, "");
	};
	const parseColumns = (columnsStr) => {
		return columnsStr.split(",").map((c) => cleanIdentifier(c));
	};
	const bodyMatch = ddl.replace(/(\r\n|\n|\r)/gm, " ").replace(/\s+/g, " ").match(/CREATE\s+TABLE.*?\((.*)\)/i);
	if (!bodyMatch) return result;
	let tableBody = bodyMatch[1];
	const ident = "(?:\\[[^\\]]+\\]|`[^`]+`|\"[^\"]+\"|[\\w_]+)";
	const checkRegex = new RegExp(`(?:CONSTRAINT\\s+(${ident})\\s+)?CHECK\\s*\\(((?:[^()]|\\((?:[^()]|\\([^()]*\\))*\\))*)\\)`, "gi");
	tableBody = tableBody.replace(checkRegex, (_match, name, value) => {
		result.checks.push({
			name: name ? cleanIdentifier(name) : null,
			value: value.trim()
		});
		return "";
	});
	const uniqueConstraintRegex = new RegExp(`CONSTRAINT\\s+(${ident})\\s+UNIQUE\\s*\\(([^)]+)\\)`, "gi");
	tableBody = tableBody.replace(uniqueConstraintRegex, (match, name, columns) => {
		result.uniques.push({
			name: cleanIdentifier(name),
			columns: parseColumns(columns)
		});
		return "";
	});
	const pkConstraintRegex = new RegExp(`CONSTRAINT\\s+(${ident})\\s+PRIMARY\\s+KEY\\s*\\(([^)]+)\\)`, "i");
	tableBody = tableBody.replace(pkConstraintRegex, (match, name, columns) => {
		result.pk = {
			name: cleanIdentifier(name),
			columns: parseColumns(columns)
		};
		return "";
	});
	const definitions = tableBody.split(",").filter((def) => def.trim() !== "");
	const inlineConstraintNameRegex = new RegExp(`CONSTRAINT\\s+(${ident})`, "i");
	for (const def of definitions) {
		const trimmedDef = def.trim();
		const inlinePkRegex = new RegExp(`^(${ident})\\s+.*\\bPRIMARY\\s+KEY\\b`, "i");
		const pkMatch = trimmedDef.match(inlinePkRegex);
		if (pkMatch) {
			const pkColumn = cleanIdentifier(pkMatch[1]);
			const pkNameMatch = trimmedDef.match(inlineConstraintNameRegex);
			result.pk = {
				name: pkNameMatch ? cleanIdentifier(pkNameMatch[1]) : null,
				columns: [pkColumn]
			};
		}
		const inlineUniqueRegex = new RegExp(`^(${ident})\\s+.*\\bUNIQUE\\b`, "i");
		const uniqueMatch = trimmedDef.match(inlineUniqueRegex);
		if (uniqueMatch) {
			const uqColumn = cleanIdentifier(uniqueMatch[1]);
			const alreadyExists = result.uniques.some((u) => u.columns.length === 1 && u.columns[0] === uqColumn);
			const uqNameMatch = trimmedDef.match(inlineConstraintNameRegex);
			const uqName = uqNameMatch ? cleanIdentifier(uqNameMatch[1]) : null;
			if (!alreadyExists) result.uniques.push({
				name: uqName,
				columns: [uqColumn]
			});
		}
	}
	return result;
}
/**
* Parses a SQLite DDL string to find all foreign key constraints
*/
function parseSqliteFks(ddl) {
	const results = [];
	const cleanIdentifier = (identifier) => {
		return identifier.trim().replace(/^(?:\[|`|")/, "").replace(/(?:\]|`|")$/, "");
	};
	const parseColumns = (columnsStr) => {
		return columnsStr.split(",").map((c) => cleanIdentifier(c));
	};
	const normalizedDdl = ddl.replace(/(\r\n|\n|\r)/gm, " ").replace(/\s+/g, " ");
	const ident = "(?:\\[[^\\]]+\\]|`[^`]+`|\"[^\"]+\"|[\\w_]+)";
	const fromTableMatch = normalizedDdl.match(new RegExp(`CREATE\\s+TABLE\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?(${ident})`, "i"));
	if (!fromTableMatch) return results;
	const fromTable = cleanIdentifier(fromTableMatch[1]);
	const bodyMatch = normalizedDdl.match(/\((.*)\)/i);
	if (!bodyMatch) return results;
	let tableBody = bodyMatch[1];
	const tableFkRegex = new RegExp(`(?:CONSTRAINT\\s+(${ident})\\s+)?FOREIGN\\s+KEY\\s*\\(([^)]+)\\)\\s+REFERENCES\\s+(${ident})(?:\\s*\\(([^)]+)\\))?`, "gi");
	tableBody = tableBody.replace(tableFkRegex, (match, name, fromCols, refTable, toCols) => {
		results.push({
			name: name ? cleanIdentifier(name) : null,
			fromTable,
			toTable: cleanIdentifier(refTable),
			fromColumns: parseColumns(fromCols),
			toColumns: toCols ? parseColumns(toCols) : []
		});
		return "";
	});
	const definitions = tableBody.split(",").filter((def) => def.trim() !== "");
	for (const def of definitions) {
		const trimmedDef = def.trim();
		const inlineFkRegex = new RegExp(`^(${ident}).*?\\s+REFERENCES\\s+(${ident})(?:\\s*\\(([^)]+)\\))?`, "i");
		const inlineMatch = trimmedDef.match(inlineFkRegex);
		if (inlineMatch) {
			const fromColumn = cleanIdentifier(inlineMatch[1]);
			const toTable = cleanIdentifier(inlineMatch[2]);
			const toColumn = inlineMatch[3] ? cleanIdentifier(inlineMatch[3]) : null;
			const nameMatch = trimmedDef.match(new RegExp(`CONSTRAINT\\s+(${ident})`, "i"));
			results.push({
				name: nameMatch ? cleanIdentifier(nameMatch[1]) : null,
				fromTable,
				toTable,
				fromColumns: [fromColumn],
				toColumns: toColumn ? [toColumn] : []
			});
		}
	}
	return results;
}
function compareIntegerTimestamps(from, to) {
	from = trimChar(trimChar(from, "'"), "\"");
	to = trimChar(trimChar(to, "'"), "\"");
	const mappedFrom = /^\d+$/.test(from) ? Number(from) : from;
	const mappedTo = /^\d+$/.test(to) ? Number(to) : to;
	let timestampFrom = new Date(mappedFrom).getTime();
	let timestampTo = new Date(mappedTo).getTime();
	if (timestampFrom === timestampTo) return true;
	if (typeof mappedFrom === "number") {
		timestampFrom = (/* @__PURE__ */ new Date(Number(from) * 1e3)).getTime();
		return timestampFrom === timestampTo;
	}
	if (typeof mappedTo === "number") {
		timestampTo = (/* @__PURE__ */ new Date(Number(to) * 1e3)).getTime();
		return timestampFrom === timestampTo;
	}
	return false;
}
function parseToHex(value) {
	if (!value) return null;
	try {
		const parsed = JSON.parse(trimChar(value, "'"));
		if (parsed.type === "Buffer" && Array.isArray(parsed.data)) value = Blob.defaultFromDrizzle(Buffer.from(parsed.data));
	} catch {}
	return value;
}
const defaultsCommutative = (diffDef, type) => {
	if (!diffDef) return false;
	let from = diffDef.from;
	let to = diffDef.to;
	if (from === to) return true;
	if (from === `(${to})`) return true;
	if (to === `(${from})`) return true;
	if (type.startsWith("integer")) {
		if (from && to) return compareIntegerTimestamps(from, to);
		return false;
	}
	if (type.startsWith("blob")) return parseToHex(from) === parseToHex(to);
	return false;
};
const transformOnUpdateDelete = (on) => {
	if (on === "no action") return "NO ACTION";
	if (on === "cascade") return "CASCADE";
	if (on === "restrict") return "RESTRICT";
	if (on === "set default") return "SET DEFAULT";
	if (on === "set null") return "SET NULL";
	assertUnreachable(on);
};
//#endregion
export { isNonConstantDefault as a, nameForUnique as c, parseSqliteFks as d, parseSqliteIndex as f, typeFor as g, transformOnUpdateDelete as h, isColumnRef as i, parseDefault as l, sqlTypeFrom as m, defaultsCommutative as n, nameForForeignKey as o, parseViewSQL as p, extractGeneratedColumns as r, nameForPk as s, Int as t, parseSqliteDdl as u };
