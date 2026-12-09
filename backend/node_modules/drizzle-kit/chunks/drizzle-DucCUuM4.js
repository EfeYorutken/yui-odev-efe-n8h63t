
import { p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import { F as defaultNameForFK, G as minRangeForIdentityBasedOn, I as defaultNameForPK, J as splitSqlType, L as defaultNameForUnique, N as GeometryPoint, Q as typeFor, V as indexName, W as maxRangeForIdentityBasedOn, X as stringFromIdentityProperty, Z as trimDefaultValueSuffix, i as loadModule, z as defaults } from "./utils-node-CmcOj8DH.js";
import { n as entityKey } from "./utils-DtR2nTSx.js";
import { s as findViewDependencies } from "./drizzle-enzEGjSW.js";
import { SQL, getTableName, is } from "drizzle-orm";
import { Relations } from "drizzle-orm/_relations";
import { CockroachDialect, CockroachEnumColumn, CockroachGeometry, CockroachGeometryObject, CockroachPolicy, CockroachRole, CockroachSchema, CockroachTable, CockroachView, IndexedColumn, getMaterializedViewConfig, getTableConfig, getViewConfig, isCockroachEnum, isCockroachMaterializedView, isCockroachSequence, isCockroachView } from "drizzle-orm/cockroach-core";
//#region src/dialects/cockroach/drizzle.ts
const policyFrom = (policy, dialect) => {
	const mappedTo = !policy.to ? ["public"] : typeof policy.to === "string" ? [policy.to] : is(policy.to, CockroachRole) ? [policy.to.name] : Array.isArray(policy.to) ? policy.to.map((it) => {
		if (typeof it === "string") return it;
		else if (is(it, CockroachRole)) return it.name;
		return "";
	}) : "";
	const policyAs = policy.as?.toUpperCase() ?? "PERMISSIVE";
	const policyFor = policy.for?.toUpperCase() ?? "ALL";
	const policyTo = mappedTo.sort();
	const policyUsing = is(policy.using, SQL) ? dialect.sqlToQuery(policy.using).sql : null;
	const withCheck = is(policy.withCheck, SQL) ? dialect.sqlToQuery(policy.withCheck).sql : null;
	return {
		name: policy.name,
		as: policyAs,
		for: policyFor,
		roles: policyTo,
		using: policyUsing,
		withCheck
	};
};
const unwrapColumn = (column) => {
	const { baseColumn, dimensions } = isLegacyArray(column) ? unwrapArray(column) : {
		baseColumn: column,
		dimensions: column.dimensions ?? 0
	};
	const isEnum = is(baseColumn, CockroachEnumColumn);
	const typeSchema = isEnum ? baseColumn.enum.schema || "public" : null;
	let sqlBaseType = baseColumn.getSQLType();
	sqlBaseType = sqlBaseType.startsWith("timestamp (") ? sqlBaseType.replace("timestamp (", "timestamp(") : sqlBaseType;
	const { type, options } = splitSqlType(sqlBaseType);
	return {
		baseColumn,
		dimensions,
		isEnum,
		typeSchema,
		sqlType: dimensions > 0 ? `${sqlBaseType}${"[]".repeat(dimensions)}` : sqlBaseType,
		baseType: type,
		options
	};
};
const isLegacyArray = (column) => "baseColumn" in column;
const unwrapArray = (column, dimensions = 1) => {
	const baseColumn = column.baseColumn;
	if (isLegacyArray(baseColumn)) return unwrapArray(baseColumn, dimensions + 1);
	return {
		baseColumn,
		dimensions
	};
};
const transformOnUpdateDelete = (on) => {
	if (on === "no action") return "NO ACTION";
	if (on === "cascade") return "CASCADE";
	if (on === "restrict") return "RESTRICT";
	if (on === "set default") return "SET DEFAULT";
	if (on === "set null") return "SET NULL";
	assertUnreachable(on);
};
const defaultFromColumn = (base, def, dimensions, dialect) => {
	if (typeof def === "undefined") return null;
	if (is(def, SQL)) {
		let sql = dialect.sqlToQuery(def).sql;
		sql = trimDefaultValueSuffix(sql);
		return sql;
	}
	const { baseColumn, isEnum } = unwrapColumn(base);
	const grammarType = typeFor(base.getSQLType(), isEnum);
	if (is(baseColumn, CockroachGeometry) || is(baseColumn, CockroachGeometryObject)) return dimensions > 0 && Array.isArray(def) ? def.flat(5).length === 0 ? "'{}'" : GeometryPoint.defaultArrayFromDrizzle(def, baseColumn.mode, baseColumn.srid) : GeometryPoint.defaultFromDrizzle(def, baseColumn.mode, baseColumn.srid);
	if (grammarType) {
		if (dimensions > 0 && Array.isArray(def)) {
			if (def.flat(5).length === 0) return "'{}'";
			return grammarType.defaultArrayFromDrizzle(def);
		}
		return grammarType.defaultFromDrizzle(def);
	}
	throw new Error(`Unhandled type: ${base.getSQLType()}`);
};
const viewKey = (chunk) => {
	const config = isCockroachView(chunk) ? getViewConfig(chunk) : isCockroachMaterializedView(chunk) ? getMaterializedViewConfig(chunk) : null;
	return config ? entityKey(config.schema ?? "public", config.originalName) : null;
};
const fromDrizzleSchema = (schema, filter) => {
	const dialect = new CockroachDialect();
	const errors = [];
	const warnings = [];
	const metadata = { viewDependencies: /* @__PURE__ */ new Map() };
	const res = {
		indexes: [],
		pks: [],
		fks: [],
		checks: [],
		columns: [],
		policies: [],
		enums: [],
		roles: [],
		schemas: [],
		sequences: [],
		tables: [],
		viewColumns: [],
		views: []
	};
	res.schemas = schema.schemas.filter((x) => {
		return !x.isExisting && x.schemaName !== "public" && filter({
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
	}).filter((it) => {
		return filter({
			type: "table",
			schema: it.config.schema ?? "public",
			name: it.config.name
		});
	});
	for (const policy of schema.policies) {
		if (!("_linkedTable" in policy) || typeof policy._linkedTable === "undefined") {
			warnings.push({
				type: "policy_not_linked",
				policy: policy.name
			});
			continue;
		}
		const { schema: configSchema, name: tableName } = getTableConfig(policy._linkedTable);
		const p = policyFrom(policy, dialect);
		res.policies.push({
			entityType: "policies",
			schema: configSchema ?? "public",
			table: tableName,
			name: p.name,
			as: p.as,
			for: p.for,
			roles: p.roles,
			using: p.using,
			withCheck: p.withCheck
		});
	}
	res.tables = tableConfigPairs.map((it) => {
		const config = it.config;
		const schema = config.schema ?? "public";
		const isRlsEnabled = config.enableRLS || config.policies.length > 0 || res.policies.some((x) => x.schema === schema && x.table === config.name);
		return {
			entityType: "tables",
			schema,
			name: config.name,
			isRlsEnabled
		};
	});
	for (const { config } of tableConfigPairs) {
		const { name: tableName, columns: drizzleColumns, indexes: drizzleIndexes, foreignKeys: drizzleFKs, checks: drizzleChecks, schema: drizzleSchema, primaryKeys: drizzlePKs, uniqueConstraints: drizzleUniques, policies: drizzlePolicies } = config;
		const schema = drizzleSchema || "public";
		res.pks.push(...drizzlePKs.map((pk) => {
			const columnNames = pk.columns.map((c) => c.name);
			const name = pk.name || defaultNameForPK(tableName);
			return {
				entityType: "pks",
				schema,
				table: tableName,
				name,
				columns: columnNames,
				nameExplicit: pk.isNameExplicit
			};
		}));
		res.columns.push(...drizzleColumns.map((column) => {
			const { name } = column;
			const notNull = column.notNull;
			const generated = column.generated;
			const identity = column.generatedIdentity;
			const increment = stringFromIdentityProperty(identity?.sequenceOptions?.increment) ?? "1";
			const minValue = stringFromIdentityProperty(identity?.sequenceOptions?.minValue) ?? (parseFloat(increment) < 0 ? minRangeForIdentityBasedOn(column.columnType) : "1");
			const maxValue = stringFromIdentityProperty(identity?.sequenceOptions?.maxValue) ?? (parseFloat(increment) < 0 ? "-1" : maxRangeForIdentityBasedOn(column.getSQLType()));
			const startWith = stringFromIdentityProperty(identity?.sequenceOptions?.startWith) ?? (parseFloat(increment) < 0 ? maxValue : minValue);
			const cache = Number(stringFromIdentityProperty(identity?.sequenceOptions?.cache) ?? 1);
			const generatedValue = generated ? {
				as: is(generated.as, SQL) ? dialect.sqlToQuery(generated.as).sql : typeof generated.as === "function" ? dialect.sqlToQuery(generated.as()).sql : String(generated.as),
				type: "stored"
			} : null;
			const identityValue = identity ? {
				type: identity.type,
				increment,
				startWith,
				minValue,
				maxValue,
				cache
			} : null;
			const { dimensions: arrayDimensions, sqlType, typeSchema, baseColumn } = unwrapColumn(column);
			const dimensions = arrayDimensions || sqlType.split("[]").length - 1;
			const columnDefault = defaultFromColumn(baseColumn, column.default, dimensions, dialect);
			const isPk = column.primary || config.primaryKeys.find((pk) => pk.columns.some((col) => col.name ? col.name === column.name : col.keyAsName === column.keyAsName)) !== void 0;
			return {
				entityType: "columns",
				schema,
				table: tableName,
				name,
				type: sqlType.replaceAll("[]", ""),
				typeSchema: typeSchema ?? null,
				dimensions,
				pk: column.primary,
				pkName: null,
				notNull: notNull || isPk,
				default: columnDefault,
				generated: generatedValue,
				unique: column.isUnique,
				uniqueName: column.uniqueName ?? null,
				identity: identityValue
			};
		}));
		res.fks.push(...drizzleFKs.map((fk) => {
			const onDelete = fk.onDelete;
			const onUpdate = fk.onUpdate;
			const reference = fk.reference();
			const tableTo = getTableName(reference.foreignTable);
			const schemaTo = getTableConfig(reference.foreignTable).schema || "public";
			const columnsFrom = reference.columns.map((it) => it.name);
			const columnsTo = reference.foreignColumns.map((it) => it.name);
			const name = fk.getName() || defaultNameForFK(tableName, columnsFrom, tableTo, columnsTo);
			return {
				entityType: "fks",
				schema,
				table: tableName,
				name,
				nameExplicit: fk.isNameExplicit(),
				tableTo,
				schemaTo,
				columns: columnsFrom,
				columnsTo,
				onDelete: onDelete ? transformOnUpdateDelete(onDelete) : null,
				onUpdate: onUpdate ? transformOnUpdateDelete(onUpdate) : null
			};
		}));
		for (const index of drizzleIndexes) {
			const columns = index.config.columns;
			for (const column of columns) {
				if (is(column, IndexedColumn) && column.type !== "CockroachVector") continue;
				if (is(column, SQL) && !index.isNameExplicit) {
					errors.push({
						type: "index_no_name",
						schema,
						table: getTableName(index.config.table),
						sql: dialect.sqlToQuery(column).sql
					});
					continue;
				}
			}
		}
		for (const unique of drizzleUniques) {
			const columns = unique.columns.map((c) => {
				if (is(c, SQL)) return {
					value: dialect.sqlToQuery(c).sql,
					isExpression: true,
					asc: true
				};
				return {
					value: c.name,
					isExpression: false,
					asc: true
				};
			});
			const name = unique.name ?? defaultNameForUnique(tableName, ...unique.columns.filter((c) => !is(c, SQL)).map((c) => c.name));
			res.indexes.push({
				entityType: "indexes",
				columns,
				forPK: false,
				isUnique: true,
				method: defaults.index.method,
				nameExplicit: unique.isNameExplicit,
				name,
				schema,
				table: tableName,
				where: null
			});
		}
		res.indexes.push(...drizzleIndexes.map((value) => {
			const columns = value.config.columns;
			let indexColumnNames = columns.map((it) => {
				return it.name;
			});
			const name = value.config.name ?? (value.config.unique ? defaultNameForUnique(tableName, ...indexColumnNames) : indexName(tableName, indexColumnNames));
			const nameExplicit = value.isNameExplicit;
			let indexColumns = columns.map((it) => {
				if (is(it, SQL)) return {
					value: dialect.sqlToQuery(it, "indexes").sql,
					isExpression: true,
					asc: true
				};
				else {
					it = it;
					const asc = it.indexConfig?.order ? it.indexConfig.order === "asc" : true;
					return {
						value: it.name,
						isExpression: false,
						asc
					};
				}
			});
			let where = value.config.where ? dialect.sqlToQuery(value.config.where).sql : "";
			where = where === "true" ? "" : where;
			return {
				entityType: "indexes",
				schema,
				table: tableName,
				name,
				nameExplicit,
				columns: indexColumns,
				isUnique: value.config.unique,
				where: where ? where : null,
				method: value.config.method ?? defaults.index.method,
				forPK: false
			};
		}));
		res.policies.push(...drizzlePolicies.map((policy) => {
			const p = policyFrom(policy, dialect);
			return {
				entityType: "policies",
				schema,
				table: tableName,
				name: p.name,
				as: p.as,
				for: p.for,
				roles: p.roles,
				using: p.using,
				withCheck: p.withCheck
			};
		}));
		res.checks.push(...drizzleChecks.map((check) => {
			const checkName = check.name;
			return {
				entityType: "checks",
				schema,
				table: tableName,
				name: checkName,
				value: dialect.sqlToQuery(check.value).sql
			};
		}));
	}
	for (const sequence of schema.sequences) {
		const name = sequence.seqName;
		const increment = stringFromIdentityProperty(sequence.seqOptions?.increment) ?? "1";
		const minValue = stringFromIdentityProperty(sequence.seqOptions?.minValue) ?? (parseFloat(increment) < 0 ? "-9223372036854775808" : "1");
		const maxValue = stringFromIdentityProperty(sequence.seqOptions?.maxValue) ?? (parseFloat(increment) < 0 ? "-1" : "9223372036854775807");
		const startWith = stringFromIdentityProperty(sequence.seqOptions?.startWith) ?? (parseFloat(increment) < 0 ? maxValue : minValue);
		const cache = Number(stringFromIdentityProperty(sequence.seqOptions?.cache) ?? 1);
		res.sequences.push({
			entityType: "sequences",
			schema: sequence.schema ?? "public",
			incrementBy: increment,
			startWith,
			name,
			minValue,
			maxValue,
			cacheSize: cache
		});
	}
	for (const _role of schema.roles) {
		const role = _role;
		if (role._existing) continue;
		res.roles.push({
			entityType: "roles",
			name: role.name,
			createDb: role.createDb ?? false,
			createRole: role.createRole ?? false
		});
	}
	const combinedViews = [...schema.views, ...schema.matViews].map((it) => {
		if (is(it, CockroachView)) return {
			...getViewConfig(it),
			materialized: false,
			tablespace: void 0,
			using: void 0,
			withNoData: void 0
		};
		else return {
			...getMaterializedViewConfig(it),
			materialized: true
		};
	});
	for (const view of combinedViews) {
		if (view.isExisting) continue;
		if (!filter({
			type: "table",
			schema: view.schema ?? "public",
			name: view.name
		})) continue;
		const { name: viewName, schema, query, withNoData, materialized } = view;
		const viewSchema = schema ?? "public";
		res.views.push({
			entityType: "views",
			definition: dialect.sqlToQuery(query).sql,
			name: viewName,
			schema: viewSchema,
			withNoData: withNoData ?? null,
			materialized
		});
		metadata.viewDependencies.set(entityKey(viewSchema, viewName), findViewDependencies(query, viewKey));
	}
	res.enums = schema.enums.map((e) => {
		return {
			entityType: "enums",
			name: e.enumName,
			schema: e.schema || "public",
			values: e.enumValues
		};
	});
	return {
		schema: res,
		metadata,
		errors,
		warnings
	};
};
const fromExports = (exports) => {
	const tables = [];
	const enums = [];
	const schemas = [];
	const sequences = [];
	const roles = [];
	const policies = [];
	const views = [];
	const matViews = [];
	const relations = [];
	Object.values(exports).forEach((t) => {
		if (isCockroachEnum(t)) {
			enums.push(t);
			return;
		}
		if (is(t, CockroachTable)) tables.push(t);
		if (is(t, CockroachSchema)) schemas.push(t);
		if (isCockroachView(t)) views.push(t);
		if (isCockroachMaterializedView(t)) matViews.push(t);
		if (isCockroachSequence(t)) sequences.push(t);
		if (is(t, CockroachRole)) roles.push(t);
		if (is(t, CockroachPolicy)) policies.push(t);
		if (is(t, Relations)) relations.push(t);
	});
	return {
		tables,
		enums,
		schemas,
		sequences,
		views,
		matViews,
		roles,
		policies,
		relations
	};
};
const prepareFromSchemaFiles = async (imports) => {
	const tables = [];
	const enums = [];
	const schemas = [];
	const sequences = [];
	const views = [];
	const roles = [];
	const policies = [];
	const matViews = [];
	const relations = [];
	for (let i = 0; i < imports.length; i++) {
		const it = imports[i];
		const i0 = await loadModule(it);
		const prepared = fromExports(i0);
		tables.push(...prepared.tables);
		enums.push(...prepared.enums);
		schemas.push(...prepared.schemas);
		sequences.push(...prepared.sequences);
		views.push(...prepared.views);
		matViews.push(...prepared.matViews);
		roles.push(...prepared.roles);
		policies.push(...prepared.policies);
		relations.push(...prepared.relations);
	}
	return {
		tables,
		enums,
		schemas,
		sequences,
		views,
		matViews,
		roles,
		policies,
		relations
	};
};
//#endregion
export { prepareFromSchemaFiles as n, fromDrizzleSchema as t };
