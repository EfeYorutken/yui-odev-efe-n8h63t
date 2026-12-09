
import { p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import { t as createDDL } from "./ddl-Bt9weAUG.js";
//#region src/dialects/mssql/versions.ts
const upToV2 = (it) => {
	const snapshot = it;
	const ddlV1 = snapshot.ddl;
	const hints = [];
	const ddl = createDDL();
	for (const entry of ddlV1) if (entry.entityType === "checks") ddl.checks.push(entry);
	else if (entry.entityType === "columns") ddl.columns.push(entry);
	else if (entry.entityType === "defaults") ddl.defaults.push(entry);
	else if (entry.entityType === "fks") ddl.fks.push(entry);
	else if (entry.entityType === "pks") ddl.pks.push(entry);
	else if (entry.entityType === "schemas") ddl.schemas.push(entry);
	else if (entry.entityType === "tables") ddl.tables.push(entry);
	else if (entry.entityType === "uniques") ddl.uniques.push(entry);
	else if (entry.entityType === "views") ddl.views.push(entry);
	else if (entry.entityType === "indexes") {
		const newColumns = entry.columns.map((it) => ({
			isExpression: false,
			value: it
		}));
		const newIndex = {
			...entry,
			columns: newColumns
		};
		ddl.indexes.push(newIndex);
	} else assertUnreachable(entry);
	return {
		snapshot: {
			id: snapshot.id,
			prevIds: snapshot.prevIds,
			version: "2",
			dialect: "mssql",
			ddl: ddl.entities.list(),
			renames: snapshot.renames
		},
		hints
	};
};
//#endregion
export { upToV2 as t };
