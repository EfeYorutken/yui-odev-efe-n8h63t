
import { h as escapeSingleQuotes } from "./grammar-B3vKKcPp.js";
import { i as loadModule } from "./utils-node-CmcOj8DH.js";
import { d as typeFor } from "./grammar-B0r3Ax5G.js";
import { c as sqlToStr } from "./drizzle-enzEGjSW.js";
import { SQL, is } from "drizzle-orm";
import { Relations } from "drizzle-orm/_relations";
import { SingleStoreDialect, SingleStoreTable, getTableConfig, uniqueKeyName } from "drizzle-orm/singlestore-core";
//#region src/dialects/singlestore/drizzle.ts
const handleEnumType = (type) => {
	let str = type.split("(")[1];
	str = str.substring(0, str.length - 1);
	return `enum(${str.split(",").map((v) => `'${escapeSingleQuotes(v.substring(1, v.length - 1))}'`).join(",")})`;
};
const defaultFromColumn = (column) => {
	if (typeof column.default === "undefined") return null;
	if (is(column.default, SQL)) return sqlToStr(column.default);
	return typeFor(column.getSQLType().toLocaleLowerCase()).defaultFromDrizzle(column.default);
};
const fromDrizzleSchema = (tables) => {
	const dialect = new SingleStoreDialect();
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
		const { name: tableName, columns, indexes, schema, primaryKeys, uniqueConstraints } = getTableConfig(table);
		if (schema) continue;
		result.tables.push({
			entityType: "tables",
			name: tableName
		});
		for (const column of columns) {
			const { name } = column;
			const notNull = column.notNull;
			const sqlType = column.getSQLType();
			const autoIncrement = typeof column.autoIncrement === "undefined" ? false : column.autoIncrement;
			const generated = column.generated ? {
				as: is(column.generated.as, SQL) ? dialect.sqlToQuery(column.generated.as).sql : typeof column.generated.as === "function" ? dialect.sqlToQuery(column.generated.as()).sql : column.generated.as,
				type: column.generated.mode ?? "stored"
			} : null;
			result.columns.push({
				entityType: "columns",
				table: tableName,
				name,
				type: sqlType.startsWith("enum") ? handleEnumType(sqlType) : sqlType,
				notNull,
				autoIncrement,
				onUpdateNow: column.hasOnUpdateNow ?? false,
				generated,
				isPK: column.primary,
				isUnique: column.isUnique,
				default: defaultFromColumn(column)
			});
		}
		for (const pk of primaryKeys) {
			const columnNames = pk.columns.map((c) => c.name);
			let name = pk.getName();
			result.pks.push({
				entityType: "pks",
				table: tableName,
				name,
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
			const name = unique.name ?? uniqueKeyName(table, unique.columns.filter((c) => !is(c, SQL)).map((c) => c.name));
			result.indexes.push({
				entityType: "indexes",
				table: tableName,
				name,
				columns,
				isUnique: true,
				algorithm: null,
				lock: null,
				using: null,
				nameExplicit: !!unique.name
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
						value: it.name,
						isExpression: false
					};
				}),
				algorithm: index.config.algorithm ?? null,
				lock: index.config.lock ?? null,
				isUnique: index.config.unique ?? false,
				using: index.config.using ?? null,
				nameExplicit: true
			});
		}
	}
	return result;
};
const prepareFromSchemaFiles = async (imports) => {
	const tables = [];
	const relations = [];
	for (let i = 0; i < imports.length; i++) {
		const it = imports[i];
		const i0 = await loadModule(it);
		const prepared = prepareFromExports(i0);
		tables.push(...prepared.tables);
		relations.push(...prepared.relations);
	}
	return {
		tables: Array.from(new Set(tables)),
		relations
	};
};
const prepareFromExports = (exports) => {
	const tables = [];
	const relations = [];
	Object.values(exports).forEach((t) => {
		if (is(t, SingleStoreTable)) tables.push(t);
		if (is(t, Relations)) relations.push(t);
	});
	return {
		tables,
		relations
	};
};
//#endregion
export { fromDrizzleSchema, prepareFromSchemaFiles };
