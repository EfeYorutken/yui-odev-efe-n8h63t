
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { At as require_hanji, I as humanLog, T as IntrospectProgress, Vt as outputFormat, Wt as chalk, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { T as toJsonSnapshot, s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { i as mysqlToRelationsPull, r as interimToDDL, t as createDDL } from "./ddl-m6qC1LhM.js";
import { t as mockResolver } from "./mocks-BQyexv60.js";
import { t as ddlDiff } from "./diff-BZT4zAcI.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { n as summarizeSchemaMappingErrors, t as relationsToTypeScript } from "./pull-common-t6jd5N6l.js";
import { t as fromDatabaseForDrizzle } from "./introspect-BEkXtkYl.js";
import { t as ddlToTypeScript } from "./typescript-CC14Df0r.js";
import { writeFileSync } from "fs";
import { join } from "path";
//#region src/cli/commands/pull-mysql.ts
var pull_mysql_exports = /* @__PURE__ */ __exportAll({
	handle: () => handle,
	introspect: () => introspect
});
var import_hanji = require_hanji();
const handle = async (casing, out, breakpoints, credentials, filters, migrations, init, db) => {
	if (!db) {
		const { connectToMySQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		db = await connectToMySQL(credentials);
	}
	const text = outputFormat() === "text";
	const filter = prepareEntityFilter("mysql", filters, []);
	let schema;
	if (text) {
		const progress = new IntrospectProgress();
		({schema} = await introspect({
			db: db.db,
			database: db.database,
			progress,
			progressCallback: (stage, count, status) => {
				progress.update(stage, count, status);
			},
			filter,
			migrations
		}));
	} else schema = await fromDatabaseForDrizzle(db.db, db.database, filter, () => {}, migrations);
	const { ddl, errors } = interimToDDL(schema, "pull");
	if (errors.length > 0) throw new CommandOutputCliError("pull", "Failed to map the introspected schema", { errors: summarizeSchemaMappingErrors(errors) });
	const ts = ddlToTypeScript(ddl, schema.viewColumns, casing, "mysql");
	const relations = relationsToTypeScript(mysqlToRelationsPull(ddl), casing);
	const schemaFile = join(out, "schema.ts");
	writeFileSync(schemaFile, ts.file);
	const relationsFile = join(out, "relations.ts");
	writeFileSync(relationsFile, relations.file);
	humanLog();
	let snapshotPath;
	let migrationPath;
	const { snapshots } = prepareOutFolder(out);
	if (snapshots.length === 0) {
		const { sqlStatements } = await ddlDiff(createDDL(), ddl, mockResolver(/* @__PURE__ */ new Set()), mockResolver(/* @__PURE__ */ new Set()), mockResolver(/* @__PURE__ */ new Set()), "push");
		({snapshotPath, migrationPath} = writeResult({
			snapshot: toJsonSnapshot(ddl, [], []),
			sqlStatements,
			renames: [],
			init,
			outFolder: out,
			breakpoints,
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
const introspect = async (props) => {
	const { db, database, progress, filter, migrations } = props;
	const pcb = props.progressCallback ?? (() => {});
	return { schema: await (0, import_hanji.renderWithTask)(progress, fromDatabaseForDrizzle(db, database, filter, pcb, migrations)) };
};
//#endregion
export { pull_mysql_exports as n, introspect as t };
