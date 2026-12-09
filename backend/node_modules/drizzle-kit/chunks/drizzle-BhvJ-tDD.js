
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { i as loadModule } from "./utils-node-CmcOj8DH.js";
import { n as entityKey } from "./utils-DtR2nTSx.js";
import { c as nameForUnique, g as typeFor, h as transformOnUpdateDelete, o as nameForForeignKey, s as nameForPk, t as Int } from "./grammar-BzMUS09K.js";
import { c as sqlToStr, s as findViewDependencies } from "./drizzle-enzEGjSW.js";
import { SQL, getTableName, is } from "drizzle-orm";
import { Relations } from "drizzle-orm/_relations";
import { SQLiteBaseInteger, SQLiteDialect, SQLiteTable, SQLiteTimestamp, SQLiteView, getTableConfig, getViewConfig } from "drizzle-orm/sqlite-core";
//#region src/dialects/sqlite/drizzle.ts
var drizzle_exports = /* @__PURE__ */ __exportAll({
	SchemaSource: () => SchemaSource,
	defaultFromColumn: () => defaultFromColumn,
	fromDrizzleSchema: () => fromDrizzleSchema,
	fromExports: () => fromExports,
	prepareFromSchemaFiles: () => prepareFromSchemaFiles
});
const viewKey = (chunk) => {
	if (!is(chunk, SQLiteView)) return null;
	return entityKey(null, getViewConfig(chunk).originalName);
};
const fromDrizzleSchema = (dTables, dViews) => {
	const dialect = new SQLiteDialect();
	const metadata = { viewDependencies: /* @__PURE__ */ new Map() };
	const tableConfigs = dTables.map((it) => ({
		table: it,
		config: getTableConfig(it)
	}));
	const tables = tableConfigs.map((it) => {
		return {
			entityType: "tables",
			name: it.config.name
		};
	});
	const columns = tableConfigs.map((it) => {
		return it.config.columns.map((column) => {
			const { name } = column;
			const primaryKey = column.primary;
			const generated = column.generated;
			const generatedObj = generated ? {
				as: is(generated.as, SQL) ? `(${dialect.sqlToQuery(generated.as, "indexes").sql})` : typeof generated.as === "function" ? `(${dialect.sqlToQuery(generated.as(), "indexes").sql})` : `(${generated.as})`,
				type: generated.mode === "stored" ? "stored" : "virtual"
			} : null;
			const defalutValue = defaultFromColumn(column);
			const hasUniqueIndex = Boolean(it.config.indexes.find((item) => {
				const i = item.config;
				const column = i.columns.length === 1 ? i.columns[0] : null;
				return column && !is(column, SQL) && column.name === name && i.unique;
			}));
			return {
				entityType: "columns",
				table: it.config.name,
				name,
				type: column.getSQLType(),
				default: defalutValue,
				notNull: column.notNull && !primaryKey,
				pk: primaryKey,
				pkName: null,
				autoincrement: is(column, SQLiteBaseInteger) ? column.autoIncrement : false,
				generated: generatedObj,
				isUnique: !hasUniqueIndex && column.isUnique,
				uniqueName: column.uniqueName ?? null
			};
		});
	}).flat();
	const pks = tableConfigs.map((it) => {
		return it.config.primaryKeys.map((pk) => {
			const columnNames = pk.columns.map((c) => c.name);
			return {
				entityType: "pks",
				name: pk.name ?? nameForPk(getTableConfig(pk.table).name),
				table: it.config.name,
				columns: columnNames,
				nameExplicit: pk.isNameExplicit
			};
		});
	}).flat();
	const fks = tableConfigs.map((it) => {
		return it.config.foreignKeys.map((fk) => {
			const tableFrom = it.config.name;
			const onDelete = fk.onDelete;
			const onUpdate = fk.onUpdate;
			const reference = fk.reference();
			const referenceFT = reference.foreignTable;
			const tableTo = getTableName(referenceFT);
			const columnsFrom = reference.columns.map((it) => it.name);
			const columnsTo = reference.foreignColumns.map((it) => it.name);
			const name = fk.isNameExplicit() ? fk.getName() : nameForForeignKey({
				table: tableFrom,
				columns: columnsFrom,
				tableTo,
				columnsTo
			});
			return {
				entityType: "fks",
				table: it.config.name,
				name,
				tableTo,
				columns: columnsFrom,
				columnsTo,
				onDelete: transformOnUpdateDelete(onDelete ?? "no action"),
				onUpdate: transformOnUpdateDelete(onUpdate ?? "no action"),
				nameExplicit: fk.isNameExplicit()
			};
		});
	}).flat();
	return {
		schema: {
			tables,
			columns,
			indexes: tableConfigs.map((it) => {
				return it.config.indexes.map((index) => {
					const columns = index.config.columns;
					const name = index.config.name;
					let indexColumns = columns.map((it) => {
						if (is(it, SQL)) return {
							value: dialect.sqlToQuery(it, "indexes").sql,
							isExpression: true
						};
						return {
							value: it.name,
							isExpression: false
						};
					});
					let where;
					if (index.config.where !== void 0) {
						if (is(index.config.where, SQL)) where = dialect.sqlToQuery(index.config.where).sql;
					}
					return {
						entityType: "indexes",
						table: it.config.name,
						name,
						columns: indexColumns,
						isUnique: index.config.unique ?? false,
						where: where ?? null,
						origin: "manual"
					};
				});
			}).flat(),
			uniques: tableConfigs.map((it) => {
				return it.config.uniqueConstraints.map((unique) => {
					const columnNames = unique.columns.map((c) => c.name);
					const name = unique.isNameExplicit ? unique.name : nameForUnique(it.config.name, columnNames);
					return {
						entityType: "uniques",
						table: it.config.name,
						name,
						columns: columnNames,
						nameExplicit: unique.isNameExplicit
					};
				});
			}).flat(),
			fks,
			pks,
			checks: tableConfigs.map((it) => {
				return it.config.checks.map((check) => {
					const value = dialect.sqlToQuery(check.value, "indexes").sql.replace(`"${it.config.name}".`, "");
					return {
						entityType: "checks",
						table: it.config.name,
						name: check.name,
						value
					};
				});
			}).flat(),
			views: dViews.map((it) => {
				const { name: viewName, isExisting, query } = getViewConfig(it);
				if (query) metadata.viewDependencies.set(entityKey(null, viewName), findViewDependencies(query, viewKey));
				return {
					entityType: "views",
					name: viewName,
					isExisting,
					definition: isExisting ? null : dialect.sqlToQuery(query).sql,
					error: null
				};
			})
		},
		metadata
	};
};
const fromExports = (exports) => {
	const tables = [];
	const views = [];
	const relations = [];
	Object.values(exports).forEach((t) => {
		if (is(t, SQLiteTable)) tables.push(t);
		if (is(t, SQLiteView)) views.push(t);
		if (is(t, Relations)) relations.push(t);
	});
	return {
		tables,
		views,
		relations
	};
};
const prepareFromSchemaFiles = async (imports) => {
	const tables = [];
	const views = [];
	const relations = [];
	for (let i = 0; i < imports.length; i++) {
		const it = imports[i];
		const i0 = await loadModule(it);
		const prepared = fromExports(i0);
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
const SchemaSource = {
	fromFilenames(filenames) {
		return { load: () => prepareFromSchemaFiles(filenames) };
	},
	fromSchema(schema) {
		return { load: async () => schema };
	}
};
const defaultFromColumn = (column) => {
	const def = column.default;
	if (typeof def === "undefined") return null;
	if (is(def, SQL)) return sqlToStr(def);
	if (is(column, SQLiteTimestamp)) return Int.defaultFromDrizzle(def, column.mode);
	return typeFor(column.getSQLType()).defaultFromDrizzle(def);
};
//#endregion
export { fromDrizzleSchema as n, prepareFromSchemaFiles as r, drizzle_exports as t };
