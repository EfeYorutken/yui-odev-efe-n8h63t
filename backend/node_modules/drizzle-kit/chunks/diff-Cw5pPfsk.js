
import { E as prepareMigrationRenames, h as escapeSingleQuotes } from "./grammar-B3vKKcPp.js";
import { $ as typesCommutative, A as createDDL, B as defaultsCommutative, H as isDefaultAction, I as defaultNameForPK, M as tableFromDDL, R as defaultToSQL, z as defaults } from "./utils-node-CmcOj8DH.js";
import { r as diff } from "./dialect-DzNtZVGv.js";
import { a as groupDiffs, c as sortCreateViews, s as preserveEntityNames } from "./utils-DtR2nTSx.js";
import { t as mockResolver } from "./mocks-BQyexv60.js";
import { i as diffStringArrays } from "./diff-XqHGTscN.js";
//#region src/dialects/cockroach/convertor.ts
const convertor = (type, convertor) => {
	return {
		type,
		can: (st) => {
			return st.type === type;
		},
		convert: convertor
	};
};
const createSchemaConvertor = convertor("create_schema", (st) => {
	return `CREATE SCHEMA "${st.name}";\n`;
});
const dropSchemaConvertor = convertor("drop_schema", (st) => {
	return `DROP SCHEMA "${st.name}";\n`;
});
const renameSchemaConvertor = convertor("rename_schema", (st) => {
	return `ALTER SCHEMA "${st.from.name}" RENAME TO "${st.to.name}";\n`;
});
const createViewConvertor = convertor("create_view", (st) => {
	const { definition, name: viewName, schema, materialized, withNoData } = st.view;
	const name = schema !== "public" ? `"${schema}"."${viewName}"` : `"${viewName}"`;
	let statement = materialized ? `CREATE MATERIALIZED VIEW ${name}` : `CREATE VIEW ${name}`;
	statement += ` AS (${definition})`;
	if (withNoData) statement += ` WITH NO DATA`;
	statement += `;`;
	return statement;
});
const dropViewConvertor = convertor("drop_view", (st) => {
	const { name: viewName, schema, materialized } = st.view;
	const name = schema !== "public" ? `"${schema}"."${viewName}"` : `"${viewName}"`;
	return `DROP${materialized ? " MATERIALIZED" : ""} VIEW ${name};`;
});
const renameViewConvertor = convertor("rename_view", (st) => {
	const materialized = st.from.materialized;
	const nameFrom = st.from.schema !== "public" ? `"${st.from.schema}"."${st.from.name}"` : `"${st.from.name}"`;
	return `ALTER${materialized ? " MATERIALIZED" : ""} VIEW ${nameFrom} RENAME TO "${st.to.name}";`;
});
const moveViewConvertor = convertor("move_view", (st) => {
	const { fromSchema, toSchema, view } = st;
	const from = fromSchema === "public" ? `"${view.name}"` : `"${fromSchema}"."${view.name}"`;
	return `ALTER${view.materialized ? " MATERIALIZED" : ""} VIEW ${from} SET SCHEMA "${toSchema}";`;
});
const createTableConvertor = convertor("create_table", (st) => {
	const { schema, name, columns, pk, checks, policies, isRlsEnabled, indexes } = st.table;
	const uniqueIndexes = indexes.filter((it) => it.isUnique && (!it.method || it.method === defaults.index.method) && !it.where);
	const statements = [];
	let statement = "";
	const key = schema !== "public" ? `"${schema}"."${name}"` : `"${name}"`;
	statement += `CREATE TABLE ${key} (\n`;
	for (let i = 0; i < columns.length; i++) {
		const column = columns[i];
		const primaryKeyStatement = pk && pk.columns.length === 1 && pk.columns[0] === column.name && pk.name === defaultNameForPK(column.table) ? " PRIMARY KEY" : "";
		const notNullStatement = pk?.columns.includes(column.name) ? "" : column.notNull && !column.identity ? " NOT NULL" : "";
		const defaultStatement = column.default ? ` DEFAULT ${defaultToSQL(column)}` : "";
		const schemaPrefix = column.typeSchema && column.typeSchema !== "public" ? `"${column.typeSchema}".` : "";
		let type = column.typeSchema ? `"${column.type}"` : column.type;
		type = `${schemaPrefix}${type}${"[]".repeat(column.dimensions)}`;
		const generated = column.generated;
		const generatedStatement = generated ? ` GENERATED ALWAYS AS (${generated?.as}) STORED` : "";
		const identity = column.identity ? ` GENERATED ${column.identity.type === "always" ? "ALWAYS" : "BY DEFAULT"} AS IDENTITY (${column.identity.increment ? `INCREMENT BY ${column.identity.increment}` : ""}${column.identity.minValue ? ` MINVALUE ${column.identity.minValue}` : ""}${column.identity.maxValue ? ` MAXVALUE ${column.identity.maxValue}` : ""}${column.identity.startWith ? ` START WITH ${column.identity.startWith}` : ""}${column.identity.cache ? ` CACHE ${column.identity.cache}` : ""})` : "";
		statement += `	"${column.name}" ${type}${primaryKeyStatement}${defaultStatement}${generatedStatement}${notNullStatement}${identity}`;
		statement += i === columns.length - 1 ? "" : ",\n";
	}
	for (const unique of uniqueIndexes) {
		statement += ",\n";
		const uniqueString = unique.columns.map((it) => it.isExpression ? `${it.value}` : `"${it.value}"`).join(",");
		statement += `\tCONSTRAINT "${unique.name}" UNIQUE(${uniqueString})`;
	}
	if (pk && (pk.columns.length > 1 || pk.name !== defaultNameForPK(st.table.name))) {
		statement += ",\n";
		statement += `\tCONSTRAINT "${pk.name}" PRIMARY KEY("${pk.columns.join(`","`)}")`;
	}
	for (const check of checks) {
		statement += ",\n";
		statement += `\tCONSTRAINT "${check.name}" CHECK (${check.value})`;
	}
	statement += `\n);`;
	statement += `\n`;
	statements.push(statement);
	if (policies && policies.length > 0 || isRlsEnabled) statements.push(toggleRlsConvertor.convert({
		isRlsEnabled: true,
		name: st.table.name,
		schema: st.table.schema
	}));
	return statements;
});
const dropTableConvertor = convertor("drop_table", (st) => {
	const { name, schema, policies } = st.table;
	const tableNameWithSchema = schema !== "public" ? `"${schema}"."${name}"` : `"${name}"`;
	return [...policies.map((policy) => dropPolicyConvertor.convert({ policy })), `DROP TABLE ${tableNameWithSchema};`];
});
const renameTableConvertor = convertor("rename_table", (st) => {
	return `ALTER TABLE ${st.schema !== "public" ? `"${st.schema}".` : ""}"${st.from}" RENAME TO "${st.to}";`;
});
const moveTableConvertor = convertor("move_table", (st) => {
	return `ALTER TABLE ${st.from !== "public" ? `"${st.from}"."${st.name}"` : `"${st.name}"`} SET SCHEMA "${st.to}";\n`;
});
const addColumnConvertor = convertor("add_column", (st) => {
	const { schema, table, name, identity, generated } = st.column;
	const column = st.column;
	const tableNameWithSchema = schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`;
	const defaultStatement = column.default ? ` DEFAULT ${defaultToSQL(column)}` : "";
	let fixedType = `${column.typeSchema && column.typeSchema !== "public" ? `"${column.typeSchema}".` : ""}${column.typeSchema ? `"${column.type}"` : column.type}${"[]".repeat(column.dimensions)}`;
	const notNullStatement = column.notNull && !identity && !generated ? " NOT NULL" : "";
	const identityStatement = identity ? ` GENERATED ${identity.type === "always" ? "ALWAYS" : "BY DEFAULT"} AS IDENTITY (${identity.increment ? `INCREMENT BY ${identity.increment}` : ""}${identity.minValue ? ` MINVALUE ${identity.minValue}` : ""}${identity.maxValue ? ` MAXVALUE ${identity.maxValue}` : ""}${identity.startWith ? ` START WITH ${identity.startWith}` : ""}${identity.cache ? ` CACHE ${identity.cache}` : ""})` : "";
	return `ALTER TABLE ${tableNameWithSchema} ADD COLUMN "${name}" ${fixedType}${defaultStatement}${column.generated ? ` GENERATED ALWAYS AS (${column.generated.as}) STORED` : ""}${notNullStatement}${identityStatement};`;
});
const dropColumnConvertor = convertor("drop_column", (st) => {
	const { schema, table, name } = st.column;
	return `ALTER TABLE ${schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`} DROP COLUMN "${name}";`;
});
const renameColumnConvertor = convertor("rename_column", (st) => {
	const { table, schema } = st.from;
	return `ALTER TABLE ${schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`} RENAME COLUMN "${st.from.name}" TO "${st.to.name}";`;
});
const recreateColumnConvertor = convertor("recreate_column", (st) => {
	return [dropColumnConvertor.convert({ column: st.diff.$right }), addColumnConvertor.convert({ column: st.diff.$right })];
});
const alterColumnConvertor = convertor("alter_column", (st) => {
	const { diff, to: column, isEnum, wasEnum } = st;
	const statements = [];
	const key = column.schema !== "public" ? `"${column.schema}"."${column.table}"` : `"${column.table}"`;
	const hasNewType = !!(diff.type || diff.typeSchema || diff.dimensions);
	const recreateDefault = hasNewType && (isEnum || wasEnum || diff.dimensions) && diff.$left.default;
	if (recreateDefault) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" DROP DEFAULT;`);
	if (hasNewType) {
		const typeSchema = column.typeSchema && column.typeSchema !== "public" ? `"${column.typeSchema}".` : "";
		const textProxy = wasEnum && isEnum ? "text::" : "";
		const suffix = isEnum ? ` USING "${column.name}"::${textProxy}${typeSchema}"${column.type}"${"[]".repeat(column.dimensions)}` : diff.dimensions ? ` USING "${column.name}"::${column.type}${"[]".repeat(column.dimensions)}` : "";
		const type = typeSchema ? `${typeSchema}"${column.type}"` : isEnum ? `"${column.type}"` : column.type;
		statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET DATA TYPE ${type}${"[]".repeat(column.dimensions)}${suffix};`);
		if (recreateDefault && column.default) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET DEFAULT ${defaultToSQL(column)};`);
	}
	if (diff.default && !recreateDefault) {
		if (diff.default.to) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET DEFAULT ${defaultToSQL(diff.$right)};`);
		else statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" DROP DEFAULT;`);
	}
	if (diff.identity) {
		if (diff.identity.from === null) {
			const identity = column.identity;
			const identityStatement = `GENERATED ${identity.type === "always" ? "ALWAYS" : "BY DEFAULT"} AS IDENTITY (${identity.increment ? `INCREMENT BY ${identity.increment}` : ""}${identity.minValue ? ` MINVALUE ${identity.minValue}` : ""}${identity.maxValue ? ` MAXVALUE ${identity.maxValue}` : ""}${identity.startWith ? ` START WITH ${identity.startWith}` : ""}${identity.cache ? ` CACHE ${identity.cache}` : ""})`;
			statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" ADD ${identityStatement};`);
		} else if (diff.identity.to === null) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" DROP IDENTITY;`);
		else {
			const { from, to } = diff.identity;
			if (from.type !== to.type) {
				const typeClause = to.type === "always" ? "ALWAYS" : "BY DEFAULT";
				statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET GENERATED ${typeClause};`);
			}
			if (from.minValue !== to.minValue) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET MINVALUE ${to.minValue};`);
			if (from.maxValue !== to.maxValue) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET MAXVALUE ${to.maxValue};`);
			if (from.increment !== to.increment) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET INCREMENT BY ${to.increment};`);
			if (from.startWith !== to.startWith) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET START WITH ${to.startWith};`);
			if (from.cache !== to.cache) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET CACHE ${to.cache};`);
		}
	}
	return statements;
});
const alterColumnAddNotNullConvertor = convertor("alter_add_column_not_null", (st) => {
	const { table, schema, column } = st;
	const statements = [];
	const key = schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`;
	statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column}" SET NOT NULL;`);
	return statements;
});
const alterColumnDropNotNullConvertor = convertor("alter_drop_column_not_null", (st) => {
	const { table, schema, column } = st;
	const statements = [];
	const key = schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`;
	statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column}" DROP NOT NULL;`);
	return statements;
});
const createIndexConvertor = convertor("create_index", (st) => {
	const { schema, table, name, columns, isUnique, method, where } = st.index;
	const indexPart = isUnique ? "UNIQUE INDEX" : "INDEX";
	const value = columns.map((it) => {
		return `${it.isExpression ? it.value : `"${it.value}"`}${it.asc ? "" : " DESC"}`;
	}).join(",");
	const key = schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`;
	const whereClause = where ? ` WHERE ${where}` : "";
	const using = method !== defaults.index.method ? method : null;
	let statement = `CREATE ${indexPart} "${name}" ON ${key}`;
	if (using === "hash") statement += ` (${value}) USING ${using}`;
	else statement += (using ? ` USING ${using}` : "") + ` (${value})`;
	statement += `${whereClause};`;
	return statement;
});
const dropIndexConvertor = convertor("drop_index", (st) => {
	const { index } = st;
	const cascade = index.isUnique ? " CASCADE" : "";
	return `DROP INDEX ${index.schema !== "public" ? `"${index.schema}".` : ""}${st.isNameShared ? `"${index.table}"@` : ""}"${st.index.name}"${cascade};`;
});
const recreateIndexConvertor = convertor("recreate_index", (st) => {
	const { diff } = st;
	return [dropIndexConvertor.convert({
		index: diff.$right,
		isNameShared: false
	}), createIndexConvertor.convert({
		index: diff.$right,
		newTable: false
	})];
});
const renameIndexConvertor = convertor("rename_index", (st) => {
	return `ALTER INDEX ${st.schema !== "public" ? `"${st.schema}".` : ""}${st.isNameShared ? `"${st.table}"@` : ""}"${st.from}" RENAME TO "${st.to}";`;
});
const addPrimaryKeyConvertor = convertor("add_pk", (st) => {
	const { pk } = st;
	const key = pk.schema !== "public" ? `"${pk.schema}"."${pk.table}"` : `"${pk.table}"`;
	if (!pk.nameExplicit) return `ALTER TABLE ${key} ADD PRIMARY KEY ("${pk.columns.join("\",\"")}");`;
	return `ALTER TABLE ${key} ADD CONSTRAINT "${pk.name}" PRIMARY KEY("${pk.columns.join("\",\"")}");`;
});
const dropPrimaryKeyConvertor = convertor("drop_pk", (st) => {
	const pk = st.pk;
	return `ALTER TABLE ${pk.schema !== "public" ? `"${pk.schema}"."${pk.table}"` : `"${pk.table}"`} DROP CONSTRAINT "${pk.name}";`;
});
const alterPrimaryKeyConvertor = convertor("alter_pk", (it) => {
	return `ALTER TABLE ${it.pk.schema !== "public" ? `"${it.pk.schema}"."${it.pk.table}"` : `"${it.pk.table}"`} DROP CONSTRAINT "${it.pk.name}", ADD CONSTRAINT "${it.pk.name}" PRIMARY KEY("${it.pk.columns.join("\",\"")}");`;
});
const recreatePrimaryKeyConvertor = convertor("recreate_pk", (it) => {
	const { left, right } = it;
	return `ALTER TABLE ${it.right.schema !== "public" ? `"${right.schema}"."${right.table}"` : `"${right.table}"`} DROP CONSTRAINT "${left.name}", ADD CONSTRAINT "${right.name}" PRIMARY KEY("${right.columns.join("\",\"")}");`;
});
const renameConstraintConvertor = convertor("rename_constraint", (st) => {
	return `ALTER TABLE ${st.schema !== "public" ? `"${st.schema}"."${st.table}"` : `"${st.table}"`} RENAME CONSTRAINT "${st.from}" TO "${st.to}";`;
});
const createForeignKeyConvertor = convertor("create_fk", (st) => {
	const { schema, table, name, tableTo, columns, columnsTo, onDelete, onUpdate, schemaTo } = st.fk;
	const onDeleteStatement = onDelete && !isDefaultAction(onDelete) ? ` ON DELETE ${onDelete}` : "";
	const onUpdateStatement = onUpdate && !isDefaultAction(onUpdate) ? ` ON UPDATE ${onUpdate}` : "";
	const fromColumnsString = columns.map((it) => `"${it}"`).join(",");
	const toColumnsString = columnsTo.map((it) => `"${it}"`).join(",");
	return `ALTER TABLE ${schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`} ADD CONSTRAINT "${name}" FOREIGN KEY (${fromColumnsString}) REFERENCES ${schemaTo !== "public" ? `"${schemaTo}"."${tableTo}"` : `"${tableTo}"`}(${toColumnsString})${onDeleteStatement}${onUpdateStatement};`;
});
const recreateFKConvertor = convertor("recreate_fk", (st) => {
	const { fk } = st;
	const key = fk.schema !== "public" ? `"${fk.schema}"."${fk.table}"` : `"${fk.table}"`;
	const onDeleteStatement = fk.onDelete !== "NO ACTION" ? ` ON DELETE ${fk.onDelete}` : "";
	const onUpdateStatement = fk.onUpdate !== "NO ACTION" ? ` ON UPDATE ${fk.onUpdate}` : "";
	const fromColumnsString = fk.columns.map((it) => `"${it}"`).join(",");
	const toColumnsString = fk.columnsTo.map((it) => `"${it}"`).join(",");
	const tableToNameWithSchema = fk.schemaTo !== "public" ? `"${fk.schemaTo}"."${fk.tableTo}"` : `"${fk.tableTo}"`;
	let sql = `ALTER TABLE ${key} DROP CONSTRAINT "${fk.name}", `;
	sql += `ADD CONSTRAINT "${fk.name}" FOREIGN KEY (${fromColumnsString}) `;
	sql += `REFERENCES ${tableToNameWithSchema}(${toColumnsString})${onDeleteStatement}${onUpdateStatement};`;
	return sql;
});
const dropForeignKeyConvertor = convertor("drop_fk", (st) => {
	const { schema, table, name } = st.fk;
	return `ALTER TABLE ${schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`} DROP CONSTRAINT "${name}";`;
});
const addCheckConvertor = convertor("add_check", (st) => {
	const { check } = st;
	return `ALTER TABLE ${check.schema !== "public" ? `"${check.schema}"."${check.table}"` : `"${check.table}"`} ADD CONSTRAINT "${check.name}" CHECK (${check.value});`;
});
const dropCheckConvertor = convertor("drop_check", (st) => {
	const { check } = st;
	return `ALTER TABLE ${check.schema !== "public" ? `"${check.schema}"."${check.table}"` : `"${check.table}"`} DROP CONSTRAINT "${check.name}";`;
});
const recreateCheckConvertor = convertor("alter_check", (st) => {
	const { check } = st;
	const key = check.schema !== "public" ? `"${check.schema}"."${check.table}"` : `"${check.table}"`;
	let sql = [`ALTER TABLE ${key} DROP CONSTRAINT "${check.name}";`];
	sql.push(`ALTER TABLE ${key} ADD CONSTRAINT "${check.name}" CHECK (${check.value});`);
	return sql;
});
const createEnumConvertor = convertor("create_enum", (st) => {
	const { name, schema, values } = st.enum;
	const enumNameWithSchema = schema !== "public" ? `"${schema}"."${name}"` : `"${name}"`;
	let valuesStatement = "(";
	valuesStatement += values.map((it) => `'${escapeSingleQuotes(it)}'`).join(", ");
	valuesStatement += ")";
	return `CREATE TYPE ${enumNameWithSchema} AS ENUM${valuesStatement};`;
});
const dropEnumConvertor = convertor("drop_enum", (st) => {
	const { name, schema } = st.enum;
	return `DROP TYPE ${schema !== "public" ? `"${schema}"."${name}"` : `"${name}"`};`;
});
const renameEnumConvertor = convertor("rename_enum", (st) => {
	return `ALTER TYPE ${st.schema !== "public" ? `"${st.schema}"."${st.from}"` : `"${st.from}"`} RENAME TO "${st.to}";`;
});
const moveEnumConvertor = convertor("move_enum", (st) => {
	const { from, to } = st;
	return `ALTER TYPE ${from.schema !== "public" ? `"${from.schema}"."${from.name}"` : `"${from.name}"`} SET SCHEMA "${to.schema || "public"}";`;
});
const alterEnumConvertor = convertor("alter_enum", (st) => {
	const { diff, to } = st;
	const key = to.schema !== "public" ? `"${to.schema}"."${to.name}"` : `"${to.name}"`;
	const statements = [];
	for (const d of diff.filter((it) => it.type === "added")) if (d.beforeValue) statements.push(`ALTER TYPE ${key} ADD VALUE '${d.value}' BEFORE '${d.beforeValue}';`);
	else statements.push(`ALTER TYPE ${key} ADD VALUE '${d.value}';`);
	return statements;
});
const recreateEnumConvertor = convertor("recreate_enum", (st) => {
	const { to, columns } = st;
	const statements = [];
	for (const column of columns) {
		const key = column.schema !== "public" ? `"${column.schema}"."${column.table}"` : `"${column.table}"`;
		statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET DATA TYPE text;`);
		if (column.default.left) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" DROP DEFAULT;`);
	}
	statements.push(dropEnumConvertor.convert({ enum: to }));
	statements.push(createEnumConvertor.convert({ enum: to }));
	for (const column of columns) {
		const key = column.schema !== "public" ? `"${column.schema}"."${column.table}"` : `"${column.table}"`;
		const arr = column.dimensions > 0 ? "[]" : "";
		const enumType = to.schema !== "public" ? `"${to.schema}"."${to.name}"${arr}` : `"${to.name}"${arr}`;
		statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET DATA TYPE ${enumType} USING "${column.name}"::${enumType};`);
		if (column.default.right) statements.push(`ALTER TABLE ${key} ALTER COLUMN "${column.name}" SET DEFAULT ${defaultToSQL({
			default: column.default.right,
			dimensions: column.dimensions,
			type: column.type,
			typeSchema: column.typeSchema
		})};`);
	}
	return statements;
});
const createSequenceConvertor = convertor("create_sequence", (st) => {
	const { name, schema, minValue, maxValue, incrementBy, startWith, cacheSize } = st.sequence;
	return `CREATE SEQUENCE ${schema ? `"${schema}"."${name}"` : `"${name}"`}${incrementBy ? ` INCREMENT BY ${incrementBy}` : ""}${minValue ? ` MINVALUE ${minValue}` : ""}${maxValue ? ` MAXVALUE ${maxValue}` : ""}${startWith ? ` START WITH ${startWith}` : ""}${cacheSize ? ` CACHE ${cacheSize}` : ""};`;
});
const dropSequenceConvertor = convertor("drop_sequence", (st) => {
	const { name, schema } = st.sequence;
	return `DROP SEQUENCE ${schema ? `"${schema}"."${name}"` : `"${name}"`};`;
});
const renameSequenceConvertor = convertor("rename_sequence", (st) => {
	return `ALTER SEQUENCE ${st.from.schema !== "public" ? `"${st.from.schema}"."${st.from.name}"` : `"${st.from.name}"`} RENAME TO "${st.to.name}";`;
});
const moveSequenceConvertor = convertor("move_sequence", (st) => {
	const { from, to } = st;
	return `ALTER SEQUENCE ${from.schema !== "public" ? `"${from.schema}"."${from.name}"` : `"${from.name}"`} SET SCHEMA ${`"${to.schema}"`};`;
});
const alterSequenceConvertor = convertor("alter_sequence", (st) => {
	const { schema, name, incrementBy, minValue, maxValue, startWith, cacheSize } = st.sequence;
	return `ALTER SEQUENCE ${schema !== "public" ? `"${schema}"."${name}"` : `"${name}"`}${incrementBy ? ` INCREMENT BY ${incrementBy}` : ""}${minValue ? ` MINVALUE ${minValue}` : ""}${maxValue ? ` MAXVALUE ${maxValue}` : ""}${startWith ? ` START WITH ${startWith}` : ""}${cacheSize ? ` CACHE ${cacheSize}` : ""};`;
});
const createRoleConvertor = convertor("create_role", (st) => {
	const { name, createDb, createRole } = st.role;
	return `CREATE ROLE "${name}"${createDb || createRole ? ` WITH${createDb ? " CREATEDB" : ""}${createRole ? " CREATEROLE" : ""}` : ""};`;
});
const dropRoleConvertor = convertor("drop_role", (st) => {
	return `DROP ROLE "${st.role.name}";`;
});
const alterRoleConvertor = convertor("alter_role", (st) => {
	const { name, createDb, createRole } = st.role;
	return `ALTER ROLE "${name}"${` WITH${createDb ? " CREATEDB" : " NOCREATEDB"}${createRole ? " CREATEROLE" : " NOCREATEROLE"}`};`;
});
const createPolicyConvertor = convertor("create_policy", (st) => {
	const { schema, table } = st.policy;
	const policy = st.policy;
	const tableNameWithSchema = schema !== "public" ? `"${schema}"."${table}"` : `"${table}"`;
	const usingPart = policy.using ? ` USING (${policy.using})` : "";
	const withCheckPart = policy.withCheck ? ` WITH CHECK (${policy.withCheck})` : "";
	const policyToPart = policy.roles?.map((v) => [
		"current_user",
		"session_user",
		"public"
	].includes(v) ? v : `"${v}"`).join(", ");
	return `CREATE POLICY "${policy.name}" ON ${tableNameWithSchema} AS ${policy.as?.toUpperCase()} FOR ${policy.for?.toUpperCase()} TO ${policyToPart}${usingPart}${withCheckPart};`;
});
const dropPolicyConvertor = convertor("drop_policy", (st) => {
	const policy = st.policy;
	const tableNameWithSchema = policy.schema !== "public" ? `"${policy.schema}"."${policy.table}"` : `"${policy.table}"`;
	return `DROP POLICY "${policy.name}" ON ${tableNameWithSchema};`;
});
const renamePolicyConvertor = convertor("rename_policy", (st) => {
	const { from, to } = st;
	const tableNameWithSchema = to.schema !== "public" ? `"${to.schema}"."${to.table}"` : `"${to.table}"`;
	return `ALTER POLICY "${from.name}" ON ${tableNameWithSchema} RENAME TO "${to.name}";`;
});
const alterPolicyConvertor = convertor("alter_policy", (st) => {
	const { policy } = st;
	const tableNameWithSchema = policy.schema !== "public" ? `"${policy.schema}"."${policy.table}"` : `"${policy.table}"`;
	const usingPart = policy.using ? ` USING (${policy.using})` : "";
	const withCheckPart = policy.withCheck ? ` WITH CHECK (${policy.withCheck})` : "";
	const toClause = policy.roles?.map((v) => [
		"current_user",
		"current_role",
		"session_user",
		"public"
	].includes(v) ? v : `"${v}"`).join(", ");
	return `ALTER POLICY "${policy.name}" ON ${tableNameWithSchema} TO ${toClause}${usingPart}${withCheckPart};`;
});
const recreatePolicy = convertor("recreate_policy", (st) => {
	return [dropPolicyConvertor.convert({ policy: st.policy }), createPolicyConvertor.convert({ policy: st.policy })];
});
const toggleRlsConvertor = convertor("alter_rls", (st) => {
	const { schema, name, isRlsEnabled } = st;
	return `ALTER TABLE ${schema !== "public" ? `"${schema}"."${name}"` : `"${name}"`} ${isRlsEnabled ? "ENABLE" : "DISABLE"} ROW LEVEL SECURITY;`;
});
const convertors = [
	createSchemaConvertor,
	dropSchemaConvertor,
	renameSchemaConvertor,
	createViewConvertor,
	dropViewConvertor,
	renameViewConvertor,
	moveViewConvertor,
	createTableConvertor,
	dropTableConvertor,
	renameTableConvertor,
	moveTableConvertor,
	addColumnConvertor,
	dropColumnConvertor,
	renameColumnConvertor,
	recreateColumnConvertor,
	alterColumnConvertor,
	createIndexConvertor,
	dropIndexConvertor,
	recreateIndexConvertor,
	renameIndexConvertor,
	addPrimaryKeyConvertor,
	dropPrimaryKeyConvertor,
	recreatePrimaryKeyConvertor,
	createForeignKeyConvertor,
	recreateFKConvertor,
	dropForeignKeyConvertor,
	addCheckConvertor,
	dropCheckConvertor,
	recreateCheckConvertor,
	renameConstraintConvertor,
	createEnumConvertor,
	dropEnumConvertor,
	renameEnumConvertor,
	moveEnumConvertor,
	alterEnumConvertor,
	recreateEnumConvertor,
	createSequenceConvertor,
	dropSequenceConvertor,
	renameSequenceConvertor,
	moveSequenceConvertor,
	alterSequenceConvertor,
	createRoleConvertor,
	dropRoleConvertor,
	alterRoleConvertor,
	createPolicyConvertor,
	dropPolicyConvertor,
	renamePolicyConvertor,
	alterPolicyConvertor,
	recreatePolicy,
	toggleRlsConvertor,
	alterPrimaryKeyConvertor,
	alterColumnAddNotNullConvertor,
	alterColumnDropNotNullConvertor
];
function fromJson(statements) {
	const grouped = statements.map((statement) => {
		const filtered = convertors.filter((it) => {
			return it.can(statement);
		});
		const convertor = filtered.length === 1 ? filtered[0] : void 0;
		if (!convertor) throw new Error(`No convertor for: ${statement.type} statement`);
		const sqlStatements = convertor.convert(statement);
		return {
			jsonStatement: statement,
			sqlStatements: typeof sqlStatements === "string" ? [sqlStatements] : sqlStatements
		};
	}).filter((it) => it !== null);
	return {
		sqlStatements: grouped.map((it) => it.sqlStatements).flat(),
		groupedStatements: grouped
	};
}
//#endregion
//#region src/dialects/cockroach/statements.ts
const prepareStatement = (type, args) => {
	return {
		type,
		...args
	};
};
//#endregion
//#region src/dialects/cockroach/diff.ts
const ddlDiffDry = async (ddlFrom, ddlTo, mode, $metadata) => {
	const mocks = /* @__PURE__ */ new Set();
	return ddlDiff(ddlFrom, ddlTo, mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mode, $metadata);
};
const ddlDiff = async (ddl1, ddl2, schemasResolver, enumsResolver, sequencesResolver, policyResolver, tablesResolver, columnsResolver, viewsResolver, indexesResolver, checksResolver, pksResolver, fksResolver, mode, $metadata) => {
	const ddl1Copy = createDDL();
	for (const entity of ddl1.entities.list()) ddl1Copy.entities.push(entity);
	const schemasDiff = diff(ddl1, ddl2, "schemas");
	const { created: createdSchemas, deleted: deletedSchemas, renamedOrMoved: renamedSchemas } = await schemasResolver({
		created: schemasDiff.filter((it) => it.$diffType === "create"),
		deleted: schemasDiff.filter((it) => it.$diffType === "drop")
	});
	for (const rename of renamedSchemas) ddl1.schemas.update({
		set: { name: rename.to.name },
		where: { name: rename.from.name }
	});
	const enumsDiff = diff(ddl1, ddl2, "enums");
	const { created: createdEnums, deleted: deletedEnums, renamedOrMoved: renamedOrMovedEnums } = await enumsResolver({
		created: enumsDiff.filter((it) => it.$diffType === "create"),
		deleted: enumsDiff.filter((it) => it.$diffType === "drop")
	});
	const renamedEnums = renamedOrMovedEnums.filter((it) => it.from.name !== it.to.name);
	const movedEnums = renamedOrMovedEnums.filter((it) => it.from.schema !== it.to.schema);
	for (const rename of renamedEnums) ddl1.enums.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema
		}
	});
	for (const move of movedEnums) ddl1.enums.update({
		set: { schema: move.to.schema },
		where: {
			name: move.from.name,
			schema: move.from.schema
		}
	});
	const sequencesDiff = diff(ddl1, ddl2, "sequences");
	const { created: createdSequences, deleted: deletedSequences, renamedOrMoved: renamedOrMovedSequences } = await sequencesResolver({
		created: sequencesDiff.filter((it) => it.$diffType === "create"),
		deleted: sequencesDiff.filter((it) => it.$diffType === "drop")
	});
	const renamedSequences = renamedOrMovedSequences.filter((it) => it.from.name !== it.to.name);
	const movedSequences = renamedOrMovedSequences.filter((it) => it.from.schema !== it.to.schema);
	for (const it of renamedOrMovedSequences) ddl1.sequences.update({
		set: {
			name: it.to.name,
			schema: it.to.schema
		},
		where: {
			name: it.from.name,
			schema: it.from.schema
		}
	});
	const rolesDiff = diff(ddl1, ddl2, "roles");
	const createdRoles = rolesDiff.filter((it) => it.$diffType === "create");
	const deletedRoles = rolesDiff.filter((it) => it.$diffType === "drop");
	const tablesDiff = diff(ddl1, ddl2, "tables");
	const { created: createdTables, deleted: deletedTables, renamedOrMoved: orMovedTables } = await tablesResolver({
		created: tablesDiff.filter((it) => it.$diffType === "create"),
		deleted: tablesDiff.filter((it) => it.$diffType === "drop")
	});
	const renamedTables = orMovedTables.filter((it) => it.from.name !== it.to.name);
	const movedTables = orMovedTables.filter((it) => it.from.schema !== it.to.schema);
	for (const rename of orMovedTables) ddl1.tables.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema
		}
	});
	const columnsDiff = diff(ddl1, ddl2, "columns");
	const columnRenames = [];
	const columnsToCreate = [];
	const columnsToDelete = [];
	const groupedByTable = groupDiffs(columnsDiff);
	for (let it of groupedByTable) {
		const { created, deleted, renamedOrMoved } = await columnsResolver({
			created: it.inserted,
			deleted: it.deleted
		});
		columnsToCreate.push(...created);
		columnsToDelete.push(...deleted);
		columnRenames.push(...renamedOrMoved);
	}
	for (const rename of columnRenames) ddl1.columns.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema,
			table: rename.from.table
		}
	});
	preserveEntityNames(ddl1.fks, ddl2.fks, mode);
	preserveEntityNames(ddl1.pks, ddl2.pks, mode);
	preserveEntityNames(ddl1.indexes, ddl2.indexes, mode);
	const diffChecks = diff(ddl1, ddl2, "checks");
	const groupedChecksDiff = groupDiffs(diffChecks);
	const checkRenames = [];
	const checkCreates = [];
	const checkDeletes = [];
	for (const entry of groupedChecksDiff) {
		const { renamedOrMoved, created, deleted } = await checksResolver({
			created: entry.inserted,
			deleted: entry.deleted
		});
		checkCreates.push(...created);
		checkDeletes.push(...deleted);
		checkRenames.push(...renamedOrMoved);
	}
	for (const rename of checkRenames) ddl1.checks.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema,
			table: rename.from.table
		}
	});
	const diffIndexes = diff(ddl1, ddl2, "indexes");
	const groupedIndexesDiff = groupDiffs(diffIndexes);
	const indexesRenames = [];
	const indexesCreates = [];
	const indexesDeletes = [];
	for (const entry of groupedIndexesDiff) {
		const { renamedOrMoved, created, deleted } = await indexesResolver({
			created: entry.inserted,
			deleted: entry.deleted
		});
		indexesCreates.push(...created);
		indexesDeletes.push(...deleted);
		indexesRenames.push(...renamedOrMoved);
	}
	const indexesBeforeRenames = [...ddl1.indexes.list(), ...ddl1.pks.list()].map((it) => ({ ...it }));
	for (const rename of indexesRenames) ddl1.indexes.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema,
			table: rename.from.table
		}
	});
	const diffPKs = diff(ddl1, ddl2, "pks");
	const groupedPKsDiff = groupDiffs(diffPKs);
	const pksRenames = [];
	const pksCreates = [];
	const pksDeletes = [];
	for (const entry of groupedPKsDiff) {
		const { renamedOrMoved, created, deleted } = await pksResolver({
			created: entry.inserted,
			deleted: entry.deleted
		});
		pksCreates.push(...created);
		pksDeletes.push(...deleted);
		pksRenames.push(...renamedOrMoved);
	}
	for (const rename of pksRenames) ddl1.pks.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema,
			table: rename.from.table
		}
	});
	const diffFKs = diff(ddl1, ddl2, "fks");
	const groupedFKsDiff = groupDiffs(diffFKs);
	const fksRenames = [];
	const fksCreates = [];
	const fksDeletes = [];
	for (const entry of groupedFKsDiff) {
		const { renamedOrMoved, created, deleted } = await fksResolver({
			created: entry.inserted,
			deleted: entry.deleted
		});
		fksCreates.push(...created);
		fksDeletes.push(...deleted);
		fksRenames.push(...renamedOrMoved);
	}
	for (const rename of fksRenames) ddl1.fks.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema,
			table: rename.from.table
		}
	});
	const policiesDiff = diff(ddl1, ddl2, "policies");
	const policiesDiffGrouped = groupDiffs(policiesDiff);
	const policyRenames = [];
	const policyCreates = [];
	const policyDeletes = [];
	for (const entry of policiesDiffGrouped) {
		const { renamedOrMoved, created, deleted } = await policyResolver({
			created: entry.inserted,
			deleted: entry.deleted
		});
		policyCreates.push(...created);
		policyDeletes.push(...deleted);
		policyRenames.push(...renamedOrMoved);
	}
	for (const rename of policyRenames) ddl1.policies.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema,
			table: rename.from.table
		}
	});
	const viewsDiff = diff(ddl1, ddl2, "views");
	const { created: createdViews, deleted: deletedViews, renamedOrMoved: renamedOrMovedViews } = await viewsResolver({
		created: viewsDiff.filter((it) => it.$diffType === "create"),
		deleted: viewsDiff.filter((it) => it.$diffType === "drop")
	});
	const renamedViews = renamedOrMovedViews.filter((it) => it.from.name !== it.to.name);
	const movedViews = renamedOrMovedViews.filter((it) => it.from.schema !== it.to.schema);
	for (const it of renamedOrMovedViews) ddl1.views.update({
		set: {
			name: it.to.name,
			schema: it.to.schema
		},
		where: {
			name: it.from.name,
			schema: it.from.schema
		}
	});
	const alters = diff.alters(ddl1, ddl2);
	const jsonStatements = [];
	const tablesFilter = (type) => {
		return (it) => {
			if (type === "created") return !createdTables.some((t) => t.schema === it.schema && t.name === it.table);
			else return !deletedTables.some((t) => t.schema === it.schema && t.name === it.table);
		};
	};
	const jsonCreateIndexes = indexesCreates.map((index) => {
		const tableCreated = !tablesFilter("created")({
			schema: index.schema,
			table: index.table
		});
		return prepareStatement("create_index", {
			index,
			newTable: tableCreated
		});
	}).filter((st) => {
		const { index, newTable } = st;
		const forCreateTable = index.isUnique && (!index.method || index.method === defaults.index.method) && !index.where;
		return !(newTable && forCreateTable);
	});
	let indexesInDatabase = [...indexesBeforeRenames.filter(tablesFilter("deleted")), ...indexesCreates.filter((it) => !jsonCreateIndexes.some((st) => st.index === it))];
	const isSameIndex = (a, b) => a.schema === b.schema && a.table === b.table && a.name === b.name;
	const isNameShared = (index) => indexesInDatabase.some((it) => it.schema === index.schema && it.name === index.name && it.table !== index.table);
	const jsonRenameIndexes = indexesRenames.map((r) => {
		const statement = prepareStatement("rename_index", {
			schema: r.to.schema,
			table: r.to.table,
			from: r.from.name,
			to: r.to.name,
			isNameShared: isNameShared(r.from)
		});
		indexesInDatabase = [...indexesInDatabase.filter((it) => !isSameIndex(it, r.from)), r.to];
		return statement;
	});
	const jsonDropIndexes = indexesDeletes.filter(tablesFilter("deleted")).map((index) => {
		const statement = prepareStatement("drop_index", {
			index,
			isNameShared: isNameShared(index)
		});
		indexesInDatabase = indexesInDatabase.filter((it) => !isSameIndex(it, index));
		return statement;
	});
	const jsonRecreateIndexes = alters.filter((it) => {
		if (it.entityType !== "indexes") return false;
		return ddl2.indexes.hasDiff(it);
	}).filter((idx) => {
		const forWhere = !!idx.where && (idx.where.from !== null && idx.where.to !== null ? mode !== "push" : true);
		const forColumns = !!idx.columns && (idx.columns.from.length === idx.columns.to.length ? mode !== "push" : true);
		return idx.isUnique || idx.method || forColumns || forWhere;
	}).map((x) => {
		return prepareStatement("recreate_index", { diff: x });
	});
	const jsonDropTables = deletedTables.map((it) => {
		const oldSchema = renamedSchemas.find((x) => x.to.name === it.schema);
		const key = oldSchema ? `"${oldSchema.from.name}"."${it.name}"` : `"${it.schema}"."${it.name}"`;
		return prepareStatement("drop_table", {
			table: tableFromDDL(it, ddl2),
			key
		});
	});
	const jsonRenameTables = renamedTables.map((it) => prepareStatement("rename_table", {
		schema: it.from.schema,
		from: it.from.name,
		to: it.to.name
	}));
	const jsonRenameColumnsStatements = columnRenames.map((it) => prepareStatement("rename_column", it));
	const jsonDropColumnsStatemets = columnsToDelete.filter(tablesFilter("deleted")).map((it) => prepareStatement("drop_column", { column: it }));
	const jsonAddColumnsStatemets = columnsToCreate.filter(tablesFilter("created")).map((it) => prepareStatement("add_column", { column: it }));
	const columnAlters = alters.filter((it) => it.entityType === "columns").filter((it) => {
		if (it.type && it.type.from.replace(",0)", ")") === it.type.to) delete it.type;
		if (!it.type && it.default && defaultsCommutative(it.default, it.$right.type, it.$right.dimensions, Boolean(it.$right.typeSchema))) delete it.default;
		if (!it.type && it.typeSchema && (it.typeSchema.from === null || it.typeSchema.to === null)) delete it.typeSchema;
		return ddl2.columns.hasDiff(it);
	});
	const columnsToRecreate = columnAlters.filter((it) => it.generated).filter((it) => {
		return !(it.generated?.to && it.generated.from && mode === "push");
	});
	const jsonRecreateColumns = columnsToRecreate.map((it) => prepareStatement("recreate_column", { diff: it }));
	const jsonRenamePrimaryKey = pksRenames.map((it) => {
		return prepareStatement("rename_constraint", {
			schema: it.to.schema,
			table: it.to.table,
			from: it.from.name,
			to: it.to.name
		});
	});
	const jsonSetTableSchemas = movedTables.map((it) => prepareStatement("move_table", {
		name: it.to.name,
		from: it.from.schema,
		to: it.to.schema
	}));
	const jsonCreatedCheckConstraints = checkCreates.filter(tablesFilter("created")).map((it) => prepareStatement("add_check", { check: it }));
	const jsonDropCheckConstraints = checkDeletes.filter(tablesFilter("deleted")).map((it) => prepareStatement("drop_check", { check: it }));
	const jsonRenameChecks = checkRenames.map((it) => prepareStatement("rename_constraint", {
		schema: it.to.schema,
		table: it.to.table,
		from: it.from.name,
		to: it.to.name
	}));
	const alteredChecks = alters.filter((it) => it.entityType === "checks");
	const jsonAlteredPKs = alters.filter((it) => it.entityType === "pks").filter((it) => {
		return !!it.columns;
	}).map((it) => prepareStatement("alter_pk", {
		diff: it,
		pk: it.$right
	}));
	const jsonRecreatePk = pksCreates.flatMap((created) => {
		const matchingDeleted = pksDeletes.find((deleted) => created.schema === deleted.schema && created.table === deleted.table);
		return matchingDeleted ? [prepareStatement("recreate_pk", {
			left: matchingDeleted,
			right: created
		})] : [];
	});
	const pksRecreatedFilter = () => {
		return (it) => {
			return !jsonRecreatePk.some((t) => t.left.schema === it.schema && t.left.table === it.table || t.right.schema === it.schema && t.right.table === it.table);
		};
	};
	const jsonAddPrimaryKeys = pksCreates.filter(tablesFilter("created")).filter(pksRecreatedFilter()).map((it) => prepareStatement("add_pk", { pk: it }));
	const jsonDropPrimaryKeys = pksDeletes.filter(tablesFilter("deleted")).filter(pksRecreatedFilter()).map((it) => prepareStatement("drop_pk", { pk: it }));
	const fksOfRecreatedColumns = ddl2.fks.list().filter((fk) => columnsToRecreate.some((it) => it.schema === fk.schema && it.table === fk.table && fk.columns.includes(it.name)));
	const isSameFk = (a, b) => a.schema === b.schema && a.table === b.table && a.name === b.name;
	const jsonRecreateFKs = alters.filter((it) => it.entityType === "fks").filter((x) => {
		if (x.nameExplicit) delete x.nameExplicit;
		return ddl2.fks.hasDiff(x);
	}).filter((it) => !fksOfRecreatedColumns.some((fk) => isSameFk(fk, it.$right))).map((it) => prepareStatement("recreate_fk", {
		fk: it.$right,
		diff: it
	}));
	const jsonCreateFKs = [...fksCreates, ...fksOfRecreatedColumns.filter((fk) => !fksCreates.some((created) => isSameFk(created, fk)))].map((it) => prepareStatement("create_fk", { fk: it }));
	const jsonDropFks = fksDeletes.filter((fk) => {
		const fromDeletedTable = deletedTables.some((x) => x.schema === fk.schema && x.name === fk.table);
		const toDeletedTable = !(fk.schema === fk.schemaTo && fk.table === fk.tableTo) && deletedTables.some((x) => x.schema === fk.schemaTo && x.name === fk.tableTo);
		if (fromDeletedTable && !toDeletedTable) return false;
		return true;
	}).map((it) => prepareStatement("drop_fk", { fk: it }));
	const jsonRenameFks = fksRenames.map((it) => prepareStatement("rename_constraint", {
		schema: it.to.schema,
		table: it.to.table,
		from: it.from.name,
		to: it.to.name
	}));
	const jsonAlterCheckConstraints = alteredChecks.filter((it) => it.value && mode !== "push").map((it) => prepareStatement("alter_check", {
		check: it.$right,
		diff: it
	}));
	const jsonCreatePoliciesStatements = policyCreates.map((it) => prepareStatement("create_policy", { policy: it }));
	const jsonDropPoliciesStatements = policyDeletes.map((it) => prepareStatement("drop_policy", { policy: it }));
	const jsonRenamePoliciesStatements = policyRenames.map((it) => prepareStatement("rename_policy", it));
	const jsonAlterOrRecreatePoliciesStatements = alters.filter((it) => it.entityType === "policies").filter((it) => {
		return it.as || it.for || it.roles || !((it.using || it.withCheck) && mode === "push");
	}).map((it) => {
		const to = ddl2.policies.one({
			schema: it.schema,
			table: it.table,
			name: it.name
		});
		if (it.for || it.as) return prepareStatement("recreate_policy", {
			policy: to,
			diff: it
		});
		else return prepareStatement("alter_policy", {
			diff: it,
			policy: to
		});
	});
	const rlsAlters = alters.filter((it) => it.entityType === "tables").filter((it) => it.isRlsEnabled);
	const jsonAlterRlsStatements = rlsAlters.map((it) => prepareStatement("alter_rls", {
		schema: it.schema,
		name: it.name,
		isRlsEnabled: it.isRlsEnabled?.to || false
	}));
	for (const it of policyDeletes) {
		if (rlsAlters.some((alter) => alter.schema === it.schema && alter.name === it.table)) continue;
		const had = ddl1.policies.list({
			schema: it.schema,
			table: it.table
		}).length;
		const has = ddl2.policies.list({
			schema: it.schema,
			table: it.table
		}).length;
		const prevTable = ddl1.tables.one({
			schema: it.schema,
			name: it.table
		});
		if (ddl2.tables.one({
			schema: it.schema,
			name: it.table
		}) !== null && had > 0 && has === 0 && prevTable && prevTable.isRlsEnabled === false && !jsonAlterRlsStatements.some((st) => st.schema === it.schema && st.name === it.table)) jsonAlterRlsStatements.push(prepareStatement("alter_rls", {
			schema: it.schema,
			name: it.table,
			isRlsEnabled: false
		}));
	}
	for (const it of policyCreates) {
		if (rlsAlters.some((alter) => alter.schema === it.schema && alter.name === it.table)) continue;
		if (createdTables.some((t) => t.schema === it.schema && t.name === it.table)) continue;
		if (jsonAlterRlsStatements.some((st) => st.schema === it.schema && st.name === it.table)) continue;
		const had = ddl1.policies.list({
			schema: it.schema,
			table: it.table
		}).length;
		const has = ddl2.policies.list({
			schema: it.schema,
			table: it.table
		}).length;
		const table = ddl2.tables.one({
			schema: it.schema,
			name: it.table
		});
		if (table !== null && had === 0 && has > 0 && !table.isRlsEnabled) jsonAlterRlsStatements.push(prepareStatement("alter_rls", {
			schema: it.schema,
			name: it.table,
			isRlsEnabled: true
		}));
	}
	alters.filter((it) => it.entityType === "policies").map((it) => prepareStatement("alter_policy", {
		diff: it,
		policy: it.$right
	}));
	const jsonCreateEnums = createdEnums.map((it) => prepareStatement("create_enum", { enum: it }));
	const jsonDropEnums = deletedEnums.map((it) => prepareStatement("drop_enum", { enum: it }));
	const jsonMoveEnums = movedEnums.map((it) => prepareStatement("move_enum", it));
	const jsonRenameEnums = renamedEnums.map((it) => prepareStatement("rename_enum", {
		schema: it.to.schema,
		from: it.from.name,
		to: it.to.name
	}));
	const enumsAlters = alters.filter((it) => it.entityType === "enums");
	const recreateEnums = [];
	const jsonAlterEnums = [];
	for (const alter of enumsAlters) {
		const values = alter.values;
		const res = diffStringArrays(values.from, values.to);
		const e = {
			...alter,
			values: values.to
		};
		if (res.some((it) => it.type === "removed")) {
			const columns = ddl1.columns.list({
				typeSchema: alter.schema,
				type: alter.name
			}).map((it) => {
				const def = {
					right: ddl2.columns.one({
						schema: it.schema,
						table: it.table,
						name: it.name
					}).default,
					left: it.default
				};
				return {
					...it,
					default: def
				};
			});
			recreateEnums.push(prepareStatement("recreate_enum", {
				to: e.$right,
				columns,
				from: e.$left
			}));
		} else jsonAlterEnums.push(prepareStatement("alter_enum", {
			diff: res,
			to: e.$left,
			from: e.$right
		}));
	}
	const jsonAlterAddNotNull = [];
	const jsonAlterDropNotNull = [];
	const jsonAlterColumns = [];
	const filteredColumnAlters = columnAlters.filter((it) => !it.generated).filter((it) => {
		if (it.default && recreateEnums.some((x) => x.columns.some((c) => it.schema === c.schema && it.table === c.table && it.name === c.name))) delete it.default;
		if (it.type && typesCommutative(it.type.from, it.type.to)) delete it.type;
		if (it.notNull && it.notNull.to && (it.$right.generated || it.$right.identity)) delete it.notNull;
		if (it.notNull && it.notNull.to && it.identity?.to) delete it.notNull;
		return ddl2.columns.hasDiff(it);
	});
	for (const it of filteredColumnAlters) {
		if (it.notNull) {
			if (it.notNull.from) jsonAlterDropNotNull.push(prepareStatement("alter_drop_column_not_null", {
				table: it.table,
				schema: it.schema,
				column: it.name
			}));
			else jsonAlterAddNotNull.push(prepareStatement("alter_add_column_not_null", {
				table: it.table,
				schema: it.schema,
				column: it.name
			}));
		}
		const column = it.$right;
		jsonAlterColumns.push(prepareStatement("alter_column", {
			diff: it,
			isEnum: ddl2.enums.one({
				schema: column.typeSchema ?? "public",
				name: column.type
			}) !== null,
			wasEnum: !!(it.type || it.typeSchema || it.dimensions) && ddl1.enums.one({
				schema: it.$left.typeSchema ?? "public",
				name: it.$left.type
			}) !== null,
			to: column
		}));
	}
	const createSequences = createdSequences.map((it) => prepareStatement("create_sequence", { sequence: it }));
	const dropSequences = deletedSequences.map((it) => prepareStatement("drop_sequence", { sequence: it }));
	const moveSequences = movedSequences.map((it) => prepareStatement("move_sequence", {
		from: it.from,
		to: {
			...it.to,
			name: it.from.name
		}
	}));
	const renameSequences = renamedSequences.map((it) => prepareStatement("rename_sequence", {
		from: {
			...it.from,
			schema: it.to.schema
		},
		to: it.to
	}));
	const jsonAlterSequences = alters.filter((it) => it.entityType === "sequences").map((it) => prepareStatement("alter_sequence", {
		diff: it,
		sequence: it.$right
	}));
	const jsonCreateRoles = createdRoles.map((it) => prepareStatement("create_role", { role: it }));
	const jsonDropRoles = deletedRoles.map((it) => prepareStatement("drop_role", { role: it }));
	const jsonAlterRoles = alters.filter((it) => it.entityType === "roles").map((it) => prepareStatement("alter_role", {
		diff: it,
		role: it.$right
	}));
	const createSchemas = createdSchemas.map((it) => prepareStatement("create_schema", it));
	const dropSchemas = deletedSchemas.map((it) => prepareStatement("drop_schema", it));
	const renameSchemas = renamedSchemas.map((it) => prepareStatement("rename_schema", it));
	const createTables = createdTables.map((it) => prepareStatement("create_table", { table: tableFromDDL(it, ddl2) }));
	const jsonDropViews = deletedViews.map((it) => prepareStatement("drop_view", {
		view: it,
		cause: null
	}));
	const readsRenamedTable = (view) => orMovedTables.some(({ to }) => {
		return (to.schema === "public" ? [`"${to.name}"`, `"public"."${to.name}"`] : [`"${to.schema}"."${to.name}"`]).some((name) => {
			const parts = view.definition?.split(name) ?? [];
			return parts.slice(0, -1).some((before, idx) => /\b(from|join)\s+$/i.test(before) && !parts[idx + 1].startsWith("."));
		});
	});
	const viewsAlters = alters.filter((it) => {
		if (it.entityType !== "views") return false;
		if (mode === "push" && it.definition && !readsRenamedTable(it.$right)) delete it.definition;
		if (mode === "push" && it.withNoData) delete it.withNoData;
		return ddl2.views.hasDiff(it);
	}).map((it) => ({
		diff: it,
		view: it.$right
	}));
	const createViews = [];
	for (const { view: it } of viewsAlters) {
		const viewRename = renamedOrMovedViews.find((r) => r.to.schema === it.schema && r.to.name === it.name);
		const viewSchema = viewRename ? viewRename.from.schema : it.schema;
		const schemaRename = renamedSchemas.find((r) => r.to.name === viewSchema);
		const schema = schemaRename ? schemaRename.from.name : viewSchema;
		const name = viewRename ? viewRename.from.name : it.name;
		const from = ddl1Copy.views.one({
			schema,
			name
		});
		if (!from) throw new Error(`
				Missing view in original ddl:
				${it.schema}:${it.name}
				${schema}:${name}
				`);
		jsonDropViews.push(prepareStatement("drop_view", {
			view: from,
			cause: it
		}));
		createViews.push(prepareStatement("create_view", { view: it }));
	}
	createViews.push(...createdViews.map((it) => prepareStatement("create_view", { view: it })));
	const recreatedTargets = new Set(viewsAlters.map(({ view }) => `${view.schema}:${view.name}`));
	const jsonRenameViews = renamedViews.filter(({ to }) => !recreatedTargets.has(`${to.schema}:${to.name}`)).map((rename) => prepareStatement("rename_view", rename));
	const jsonMoveViews = movedViews.filter(({ to }) => !recreatedTargets.has(`${to.schema}:${to.name}`)).map((it) => prepareStatement("move_view", {
		fromSchema: it.from.schema,
		toSchema: it.to.schema,
		view: it.to
	}));
	jsonStatements.push(...createSchemas);
	jsonStatements.push(...renameSchemas);
	jsonStatements.push(...jsonCreateEnums);
	jsonStatements.push(...jsonMoveEnums);
	jsonStatements.push(...jsonRenameEnums);
	jsonStatements.push(...jsonAlterEnums);
	jsonStatements.push(...createSequences);
	jsonStatements.push(...moveSequences);
	jsonStatements.push(...renameSequences);
	jsonStatements.push(...jsonAlterSequences);
	jsonStatements.push(...jsonCreateRoles);
	jsonStatements.push(...jsonAlterRoles);
	jsonStatements.push(...createTables);
	jsonStatements.push(...jsonDropViews);
	jsonStatements.push(...jsonRenameViews);
	jsonStatements.push(...jsonMoveViews);
	jsonStatements.push(...jsonRenameTables);
	jsonStatements.push(...jsonSetTableSchemas);
	jsonStatements.push(...jsonAlterRlsStatements);
	jsonStatements.push(...jsonDropFks);
	jsonStatements.push(...jsonDropPoliciesStatements);
	jsonStatements.push(...jsonDropTables);
	jsonStatements.push(...jsonRenameColumnsStatements);
	jsonStatements.push(...jsonDropCheckConstraints);
	const waitsForFreedName = (it) => [
		...jsonRenameIndexes,
		...jsonRenamePrimaryKey,
		...jsonRenameFks
	].some((st) => st.schema === it.schema && st.table === it.table && st.from === it.to) || jsonDropIndexes.some((st) => st.index.schema === it.schema && st.index.table === it.table && st.index.name === it.to);
	jsonStatements.push(...jsonRenameChecks.filter((it) => !waitsForFreedName(it)));
	jsonStatements.push(...jsonRenameIndexes);
	jsonStatements.push(...jsonDropIndexes);
	jsonStatements.push(...jsonRecreateIndexes);
	jsonStatements.push(...jsonDropPrimaryKeys);
	jsonStatements.push(...jsonRenamePrimaryKey);
	jsonStatements.push(...jsonRenameFks);
	jsonStatements.push(...jsonRenameChecks.filter(waitsForFreedName));
	jsonStatements.push(...jsonAddColumnsStatemets);
	jsonStatements.push(...jsonRecreateColumns);
	jsonStatements.push(...recreateEnums);
	jsonStatements.push(...jsonAlterAddNotNull);
	jsonStatements.push(...jsonAlterColumns);
	jsonStatements.push(...jsonAddPrimaryKeys);
	jsonStatements.push(...jsonAlteredPKs);
	jsonStatements.push(...jsonRecreatePk);
	jsonStatements.push(...jsonAlterDropNotNull);
	jsonStatements.push(...jsonCreateFKs);
	jsonStatements.push(...jsonRecreateFKs);
	jsonStatements.push(...jsonCreateIndexes);
	jsonStatements.push(...jsonDropColumnsStatemets);
	jsonStatements.push(...jsonCreatedCheckConstraints);
	jsonStatements.push(...jsonAlterCheckConstraints);
	jsonStatements.push(...sortCreateViews(createViews, $metadata?.viewDependencies));
	jsonStatements.push(...jsonRenamePoliciesStatements);
	jsonStatements.push(...jsonCreatePoliciesStatements);
	jsonStatements.push(...jsonAlterOrRecreatePoliciesStatements);
	jsonStatements.push(...jsonDropRoles);
	jsonStatements.push(...jsonDropEnums);
	jsonStatements.push(...dropSequences);
	jsonStatements.push(...dropSchemas);
	const { groupedStatements, sqlStatements } = fromJson(jsonStatements);
	return {
		statements: jsonStatements,
		sqlStatements,
		groupedStatements,
		renames: prepareMigrationRenames([
			...renameSchemas,
			...renamedEnums,
			...orMovedTables,
			...columnRenames,
			...checkRenames,
			...indexesRenames,
			...pksRenames,
			...fksRenames,
			...policyRenames,
			...renamedOrMovedViews,
			...renamedOrMovedSequences
		])
	};
};
//#endregion
export { ddlDiffDry as n, ddlDiff as t };
