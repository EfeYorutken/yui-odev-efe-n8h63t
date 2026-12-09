
import { At as require_hanji, B as mysqlSchemaError, Bt as isInteractive, D as ProgressView, I as humanLog, M as explain, N as explainJsonOutput, Vt as outputFormat, Wt as chalk, kt as highlightSQL, n as CommandOutputCliError, w as EmptyProgressView } from "./errors-CwHut8V4.js";
import { r as interimToDDL } from "./ddl-m6qC1LhM.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { t as ddlDiff } from "./diff-BYSBpqoi.js";
import { t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { t as Select } from "./selector-ui-D_vVjiVS.js";
import { suggestions } from "./push-mysql-DHtUf-_F.js";
//#region src/cli/commands/push-singlestore.ts
var import_hanji = require_hanji();
const handle = async (filenames, credentials, filters, verbose, force, explain$1, migrations, hints) => {
	const json = outputFormat() === "json";
	const { connectToSingleStore } = await import("./connections-DYgYFefG.js").then((n) => n.n);
	const { fromDatabaseForDrizzle } = await import("./introspect-BEkXtkYl.js").then((n) => n.n);
	const filter = prepareEntityFilter("singlestore", filters, []);
	const { db, database } = await connectToSingleStore(credentials);
	const progress = json ? new EmptyProgressView() : new ProgressView("Pulling schema from database...", "Pulling schema from database...");
	const interimFromDB = await (0, import_hanji.renderWithTask)(progress, fromDatabaseForDrizzle(db, database, filter, () => {}, migrations));
	const { prepareFromSchemaFiles, fromDrizzleSchema } = await import("./drizzle-DkqGyPrF.js");
	const interimFromFiles = fromDrizzleSchema((await prepareFromSchemaFiles(filenames)).tables);
	const { ddl: ddl1 } = interimToDDL(interimFromDB);
	const { ddl: ddl2, errors: errors1 } = interimToDDL(interimFromFiles);
	if (errors1.length > 0) throw new CommandOutputCliError("push", errors1.map((it) => mysqlSchemaError(it)).join("\n"), {
		stage: "ddl",
		dialect: "singlestore"
	});
	const { sqlStatements, statements, groupedStatements } = await ddlDiff(ddl1, ddl2, resolver("table", hints), resolver("column", hints), resolver("view", hints), "push");
	if (hints.hasMissingHints()) return hints.toResponse();
	if (sqlStatements.length === 0) {
		if (!json) (0, import_hanji.render)(`[${chalk.blue("i")}] No changes detected`);
		return {
			status: "no_changes",
			dialect: "singlestore"
		};
	}
	const suggestionHints = await suggestions(db, statements, ddl2, hints);
	if (hints.hasMissingHints()) return hints.toResponse();
	if (explain$1) {
		if (json) return explainJsonOutput("singlestore", statements, suggestionHints);
		const explainMessage = explain("singlestore", groupedStatements, suggestionHints);
		if (explainMessage) humanLog(explainMessage);
		return {
			status: "ok",
			dialect: "singlestore"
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
		dialect: "singlestore"
	};
};
//#endregion
export { handle };
