
import { B as mysqlSchemaError, I as humanLog, M as explain, N as explainJsonOutput, Vt as outputFormat, n as CommandOutputCliError, q as withStyle } from "./errors-CwHut8V4.js";
import { p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import { C as snapshotValidator, S as drySnapshot, r as findLeafSnapshotIds, s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { r as interimToDDL, t as createDDL } from "./ddl-m6qC1LhM.js";
import { n as ddlDiffDry, t as ddlDiff } from "./diff-BZT4zAcI.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { fromDrizzleSchema, prepareFromSchemaFiles } from "./drizzle-Caca4opl.js";
import { a as dropReferencedPrimaryKeyWarning } from "./warnings-Cxt3i0G0.js";
//#region src/dialects/mysql/serializer.ts
const prepareSnapshot = async (snapshots, filenames, checkResult) => {
	const { readFileSync } = await import("fs");
	const { randomUUID } = await import("crypto");
	const latestSnapshot = snapshots.length === 0 ? drySnapshot : snapshotValidator.strict(JSON.parse(readFileSync(snapshots[snapshots.length - 1]).toString()));
	const branchParentSnapshot = checkResult?.parentSnapshot ? snapshotValidator.strict(checkResult.parentSnapshot) : null;
	const branchStatements = checkResult?.statements ?? [];
	const useBranchParent = branchParentSnapshot !== null && branchStatements.length > 0;
	const mergeLeafIds = (checkResult?.leafIds?.length ?? 0) > 1 ? checkResult?.leafIds : void 0;
	const prevSnapshot = useBranchParent ? generateLatestSnapshot(branchParentSnapshot, branchStatements) : latestSnapshot;
	const ddlPrev = createDDL();
	for (const entry of prevSnapshot.ddl) ddlPrev.entities.push(entry);
	const res = await prepareFromSchemaFiles(filenames);
	const { schema: interim, metadata } = fromDrizzleSchema(res.tables, res.views);
	const { ddl: ddlCur, errors: errors2 } = interimToDDL(interim);
	if (errors2.length > 0) {
		humanLog(errors2.map((it) => mysqlSchemaError(it)).join("\n"));
		process.exit(1);
	}
	const id = randomUUID();
	const prevIds = mergeLeafIds ? mergeLeafIds : snapshots.length === 0 ? [prevSnapshot.id] : findLeafSnapshotIds(snapshots);
	const snapshot = {
		version: "6",
		dialect: "mysql",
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
		},
		errors2
	};
};
function generateLatestSnapshot(snapshot, statements) {
	const ddl = createDDL();
	for (const entry of snapshot.ddl) ddl.entities.push(entry);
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
	for (const statement of statements) switch (statement.type) {
		case "create_table": {
			const table = statement.table;
			ddl.tables.push({ name: table.name });
			for (const column of table.columns) ddl.columns.push(column);
			for (const index of table.indexes) ddl.indexes.push(index);
			if (table.pk) ddl.pks.push(table.pk);
			for (const fk of table.fks) ddl.fks.push(fk);
			for (const check of table.checks) ddl.checks.push(check);
			break;
		}
		case "drop_table":
			ddl.tables.delete({ name: statement.table });
			ddl.columns.delete({ table: statement.table });
			ddl.indexes.delete({ table: statement.table });
			ddl.pks.delete({ table: statement.table });
			ddl.fks.delete({ table: statement.table });
			ddl.fks.delete({ tableTo: statement.table });
			ddl.checks.delete({ table: statement.table });
			break;
		case "rename_table":
			ddl.tables.update({
				where: { name: statement.from },
				set: { name: statement.to }
			});
			ddl.columns.update({
				where: { table: statement.from },
				set: { table: statement.to }
			});
			ddl.indexes.update({
				where: { table: statement.from },
				set: { table: statement.to }
			});
			ddl.pks.update({
				where: { table: statement.from },
				set: { table: statement.to }
			});
			ddl.fks.update({
				where: { table: statement.from },
				set: { table: statement.to }
			});
			ddl.fks.update({
				where: { tableTo: statement.from },
				set: { tableTo: statement.to }
			});
			ddl.checks.update({
				where: { table: statement.from },
				set: { table: statement.to }
			});
			break;
		case "add_column":
			push(ddl.columns, statement.column);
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
				set: { columns: (column) => column.value === statement.from ? {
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
			break;
		case "alter_column":
			replace(ddl.columns, statement.diff.$left, statement.column);
			break;
		case "recreate_column":
			replace(ddl.columns, statement.diff.$left, statement.diff.$right);
			break;
		case "create_index":
			push(ddl.indexes, statement.index);
			break;
		case "drop_index":
			del(ddl.indexes, statement.index);
			break;
		case "create_fk":
			push(ddl.fks, statement.fk);
			break;
		case "create_pk":
			push(ddl.pks, statement.pk);
			break;
		case "drop_pk":
			del(ddl.pks, statement.pk);
			break;
		case "drop_constraint":
			ddl.fks.delete({
				table: statement.table,
				name: statement.constraint
			});
			ddl.checks.delete({
				table: statement.table,
				name: statement.constraint
			});
			if (statement.constraint === "PRIMARY") ddl.pks.delete({
				table: statement.table,
				name: statement.constraint
			});
			break;
		case "create_view":
			push(ddl.views, statement.view);
			break;
		case "drop_view":
			del(ddl.views, { name: statement.name });
			break;
		case "rename_view":
			ddl.views.update({
				where: { name: statement.from },
				set: { name: statement.to }
			});
			break;
		case "alter_view":
			replace(ddl.views, statement.diff.$left, statement.view);
			break;
		case "create_check":
			push(ddl.checks, statement.check);
			break;
		default: assertUnreachable(statement);
	}
	return {
		...snapshot,
		ddl: ddl.entities.list()
	};
}
//#endregion
//#region src/cli/commands/generate-mysql.ts
const quote = (name) => `\`${name}\``;
const suggestions = (jsonStatements, ddl2) => {
	const grouped = {
		errors: [],
		hints: []
	};
	for (const statement of jsonStatements) {
		if (statement.type === "create_fk" && statement.cause !== "alter_pk") {
			const { columnsTo, table, tableTo, columns } = statement.fk;
			if (!ddl2.tables.one({ name: tableTo })) continue;
			const indexes = ddl2.indexes.list({
				isUnique: true,
				table: tableTo
			});
			const pk = ddl2.pks.one({ table: tableTo });
			const columnsToSet = new Set(columnsTo);
			const isUniqueFound = indexes.some((index) => {
				if (index.columns.length !== columnsToSet.size) return false;
				return index.columns.every((col) => columnsToSet.has(col.value));
			});
			if (pk && pk.columns.length === columnsToSet.size && pk.columns.every((col) => columnsToSet.has(col)) || isUniqueFound) continue;
			let composite = columnsTo.length > 1 ? "composite " : "";
			grouped.errors.push(`You are trying to add reference from ${quote(table)} (${columns.map(quote).join(", ")}) to ${quote(tableTo)} (${columnsTo.map(quote).join(", ")}). The referenced columns are not guaranteed to be unique together. A foreign key must point to a PRIMARY KEY or a set of columns with a UNIQUE constraint. You should add a ${composite}unique constraint to the referenced columns`);
			continue;
		}
		if (statement.type === "drop_pk") {
			const { table, columns } = statement.pk;
			const fks = ddl2.fks.list({ tableTo: table });
			const indexes = ddl2.indexes.list({ table });
			if (fks.filter((fk) => {
				if (fk.columnsTo.length !== columns.length) return false;
				return fk.columnsTo.every((fkCol) => columns.includes(fkCol));
			}).length === 0) continue;
			if (indexes.some((index) => {
				if (index.columns.length !== columns.length) return false;
				return index.columns.every((col) => columns.includes(col.value));
			})) continue;
			grouped.errors.push(dropReferencedPrimaryKeyWarning(quote(table), columns.map(quote)));
			continue;
		}
	}
	return grouped;
};
const handle = async (config, checkResult) => {
	const { out: outFolder, filenames } = config;
	const json = outputFormat() === "json";
	const { snapshots } = prepareOutFolder(outFolder);
	const { ddlCur, ddlPrev, metadata, snapshot, custom } = await prepareSnapshot(snapshots, filenames, checkResult);
	if (config.custom) return writeResult({
		snapshot: custom,
		sqlStatements: [],
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect: "mysql",
		type: "custom",
		renames: [],
		snapshots
	});
	const { sqlStatements, renames, groupedStatements, statements } = await ddlDiff(ddlPrev, ddlCur, resolver("table", config.hints), resolver("column", config.hints), resolver("view", config.hints), "default", metadata);
	if (config.hints.hasMissingHints()) return config.hints.toResponse();
	const { errors } = suggestions(statements, ddlCur);
	if (errors.length) throw new CommandOutputCliError("generate", errors.map((err) => withStyle.errorWarning(err)).join("\n\n"), {
		stage: "suggestions",
		dialect: "mysql"
	});
	if (config.explain) {
		if (json) {
			if (sqlStatements.length === 0) return {
				status: "no_changes",
				dialect: "mysql"
			};
			return explainJsonOutput("mysql", statements, []);
		}
		const explainMessage = explain("mysql", groupedStatements, []);
		if (explainMessage) humanLog(explainMessage);
		return {
			status: "ok",
			dialect: "mysql"
		};
	}
	return writeResult({
		snapshot,
		sqlStatements,
		outFolder,
		name: config.name,
		breakpoints: config.breakpoints,
		dialect: "mysql",
		renames,
		snapshots
	});
};
const handleExport = async (config) => {
	const res = await prepareFromSchemaFiles(config.filenames);
	const { schema, metadata } = fromDrizzleSchema(res.tables, res.views);
	const { ddl, errors } = interimToDDL(schema);
	if (errors.length > 0) throw new CommandOutputCliError("export", errors.map((it) => mysqlSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "mysql"
	});
	const { sqlStatements } = await ddlDiffDry(createDDL(), ddl, "default", metadata);
	return {
		statements: sqlStatements,
		warnings: []
	};
};
//#endregion
export { handle, handleExport };
