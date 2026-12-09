
import { A as wrapRecord, C as parseViewDefinition, S as parseOnType, T as stringFromDatabaseIdentityProperty, a as defaultForColumn, g as isSerialExpression, v as isSystemNamespace } from "./grammar-Qq_I-P_H.js";
import { N as trimChar, O as splitExpressions, h as escapeSingleQuotes, x as mapBy } from "./grammar-B3vKKcPp.js";
import { t as camelCase } from "./camelcase-DHOmEh6r.js";
import { r as filterMigrationsSchema } from "./utils-DtR2nTSx.js";
import "./model-8t9CBEF5.js";
//#region src/dialects/postgres/introspect.ts
const fromDatabase = async (db, filter = () => true, progressCallback = () => {}, queryCallback = () => {}, options = {}) => {
	const schemas = [];
	const enums = [];
	const tables = [];
	const columns = [];
	const indexes = [];
	const pks = [];
	const fks = [];
	const uniques = [];
	const checks = [];
	const sequences = [];
	const roles = [];
	const policies = [];
	const privileges = [];
	const views = [];
	const viewColumns = [];
	const accessMethodsQuery = db.query(`SELECT oid, amname as name FROM pg_catalog.pg_am WHERE amtype OPERATOR(pg_catalog.=) 't' ORDER BY pg_catalog.lower(amname);`).then((rows) => {
		queryCallback("accessMethods", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("accessMethods", [], err);
		throw err;
	});
	const tablespacesQuery = db.query(`SELECT oid, spcname as "name" FROM pg_catalog.pg_tablespace ORDER BY pg_catalog.lower(spcname)`).then((rows) => {
		queryCallback("tablespaces", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("tablespaces", [], err);
		throw err;
	});
	const namespacesQuery = db.query(`SELECT oid, nspname as name FROM pg_catalog.pg_namespace ORDER BY pg_catalog.lower(nspname)`).then((rows) => {
		queryCallback("namespaces", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("namespaces", [], err);
		throw err;
	});
	const [ams, tablespaces, namespaces] = await Promise.all([
		accessMethodsQuery,
		tablespacesQuery,
		namespacesQuery
	]);
	const { other: filteredNamespaces } = namespaces.reduce((acc, it) => {
		if (isSystemNamespace(it.name)) acc.system.push(it);
		else acc.other.push(it);
		return acc;
	}, {
		system: [],
		other: []
	});
	const filteredNamespacesArraySQL = filteredNamespaces.length > 0 ? `ARRAY[${filteredNamespaces.map((ns) => `'${escapeSingleQuotes(ns.name)}'`).join(",")}]::pg_catalog.name[]` : "";
	schemas.push(...filteredNamespaces.map((it) => ({
		entityType: "schemas",
		name: it.name
	})));
	progressCallback("tables", 0, "fetching");
	const tablesList = filteredNamespacesArraySQL ? await db.query(`
			SELECT
				pg_class.oid,
				pg_namespace.nspname as "schema",
				pg_class.relname AS "name",
				pg_class.relkind::text AS "kind",
				pg_class.relam as "accessMethod",
				pg_class.reloptions::text[] as "options",
				pg_class.reltablespace as "tablespaceid",
				pg_class.relrowsecurity AS "rlsEnabled",
				CASE
					WHEN pg_class.relkind OPERATOR(pg_catalog.=) 'v' OR pg_class.relkind OPERATOR(pg_catalog.=) 'm'
						THEN pg_catalog.pg_get_viewdef(pg_class.oid, true)
					ELSE null
				END as "definition",
				CASE
					WHEN pg_class.relkind OPERATOR(pg_catalog.=) 'p'
						THEN pg_catalog.pg_get_partkeydef(pg_class.oid)
					ELSE null
				END as "partitionBy",
				CASE
					WHEN pg_class.relkind OPERATOR(pg_catalog.=) 'p'
						THEN (
							SELECT pg_catalog.count(*)::int FROM pg_catalog.pg_inherits
							WHERE inhparent OPERATOR(pg_catalog.=) pg_class.oid
						)
					ELSE 0
				END as "partitionsCount"
			FROM
				pg_catalog.pg_class
			JOIN pg_catalog.pg_namespace ON pg_namespace.oid OPERATOR(pg_catalog.=) pg_class.relnamespace
			WHERE
				pg_class.relkind OPERATOR(pg_catalog.=) ANY ('{r,p,v,m}'::pg_catalog."char"[])
				-- partitions are fetched on demand
				AND NOT pg_class.relispartition
				AND pg_namespace.nspname OPERATOR(pg_catalog.=) ANY (${filteredNamespacesArraySQL})
			ORDER BY pg_catalog.lower(pg_namespace.nspname), pg_catalog.lower(pg_class.relname);
		`).then((rows) => {
		queryCallback("tables", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("tables", [], err);
		throw err;
	}) : [];
	const viewsList = tablesList.filter((it) => {
		it.schema = trimChar(it.schema, "\"");
		return it.kind === "v" || it.kind === "m";
	});
	const filteredTables = tablesList.filter((it) => {
		it.schema = trimChar(it.schema, "\"");
		return it.kind === "r" || it.kind === "p";
	});
	const filteredTableIds = filteredTables.map((it) => it.oid);
	const viewsIds = viewsList.map((it) => it.oid);
	const filteredViewsAndTableIds = [...filteredTableIds, ...viewsIds];
	const filterByTableIds = filteredTableIds.length > 0 ? `'{${filteredTableIds.join(",")}}'::pg_catalog.oid[]` : "";
	const filterByTableAndViewIds = filteredViewsAndTableIds.length > 0 ? `'{${filteredViewsAndTableIds.join(",")}}'::pg_catalog.oid[]` : "";
	for (const table of filteredTables) tables.push({
		entityType: "tables",
		schema: trimChar(table.schema, "'"),
		name: table.name,
		isRlsEnabled: table.rlsEnabled,
		partitionBy: table.partitionBy,
		partitionsCount: Number(table.partitionsCount)
	});
	progressCallback("tables", tables.length, "done");
	progressCallback("enums", 0, "fetching");
	const enumsQuery = filteredNamespacesArraySQL ? db.query(`SELECT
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
				AND nspname OPERATOR(pg_catalog.=) ANY (${filteredNamespacesArraySQL})
			ORDER BY pg_type.oid, pg_enum.enumsortorder
		`).then((rows) => {
		queryCallback("enums", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("enums", [], err);
		throw err;
	}) : [];
	const defaultsQuery = db.query(`SELECT
				adrelid as "tableId",
				adnum as "ordinality",
				pg_catalog.pg_get_expr(adbin, adrelid) as "expression"
			FROM
				pg_catalog.pg_attrdef
			WHERE ${filterByTableIds ? ` adrelid OPERATOR(pg_catalog.=) ANY (${filterByTableIds})` : "false"}
		`).then((rows) => {
		queryCallback("defaults", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("defaults", [], err);
		throw err;
	});
	const sequencesQuery = filteredNamespacesArraySQL ? db.query(`SELECT 
			nspname as "schema",
			relname as "name",
			seqrelid as "oid",
			seqstart as "startWith", 
			seqmin as "minValue", 
			seqmax as "maxValue", 
			seqincrement as "incrementBy", 
			seqcycle as "cycle", 
			seqcache as "cacheSize",
			EXISTS (
				SELECT 1 FROM pg_catalog.pg_depend dep
				WHERE dep.classid OPERATOR(pg_catalog.=) 'pg_catalog.pg_class'::pg_catalog.regclass
					AND dep.objid OPERATOR(pg_catalog.=) seqrelid
					AND dep.refclassid OPERATOR(pg_catalog.=) 'pg_catalog.pg_class'::pg_catalog.regclass
					-- a - auto dependency of a serial, i - internal dependency of an identity column
					AND dep.deptype OPERATOR(pg_catalog.=) ANY ('{a,i}'::pg_catalog."char"[])
			) as "isOwned"
		FROM pg_catalog.pg_sequence
		JOIN pg_catalog.pg_class ON pg_sequence.seqrelid OPERATOR(pg_catalog.=) pg_class.oid
		JOIN pg_catalog.pg_namespace ON pg_namespace.oid OPERATOR(pg_catalog.=) pg_class.relnamespace
		WHERE nspname OPERATOR(pg_catalog.=) ANY (${filteredNamespacesArraySQL})
		ORDER BY pg_catalog.lower(nspname), pg_catalog.lower(relname);
	`).then((rows) => {
		queryCallback("sequences", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("sequences", [], err);
		throw err;
	}) : [];
	progressCallback("policies", 0, "fetching");
	const policiesQuery = db.query(`SELECT 
			schemaname as "schema", 
			tablename as "table", 
			policyname as "name", 
			permissive as "as", 
			roles as "to", 
			cmd as "for", 
			qual as "using", 
			with_check as "withCheck" 
		FROM pg_catalog.pg_policies
		ORDER BY
			pg_catalog.lower(schemaname),
			pg_catalog.lower(tablename),
			pg_catalog.lower(policyname);
	`).then((rows) => {
		queryCallback("policies", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("policies", [], err);
		throw err;
	});
	const rolesQuery = db.query(`SELECT
			rolname,
			rolsuper,
			rolinherit,
			rolcreaterole,
			rolcreatedb,
			rolcanlogin,
			rolreplication,
			rolconnlimit,
			rolvaliduntil::text,
			rolbypassrls
		FROM pg_catalog.pg_roles
		ORDER BY pg_catalog.lower(rolname);`).then((rows) => {
		queryCallback("roles", rows, null);
		return rows;
	}).catch((error) => {
		queryCallback("roles", [], error);
		throw error;
	});
	const privilegesQuery = filteredNamespacesArraySQL ? db.query(`
		SELECT
			grantor,
			grantee,
			table_schema AS "schema",
			table_name AS "table",
			privilege_type AS "type",
			is_grantable OPERATOR(pg_catalog.=) 'YES' AS "isGrantable"
		FROM information_schema.role_table_grants
		JOIN pg_catalog.pg_namespace ON nspname OPERATOR(pg_catalog.=) table_schema
		JOIN pg_catalog.pg_class ON relnamespace OPERATOR(pg_catalog.=) pg_namespace.oid AND relname OPERATOR(pg_catalog.=) table_name
		WHERE ${filterByTableIds ? ` pg_class.oid OPERATOR(pg_catalog.=) ANY (${filterByTableIds})` : "false"}
		ORDER BY
			pg_catalog.lower(table_schema),
			pg_catalog.lower(table_name),
			pg_catalog.lower(grantee);
	`).then((rows) => {
		queryCallback("privileges", rows, null);
		return rows;
	}).catch((error) => {
		queryCallback("privileges", [], error);
		throw error;
	}) : [];
	progressCallback("fks", 0, "fetching");
	progressCallback("checks", 0, "fetching");
	const constraintsQuery = db.query(`
		SELECT
			oid,
			connamespace AS "schemaId",
			conrelid AS "tableId",
			conname AS "name",
			contype::text AS "type", 
			pg_catalog.pg_get_constraintdef(oid) AS "definition",
			conindid AS "indexId",
			conkey AS "columnsOrdinals"
		FROM
			pg_catalog.pg_constraint
		WHERE ${filterByTableIds ? ` conrelid OPERATOR(pg_catalog.=) ANY (${filterByTableIds})` : "false"}
			AND contype OPERATOR(pg_catalog.=) ANY ('{p,u,c}'::pg_catalog."char"[])
		ORDER BY conrelid, contype, pg_catalog.lower(conname);
  `).then((rows) => {
		queryCallback("constraints", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("constraints", [], err);
		throw err;
	});
	const fksQuery = db.query(`
		SELECT
			nsp.nspname AS "schema",
			cls.relname AS "table",
			con.conname AS "name",
			ARRAY(
				SELECT attr.attname::text
				FROM pg_catalog.unnest(con.conkey) WITH ORDINALITY AS key(attnum, ordinality)
				JOIN pg_catalog.pg_attribute attr
					ON attr.attrelid OPERATOR(pg_catalog.=) con.conrelid AND attr.attnum OPERATOR(pg_catalog.=) key.attnum
				ORDER BY key.ordinality
			) AS "columns",
			nsp_to.nspname AS "schemaTo",
			cls_to.relname AS "tableTo",
			ARRAY(
				SELECT attr.attname::text
				FROM pg_catalog.unnest(con.confkey) WITH ORDINALITY AS key(attnum, ordinality)
				JOIN pg_catalog.pg_attribute attr
					ON attr.attrelid OPERATOR(pg_catalog.=) con.confrelid AND attr.attnum OPERATOR(pg_catalog.=) key.attnum
				ORDER BY key.ordinality
			) AS "columnsTo",
			con.confupdtype::text AS "onUpdate",
			con.confdeltype::text AS "onDelete"
		FROM
			pg_catalog.pg_constraint con
		JOIN pg_catalog.pg_class cls ON cls.oid OPERATOR(pg_catalog.=) con.conrelid
		JOIN pg_catalog.pg_namespace nsp ON nsp.oid OPERATOR(pg_catalog.=) cls.relnamespace
		JOIN pg_catalog.pg_class cls_to ON cls_to.oid OPERATOR(pg_catalog.=) con.confrelid
		JOIN pg_catalog.pg_namespace nsp_to ON nsp_to.oid OPERATOR(pg_catalog.=) cls_to.relnamespace
		WHERE ${filterByTableIds ? ` con.conrelid OPERATOR(pg_catalog.=) ANY (${filterByTableIds})` : "false"}
			AND con.contype OPERATOR(pg_catalog.=) 'f'
			-- a foreign key to a partitioned table also has a row for each partition, only the row of the parent is needed
			AND NOT cls_to.relispartition
		ORDER BY con.conrelid, pg_catalog.lower(con.conname);
	`).then((rows) => {
		queryCallback("fks", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("fks", [], err);
		throw err;
	});
	progressCallback("columns", 0, "fetching");
	const columnsQuery = db.query(`SELECT
			attrelid AS "tableId",
			relkind::text AS "kind",
			attname AS "name",
			attnum AS "ordinality",
			attnotnull AS "notNull",
			CASE 
        		WHEN attndims OPERATOR(pg_catalog.>) 0 THEN attndims
        		-- An array type defaults to 1 dimension. A domain over an array and the vector types of the catalog are in this category too, and their type text has no brackets.
        		WHEN t.typcategory OPERATOR(pg_catalog.=) 'A' AND pg_catalog.format_type(atttypid, atttypmod) OPERATOR(pg_catalog.~~) '%[]' THEN 1
        		ELSE 0
    		END as "dimensions",
			atttypid as "typeId",
			attgenerated::text as "generatedType", 
			attidentity::text as "identityType",
			pg_catalog.format_type(atttypid, atttypmod) as "type",
			seq.objid as "seqId"
		FROM
			pg_catalog.pg_attribute attr
			JOIN pg_catalog.pg_class cls ON cls.oid OPERATOR(pg_catalog.=) attr.attrelid
			JOIN pg_catalog.pg_type t ON t.oid OPERATOR(pg_catalog.=) attr.atttypid
			LEFT JOIN (
				SELECT DISTINCT ON (d.refobjid, d.refobjsubid) d.refobjid, d.refobjsubid, d.objid
				FROM
					pg_catalog.pg_depend d
					JOIN pg_catalog.pg_sequence s ON s.seqrelid OPERATOR(pg_catalog.=) d.objid
				WHERE
					d.classid OPERATOR(pg_catalog.=) 'pg_catalog.pg_class'::pg_catalog.regclass
					AND d.refclassid OPERATOR(pg_catalog.=) 'pg_catalog.pg_class'::pg_catalog.regclass
					AND d.deptype OPERATOR(pg_catalog.=) ANY ('{a,i}'::pg_catalog."char"[])
					AND ${filterByTableIds ? `d.refobjid OPERATOR(pg_catalog.=) ANY (${filterByTableIds})` : "false"}
				ORDER BY d.refobjid, d.refobjsubid, (d.deptype OPERATOR(pg_catalog.=) 'i') DESC, d.objid
			) seq
			ON seq.refobjid OPERATOR(pg_catalog.=) attr.attrelid
				AND seq.refobjsubid OPERATOR(pg_catalog.=) attr.attnum
		WHERE
			${filterByTableAndViewIds ? ` attrelid OPERATOR(pg_catalog.=) ANY (${filterByTableAndViewIds})` : "false"}
			AND attnum OPERATOR(pg_catalog.>) 0
			AND attisdropped OPERATOR(pg_catalog.=) FALSE
		ORDER BY attnum;
	`).then((rows) => {
		queryCallback("columns", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("columns", [], err);
		throw err;
	});
	const [enumsList, defaultsList, sequencesList, policiesList, rolesList, privilegesList, constraintsList, fksList, columnsList] = await Promise.all([
		enumsQuery,
		defaultsQuery,
		sequencesQuery,
		policiesQuery,
		rolesQuery,
		privilegesQuery,
		constraintsQuery,
		fksQuery,
		columnsQuery
	]);
	const columnPosition = (tableId, ordinality) => `${Number(tableId)}:${ordinality}`;
	const tablesById = mapBy(tablesList, (it) => Number(it.oid));
	const viewsById = mapBy(viewsList, (it) => Number(it.oid));
	const sequencesById = mapBy(sequencesList, (it) => Number(it.oid));
	const defaultsByPosition = mapBy(defaultsList, (it) => columnPosition(it.tableId, it.ordinality));
	const columnsByPosition = mapBy(columnsList, (it) => columnPosition(it.tableId, it.ordinality));
	const singleColumnConstraintsByPosition = (type) => mapBy(constraintsList.filter((it) => it.type === type && it.columnsOrdinals.length === 1), (it) => columnPosition(it.tableId, it.columnsOrdinals[0]));
	const uniquesByPosition = singleColumnConstraintsByPosition("u");
	const pksByPosition = singleColumnConstraintsByPosition("p");
	const uniqueIndexIds = new Set(constraintsList.filter((it) => it.type === "u").map((it) => Number(it.indexId)));
	const pkIndexIds = new Set(constraintsList.filter((it) => it.type === "p").map((it) => Number(it.indexId)));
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
	progressCallback("enums", enums.length, "done");
	for (const seq of sequencesList) {
		if (seq.isOwned) continue;
		sequences.push({
			entityType: "sequences",
			schema: seq.schema,
			name: seq.name,
			startWith: stringFromDatabaseIdentityProperty(seq.startWith),
			minValue: stringFromDatabaseIdentityProperty(seq.minValue),
			maxValue: stringFromDatabaseIdentityProperty(seq.maxValue),
			incrementBy: stringFromDatabaseIdentityProperty(seq.incrementBy),
			cycle: seq.cycle,
			cacheSize: Number(stringFromDatabaseIdentityProperty(seq.cacheSize) ?? 1)
		});
	}
	for (const dbRole of rolesList) roles.push({
		entityType: "roles",
		name: dbRole.rolname,
		superuser: dbRole.rolsuper,
		inherit: dbRole.rolinherit,
		createRole: dbRole.rolcreaterole,
		createDb: dbRole.rolcreatedb,
		canLogin: dbRole.rolcanlogin,
		replication: dbRole.rolreplication,
		connLimit: dbRole.rolconnlimit,
		password: null,
		validUntil: dbRole.rolvaliduntil,
		bypassRls: dbRole.rolbypassrls
	});
	for (const privilege of privilegesList) privileges.push({
		entityType: "privileges",
		grantor: privilege.grantor,
		grantee: privilege.grantee,
		schema: privilege.schema,
		table: privilege.table,
		type: privilege.type,
		isGrantable: privilege.isGrantable
	});
	for (const it of policiesList) policies.push({
		entityType: "policies",
		schema: it.schema,
		table: it.table,
		name: it.name,
		as: it.as,
		for: it.for,
		roles: typeof it.to === "string" ? it.to.slice(1, -1).split(",") : it.to,
		using: it.using ?? null,
		withCheck: it.withCheck ?? null
	});
	progressCallback("policies", policies.length, "done");
	for (const column of columnsList.filter((x) => x.kind === "r" || x.kind === "p")) {
		const type = column.type;
		if (!(type === "smallint" || type === "bigint" || type === "integer")) continue;
		const expr = defaultsByPosition.get(columnPosition(column.tableId, column.ordinality));
		if (expr) {
			const table = tablesById.get(Number(column.tableId));
			column.type = isSerialExpression(expr.expression, table.schema) ? type === "bigint" ? "bigserial" : type === "integer" ? "serial" : "smallserial" : type;
		}
	}
	for (const column of columnsList.filter((x) => x.kind === "r" || x.kind === "p")) {
		const table = tablesById.get(Number(column.tableId));
		const enumType = column.typeId in groupedEnums ? groupedEnums[column.typeId] : column.typeId in groupedArrEnums ? groupedArrEnums[column.typeId] : null;
		let columnTypeMapped = enumType ? enumType.name : column.type.replaceAll("[]", "");
		columnTypeMapped = columnTypeMapped.replace(/\bcharacter varying\b/, "varchar").replace(/ without time zone\b/, "").replace(/\bcharacter\b/, "char").replace(/\bgeometry\(Point\b/, "geometry(point");
		columnTypeMapped = trimChar(columnTypeMapped, "\"");
		const columnDefault = defaultsByPosition.get(columnPosition(column.tableId, column.ordinality));
		const defaultValue = defaultForColumn(columnTypeMapped, columnDefault?.expression, column.dimensions, Boolean(enumType));
		const unique = uniquesByPosition.get(columnPosition(column.tableId, column.ordinality)) ?? null;
		const pk = pksByPosition.get(columnPosition(column.tableId, column.ordinality)) ?? null;
		const sequence = column.seqId ? sequencesById.get(Number(column.seqId)) : null;
		columns.push({
			entityType: "columns",
			schema: table.schema,
			table: table.name,
			name: column.name,
			type: columnTypeMapped,
			typeSchema: enumType ? enumType.schema ?? "public" : null,
			dimensions: column.dimensions,
			default: column.generatedType === "s" ? null : defaultValue,
			unique: !!unique,
			uniqueName: unique ? unique.name : null,
			uniqueNullsNotDistinct: unique?.definition.includes("NULLS NOT DISTINCT") ?? false,
			notNull: column.notNull,
			pk: pk !== null,
			pkName: pk !== null ? pk.name : null,
			generated: column.generatedType === "s" && columnDefault?.expression ? {
				type: "stored",
				as: columnDefault.expression
			} : null,
			identity: column.identityType !== "" && sequence ? {
				type: column.identityType === "a" ? "always" : "byDefault",
				name: sequence.name,
				increment: stringFromDatabaseIdentityProperty(sequence.incrementBy),
				minValue: stringFromDatabaseIdentityProperty(sequence.minValue),
				maxValue: stringFromDatabaseIdentityProperty(sequence.maxValue),
				startWith: stringFromDatabaseIdentityProperty(sequence.startWith),
				cycle: sequence.cycle,
				cache: Number(stringFromDatabaseIdentityProperty(sequence.cacheSize))
			} : null
		});
	}
	progressCallback("columns", columns.length, "done");
	for (const unique of constraintsList.filter((it) => it.type === "u")) {
		const table = tablesById.get(Number(unique.tableId));
		const columns = unique.columnsOrdinals.map((it) => {
			return columnsByPosition.get(columnPosition(unique.tableId, it)).name;
		});
		uniques.push({
			entityType: "uniques",
			schema: table.schema,
			table: table.name,
			name: unique.name,
			nameExplicit: true,
			columns,
			nullsNotDistinct: unique.definition.includes("NULLS NOT DISTINCT")
		});
	}
	for (const pk of constraintsList.filter((it) => it.type === "p")) {
		const table = tablesById.get(Number(pk.tableId));
		const columns = pk.columnsOrdinals.map((it) => {
			return columnsByPosition.get(columnPosition(pk.tableId, it)).name;
		});
		pks.push({
			entityType: "pks",
			schema: table.schema,
			table: table.name,
			name: pk.name,
			columns,
			nameExplicit: true
		});
	}
	for (const fk of fksList) fks.push({
		entityType: "fks",
		schema: fk.schema,
		table: fk.table,
		name: fk.name,
		nameExplicit: true,
		columns: fk.columns,
		tableTo: fk.tableTo,
		schemaTo: fk.schemaTo,
		columnsTo: fk.columnsTo,
		onUpdate: parseOnType(fk.onUpdate),
		onDelete: parseOnType(fk.onDelete)
	});
	progressCallback("fks", fks.length, "done");
	for (const check of constraintsList.filter((it) => it.type === "c")) {
		const table = tablesById.get(Number(check.tableId));
		checks.push({
			entityType: "checks",
			schema: table.schema,
			table: table.name,
			name: check.name,
			value: check.definition.startsWith("CHECK (") ? check.definition.slice(7, -1) : check.definition
		});
	}
	progressCallback("checks", checks.length, "done");
	const idxs = await db.query(`
      SELECT
        pg_class.oid,
        nspname as "schema",
        relname AS "name",
        am.amname AS "accessMethod",
        reloptions AS "with",
        pg_catalog.row_to_json(metadata.*) as "metadata"
      FROM
        pg_catalog.pg_class
      JOIN pg_catalog.pg_am am ON am.oid OPERATOR(pg_catalog.=) pg_class.relam
	  JOIN pg_catalog.pg_namespace nsp ON nsp.oid OPERATOR(pg_catalog.=) pg_class.relnamespace
      JOIN LATERAL (
        SELECT
          pg_catalog.pg_get_expr(indexprs, indrelid) AS "expression",
          pg_catalog.pg_get_expr(indpred, indrelid) AS "where",
          indrelid::int AS "tableId",
          indkey::int[] as "columnOrdinals",
          indoption::int[] as "options",
          indisunique as "isUnique",
          indisprimary as "isPrimary",
		  array(
			SELECT
			  pg_catalog.json_build_object(
				'oid', opclass.oid,
				'access_method_name', pg_am.amname,
				'op_class_name', pg_opclass.opcname,
				'default', pg_opclass.opcdefault
			  )
			FROM
			  pg_catalog.unnest(indclass) WITH ORDINALITY AS opclass(oid, ordinality)
			JOIN pg_catalog.pg_opclass ON opclass.oid OPERATOR(pg_catalog.=) pg_opclass.oid
			JOIN pg_catalog.pg_am ON pg_opclass.opcmethod OPERATOR(pg_catalog.=) pg_am.oid
			ORDER BY opclass.ordinality
		  ) as "opclasses"
        FROM
          pg_catalog.pg_index
        WHERE
          pg_index.indexrelid OPERATOR(pg_catalog.=) pg_class.oid
      ) metadata ON TRUE
      WHERE
        relkind OPERATOR(pg_catalog.=) ANY ('{i,I}'::pg_catalog."char"[])
		AND ${filterByTableIds ? `metadata."tableId"::pg_catalog.oid OPERATOR(pg_catalog.=) ANY (${filterByTableIds})` : "false"}
	  ORDER BY pg_catalog.lower(nspname), pg_catalog.lower(relname);
    `).then((rows) => {
		queryCallback("indexes", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("indexes", [], err);
		throw err;
	});
	for (const idx of idxs) {
		const metadata = typeof idx.metadata === "string" ? JSON.parse(idx.metadata) : idx.metadata;
		const forUnique = metadata.isUnique && uniqueIndexIds.has(Number(idx.oid));
		const forPK = metadata.isPrimary && pkIndexIds.has(Number(idx.oid));
		const expr = splitExpressions(metadata.expression);
		const table = tablesById.get(Number(metadata.tableId));
		const nonColumnsCount = metadata.columnOrdinals.reduce((acc, it) => {
			if (it === 0) acc += 1;
			return acc;
		}, 0);
		if (expr.length !== nonColumnsCount) throw new Error(`expression split doesn't match non-columns count: [${metadata.columnOrdinals.join(", ")}] '${metadata.expression}':${expr.length}:${nonColumnsCount}`);
		const opts = metadata.options.map((it) => {
			return {
				descending: (it & 1) === 1,
				nullsFirst: (it & 2) === 2
			};
		});
		const res = [];
		let k = 0;
		for (let i = 0; i < metadata.columnOrdinals.length; i++) {
			const ordinal = metadata.columnOrdinals[i];
			if (ordinal === 0) {
				res.push({
					type: "expression",
					value: expr[k],
					options: opts[i],
					opclass: metadata.opclasses[i]
				});
				k += 1;
			} else {
				const column = columnsByPosition.get(columnPosition(metadata.tableId, ordinal));
				if (!column) throw new Error(`missing column: ${metadata.tableId}:${ordinal}`);
				const options = opts[i];
				const opclass = metadata.opclasses[i];
				if (options && opclass) res.push({
					type: "column",
					value: column,
					options: opts[i],
					opclass: metadata.opclasses[i]
				});
			}
		}
		const columns = res.map((it) => {
			return {
				asc: !it.options.descending,
				nullsFirst: it.options.nullsFirst,
				opclass: it.opclass.default ? null : {
					name: it.opclass.op_class_name,
					default: it.opclass.default
				},
				isExpression: it.type === "expression",
				value: it.type === "expression" ? it.value : it.value.name
			};
		});
		indexes.push({
			entityType: "indexes",
			schema: idx.schema,
			table: table.name,
			name: idx.name,
			nameExplicit: true,
			method: idx.accessMethod,
			isUnique: metadata.isUnique,
			with: idx.with?.join(", ") ?? "",
			where: metadata.where,
			columns,
			forUnique,
			forPK
		});
	}
	progressCallback("indexes", indexes.length, "done");
	for (const it of columnsList.filter((x) => x.kind === "m" || x.kind === "v")) {
		const view = viewsById.get(Number(it.tableId));
		const typeDimensions = it.type.split("[]").length - 1;
		const enumType = it.typeId in groupedEnums ? groupedEnums[it.typeId] : it.typeId in groupedArrEnums ? groupedArrEnums[it.typeId] : null;
		let columnTypeMapped = enumType ? enumType.name : it.type.replace("[]", "");
		columnTypeMapped = trimChar(columnTypeMapped, "\"");
		if (columnTypeMapped.startsWith("numeric(")) columnTypeMapped = columnTypeMapped.replace(",", ", ");
		columnTypeMapped = columnTypeMapped.replace(/\bcharacter varying\b/, "varchar").replace(/ without time zone\b/, "").replace(/\bcharacter\b/, "char").replace("geometry(Point)", "geometry(point)");
		columnTypeMapped += "[]".repeat(it.dimensions);
		viewColumns.push({
			schema: view.schema,
			view: view.name,
			name: it.name,
			type: columnTypeMapped,
			typeDimensions,
			notNull: it.notNull,
			dimensions: it.dimensions,
			typeSchema: enumType ? enumType.schema : null
		});
	}
	for (const view of viewsList) {
		const accessMethod = Number(view.accessMethod) === 0 ? null : ams.find((it) => Number(it.oid) === Number(view.accessMethod));
		const tablespace = Number(view.tablespaceid) === 0 ? null : tablespaces.find((it) => Number(it.oid) === Number(view.tablespaceid)).name;
		const definition = parseViewDefinition(view.definition);
		const withOpts = wrapRecord(view.options?.reduce((acc, it) => {
			const opt = it.split("=");
			if (opt.length !== 2) throw new Error(`Unexpected view option: ${it}`);
			const key = camelCase(opt[0].trim());
			acc[key] = opt[1].trim();
			return acc;
		}, {}) ?? {});
		const opts = {
			checkOption: withOpts.literal("checkOption", ["local", "cascaded"]),
			securityBarrier: withOpts.bool("securityBarrier"),
			securityInvoker: withOpts.bool("securityInvoker"),
			fillfactor: withOpts.num("fillfactor"),
			toastTupleTarget: withOpts.num("toastTupleTarget"),
			parallelWorkers: withOpts.num("parallelWorkers"),
			autovacuumEnabled: withOpts.bool("autovacuumEnabled"),
			vacuumIndexCleanup: withOpts.literal("vacuumIndexCleanup", [
				"auto",
				"on",
				"off"
			]),
			vacuumTruncate: withOpts.bool("vacuumTruncate"),
			autovacuumVacuumThreshold: withOpts.num("autovacuumVacuumThreshold"),
			autovacuumVacuumScaleFactor: withOpts.num("autovacuumVacuumScaleFactor"),
			autovacuumVacuumCostDelay: withOpts.num("autovacuumVacuumCostDelay"),
			autovacuumVacuumCostLimit: withOpts.num("autovacuumVacuumCostLimit"),
			autovacuumFreezeMinAge: withOpts.num("autovacuumFreezeMinAge"),
			autovacuumFreezeMaxAge: withOpts.num("autovacuumFreezeMaxAge"),
			autovacuumFreezeTableAge: withOpts.num("autovacuumFreezeTableAge"),
			autovacuumMultixactFreezeMinAge: withOpts.num("autovacuumMultixactFreezeMinAge"),
			autovacuumMultixactFreezeMaxAge: withOpts.num("autovacuumMultixactFreezeMaxAge"),
			autovacuumMultixactFreezeTableAge: withOpts.num("autovacuumMultixactFreezeTableAge"),
			logAutovacuumMinDuration: withOpts.num("logAutovacuumMinDuration"),
			userCatalogTable: withOpts.bool("userCatalogTable")
		};
		const hasNonNullOpt = Object.values(opts).some((x) => x !== null);
		views.push({
			entityType: "views",
			schema: view.schema,
			name: view.name,
			definition,
			with: hasNonNullOpt ? opts : null,
			materialized: view.kind === "m",
			tablespace,
			using: accessMethod?.name ?? null,
			withNoData: null
		});
	}
	progressCallback("views", views.length, "done");
	const { procedures, unsupportedProcedures, definitions: procedureDefinitions } = {
		procedures: [],
		unsupportedProcedures: [],
		definitions: {}
	};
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
	const resultUniques = uniques.filter(inResultTables);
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
	const resultPolicies = policies.filter(inResultTables);
	const resultViewKeys = new Set(resultViews.map((it) => JSON.stringify([it.schema, it.name])));
	return {
		schemas: resultSchemas,
		tables: resultTables,
		enums: resultEnums,
		columns: resultColumns,
		indexes: resultIndexes,
		pks: resultPKs,
		fks: resultFKs,
		uniques: resultUniques,
		checks: resultChecks,
		sequences: resultSequences,
		roles: resultRoles,
		privileges,
		policies: resultPolicies,
		views: resultViews,
		viewColumns: viewColumns.filter((x) => resultViewKeys.has(JSON.stringify([x.schema, x.view]))),
		procedures: procedures.filter((x) => resultSchemas.some((s) => s.name === x.schema)),
		unsupportedProcedures: unsupportedProcedures.filter((x) => resultSchemas.some((s) => s.name === x.schema)),
		procedureDefinitions
	};
};
const fromDatabaseForDrizzle = async (db, filter, progressCallback = () => {}, migrations) => {
	const res = await fromDatabase(db, filter, progressCallback);
	res.schemas = res.schemas.filter((it) => it.name !== "public");
	res.indexes = res.indexes.filter((it) => !it.forPK && !it.forUnique);
	res.privileges = [];
	filterMigrationsSchema(res, migrations);
	return res;
};
//#endregion
export { fromDatabaseForDrizzle };
