
import { a as isEqual } from "./dialect-DzNtZVGv.js";
//#region src/dialects/utils.ts
const getOrNull = (it, key) => {
	if (it === null) return null;
	return it?.[key] ?? null;
};
const groupDiffs = (arr) => {
	if (arr.length === 0) return [];
	if (!arr[0].table && !arr[0].schema) throw new Error("No schema or table in item");
	const res = [];
	for (let i = 0; i < arr.length; i++) {
		const stmnt = arr[i];
		const idx = res.findIndex((it) => ("schema" in it ? stmnt.schema === it["schema"] : true) && ("table" in it ? stmnt.table === it.table : true));
		let item;
		if (idx < 0) {
			const sch = "schema" in stmnt ? { schema: stmnt.schema } : {};
			const tbl = "table" in stmnt ? { table: stmnt.table } : {};
			item = {
				...sch,
				...tbl,
				deleted: [],
				inserted: [],
				updated: []
			};
			res.push(item);
		} else item = res[idx];
		if (stmnt.$diffType === "drop") item.deleted.push(stmnt);
		else if (stmnt.$diffType === "create") item.inserted.push(stmnt);
		else item.updated.push(stmnt);
	}
	return res;
};
function inspect(it) {
	if (!it) return "";
	const keys = Object.keys(it);
	if (keys.length === 0) return "";
	return `{ ${keys.map((key) => {
		const formattedKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key}'`;
		const value = it[key];
		return `${formattedKey}: ${typeof value === "string" ? `'${value}'` : String(value)}`;
	}).join(", ")} }`;
}
const preserveEntityNames = (collection1, collection2, mode) => {
	const items = collection1.list().filter((x) => mode === "push" || !x.nameExplicit);
	const tableOf = (it) => JSON.stringify([it.schema ?? null, it.table]);
	const groupByTable = () => {
		const groups = /* @__PURE__ */ new Map();
		for (const row of collection2.list({ nameExplicit: false })) {
			const group = groups.get(tableOf(row));
			if (group) group.push(row);
			else groups.set(tableOf(row), [row]);
		}
		return groups;
	};
	let candidatesByTable = groupByTable();
	for (const left of items) {
		const { entityType: _1, name: _2, nameExplicit: _3, ...filter } = left;
		const match = (candidatesByTable.get(tableOf(left)) ?? []).filter((row) => Object.entries(filter).every(([field, value]) => isEqual(row[field], value)));
		if (match.length !== 1 || match[0].name === left.name) continue;
		const { status } = collection2.update({
			set: { name: left.name },
			where: {
				...filter,
				nameExplicit: false
			}
		});
		if (status !== "OK") candidatesByTable = groupByTable();
	}
};
const filterMigrationsSchema = (interim, migrations) => {
	const migrationsSchema = migrations.schema;
	const migrationsTable = migrations.table;
	interim.tables = interim.tables.filter((table) => !(table.name === migrationsTable && (table.schema ? table.schema === migrationsSchema : true)));
	interim.columns = interim.columns.filter((column) => !(column.table === migrationsTable && (column.schema ? column.schema === migrationsSchema : true)));
	interim.pks = interim.pks.filter((pk) => !(pk.table === migrationsTable && (pk.schema ? pk.schema === migrationsSchema : true)));
	if (interim.defaults) interim.defaults = interim.defaults.filter((def) => !(def.table === migrationsTable && (def.schema ? def.schema === migrationsSchema : true)));
	if (interim.schemas) {
		if (!interim.tables.filter((table) => table.schema === migrationsSchema).length) interim.schemas = interim.schemas.filter((schema) => schema.name !== migrationsSchema);
	}
	return interim;
};
const batchQuery = async (db, getSQL, callback, batchSize = 1e5) => {
	let results = [];
	let cursor;
	while (true) {
		const batch = await db.query(getSQL({
			limit: batchSize,
			cursor
		}).trim());
		if (batch.length === 0) break;
		results.push(...batch);
		callback(results.length);
		if (batch.length < batchSize) break;
		cursor = batch[batch.length - 1];
	}
	return results;
};
const entityKey = (schema, name) => JSON.stringify([schema, name]);
const sortCreateViews = (statements, viewDependencies) => {
	if (!viewDependencies) return statements;
	const byKey = new Map(statements.map((it) => [entityKey(it.view.schema ?? null, it.view.name), it]));
	const visited = /* @__PURE__ */ new Set();
	const sorted = [];
	const visit = (key) => {
		if (visited.has(key)) return;
		visited.add(key);
		for (const dependency of viewDependencies.get(key) ?? []) if (byKey.has(dependency)) visit(dependency);
		sorted.push(byKey.get(key));
	};
	for (const key of byKey.keys()) visit(key);
	return sorted;
};
//#endregion
export { groupDiffs as a, sortCreateViews as c, getOrNull as i, entityKey as n, inspect as o, filterMigrationsSchema as r, preserveEntityNames as s, batchQuery as t };
