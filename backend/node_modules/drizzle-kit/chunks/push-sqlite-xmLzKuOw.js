
import { At as require_hanji, Bt as isInteractive, D as ProgressView, I as humanLog, M as explain, N as explainJsonOutput, U as sqliteSchemaError, Vt as outputFormat, Wt as chalk, kt as highlightSQL, n as CommandOutputCliError, w as EmptyProgressView } from "./errors-CwHut8V4.js";
import { r as interimToDDL } from "./ddl-crPXGVny.js";
import { t as ddlDiff } from "./diff-DfXzWDmZ.js";
import { o as extractSqliteExisting } from "./drizzle-enzEGjSW.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { n as fromDrizzleSchema } from "./drizzle-BhvJ-tDD.js";
import { r as dropColumnWarning, s as dropTableWarning, t as addNotNullColumnWarning, u as tableNamesBeforeRenames } from "./warnings-Cxt3i0G0.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { t as Select } from "./selector-ui-D_vVjiVS.js";
//#region src/cli/commands/push-sqlite.ts
var import_hanji = require_hanji();
const handle = async (db, schemaSource, verbose, credentials, filters, force, explain$1, migrations, dialect, hints) => {
	const json = outputFormat() === "json";
	const { introspect: sqliteIntrospect } = await import("./pull-sqlite-DUj97F4-.js");
	const res = await schemaSource.load();
	const existing = extractSqliteExisting(res.views);
	const filter = prepareEntityFilter("sqlite", filters, existing);
	const { schema: schemaTo, metadata } = fromDrizzleSchema(res.tables, res.views);
	const { ddl: ddl2, errors: errors1 } = interimToDDL(schemaTo);
	if (errors1.length > 0) throw new CommandOutputCliError("push", errors1.map((it) => sqliteSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect
	});
	const { ddl: ddl1 } = await sqliteIntrospect(db, filter, json ? new EmptyProgressView() : new ProgressView("Pulling schema from database...", "Pulling schema from database..."), () => {}, migrations);
	const { sqlStatements, statements, groupedStatements } = await ddlDiff(ddl1, ddl2, resolver("table", hints), resolver("column", hints), "push", metadata);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (sqlStatements.length === 0) {
		if (!json) (0, import_hanji.render)(`\n[${chalk.blue("i")}] No changes detected`);
		return {
			status: "no_changes",
			dialect
		};
	}
	const suggestionHints = await suggestions(db, statements, hints);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (explain$1) {
		if (json) return explainJsonOutput(dialect, statements, suggestionHints);
		const explainMessage = explain("sqlite", groupedStatements, suggestionHints);
		if (explainMessage) humanLog(explainMessage);
		return {
			status: "ok",
			dialect
		};
	}
	if (!force && !json && isInteractive() && suggestionHints.length > 0) {
		const { data } = await (0, import_hanji.render)(new Select(["No, abort", "Yes, I want to execute all statements"]));
		if (data?.index === 0) {
			(0, import_hanji.render)(`[${chalk.red("x")}] All changes were aborted`);
			process.exit(0);
		}
	}
	const allStatements = [...suggestionHints.map((x) => x.statement).filter((x) => typeof x !== "undefined"), ...sqlStatements];
	if (verbose) humanLog(highlightSQL(allStatements.join("\n")));
	await db.batch(allStatements);
	if (!json) (0, import_hanji.render)(`[${chalk.green("✓")}] Changes applied`);
	return {
		status: "ok",
		dialect
	};
};
const quote = (name) => `"${name}"`;
const suggestions = async (connection, jsonStatements, hints) => {
	const useHints = outputFormat() === "json" || !isInteractive();
	const grouped = [];
	const { identifier, label } = tableNamesBeforeRenames({ tables: jsonStatements.filter((it) => it.type === "rename_table") }, (it) => quote(it.name));
	const addNotNullColumnHint = async (table, column) => {
		const entity = [
			"public",
			table,
			column
		];
		const id = identifier({ name: table }, "kept");
		const tableNonEmpty = (await connection.query(`select 1 from ${id} limit 1`)).length > 0;
		const loss = {
			hint: addNotNullColumnWarning(quote(column), label({ name: table })),
			statement: `DELETE FROM ${id} where true;`
		};
		if (hints.matchConfirm("add_not_null", entity)) {
			if (tableNonEmpty) grouped.push(loss);
			return;
		}
		if (tableNonEmpty) {
			if (useHints) hints.pushMissingHint({
				type: "confirm_data_loss",
				kind: "add_not_null",
				entity,
				reason: "table_recreate"
			});
			else grouped.push(loss);
		}
	};
	for (const statement of jsonStatements) {
		if (statement.type === "drop_table") {
			const name = statement.tableName;
			const id = identifier({ name }, "dropped");
			const entity = ["public", name];
			if (hints.matchConfirm("table", entity)) continue;
			if ((await connection.query(`select 1 from ${id} limit 1;`)).length > 0) {
				if (useHints) hints.pushMissingHint({
					type: "confirm_data_loss",
					kind: "table",
					entity,
					reason: "non_empty"
				});
				else grouped.push({ hint: dropTableWarning(id) });
			}
			continue;
		}
		if (statement.type === "drop_column") {
			const { table, name } = statement.column;
			const entity = [
				"public",
				table,
				name
			];
			if (hints.matchConfirm("column", entity)) continue;
			if ((await connection.query(`select 1 from ${identifier({ name: table }, "kept")} where ${quote(name)} is not null limit 1;`)).length > 0) {
				if (useHints) hints.pushMissingHint({
					type: "confirm_data_loss",
					kind: "column",
					entity,
					reason: "non_empty"
				});
				else grouped.push({ hint: dropColumnWarning(quote(name), label({ name: table })) });
			}
			continue;
		}
		if (statement.type === "add_column" && statement.column.notNull && !statement.column.default) {
			await addNotNullColumnHint(statement.column.table, statement.column.name);
			continue;
		}
		if (statement.type === "recreate_table") {
			const table = { name: statement.from.name };
			const addedNotNullColumns = statement.to.columns.filter((col) => !statement.from.columns.some((c) => c.name === col.name) && col.notNull && !col.default && !col.generated);
			for (const addedColumn of addedNotNullColumns) await addNotNullColumnHint(table.name, addedColumn.name);
			const droppedColumns = statement.from.columns.filter((col) => !statement.to.columns.some((c) => c.name === col.name));
			for (const droppedColumn of droppedColumns) {
				const entity = [
					"public",
					table.name,
					droppedColumn.name
				];
				if (hints.matchConfirm("column", entity)) continue;
				if ((await connection.query(`select 1 from ${identifier(table, "kept")} where ${quote(droppedColumn.name)} is not null limit 1`)).length === 0) continue;
				if (useHints) hints.pushMissingHint({
					type: "confirm_data_loss",
					kind: "column",
					entity,
					reason: "non_empty"
				});
				else grouped.push({ hint: dropColumnWarning(quote(droppedColumn.name), label(table)) });
			}
		}
	}
	return grouped;
};
//#endregion
export { handle, suggestions };
