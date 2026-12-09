
import { B as mysqlSchemaError, I as humanLog, M as explain, N as explainJsonOutput, Vt as outputFormat, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { _ as snapshotValidator, g as drySnapshot, r as findLeafSnapshotIds, s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { r as interimToDDL, t as createDDL } from "./ddl-m6qC1LhM.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { n as ddlDiffDry, t as ddlDiff } from "./diff-BYSBpqoi.js";
import { fromDrizzleSchema, prepareFromSchemaFiles } from "./drizzle-DkqGyPrF.js";
//#region src/dialects/singlestore/serializer.ts
const prepareSnapshot = async (snapshots, filenames) => {
	const { readFileSync } = await import("fs");
	const { randomUUID } = await import("crypto");
	const prevSnapshot = snapshots.length === 0 ? drySnapshot : snapshotValidator.strict(JSON.parse(readFileSync(snapshots[snapshots.length - 1]).toString()));
	const ddlPrev = createDDL();
	for (const entry of prevSnapshot.ddl) ddlPrev.entities.push(entry);
	const res = await prepareFromSchemaFiles(filenames);
	const interim = fromDrizzleSchema(res.tables);
	const { ddl: ddlCur, errors: _errors2 } = interimToDDL(interim);
	const id = randomUUID();
	const prevIds = snapshots.length === 0 ? [prevSnapshot.id] : findLeafSnapshotIds(snapshots);
	const snapshot = {
		version: "2",
		dialect: "singlestore",
		id,
		prevIds,
		ddl: ddlCur.entities.list(),
		renames: []
	};
	const { id: _ignoredId, prevIds: _ignoredPrevIds, ...prevRest } = prevSnapshot;
	return {
		ddlPrev,
		ddlCur,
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
//#region src/cli/commands/generate-singlestore.ts
const handle = async (config) => {
	const { out: outFolder, filenames } = config;
	const json = outputFormat() === "json";
	const { snapshots } = prepareOutFolder(outFolder);
	const { ddlCur, ddlPrev, snapshot, custom } = await prepareSnapshot(snapshots, filenames);
	if (config.custom) return writeResult({
		snapshot: custom,
		sqlStatements: [],
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect: "singlestore",
		type: "custom",
		renames: [],
		snapshots
	});
	const { sqlStatements, renames, groupedStatements, statements } = await ddlDiff(ddlPrev, ddlCur, resolver("table", config.hints), resolver("column", config.hints), resolver("view", config.hints), "default");
	if (config.hints.hasMissingHints()) return config.hints.toResponse();
	if (!config.explain) return writeResult({
		snapshot,
		sqlStatements,
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect: "singlestore",
		renames,
		snapshots
	});
	if (json) {
		if (sqlStatements.length === 0) return {
			status: "no_changes",
			dialect: "singlestore"
		};
		return explainJsonOutput("singlestore", statements, []);
	}
	const explainMessage = explain("singlestore", groupedStatements, []);
	if (explainMessage) humanLog(explainMessage);
	return {
		status: "ok",
		dialect: "singlestore"
	};
};
const handleExport = async (config) => {
	const res = await prepareFromSchemaFiles(config.filenames);
	const schema = fromDrizzleSchema(res.tables);
	const { ddl, errors } = interimToDDL(schema);
	if (errors.length > 0) throw new CommandOutputCliError("export", errors.map((it) => mysqlSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "singlestore"
	});
	const { sqlStatements } = await ddlDiffDry(createDDL(), ddl);
	return {
		statements: sqlStatements,
		warnings: []
	};
};
//#endregion
export { handle, handleExport };
