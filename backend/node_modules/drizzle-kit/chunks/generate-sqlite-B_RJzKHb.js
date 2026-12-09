
import { G as warning, I as humanLog, M as explain, N as explainJsonOutput, U as sqliteSchemaError, Vt as outputFormat, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import { d as snapshotValidator, r as findLeafSnapshotIds, s as prepareOutFolder, u as drySqliteSnapshot } from "./utils-node-CmcOj8DH.js";
import { n as fromEntities, r as interimToDDL, t as createDDL } from "./ddl-crPXGVny.js";
import { n as ddlDiffDry, t as ddlDiff } from "./diff-DfXzWDmZ.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { n as fromDrizzleSchema, r as prepareFromSchemaFiles } from "./drizzle-BhvJ-tDD.js";
//#region src/dialects/sqlite/serializer.ts
const prepareSqliteSnapshot = async (snapshots, prepared, checkResult) => {
	const { readFileSync } = await import("fs");
	const { randomUUID } = await import("crypto");
	const latestSnapshot = snapshots.length === 0 ? drySqliteSnapshot : snapshotValidator.strict(JSON.parse(readFileSync(snapshots[snapshots.length - 1]).toString()));
	const branchParentSnapshot = checkResult?.parentSnapshot ? snapshotValidator.strict(checkResult.parentSnapshot) : null;
	const branchStatements = checkResult?.statements ?? [];
	const useBranchParent = branchParentSnapshot !== null && branchStatements.length > 0;
	const mergeLeafIds = (checkResult?.leafIds?.length ?? 0) > 1 ? checkResult?.leafIds : void 0;
	const prevSnapshot = useBranchParent ? generateLatestSnapshot(branchParentSnapshot, branchStatements) : latestSnapshot;
	const ddlPrev = createDDL();
	for (const entry of prevSnapshot.ddl) ddlPrev.entities.push(entry);
	const { tables, views } = prepared;
	const { schema: interim, metadata } = fromDrizzleSchema(tables, views);
	const { ddl: ddlCur, errors } = interimToDDL(interim);
	if (errors.length > 0) {
		humanLog(errors.map((it) => sqliteSchemaError(it)).join("\n\n"));
		process.exit();
	}
	const id = randomUUID();
	const prevIds = mergeLeafIds ? mergeLeafIds : snapshots.length === 0 ? [prevSnapshot.id] : findLeafSnapshotIds(snapshots);
	const snapshot = {
		version: "7",
		dialect: "sqlite",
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
/**
* Apply a list of JSON statements to a parent snapshot to derive the equivalent
* "latest" snapshot. Used to materialize the prev snapshot when generating a
* migration on top of a fork: the parent snapshot plus the merged statements
* from each open leaf form the effective parent for diffing the schema.
*/
function generateLatestSnapshot(snapshot, statements) {
	const ddl = fromEntities(snapshot.ddl.map((it) => ({ ...it })));
	const clearMetaFields = (value) => {
		if (!value || typeof value !== "object") return value;
		return Object.fromEntries(Object.entries(value).filter(([key]) => !key.startsWith("$")));
	};
	const push = (entity, row) => {
		entity.push(clearMetaFields(row));
	};
	const del = (entity, where) => {
		entity.delete(clearMetaFields(where));
	};
	const replace = (entity, left, right) => {
		del(entity, left);
		push(entity, right);
	};
	const dropTable = (name) => {
		ddl.tables.delete({ name });
		ddl.columns.delete({ table: name });
		ddl.indexes.delete({ table: name });
		ddl.pks.delete({ table: name });
		ddl.fks.delete({ table: name });
		ddl.fks.delete({ tableTo: name });
		ddl.uniques.delete({ table: name });
		ddl.checks.delete({ table: name });
	};
	const insertTableFull = (table) => {
		ddl.tables.push({ name: table.name });
		for (const column of table.columns) push(ddl.columns, column);
		for (const index of table.indexes) push(ddl.indexes, index);
		if (table.pk) push(ddl.pks, table.pk);
		for (const fk of table.fks) push(ddl.fks, fk);
		for (const unique of table.uniques) push(ddl.uniques, unique);
		for (const check of table.checks) push(ddl.checks, check);
	};
	for (const statement of statements) switch (statement.type) {
		case "create_table":
			insertTableFull(statement.table);
			break;
		case "drop_table":
			dropTable(statement.tableName);
			break;
		case "rename_table":
			ddl.tables.update({
				where: { name: statement.from },
				set: { name: statement.to }
			});
			ddl.entities.update({
				where: { table: statement.from },
				set: { table: statement.to }
			});
			ddl.fks.update({
				where: { tableTo: statement.from },
				set: { tableTo: statement.to }
			});
			break;
		case "recreate_table":
			dropTable(statement.from.name);
			insertTableFull(statement.to);
			break;
		case "add_column":
			push(ddl.columns, statement.column);
			if (statement.fk) push(ddl.fks, statement.fk);
			break;
		case "drop_column":
			del(ddl.columns, statement.column);
			break;
		case "rename_column":
			ddl.columns.update({
				where: {
					table: statement.table,
					name: statement.from
				},
				set: { name: statement.to }
			});
			ddl.indexes.update({
				where: { table: statement.table },
				set: { columns: (column) => !column.isExpression && column.value === statement.from ? {
					...column,
					value: statement.to
				} : column }
			});
			ddl.pks.update({
				where: { table: statement.table },
				set: { columns: (column) => column === statement.from ? statement.to : column }
			});
			ddl.fks.update({
				where: { table: statement.table },
				set: { columns: (column) => column === statement.from ? statement.to : column }
			});
			ddl.fks.update({
				where: { tableTo: statement.table },
				set: { columnsTo: (column) => column === statement.from ? statement.to : column }
			});
			ddl.uniques.update({
				where: { table: statement.table },
				set: { columns: (column) => column === statement.from ? statement.to : column }
			});
			break;
		case "recreate_column":
			replace(ddl.columns, {
				table: statement.column.table,
				name: statement.column.name
			}, statement.column);
			if (statement.fk) push(ddl.fks, statement.fk);
			break;
		case "create_index":
			push(ddl.indexes, statement.index);
			break;
		case "drop_index":
			del(ddl.indexes, statement.index);
			break;
		case "create_view":
			push(ddl.views, statement.view);
			break;
		case "drop_view":
			del(ddl.views, { name: statement.view.name });
			break;
		case "rename_view":
			ddl.views.update({
				where: { name: statement.from.name },
				set: { name: statement.to.name }
			});
			break;
		default: assertUnreachable(statement);
	}
	return {
		...snapshot,
		ddl: ddl.entities.list()
	};
}
//#endregion
//#region src/cli/commands/generate-sqlite.ts
const handle = async (config, checkResult) => {
	const dialect = config.dialect === "turso" ? "turso" : "sqlite";
	const json = outputFormat() === "json";
	const { out: outFolder } = config;
	const { snapshots } = prepareOutFolder(outFolder);
	const prepared = await config.schemaSource.load();
	const { ddlCur, ddlPrev, metadata, snapshot, custom } = await prepareSqliteSnapshot(snapshots, prepared, checkResult);
	if (config.custom) return writeResult({
		snapshot: custom,
		sqlStatements: [],
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect,
		bundle: config.bundle,
		type: "custom",
		renames: [],
		snapshots
	});
	const { sqlStatements, warnings, renames, groupedStatements, statements } = await ddlDiff(ddlPrev, ddlCur, resolver("table", config.hints), resolver("column", config.hints), "default", metadata);
	if (config.hints.hasMissingHints()) return config.hints.toResponse();
	if (!json) for (const w of warnings) warning(w);
	if (!config.explain) return writeResult({
		snapshot,
		sqlStatements,
		renames,
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect,
		bundle: config.bundle,
		driver: config.driver,
		snapshots
	});
	if (json) {
		if (sqlStatements.length === 0) return {
			status: "no_changes",
			dialect
		};
		return explainJsonOutput(dialect, statements, []);
	}
	const explainMessage = explain("sqlite", groupedStatements, []);
	if (explainMessage) humanLog(explainMessage);
	return {
		status: "ok",
		dialect
	};
};
const handleExport = async (config) => {
	const res = await prepareFromSchemaFiles(config.filenames);
	const { schema, metadata } = fromDrizzleSchema(res.tables, res.views);
	const { ddl, errors } = interimToDDL(schema);
	if (errors.length > 0) throw new CommandOutputCliError("export", errors.map((it) => sqliteSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "sqlite"
	});
	const { sqlStatements } = await ddlDiffDry(createDDL(), ddl, "default", metadata);
	return {
		statements: sqlStatements,
		warnings: []
	};
};
//#endregion
export { handle, handleExport };
