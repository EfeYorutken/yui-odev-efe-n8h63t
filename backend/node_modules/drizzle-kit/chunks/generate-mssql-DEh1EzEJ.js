
import { I as humanLog, M as explain, N as explainJsonOutput, Vt as outputFormat, Wt as chalk, n as CommandOutputCliError, q as withStyle, z as mssqlSchemaError } from "./errors-CwHut8V4.js";
import { r as findLeafSnapshotIds, s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { n as snapshotValidator, t as drySnapshot } from "./snapshot-BRqQd68b.js";
import { i as interimToDDL, t as createDDL } from "./ddl-Bt9weAUG.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { ddlDiff, ddlDiffDry } from "./diff-7OuH-KnC.js";
import { fromDrizzleSchema, prepareFromSchemaFiles } from "./drizzle-D7Nir57O.js";
//#region src/dialects/mssql/serializer.ts
const prepareSnapshot = async (snapshots, filenames) => {
	const { readFileSync } = await import("fs");
	const { randomUUID } = await import("crypto");
	const prevSnapshot = snapshots.length === 0 ? drySnapshot : snapshotValidator.strict(JSON.parse(readFileSync(snapshots[snapshots.length - 1]).toString()));
	const ddlPrev = createDDL();
	for (const entry of prevSnapshot.ddl) ddlPrev.entities.push(entry);
	const res = await prepareFromSchemaFiles(filenames);
	const { schema, metadata, errors } = fromDrizzleSchema(res, () => true);
	if (errors.length > 0) {
		humanLog(errors.map((it) => mssqlSchemaError(it)).join("\n"));
		process.exit(1);
	}
	const { ddl: ddlCur, errors: errors2 } = interimToDDL(schema);
	if (errors2.length > 0) {
		humanLog(errors2.map((it) => mssqlSchemaError(it)).join("\n"));
		process.exit(1);
	}
	const id = randomUUID();
	const prevIds = snapshots.length === 0 ? [prevSnapshot.id] : findLeafSnapshotIds(snapshots);
	const snapshot = {
		version: "2",
		dialect: "mssql",
		id,
		prevIds,
		ddl: ddlCur.entities.list(),
		renames: []
	};
	const { id: _ignoredId, prevIds: _ignoredPrevIds, ...prevRest } = prevSnapshot;
	return {
		ddlPrev,
		ddlCur,
		metadata,
		snapshot,
		snapshotPrev: prevSnapshot,
		custom: {
			id,
			prevIds,
			...prevRest
		}
	};
};
//#endregion
//#region src/cli/commands/generate-mssql.ts
const handle = async (config) => {
	const { out: outFolder, filenames } = config;
	const json = outputFormat() === "json";
	const { snapshots } = prepareOutFolder(outFolder);
	const { ddlCur, ddlPrev, metadata, snapshot, custom } = await prepareSnapshot(snapshots, filenames);
	if (config.custom) return writeResult({
		snapshot: custom,
		sqlStatements: [],
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect: "mssql",
		type: "custom",
		renames: [],
		snapshots
	});
	const { sqlStatements, renames, groupedStatements, statements } = await ddlDiff(ddlPrev, ddlCur, resolver("schema", config.hints, "dbo"), resolver("table", config.hints, "dbo"), resolver("column", config.hints, "dbo"), resolver("view", config.hints, "dbo"), resolver("unique", config.hints, "dbo"), resolver("index", config.hints, "dbo"), resolver("check", config.hints, "dbo"), resolver("primary_key", config.hints, "dbo"), resolver("foreign key", config.hints, "dbo"), resolver("default", config.hints, "dbo"), "default", metadata);
	if (config.hints.hasMissingHints()) return config.hints.toResponse();
	const recreateIdentity = statements.find((it) => it.type === "recreate_identity_column");
	if (recreateIdentity && Boolean(recreateIdentity.column.identity?.to) && !recreateIdentity.column.identity?.from) humanLog(withStyle.warning(chalk.red.bold("You are about to add an identity property to an existing column.") + "\n" + chalk.red("This operation may result in data loss as the column must be recreated. Identity columns cannot be added to existing ones and do not permit manual value insertion.") + "\n" + chalk.red("All existing data in the column will be overwritten with new identity values")));
	if (!config.explain) return writeResult({
		snapshot,
		sqlStatements,
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect: "mssql",
		renames,
		snapshots
	});
	if (json) {
		if (sqlStatements.length === 0) return {
			status: "no_changes",
			dialect: "mssql"
		};
		return explainJsonOutput("mssql", statements, []);
	}
	const explainMessage = explain("mssql", groupedStatements, []);
	if (explainMessage) humanLog(explainMessage);
	return {
		status: "ok",
		dialect: "mssql"
	};
};
const handleExport = async (config) => {
	const res = await prepareFromSchemaFiles(config.filenames);
	const { schema, metadata, errors } = fromDrizzleSchema(res, () => true);
	if (errors.length > 0) throw new CommandOutputCliError("export", errors.map((it) => mssqlSchemaError(it)).join("\n"), {
		stage: "schema",
		dialect: "mssql"
	});
	const { ddl, errors: errors2 } = interimToDDL(schema);
	if (errors2.length > 0) throw new CommandOutputCliError("export", errors2.map((it) => mssqlSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "mssql"
	});
	const { sqlStatements } = await ddlDiffDry(createDDL(), ddl, "default", metadata);
	return {
		statements: sqlStatements,
		warnings: []
	};
};
//#endregion
export { handle, handleExport };
