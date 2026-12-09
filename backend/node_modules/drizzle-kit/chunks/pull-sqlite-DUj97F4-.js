
import { At as require_hanji, I as humanLog, T as IntrospectProgress, Vt as outputFormat, Wt as chalk, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { C as originUUID, n as escapeForSqlTemplate, p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import "./utils-zlQ0EB9t.js";
import { h as toJsonSnapshot, s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { g as typeFor, o as nameForForeignKey, s as nameForPk } from "./grammar-BzMUS09K.js";
import { i as sqliteToRelationsPull, r as interimToDDL, t as createDDL } from "./ddl-crPXGVny.js";
import { n as ddlDiffDry } from "./diff-DfXzWDmZ.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { r as withCasing, t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { n as summarizeSchemaMappingErrors, t as relationsToTypeScript } from "./pull-common-t6jd5N6l.js";
import { t as fromDatabaseForDrizzle } from "./introspect-Cwh1K0c7.js";
import { writeFileSync } from "fs";
import { join } from "path";
import { toCamelCase } from "drizzle-orm/casing";
//#region src/dialects/sqlite/typescript.ts
var import_hanji = require_hanji();
const sqliteImports = /* @__PURE__ */ new Set(["sqliteTable", ...[
	"integer",
	"real",
	"text",
	"numeric",
	"blob",
	"customType"
]]);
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
const dbColumnName = ({ name, casing, withMode = false }) => {
	if (casing === "preserve") return "";
	if (casing === "camel") return toCamelCase(name) === name ? "" : withMode ? `"${name}", ` : `"${name}"`;
	assertUnreachable(casing);
};
const ddlToTypeScript = (schema, casing, viewColumns, _type) => {
	for (const fk of schema.fks.list()) {
		const relation = `${fk.table}-${fk.tableTo}`;
		relations.add(relation);
	}
	const imports = /* @__PURE__ */ new Set();
	const columnTypes = /* @__PURE__ */ new Set([]);
	for (const it of schema.entities.list()) {
		if (it.entityType === "indexes") imports.add(it.isUnique ? "uniqueIndex" : "index");
		if (it.entityType === "pks") imports.add("primaryKey");
		if (it.entityType === "uniques") imports.add("unique");
		if (it.entityType === "checks") imports.add("check");
		if (it.entityType === "columns") columnTypes.add(it.type);
		if (it.entityType === "views") imports.add("sqliteView");
		if (it.entityType === "tables") imports.add("sqliteTable");
		if (it.entityType === "fks") imports.add("foreignKey");
	}
	for (const it of Array.from(columnTypes.values())) imports.add(typeFor(it).drizzleImport());
	for (const it of Object.values(viewColumns).flat()) {
		const drizzleImport = typeFor(it.type).drizzleImport();
		if (sqliteImports.has(drizzleImport)) imports.add(drizzleImport);
	}
	const tableStatements = [];
	for (const table of schema.tables.list()) {
		const columns = schema.columns.list({ table: table.name });
		const fks = schema.fks.list({ table: table.name });
		const pk = schema.pks.one({ table: table.name });
		const indexes = schema.indexes.list({ table: table.name });
		const uniqies = schema.uniques.list({ table: table.name });
		const checks = schema.checks.list({ table: table.name });
		const callbackFks = [];
		const inlineFks = [];
		for (const fk of fks) if (!isSelf(fk) && fk.columns.length === 1 && fk.name === nameForForeignKey(fk)) inlineFks.push(fk);
		else callbackFks.push(fk);
		if (inlineFks.some((fk) => isCyclic(fk))) imports.add("type AnySQLiteColumn");
		const hasCyclicCallbackFk = callbackFks.some((fk) => isCyclic(fk) && !isSelf(fk));
		if (hasCyclicCallbackFk) imports.add("type SQLiteTableExtraConfigValue");
		const primaryKeyType = pk && (pk.columns.length > 1 || pk.columns.length === 1 && pk.name !== nameForPk(table.name)) ? "callback" : "inline";
		let statement = `export const ${withCasing(table.name, casing)} = sqliteTable("${table.name}", {\n`;
		statement += createTableColumns(columns, inlineFks, primaryKeyType === "inline" ? pk : null, casing);
		statement += "}";
		if (indexes.length > 0 || callbackFks.length > 0 || primaryKeyType === "callback" || uniqies.length > 0 || checks.length > 0) {
			statement += hasCyclicCallbackFk ? ",\n(table): SQLiteTableExtraConfigValue[] => [" : ",\n(table) => [";
			statement += createTableIndexes(table.name, indexes, casing);
			statement += createTableFKs(callbackFks, casing);
			statement += primaryKeyType === "callback" ? createTablePK(pk, casing) : "";
			statement += createTableUniques(uniqies, casing);
			statement += createTableChecks(checks, casing);
			statement += "]";
		}
		statement += ");";
		tableStatements.push(statement);
	}
	const viewsStatements = schema.views.list().map((view) => {
		let statement = `export const ${withCasing(view.name, casing)} = sqliteView("${view.name}", {\n`;
		const columns = viewColumns[view.name] || [];
		statement += createViewColumns(view, columns, casing);
		statement += "})";
		statement += `.as(sql\`${view.definition ? escapeForSqlTemplate(view.definition) : view.definition}\`);`;
		return statement;
	});
	const importsTs = `import { ${[...imports].join(", ")} } from "drizzle-orm/sqlite-core"\nimport { sql } from "drizzle-orm"\n\n`;
	let decalrations = tableStatements.join("\n\n");
	decalrations += "\n\n";
	decalrations += viewsStatements.join("\n\n");
	const file = importsTs + decalrations;
	const schemaEntry = `
    {
      ${Object.values(schema.tables).map((it) => withCasing(it.name, casing)).join(",")}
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
const tryJson = (it) => {
	try {
		return JSON.parse(it);
	} catch {
		return null;
	}
};
const mapColumnDefault = (it) => {
	if (typeof it === "string" && it.startsWith("(") && it.endsWith(")")) return `sql\`${escapeForSqlTemplate(it)}\``;
	if (it === "NULL") return `sql\`NULL\``;
	if (typeof it === "string") {
		const json = tryJson(it);
		if (json) return objToStatement2(json);
		return it.replaceAll("\"", "\\\"").replaceAll("''", "'");
	}
	return it;
};
const column = (type, name, defaultValue, casing) => {
	let lowered = type;
	const grammarType = typeFor(type);
	if (grammarType) {
		const drizzleType = grammarType.drizzleImport();
		const res = grammarType.toTs(defaultValue, type);
		const { def, options, customType } = typeof res === "string" ? { def: res } : res;
		const defaultStatement = def ? `.default(${def})` : "";
		const opts = options ? `${JSON.stringify(options)}` : "";
		return `${withCasing(name, casing)}: ${drizzleType}${customType ? `({ dataType: () => '${customType}' })` : ""}(${dbColumnName({
			name,
			casing,
			withMode: Boolean(opts)
		})}${opts})${defaultStatement}`;
	}
	if (lowered.startsWith("text")) {
		const match = lowered.match(/\d+/);
		let out;
		if (match) out = `${withCasing(name, casing)}: text(${dbColumnName({
			name,
			casing,
			withMode: true
		})}{ length: ${match[0]} })`;
		else out = `${withCasing(name, casing)}: text(${dbColumnName({
			name,
			casing
		})})`;
		out += defaultValue ? `.default("${mapColumnDefault(defaultValue)}")` : "";
		return out;
	}
	return `// Warning: Can't parse ${type} from database\n\t// ${type}Type: ${type}("${name}")`;
};
const createTableColumns = (columns, inlineFks, pk, casing) => {
	let statement = "";
	for (const it of columns) {
		const isPrimary = pk && pk.columns.length === 1 && pk.columns[0] === it.name && pk.table === it.table && pk.name === nameForPk(it.table);
		statement += "	";
		statement += column(it.type, it.name, it.default, casing);
		statement += isPrimary ? `.primaryKey(${it.autoincrement ? "{ autoIncrement: true }" : ""})` : "";
		statement += it.notNull && !isPrimary ? ".notNull()" : "";
		statement += it.generated ? `.generatedAlwaysAs(sql\`${escapeForSqlTemplate(it.generated.as.slice(1, -1))}\`, { mode: "${it.generated.type}" })` : "";
		const references = inlineFks.filter((fk) => fk.columns[0] === it.name);
		for (const fk of references) {
			const typeSuffix = isCyclic(fk) ? ": AnySQLiteColumn" : "";
			statement += `.references(()${typeSuffix} => ${withCasing(fk.tableTo, casing)}.${withCasing(fk.columnsTo[0], casing)}`;
			const params = {
				onDelete: fk.onDelete && fk.onDelete !== "NO ACTION" ? fk.onDelete.toLowerCase() : null,
				onUpdate: fk.onUpdate && fk.onUpdate !== "NO ACTION" ? fk.onUpdate.toLowerCase() : null
			};
			const paramsStr = objToStatement2(params);
			if (paramsStr) statement += `, ${paramsStr} )`;
			else statement += `)`;
		}
		statement += ",\n";
	}
	return statement;
};
const createViewColumns = (view, columns, casing) => {
	let statement = "";
	for (const it of columns) {
		const key = withCasing(it.name, casing);
		const grammarType = typeFor(it.type);
		const drizzleType = grammarType.drizzleImport();
		const res = grammarType.toTs(null, it.type);
		const { def: _def, customType } = typeof res === "string" ? { def: res } : res;
		statement += `${key}: ${drizzleType}${drizzleType === "customType" ? `({ dataType: () => '${!customType ? "unknown" : customType}' })` : ""}()`;
		statement += it.notNull ? ".notNull()" : "";
		statement += ",\n";
	}
	return statement;
};
const createTableIndexes = (tableName, idxs, casing) => {
	let statement = "";
	for (const it of idxs) {
		const escapedIndexName = `${tableName}_${it.columns.filter((c) => !c.isExpression).map((c) => c.value).join("_")}_index` === it.name ? "" : `"${it.name}"`;
		statement += it.isUnique ? "uniqueIndex(" : "index(";
		statement += `${escapedIndexName})`;
		statement += `.on(${it.columns.map((it) => it.isExpression ? `sql\`${escapeForSqlTemplate(it.value)}\`` : `table.${withCasing(it.value, casing)}`).join(", ")})`;
		statement += it.where ? `.where(sql\`${escapeForSqlTemplate(it.where)}\`)` : "";
		statement += `,\n`;
	}
	return statement;
};
const createTableUniques = (unqs, casing) => {
	let statement = "";
	unqs.forEach((it) => {
		statement += "unique(";
		statement += `"${it.name}")`;
		statement += `.on(${it.columns.map((it) => `table.${withCasing(it, casing)}`).join(", ")}),`;
		statement += `\n`;
	});
	return statement;
};
const createTableChecks = (checks, _casing) => {
	let statement = "";
	checks.forEach((it) => {
		statement += "check(";
		statement += `"${it.name}", `;
		statement += `sql\`${escapeForSqlTemplate(it.value)}\`)`;
		statement += `,\n`;
	});
	return statement;
};
const createTablePK = (pk, casing) => {
	let statement = "primaryKey({ columns: [";
	statement += `${pk.columns.map((c) => {
		return `table.${withCasing(c, casing)}`;
	}).join(", ")}]`;
	statement += `${pk.name ? `, name: "${pk.name}"` : ""}}`;
	statement += ")";
	statement += `,\n`;
	return statement;
};
const createTableFKs = (fks, casing) => {
	let statement = "";
	fks.forEach((it) => {
		const tableTo = it.tableTo === it.table ? "table" : `${withCasing(it.tableTo, casing)}`;
		statement += `\n\t\tforeignKey({\n`;
		statement += `\t\t\tcolumns: [${it.columns.map((i) => `table.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += `\t\t\tforeignColumns: [${it.columnsTo.map((i) => `${tableTo}.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += `\t\t\tname: "${it.name}"\n`;
		statement += `\t\t})`;
		statement += it.onUpdate && it.onUpdate !== "no action" ? `.onUpdate("${it.onUpdate.toLowerCase()}")` : "";
		statement += it.onDelete && it.onDelete !== "no action" ? `.onDelete("${it.onDelete.toLowerCase()}")` : "";
		statement += `,\n`;
	});
	return statement;
};
//#endregion
//#region src/cli/commands/pull-sqlite.ts
const handle = async (casing, out, breakpoints, credentials, filters, type = "sqlite", migrations, init, db) => {
	if (!db) {
		const { connectToSQLite } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		db = await connectToSQLite(credentials);
	}
	const text = outputFormat() === "text";
	const filter = prepareEntityFilter("sqlite", filters, []);
	let ddl;
	let errors;
	let viewColumns;
	if (text) {
		const progress = new IntrospectProgress();
		({ddl, errors, viewColumns} = await introspect(db, filter, progress, (stage, count, status) => {
			progress.update(stage, count, status);
		}, migrations));
	} else {
		const schema = await fromDatabaseForDrizzle(db, filter, () => {}, migrations);
		({ddl, errors} = interimToDDL(schema));
		viewColumns = schema.viewsToColumns;
	}
	if (errors.length > 0) throw new CommandOutputCliError("pull", "Failed to map the introspected schema", { errors: summarizeSchemaMappingErrors(errors) });
	const ts = ddlToTypeScript(ddl, casing, viewColumns, type);
	const relationsTs = relationsToTypeScript(sqliteToRelationsPull(ddl), casing);
	const schemaFile = join(out, "schema.ts");
	writeFileSync(schemaFile, ts.file);
	const relationsFile = join(out, "relations.ts");
	writeFileSync(relationsFile, relationsTs.file);
	humanLog();
	let snapshotPath;
	let migrationPath;
	const { snapshots } = prepareOutFolder(out);
	if (snapshots.length === 0) {
		const { sqlStatements, renames } = await ddlDiffDry(createDDL(), ddl, "default");
		({snapshotPath, migrationPath} = writeResult({
			snapshot: toJsonSnapshot(ddl, originUUID, [], renames),
			sqlStatements,
			renames,
			outFolder: out,
			breakpoints,
			init,
			type: "introspect",
			snapshots
		}));
	} else {
		snapshotPath = snapshots[snapshots.length - 1];
		if (text) (0, import_hanji.render)(`[${chalk.blue("i")}] No SQL generated, you already have migrations in project`);
	}
	if (text) {
		(0, import_hanji.render)(`[${chalk.green("✓")}] Your schema file is ready ➜ ${chalk.bold.underline.blue(schemaFile)} 🚀`);
		(0, import_hanji.render)(`[${chalk.green("✓")}] Your relations file is ready ➜ ${chalk.bold.underline.blue(relationsFile)} 🚀`);
	}
	return {
		schemaPath: schemaFile,
		relationsPath: relationsFile,
		snapshotPath,
		...migrationPath ? { migrationPath } : {}
	};
};
const introspect = async (db, filter, taskView, progressCallback = () => {}, migrations) => {
	const schema = await (0, import_hanji.renderWithTask)(taskView, fromDatabaseForDrizzle(db, filter, progressCallback, migrations));
	return {
		...interimToDDL(schema),
		viewColumns: schema.viewsToColumns
	};
};
//#endregion
export { handle, introspect };
