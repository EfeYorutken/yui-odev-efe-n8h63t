
import { D as trimDefaultValueSuffix, c as defaultNameForIndex, f as defaults, l as defaultNameForPK, u as defaultNameForUnique } from "./grammar-Qq_I-P_H.js";
import { o as parseEntityKey, t as create } from "./dialect-DzNtZVGv.js";
import { i as getOrNull } from "./utils-DtR2nTSx.js";
//#region src/dialects/postgres/ddl.ts
const privilegeTypes = [
	"ALL",
	"SELECT",
	"INSERT",
	"UPDATE",
	"DELETE",
	"TRUNCATE",
	"REFERENCES",
	"TRIGGER"
];
const createDDL = () => {
	return create({
		schemas: { name: "string" },
		tables: {
			schema: "string",
			name: "string",
			isRlsEnabled: "boolean"
		},
		enums: {
			schema: "string",
			name: "string",
			values: "string[]"
		},
		columns: {
			schema: "string",
			table: "string",
			name: "string",
			type: "string",
			typeSchema: "string?",
			notNull: "boolean",
			dimensions: "number",
			default: "string?",
			generated: {
				type: ["stored"],
				as: "string"
			},
			identity: {
				name: "string",
				type: ["always", "byDefault"],
				increment: "string?",
				minValue: "string?",
				maxValue: "string?",
				startWith: "string?",
				cache: "number?",
				cycle: "boolean?"
			}
		},
		indexes: {
			schema: "string",
			table: "string",
			name: "string",
			nameExplicit: "boolean",
			columns: [{
				value: "string",
				isExpression: "boolean",
				asc: "boolean",
				nullsFirst: "boolean",
				opclass: {
					name: "string",
					default: "boolean"
				}
			}],
			isUnique: "boolean",
			where: "string?",
			with: "string",
			method: "string"
		},
		fks: {
			schema: "string",
			table: "string",
			name: "string",
			nameExplicit: "boolean",
			columns: "string[]",
			schemaTo: "string",
			tableTo: "string",
			columnsTo: "string[]",
			onUpdate: [
				"NO ACTION",
				"RESTRICT",
				"SET NULL",
				"CASCADE",
				"SET DEFAULT",
				null
			],
			onDelete: [
				"NO ACTION",
				"RESTRICT",
				"SET NULL",
				"CASCADE",
				"SET DEFAULT",
				null
			]
		},
		pks: {
			schema: "string",
			table: "string",
			name: "string",
			columns: "string[]",
			nameExplicit: "boolean"
		},
		uniques: {
			schema: "string",
			table: "string",
			name: "string",
			nameExplicit: "boolean",
			columns: "string[]",
			nullsNotDistinct: "boolean"
		},
		checks: {
			schema: "string",
			table: "string",
			name: "string",
			value: "string"
		},
		sequences: {
			schema: "string",
			name: "string",
			incrementBy: "string?",
			minValue: "string?",
			maxValue: "string?",
			startWith: "string?",
			cacheSize: "number?",
			cycle: "boolean?"
		},
		roles: {
			name: "string",
			superuser: "boolean?",
			createDb: "boolean?",
			createRole: "boolean?",
			inherit: "boolean?",
			canLogin: "boolean?",
			replication: "boolean?",
			bypassRls: "boolean?",
			connLimit: "number?",
			password: "string?",
			validUntil: "string?"
		},
		privileges: {
			grantor: "string",
			grantee: "string",
			schema: "string",
			table: "string",
			type: privilegeTypes,
			isGrantable: "boolean"
		},
		policies: {
			schema: "string",
			table: "string",
			name: "string",
			as: ["PERMISSIVE", "RESTRICTIVE"],
			for: [
				"ALL",
				"SELECT",
				"INSERT",
				"UPDATE",
				"DELETE"
			],
			roles: "string[]",
			using: "string?",
			withCheck: "string?"
		},
		views: {
			schema: "string",
			name: "string",
			definition: "string?",
			with: {
				checkOption: [
					"local",
					"cascaded",
					null
				],
				securityBarrier: "boolean?",
				securityInvoker: "boolean?",
				fillfactor: "number?",
				toastTupleTarget: "number?",
				parallelWorkers: "number?",
				autovacuumEnabled: "boolean?",
				vacuumIndexCleanup: [
					"auto",
					"off",
					"on",
					null
				],
				vacuumTruncate: "boolean?",
				autovacuumVacuumThreshold: "number?",
				autovacuumVacuumScaleFactor: "number?",
				autovacuumVacuumCostDelay: "number?",
				autovacuumVacuumCostLimit: "number?",
				autovacuumFreezeMinAge: "number?",
				autovacuumFreezeMaxAge: "number?",
				autovacuumFreezeTableAge: "number?",
				autovacuumMultixactFreezeMinAge: "number?",
				autovacuumMultixactFreezeMaxAge: "number?",
				autovacuumMultixactFreezeTableAge: "number?",
				logAutovacuumMinDuration: "number?",
				userCatalogTable: "boolean?"
			},
			withNoData: "boolean?",
			using: "string?",
			tablespace: "string?",
			materialized: "boolean"
		},
		procedures: {
			schema: "string",
			name: "string",
			/** Canonical parameter list: decides CREATE OR REPLACE vs DROP + CREATE. */
			params: "string",
			/** The text between the dollar quotes, verbatim. */
			body: "string",
			language: "string"
		}
	}, {
		identity: {
			schemas: (r) => JSON.stringify([r.name]),
			tables: (r) => JSON.stringify([r.schema, r.name]),
			enums: (r) => JSON.stringify([r.schema, r.name]),
			columns: (r) => JSON.stringify([
				r.schema,
				r.table,
				r.name
			]),
			indexes: (r) => JSON.stringify([r.schema, r.name]),
			fks: (r) => JSON.stringify([
				r.schema,
				r.table,
				r.name
			]),
			pks: (r) => JSON.stringify([
				r.schema,
				r.table,
				r.name
			]),
			uniques: (r) => JSON.stringify([
				r.schema,
				r.table,
				r.name
			]),
			checks: (r) => JSON.stringify([
				r.schema,
				r.table,
				r.name
			]),
			sequences: (r) => JSON.stringify([r.schema, r.name]),
			roles: (r) => JSON.stringify([r.name]),
			privileges: (r) => JSON.stringify([
				r.schema,
				r.table,
				r.grantor,
				r.grantee,
				r.type
			]),
			policies: (r) => JSON.stringify([
				r.schema,
				r.table,
				r.name
			]),
			views: (r) => JSON.stringify([r.schema, r.name]),
			procedures: (r) => JSON.stringify([r.schema, r.name])
		},
		edges: {
			tables: [{
				to: "schemas",
				map: { name: "schema" }
			}],
			enums: [{
				to: "schemas",
				map: { name: "schema" }
			}],
			sequences: [{
				to: "schemas",
				map: { name: "schema" }
			}],
			views: [{
				to: "schemas",
				map: { name: "schema" }
			}],
			procedures: [{
				to: "schemas",
				map: { name: "schema" }
			}],
			checks: [{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			}],
			policies: [{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			}, {
				to: "roles",
				cascade: false,
				map: { name: { list: "roles" } }
			}],
			privileges: [
				{
					to: "tables",
					map: {
						schema: "schema",
						name: "table"
					}
				},
				{
					to: "roles",
					cascade: false,
					map: { name: "grantee" }
				},
				{
					to: "roles",
					cascade: false,
					map: { name: "grantor" }
				}
			],
			columns: [{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			}, {
				to: "enums",
				cascade: false,
				when: (r) => !!r.typeSchema && r.typeSchema !== "pg_catalog",
				map: {
					schema: "typeSchema",
					name: "type"
				}
			}],
			indexes: [{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			}, {
				to: "columns",
				map: {
					schema: "schema",
					table: "table",
					name: {
						list: "columns",
						pick: "value",
						skipWhen: "isExpression"
					}
				}
			}],
			pks: [{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			}, {
				to: "columns",
				map: {
					schema: "schema",
					table: "table",
					name: { list: "columns" }
				}
			}],
			uniques: [{
				to: "tables",
				map: {
					schema: "schema",
					name: "table"
				}
			}, {
				to: "columns",
				map: {
					schema: "schema",
					table: "table",
					name: { list: "columns" }
				}
			}],
			fks: [
				{
					to: "tables",
					map: {
						schema: "schema",
						name: "table"
					}
				},
				{
					to: "columns",
					map: {
						schema: "schema",
						table: "table",
						name: { list: "columns" }
					}
				},
				{
					to: "tables",
					map: {
						schema: "schemaTo",
						name: "tableTo"
					}
				},
				{
					to: "columns",
					map: {
						schema: "schemaTo",
						table: "tableTo",
						name: { list: "columnsTo" }
					}
				}
			]
		}
	});
};
function postgresToRelationsPull(schema) {
	return Object.values(schema.tables.list()).map((table) => {
		const rawTable = tableFromDDL(table, schema);
		return {
			schema: rawTable.schema,
			foreignKeys: rawTable.fks,
			columns: rawTable.columns.map((it) => ({ name: it.name })),
			uniques: [...Object.values(rawTable.uniques).map((unq) => ({ columns: unq.columns })), ...Object.values(rawTable.indexes).map((idx) => ({ columns: idx.columns.map((idxc) => {
				if (!idxc.isExpression && idx.isUnique) return idxc.value;
			}).filter((item) => item !== void 0) }))]
		};
	});
}
const tableFromDDL = (table, ddl) => {
	const filter = {
		schema: table.schema,
		table: table.name
	};
	const columns = ddl.columns.list(filter);
	const pk = ddl.pks.one(filter);
	const fks = ddl.fks.list(filter);
	const uniques = ddl.uniques.list(filter);
	const checks = ddl.checks.list(filter);
	const indexes = ddl.indexes.list(filter);
	const policies = ddl.policies.list(filter);
	return {
		...table,
		columns,
		pk,
		fks,
		uniques,
		checks,
		indexes,
		policies
	};
};
const tablesFromDDL = (tables, ddl) => {
	const keyOf = (it) => JSON.stringify([it.schema, it.table]);
	const byTable = (rows) => {
		const groups = /* @__PURE__ */ new Map();
		for (const row of rows) {
			const group = groups.get(keyOf(row));
			if (group) group.push(row);
			else groups.set(keyOf(row), [row]);
		}
		return groups;
	};
	const columns = byTable(ddl.columns.list());
	const pks = byTable(ddl.pks.list());
	const fks = byTable(ddl.fks.list());
	const uniques = byTable(ddl.uniques.list());
	const checks = byTable(ddl.checks.list());
	const indexes = byTable(ddl.indexes.list());
	const policies = byTable(ddl.policies.list());
	return tables.map((table) => {
		const key = keyOf({
			schema: table.schema,
			table: table.name
		});
		return {
			...table,
			columns: columns.get(key) ?? [],
			pk: pks.get(key)?.[0] ?? null,
			fks: fks.get(key) ?? [],
			uniques: uniques.get(key) ?? [],
			checks: checks.get(key) ?? [],
			indexes: indexes.get(key) ?? [],
			policies: policies.get(key) ?? []
		};
	});
};
var DuplicateEntityError = class extends Error {
	entityType;
	key;
	constructor(entityType, key) {
		super(`The snapshot lists two rows of ${entityType} with the key ${key}. A snapshot must list every entity one time.`);
		this.entityType = entityType;
		this.key = key;
	}
};
const fromEntities = (entities) => {
	const ddl = createDDL();
	for (const it of entities) if (ddl.entities.push(it).status === "CONFLICT") throw new DuplicateEntityError(it.entityType, ddl.key(it.entityType, it));
	return ddl;
};
const interimToDDL = (schema) => {
	const ddl = createDDL();
	const errors = [];
	for (const it of schema.schemas) if (ddl.schemas.push(it).status === "CONFLICT") errors.push({
		type: "schema_name_duplicate",
		name: it.name
	});
	for (const it of schema.enums) {
		const res = ddl.enums.push(it);
		if (new Set(it.values).size !== it.values.length) errors.push({
			type: "enum_values_duplicate",
			schema: it.schema,
			name: it.name
		});
		if (res.status === "CONFLICT") errors.push({
			type: "enum_name_duplicate",
			schema: it.schema,
			name: it.name
		});
	}
	for (const it of schema.tables) if (ddl.tables.push(it).status === "CONFLICT") errors.push({
		type: "table_name_duplicate",
		schema: it.schema,
		name: it.name
	});
	for (const column of schema.columns) {
		const { pk: _1, pkName: _2, unique: _3, uniqueName: _4, uniqueNullsNotDistinct: _5, ...rest } = column;
		if (ddl.columns.push(rest).status === "CONFLICT") errors.push({
			type: "column_name_duplicate",
			schema: column.schema,
			table: column.table,
			name: column.name
		});
	}
	for (const it of schema.indexes) {
		const { forPK: _1, forUnique: _2, ...rest } = it;
		if (ddl.indexes.push(rest).status === "CONFLICT") errors.push({
			type: "index_duplicate",
			schema: it.schema,
			table: it.table,
			name: it.name
		});
	}
	for (const it of schema.fks) if (ddl.fks.push(it).status === "CONFLICT") errors.push({
		type: "constraint_name_duplicate",
		schema: it.schema,
		table: it.table,
		name: it.name
	});
	for (const it of schema.pks) if (ddl.pks.push(it).status === "CONFLICT") errors.push({
		type: "constraint_name_duplicate",
		schema: it.schema,
		table: it.table,
		name: it.name
	});
	for (const column of schema.columns.filter((it) => it.pk)) {
		const name = column.pkName !== null ? column.pkName : defaultNameForPK(column.table);
		if (ddl.pks.one({
			schema: column.schema,
			table: column.table
		}) !== null) continue;
		ddl.pks.push({
			schema: column.schema,
			table: column.table,
			name,
			nameExplicit: column.pkName !== null,
			columns: [column.name]
		});
	}
	for (const it of schema.uniques) if (ddl.uniques.push(it).status === "CONFLICT") errors.push({
		type: "constraint_name_duplicate",
		schema: it.schema,
		table: it.table,
		name: it.name
	});
	for (const column of schema.columns.filter((it) => it.unique)) {
		const name = column.uniqueName !== null ? column.uniqueName : defaultNameForUnique(column.table, column.name);
		if (ddl.uniques.one({
			schema: column.schema,
			table: column.table,
			columns: [column.name]
		}) !== null) continue;
		ddl.uniques.push({
			schema: column.schema,
			table: column.table,
			name,
			nameExplicit: column.uniqueName !== null,
			nullsNotDistinct: column.uniqueNullsNotDistinct,
			columns: [column.name]
		});
	}
	for (const it of schema.checks) if (ddl.checks.push(it).status === "CONFLICT") errors.push({
		type: "constraint_name_duplicate",
		schema: it.schema,
		table: it.table,
		name: it.name
	});
	for (const it of schema.sequences) if (ddl.sequences.push(it).status === "CONFLICT") errors.push({
		type: "sequence_name_duplicate",
		schema: it.schema,
		name: it.name
	});
	for (const it of schema.roles) if (ddl.roles.push(it).status === "CONFLICT") errors.push({
		type: "role_duplicate",
		name: it.name
	});
	for (const it of schema.privileges) if (ddl.privileges.push(it).status === "CONFLICT") errors.push({
		type: "privilege_duplicate",
		name: `${it.grantor}_${it.grantee}_${it.type}`
	});
	for (const it of schema.policies) if (ddl.policies.push(it).status === "CONFLICT") errors.push({
		type: "policy_duplicate",
		schema: it.schema,
		table: it.table,
		policy: it.name
	});
	for (const it of schema.views) if (ddl.views.push(it).status === "CONFLICT") errors.push({
		type: "view_name_duplicate",
		schema: it.schema,
		name: it.name
	});
	for (const it of schema.procedures) if (ddl.procedures.push(it).status === "CONFLICT") errors.push({
		type: "procedure_name_duplicate",
		schema: it.schema,
		name: it.name
	});
	for (const it of ddl.entities.list()) if (!ddl.entities.validate(it)) throw new Error(`Invalid entity: ${JSON.stringify(it)}`);
	return {
		ddl,
		errors
	};
};
//#endregion
//#region src/dialects/postgres/versions.ts
const isDeltaSnapshot = (it) => Array.isArray(it.prevIds) && Array.isArray(it.type === "diff" ? it.deltas : it.ddl);
const upToV10 = (snapshots) => {
	const withoutConcurrently = (row) => {
		const { concurrently: _, ...rest } = row;
		return rest;
	};
	return snapshots.map((snapshot) => {
		if (snapshot.version !== "9") return snapshot;
		if (snapshot.type === "base") return {
			...snapshot,
			version: "10",
			ddl: snapshot.ddl.map((row) => row.entityType === "indexes" ? withoutConcurrently(row) : row)
		};
		return {
			...snapshot,
			version: "10",
			deltas: snapshot.deltas.flatMap((it) => {
				if (it.op === "create" && it.row.entityType === "indexes") return [{
					...it,
					row: withoutConcurrently(it.row)
				}];
				if (it.op === "alter" && parseEntityKey(it.key)[0] === "indexes") {
					const set = withoutConcurrently(it.set);
					return Object.keys(set).length > 0 ? [{
						...it,
						set
					}] : [];
				}
				return [it];
			})
		};
	});
};
const isSnapshotV8 = (it) => Array.isArray(it.ddl) && Array.isArray(it.prevIds);
const upToV8 = (it) => {
	if (Number(it.version) < 7) return upToV8(updateUpToV7(it));
	const json = it;
	const hints = [];
	const ddl = createDDL();
	for (const schema of Object.values(json.schemas)) ddl.schemas.push({ name: schema });
	if (json.sequences) for (const seq of Object.values(json.sequences)) ddl.sequences.push({
		schema: seq.schema,
		name: seq.name,
		startWith: seq.startWith ?? null,
		incrementBy: seq.increment ?? null,
		minValue: seq.minValue ?? null,
		maxValue: seq.maxValue ?? null,
		cacheSize: seq.cache ? Number(seq.cache) : null,
		cycle: seq.cycle ?? null
	});
	for (const table of Object.values(json.tables)) {
		const schema = table.schema || "public";
		const isRlsEnabled = table.isRLSEnabled || Object.keys(table.policies ?? {}).length > 0 || Object.values(json.policies ?? {}).some((it) => it.on === table.name && (it.schema ?? "public") === schema);
		ddl.tables.push({
			schema,
			name: table.name,
			isRlsEnabled
		});
		for (const column of Object.values(table.columns)) {
			if (column.primaryKey) ddl.pks.push({
				schema,
				table: table.name,
				columns: [column.name],
				name: defaultNameForPK(table.name),
				nameExplicit: false
			});
			const [baseType, dimensions] = extractBaseTypeAndDimensions(column.type);
			let fixedType = baseType.startsWith("numeric(") ? baseType.replace(", ", ",") : baseType;
			ddl.columns.push({
				schema,
				table: table.name,
				name: column.name,
				type: fixedType,
				notNull: column.notNull,
				typeSchema: column.typeSchema ?? null,
				dimensions,
				generated: column.generated ?? null,
				identity: column.identity ? {
					name: column.identity.name,
					type: column.identity.type,
					startWith: column.identity.startWith ?? null,
					minValue: column.identity.minValue ?? null,
					maxValue: column.identity.maxValue ?? null,
					increment: column.identity.increment ?? null,
					cache: column.identity.cache ? Number(column.identity.cache) : null,
					cycle: column.identity.cycle ?? null
				} : null,
				default: typeof column.default === "undefined" ? null : trimDefaultValueSuffix(String(column.default))
			});
		}
		if (table.compositePrimaryKeys) for (const pk of Object.values(table.compositePrimaryKeys)) {
			const nameExplicit = `${table.name}_${pk.columns.join("_")}_pk` !== pk.name;
			if (!nameExplicit) hints.push(`update pk name: ${pk.name} -> ${defaultNameForPK(table.name)}`);
			ddl.pks.push({
				schema,
				table: table.name,
				name: pk.name,
				columns: pk.columns,
				nameExplicit
			});
		}
		if (table.uniqueConstraints) for (const unique of Object.values(table.uniqueConstraints)) {
			const nameExplicit = `${table.name}_${unique.columns.join("_")}_unique` !== unique.name;
			if (!nameExplicit) hints.push(`update unique name: ${unique.name} -> ${defaultNameForUnique(table.name, ...unique.columns)}`);
			ddl.uniques.push({
				schema,
				table: table.name,
				columns: unique.columns,
				name: unique.name,
				nameExplicit,
				nullsNotDistinct: unique.nullsNotDistinct ?? defaults.nullsNotDistinct
			});
		}
		for (const check of Object.values(table.checkConstraints ?? {})) ddl.checks.push({
			schema,
			table: table.name,
			name: check.name,
			value: check.value
		});
		for (const idx of Object.values(table.indexes)) {
			const columns = idx.columns.map((it) => {
				return {
					value: it.expression,
					isExpression: it.isExpression,
					asc: it.asc,
					nullsFirst: it.nulls ? it.nulls !== "last" : false,
					opclass: it.opclass ? {
						name: it.opclass,
						default: false
					} : null
				};
			});
			const nameExplicit = columns.some((it) => it.isExpression === true) || `${table.name}_${columns.map((it) => it.value).join("_")}_index` !== idx.name;
			if (!nameExplicit) hints.push(`rename index name: ${idx.name} -> ${defaultNameForIndex(table.name, idx.columns.map((x) => x.expression))}`);
			ddl.indexes.push({
				schema,
				table: table.name,
				name: idx.name,
				columns,
				isUnique: idx.isUnique,
				method: idx.method,
				where: idx.where ?? null,
				with: idx.with && Object.keys(idx.with).length > 0 ? Object.entries(idx.with).map((it) => `${it[0]}=${it[1]}`).join(",") : "",
				nameExplicit
			});
		}
		for (const fk of Object.values(table.foreignKeys)) {
			const nameExplicit = `${fk.tableFrom}_${fk.columnsFrom.join("_")}_${fk.tableTo}_${fk.columnsTo.join("_")}_fk` !== fk.name;
			const name = fk.name.length < 63 ? fk.name : fk.name.slice(0, 63);
			ddl.fks.push({
				schema,
				name,
				nameExplicit,
				table: fk.tableFrom,
				columns: fk.columnsFrom,
				schemaTo: fk.schemaTo || "public",
				tableTo: fk.tableTo,
				columnsTo: fk.columnsTo,
				onDelete: fk.onDelete?.toUpperCase() ?? "NO ACTION",
				onUpdate: fk.onUpdate?.toUpperCase() ?? "NO ACTION"
			});
		}
		for (const policy of Object.values(table.policies ?? {})) ddl.policies.push({
			schema,
			table: table.name,
			name: policy.name,
			as: policy.as ?? "PERMISSIVE",
			for: policy.for ?? "ALL",
			roles: policy.to ?? [],
			using: policy.using ?? null,
			withCheck: policy.withCheck ?? null
		});
	}
	for (const en of Object.values(json.enums)) ddl.enums.push({
		schema: en.schema,
		name: en.name,
		values: en.values
	});
	for (const role of Object.values(json.roles ?? {})) ddl.roles.push({
		name: role.name,
		createRole: role.createRole,
		createDb: role.createDb,
		inherit: role.inherit,
		bypassRls: null,
		canLogin: null,
		connLimit: null,
		password: null,
		replication: null,
		superuser: null,
		validUntil: null
	});
	for (const policy of Object.values(json.policies ?? {})) ddl.policies.push({
		schema: policy.schema ?? "public",
		table: policy.on,
		name: policy.name,
		as: policy.as ?? "PERMISSIVE",
		roles: policy.to ?? [],
		for: policy.for ?? "ALL",
		using: policy.using ?? null,
		withCheck: policy.withCheck ?? null
	});
	for (const v of Object.values(json.views ?? {})) {
		if (v.isExisting) continue;
		const opt = v.with;
		ddl.views.push({
			schema: v.schema,
			name: v.name,
			definition: v.definition ?? null,
			tablespace: v.tablespace ?? null,
			withNoData: v.withNoData ?? null,
			using: v.using ?? null,
			with: opt ? {
				checkOption: getOrNull(opt, "checkOption"),
				securityBarrier: getOrNull(opt, "securityBarrier"),
				securityInvoker: getOrNull(opt, "securityInvoker"),
				autovacuumEnabled: getOrNull(opt, "autovacuumEnabled"),
				autovacuumFreezeMaxAge: getOrNull(opt, "autovacuumFreezeMaxAge"),
				autovacuumFreezeMinAge: getOrNull(opt, "autovacuumFreezeMinAge"),
				autovacuumFreezeTableAge: getOrNull(opt, "autovacuumFreezeTableAge"),
				autovacuumMultixactFreezeMaxAge: getOrNull(opt, "autovacuumMultixactFreezeMaxAge"),
				autovacuumMultixactFreezeMinAge: getOrNull(opt, "autovacuumMultixactFreezeMinAge"),
				autovacuumMultixactFreezeTableAge: getOrNull(opt, "autovacuumMultixactFreezeTableAge"),
				autovacuumVacuumCostDelay: getOrNull(opt, "autovacuumVacuumCostDelay"),
				autovacuumVacuumCostLimit: getOrNull(opt, "autovacuumVacuumCostLimit"),
				autovacuumVacuumScaleFactor: getOrNull(opt, "autovacuumVacuumScaleFactor"),
				autovacuumVacuumThreshold: getOrNull(opt, "autovacuumVacuumThreshold"),
				fillfactor: getOrNull(opt, "fillfactor"),
				logAutovacuumMinDuration: getOrNull(opt, "logAutovacuumMinDuration"),
				parallelWorkers: getOrNull(opt, "parallelWorkers"),
				toastTupleTarget: getOrNull(opt, "toastTupleTarget"),
				userCatalogTable: getOrNull(opt, "userCatalogTable"),
				vacuumIndexCleanup: getOrNull(opt, "vacuumIndexCleanup"),
				vacuumTruncate: getOrNull(opt, "vacuumTruncate")
			} : null,
			materialized: v.materialized
		});
	}
	const renameName = (key, parts) => {
		const name = key.replaceAll("\"", "");
		return key.split("\".\"").length < parts ? `public.${name}` : name;
	};
	const renames = [
		...Object.entries(json._meta.schemas).map(([from, to]) => `${renameName(from, 1)}->${renameName(to, 1)}`),
		...Object.entries(json._meta.tables).map(([from, to]) => `${renameName(from, 2)}->${renameName(to, 2)}`),
		...Object.entries(json._meta.columns).map(([from, to]) => `${renameName(from, 3)}->${renameName(to, 3)}`)
	];
	return {
		snapshot: {
			id: json.id,
			prevIds: [json.prevId],
			version: "8",
			dialect: "postgres",
			ddl: ddl.entities.list(),
			renames
		},
		hints
	};
};
const extractBaseTypeAndDimensions = (it) => {
	const dimensionRegex = /\[[^\]]*\]/g;
	const count = (it.match(dimensionRegex) || []).length;
	return [it.replace(dimensionRegex, ""), count];
};
const updateUpToV7 = (it) => {
	if (Number(it.version) < 6) return updateUpToV7(updateUpToV6(it));
	const schema = it;
	const tables = Object.fromEntries(Object.entries(schema.tables).map((it) => {
		const table = it[1];
		const mappedIndexes = Object.fromEntries(Object.entries(table.indexes).map((idx) => {
			const { columns, ...rest } = idx[1];
			const mappedColumns = columns.map((it) => {
				return {
					expression: it,
					isExpression: false,
					asc: true,
					nulls: "last",
					opClass: void 0
				};
			});
			return [idx[0], {
				columns: mappedColumns,
				with: {},
				...rest
			}];
		}));
		return [it[0], {
			...table,
			indexes: mappedIndexes,
			policies: {},
			isRLSEnabled: false,
			checkConstraints: {}
		}];
	}));
	return {
		...schema,
		version: "7",
		dialect: "postgresql",
		sequences: {},
		tables,
		policies: {},
		views: {},
		roles: {}
	};
};
const updateUpToV6 = (it) => {
	if (Number(it.version) < 5) return updateUpToV6(updateToV5(it));
	const schema = it;
	const tables = Object.fromEntries(Object.entries(schema.tables).map((it) => {
		const table = it[1];
		return [`${table.schema || "public"}.${table.name}`, table];
	}));
	const enums = Object.fromEntries(Object.entries(schema.enums).map((it) => {
		const en = it[1];
		return [`public.${en.name}`, {
			name: en.name,
			schema: "public",
			values: Object.values(en.values)
		}];
	}));
	return {
		...schema,
		version: "6",
		dialect: "postgresql",
		tables,
		enums
	};
};
const updateToV5 = (it) => {
	if (Number(it.version) < 4) throw new Error("Snapshot version <4");
	const obj = it;
	const mappedTables = {};
	for (const [key, table] of Object.entries(obj.tables)) {
		const mappedColumns = {};
		for (const [ckey, column] of Object.entries(table.columns)) {
			let newDefault = column.default;
			let newType = column.type;
			if (column.type.toLowerCase() === "date") {
				if (typeof column.default !== "undefined") {
					if (column.default.startsWith("'") && column.default.endsWith("'")) newDefault = `'${column.default.substring(1, column.default.length - 1).split("T")[0]}'`;
					else newDefault = column.default.split("T")[0];
				}
			} else if (column.type.toLowerCase().startsWith("timestamp")) {
				if (typeof column.default !== "undefined") {
					if (column.default.startsWith("'") && column.default.endsWith("'")) newDefault = `'${column.default.substring(1, column.default.length - 1).replace("T", " ").slice(0, 23)}'`;
					else newDefault = column.default.replace("T", " ").slice(0, 23);
				}
				newType = column.type.toLowerCase().replace("timestamp (", "timestamp(");
			} else if (column.type.toLowerCase().startsWith("time")) newType = column.type.toLowerCase().replace("time (", "time(");
			else if (column.type.toLowerCase().startsWith("interval")) newType = column.type.toLowerCase().replace(" (", "(");
			mappedColumns[ckey] = {
				...column,
				default: newDefault,
				type: newType
			};
		}
		mappedTables[key] = {
			...table,
			columns: mappedColumns,
			compositePrimaryKeys: {},
			uniqueConstraints: {}
		};
	}
	return {
		...obj,
		version: "5",
		tables: mappedTables,
		_meta: {
			schemas: {},
			tables: {},
			columns: {}
		}
	};
};
//#endregion
export { DuplicateEntityError as a, interimToDDL as c, tableFromDDL as d, tablesFromDDL as f, upToV8 as i, postgresToRelationsPull as l, isSnapshotV8 as n, createDDL as o, upToV10 as r, fromEntities as s, isDeltaSnapshot as t, privilegeTypes as u };
