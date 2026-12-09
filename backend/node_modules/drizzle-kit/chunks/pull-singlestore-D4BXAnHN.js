
import { At as require_hanji, I as humanLog, T as IntrospectProgress, Vt as outputFormat, Wt as chalk, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { s as prepareOutFolder, v as toJsonSnapshot } from "./utils-node-CmcOj8DH.js";
import { i as mysqlToRelationsPull, r as interimToDDL, t as createDDL } from "./ddl-m6qC1LhM.js";
import { t as mockResolver } from "./mocks-BQyexv60.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { t as ddlDiff } from "./diff-BYSBpqoi.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { n as summarizeSchemaMappingErrors, t as relationsToTypeScript } from "./pull-common-t6jd5N6l.js";
import { t as fromDatabaseForDrizzle } from "./introspect-BEkXtkYl.js";
import { t as ddlToTypeScript } from "./typescript-CC14Df0r.js";
import { writeFileSync } from "fs";
import { join } from "path";
//#region src/cli/commands/pull-singlestore.ts
var import_hanji = require_hanji();
const handle = async (casing, out, breakpoints, credentials, filters, migrations, init, db) => {
	if (!db) {
		const { connectToSingleStore } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		db = await connectToSingleStore(credentials);
	}
	const text = outputFormat() === "text";
	const filter = prepareEntityFilter("singlestore", filters, []);
	let res;
	if (text) {
		const progress = new IntrospectProgress();
		const task = fromDatabaseForDrizzle(db.db, db.database, filter, (stage, count, status) => {
			progress.update(stage, count, status);
		}, migrations);
		res = await (0, import_hanji.renderWithTask)(progress, task);
	} else res = await fromDatabaseForDrizzle(db.db, db.database, filter, () => {}, migrations);
	const { ddl, errors } = interimToDDL(res);
	if (errors.length > 0) throw new CommandOutputCliError("pull", "Failed to map the introspected schema", { errors: summarizeSchemaMappingErrors(errors) });
	const ts = ddlToTypeScript(ddl, res.viewColumns, casing, "singlestore");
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
//#endregion
export { handle };
