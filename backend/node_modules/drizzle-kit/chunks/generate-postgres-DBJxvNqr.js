
import { C as checkSnapshots, D as describeConflictFix, E as describeAppliedFix, T as applyConflictFix, w as conflictError } from "./schema-DGFbUu6b.js";
import { H as postgresSchemaWarning, I as humanLog, M as explain, N as explainJsonOutput, V as postgresSchemaError, Vt as outputFormat, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { C as originUUID } from "./grammar-B3vKKcPp.js";
import { o as createDDL } from "./versions-jZYzyZXN.js";
import { a as leafFolders, l as withoutMigrations, s as readFolder } from "./folder-BIxrKJiF.js";
import { t as footprintsOf } from "./commutativity-BMBjzOsV.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { n as ddlDiffDry, t as ddlDiff } from "./diff-XqHGTscN.js";
import { r as prepareFromSchemaFiles } from "./drizzle-CxRKFwo7.js";
import { n as stateOfSchema, t as prepareSnapshot } from "./serializer-Dva0W3pV.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { randomUUID } from "crypto";
//#region src/cli/commands/generate-postgres.ts
const handle = async (config) => {
	const { out: outFolder } = config;
	const json = outputFormat() === "json";
	const stored = readFolder(outFolder);
	const { report, fix } = await checkSnapshots(stored.files, "postgresql");
	if (fix && !config.fixConflicts) throw conflictError(report, fix);
	const kept = withoutMigrations(stored, fix?.migrations ?? []);
	const prepared = await config.schemaSource.load();
	const { ddlCur, ddlPrev, metadata } = prepareSnapshot(kept, prepared);
	const prevIds = kept.leafIds;
	const parentFolders = leafFolders(kept);
	const snapshotOf = (state, deltas, footprints) => {
		const header = {
			version: "10",
			dialect: "postgres",
			id: randomUUID()
		};
		if (prevIds.length === 0) return {
			type: "base",
			...header,
			prevIds: [originUUID],
			footprints,
			ddl: state.entities.list()
		};
		return {
			type: "diff",
			...header,
			prevIds,
			footprints,
			deltas
		};
	};
	const deleteConflictingMigrations = () => {
		if (!fix || config.explain) return {};
		applyConflictFix(fix);
		humanLog(describeAppliedFix(fix));
		return {
			deleted_migrations: fix.migrations,
			...fix.customMigrations.length > 0 && { deleted_custom_migrations: fix.customMigrations }
		};
	};
	if (config.custom) return {
		...writeResult({
			snapshot: snapshotOf(ddlPrev, [], []),
			sqlStatements: [],
			outFolder,
			name: config.name,
			breakpoints: config.breakpoints,
			dialect: "postgresql",
			type: "custom",
			snapshots: [],
			parentFolders
		}),
		...deleteConflictingMigrations()
	};
	const { sqlStatements, groupedStatements, statements, deltas } = await ddlDiff(ddlPrev, ddlCur, resolver("schema", config.hints), resolver("enum", config.hints), resolver("sequence", config.hints), resolver("policy", config.hints), resolver("role", config.hints), resolver("table", config.hints), resolver("column", config.hints), resolver("view", config.hints), resolver("unique", config.hints), resolver("index", config.hints), resolver("check", config.hints), resolver("primary_key", config.hints), resolver("foreign key", config.hints), "default", metadata);
	if (config.hints.hasMissingHints()) return config.hints.toResponse();
	if (!config.explain) return {
		...writeResult({
			snapshot: snapshotOf(ddlCur, deltas, footprintsOf(groupedStatements)),
			sqlStatements,
			outFolder,
			name: config.name,
			breakpoints: config.breakpoints,
			dialect: "postgresql",
			snapshots: [],
			parentFolders
		}),
		...deleteConflictingMigrations()
	};
	if (json) {
		if (sqlStatements.length === 0) return {
			status: "no_changes",
			dialect: "postgresql",
			...fix && { fix }
		};
		return {
			...explainJsonOutput("postgresql", statements, []),
			...fix && { fix }
		};
	}
	const explainMessage = explain("postgres", groupedStatements, []);
	if (explainMessage) humanLog(explainMessage);
	if (fix) humanLog(describeConflictFix(fix, sqlStatements.length > 0));
	return {
		status: "ok",
		dialect: "postgresql"
	};
};
const handleExport = async (config) => {
	const { stage, ddl, metadata, errors, warnings } = stateOfSchema(await prepareFromSchemaFiles(config.filenames));
	if (!ddl || errors.length > 0) throw new CommandOutputCliError("export", errors.map((it) => postgresSchemaError(it)).join("\n"), {
		stage,
		dialect: "postgresql"
	});
	const { sqlStatements } = await ddlDiffDry(createDDL(), ddl, "default", metadata);
	return {
		statements: sqlStatements,
		warnings: warnings.map((it) => postgresSchemaWarning(it))
	};
};
//#endregion
export { handle, handleExport };
