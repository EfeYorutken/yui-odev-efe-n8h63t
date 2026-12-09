
import { t as mockResolver } from "./mocks-BQyexv60.js";
import { t as ddlDiff$1 } from "./diff-BZT4zAcI.js";
//#region src/dialects/singlestore/diff.ts
const ddlDiffDry = async (from, to) => {
	const s = /* @__PURE__ */ new Set();
	return ddlDiff(from, to, mockResolver(s), mockResolver(s), mockResolver(s), "default");
};
const ddlDiff = async (ddl1, ddl2, tablesResolver, columnsResolver, viewsResolver, mode) => {
	const res = await ddlDiff$1(ddl1, ddl2, tablesResolver, columnsResolver, viewsResolver, mode);
	const statements = [];
	const sqlStatements = [];
	for (const it of res.groupedStatements) {
		const st = it.jsonStatement;
		if (st.type === "create_index" && st.index.isUnique) continue;
		if (st.type === "alter_column") {
			if (st.diff.type) continue;
			if (st.diff.autoIncrement) continue;
			if (st.diff.default && st.column.notNull) continue;
			if (st.diff.notNull) continue;
		}
		if (st.type === "create_pk" || st.type === "drop_pk") continue;
		statements.push(it.jsonStatement);
		sqlStatements.push(...it.sqlStatements);
	}
	return {
		statements,
		sqlStatements,
		groupedStatements: res.groupedStatements,
		renames: res.renames
	};
};
//#endregion
export { ddlDiffDry as n, ddlDiff as t };
