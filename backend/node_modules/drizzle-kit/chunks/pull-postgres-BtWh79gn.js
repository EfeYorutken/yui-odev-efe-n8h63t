
import { At as require_hanji, I as humanLog, T as IntrospectProgress, Vt as outputFormat, Wt as chalk, n as CommandOutputCliError, q as withStyle } from "./errors-CwHut8V4.js";
import { C as originUUID } from "./grammar-B3vKKcPp.js";
import { x as toJsonBaseSnapshot } from "./utils-node-CmcOj8DH.js";
import { c as interimToDDL, l as postgresToRelationsPull, o as createDDL } from "./versions-jZYzyZXN.js";
import { o as readEntries, t as assertHistory } from "./folder-BIxrKJiF.js";
import { t as footprintsOf } from "./commutativity-BMBjzOsV.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { t as ddlDiff } from "./diff-XqHGTscN.js";
import { o as splitPulledProcedures } from "./model-8t9CBEF5.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { n as summarizeSchemaMappingErrors, r as ddlToTypeScript, t as relationsToTypeScript } from "./pull-common-t6jd5N6l.js";
import { fromDatabaseForDrizzle } from "./introspect-BU6p02rH.js";
import { writeFileSync } from "fs";
import { join } from "path";
//#region src/cli/commands/pull-postgres.ts
var import_hanji = require_hanji();
const handle = async (casing, out, breakpoints, credentials, filtersConfig, migrations, init, db) => {
	const entries = readEntries(out);
	assertHistory(entries);
	const snapshots = entries.map((it) => it.path);
	if (!db) {
		const { preparePostgresDB } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		db = await preparePostgresDB(credentials);
	}
	const text = outputFormat() === "text";
	const entityFilter = prepareEntityFilter("postgresql", filtersConfig, []);
	let res;
	if (text) {
		const progress = new IntrospectProgress(true);
		({schema: res} = await (0, import_hanji.renderWithTask)(progress, introspect(db, entityFilter, progress, (stage, count, status) => {
			progress.update(stage, count, status);
		}, migrations)));
	} else res = await fromDatabaseForDrizzle(db, entityFilter, () => {}, migrations);
	const { supported, unsupported: unsupportedProcedures } = splitPulledProcedures(res.procedures, res.unsupportedProcedures, res.procedureDefinitions);
	res.procedures = supported;
	for (const it of unsupportedProcedures) humanLog(withStyle.warning(`Procedure "${it.schema}"."${it.name}" is pulled as unsupported: ${it.reason}`));
	const { ddl: ddl2, errors } = interimToDDL(res);
	if (errors.length > 0) throw new CommandOutputCliError("pull", "Failed to map the introspected schema", { errors: summarizeSchemaMappingErrors(errors) });
	const ts = ddlToTypeScript(ddl2, res.viewColumns, casing, unsupportedProcedures);
	const relationsTs = relationsToTypeScript(postgresToRelationsPull(ddl2), casing);
	const schemaFile = join(out, "schema.ts");
	writeFileSync(schemaFile, ts.file);
	const relationsFile = join(out, "relations.ts");
	writeFileSync(relationsFile, relationsTs.file);
	humanLog();
	let snapshotPath;
	let migrationPath;
	if (snapshots.length === 0) {
		const { sqlStatements, groupedStatements } = await ddlDiff(createDDL(), ddl2, resolver("schema"), resolver("enum"), resolver("sequence"), resolver("policy"), resolver("role"), resolver("table"), resolver("column"), resolver("view"), resolver("unique"), resolver("index"), resolver("check"), resolver("primary_key"), resolver("foreign key"), "push");
		({snapshotPath, migrationPath} = writeResult({
			snapshot: toJsonBaseSnapshot(ddl2, [originUUID], footprintsOf(groupedStatements)),
			sqlStatements,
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
const introspect = async (db, filter, progress, callback = () => {}, migrations) => {
	return { schema: await (0, import_hanji.renderWithTask)(progress, fromDatabaseForDrizzle(db, filter, callback, migrations)) };
};
//#endregion
export { handle, introspect };
