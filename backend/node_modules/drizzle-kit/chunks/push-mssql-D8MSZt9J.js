
import { At as require_hanji, Bt as isInteractive, D as ProgressView, I as humanLog, M as explain, N as explainJsonOutput, Vt as outputFormat, Wt as chalk, kt as highlightSQL, n as CommandOutputCliError, w as EmptyProgressView, x as UnsupportedSchemaChangeError, z as mssqlSchemaError } from "./errors-CwHut8V4.js";
import { i as interimToDDL } from "./ddl-Bt9weAUG.js";
import { r as extractMssqlExisting } from "./drizzle-enzEGjSW.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { ddlDiff } from "./diff-7OuH-KnC.js";
import { fromDrizzleSchema, prepareFromSchemaFiles } from "./drizzle-D7Nir57O.js";
import { i as dropPrimaryKeyWarning, o as dropSchemaWarning, r as dropColumnWarning, s as dropTableWarning, u as tableNamesBeforeRenames } from "./warnings-Cxt3i0G0.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { t as Select } from "./selector-ui-D_vVjiVS.js";
//#region src/cli/commands/push-mssql.ts
var import_hanji = require_hanji();
const handle = async (filenames, verbose, credentials, filters, force, explain$1, migrations, hints) => {
	const json = outputFormat() === "json";
	const { connectToMsSQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
	const { introspect } = await import("./pull-mssql-DXRFa2eD.js");
	const { db } = await connectToMsSQL(credentials);
	const res = await prepareFromSchemaFiles(filenames);
	const existing = extractMssqlExisting(res.schemas, res.views);
	const filter = prepareEntityFilter("mssql", filters, existing);
	const { schema: schemaTo, metadata, errors } = fromDrizzleSchema(res, filter);
	if (errors.length > 0) throw new CommandOutputCliError("push", errors.map((it) => mssqlSchemaError(it)).join("\n"), { dialect: "mssql" });
	const { schema: schemaFrom } = await introspect(db, filter, json ? new EmptyProgressView() : new ProgressView("Pulling schema from database...", "Pulling schema from database..."), migrations);
	const { ddl: ddl1 } = interimToDDL(schemaFrom);
	const { ddl: ddl2, errors: errors1 } = interimToDDL(schemaTo);
	if (errors1.length > 0) throw new CommandOutputCliError("push", errors1.map((it) => mssqlSchemaError(it)).join("\n"), { dialect: "mssql" });
	const { sqlStatements, statements: jsonStatements, groupedStatements } = await ddlDiff(ddl1, ddl2, resolver("schema", hints, "dbo"), resolver("table", hints, "dbo"), resolver("column", hints, "dbo"), resolver("view", hints, "dbo"), resolver("unique", hints, "dbo"), resolver("index", hints, "dbo"), resolver("check", hints, "dbo"), resolver("primary_key", hints, "dbo"), resolver("foreign key", hints, "dbo"), resolver("default", hints, "dbo"), "push", metadata);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (sqlStatements.length === 0) {
		if (!json) (0, import_hanji.render)(`[${chalk.blue("i")}] No changes detected`);
		return {
			status: "no_changes",
			dialect: "mssql"
		};
	}
	const suggestionHints = await suggestions(db, jsonStatements, ddl2, hints);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (explain$1) {
		if (json) return explainJsonOutput("mssql", jsonStatements, suggestionHints);
		const explainMessage = explain("mssql", groupedStatements, suggestionHints);
		if (explainMessage) humanLog(explainMessage);
		return {
			status: "ok",
			dialect: "mssql"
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
		dialect: "mssql"
	};
};
const quote = (name) => `[${name}]`;
const quoteTable = ({ schema, name }) => {
	return schema && schema !== "dbo" ? `${quote(schema)}.${quote(name)}` : quote(name);
};
const suggestions = async (db, jsonStatements, ddl2, hints) => {
	const useHints = outputFormat() === "json" || !isInteractive();
	const grouped = [];
	const { identifier, label } = tableNamesBeforeRenames({
		schemas: jsonStatements.filter((it) => it.type === "rename_schema"),
		tables: jsonStatements.filter((it) => it.type === "rename_table"),
		moves: jsonStatements.filter((it) => it.type === "move_table")
	}, quoteTable);
	const filtered = jsonStatements.filter((it) => {
		if (it.type === "alter_column" && it.diff.generated) return false;
		return true;
	});
	for (const statement of filtered) {
		if (statement.type === "drop_table") {
			const id = identifier(statement.table, "dropped");
			const entity = [statement.table.schema ?? "dbo", statement.table.name];
			if (hints.matchConfirm("table", entity)) continue;
			if ((await db.query(`select top(1) 1 from ${id};`)).length > 0) {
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
			const table = {
				schema: column.schema,
				name: column.table
			};
			const entity = [
				column.schema ?? "dbo",
				column.table,
				column.name
			];
			if (hints.matchConfirm("column", entity)) continue;
			if ((await db.query(`select top(1) 1 from ${identifier(table, "kept")} where ${quote(column.name)} is not null;`)).length === 0) continue;
			if (useHints) hints.pushMissingHint({
				type: "confirm_data_loss",
				kind: "column",
				entity,
				reason: "non_empty"
			});
			else grouped.push({ hint: dropColumnWarning(quote(column.name), label(table)) });
			continue;
		}
		if (statement.type === "drop_schema") {
			const entity = [statement.name];
			if (hints.matchConfirm("schema", entity)) continue;
			const res = await db.query(`select count(*) as count from information_schema.tables where table_schema = '${statement.name}';`);
			const count = Number(res[0].count);
			if (count === 0) continue;
			if (useHints) hints.pushMissingHint({
				type: "confirm_data_loss",
				kind: "schema",
				entity,
				reason: "non_empty"
			});
			else grouped.push({ hint: dropSchemaWarning(quote(statement.name), count) });
			continue;
		}
		if (statement.type === "drop_pk") {
			const schema = statement.pk.schema ?? "dbo";
			const table = statement.pk.table;
			const id = identifier({
				schema,
				name: table
			}, "kept");
			const entity = [
				schema,
				table,
				statement.pk.name
			];
			if (hints.matchConfirm("primary_key", entity)) continue;
			if ((await db.query(`select top(1) 1 from ${id};`)).length > 0) {
				if (useHints) hints.pushMissingHint({
					type: "confirm_data_loss",
					kind: "primary_key",
					entity,
					reason: "non_empty"
				});
				else grouped.push({ hint: dropPrimaryKeyWarning(label({
					schema,
					name: table
				})) });
			}
			continue;
		}
		if (statement.type === "rename_column" && ddl2.checks.one({
			schema: statement.to.schema,
			table: statement.to.table
		})) {
			if (useHints) throw new UnsupportedSchemaChangeError({
				kind: "rename_blocked_by_check_constraint",
				schema: statement.to.schema ?? "dbo",
				table: statement.to.table,
				from: statement.from.name,
				to: statement.to.name
			});
			grouped.push({ hint: `You are trying to rename column from ${statement.from.name} to ${statement.to.name}, but it is not possible to rename a column if it is used in a check constraint on the table.\nTo rename the column, first drop the check constraint, then rename the column, and finally recreate the check constraint` });
			continue;
		}
		if (statement.type === "rename_schema") {
			if (useHints) throw new UnsupportedSchemaChangeError({
				kind: "rename_schema_unsupported",
				from: statement.from.name,
				to: statement.to.name,
				dialect: "mssql"
			});
			grouped.push({ hint: `You are trying to rename schema ${statement.from.name} to ${statement.to.name}, but it is not supported to rename a schema in mssql.\nYou should create new schema and transfer everything to it` });
			continue;
		}
	}
	return grouped;
};
//#endregion
export { handle, suggestions };
