
import { A as cockroachSchemaWarning, I as humanLog, M as explain, N as explainJsonOutput, Vt as outputFormat, k as cockroachSchemaError, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { A as createDDL, D as snapshotValidator, E as drySnapshot, j as interimToDDL, r as findLeafSnapshotIds, s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { n as ddlDiffDry, t as ddlDiff } from "./diff-Cw5pPfsk.js";
import { n as prepareFromSchemaFiles, t as fromDrizzleSchema } from "./drizzle-DucCUuM4.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
//#region src/dialects/cockroach/serializer.ts
const prepareSnapshot = async (snapshots, filenames) => {
	const { readFileSync } = await import("fs");
	const { randomUUID } = await import("crypto");
	const prevSnapshot = snapshots.length === 0 ? drySnapshot : snapshotValidator.strict(JSON.parse(readFileSync(snapshots[snapshots.length - 1]).toString()));
	const ddlPrev = createDDL();
	for (const entry of prevSnapshot.ddl) ddlPrev.entities.push(entry);
	const res = await prepareFromSchemaFiles(filenames);
	const { schema, metadata, errors, warnings } = fromDrizzleSchema(res, () => true);
	if (warnings.length > 0) humanLog(warnings.map((it) => cockroachSchemaWarning(it)).join("\n\n"));
	if (errors.length > 0) {
		humanLog(errors.map((it) => cockroachSchemaError(it)).join("\n"));
		process.exit(1);
	}
	const { ddl: ddlCur, errors: errors2 } = interimToDDL(schema);
	if (errors2.length > 0) {
		humanLog(errors2.map((it) => cockroachSchemaError(it)).join("\n"));
		process.exit(1);
	}
	const id = randomUUID();
	const prevIds = snapshots.length === 0 ? [prevSnapshot.id] : findLeafSnapshotIds(snapshots);
	const snapshot = {
		version: "1",
		dialect: "cockroach",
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
//#region src/cli/commands/generate-cockroach.ts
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
		dialect: "cockroach",
		type: "custom",
		renames: [],
		snapshots
	});
	const { sqlStatements, renames, groupedStatements, statements } = await ddlDiff(ddlPrev, ddlCur, resolver("schema", config.hints), resolver("enum", config.hints), resolver("sequence", config.hints), resolver("policy", config.hints), resolver("table", config.hints), resolver("column", config.hints), resolver("view", config.hints), resolver("index", config.hints), resolver("check", config.hints), resolver("primary_key", config.hints), resolver("foreign key", config.hints), "default", metadata);
	if (config.hints.hasMissingHints()) return config.hints.toResponse();
	if (!config.explain) return writeResult({
		snapshot,
		sqlStatements,
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect: "cockroach",
		renames,
		snapshots
	});
	if (json) {
		if (sqlStatements.length === 0) return {
			status: "no_changes",
			dialect: "cockroach"
		};
		return explainJsonOutput("cockroach", statements, []);
	}
	const explainMessage = explain("cockroach", groupedStatements, []);
	if (explainMessage) humanLog(explainMessage);
	return {
		status: "ok",
		dialect: "cockroach"
	};
};
const handleExport = async (config) => {
	const res = await prepareFromSchemaFiles(config.filenames);
	const { schema, metadata, errors, warnings } = fromDrizzleSchema(res, () => true);
	if (errors.length > 0) throw new CommandOutputCliError("export", errors.map((it) => cockroachSchemaError(it)).join("\n"), {
		stage: "schema",
		dialect: "cockroach"
	});
	const { ddl, errors: errors2 } = interimToDDL(schema);
	if (errors2.length > 0) throw new CommandOutputCliError("export", errors2.map((it) => cockroachSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "cockroach"
	});
	const { sqlStatements } = await ddlDiffDry(createDDL(), ddl, "default", metadata);
	return {
		statements: sqlStatements,
		warnings: warnings.map((it) => cockroachSchemaWarning(it))
	};
};
//#endregion
export { handle, handleExport };
