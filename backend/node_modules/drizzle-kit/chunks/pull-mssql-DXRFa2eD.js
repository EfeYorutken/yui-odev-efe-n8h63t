
import { At as require_hanji, I as humanLog, T as IntrospectProgress, Vt as outputFormat, Wt as chalk, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { C as originUUID, n as escapeForSqlTemplate, p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import "./utils-zlQ0EB9t.js";
import { s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { i as toJsonSnapshot } from "./snapshot-BRqQd68b.js";
import { i as interimToDDL, o as defaultNameForFK, p as typeFor, r as fullTableFromDDL, t as createDDL } from "./ddl-Bt9weAUG.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { ddlDiff } from "./diff-7OuH-KnC.js";
import { r as withCasing, t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { n as summarizeSchemaMappingErrors } from "./pull-common-t6jd5N6l.js";
import { fromDatabaseForDrizzle } from "./introspect-DJmE6Wew.js";
import { writeFileSync } from "fs";
import { join } from "path";
import { toCamelCase } from "drizzle-orm/casing";
//#region src/dialects/mssql/typescript.ts
var import_hanji = require_hanji();
const mssqlImportsList = /* @__PURE__ */ new Set(["mssqlTable", ...[
	"bigint",
	"binary",
	"bit",
	"char",
	"nchar",
	"varchar",
	"nvarchar",
	"date",
	"datetime",
	"datetime2",
	"datetimeoffset",
	"decimal",
	"float",
	"int",
	"numeric",
	"real",
	"smallint",
	"text",
	"ntext",
	"json",
	"time",
	"tinyint",
	"varbinary",
	"tinyint",
	"customType"
]]);
function inspect(it) {
	if (!it) return "";
	const keys = Object.keys(it);
	if (keys.length === 0) return "{}";
	return `{ ${keys.map((key) => {
		const formattedKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key}'`;
		const value = it[key];
		return `${formattedKey}: ${typeof value === "string" ? `'${value}'` : String(value)}`;
	}).join(", ")} }`;
}
const objToStatement2 = (json, mode = "string") => {
	json = Object.fromEntries(Object.entries(json).filter((it) => it[1]));
	const keys = Object.keys(json);
	if (keys.length === 0) return;
	let statement = "{ ";
	statement += keys.map((it) => `${it}: ${mode === "string" ? `"${json[it]}"` : json[it]}`).join(", ");
	statement += " }";
	return statement;
};
const dbColumnName = ({ name, casing, withMode = false }) => {
	if (casing === "preserve") return "";
	if (casing === "camel") return toCamelCase(name) === name ? "" : withMode ? `"${name}", ` : `"${name}"`;
	assertUnreachable(casing);
};
function generateIdentityParams(column) {
	if (column.identity === null) return "";
	const identity = column.identity;
	const tuples = [];
	if (typeof identity.seed !== "undefined") tuples.push(["seed", identity.seed]);
	if (typeof identity.increment !== "undefined") tuples.push(["increment", identity.increment]);
	return `.identity(${tuples.length > 0 ? `{ ${tuples.map((x) => `${x[0]}: ${x[1]}`).join(" ,")} }` : ""})`;
}
const paramNameFor = (name, schema) => {
	return `${name}${schema && schema !== "dbo" ? `In${schema.capitalise()}` : ""}`;
};
const ddlToTypeScript = (ddl, columnsForViews, casing) => {
	const tableFn = `mssqlTable`;
	for (const fk of ddl.fks.list()) relations.add(`${fk.table}-${fk.tableTo}`);
	const schemas = Object.fromEntries(ddl.schemas.list().filter((it) => it.name !== "dbo").map((it) => {
		return [it.name, withCasing(it.name, casing)];
	}));
	const imports = /* @__PURE__ */ new Set();
	const vcs = columnsForViews.map((it) => ({
		entityType: "viewColumns",
		...it
	}));
	const entities = [...ddl.entities.list(), ...vcs];
	for (const x of entities) {
		if (x.entityType === "schemas" && x.name !== "dbo") imports.add("mssqlSchema");
		if (x.entityType === "tables") imports.add(tableFn);
		if (x.entityType === "indexes") {
			if (x.isUnique) imports.add("uniqueIndex");
			else imports.add("index");
		}
		if (x.entityType === "fks") imports.add("foreignKey");
		if (x.entityType === "pks") imports.add("primaryKey");
		if (x.entityType === "uniques") imports.add("unique");
		if (x.entityType === "checks") imports.add("check");
		if (x.entityType === "views" && x.schema === "dbo") imports.add("mssqlView");
		if (x.entityType === "columns" || x.entityType === "viewColumns") {
			const grammarType = typeFor(x.type);
			imports.add(grammarType.drizzleImport());
			if (mssqlImportsList.has(x.type)) imports.add(x.type);
		}
	}
	const schemaStatements = Object.entries(schemas).map((it) => {
		return `export const ${it[1]} = mssqlSchema("${it[0]}");\n`;
	}).join("");
	const tableStatements = ddl.tables.list().map((it) => {
		const tableSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, tableSchema);
		const table = fullTableFromDDL(it, ddl);
		const columns = ddl.columns.list({
			schema: table.schema,
			table: table.name
		});
		const fks = ddl.fks.list({
			schema: table.schema,
			table: table.name
		});
		const callbackFks = [];
		const inlineFks = [];
		for (const fk of fks) if (!isSelf(fk) && fk.columns.length === 1 && fk.name === defaultNameForFK(fk.table, fk.columns, fk.tableTo, fk.columnsTo)) inlineFks.push(fk);
		else callbackFks.push(fk);
		if (inlineFks.some((fk) => isCyclic(fk))) imports.add("type AnyMsSqlColumn");
		const hasCyclicCallbackFk = callbackFks.some((fk) => isCyclic(fk) && !isSelf(fk));
		if (hasCyclicCallbackFk) imports.add("type MsSqlTableExtraConfigValue");
		const func = tableSchema ? `${tableSchema}.table` : tableFn;
		let statement = `export const ${withCasing(paramName, casing)} = ${func}("${table.name}", {\n`;
		statement += createTableColumns(columns, table.pk, inlineFks, schemas, ddl.defaults.list({
			schema: table.schema,
			table: table.name
		}), casing);
		statement += "}";
		if (table.indexes.length > 0 || callbackFks.length > 0 || table.pk || table.uniques.length > 0 || table.checks.length > 0) {
			statement += ", ";
			statement += hasCyclicCallbackFk ? "(table): MsSqlTableExtraConfigValue[] => [\n" : "(table) => [\n";
			statement += table.pk ? createTablePK(table.pk, casing) : "";
			statement += createTableFKs(callbackFks, schemas, casing);
			statement += createTableIndexes(table.name, table.indexes, casing);
			statement += createTableUniques(table.uniques, casing);
			statement += createTableChecks(table.checks);
			statement += "]";
		}
		statement += ");";
		return statement;
	});
	const viewsStatements = Object.values(ddl.views.list()).map((it) => {
		const viewSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, viewSchema);
		const func = it.schema !== "dbo" ? `${viewSchema}.view` : "mssqlView";
		const as = `sql\`${escapeForSqlTemplate(it.definition)}\``;
		const viewColumns = columnsForViews.filter((x) => x.schema === it.schema && x.view === it.name);
		const columns = createViewColumns(viewColumns, casing);
		const viewOptions = {
			encryption: it.encryption,
			schemaBinding: it.schemaBinding,
			viewMetadata: it.viewMetadata,
			checkOption: it.checkOption
		};
		let statement = `export const ${withCasing(paramName, casing)} = ${func}("${it.name}", {${columns}})`;
		statement += Object.keys(viewOptions).length > 0 ? `.with(${JSON.stringify(viewOptions)})` : "";
		statement += `.as(${as});`;
		return statement;
	}).join("\n\n");
	const importsTs = `import { ${[...imports].join(", ")} } from "drizzle-orm/mssql-core"
import { sql } from "drizzle-orm"\n\n`;
	let decalrations = schemaStatements;
	decalrations += "\n";
	decalrations += tableStatements.join("\n\n");
	decalrations += "\n";
	decalrations += viewsStatements;
	const file = importsTs + decalrations;
	const schemaEntry = `
    {
      ${Object.values(ddl.tables).map((it) => withCasing(it.name, casing)).join(",\n")}
    }
  `;
	return {
		file,
		imports: importsTs,
		decalrations,
		schemaEntry
	};
};
const relations = /* @__PURE__ */ new Set();
const isCyclic = (fk) => {
	const key = `${fk.table}-${fk.tableTo}`;
	const reverse = `${fk.tableTo}-${fk.table}`;
	return relations.has(key) && relations.has(reverse);
};
const isSelf = (fk) => {
	return fk.table === fk.tableTo;
};
const column = (type, name, casing, def) => {
	const lowered = type.toLowerCase();
	const grammarType = typeFor(lowered);
	const key = withCasing(name, casing);
	const { default: defToSet, options: optionsToSet, customType } = grammarType.toTs(type, def);
	const columnName = dbColumnName({
		name,
		casing,
		withMode: Boolean(optionsToSet)
	});
	let res = `${key}: ${grammarType.drizzleImport()}${customType ? `({ dataType: () => '${customType}' })` : ""}(${columnName}${inspect(optionsToSet)})`;
	res += defToSet ? defToSet.startsWith(".") ? defToSet : `.default(${defToSet})` : "";
	return res;
};
const createViewColumns = (columns, casing) => {
	let statement = "";
	columns.forEach((it) => {
		const columnStatement = column(it.type, it.name, casing, null);
		statement += "	";
		statement += columnStatement;
		statement += it.notNull ? ".notNull()" : "";
		statement += ",\n";
	});
	return statement;
};
const createTableColumns = (columns, primaryKey, inlineFks, schemas, defaults, casing) => {
	let statement = "";
	const fkByColumnName = inlineFks.reduce((res, it) => {
		const arr = res[it.columns[0]] || [];
		arr.push(it);
		res[it.columns[0]] = arr;
		return res;
	}, {});
	columns.forEach((it) => {
		const def = defaults.find((def) => def.column === it.name && def.schema === it.schema);
		const columnStatement = column(it.type, it.name, casing, def ? def.default : null);
		const pk = primaryKey && primaryKey.columns.length === 1 && primaryKey.columns[0] === it.name ? primaryKey : null;
		statement += "	";
		statement += columnStatement;
		statement += it.notNull && !it.identity && !pk ? ".notNull()" : "";
		statement += it.identity ? generateIdentityParams(it) : "";
		statement += it.generated ? `.generatedAlwaysAs(sql\`${escapeForSqlTemplate(it.generated.as)}\`)` : "";
		const fks = fkByColumnName[it.name];
		if (fks) {
			const fksStatement = fks.map((it) => {
				const onDelete = it.onDelete && it.onDelete !== "NO ACTION" ? it.onDelete : null;
				const onUpdate = it.onUpdate && it.onUpdate !== "NO ACTION" ? it.onUpdate : null;
				const params = {
					onDelete: onDelete?.toLowerCase(),
					onUpdate: onUpdate?.toLowerCase()
				};
				const paramsStr = objToStatement2(params);
				const tableSchema = schemas[it.schemaTo || ""];
				const paramName = paramNameFor(it.tableTo, tableSchema);
				const typeSuffix = isCyclic(it) ? ": AnyMsSqlColumn" : "";
				if (paramsStr) return `.references(()${typeSuffix} => ${withCasing(paramName, casing)}.${withCasing(it.columnsTo[0], casing)}, ${paramsStr} )`;
				return `.references(()${typeSuffix} => ${withCasing(paramName, casing)}.${withCasing(it.columnsTo[0], casing)})`;
			}).join("");
			statement += fksStatement;
		}
		statement += ",\n";
	});
	return statement;
};
const createTableIndexes = (tableName, idxs, casing) => {
	let statement = "";
	idxs.forEach((it) => {
		const name = it.name;
		statement += it.isUnique ? "	uniqueIndex(" : "	index(";
		statement += name ? `"${name}")` : ")";
		statement += `.on(${it.columns.map((it) => {
			if (it.isExpression) return `sql\`${it.value}\``;
			else return `table.${withCasing(it.value, casing)}`;
		}).join(", ")})`;
		statement += it.where ? `.where(sql\`${escapeForSqlTemplate(it.where)}\`)` : "";
		statement += `,\n`;
	});
	return statement;
};
const createTablePK = (it, casing) => {
	let statement = "	primaryKey({ columns: [";
	statement += `${it.columns.map((c) => {
		return `table.${withCasing(c, casing)}`;
	}).join(", ")}`;
	statement += `]${it.nameExplicit ? `, name: "${it.name}"` : ""}}),\n`;
	return statement;
};
const createTableUniques = (unqs, casing) => {
	let statement = "";
	unqs.forEach((it) => {
		statement += "	unique(";
		statement += it.nameExplicit ? `"${it.name}")` : ")";
		statement += `.on(${it.columns.map((it) => `table.${withCasing(it, casing)}`).join(", ")})`;
		statement += ",";
	});
	return statement;
};
const createTableChecks = (checkConstraints) => {
	let statement = "";
	checkConstraints.forEach((it) => {
		statement += "check(";
		statement += `"${it.name}", `;
		statement += `sql\`${escapeForSqlTemplate(it.value)}\`)`;
		statement += `,`;
	});
	return statement;
};
const createTableFKs = (fks, schemas, casing) => {
	let statement = "";
	fks.forEach((it) => {
		const tableSchema = it.schemaTo === "public" ? "" : schemas[it.schemaTo];
		const paramName = paramNameFor(it.tableTo, tableSchema);
		const tableTo = it.tableTo === it.table ? "table" : `${withCasing(paramName, casing)}`;
		statement += `\tforeignKey({\n`;
		statement += `\t\tcolumns: [${it.columns.map((i) => `table.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += `\t\tforeignColumns: [${it.columnsTo.map((i) => `${tableTo}.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += it.nameExplicit ? `\t\tname: "${it.name}"\n` : "";
		statement += `\t})`;
		statement += it.onUpdate && it.onUpdate !== "NO ACTION" ? `.onUpdate("${it.onUpdate.toLowerCase()}")` : "";
		statement += it.onDelete && it.onDelete !== "NO ACTION" ? `.onDelete("${it.onDelete.toLowerCase()}")` : "";
		statement += `,\n`;
	});
	return statement;
};
//#endregion
//#region src/cli/commands/pull-mssql.ts
const handle = async (casing, out, breakpoints, credentials, filters, migrations, init, db) => {
	if (!db) {
		const { connectToMsSQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		db = await connectToMsSQL(credentials);
	}
	const text = outputFormat() === "text";
	const filter = prepareEntityFilter("mssql", filters, []);
	let res;
	if (text) {
		const progress = new IntrospectProgress(true);
		const task = fromDatabaseForDrizzle(db.db, filter, (stage, count, status) => {
			progress.update(stage, count, status);
		}, migrations);
		res = await (0, import_hanji.renderWithTask)(progress, task);
	} else res = await fromDatabaseForDrizzle(db.db, filter, () => {}, migrations);
	const { ddl: ddl2, errors } = interimToDDL(res);
	if (errors.length > 0) throw new CommandOutputCliError("pull", "Failed to map the introspected schema", { errors: summarizeSchemaMappingErrors(errors) });
	const ts = ddlToTypeScript(ddl2, res.viewColumns, casing);
	const schemaFile = join(out, "schema.ts");
	writeFileSync(schemaFile, ts.file);
	humanLog();
	let snapshotPath;
	let migrationPath;
	const { snapshots } = prepareOutFolder(out);
	if (snapshots.length === 0) {
		const { sqlStatements, renames } = await ddlDiff(createDDL(), ddl2, resolver("schema"), resolver("table"), resolver("column"), resolver("view"), resolver("unique", void 0, "dbo"), resolver("index", void 0, "dbo"), resolver("check", void 0, "dbo"), resolver("primary_key", void 0, "dbo"), resolver("foreign key", void 0, "dbo"), resolver("default", void 0, "dbo"), "default");
		({snapshotPath, migrationPath} = writeResult({
			snapshot: toJsonSnapshot(ddl2, [originUUID], renames),
			sqlStatements,
			renames,
			outFolder: out,
			init,
			breakpoints,
			type: "introspect",
			snapshots
		}));
	} else {
		snapshotPath = snapshots[snapshots.length - 1];
		if (text) (0, import_hanji.render)(`[${chalk.blue("i")}] No SQL generated, you already have migrations in project`);
	}
	if (text) (0, import_hanji.render)(`[${chalk.green("✓")}] Your schema file is ready ➜ ${chalk.bold.underline.blue(schemaFile)} 🚀`);
	return {
		schemaPath: schemaFile,
		snapshotPath,
		...migrationPath ? { migrationPath } : {}
	};
};
const introspect = async (db, filter, progress, migrations) => {
	return { schema: await (0, import_hanji.renderWithTask)(progress, fromDatabaseForDrizzle(db, filter, () => {}, migrations)) };
};
//#endregion
export { handle, introspect };
