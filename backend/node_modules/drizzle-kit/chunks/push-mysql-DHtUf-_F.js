
import { At as require_hanji, B as mysqlSchemaError, Bt as isInteractive, D as ProgressView, I as humanLog, M as explain, N as explainJsonOutput, Vt as outputFormat, Wt as chalk, kt as highlightSQL, n as CommandOutputCliError, w as EmptyProgressView, x as UnsupportedSchemaChangeError } from "./errors-CwHut8V4.js";
import { r as interimToDDL } from "./ddl-m6qC1LhM.js";
import { t as ddlDiff } from "./diff-BZT4zAcI.js";
import { i as extractMysqlExisting } from "./drizzle-enzEGjSW.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { a as dropReferencedPrimaryKeyWarning, i as dropPrimaryKeyWarning, l as nameWithRename, n as changeColumnTypeWarning, r as dropColumnWarning, s as dropTableWarning, u as tableNamesBeforeRenames } from "./warnings-Cxt3i0G0.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { t as introspect } from "./pull-mysql-D6rm_dFw.js";
import { t as Select } from "./selector-ui-D_vVjiVS.js";
import { t as connectToMySQL } from "./connections-DYgYFefG.js";
//#region src/cli/commands/push-mysql.ts
var import_hanji = require_hanji();
const handle = async (filenames, credentials, verbose, force, filters, explain$1, migrations, hints) => {
	const json = outputFormat() === "json";
	const { prepareFromSchemaFiles, fromDrizzleSchema } = await import("./drizzle-Caca4opl.js");
	const res = await prepareFromSchemaFiles(filenames);
	const existing = extractMysqlExisting(res.views);
	const filter = prepareEntityFilter("mysql", filters, existing);
	const { db, database } = await connectToMySQL(credentials);
	const progress = json ? new EmptyProgressView() : new ProgressView("Pulling schema from database...", "Pulling schema from database...");
	const { schema: interimFromDB } = await introspect({
		db,
		database,
		progress,
		filter,
		migrations
	});
	const { schema: interimFromFiles, metadata } = fromDrizzleSchema(res.tables, res.views);
	const { ddl: ddl1 } = interimToDDL(interimFromDB, "pull");
	const { ddl: ddl2, errors: errors1 } = interimToDDL(interimFromFiles);
	if (errors1.length > 0) throw new CommandOutputCliError("push", errors1.map((it) => mysqlSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "mysql"
	});
	const { sqlStatements, statements, groupedStatements } = await ddlDiff(ddl1, ddl2, resolver("table", hints), resolver("column", hints), resolver("view", hints), "push", metadata);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (sqlStatements.length === 0) {
		if (!json) (0, import_hanji.render)(`[${chalk.blue("i")}] No changes detected`);
		return {
			status: "no_changes",
			dialect: "mysql"
		};
	}
	const suggestionHints = await suggestions(db, statements, ddl2, hints);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (explain$1) {
		if (json) return explainJsonOutput("mysql", statements, suggestionHints);
		const explainMessage = explain("mysql", groupedStatements, suggestionHints);
		if (explainMessage) humanLog(explainMessage);
		return {
			status: "ok",
			dialect: "mysql"
		};
	}
	if (!force && !json && isInteractive() && suggestionHints.length > 0) {
		const { data } = await (0, import_hanji.render)(new Select(["No, abort", "Yes, I want to execute all statements"]));
		if (data?.index === 0) {
			(0, import_hanji.render)(`[${chalk.red("x")}] All changes were aborted`);
			process.exit(0);
		}
	}
	const lossStatements = suggestionHints.map((x) => x.statement).filter((x) => typeof x !== "undefined");
	for (const statement of [...lossStatements, ...sqlStatements]) {
		if (verbose) humanLog(highlightSQL(statement));
		await db.query(statement);
	}
	if (!json) (0, import_hanji.render)(`[${chalk.green("✓")}] Changes applied`);
	return {
		status: "ok",
		dialect: "mysql"
	};
};
const quote = (name) => `\`${name}\``;
const suggestions = async (db, jsonStatements, ddl2, hints) => {
	const useHints = outputFormat() === "json" || !isInteractive();
	const grouped = [];
	const { identifier, label } = tableNamesBeforeRenames({ tables: jsonStatements.filter((it) => it.type === "rename_table") }, (it) => quote(it.name));
	const filtered = jsonStatements.filter((it) => {
		if (it.type === "alter_column" && it.diff.generated) return false;
		return true;
	});
	for (const statement of filtered) {
		if (statement.type === "drop_table") {
			const id = identifier({ name: statement.table }, "dropped");
			const entity = ["public", statement.table];
			if (hints.matchConfirm("table", entity)) continue;
			if ((await db.query(`select 1 from ${id} limit 1`)).length > 0) {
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
			const column = statement.column;
			const table = { name: column.table };
			const entity = [
				"public",
				column.table,
				column.name
			];
			if (hints.matchConfirm("column", entity)) continue;
			if ((await db.query(`select 1 from ${identifier(table, "kept")} where ${quote(column.name)} is not null limit 1`)).length === 0) continue;
			if (useHints) hints.pushMissingHint({
				type: "confirm_data_loss",
				kind: "column",
				entity,
				reason: "non_empty"
			});
			else grouped.push({ hint: dropColumnWarning(quote(column.name), label(table)) });
			continue;
		}
		if (statement.type === "drop_pk") {
			const { table, columns } = statement.pk;
			const id = identifier({ name: table }, "kept");
			const entity = [
				"public",
				table,
				statement.pk.name
			];
			if (hints.matchConfirm("primary_key", entity)) continue;
			if ((await db.query(`select 1 from ${id} limit 1`)).length > 0) {
				if (useHints) hints.pushMissingHint({
					type: "confirm_data_loss",
					kind: "primary_key",
					entity,
					reason: "non_empty"
				});
				else grouped.push({ hint: dropPrimaryKeyWarning(label({ name: table })) });
			}
			const fks = ddl2.fks.list({ tableTo: table });
			const indexes = ddl2.indexes.list({
				isUnique: true,
				table
			});
			const fkFound = fks.filter((fk) => {
				if (fk.columnsTo.length !== columns.length) return false;
				return fk.columnsTo.every((fkCol) => columns.includes(fkCol));
			});
			if (fkFound.length === 0) continue;
			if (indexes.some((index) => {
				if (index.columns.length !== columns.length) return false;
				return index.columns.every((col) => columns.includes(col.value));
			})) continue;
			if (useHints) throw new UnsupportedSchemaChangeError({
				kind: "drop_pk_dependency",
				table,
				columns,
				blocking_fks: fkFound.map((fk) => fk.name)
			});
			grouped.push({ hint: dropReferencedPrimaryKeyWarning(label({ name: table }), columns.map(quote)) });
			continue;
		}
		if (statement.type === "alter_column") {
			if (statement.diff.type) {
				const entity = [
					"public",
					statement.column.table,
					statement.column.name
				];
				if (!hints.matchConfirm("column", entity)) {
					if (useHints) hints.pushMissingHint({
						type: "confirm_data_loss",
						kind: "column",
						entity,
						reason: "type_change",
						reason_details: {
							from: statement.diff.type.from,
							to: statement.diff.type.to
						}
					});
					else grouped.push({ hint: changeColumnTypeWarning(nameWithRename(quote(statement.origin.column), quote(statement.column.name)), label({ name: statement.column.table }), statement.diff.type.from, statement.diff.type.to) });
				}
			}
			continue;
		}
		if (statement.type === "create_fk" && statement.cause !== "alter_pk") {
			const { columnsTo, table, tableTo, columns } = statement.fk;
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
			throw new UnsupportedSchemaChangeError({
				kind: "fk_target_not_unique",
				table,
				columns,
				table_to: tableTo,
				columns_to: columnsTo
			});
		}
	}
	return grouped;
};
//#endregion
export { handle, suggestions };
