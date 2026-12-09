
import { v as SchemaFilesNotFoundCliError } from "./errors-CwHut8V4.js";
import { a as leafFolders, n as combinedState } from "./folder-BIxrKJiF.js";
import { n as ddlDiffDry } from "./diff-XqHGTscN.js";
import { n as stateOfSchema } from "./serializer-Dva0W3pV.js";
//#region src/cli/commands/check-postgres.ts
const schemaWarnings = async (stored, schemaSource) => {
	const notCompared = (reason) => [{
		kind: "not_compared",
		message: `The schema was not compared with the migrations, because ${reason}`
	}];
	const explain = "Run drizzle-kit generate --explain to see the difference, and drizzle-kit generate to write";
	try {
		const { ddl: ddlCur, errors } = stateOfSchema(await schemaSource.load());
		if (!ddlCur || errors.length > 0) return notCompared("the schema has errors. Run drizzle-kit generate to see them.");
		const { sqlStatements } = await ddlDiffDry(combinedState(stored), ddlCur, "default");
		if (sqlStatements.length === 0) return [];
		const leaves = leafFolders(stored);
		if (leaves.length === 0) return [{
			kind: "schema_changed",
			message: "The migrations folder has no migration, and the schema is not empty. Run drizzle-kit generate to write the first migration."
		}];
		if (leaves.length === 1) return [{
			kind: "schema_changed",
			message: `The schema differs from the migrations. The newest migration is ${leaves[0]}. ${explain} a migration for it.`
		}];
		return [{
			kind: "merge_needed",
			message: `The migrations folder has ${leaves.length} branches that are not merged: ${leaves.join(", ")}. The schema differs from their combined state, so a merge migration is needed. ${explain} the merge migration.`
		}];
	} catch (e) {
		if (e instanceof SchemaFilesNotFoundCliError) return notCompared(`no schema file matches ${e.meta.paths.join(", ")}. Correct the schema path in the config file or in the --schema option.`);
		return notCompared(`the comparison failed with an error. Run drizzle-kit generate to see whether it fails in the same way. The error: ${e.message}`);
	}
};
//#endregion
export { schemaWarnings };
