
import { i as loadModule } from "./utils-node-CmcOj8DH.js";
import { a as defaultNameForDefault, c as defaultNameForUnique, o as defaultNameForFK, p as typeFor, s as defaultNameForPK } from "./ddl-Bt9weAUG.js";
import { n as entityKey } from "./utils-DtR2nTSx.js";
import { c as sqlToStr, s as findViewDependencies } from "./drizzle-enzEGjSW.js";
import { SQL, getTableName, is } from "drizzle-orm";
import { Relations } from "drizzle-orm/_relations";
import { MsSqlColumn, MsSqlDialect, MsSqlSchema, MsSqlTable, MsSqlView, getTableConfig, getViewConfig } from "drizzle-orm/mssql-core";
//#region src/dialects/mssql/drizzle.ts
const upper = (value) => {
	if (!value) return null;
	return value.toUpperCase();
};
const defaultFromColumn = (column) => {
	if (typeof column.default === "undefined") return null;
	const def = column.default;
	const sqlTypeLowered = column.getSQLType().toLowerCase();
	if (is(def, SQL)) {
		const str = sqlToStr(def);
		if (!str.startsWith("(")) return `(${str})`;
		return str;
	}
	const grammarType = typeFor(sqlTypeLowered);
	if (grammarType) return grammarType.defaultFromDrizzle(def);
	throw new Error(`unexpected default: ${column.getSQLType().toLowerCase()} ${column.default}`);
};
const viewKey = (chunk) => {
	if (!is(chunk, MsSqlView)) return null;
	const config = getViewConfig(chunk);
	return entityKey(config.schema ?? "dbo", config.originalName);
};
const fromDrizzleSchema = (schema, filter) => {
	const dialect = new MsSqlDialect();
	const errors = [];
	const metadata = { viewDependencies: /* @__PURE__ */ new Map() };
	const schemas = schema.schemas.filter((x) => {
		return !x.isExisting && x.schemaName !== "dbo" && filter({
			type: "schema",
			name: x.schemaName
		});
	}).map((it) => ({
		entityType: "schemas",
		name: it.schemaName
	}));
	const tableConfigPairs = schema.tables.map((it) => {
		return {
			config: getTableConfig(it),
			table: it
		};
	});
	const result = {
		schemas,
		tables: tableConfigPairs.map((it) => {
			const config = it.config;
			return {
				entityType: "tables",
				schema: config.schema ?? "dbo",
				name: config.name
			};
		}),
		columns: [],
		pks: [],
		fks: [],
		indexes: [],
		checks: [],
		views: [],
		viewColumns: [],
		uniques: [],
		defaults: []
	};
	for (const { config } of tableConfigPairs) {
		const { name: tableName, columns, indexes, foreignKeys, schema: drizzleSchema, checks, primaryKeys, uniqueConstraints } = config;
		const schema = drizzleSchema || "dbo";
		if (!filter({
			type: "table",
			schema,
			name: tableName
		})) continue;
		for (const pk of primaryKeys) {
			const columnNames = pk.columns.map((c) => c.name);
			const name = pk.name || defaultNameForPK(tableName);
			result.pks.push({
				entityType: "pks",
				table: tableName,
				schema,
				name,
				nameExplicit: pk.isNameExplicit,
				columns: columnNames
			});
		}
		for (const column of columns) {
			const columnName = column.name;
			const isPk = result.pks.find((it) => it.columns.includes(columnName) && it.table === tableName && it.schema === schema) !== void 0;
			const notNull = column.notNull || Boolean(isPk);
			const identity = column.identity;
			const generated = column.generated ? {
				as: is(column.generated.as, SQL) ? dialect.sqlToQuery(column.generated.as).sql : typeof column.generated.as === "function" ? dialect.sqlToQuery(column.generated.as()).sql : `${column.generated.as}`,
				type: column.generated.mode ?? "virtual"
			} : null;
			result.columns.push({
				schema,
				entityType: "columns",
				table: tableName,
				name: columnName,
				type: column.getSQLType(),
				pkName: null,
				notNull,
				generated,
				identity: identity ?? null,
				isPK: column.primary,
				isUnique: column.isUnique,
				uniqueName: column.uniqueName ?? null
			});
			if (typeof column.default !== "undefined") result.defaults.push({
				entityType: "defaults",
				name: defaultNameForDefault(tableName, columnName),
				nameExplicit: false,
				schema,
				column: columnName,
				table: tableName,
				default: defaultFromColumn(column)
			});
		}
		for (const unique of uniqueConstraints) {
			const columns = unique.columns.map((c) => {
				return c.name;
			});
			const name = unique.name ?? defaultNameForUnique(tableName, unique.columns.map((c) => c.name));
			result.uniques.push({
				entityType: "uniques",
				table: tableName,
				name,
				schema,
				nameExplicit: unique.isNameExplicit,
				columns
			});
		}
		for (const fk of foreignKeys) {
			const reference = fk.reference();
			const referenceFT = reference.foreignTable;
			const tableTo = getTableName(referenceFT);
			const columnsFrom = reference.columns.map((it) => it.name);
			const columnsTo = reference.foreignColumns.map((it) => it.name);
			let name = fk.getName() || defaultNameForFK(tableName, columnsFrom, tableTo, columnsTo);
			result.fks.push({
				entityType: "fks",
				table: tableName,
				name,
				schema,
				columns: columnsFrom,
				tableTo,
				columnsTo,
				nameExplicit: fk.isNameExplicit(),
				schemaTo: getTableConfig(fk.reference().foreignTable).schema || "dbo",
				onUpdate: upper(fk.onUpdate) ?? "NO ACTION",
				onDelete: upper(fk.onDelete) ?? "NO ACTION"
			});
		}
		for (const index of indexes) {
			const columns = index.config.columns;
			const name = index.config.name;
			for (const column of columns) if (is(column, SQL) && !index.config.name) {
				errors.push({
					type: "index_no_name",
					schema,
					table: getTableName(index.config.table),
					sql: dialect.sqlToQuery(column).sql
				});
				continue;
			}
			let where = index.config.where ? dialect.sqlToQuery(index.config.where, "indexes").sql : "";
			where = where === "true" ? "" : where;
			result.indexes.push({
				entityType: "indexes",
				table: tableName,
				name,
				schema,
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
				isUnique: index.config.unique ?? false,
				where: where ? where : null
			});
		}
		for (const check of checks) {
			const name = check.name;
			const value = check.value;
			result.checks.push({
				entityType: "checks",
				table: tableName,
				schema,
				name,
				value: dialect.sqlToQuery(value, "mssql-check").sql
			});
		}
	}
	for (const view of schema.views) {
		const { isExisting, name, query, schema: drizzleSchema, selectedFields, checkOption, encryption, schemaBinding, viewMetadata } = getViewConfig(view);
		if (isExisting) continue;
		if (!filter({
			type: "table",
			schema: drizzleSchema ?? "dbo",
			name
		})) continue;
		const schema = drizzleSchema ?? "dbo";
		for (const key in selectedFields) if (is(selectedFields[key], MsSqlColumn)) {
			const column = selectedFields[key];
			const notNull = column.notNull;
			result.viewColumns.push({
				view: name,
				schema,
				name: column.name,
				type: column.getSQLType(),
				notNull
			});
		}
		result.views.push({
			entityType: "views",
			name,
			definition: query ? dialect.sqlToQuery(query, schemaBinding ? "mssql-view-with-schemabinding" : void 0).sql : "",
			checkOption: checkOption ?? false,
			encryption: encryption ?? false,
			schema,
			schemaBinding: schemaBinding ?? false,
			viewMetadata: viewMetadata ?? false
		});
		if (query) metadata.viewDependencies.set(entityKey(schema, name), findViewDependencies(query, viewKey));
	}
	return {
		schema: result,
		metadata,
		errors
	};
};
const prepareFromSchemaFiles = async (imports) => {
	const tables = [];
	const schemas = [];
	const views = [];
	const relations = [];
	for (let i = 0; i < imports.length; i++) {
		const it = imports[i];
		const i0 = await loadModule(it);
		const prepared = fromExports(i0);
		tables.push(...prepared.tables);
		schemas.push(...prepared.schemas);
		views.push(...prepared.views);
		relations.push(...prepared.relations);
	}
	return {
		tables,
		schemas,
		views,
		relations
	};
};
const fromExports = (exports) => {
	const tables = [];
	const schemas = [];
	const views = [];
	const relations = [];
	Object.values(exports).forEach((t) => {
		if (is(t, MsSqlTable)) tables.push(t);
		if (is(t, MsSqlSchema)) schemas.push(t);
		if (is(t, MsSqlView)) views.push(t);
		if (is(t, Relations)) relations.push(t);
	});
	return {
		tables,
		schemas,
		views,
		relations
	};
};
//#endregion
export { fromDrizzleSchema, fromExports, prepareFromSchemaFiles };
