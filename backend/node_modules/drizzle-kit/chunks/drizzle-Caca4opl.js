
import { i as loadModule } from "./utils-node-CmcOj8DH.js";
import { c as nameForUnique, d as typeFor, o as defaultNameForFK } from "./grammar-B0r3Ax5G.js";
import { n as entityKey } from "./utils-DtR2nTSx.js";
import { c as sqlToStr, s as findViewDependencies } from "./drizzle-enzEGjSW.js";
import { SQL, getTableName, is } from "drizzle-orm";
import { Relations } from "drizzle-orm/_relations";
import { MySqlColumn, MySqlCustomColumn, MySqlDialect, MySqlEnumColumn, MySqlTable, MySqlView, getTableConfig, getViewConfig } from "drizzle-orm/mysql-core";
import { MySqlDateBaseColumn } from "drizzle-orm/mysql-core/columns/date.common";
import { MySqlStringBaseColumn } from "drizzle-orm/mysql-core/columns/string.common";
//#region src/dialects/mysql/drizzle.ts
const defaultFromColumn = (column) => {
	if (typeof column.default === "undefined") return null;
	let value = column.default;
	if (is(column.default, SQL)) {
		let str = sqlToStr(column.default);
		if (!str.startsWith("(")) return `(${str})`;
		return str;
	}
	if (is(column, MySqlCustomColumn)) {
		const res = column.mapToDriverValue(column.default);
		if (typeof res === "string") value = res;
		value = String(res);
	}
	const grammarType = typeFor(column.getSQLType().toLowerCase());
	if (grammarType) return grammarType.defaultFromDrizzle(value);
	throw new Error(`unexpected default: ${column.getSQLType().toLowerCase()} ${column.default}`);
};
const upper = (value) => {
	if (!value) return null;
	return value.toUpperCase();
};
const viewKey = (chunk) => {
	if (!is(chunk, MySqlView)) return null;
	return entityKey(null, getViewConfig(chunk).originalName);
};
const fromDrizzleSchema = (tables, views) => {
	const dialect = new MySqlDialect();
	const metadata = { viewDependencies: /* @__PURE__ */ new Map() };
	const result = {
		tables: [],
		columns: [],
		pks: [],
		fks: [],
		indexes: [],
		checks: [],
		views: [],
		viewColumns: []
	};
	for (const table of tables) {
		const { name: tableName, columns, indexes, foreignKeys, schema, checks, primaryKeys, uniqueConstraints } = getTableConfig(table);
		if (schema) continue;
		result.tables.push({
			entityType: "tables",
			name: tableName
		});
		for (const column of columns) {
			const { name } = column;
			const notNull = column.notNull;
			const sqlType = column.getSQLType().replace(", ", ",");
			const autoIncrement = typeof column.autoIncrement === "undefined" ? false : column.autoIncrement;
			const generated = column.generated ? {
				as: is(column.generated.as, SQL) ? dialect.sqlToQuery(column.generated.as).sql : typeof column.generated.as === "function" ? dialect.sqlToQuery(column.generated.as()).sql : column.generated.as,
				type: column.generated.mode === "virtual" ? "virtual" : "stored"
			} : null;
			const defaultValue = defaultFromColumn(column);
			const type = is(column, MySqlEnumColumn) ? `enum(${column.enumValues?.map((it) => `'${it.replaceAll("'", "''")}'`).join(",")})` : sqlType;
			let onUpdateNow = false;
			let onUpdateNowFsp = null;
			if (is(column, MySqlDateBaseColumn)) {
				onUpdateNow = column.hasOnUpdateNow ?? false;
				onUpdateNowFsp = column.onUpdateNowFsp ?? null;
			}
			let charSet = null;
			let collation = null;
			if (is(column, MySqlStringBaseColumn)) {
				charSet = column.charSet;
				collation = column.collation ?? null;
			}
			result.columns.push({
				entityType: "columns",
				table: tableName,
				name,
				type,
				notNull,
				autoIncrement,
				onUpdateNow,
				onUpdateNowFsp,
				charSet,
				collation,
				generated,
				isPK: column.primary,
				isUnique: column.isUnique,
				uniqueName: column.uniqueName ?? null,
				default: defaultValue
			});
		}
		for (const pk of primaryKeys) {
			const columnNames = pk.columns.map((c) => c.name);
			result.pks.push({
				entityType: "pks",
				table: tableName,
				name: "PRIMARY",
				columns: columnNames
			});
		}
		for (const unique of uniqueConstraints) {
			const columns = unique.columns.map((c) => {
				if (is(c, SQL)) return {
					value: dialect.sqlToQuery(c).sql,
					isExpression: true
				};
				return {
					value: c.name,
					isExpression: false
				};
			});
			const name = unique.isNameExplicit ? unique.name : nameForUnique(tableName, unique.columns.filter((c) => !is(c, SQL)).map((c) => c.name));
			result.indexes.push({
				entityType: "indexes",
				table: tableName,
				name,
				columns,
				isUnique: true,
				algorithm: null,
				lock: null,
				using: null,
				nameExplicit: unique.isNameExplicit
			});
		}
		for (const fk of foreignKeys) {
			const reference = fk.reference();
			const referenceFT = reference.foreignTable;
			const tableTo = getTableName(referenceFT);
			const columnsFrom = reference.columns.map((it) => it.name);
			const columnsTo = reference.foreignColumns.map((it) => it.name);
			let name = fk.isNameExplicit() ? fk.getName() : defaultNameForFK({
				table: tableName,
				columns: columnsFrom,
				tableTo,
				columnsTo
			});
			result.fks.push({
				entityType: "fks",
				table: tableName,
				name,
				columns: columnsFrom,
				tableTo,
				columnsTo,
				onUpdate: upper(fk.onUpdate) ?? "NO ACTION",
				onDelete: upper(fk.onDelete) ?? "NO ACTION",
				nameExplicit: fk.isNameExplicit()
			});
		}
		for (const index of indexes) {
			const columns = index.config.columns;
			const name = index.config.name;
			result.indexes.push({
				entityType: "indexes",
				table: tableName,
				name,
				columns: columns.map((it) => {
					if (is(it, SQL)) return {
						value: dialect.sqlToQuery(it, "indexes").sql,
						isExpression: true
					};
					else return {
						value: `${it.name}`,
						isExpression: false
					};
				}),
				algorithm: index.config.algorithm ?? null,
				lock: index.config.lock ?? null,
				isUnique: index.config.unique ?? false,
				using: index.config.using ?? null,
				nameExplicit: index.isNameExplicit
			});
		}
		for (const check of checks) {
			const name = check.name;
			const value = check.value;
			result.checks.push({
				entityType: "checks",
				table: tableName,
				name,
				value: dialect.sqlToQuery(value).sql
			});
		}
	}
	for (const view of views) {
		const { isExisting, name, query, selectedFields, algorithm, sqlSecurity, withCheckOption } = getViewConfig(view);
		if (isExisting) continue;
		for (const key in selectedFields) if (is(selectedFields[key], MySqlColumn)) {
			const column = selectedFields[key];
			const notNull = column.notNull;
			result.viewColumns.push({
				view: name,
				name: column.name,
				type: column.getSQLType(),
				notNull
			});
		}
		result.views.push({
			entityType: "views",
			name,
			definition: query ? dialect.sqlToQuery(query).sql : "",
			withCheckOption: withCheckOption ?? null,
			algorithm: algorithm ?? "undefined",
			sqlSecurity: sqlSecurity ?? "definer"
		});
		if (query) metadata.viewDependencies.set(entityKey(null, name), findViewDependencies(query, viewKey));
	}
	return {
		schema: result,
		metadata
	};
};
const prepareFromSchemaFiles = async (imports) => {
	const tables = [];
	const views = [];
	const relations = [];
	for (let i = 0; i < imports.length; i++) {
		const it = imports[i];
		const i0 = await loadModule(it);
		const prepared = prepareFromExports(i0);
		tables.push(...prepared.tables);
		views.push(...prepared.views);
		relations.push(...prepared.relations);
	}
	return {
		tables: Array.from(new Set(tables)),
		views,
		relations
	};
};
const prepareFromExports = (exports) => {
	const tables = [];
	const views = [];
	const relations = [];
	Object.values(exports).forEach((t) => {
		if (is(t, MySqlTable)) tables.push(t);
		if (is(t, MySqlView)) views.push(t);
		if (is(t, Relations)) relations.push(t);
	});
	return {
		tables,
		views,
		relations
	};
};
//#endregion
export { fromDrizzleSchema, prepareFromExports, prepareFromSchemaFiles };
