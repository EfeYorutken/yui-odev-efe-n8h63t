
import { At as require_hanji, I as humanLog, T as IntrospectProgress, Vt as outputFormat, Wt as chalk, n as CommandOutputCliError } from "./errors-CwHut8V4.js";
import { C as originUUID, N as trimChar, O as splitExpressions, n as escapeForSqlTemplate, p as assertUnreachable, r as escapeForTsLiteral, x as mapBy } from "./grammar-B3vKKcPp.js";
import "./utils-zlQ0EB9t.js";
import { A as createDDL, F as defaultNameForFK, I as defaultNameForPK, K as parseOnType, M as tableFromDDL, O as toJsonSnapshot, P as defaultForColumn, Q as typeFor, U as isSystemNamespace, Y as stringFromDatabaseIdentityProperty, j as interimToDDL, k as cockroachToRelationsPull, q as parseViewDefinition, s as prepareOutFolder, z as defaults } from "./utils-node-CmcOj8DH.js";
import { o as inspect, r as filterMigrationsSchema } from "./utils-DtR2nTSx.js";
import { r as writeResult } from "./generate-common-VusRIPHn.js";
import { t as ddlDiff } from "./diff-Cw5pPfsk.js";
import { n as resolver } from "./prompts-BEsaBfRX.js";
import { r as withCasing, t as prepareEntityFilter } from "./pull-utils-NZsXNPi9.js";
import { n as summarizeSchemaMappingErrors, t as relationsToTypeScript } from "./pull-common-t6jd5N6l.js";
import { writeFileSync } from "fs";
import { join } from "path";
import { toCamelCase } from "drizzle-orm/casing";
//#region src/dialects/cockroach/introspect.ts
var import_hanji = require_hanji();
const fromDatabase = async (db, filter, progressCallback = () => {}, queryCallback = () => {}) => {
	const schemas = [];
	const enums = [];
	const tables = [];
	const columns = [];
	const indexes = [];
	const pks = [];
	const fks = [];
	const checks = [];
	const sequences = [];
	const roles = [];
	const policies = [];
	const views = [];
	const viewColumns = [];
	const accessMethodsQuery = db.query(`SELECT oid, amname as name, amtype as type FROM pg_am ORDER BY amname;`).then((rows) => {
		queryCallback("accessMethods", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("accessMethods", [], err);
		throw err;
	});
	const tablespacesQuery = db.query("SELECT oid, spcname as \"name\" FROM pg_tablespace ORDER BY lower(spcname);").then((rows) => {
		queryCallback("tablespaces", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("tablespaces", [], err);
		throw err;
	});
	const namespacesQuery = db.query("select oid, nspname as name from pg_namespace ORDER BY lower(nspname);").then((rows) => {
		queryCallback("namespaces", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("namespaces", [], err);
		throw err;
	});
	const [ams, _tablespaces, namespaces] = await Promise.all([
		accessMethodsQuery,
		tablespacesQuery,
		namespacesQuery
	]);
	const { system: _, other: filteredNamespaces } = namespaces.reduce((acc, it) => {
		if (isSystemNamespace(it.name)) acc.system.push(it);
		else acc.other.push(it);
		return acc;
	}, {
		system: [],
		other: []
	});
	const filteredNamespacesStringForSQL = filteredNamespaces.map((ns) => `'${ns.name}'`).join(",");
	schemas.push(...filteredNamespaces.map((it) => ({
		entityType: "schemas",
		name: it.name
	})));
	const relationsList = await db.query(`
			SELECT
				pg_class.oid,
				relnamespace AS "schemaId",
				nspname as "schema",
				relname AS "name",
				relkind AS "kind",
				relam as "accessMethod",
				reloptions::text[] as "options",
				reltablespace as "tablespaceid",
				relrowsecurity AS "rlsEnabled"
			FROM
				pg_catalog.pg_class
			JOIN pg_catalog.pg_namespace ON pg_namespace.oid OPERATOR(pg_catalog.=) relnamespace
			WHERE
				relkind IN ('r', 'p', 'v', 'm', 'S', 'i')
				AND nspname IN (${filteredNamespacesStringForSQL})
			ORDER BY pg_catalog.lower(nspname), pg_catalog.lower(relname);`).then((rows) => {
		queryCallback("tables", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("tables", [], err);
		throw err;
	});
	const tablesList = relationsList.filter((it) => it.kind === "r" || it.kind === "v" || it.kind === "m");
	const sequenceRelations = relationsList.filter((it) => it.kind === "S");
	const indexRelations = relationsList.filter((it) => it.kind === "i");
	const viewsList = tablesList.filter((it) => it.kind === "v" || it.kind === "m").map((it) => {
		return {
			...it,
			schema: trimChar(it.schema, "\"")
		};
	});
	const filteredTables = tablesList.filter((it) => it.kind === "r").map((it) => {
		return {
			...it,
			schema: trimChar(it.schema, "\"")
		};
	});
	const filteredTableIds = filteredTables.map((it) => it.oid);
	const viewsIds = viewsList.map((it) => it.oid);
	const filteredViewsAndTableIds = [...filteredTableIds, ...viewsIds];
	const filterByTableIds = filteredTableIds.length > 0 ? `(${filteredTableIds.join(",")})` : "";
	const filterByTableAndViewIds = filteredViewsAndTableIds.length > 0 ? `(${filteredViewsAndTableIds.join(",")})` : "";
	for (const table of filteredTables) tables.push({
		entityType: "tables",
		schema: table.schema,
		name: table.name,
		isRlsEnabled: table.rlsEnabled
	});
	const dependQuery = db.query(`
		SELECT
			-- sequence id
			objid as oid,
			refobjid as "tableId",
			refobjsubid as "ordinality",
			
			-- a = auto
			deptype
		FROM
			pg_depend
		where ${filterByTableIds ? ` refobjid in ${filterByTableIds}` : "false"};
	`).then((rows) => {
		queryCallback("dependencies", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("dependencies", [], err);
		throw err;
	});
	const enumsQuery = db.query(`SELECT
				pg_type.oid as "oid",
				typname as "name",
				nspname as "schema",
				pg_type.typarray as "arrayTypeId",
				pg_enum.enumsortorder AS "ordinality",
				pg_enum.enumlabel AS "value"
			FROM
				pg_catalog.pg_type
			JOIN pg_catalog.pg_enum ON pg_enum.enumtypid OPERATOR(pg_catalog.=) pg_type.oid
			JOIN pg_catalog.pg_namespace ON pg_namespace.oid OPERATOR(pg_catalog.=) pg_type.typnamespace
			WHERE
				pg_type.typtype OPERATOR(pg_catalog.=) 'e'
				AND nspname IN (${filteredNamespacesStringForSQL})
			ORDER BY pg_type.oid, pg_enum.enumsortorder
		`).then((rows) => {
		queryCallback("enums", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("enums", [], err);
		throw err;
	});
	const sequencesQuery = db.query(`SELECT
				schemaname as "schema",
				sequencename as "name",
				start_value as "startWith",
				min_value as "minValue",
				max_value as "maxValue",
				increment_by as "incrementBy",
				cycle as "cycle",
				cache_size as "cacheSize"
			FROM pg_catalog.pg_sequences
			WHERE schemaname IN (${filteredNamespacesStringForSQL})
			ORDER BY pg_catalog.lower(schemaname), pg_catalog.lower(sequencename);`).then((rows) => {
		queryCallback("sequences", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("sequences", [], err);
		throw err;
	});
	const policiesQuery = db.query(`SELECT
				polrelid as "tableId",
				polname as "name",
				polpermissive as "permissive",
				polroles as "roles",
				polcmd as "command",
				polqual as "using",
				polwithcheck as "withCheck"
			FROM pg_catalog.pg_policy
			WHERE ${filterByTableIds ? `polrelid in ${filterByTableIds}` : "false"};`).then((rows) => {
		queryCallback("policies", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("policies", [], err);
		throw err;
	});
	const roleNamesQuery = db.query(`SELECT oid, rolname as name FROM pg_catalog.pg_roles;`).then((rows) => {
		queryCallback("roleNames", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("roleNames", [], err);
		throw err;
	});
	const rolesQuery = db.query(`SHOW roles;`).then((rows) => {
		queryCallback("roles", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("roles", [], err);
		throw err;
	});
	const constraintsQuery = db.query(`
    SELECT
      oid,
      connamespace AS "schemaId",
      conrelid AS "tableId",
      conname AS "name",
      contype AS "type", 
      pg_get_constraintdef(oid) AS "definition",
      conindid AS "indexId",
      conkey AS "columnsOrdinals",
      confrelid AS "tableToId",
      confkey AS "columnsToOrdinals",
      confupdtype AS "onUpdate",
      confdeltype AS "onDelete"
    FROM
      pg_constraint
    WHERE ${filterByTableIds ? ` conrelid in ${filterByTableIds}` : "false"}
	ORDER BY connamespace, conrelid, lower(conname)
  `).then((rows) => {
		queryCallback("constraints", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("constraints", [], err);
		throw err;
	});
	const defaultsQuery = db.query(`
		SELECT
			adrelid AS "tableId",
			adnum AS "ordinality",
			pg_get_expr(adbin, adrelid) AS "expression"
		FROM
			pg_attrdef
      WHERE ${filterByTableAndViewIds ? `adrelid IN ${filterByTableAndViewIds}` : "false"};
	`).then((rows) => {
		queryCallback("defaults", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("defaults", [], err);
		throw err;
	});
	const columnsQuery = db.query(`SELECT
				attrelid AS "tableId",
				attname AS "name",
				attnum AS "ordinality",
				attnotnull AS "notNull",
				atttypid as "typeId",
				attgenerated as "generatedType",
				attidentity as "identityType",
				format_type(atttypid, atttypmod) as "type"
			FROM
				pg_attribute
			WHERE
			${filterByTableAndViewIds ? ` attrelid in ${filterByTableAndViewIds}` : "false"}
				AND attnum > 0
				AND attisdropped = FALSE
			ORDER BY attnum
		;`).then((rows) => {
		queryCallback("columns", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("columns", [], err);
		throw err;
	});
	const extraColumnDataTypesQuery = db.query(`SELECT
			table_schema as table_schema,
			table_name as table_name,
			column_name as column_name,
			lower(crdb_sql_type) as data_type,
			is_hidden as is_hidden
		FROM information_schema.columns
		WHERE ${tablesList.length ? `table_schema in (${filteredNamespacesStringForSQL}) AND table_name in (${tablesList.map((it) => `'${it.name}'`).join(", ")})` : "false"}
	`).then((rows) => {
		queryCallback("extraColumnDataTypes", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("extraColumnDataTypes", [], err);
		throw err;
	});
	const viewDefinitionsQuery = viewsIds.length === 0 ? Promise.resolve([]) : db.query(`SELECT oid, pg_catalog.pg_get_viewdef(oid, true) AS "definition" FROM pg_catalog.pg_class WHERE oid IN (${viewsIds.join(",")});`).then((rows) => {
		queryCallback("views", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("views", [], err);
		throw err;
	});
	const [dependList, enumsList, sequencesRows, policiesList, roleNamesList, rolesList, constraintsList, rawColumnsList, extraColumnDataTypesList, defaultsList, viewDefinitionsList] = await Promise.all([
		dependQuery,
		enumsQuery,
		sequencesQuery,
		policiesQuery,
		roleNamesQuery,
		rolesQuery,
		constraintsQuery,
		columnsQuery,
		extraColumnDataTypesQuery,
		defaultsQuery,
		viewDefinitionsQuery
	]);
	const compareLower = (a, b) => {
		const [x, y] = [a.toLowerCase(), b.toLowerCase()];
		return x < y ? -1 : x > y ? 1 : 0;
	};
	const sequencesList = sequencesRows.flatMap((it) => {
		const relation = sequenceRelations.find((rel) => trimChar(rel.schema, "\"") === trimChar(it.schema, "\"") && rel.name === it.name);
		return relation ? [{
			...it,
			oid: relation.oid
		}] : [];
	});
	const columnsList = rawColumnsList.map((it) => {
		const table = tablesList.find((t) => t.oid === it.tableId);
		const extra = extraColumnDataTypesList.find((e) => e.column_name === it.name && e.table_name === table.name && e.table_schema === table.schema);
		return {
			...it,
			kind: table.kind,
			dimensions: it.type.endsWith("[]") ? "1" : "0",
			isHidden: extra?.is_hidden === "YES",
			metadata: null
		};
	});
	const columnsWithMetadata = columnsList.filter((it) => it.identityType !== "" || it.generatedType === "s");
	if (columnsWithMetadata.length > 0) {
		const literal = (value) => `'${value.replaceAll("'", "''")}'`;
		const tableIds = new Set(columnsWithMetadata.map((it) => it.tableId));
		const tables = tablesList.filter((it) => tableIds.has(it.oid));
		const metadataList = await db.query(`SELECT
					c.table_schema,
					c.table_name,
					c.column_name,
					pg_get_serial_sequence(quote_ident(c.table_schema) || '.' || quote_ident(c.table_name), c.column_name)::regclass::oid::text as "seqId",
					c.identity_generation AS generation,
					c.identity_start AS "start",
					c.identity_increment AS "increment",
					c.identity_maximum AS "max",
					c.identity_minimum AS "min",
					c.identity_cycle AS "cycle",
					c.generation_expression AS "expression"
				FROM information_schema.columns c
				WHERE (c.table_schema, c.table_name) IN (${tables.map((it) => `(${literal(it.schema)}, ${literal(it.name)})`).join(", ")})
					AND (c.is_identity = 'YES' OR c.is_generated = 'ALWAYS')`).then((rows) => {
			queryCallback("columnsMetadata", rows, null);
			return rows;
		}).catch((err) => {
			queryCallback("columnsMetadata", [], err);
			throw err;
		});
		for (const column of columnsWithMetadata) {
			const table = tablesList.find((it) => it.oid === column.tableId);
			const row = metadataList.find((it) => table && it.table_schema === table.schema && it.table_name === table.name && it.column_name === column.name);
			if (!row) continue;
			const { table_schema: _schema, table_name: _table, column_name: _column, ...metadata } = row;
			column.metadata = metadata;
		}
	}
	const columnPosition = (tableId, ordinality) => `${tableId}:${ordinality}`;
	const tablesById = mapBy(tablesList, (it) => it.oid);
	const viewsById = mapBy(viewsList, (it) => it.oid);
	const namespacesById = mapBy(namespaces, (it) => it.oid);
	const sequencesById = mapBy(sequencesList, (it) => it.oid);
	const dependsById = mapBy(dependList, (it) => it.oid);
	const defaultsByPosition = mapBy(defaultsList, (it) => columnPosition(it.tableId, it.ordinality));
	const columnsByPosition = mapBy(columnsList, (it) => columnPosition(it.tableId, it.ordinality));
	const extraColumnDataTypesByColumn = mapBy(extraColumnDataTypesList, (it) => JSON.stringify([
		it.table_schema,
		it.table_name,
		it.column_name
	]));
	const singleColumnConstraintsByPosition = (type) => mapBy(constraintsList.filter((it) => it.type === type && it.columnsOrdinals.length === 1), (it) => columnPosition(it.tableId, it.columnsOrdinals[0]));
	const uniquesByPosition = singleColumnConstraintsByPosition("u");
	const pksByPosition = singleColumnConstraintsByPosition("p");
	const pkIndexIds = new Set(constraintsList.filter((it) => it.type === "p").map((it) => it.indexId));
	const groupedEnums = enumsList.reduce((acc, it) => {
		if (!(it.oid in acc)) acc[it.oid] = {
			oid: it.oid,
			schema: it.schema,
			name: it.name,
			values: [it.value]
		};
		else acc[it.oid].values.push(it.value);
		return acc;
	}, {});
	const groupedArrEnums = enumsList.reduce((acc, it) => {
		if (!(it.arrayTypeId in acc)) acc[it.arrayTypeId] = {
			oid: it.oid,
			schema: it.schema,
			name: it.name,
			values: [it.value]
		};
		else acc[it.arrayTypeId].values.push(it.value);
		return acc;
	}, {});
	for (const it of Object.values(groupedEnums)) enums.push({
		entityType: "enums",
		schema: it.schema,
		name: it.name,
		values: it.values
	});
	let columnsCount = columnsList.filter((it) => !it.isHidden).length;
	let indexesCount = 0;
	let foreignKeysCount = constraintsList.filter((it) => it.type === "f").length;
	let tableCount = tablesList.filter((it) => it.kind === "r").length;
	let checksCount = constraintsList.filter((it) => it.type === "c").length;
	let viewsCount = tablesList.filter((it) => it.kind === "m" || it.kind === "v").length;
	for (const seq of sequencesList) {
		const depend = dependsById.get(seq.oid);
		if (depend && (depend.deptype === "a" || depend.deptype === "i")) continue;
		sequences.push({
			entityType: "sequences",
			schema: seq.schema,
			name: seq.name,
			startWith: stringFromDatabaseIdentityProperty(seq.startWith),
			minValue: stringFromDatabaseIdentityProperty(seq.minValue),
			maxValue: stringFromDatabaseIdentityProperty(seq.maxValue),
			incrementBy: stringFromDatabaseIdentityProperty(seq.incrementBy),
			cacheSize: Number(stringFromDatabaseIdentityProperty(seq.cacheSize) ?? 1)
		});
	}
	progressCallback("enums", Object.keys(groupedEnums).length, "done");
	for (const dbRole of rolesList) {
		const createDb = dbRole.options.includes("CREATEDB");
		const createRole = dbRole.options.includes("CREATEROLE");
		roles.push({
			entityType: "roles",
			name: dbRole.username,
			createDb,
			createRole
		});
	}
	const policyCommands = {
		"*": "ALL",
		r: "SELECT",
		a: "INSERT",
		w: "UPDATE",
		d: "DELETE"
	};
	for (const it of policiesList) {
		const table = tablesList.find((t) => t.oid === it.tableId);
		policies.push({
			entityType: "policies",
			schema: table.schema,
			table: table.name,
			name: it.name,
			as: it.permissive ? "PERMISSIVE" : "RESTRICTIVE",
			for: policyCommands[it.command],
			roles: it.roles.map((oid) => oid === 0 ? "public" : roleNamesList.find((role) => role.oid === oid)?.name ?? String(oid)),
			using: it.using ?? null,
			withCheck: it.withCheck ?? null
		});
	}
	policies.sort((a, b) => compareLower(a.schema, b.schema) || compareLower(a.table, b.table) || compareLower(a.name, b.name));
	progressCallback("policies", policiesList.length, "done");
	for (const column of columnsList.filter((x) => x.kind === "r" && !x.isHidden)) {
		const table = tablesById.get(column.tableId);
		const extraColumnConfig = extraColumnDataTypesByColumn.get(JSON.stringify([
			table.schema,
			table.name,
			column.name
		]));
		const enumType = column.typeId in groupedEnums ? groupedEnums[column.typeId] : column.typeId in groupedArrEnums ? groupedArrEnums[column.typeId] : null;
		let columnTypeMapped;
		columnTypeMapped = enumType ? enumType.name : extraColumnConfig.data_type.replace(/\bcharacter\b/, "char").replace(/\bfloat8\b/, "float").replace(/\bfloat4\b/, "real").replaceAll("[]", "");
		const columnDimensions = Number(column.dimensions);
		columnTypeMapped = trimChar(columnTypeMapped, "\"");
		const columnDefault = defaultsByPosition.get(columnPosition(column.tableId, column.ordinality));
		const defaultValue = defaultForColumn(columnTypeMapped, columnDefault?.expression, columnDimensions, Boolean(enumType));
		const unique = uniquesByPosition.get(columnPosition(column.tableId, column.ordinality)) ?? null;
		const pk = pksByPosition.get(columnPosition(column.tableId, column.ordinality)) ?? null;
		const metadata = column.metadata;
		if (column.generatedType === "s" && (!metadata || !metadata.expression)) throw new Error(`Generated ${table.schema}.${table.name}.${column.name} columns missing expression: \n${JSON.stringify(column.metadata)}`);
		if (column.identityType !== "" && !metadata) throw new Error(`Identity ${table.schema}.${table.name}.${column.name} columns missing metadata: \n${JSON.stringify(column.metadata)}`);
		const sequence = metadata?.seqId ? sequencesById.get(Number(metadata.seqId)) ?? null : null;
		columns.push({
			entityType: "columns",
			schema: table.schema,
			table: table.name,
			name: column.name,
			type: columnTypeMapped,
			typeSchema: enumType ? enumType.schema ?? "public" : null,
			dimensions: columnDimensions,
			default: column.generatedType === "s" || column.identityType ? null : defaultValue,
			unique: !!unique,
			uniqueName: unique ? unique.name : null,
			notNull: column.notNull,
			pk: pk !== null,
			pkName: pk !== null ? pk.name : null,
			generated: column.generatedType === "s" ? {
				type: "stored",
				as: metadata.expression
			} : null,
			identity: column.identityType !== "" ? {
				type: column.identityType === "a" ? "always" : "byDefault",
				increment: stringFromDatabaseIdentityProperty(metadata?.increment),
				minValue: stringFromDatabaseIdentityProperty(metadata?.min),
				maxValue: stringFromDatabaseIdentityProperty(metadata?.max),
				startWith: stringFromDatabaseIdentityProperty(metadata?.start),
				cache: Number(sequence?.cacheSize ?? 1)
			} : null
		});
	}
	for (const pk of constraintsList.filter((it) => it.type === "p")) {
		const table = tablesById.get(pk.tableId);
		const schema = namespacesById.get(pk.schemaId);
		if (pk.columnsOrdinals.some((ordinal) => {
			const column = columnsByPosition.get(columnPosition(pk.tableId, ordinal));
			return !column || column.isHidden;
		})) continue;
		const columns = [];
		for (const ordinal of pk.columnsOrdinals) {
			const column = columnsByPosition.get(columnPosition(pk.tableId, ordinal));
			if (!column) continue;
			columns.push(column);
		}
		if (columns.some((c) => c.isHidden)) continue;
		pks.push({
			entityType: "pks",
			schema: schema.name,
			table: table.name,
			name: pk.name,
			columns: columns.map((c) => c.name),
			nameExplicit: true
		});
	}
	for (const fk of constraintsList.filter((it) => it.type === "f")) {
		const table = tablesById.get(fk.tableId);
		const schema = namespacesById.get(fk.schemaId);
		const tableTo = tablesById.get(fk.tableToId);
		const columns = fk.columnsOrdinals.map((it) => {
			return columnsByPosition.get(columnPosition(fk.tableId, it)).name;
		});
		const columnsTo = fk.columnsToOrdinals.map((it) => {
			return columnsByPosition.get(columnPosition(fk.tableToId, it)).name;
		});
		fks.push({
			entityType: "fks",
			schema: schema.name,
			table: table.name,
			name: fk.name,
			nameExplicit: true,
			columns,
			tableTo: tableTo.name,
			schemaTo: tableTo.schema,
			columnsTo,
			onUpdate: parseOnType(fk.onUpdate),
			onDelete: parseOnType(fk.onDelete)
		});
	}
	for (const check of constraintsList.filter((it) => it.type === "c")) {
		const table = tablesById.get(check.tableId);
		const schema = namespacesById.get(check.schemaId);
		if (check.columnsOrdinals && check.columnsOrdinals.some((ordinal) => {
			const column = columnsByPosition.get(columnPosition(check.tableId, ordinal));
			return !column || column.isHidden;
		})) continue;
		checks.push({
			entityType: "checks",
			schema: schema.name,
			table: table.name,
			name: check.name,
			value: check.definition.startsWith("CHECK (") ? check.definition.slice(7, -1) : check.definition
		});
	}
	const idxs = (await db.query(`
      SELECT
        idx.indexrelid AS oid,
        row_to_json(idx.*) as "metadata"
      FROM (
        SELECT
          indexrelid,
          pg_get_expr(indexprs, indrelid) AS "expression",
          pg_get_expr(indpred, indrelid) AS "where",
          indrelid::int AS "tableId",
          pg_get_indexdef(indexrelid) AS index_def,
          indkey::int[] as "columnOrdinals",
          indclass::int[] as "opclassIds",
          indoption::int[] as "options",
          indisunique as "isUnique",
          indisprimary as "isPrimary"
        FROM
          pg_index
        WHERE
          ${filterByTableIds ? `indrelid in ${filterByTableIds}` : "false"}
      ) idx
    `).then((rows) => {
		queryCallback("indexes", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("indexes", [], err);
		throw err;
	})).flatMap((it) => {
		const relation = indexRelations.find((rel) => rel.oid === it.oid);
		if (!relation) return [];
		return [{
			oid: it.oid,
			schemaId: relation.schemaId,
			name: relation.name,
			accessMethod: ams.find((am) => am.oid === relation.accessMethod)?.name ?? "",
			with: relation.options ?? void 0,
			metadata: it.metadata
		}];
	}).sort((a, b) => a.schemaId - b.schemaId || compareLower(a.name, b.name));
	for (const idx of idxs) {
		const { metadata, accessMethod } = idx;
		const forPK = metadata.isPrimary && pkIndexIds.has(idx.oid);
		if (!forPK) indexesCount += 1;
		const expr = splitExpressions(metadata.expression);
		const schema = namespacesById.get(idx.schemaId);
		const table = tablesById.get(idx.metadata.tableId);
		const nonColumnsCount = metadata.columnOrdinals.reduce((acc, it) => {
			if (it === 0) acc += 1;
			return acc;
		}, 0);
		if (expr.length !== nonColumnsCount) throw new Error(`expression split doesn't match non-columns count: [${metadata.columnOrdinals.join(", ")}] '${metadata.expression}':${expr.length}:${nonColumnsCount}`);
		const opts = metadata.options.map((it) => {
			return { descending: (it & 1) === 1 };
		});
		const res = [];
		let k = 0;
		for (let i = 0; i < metadata.columnOrdinals.length; i++) {
			const ordinal = metadata.columnOrdinals[i];
			if (ordinal === 0) {
				res.push({
					type: "expression",
					value: expr[k],
					options: opts[i]
				});
				k += 1;
			} else {
				const column = columnsByPosition.get(columnPosition(metadata.tableId, ordinal));
				if (column?.isHidden) continue;
				if (!column) throw new Error(`missing column: ${metadata.tableId}:${ordinal}`);
				res.push({
					type: "column",
					value: column,
					options: opts[i]
				});
			}
		}
		const columns = res.map((it) => {
			return {
				asc: !it.options.descending,
				isExpression: it.type === "expression",
				value: it.type === "expression" ? it.value : it.value.name
			};
		});
		const getUsing = (def, accessMethod) => {
			const regex = /USING\s+(HASH|CSPANN)/gi;
			let match;
			while ((match = regex.exec(def)) !== null) if ((def.slice(0, match.index).match(/"/g) || []).length % 2 === 0) return match[1].toLowerCase();
			if (accessMethod === "inverted") return "gin";
			return "btree";
		};
		const indexAccessMethod = getUsing(metadata.index_def, accessMethod);
		indexes.push({
			entityType: "indexes",
			schema: schema.name,
			table: table.name,
			name: idx.name,
			nameExplicit: true,
			method: indexAccessMethod,
			isUnique: metadata.isUnique,
			where: idx.metadata.where,
			columns,
			forPK
		});
	}
	progressCallback("columns", columnsCount, "fetching");
	progressCallback("checks", checksCount, "fetching");
	progressCallback("indexes", indexesCount, "fetching");
	progressCallback("tables", tableCount, "fetching");
	progressCallback("views", viewsCount, "fetching");
	for (const it of columnsList.filter((x) => (x.kind === "m" || x.kind === "v") && !x.isHidden)) {
		const view = viewsById.get(it.tableId);
		const enumType = it.typeId in groupedEnums ? groupedEnums[it.typeId] : it.typeId in groupedArrEnums ? groupedArrEnums[it.typeId] : null;
		let columnTypeMapped = enumType ? enumType.name : it.type.replace("[]", "");
		columnTypeMapped = trimChar(columnTypeMapped, "\"");
		for (let i = 0; i < Number(it.dimensions); i++) columnTypeMapped += "[]";
		columnTypeMapped = columnTypeMapped.replace(/\bcharacter varying\b/, "varchar").replace(/ without time zone\b/, "").replace(/\bcharacter\b/, "char").replace(/\binteger\b/, "int4").replace(/\bbigint\b/, "int8").replace(/\bsmallint\b/, "int2");
		viewColumns.push({
			schema: view.schema,
			view: view.name,
			name: it.name,
			type: columnTypeMapped,
			notNull: it.notNull,
			dimensions: Number(it.dimensions),
			typeSchema: enumType ? enumType.schema : null
		});
	}
	for (const view of viewsList) {
		const definition = parseViewDefinition(viewDefinitionsList.find((it) => it.oid === view.oid)?.definition);
		views.push({
			entityType: "views",
			schema: view.schema,
			name: view.name,
			definition,
			materialized: view.kind === "m",
			withNoData: null
		});
	}
	progressCallback("tables", tableCount, "done");
	progressCallback("columns", columnsCount, "done");
	progressCallback("indexes", indexesCount, "done");
	progressCallback("fks", foreignKeysCount, "done");
	progressCallback("checks", checksCount, "done");
	progressCallback("views", viewsCount, "done");
	const resultSchemas = schemas.filter((x) => filter({
		type: "schema",
		name: x.name
	}));
	const resultTables = tables.filter((x) => filter({
		type: "table",
		schema: x.schema,
		name: x.name
	}));
	const resultSchemaNames = new Set(resultSchemas.map((it) => it.name));
	const resultTableKeys = new Set(resultTables.map((it) => JSON.stringify([it.schema, it.name])));
	const inResultTables = (it) => resultTableKeys.has(JSON.stringify([it.schema, it.table]));
	const resultEnums = enums.filter((x) => resultSchemaNames.has(x.schema));
	const resultColumns = columns.filter(inResultTables);
	const resultIndexes = indexes.filter(inResultTables);
	const resultPKs = pks.filter(inResultTables);
	const resultFKs = fks.filter(inResultTables);
	const resultChecks = checks.filter(inResultTables);
	const resultSequences = sequences.filter((x) => resultSchemaNames.has(x.schema));
	const resultRoles = roles.filter((x) => filter({
		type: "role",
		name: x.name
	}));
	const resultViews = views.filter((x) => filter({
		type: "table",
		schema: x.schema,
		name: x.name
	}));
	const resultViewKeys = new Set(resultViews.map((it) => JSON.stringify([it.schema, it.name])));
	return {
		schemas: resultSchemas,
		tables: resultTables,
		enums: resultEnums,
		columns: resultColumns,
		indexes: resultIndexes,
		pks: resultPKs,
		fks: resultFKs,
		checks: resultChecks,
		sequences: resultSequences,
		roles: resultRoles,
		policies,
		views: resultViews,
		viewColumns: viewColumns.filter((x) => resultViewKeys.has(JSON.stringify([x.schema, x.view])))
	};
};
const fromDatabaseForDrizzle = async (db, filter, progressCallback = () => {}, migrations) => {
	const res = await fromDatabase(db, filter, progressCallback);
	res.schemas = res.schemas.filter((it) => it.name !== "public");
	res.indexes = res.indexes.filter((it) => !it.forPK);
	filterMigrationsSchema(res, migrations);
	return res;
};
//#endregion
//#region src/dialects/cockroach/typescript.ts
const cockroachImportsList = /* @__PURE__ */ new Set(["cockroachTable", ...[
	"cockroachEnum",
	"int2",
	"int4",
	"int8",
	"bool",
	"varchar",
	"char",
	"decimal",
	"real",
	"json",
	"jsonb",
	"time",
	"timestamp",
	"date",
	"interval",
	"inet",
	"uuid",
	"vector",
	"bit",
	"geometry",
	"float",
	"string",
	"text",
	"varbit",
	"customType"
]]);
const objToStatement2 = (json) => {
	json = Object.fromEntries(Object.entries(json).filter((it) => it[1]));
	const keys = Object.keys(json);
	if (keys.length === 0) return;
	let statement = "{ ";
	statement += keys.map((it) => `${it}: "${json[it]}"`).join(", ");
	statement += " }";
	return statement;
};
const relations = /* @__PURE__ */ new Set();
const dbColumnName = ({ name, casing, withMode = false }) => {
	if (casing === "preserve") return "";
	if (casing === "camel") return toCamelCase(name) === name ? "" : withMode ? `"${name}", ` : `"${name}"`;
	assertUnreachable(casing);
};
function generateIdentityParams(column) {
	if (column.identity === null) return "";
	const identity = column.identity;
	const tuples = [];
	if (identity.startWith && defaults.identity.startWith !== identity.startWith) tuples.push(["startWith", identity.startWith]);
	if (identity.increment && defaults.identity.increment !== identity.increment) tuples.push(["increment", identity.increment]);
	if (identity.minValue && defaults.identity.min !== identity.minValue) tuples.push(["minValue", identity.minValue]);
	if (identity.maxValue && defaults.identity.maxFor(column.type) !== identity.maxValue) tuples.push(["maxValue", identity.maxValue]);
	if (identity.cache && defaults.identity.cache !== identity.cache) tuples.push(["cache", identity.cache]);
	const params = tuples.length > 0 ? `{ ${tuples.map((x) => `${x[0]}: ${x[1]}`).join(" ,")} }` : "";
	if (identity?.type === "always") return `.generatedAlwaysAsIdentity(${params})`;
	return `.generatedByDefaultAsIdentity(${params})`;
}
const paramNameFor = (name, schema) => {
	return `${name}${schema && schema !== "public" ? `In${schema.capitalise()}` : ""}`;
};
const ddlToTypeScript = (ddl, columnsForViews, casing) => {
	const tableFn = `cockroachTable`;
	for (const fk of ddl.fks.list()) relations.add(`${fk.table}-${fk.tableTo}`);
	const schemas = Object.fromEntries(ddl.schemas.list().filter((it) => it.name !== "public").map((it) => {
		return [it.name, withCasing(it.name, casing)];
	}));
	const enumTypes = new Set(ddl.enums.list().map((x) => `${x.schema}.${x.name}`));
	const imports = /* @__PURE__ */ new Set();
	const vcs = columnsForViews.map((it) => ({
		entityType: "viewColumns",
		...it
	}));
	const entities = [...ddl.entities.list(), ...vcs];
	for (const x of entities) {
		if (x.entityType === "schemas" && x.name !== "public") imports.add("cockroachSchema");
		if (x.entityType === "enums" && x.schema === "public") imports.add("cockroachEnum");
		if (x.entityType === "tables") imports.add(tableFn);
		if (x.entityType === "indexes") {
			if (x.isUnique) imports.add("uniqueIndex");
			else imports.add("index");
		}
		if (x.entityType === "fks") imports.add("foreignKey");
		if (x.entityType === "pks") imports.add("primaryKey");
		if (x.entityType === "checks") imports.add("check");
		if (x.entityType === "views" && x.schema === "public") {
			if (x.materialized) imports.add("cockroachMaterializedView");
			else imports.add("cockroachView");
		}
		if (x.entityType === "columns" || x.entityType === "viewColumns") {
			let patched = x.type.replace("[]", "");
			const isEnum = Boolean(x.typeSchema);
			const grammarType = typeFor(x.type, isEnum);
			if (grammarType) imports.add(grammarType.drizzleImport());
			if (cockroachImportsList.has(patched)) imports.add(patched);
		}
		if (x.entityType === "sequences" && x.schema === "public") imports.add("cockroachSequence");
		if (x.entityType === "enums" && x.schema === "public") imports.add("cockroachEnum");
		if (x.entityType === "policies") imports.add("cockroachPolicy");
		if (x.entityType === "roles") imports.add("cockroachRole");
	}
	const enumStatements = ddl.enums.list().map((it) => {
		const enumSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, enumSchema);
		const func = enumSchema ? `${enumSchema}.enum` : "cockroachEnum";
		const values = Object.values(it.values).map((it) => escapeForTsLiteral(it)).join(", ");
		return `export const ${withCasing(paramName, casing)} = ${func}("${it.name}", [${values}])\n`;
	}).join("").concat("\n");
	const sequencesStatements = ddl.sequences.list().map((it) => {
		const seqSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, seqSchema);
		const func = seqSchema ? `${seqSchema}.sequence` : "cockroachSequence";
		let params = "";
		if (it.startWith) params += `, startWith: "${it.startWith}"`;
		if (it.incrementBy) params += `, increment: "${it.incrementBy}"`;
		if (it.minValue) params += `, minValue: "${it.minValue}"`;
		if (it.maxValue) params += `, maxValue: "${it.maxValue}"`;
		if (it.cacheSize) params += `, cache: "${it.cacheSize}"`;
		else params += `, cycle: false`;
		params = params ? `, { ${trimChar(params, ",")} }` : "";
		return `export const ${withCasing(paramName, casing)} = ${func}("${it.name}"${params})\n`;
	}).join("").concat("");
	const schemaStatements = Object.entries(schemas).map((it) => {
		return `export const ${it[1]} = cockroachSchema("${it[0]}");\n`;
	}).join("");
	const rolesNameToTsKey = {};
	const rolesStatements = ddl.roles.list().map((it) => {
		const identifier = withCasing(it.name, casing);
		rolesNameToTsKey[it.name] = identifier;
		const params = {
			...it.createDb ? { createDb: true } : {},
			...it.createRole ? { createRole: true } : {}
		};
		const paramsString = inspect(params);
		const comma = paramsString ? ", " : "";
		return `export const ${identifier} = cockroachRole("${it.name}"${comma}${paramsString});\n`;
	}).join("");
	const tableStatements = ddl.tables.list().map((it) => {
		const tableSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, tableSchema);
		const table = tableFromDDL(it, ddl);
		const columns = ddl.columns.list({
			schema: table.schema,
			table: table.name
		});
		const fks = ddl.fks.list({
			schema: table.schema,
			table: table.name
		});
		let func = tableSchema ? `${tableSchema}.table` : tableFn;
		func += table.isRlsEnabled ? ".withRLS" : "";
		let statement = `export const ${withCasing(paramName, casing)} = ${func}("${table.name}", {\n`;
		const callbackFks = [];
		const inlineFks = [];
		for (let index = 0; index < fks.length; index++) {
			const fk = fks[index];
			if (!isSelf(fk) && fk.columns.length === 1 && fk.name === defaultNameForFK(fk.table, fk.columns, fk.tableTo, fk.columnsTo)) inlineFks.push(fk);
			else callbackFks.push(fk);
		}
		if (inlineFks.some((fk) => isCyclic(fk))) imports.add("type AnyCockroachColumn");
		const hasCyclicCallbackFk = callbackFks.some((fk) => isCyclic(fk) && !isSelf(fk));
		if (hasCyclicCallbackFk) imports.add("type CockroachTableExtraConfigValue");
		const primaryKeyType = table.pk && (table.pk.columns.length > 1 || table.pk.columns.length === 1 && table.pk.name !== defaultNameForPK(table.name)) ? "callback" : "inline";
		statement += createTableColumns(columns, primaryKeyType === "inline" ? table.pk : null, inlineFks, schemas, casing);
		statement += "}";
		if (table.indexes.length > 0 || callbackFks.length > 0 || table.policies.length > 0 || primaryKeyType === "callback" || table.checks.length > 0) {
			statement += ", ";
			statement += hasCyclicCallbackFk ? "(table): CockroachTableExtraConfigValue[] => [\n" : "(table) => [\n";
			statement += primaryKeyType === "callback" ? createTablePK(table.pk, casing) : "";
			statement += createTableFKs(callbackFks, schemas, casing);
			statement += createTableIndexes(table.name, table.indexes, casing);
			statement += createTablePolicies(table.policies, casing, rolesNameToTsKey);
			statement += createTableChecks(table.checks, casing);
			statement += "]";
		}
		statement += ");";
		return statement;
	});
	const viewsStatements = Object.values(ddl.views.list()).map((it) => {
		const viewSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, viewSchema);
		const func = it.schema !== "public" ? it.materialized ? `${viewSchema}.materializedView` : `${viewSchema}.view` : it.materialized ? "cockroachMaterializedView" : "cockroachView";
		const as = `sql\`${it.definition ? escapeForSqlTemplate(it.definition) : it.definition}\``;
		const viewColumns = columnsForViews.filter((x) => x.schema === it.schema && x.view === it.name);
		const columns = createViewColumns(viewColumns, enumTypes, casing);
		let statement = `export const ${withCasing(paramName, casing)} = ${func}("${it.name}", {${columns}})`;
		statement += `.as(${as});`;
		return statement;
	}).join("\n\n");
	const importsTs = `import { ${[...imports].join(", ")} } from "drizzle-orm/cockroach-core"
import { sql } from "drizzle-orm"\n\n`;
	let decalrations = schemaStatements;
	decalrations += rolesStatements;
	decalrations += enumStatements;
	decalrations += sequencesStatements;
	decalrations += "\n";
	decalrations += tableStatements.join("\n\n");
	decalrations += "\n";
	decalrations += viewsStatements;
	const file = importsTs + decalrations;
	const schemaEntry = `
    {
      ${Object.values(ddl.tables).map((it) => withCasing(it.name, casing)).join(",\n")}
    }
  `;
	return {
		file,
		imports: importsTs,
		decalrations,
		schemaEntry
	};
};
const isCyclic = (fk) => {
	const key = `${fk.table}-${fk.tableTo}`;
	const reverse = `${fk.tableTo}-${fk.table}`;
	return relations.has(key) && relations.has(reverse);
};
const isSelf = (fk) => {
	return fk.table === fk.tableTo;
};
const column = (type, dimensions, name, typeSchema, casing, def) => {
	const isEnum = Boolean(typeSchema);
	const grammarType = typeFor(type, isEnum);
	const { options, default: defaultValue, customType } = dimensions > 0 ? grammarType.toArrayTs(type, def ?? null) : grammarType.toTs(type, def ?? null);
	const dbName = dbColumnName({
		name,
		casing
	});
	const opts = inspect(options);
	const comma = dbName && opts ? ", " : "";
	let columnStatement = `${withCasing(name, casing)}: ${isEnum ? withCasing(paramNameFor(type, typeSchema), casing) : grammarType.drizzleImport()}${customType ? `({ dataType: () => '${customType}' })` : ""}(${dbName}${comma}${opts})`;
	columnStatement += ".array()".repeat(dimensions);
	if (defaultValue) columnStatement += `.default(${defaultValue})`;
	return columnStatement;
};
const createViewColumns = (columns, enumTypes, casing) => {
	let statement = "";
	columns.forEach((it) => {
		const columnStatement = column(it.type, it.dimensions, it.name, it.typeSchema, casing, null);
		statement += "	";
		statement += columnStatement;
		statement += ".array()".repeat(it.dimensions);
		statement += it.notNull ? ".notNull()" : "";
		statement += ",\n";
	});
	return statement;
};
const createTableColumns = (columns, primaryKey, inlineFks, schemas, casing) => {
	let statement = "";
	const fkByColumnName = inlineFks.reduce((res, it) => {
		const arr = res[it.columns[0]] || [];
		arr.push(it);
		res[it.columns[0]] = arr;
		return res;
	}, {});
	for (const it of columns) {
		const { name, type, dimensions, default: def, identity, generated, typeSchema } = it;
		const stripped = type.replaceAll("[]", "");
		const isEnum = Boolean(typeSchema);
		const grammarType = typeFor(stripped, isEnum);
		const { options, default: defaultValue, customType } = dimensions > 0 ? grammarType.toArrayTs(type, def ?? null) : grammarType.toTs(type, def ?? null);
		const dbName = dbColumnName({
			name,
			casing
		});
		const opts = inspect(options);
		const comma = dbName && opts ? ", " : "";
		const pk = primaryKey && primaryKey.columns.length === 1 && primaryKey.columns[0] === it.name && primaryKey.name === defaultNameForPK(it.table) ? primaryKey : null;
		let columnStatement = `${withCasing(name, casing)}: ${isEnum ? withCasing(paramNameFor(type, typeSchema), casing) : grammarType.drizzleImport()}${customType ? `({ dataType: () => '${customType}' })` : ""}(${dbName}${comma}${opts})`;
		columnStatement += ".array()".repeat(dimensions);
		if (defaultValue) columnStatement += defaultValue.startsWith(".") ? defaultValue : `.default(${defaultValue})`;
		if (pk) columnStatement += ".primaryKey()";
		if (it.notNull && !it.identity && !pk) columnStatement += ".notNull()";
		if (identity) columnStatement += generateIdentityParams(it);
		if (generated) columnStatement += `.generatedAlwaysAs(sql\`${escapeForSqlTemplate(generated.as)}\`)`;
		statement += "	";
		statement += columnStatement;
		const fks = fkByColumnName[it.name];
		if (fks) {
			const fksStatement = fks.map((it) => {
				const params = {
					onDelete: it.onDelete && it.onDelete !== "NO ACTION" ? it.onDelete.toLowerCase() : null,
					onUpdate: it.onUpdate && it.onUpdate !== "NO ACTION" ? it.onUpdate.toLowerCase() : null
				};
				const typeSuffix = isCyclic(it) ? ": AnyCockroachColumn" : "";
				const paramsStr = objToStatement2(params);
				const tableSchema = schemas[it.schemaTo || ""];
				const paramName = paramNameFor(it.tableTo, tableSchema);
				if (paramsStr) return `.references(()${typeSuffix} => ${withCasing(paramName, casing)}.${withCasing(it.columnsTo[0], casing)}, ${paramsStr} )`;
				return `.references(()${typeSuffix} => ${withCasing(paramName, casing)}.${withCasing(it.columnsTo[0], casing)})`;
			}).join("");
			statement += fksStatement;
		}
		statement += ",\n";
	}
	return statement;
};
const createTableIndexes = (tableName, idxs, casing) => {
	let statement = "";
	idxs.forEach((it) => {
		const name = it.nameExplicit ? it.name : "";
		statement += it.isUnique ? "	uniqueIndex(" : "	index(";
		statement += name ? `"${name}")` : ")";
		statement += `.using("${it.method}", ${it.columns.map((it) => {
			if (it.isExpression) return `sql\`${escapeForSqlTemplate(it.value)}\``;
			else return `table.${withCasing(it.value, casing)}${it.asc ? ".asc()" : ".desc()"}`;
		}).join(", ")})`;
		statement += it.where ? `.where(sql\`${escapeForSqlTemplate(it.where)}\`)` : "";
		statement += `,\n`;
	});
	return statement;
};
const createTablePK = (it, casing) => {
	let statement = "	primaryKey({ columns: [";
	statement += `${it.columns.map((c) => {
		return `table.${withCasing(c, casing)}`;
	}).join(", ")}`;
	statement += `]${it.nameExplicit ? `, name: "${it.name}"` : ""}}),\n`;
	return statement;
};
const createTablePolicies = (policies, casing, rolesNameToTsKey = {}) => {
	let statement = "";
	policies.forEach((it) => {
		const mappedItTo = it.roles.map((v) => {
			return rolesNameToTsKey[v] ? withCasing(rolesNameToTsKey[v], casing) : `"${v}"`;
		});
		const tuples = [];
		if (it.as === "RESTRICTIVE") tuples.push(["as", `"${it.as.toLowerCase()}"`]);
		if (it.for !== "ALL") tuples.push(["for", `"${it.for.toLowerCase()}"`]);
		if (!(mappedItTo.length === 1 && mappedItTo[0] === "\"public\"")) tuples.push(["to", `[${mappedItTo.map((x) => `${x}`).join(", ")}]`]);
		if (it.using !== null) tuples.push(["using", `sql\`${escapeForSqlTemplate(it.using)}\``]);
		if (it.withCheck !== null) tuples.push(["withCheck", `sql\`${escapeForSqlTemplate(it.withCheck)}\``]);
		const opts = tuples.length > 0 ? `, { ${tuples.map((x) => `${x[0]}: ${x[1]}`).join(", ")} }` : "";
		statement += `\tcockroachPolicy("${it.name}"${opts}),\n`;
	});
	return statement;
};
const createTableChecks = (checkConstraints, _casing) => {
	let statement = "";
	checkConstraints.forEach((it) => {
		statement += "check(";
		statement += `"${it.name}", `;
		statement += `sql\`${escapeForSqlTemplate(it.value)}\`)`;
		statement += `,`;
	});
	return statement;
};
const createTableFKs = (fks, schemas, casing) => {
	let statement = "";
	fks.forEach((it) => {
		const tableSchema = it.schemaTo === "public" ? "" : schemas[it.schemaTo];
		const paramName = paramNameFor(it.tableTo, tableSchema);
		const tableTo = it.tableTo === it.table ? "table" : `${withCasing(paramName, casing)}`;
		statement += `\tforeignKey({\n`;
		statement += `\t\tcolumns: [${it.columns.map((i) => `table.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += `\t\tforeignColumns: [${it.columnsTo.map((i) => `${tableTo}.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += it.nameExplicit ? `\t\tname: "${it.name}"\n` : "";
		statement += `\t})`;
		statement += it.onUpdate && it.onUpdate !== "NO ACTION" ? `.onUpdate("${it.onUpdate.toLowerCase()}")` : "";
		statement += it.onDelete && it.onDelete !== "NO ACTION" ? `.onDelete("${it.onDelete.toLowerCase()}")` : "";
		statement += `,\n`;
	});
	return statement;
};
//#endregion
//#region src/cli/commands/pull-cockroach.ts
const handle = async (casing, out, breakpoints, credentials, filters, migrations, init, db) => {
	if (!db) {
		const { prepareCockroach } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		db = await prepareCockroach(credentials);
	}
	const text = outputFormat() === "text";
	const filter = prepareEntityFilter("cockroach", filters, []);
	let res;
	if (text) {
		const progress = new IntrospectProgress(true);
		const task = fromDatabaseForDrizzle(db, filter, (stage, count, status) => {
			progress.update(stage, count, status);
		}, migrations);
		res = await (0, import_hanji.renderWithTask)(progress, task);
	} else res = await fromDatabaseForDrizzle(db, filter, () => {}, migrations);
	const { ddl: ddl2, errors } = interimToDDL(res);
	if (errors.length > 0) throw new CommandOutputCliError("pull", "Failed to map the introspected schema", { errors: summarizeSchemaMappingErrors(errors) });
	const ts = ddlToTypeScript(ddl2, res.viewColumns, casing);
	const relationsTs = relationsToTypeScript(cockroachToRelationsPull(ddl2), casing);
	const schemaFile = join(out, "schema.ts");
	writeFileSync(schemaFile, ts.file);
	const relationsFile = join(out, "relations.ts");
	writeFileSync(relationsFile, relationsTs.file);
	humanLog();
	let snapshotPath;
	let migrationPath;
	const { snapshots } = prepareOutFolder(out);
	if (snapshots.length === 0) {
		const { sqlStatements, renames } = await ddlDiff(createDDL(), ddl2, resolver("schema"), resolver("enum"), resolver("sequence"), resolver("policy"), resolver("table"), resolver("column"), resolver("view"), resolver("index"), resolver("check"), resolver("primary_key"), resolver("foreign key"), "push");
		({snapshotPath, migrationPath} = writeResult({
			snapshot: toJsonSnapshot(ddl2, [originUUID], renames),
			sqlStatements,
			renames,
			init,
			outFolder: out,
			breakpoints,
			type: "introspect",
			snapshots
		}));
	} else {
		snapshotPath = snapshots[snapshots.length - 1];
		if (text) (0, import_hanji.render)(`[${chalk.blue("i")}] No SQL generated, you already have migrations in project`);
	}
	if (text) {
		(0, import_hanji.render)(`[${chalk.green("✓")}] Your schema file is ready ➜ ${chalk.bold.underline.blue(schemaFile)} 🚀`);
		(0, import_hanji.render)(`[${chalk.green("✓")}] Your relations file is ready ➜ ${chalk.bold.underline.blue(relationsFile)} 🚀`);
	}
	return {
		schemaPath: schemaFile,
		relationsPath: relationsFile,
		snapshotPath,
		...migrationPath ? { migrationPath } : {}
	};
};
const introspect = async (db, filter, progress, callback = () => {}, migrations) => {
	return { schema: await (0, import_hanji.renderWithTask)(progress, fromDatabaseForDrizzle(db, filter, callback, migrations)) };
};
//#endregion
export { handle, introspect };
