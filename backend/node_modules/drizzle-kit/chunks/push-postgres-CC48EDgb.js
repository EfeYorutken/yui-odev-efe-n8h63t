
import { At as require_hanji, Bt as isInteractive, D as ProgressView, H as postgresSchemaWarning, I as humanLog, M as explain, N as explainJsonOutput, V as postgresSchemaError, Vt as outputFormat, Wt as chalk, kt as highlightSQL, n as CommandOutputCliError, w as EmptyProgressView } from "./errors-CwHut8V4.js";
import { c as interimToDDL } from "./versions-jZYzyZXN.js";
import { t as ddlDiff } from "./diff-XqHGTscN.js";
import { s as unsupportedProcedureKey } from "./model-8t9CBEF5.js";
import { a as extractPostgresExisting } from "./drizzle-enzEGjSW.js";
import { n as fromDrizzleSchema } from "./drizzle-CxRKFwo7.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { c as dropViewWarning, i as dropPrimaryKeyWarning, o as dropSchemaWarning, r as dropColumnWarning, s as dropTableWarning, u as tableNamesBeforeRenames } from "./warnings-Cxt3i0G0.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { t as Select } from "./selector-ui-D_vVjiVS.js";
//#region src/cli/commands/push-postgres.ts
var import_hanji = require_hanji();
const handle = async (schemaSource, verbose, credentials, filters, force, explain$1, migrations, hints) => {
	const json = outputFormat() === "json";
	const { preparePostgresDB } = await import("./connections-DYgYFefG.js").then((n) => n.n);
	const { introspect } = await import("./pull-postgres-BtWh79gn.js");
	const db = await preparePostgresDB(credentials);
	const res = await schemaSource.load();
	const existing = extractPostgresExisting(res.schemas, res.views, res.matViews);
	const entityFilter = prepareEntityFilter("postgresql", filters, existing);
	const { schema: schemaTo, metadata, errors, warnings } = fromDrizzleSchema(res, entityFilter);
	if (warnings.length > 0) humanLog(warnings.map((it) => postgresSchemaWarning(it)).join("\n\n"));
	if (errors.length > 0) throw new CommandOutputCliError("push", errors.map((it) => postgresSchemaError(it)).join("\n"), {
		stage: "schema",
		dialect: "postgresql"
	});
	const { schema: schemaFrom } = await introspect(db, entityFilter, json ? new EmptyProgressView() : new ProgressView("Pulling schema from database...", "Pulling schema from database..."), () => {}, migrations);
	if (schemaTo.procedures.length === 0) schemaFrom.procedures = [];
	const unsupported = new Set((res.unsupportedProcedures ?? []).map((it) => unsupportedProcedureKey(it.definition)).filter((it) => it !== void 0).map((it) => `${it.schema}.${it.name}`));
	schemaFrom.procedures = schemaFrom.procedures.filter((it) => !unsupported.has(`${it.schema}.${it.name}`));
	const { ddl: ddl1 } = interimToDDL(schemaFrom);
	const { ddl: ddl2, errors: errors1 } = interimToDDL(schemaTo);
	if (errors1.length > 0) throw new CommandOutputCliError("push", errors1.map((it) => postgresSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "postgresql"
	});
	const { sqlStatements, statements: jsonStatements, groupedStatements } = await ddlDiff(ddl1, ddl2, resolver("schema", hints), resolver("enum", hints), resolver("sequence", hints), resolver("policy", hints), resolver("role", hints), resolver("table", hints), resolver("column", hints), resolver("view", hints), resolver("unique", hints), resolver("index", hints), resolver("check", hints), resolver("primary_key", hints), resolver("foreign key", hints), "push", metadata);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (sqlStatements.length === 0) {
		if (!json) (0, import_hanji.render)(`[${chalk.blue("i")}] No changes detected`);
		return {
			status: "no_changes",
			dialect: "postgresql"
		};
	}
	const dataLossHints = await suggestions(db, jsonStatements, hints);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (explain$1) {
		if (json) return explainJsonOutput("postgresql", jsonStatements, dataLossHints);
		const explainMessage = explain("postgres", groupedStatements, dataLossHints);
		if (explainMessage) humanLog(explainMessage);
		return {
			status: "ok",
			dialect: "postgresql"
		};
	}
	if (!force && !json && isInteractive() && dataLossHints.length > 0) {
		const { data } = await (0, import_hanji.render)(new Select(["No, abort", "Yes, I want to execute all statements"]));
		if (data?.index === 0) {
			(0, import_hanji.render)(`[${chalk.red("x")}] All changes were aborted`);
			process.exit(0);
		}
	}
	const lossStatements = dataLossHints.map((x) => x.statement).filter((x) => typeof x !== "undefined");
	for (const statement of [...lossStatements, ...sqlStatements]) {
		if (verbose) humanLog(highlightSQL(statement));
		await db.query(statement);
	}
	if (!json) (0, import_hanji.render)(`[${chalk.green("✓")}] Changes applied`);
	return {
		status: "ok",
		dialect: "postgresql"
	};
};
const quote = (name) => `"${name}"`;
const quoteTable = ({ schema, name }) => {
	return schema && schema !== "public" ? `${quote(schema)}.${quote(name)}` : quote(name);
};
const suggestions = async (db, jsonStatements, hints) => {
	const useHints = outputFormat() === "json" || !isInteractive();
	const grouped = [];
	const { identifier, label } = tableNamesBeforeRenames({
		schemas: jsonStatements.filter((it) => it.type === "rename_schema"),
		tables: jsonStatements.filter((it) => it.type === "rename_table"),
		moves: jsonStatements.filter((it) => it.type === "move_table")
	}, quoteTable);
	const filtered = jsonStatements.filter((it) => {
		if (it.type === "drop_view" && it.cause) return false;
		if (it.type === "alter_column" && it.diff.generated) return false;
		return true;
	});
	for (const statement of filtered) {
		if (statement.type === "drop_table") {
			const id = identifier(statement.table, "dropped");
			const entity = [statement.table.schema, statement.table.name];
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
		if (statement.type === "drop_view" && statement.view.materialized) {
			const id = identifier(statement.view, "dropped");
			const entity = [statement.view.schema, statement.view.name];
			if (hints.matchConfirm("view", entity)) continue;
			if ((await db.query(`select 1 from ${id} limit 1`)).length === 0) continue;
			if (useHints) hints.pushMissingHint({
				type: "confirm_data_loss",
				kind: "view",
				entity,
				reason: "non_empty"
			});
			else grouped.push({ hint: dropViewWarning(id) });
			continue;
		}
		if (statement.type === "drop_column") {
			const column = statement.column;
			const table = {
				schema: column.schema,
				name: column.table
			};
			const entity = [
				column.schema,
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
			const schema = statement.pk.schema ?? "public";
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
			if ((await db.query(`select 1 from ${id} limit 1`)).length === 0) continue;
			if (useHints) {
				hints.pushMissingHint({
					type: "confirm_data_loss",
					kind: "primary_key",
					entity,
					reason: "non_empty"
				});
				continue;
			}
			const hint = dropPrimaryKeyWarning(label({
				schema,
				name: table
			}));
			if (statement.pk.nameExplicit) {
				grouped.push({ hint });
				continue;
			}
			const [{ name: pkName }] = await db.query(`select conname as name from pg_constraint where conrelid = '${id}'::regclass and contype = 'p';`);
			grouped.push({
				hint,
				statement: `ALTER TABLE ${id} DROP CONSTRAINT "${pkName}"`
			});
			continue;
		}
	}
	return grouped;
};
//#endregion
export { handle, suggestions };
