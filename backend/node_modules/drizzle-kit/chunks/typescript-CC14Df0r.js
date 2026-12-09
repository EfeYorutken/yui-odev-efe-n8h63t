
import { n as escapeForSqlTemplate, p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import { d as typeFor, n as Enum, o as defaultNameForFK, s as escapeBacktickAndInterpolation, u as parseEnum } from "./grammar-B0r3Ax5G.js";
import { o as inspect } from "./utils-DtR2nTSx.js";
import { r as withCasing } from "./pull-utils-NZsXNPi9.js";
import { toCamelCase } from "drizzle-orm/casing";
const mysqlImportsList = /* @__PURE__ */ new Set([
	"mysqlTable",
	"singlestoreTable",
	...[
		"boolean",
		"tinyint",
		"smallint",
		"mediumint",
		"int",
		"bigint",
		"binary",
		"char",
		"date",
		"datetime",
		"decimal",
		"double",
		"float",
		"json",
		"real",
		"serial",
		"text",
		"tinytext",
		"mediumtext",
		"longtext",
		"time",
		"timestamp",
		"varbinary",
		"varchar",
		"year",
		"mysqlEnum",
		"singlestoreEnum",
		"customType",
		"mediumblob",
		"blob",
		"tinyblob",
		"longblob"
	]
]);
const objToStatement2 = (json) => {
	json = Object.fromEntries(Object.entries(json).filter((it) => it[1]));
	const keys = Object.keys(json);
	if (keys.length === 0) return;
	let statement = "{ ";
	statement += keys.map((it) => `${it}: "${json[it]}"`).join(", ");
	statement += " }";
	return statement;
};
const relations = /* @__PURE__ */ new Set();
const prepareCasing = (casing) => (value) => {
	return withCasing(value, casing);
};
const dbColumnName = ({ name, casing, withMode = false }) => {
	if (casing === "preserve") return "";
	if (casing === "camel") return toCamelCase(name) === name ? "" : withMode ? `"${name}", ` : `"${name}"`;
	assertUnreachable(casing);
};
const ddlToTypeScript = (ddl, viewColumns, casing, vendor) => {
	const withCasing = prepareCasing(casing);
	for (const fk of ddl.fks.list()) {
		const relation = `${fk.table}-${fk.tableTo}`;
		relations.add(relation);
	}
	const imports = /* @__PURE__ */ new Set([vendor === "mysql" ? "mysqlTable" : "signlestoreTable", vendor === "mysql" ? "mysqlSchema" : "singlestoreSchema"]);
	const viewEntities = viewColumns.map((it) => {
		return {
			entityType: "viewColumn",
			...it
		};
	});
	for (const it of [...ddl.entities.list(), ...viewEntities]) {
		if (it.entityType === "indexes") imports.add(it.isUnique ? "uniqueIndex" : "index");
		if (it.entityType === "fks") imports.add("foreignKey");
		if (it.entityType === "pks" && it.columns.length > 1) imports.add("primaryKey");
		if (it.entityType === "checks") imports.add("check");
		if (it.entityType === "views") imports.add(vendor === "mysql" ? "mysqlView" : "singlestoreView");
		if (it.entityType === "columns" || it.entityType === "viewColumn") {
			const grammarType = typeFor(it.type);
			imports.add(grammarType.drizzleImport(vendor));
			if (mysqlImportsList.has(it.type)) imports.add(it.type);
		}
	}
	const tableStatements = [];
	for (const table of ddl.tables.list()) {
		const fks = ddl.fks.list({ table: table.name });
		const indexes = ddl.indexes.list({ table: table.name });
		const checks = ddl.checks.list({ table: table.name });
		const pk = ddl.pks.one({ table: table.name });
		const callbackFks = [];
		const inlineFks = [];
		for (const fk of fks) if (!isSelf(fk) && fk.columns.length === 1 && fk.name === defaultNameForFK(fk)) inlineFks.push(fk);
		else callbackFks.push(fk);
		if (inlineFks.some((fk) => isCyclic(fk))) imports.add(vendor === "mysql" ? "type AnyMySqlColumn" : "type AnySinsgleStoreColumn");
		const extraConfigType = vendor === "mysql" ? "MySqlTableExtraConfigValue" : "SingleStoreTableExtraConfigValue";
		const hasCyclicCallbackFk = callbackFks.some((fk) => isCyclic(fk) && !isSelf(fk));
		if (hasCyclicCallbackFk) imports.add(`type ${extraConfigType}`);
		const primaryKeyType = pk && pk.columns.length > 1 ? "callback" : "inline";
		let statement = `export const ${withCasing(table.name)} = ${vendor}Table("${table.name}", {\n`;
		statement += createTableColumns(ddl.columns.list({ table: table.name }), primaryKeyType === "inline" ? pk : null, inlineFks, withCasing, casing, vendor);
		statement += "}";
		const hasIndexes = indexes.length > 0;
		const hasFKs = callbackFks.length > 0;
		const hasChecks = checks.length > 0;
		if (hasIndexes || hasFKs || primaryKeyType === "callback" || hasChecks) {
			statement += ",\n";
			statement += hasCyclicCallbackFk ? `(table): ${extraConfigType}[] => [\n` : "(table) => [\n";
			statement += primaryKeyType === "callback" ? createTablePK(pk, withCasing) : "";
			statement += createTableIndexes(indexes, withCasing);
			statement += createTableFKs(callbackFks, withCasing);
			statement += createTableChecks(checks);
			statement += "]";
		}
		statement += ");";
		tableStatements.push(statement);
	}
	const viewsStatements = [];
	for (const view of ddl.views.list()) {
		const { name, algorithm, definition, sqlSecurity, withCheckOption } = view;
		const columns = viewColumns.filter((x) => x.view === view.name);
		let statement = "";
		statement += `export const ${withCasing(name)} = ${vendor}View("${name}", {\n`;
		statement += createViewColumns(columns, withCasing, casing, vendor);
		statement += "})";
		statement += algorithm ? `.algorithm("${algorithm}")` : "";
		statement += sqlSecurity ? `.sqlSecurity("${sqlSecurity}")` : "";
		statement += withCheckOption ? `.withCheckOption("${withCheckOption}")` : "";
		statement += `.as(sql\`${definition ? escapeForSqlTemplate(definition) : definition}\`);`;
		viewsStatements.push(statement);
	}
	const importsTs = `import { ${[...imports].join(", ")} } from "drizzle-orm/${vendor}-core"\nimport { sql } from "drizzle-orm"\n\n`;
	let decalrations = "";
	decalrations += tableStatements.join("\n\n");
	decalrations += "\n";
	decalrations += viewsStatements.join("\n\n");
	const file = importsTs + decalrations;
	const schemaEntry = `
    {
      ${Object.values(ddl.tables).map((it) => withCasing(it.name)).join(",")}
    }
  `;
	return {
		file,
		imports: importsTs,
		decalrations,
		schemaEntry
	};
};
const isCyclic = (fk) => {
	const key = `${fk.table}-${fk.tableTo}`;
	const reverse = `${fk.tableTo}-${fk.table}`;
	return relations.has(key) && relations.has(reverse);
};
const isSelf = (fk) => {
	return fk.table === fk.tableTo;
};
const column = (type, name, casing, rawCasing, defaultValue, autoincrement, onUpdateNow, onUpdateNowFsp, collation, charSet, vendor) => {
	let lowered = type.startsWith("enum(") ? type : type.toLowerCase();
	if (lowered.startsWith("enum")) {
		const values = parseEnum(lowered).map((it) => `"${it.replaceAll("''", "'").replaceAll("\"", "\\\"")}"`).join(",");
		let out = `${casing(name)}: ${vendor}Enum(${dbColumnName({
			name,
			casing: rawCasing,
			withMode: true
		})}[${values}])`;
		const { default: def } = Enum.toTs("", defaultValue);
		out += def ? `.default(${def})` : "";
		out += charSet ? `.charSet("${charSet}")` : "";
		out += collation ? `.collate("${collation}")` : "";
		return out;
	}
	if (lowered === "serial") return `${casing(name)}: serial(${dbColumnName({
		name,
		casing: rawCasing
	})})`;
	const grammarType = typeFor(lowered);
	const key = casing(name);
	const columnName = dbColumnName({
		name,
		casing: rawCasing
	});
	const ts = grammarType.toTs(lowered, defaultValue);
	const { default: def, options, customType } = typeof ts === "string" ? {
		default: ts,
		options: {}
	} : ts;
	const drizzleType = grammarType.drizzleImport();
	const defaultStatement = def ? def.startsWith(".") ? def : `.default(${def})` : "";
	const paramsString = inspect(options);
	const comma = columnName && paramsString ? ", " : "";
	let res = `${key}: ${drizzleType}${customType ? `({ dataType: () => '${customType}' })` : ""}(${columnName}${comma}${paramsString})`;
	res += autoincrement ? `.autoincrement()` : "";
	res += defaultStatement;
	res += onUpdateNow ? `.onUpdateNow(${onUpdateNowFsp ? "{ fsp: " + onUpdateNowFsp + " }" : ""})` : "";
	res += charSet ? `.charSet("${charSet}")` : "";
	res += collation ? `.collate("${collation}")` : "";
	return res;
};
const createTableColumns = (columns, pk, inlineFks, casing, rawCasing, vendor) => {
	let statement = "";
	for (const it of columns) {
		const isPK = pk && pk.columns.length === 1 && pk.columns[0] === it.name;
		statement += "	";
		statement += column(it.type, it.name, casing, rawCasing, it.default, it.autoIncrement, it.onUpdateNow, it.onUpdateNowFsp, it.collation, it.charSet, vendor);
		statement += isPK ? ".primaryKey()" : "";
		statement += it.notNull && !isPK ? ".notNull()" : "";
		statement += it.generated ? `.generatedAlwaysAs(sql\`${escapeForSqlTemplate(it.generated.as)}\`, { mode: "${it.generated.type}" })` : "";
		const columnFKs = inlineFks.filter((x) => x.columns[0] === it.name);
		for (const fk of columnFKs) {
			const params = {
				onDelete: fk.onDelete !== "NO ACTION" ? fk.onDelete?.toLowerCase() : null,
				onUpdate: fk.onUpdate !== "NO ACTION" ? fk.onUpdate?.toLowerCase() : null
			};
			const typeSuffix = isCyclic(fk) ? vendor === "mysql" ? ": AnyMySqlColumn" : ": AnySinsgleStoreColumn" : "";
			const paramsStr = objToStatement2(params);
			if (paramsStr) statement += `.references(()${typeSuffix} => ${casing(fk.tableTo)}.${casing(fk.columnsTo[0])}, ${paramsStr} )`;
			else statement += `.references(()${typeSuffix} => ${casing(fk.tableTo)}.${casing(fk.columnsTo[0])})`;
		}
		statement += ",\n";
	}
	return statement;
};
const createViewColumns = (columns, casing, rawCasing, vendor) => {
	let statement = "";
	for (const it of columns) {
		statement += "\n";
		statement += column(it.type, it.name, casing, rawCasing, null, false, false, null, null, null, vendor);
		statement += it.notNull ? ".notNull()" : "";
		statement += ",\n";
	}
	return statement;
};
const createTableIndexes = (idxs, casing) => {
	let statement = "";
	for (const it of idxs) {
		const columns = it.columns.map((x) => x.isExpression ? `sql\`${escapeForSqlTemplate(x.value)}\`` : `table.${casing(x.value)}`).join(", ");
		statement += it.isUnique ? "	uniqueIndex(" : "	index(";
		statement += `"${it.name}")`;
		statement += `.on(${columns}),\n`;
	}
	return statement;
};
const createTableChecks = (checks) => {
	let statement = "";
	for (const it of checks) statement += `\tcheck("${it.name}", sql\`${escapeBacktickAndInterpolation(it.value)}\`),\n`;
	return statement;
};
const createTablePK = (pk, casing) => {
	return `\tprimaryKey({ columns: [${pk.columns.map((x) => `table.${casing(x)}`).join(", ")}] }),`;
};
const createTableFKs = (fks, casing) => {
	let statement = "";
	for (const it of fks) {
		const tableTo = isSelf(it) ? "table" : `${casing(it.tableTo)}`;
		const columnsFrom = it.columns.map((x) => `table.${casing(x)}`).join(", ");
		const columnsTo = it.columnsTo.map((x) => `${tableTo}.${casing(x)}`).join(", ");
		statement += `\tforeignKey({\n`;
		statement += `\t\tcolumns: [${columnsFrom}],\n`;
		statement += `\t\tforeignColumns: [${columnsTo}],\n`;
		statement += `\t\tname: "${it.name}"\n`;
		statement += `\t})`;
		statement += it.onUpdate !== "NO ACTION" ? `.onUpdate("${it.onUpdate?.toLowerCase()}")` : "";
		statement += it.onDelete !== "NO ACTION" ? `.onDelete("${it.onDelete?.toLowerCase()}")` : "";
		statement += `,\n`;
	}
	return statement;
};
//#endregion
export { ddlToTypeScript as t };
