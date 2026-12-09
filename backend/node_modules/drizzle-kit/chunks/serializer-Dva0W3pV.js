
import { H as postgresSchemaWarning, I as humanLog, V as postgresSchemaError } from "./errors-CwHut8V4.js";
import { c as interimToDDL } from "./versions-jZYzyZXN.js";
import { n as combinedState } from "./folder-BIxrKJiF.js";
import { n as fromDrizzleSchema } from "./drizzle-CxRKFwo7.js";
//#region src/dialects/postgres/serializer.ts
const stateOfSchema = (prepared) => {
	const { schema, metadata, errors, warnings } = fromDrizzleSchema(prepared, () => true);
	if (errors.length > 0) return {
		stage: "schema",
		ddl: null,
		metadata,
		errors,
		warnings
	};
	const { ddl, errors: ddlErrors } = interimToDDL(schema);
	return {
		stage: "ddl",
		ddl,
		metadata,
		errors: ddlErrors,
		warnings
	};
};
const prepareSnapshot = (migrations, prepared) => {
	const ddlPrev = combinedState(migrations);
	const { ddl: ddlCur, metadata, errors, warnings } = stateOfSchema(prepared);
	if (warnings.length > 0) humanLog(warnings.map((it) => postgresSchemaWarning(it)).join("\n\n"));
	if (!ddlCur || errors.length > 0) {
		humanLog(errors.map((it) => postgresSchemaError(it)).join("\n"));
		process.exit(1);
	}
	return {
		ddlPrev,
		ddlCur,
		metadata
	};
};
//#endregion
export { stateOfSchema as n, prepareSnapshot as t };
