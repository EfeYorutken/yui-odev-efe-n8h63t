
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { Param, SQL, Subquery, Table, is, isSQLWrapper } from "drizzle-orm";
import { getMaterializedViewConfig, getViewConfig } from "drizzle-orm/pg-core";
import { getMaterializedViewConfig as getMaterializedViewConfig$1, getViewConfig as getViewConfig$1 } from "drizzle-orm/cockroach-core";
import { getViewConfig as getViewConfig$2 } from "drizzle-orm/mssql-core";
import { getViewConfig as getViewConfig$3 } from "drizzle-orm/mysql-core";
import { getViewConfig as getViewConfig$4 } from "drizzle-orm/sqlite-core";
//#region src/dialects/drizzle.ts
var drizzle_exports = /* @__PURE__ */ __exportAll({
	extractCrdbExisting: () => extractCrdbExisting,
	extractMssqlExisting: () => extractMssqlExisting,
	extractMysqlExisting: () => extractMysqlExisting,
	extractPostgresExisting: () => extractPostgresExisting,
	extractSqliteExisting: () => extractSqliteExisting,
	findViewDependencies: () => findViewDependencies,
	sqlToStr: () => sqlToStr
});
const extractPostgresExisting = (schemas, views, matViews) => {
	const existingSchemas = schemas.filter((x) => x.isExisting).map((x) => ({
		type: "schema",
		name: x.schemaName
	}));
	const existingViews = views.map((x) => getViewConfig(x)).filter((x) => x.isExisting).map((x) => ({
		type: "table",
		schema: x.schema ?? "public",
		name: x.name
	}));
	const existingMatViews = matViews.map((x) => getMaterializedViewConfig(x)).filter((x) => x.isExisting).map((x) => ({
		type: "table",
		schema: x.schema ?? "public",
		name: x.name
	}));
	return [
		...existingSchemas,
		...existingViews,
		...existingMatViews
	];
};
const extractCrdbExisting = (schemas, views, matViews) => {
	const existingSchemas = schemas.filter((x) => x.isExisting).map((x) => ({
		type: "schema",
		name: x.schemaName
	}));
	const existingViews = views.map((x) => getViewConfig$1(x)).filter((x) => x.isExisting).map((x) => ({
		type: "table",
		schema: x.schema ?? "public",
		name: x.name
	}));
	const existingMatViews = matViews.map((x) => getMaterializedViewConfig$1(x)).filter((x) => x.isExisting).map((x) => ({
		type: "table",
		schema: x.schema ?? "public",
		name: x.name
	}));
	return [
		...existingSchemas,
		...existingViews,
		...existingMatViews
	];
};
const extractMssqlExisting = (schemas, views) => {
	const existingSchemas = schemas.filter((x) => x.isExisting).map((x) => ({
		type: "schema",
		name: x.schemaName
	}));
	const existingViews = views.map((x) => getViewConfig$2(x)).filter((x) => x.isExisting).map((x) => ({
		type: "table",
		schema: x.schema ?? "public",
		name: x.name
	}));
	return [...existingSchemas, ...existingViews];
};
const extractMysqlExisting = (views) => {
	return [...views.map((x) => getViewConfig$3(x)).filter((x) => x.isExisting).map((x) => ({
		type: "table",
		schema: x.schema ?? "public",
		name: x.name
	}))];
};
const extractSqliteExisting = (views) => {
	return [...views.map((x) => getViewConfig$4(x)).filter((x) => x.isExisting).map((x) => ({
		type: "table",
		schema: x.schema ?? "public",
		name: x.name
	}))];
};
const findViewDependencies = (query, viewKey) => {
	const dependencies = /* @__PURE__ */ new Set();
	const visited = /* @__PURE__ */ new Set();
	const walk = (chunk) => {
		if (typeof chunk !== "object" || chunk === null || visited.has(chunk)) return;
		visited.add(chunk);
		const key = viewKey(chunk);
		if (key !== null) {
			dependencies.add(key);
			return;
		}
		if (is(chunk, Table)) return;
		if (is(chunk, SQL)) return chunk.queryChunks.forEach(walk);
		if (is(chunk, SQL.Aliased)) return walk(chunk.sql);
		if (is(chunk, Subquery)) return walk(chunk._.sql);
		if (is(chunk, Param)) return walk(chunk.value);
		if (Array.isArray(chunk)) return chunk.forEach(walk);
		if (isSQLWrapper(chunk)) return walk(chunk.getSQL());
	};
	walk(query);
	return [...dependencies];
};
const sqlToStr = (sql) => {
	return sql.toQuery({
		escapeName: () => {
			throw new Error("we don't support params for `sql` default values");
		},
		escapeParam: () => {
			throw new Error("we don't support params for `sql` default values");
		},
		escapeString: () => {
			throw new Error("we don't support params for `sql` default values");
		}
	}).sql;
};
//#endregion
export { extractPostgresExisting as a, sqlToStr as c, extractMysqlExisting as i, extractCrdbExisting as n, extractSqliteExisting as o, extractMssqlExisting as r, findViewDependencies as s, drizzle_exports as t };
