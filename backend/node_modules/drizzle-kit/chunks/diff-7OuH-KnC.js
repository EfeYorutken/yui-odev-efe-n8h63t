
import { E as prepareMigrationRenames, N as trimChar } from "./grammar-B3vKKcPp.js";
import { r as diff } from "./dialect-DzNtZVGv.js";
import { m as typesCommutative, r as fullTableFromDDL, t as createDDL } from "./ddl-Bt9weAUG.js";
import { a as groupDiffs, c as sortCreateViews, s as preserveEntityNames } from "./utils-DtR2nTSx.js";
import { t as mockResolver } from "./mocks-BQyexv60.js";
//#region src/dialects/mssql/convertor.ts
const convertor = (type, convertor) => {
	return {
		type,
		can: (st) => {
			return st.type === type;
		},
		convert: convertor
	};
};
const createTable = convertor("create_table", (st) => {
	const { name, schema, columns, pk, checks, uniques, defaults } = st.table;
	let statement = "";
	const key = schema !== "dbo" ? `[${schema}].[${name}]` : `[${name}]`;
	statement += `CREATE TABLE ${key} (\n`;
	for (let i = 0; i < columns.length; i++) {
		const column = columns[i];
		const isPK = pk && pk.columns.includes(column.name);
		const identity = column.identity;
		const identityStatement = identity ? ` IDENTITY(${identity.seed}, ${identity.increment})` : "";
		const notNullStatement = isPK ? "" : column.notNull && !column.identity && !column.generated ? " NOT NULL" : "";
		const hasDefault = defaults.find((it) => it.table === column.table && it.column === column.name && it.schema === column.schema);
		const defaultStatement = !hasDefault ? "" : ` CONSTRAINT [${hasDefault.name}] DEFAULT ${hasDefault.default}`;
		const generatedType = column.generated?.type.toUpperCase() === "VIRTUAL" ? "" : column.generated?.type.toUpperCase();
		const generatedStatement = column.generated ? ` AS (${column.generated?.as})${" " + generatedType}` : "";
		statement += `	[${column.name}] ${generatedStatement ? "" : column.type}${identityStatement}${generatedStatement}${notNullStatement}${defaultStatement}`;
		statement += i === columns.length - 1 ? "" : ",\n";
	}
	if (pk) {
		statement += ",\n";
		statement += `\tCONSTRAINT [${pk.name}] PRIMARY KEY([${pk.columns.join(`],[`)}])`;
	}
	for (const unique of uniques) {
		statement += ",\n";
		const uniqueString = unique.columns.join("],[");
		statement += `\tCONSTRAINT [${unique.name}] UNIQUE([${uniqueString}])`;
	}
	for (const check of checks) {
		statement += ",\n";
		statement += `\tCONSTRAINT [${check.name}] CHECK (${check.value})`;
	}
	statement += `\n);`;
	statement += `\n`;
	return statement;
});
const dropTable = convertor("drop_table", (st) => {
	const { table } = st;
	return `DROP TABLE ${table.schema !== "dbo" ? `[${table.schema}].[${table.name}]` : `[${table.name}]`};`;
});
const renameTable = convertor("rename_table", (st) => {
	const { from, schema, to } = st;
	return `EXEC sp_rename '${schema !== "dbo" ? `${schema}.${from}` : `${from}`}', [${to}];`;
});
const addColumn = convertor("add_column", (st) => {
	const { column, defaults } = st;
	const { name, notNull, table, generated, identity, schema } = column;
	const notNullStatement = notNull && !column.generated && !column.identity ? " NOT NULL" : "";
	const identityStatement = identity ? ` IDENTITY(${identity.seed}, ${identity.increment})` : "";
	const generatedType = column.generated?.type.toUpperCase() === "VIRTUAL" ? "" : column.generated?.type.toUpperCase();
	const generatedStatement = generated ? ` AS (${generated?.as})${generatedType ? " " + generatedType : ""}` : "";
	const hasDefault = defaults.find((it) => it.table === column.table && it.column === column.name && it.schema === column.schema);
	const defaultStatement = !hasDefault ? "" : ` CONSTRAINT [${hasDefault.name}] DEFAULT ${hasDefault.default}`;
	let statement = `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} ADD [${name}]`;
	if (!generated) statement += ` ${column.type}`;
	statement += `${identityStatement}${generatedStatement}${notNullStatement}${defaultStatement};`;
	return statement;
});
const dropColumn = convertor("drop_column", (st) => {
	const { column } = st;
	return `ALTER TABLE ${column.schema !== "dbo" ? `[${column.schema}].[${column.table}]` : `[${column.table}]`} DROP COLUMN [${st.column.name}];`;
});
const renameColumn = convertor("rename_column", (st) => {
	const { table: tableFrom, name: columnFrom, schema } = st.from;
	const key = schema !== "dbo" ? `${schema}.${tableFrom}.${columnFrom}` : `${tableFrom}.${columnFrom}`;
	const { name: columnTo } = st.to;
	return `EXEC sp_rename '${key}', [${columnTo}], 'COLUMN';`;
});
const alterColumn = convertor("alter_column", (st) => {
	const { diff } = st;
	const column = diff.$right;
	const notNullStatement = `${column.notNull ? " NOT NULL" : ""}`;
	return `ALTER TABLE ${column.schema !== "dbo" ? `[${column.schema}].[${column.table}]` : `[${column.table}]`} ALTER COLUMN [${column.name}] ${column.type}${notNullStatement};`;
});
const recreateColumn = convertor("recreate_column", (st) => {
	return [dropColumn.convert({ column: st.diff.$left }), addColumn.convert({
		column: st.diff.$right,
		defaults: [],
		isPK: false
	})];
});
const recreateIdentityColumn = convertor("recreate_identity_column", (st) => {
	const { column, constraintsToCreate, constraintsToDelete } = st;
	const shouldTransferData = column.identity?.from && Boolean(!column.identity.to);
	const statements = [];
	for (const toDelete of constraintsToDelete) {
		if (toDelete.entityType === "fks") statements.push(dropForeignKey.convert({ fk: toDelete }));
		if (toDelete.entityType === "checks") statements.push(dropCheck.convert({ check: toDelete }));
		if (toDelete.entityType === "defaults") statements.push(dropDefault.convert({ default: toDelete }));
		if (toDelete.entityType === "pks") statements.push(dropPK.convert({ pk: toDelete }));
		if (toDelete.entityType === "indexes") statements.push(dropIndex.convert({ index: toDelete }));
		if (toDelete.entityType === "uniques") statements.push(dropUnique.convert({ unique: toDelete }));
	}
	const renamedColumnName = `__old_${column.name}`;
	statements.push(renameColumn.convert({
		from: {
			table: column.table,
			name: column.name,
			schema: column.schema
		},
		to: { name: renamedColumnName }
	}));
	const defaultsToCreate = constraintsToCreate.filter((it) => it.entityType === "defaults");
	statements.push(addColumn.convert({
		column: column.$right,
		defaults: defaultsToCreate,
		isPK: false
	}));
	if (shouldTransferData) statements.push(`INSERT INTO [${column.table}] ([${column.name}]) SELECT [${renamedColumnName}] FROM [${column.table}];`);
	statements.push(dropColumn.convert({ column: {
		name: renamedColumnName,
		schema: column.schema,
		table: column.table
	} }));
	for (const toCreate of constraintsToCreate) {
		if (toCreate.entityType === "checks") statements.push(addCheck.convert({ check: toCreate }));
		if (toCreate.entityType === "fks") statements.push(createFK.convert({ fk: toCreate }));
		if (toCreate.entityType === "pks") statements.push(createPK.convert({ pk: toCreate }));
		if (toCreate.entityType === "indexes") statements.push(createIndex.convert({ index: toCreate }));
		if (toCreate.entityType === "uniques") statements.push(addUnique.convert({ unique: toCreate }));
	}
	return statements;
});
const createIndex = convertor("create_index", (st) => {
	const { name, table, columns, isUnique, where, schema } = st.index;
	const indexPart = isUnique ? "UNIQUE INDEX" : "INDEX";
	const uniqueString = `${columns.map((it) => {
		return it.isExpression ? it.value : `[${it.value}]`;
	})}`;
	const whereClause = where ? ` WHERE ${where}` : "";
	return `CREATE ${indexPart} [${name}] ON ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} (${uniqueString})${whereClause};`;
});
const dropIndex = convertor("drop_index", (st) => {
	const { schema, name, table } = st.index;
	return `DROP INDEX [${name}] ON ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`};`;
});
const createFK = convertor("create_fk", (st) => {
	const { name, table, columns, tableTo, columnsTo, onDelete, onUpdate, schema, schemaTo } = st.fk;
	const onDeleteStatement = onDelete !== "NO ACTION" ? ` ON DELETE ${onDelete}` : "";
	const onUpdateStatement = onUpdate !== "NO ACTION" ? ` ON UPDATE ${onUpdate}` : "";
	const fromColumnsString = columns.map((it) => `[${it}]`).join(",");
	const toColumnsString = columnsTo.map((it) => `[${it}]`).join(",");
	return `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} ADD CONSTRAINT [${name}] FOREIGN KEY (${fromColumnsString}) REFERENCES ${schemaTo !== "dbo" ? `[${schemaTo}].[${tableTo}]` : `[${tableTo}]`}(${toColumnsString})${onDeleteStatement}${onUpdateStatement};`;
});
const createPK = convertor("create_pk", (st) => {
	const { name, schema, table, columns } = st.pk;
	return `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} ADD CONSTRAINT [${name}] PRIMARY KEY ([${columns.join("],[")}]);`;
});
const renamePk = convertor("rename_pk", (st) => {
	const { name: nameFrom, schema: schemaFrom } = st.from;
	const { name: nameTo } = st.to;
	return `EXEC sp_rename '${schemaFrom !== "dbo" ? `${schemaFrom}.${nameFrom}` : `${nameFrom}`}', [${nameTo}], 'OBJECT';`;
});
const renameCheck = convertor("rename_check", (st) => {
	const { name: nameFrom, schema: schemaFrom } = st.from;
	const { name: nameTo } = st.to;
	return `EXEC sp_rename '${schemaFrom !== "dbo" ? `${schemaFrom}.${nameFrom}` : `${nameFrom}`}', [${nameTo}], 'OBJECT';`;
});
const renameFk = convertor("rename_fk", (st) => {
	const { name: nameFrom, schema: schemaFrom } = st.from;
	const { name: nameTo } = st.to;
	return `EXEC sp_rename '${schemaFrom !== "dbo" ? `${schemaFrom}.${nameFrom}` : `${nameFrom}`}', [${nameTo}], 'OBJECT';`;
});
const renameIndex = convertor("rename_index", (st) => {
	const { name: nameFrom, schema: schemaFrom, table: tableFrom } = st.from;
	const { name: nameTo } = st.to;
	return `EXEC sp_rename '${schemaFrom !== "dbo" ? `${schemaFrom}.${tableFrom}.${nameFrom}` : `${tableFrom}.${nameFrom}`}', [${nameTo}], 'INDEX';`;
});
const renameUnique = convertor("rename_unique", (st) => {
	const { name: nameFrom, schema: schemaFrom } = st.from;
	const { name: nameTo } = st.to;
	return `EXEC sp_rename '${schemaFrom !== "dbo" ? `${schemaFrom}.${nameFrom}` : `${nameFrom}`}', [${nameTo}], 'OBJECT';`;
});
const createCheck = convertor("create_check", (st) => {
	const { name, schema, table, value } = st.check;
	return `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} ADD CONSTRAINT [${name}] CHECK (${value});`;
});
const dropConstraint = convertor("drop_constraint", (st) => {
	const { constraint, table, schema } = st;
	return `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} DROP CONSTRAINT [${constraint}];`;
});
const createView = convertor("create_view", (st) => {
	const { definition, name, checkOption, encryption, schemaBinding, viewMetadata, schema } = st.view;
	let statement = `CREATE `;
	const key = schema === "dbo" ? `[${name}]` : `[${schema}].[${name}]`;
	statement += `VIEW ${key}`;
	if (encryption || schemaBinding || viewMetadata) {
		const options = [];
		statement += `\nWITH`;
		if (encryption) options.push(`ENCRYPTION`);
		if (schemaBinding) options.push(`SCHEMABINDING`);
		if (viewMetadata) options.push(`VIEW_METADATA`);
		statement += ` ${options.join(", ")}`;
	}
	statement += ` AS ${definition}`;
	statement += checkOption ? `\nWITH CHECK OPTION` : "";
	statement += ";";
	return statement;
});
const dropView = convertor("drop_view", (st) => {
	const { schema, name } = st.view;
	return `DROP VIEW ${schema === "dbo" ? `[${name}]` : `[${schema}].[${name}]`};`;
});
const renameView = convertor("rename_view", (st) => {
	const { schema, name } = st.from;
	return `EXEC sp_rename '${schema === "dbo" ? `${name}` : `${schema}.${name}`}', [${st.to.name}];`;
});
const alterView = convertor("alter_view", (st) => {
	const { definition, name, checkOption, encryption, schemaBinding, viewMetadata, schema } = st.view;
	let statement = `ALTER VIEW ${schema === "dbo" ? `[${name}]` : `[${schema}].[${name}]`}`;
	if (encryption || schemaBinding || viewMetadata) {
		const options = [];
		statement += `\nWITH`;
		if (encryption) options.push(`ENCRYPTION`);
		if (schemaBinding) options.push(`SCHEMABINDING`);
		if (viewMetadata) options.push(`VIEW_METADATA`);
		statement += ` ${options.join(", ")}`;
	}
	statement += ` AS ${definition}`;
	statement += checkOption ? `\nWITH CHECK OPTION` : "";
	statement += ";";
	return statement;
});
const createSchema = convertor("create_schema", (st) => {
	return `CREATE SCHEMA [${st.name}];\n`;
});
const dropSchema = convertor("drop_schema", (st) => {
	return `DROP SCHEMA [${st.name}];\n`;
});
const renameSchema = convertor("rename_schema", (_st) => {
	return `/**
 * ⚠️ Renaming schemas is not supported in SQL Server (MSSQL),
 * and therefore is not supported in Drizzle ORM at this time
 * 
 * SQL Server does not provide a built-in command to rename a schema directly.
 * Workarounds involve creating a new schema and migrating objects manually
 */`;
});
const moveTable = convertor("move_table", (st) => {
	const { from, name, to } = st;
	return `ALTER SCHEMA [${to}] TRANSFER [${from}].[${name}];\n`;
});
const moveView = convertor("move_view", (st) => {
	const { fromSchema, toSchema, view } = st;
	return `ALTER SCHEMA [${toSchema}] TRANSFER ${fromSchema === "dbo" ? `[${view.name}]` : `[${fromSchema}].[${view.name}]`};`;
});
const addUnique = convertor("add_unique", (st) => {
	const { unique } = st;
	return `ALTER TABLE ${unique.schema !== "dbo" ? `[${unique.schema}].[${unique.table}]` : `[${unique.table}]`} ADD CONSTRAINT [${unique.name}] UNIQUE([${unique.columns.join("],[")}]);`;
});
const dropPK = convertor("drop_pk", (st) => {
	const pk = st.pk;
	return `ALTER TABLE ${pk.schema !== "dbo" ? `[${pk.schema}].[${pk.table}]` : `[${pk.table}]`} DROP CONSTRAINT [${pk.name}];`;
});
const addCheck = convertor("add_check", (st) => {
	const { check } = st;
	return `ALTER TABLE ${check.schema !== "dbo" ? `[${check.schema}].[${check.table}]` : `[${check.table}]`} ADD CONSTRAINT [${check.name}] CHECK (${check.value});`;
});
const dropCheck = convertor("drop_check", (st) => {
	const { check } = st;
	return `ALTER TABLE ${check.schema !== "dbo" ? `[${check.schema}].[${check.table}]` : `[${check.table}]`} DROP CONSTRAINT [${check.name}];`;
});
const dropUnique = convertor("drop_unique", (st) => {
	const { unique } = st;
	return `ALTER TABLE ${unique.schema !== "dbo" ? `[${unique.schema}].[${unique.table}]` : `[${unique.table}]`} DROP CONSTRAINT [${unique.name}];`;
});
const dropForeignKey = convertor("drop_fk", (st) => {
	const { schema, table, name } = st.fk;
	return `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} DROP CONSTRAINT [${name}];\n`;
});
const addDefault = convertor("create_default", (st) => {
	const { schema, table, name, default: tableDefault, column } = st.default;
	return `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} ADD CONSTRAINT [${name}] DEFAULT ${tableDefault} FOR [${column}];`;
});
const dropDefault = convertor("drop_default", (st) => {
	const { schema, table, name } = st.default;
	return `ALTER TABLE ${schema !== "dbo" ? `[${schema}].[${table}]` : `[${table}]`} DROP CONSTRAINT [${name}];`;
});
const convertors = [
	createTable,
	dropTable,
	renameTable,
	addColumn,
	dropColumn,
	renameColumn,
	alterColumn,
	recreateColumn,
	recreateIdentityColumn,
	createIndex,
	dropIndex,
	createFK,
	createPK,
	dropPK,
	createCheck,
	dropConstraint,
	createView,
	dropView,
	renameView,
	alterView,
	createSchema,
	dropSchema,
	moveTable,
	moveView,
	addCheck,
	dropCheck,
	renameSchema,
	addUnique,
	renamePk,
	renameCheck,
	renameFk,
	renameIndex,
	dropUnique,
	dropForeignKey,
	renameUnique,
	addDefault,
	dropDefault,
	convertor("recreate_default", (st) => {
		const { from, to } = st;
		return [dropDefault.convert({ default: from }), addDefault.convert({ default: to })];
	})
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
//#region src/dialects/mssql/statements.ts
const prepareStatement = (type, args) => {
	return {
		type,
		...args
	};
};
//#endregion
//#region src/dialects/mssql/diff.ts
const ddlDiffDry = async (ddlFrom, ddlTo, mode, $metadata) => {
	const mocks = /* @__PURE__ */ new Set();
	return ddlDiff(ddlFrom, ddlTo, mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mockResolver(mocks), mode, $metadata);
};
const ddlDiff = async (ddl1, ddl2, schemasResolver, tablesResolver, columnsResolver, viewsResolver, uniquesResolver, indexesResolver, checksResolver, pksResolver, fksResolver, defaultsResolver, mode, $metadata) => {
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
	const createSchemas = createdSchemas.map((it) => prepareStatement("create_schema", it));
	const dropSchemas = deletedSchemas.map((it) => prepareStatement("drop_schema", it));
	const renameSchemas = renamedSchemas.map((it) => prepareStatement("rename_schema", it));
	const tablesDiff = diff(ddl1, ddl2, "tables");
	const { created: createdTables, deleted: deletedTables, renamedOrMoved: orMovedTables } = await tablesResolver({
		created: tablesDiff.filter((it) => it.$diffType === "create"),
		deleted: tablesDiff.filter((it) => it.$diffType === "drop")
	});
	const renamedTables = orMovedTables.filter((it) => it.from.name !== it.to.name);
	const movedTables = orMovedTables.filter((it) => it.from.schema !== it.to.schema);
	const pksRenames = [];
	const uniqueRenames = [];
	const fksRenames = [];
	const checkRenames = [];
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
	preserveEntityNames(ddl1.uniques, ddl2.uniques, mode);
	preserveEntityNames(ddl1.fks, ddl2.fks, mode);
	preserveEntityNames(ddl1.pks, ddl2.pks, mode);
	preserveEntityNames(ddl1.defaults, ddl2.defaults, mode);
	const uniquesDiff = diff(ddl1, ddl2, "uniques");
	const groupedUniquesDiff = groupDiffs(uniquesDiff);
	const uniqueCreates = [];
	const uniqueDeletes = [];
	for (const entry of groupedUniquesDiff) {
		const { renamedOrMoved: renamed, created, deleted } = await uniquesResolver({
			created: entry.inserted,
			deleted: entry.deleted
		});
		uniqueCreates.push(...created);
		uniqueDeletes.push(...deleted);
		uniqueRenames.push(...renamed);
	}
	for (const rename of uniqueRenames) ddl1.uniques.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema
		}
	});
	const diffChecks = diff(ddl1, ddl2, "checks");
	const groupedChecksDiff = groupDiffs(diffChecks);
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
			schema: rename.from.schema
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
	for (const rename of indexesRenames) ddl1.indexes.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema
		}
	});
	const diffPKs = diff(ddl1, ddl2, "pks");
	const groupedPKsDiff = groupDiffs(diffPKs);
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
			schema: rename.from.schema
		}
	});
	const diffFKs = diff(ddl1, ddl2, "fks");
	const groupedFKsDiff = groupDiffs(diffFKs);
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
			schema: rename.from.schema
		}
	});
	const viewsDiff = diff(ddl1, ddl2, "views");
	const { created: createdViews, deleted: deletedViews, renamedOrMoved: renamedOrMovedViews } = await viewsResolver({
		created: viewsDiff.filter((it) => it.$diffType === "create"),
		deleted: viewsDiff.filter((it) => it.$diffType === "drop")
	});
	const renamedViews = renamedOrMovedViews.filter((it) => it.from.schema === it.to.schema);
	const movedViews = renamedOrMovedViews.filter((it) => it.from.schema !== it.to.schema);
	for (const rename of renamedViews) ddl1.views.update({
		set: {
			name: rename.to.name,
			schema: rename.to.schema
		},
		where: {
			name: rename.from.name,
			schema: rename.from.schema
		}
	});
	for (const move of movedViews) ddl1.views.update({
		set: { schema: move.to.schema },
		where: {
			name: move.from.name,
			schema: move.from.schema
		}
	});
	const diffDefaults = diff(ddl1, ddl2, "defaults");
	const defaultsCreates = diffDefaults.filter((it) => it.$diffType === "create").map((it) => ({
		...it,
		$diffType: void 0
	}));
	const defaultsDeletes = diffDefaults.filter((it) => it.$diffType === "drop").map((it) => ({
		...it,
		$diffType: void 0
	}));
	const alters = diff.alters(ddl1, ddl2);
	const jsonStatements = [];
	const tablesFilter = (type) => {
		return (it) => {
			if (type === "created") return !createdTables.some((t) => t.schema === it.schema && t.name === it.table);
			else return !deletedTables.some((t) => t.schema === it.schema && t.name === it.table);
		};
	};
	const columnsFilter = (_type) => {
		return (it) => {
			return !columnsToCreate.some((t) => t.schema === it.schema && t.table === it.table && t.name === it.column);
		};
	};
	const createTables = createdTables.map((it) => prepareStatement("create_table", { table: fullTableFromDDL(it, ddl2) }));
	const jsonDropTables = deletedTables.map((it) => prepareStatement("drop_table", { table: fullTableFromDDL(it, ddl2) }));
	const jsonRenameTables = renamedTables.map((it) => prepareStatement("rename_table", {
		schema: it.from.schema,
		from: it.from.name,
		to: it.to.name
	}));
	const jsonRenameColumnsStatements = columnRenames.map((it) => prepareStatement("rename_column", it));
	const jsonDropColumnsStatemets = columnsToDelete.filter(tablesFilter("deleted")).map((it) => prepareStatement("drop_column", { column: it }));
	const jsonAddColumnsStatemets = columnsToCreate.filter(tablesFilter("created")).map((it) => {
		const isPK = ddl2.pks.one({
			schema: it.schema,
			table: it.table,
			columns: { CONTAINS: it.name }
		}) !== null;
		return prepareStatement("add_column", {
			column: it,
			defaults: ddl2.defaults.list(),
			isPK
		});
	});
	const columnAlters = alters.filter((it) => it.entityType === "columns").filter((it) => Object.keys(it).length > 5);
	const jsonRecreateColumns = columnAlters.filter((it) => it.generated).filter((it) => {
		return !(mode === "push" && it.generated && it.generated.from && it.generated.to && it.generated.from.as !== it.generated.to.as && it.generated.from.type === it.generated.to.type);
	}).map((it) => prepareStatement("recreate_column", { diff: it }));
	const jsonAlterColumns = columnAlters.filter((it) => !it.generated && !it.identity).filter((it) => {
		if (it.notNull && (it.$right.generated || it.$right.identity)) delete it.notNull;
		if (it.type && typesCommutative(it.type.from, it.type.to, mode)) delete it.type;
		if ((it.$right.generated || it.$left.generated) && it.$right.type !== it.$left.type) delete it.type;
		return ddl2.columns.hasDiff(it);
	}).map((it) => {
		return prepareStatement("alter_column", { diff: it });
	});
	const jsonSetTableSchemas = movedTables.map((it) => prepareStatement("move_table", {
		name: it.to.name,
		from: it.from.schema,
		to: it.to.schema
	}));
	const jsonRecreateIdentityColumns = columnAlters.filter((it) => it.identity).map((column) => {
		const checksToCreate = ddl2.checks.list({
			schema: column.schema,
			table: column.table
		});
		const uniquesToCreate = ddl2.uniques.list({
			schema: column.schema,
			table: column.table,
			columns: { CONTAINS: column.name }
		});
		const pksToCreate = ddl2.pks.list({
			schema: column.schema,
			table: column.table,
			columns: { CONTAINS: column.name }
		});
		const defToCreate = ddl2.defaults.list({
			schema: column.schema,
			table: column.table,
			column: column.name
		});
		const fk1ToCreate = ddl2.fks.list({
			schema: column.schema,
			table: column.table,
			columns: { CONTAINS: column.name }
		});
		const fk2ToCreate = ddl2.fks.list({
			schemaTo: column.schema,
			tableTo: column.table,
			columnsTo: { CONTAINS: column.name }
		});
		const indexesToCreate = ddl2.indexes.list({
			schema: column.schema,
			table: column.table
		}).filter((index) => index.columns.some((x) => trimChar(trimChar(x.value, "["), "]") === column.name));
		const checksToDelete = ddl1.checks.list({
			schema: column.schema,
			table: column.table
		});
		const uniquesToDelete = ddl1.uniques.list({
			schema: column.schema,
			table: column.table,
			columns: { CONTAINS: column.name }
		});
		const pksToDelete = ddl1.pks.list({
			schema: column.schema,
			table: column.table,
			columns: { CONTAINS: column.name }
		});
		const defToDelete = ddl1.defaults.list({
			schema: column.schema,
			table: column.table,
			column: column.name
		});
		const fk1ToDelete = ddl1.fks.list({
			schema: column.schema,
			table: column.table,
			columns: { CONTAINS: column.name }
		});
		const fk2ToDelete = ddl1.fks.list({
			schemaTo: column.schema,
			tableTo: column.table,
			columnsTo: { CONTAINS: column.name }
		});
		const indexesToDelete = ddl1.indexes.list({
			schema: column.schema,
			table: column.table
		}).filter((index) => index.columns.some((x) => trimChar(trimChar(x.value, "["), "]") === column.name));
		return prepareStatement("recreate_identity_column", {
			column,
			constraintsToCreate: [
				...checksToCreate,
				...uniquesToCreate,
				...pksToCreate,
				...defToCreate,
				...fk1ToCreate,
				...fk2ToCreate,
				...indexesToCreate
			],
			constraintsToDelete: [
				...checksToDelete,
				...fk1ToDelete,
				...fk2ToDelete,
				...uniquesToDelete,
				...pksToDelete,
				...defToDelete,
				...indexesToDelete
			],
			defaults: ddl2.defaults.list()
		});
	});
	const checkIdentityFilter = (type) => {
		return (it) => {
			return !jsonRecreateIdentityColumns.some((column) => {
				return (type === "created" ? column.constraintsToCreate : column.constraintsToDelete).some((constraint) => constraint.entityType === "checks" && constraint.name === it.name && constraint.table === it.table && constraint.schema === it.schema);
			});
		};
	};
	const jsonCreatedCheckConstraints = checkCreates.filter(tablesFilter("created")).filter(checkIdentityFilter("created")).map((it) => prepareStatement("add_check", { check: it }));
	const jsonDeletedCheckConstraints = checkDeletes.filter(tablesFilter("deleted")).filter(checkIdentityFilter("deleted")).map((it) => prepareStatement("drop_check", { check: it }));
	const jsonRenamedCheckConstraints = checkRenames.map((it) => prepareStatement("rename_check", {
		from: it.from,
		to: it.to
	}));
	alters.filter((it) => it.entityType === "checks").filter((it) => {
		if (it.entityType !== "checks") return false;
		if (it.value && mode === "push") delete it.value;
		return ddl2.checks.hasDiff(it);
	}).filter(checkIdentityFilter("created")).filter(checkIdentityFilter("deleted")).forEach((it) => {
		jsonCreatedCheckConstraints.push(prepareStatement("add_check", { check: it.$right }));
		jsonDeletedCheckConstraints.push(prepareStatement("drop_check", { check: it.$left }));
	});
	const uniquesIdentityFilter = (type) => {
		return (it) => {
			return !jsonRecreateIdentityColumns.some((column) => {
				return (type === "created" ? column.constraintsToCreate : column.constraintsToDelete).some((constraint) => constraint.entityType === "uniques" && constraint.name === it.name && constraint.table === it.table && constraint.schema === it.schema);
			});
		};
	};
	const jsonAddedUniqueConstraints = uniqueCreates.filter(tablesFilter("created")).filter(uniquesIdentityFilter("created")).map((it) => prepareStatement("add_unique", { unique: it }));
	const jsonDeletedUniqueConstraints = uniqueDeletes.filter(tablesFilter("deleted")).filter(uniquesIdentityFilter("deleted")).map((it) => {
		return prepareStatement("drop_unique", { unique: it });
	});
	const jsonRenameUniqueConstraints = uniqueRenames.map((it) => prepareStatement("rename_unique", {
		from: it.from,
		to: it.to
	}));
	const primaryKeysIdentityFilter = (type) => {
		return (it) => {
			return !jsonRecreateIdentityColumns.some((column) => {
				return (type === "created" ? column.constraintsToCreate : column.constraintsToDelete).some((constraint) => constraint.entityType === "pks" && constraint.name === it.name && constraint.table === it.table && constraint.schema === it.schema);
			});
		};
	};
	const jsonAddPrimaryKeys = pksCreates.filter(tablesFilter("created")).filter(primaryKeysIdentityFilter("created")).map((it) => prepareStatement("create_pk", { pk: it }));
	const jsonDropPrimaryKeys = pksDeletes.filter(tablesFilter("deleted")).filter(primaryKeysIdentityFilter("deleted")).map((it) => prepareStatement("drop_pk", { pk: it }));
	const jsonRenamePrimaryKeys = pksRenames.map((it) => prepareStatement("rename_pk", {
		from: it.from,
		to: it.to
	}));
	alters.filter((it) => it.entityType === "pks").filter((it) => {
		return !!it.columns;
	}).filter(primaryKeysIdentityFilter("deleted")).filter(primaryKeysIdentityFilter("deleted")).forEach((it) => {
		jsonAddPrimaryKeys.push({
			pk: it.$right,
			type: "create_pk"
		});
		jsonDropPrimaryKeys.push({
			pk: it.$left,
			type: "drop_pk"
		});
	});
	const defaultsIdentityFilter = (type) => {
		return (it) => {
			return !jsonRecreateIdentityColumns.some((column) => {
				return (type === "created" ? column.constraintsToCreate : column.constraintsToDelete).some((constraint) => constraint.entityType === "defaults" && constraint.name === it.name && constraint.table === it.table && constraint.schema === it.schema);
			});
		};
	};
	const jsonCreateDefaults = defaultsCreates.filter(tablesFilter("created")).filter(columnsFilter("added")).filter(defaultsIdentityFilter("created")).map((defaultValue) => prepareStatement("create_default", { default: defaultValue }));
	const jsonDropDefaults = defaultsDeletes.filter(tablesFilter("deleted")).filter(defaultsIdentityFilter("deleted")).map((defaultValue) => prepareStatement("drop_default", { default: defaultValue }));
	const jsonRecreatedDefaults = alters.filter((it) => it.entityType === "defaults").filter((it) => {
		if (it.nameExplicit) delete it.nameExplicit;
		if (it.default) {
			let deleteDefault = false;
			deleteDefault ||= it.default.from === it.default.to;
			const column = ddl2.columns.one({
				name: it.column?.to,
				schema: it.schema,
				table: it.table
			});
			if ([
				"bigint",
				"decimal",
				"numeric",
				"real",
				"float"
			].find((it) => column.type.startsWith(it)) && it.default.from && it.default.to) {
				it.default.from = it.default.from.replace(".)", ")").replace(".'", "'");
				it.default.to = it.default.to.replace(".)", ")").replace(".'", "'");
				deleteDefault ||= it.default.from === it.default.to;
			}
			deleteDefault ||= it.default.from === `(${it.default.to})`;
			deleteDefault ||= it.default.to === `(${it.default.from})`;
			if (deleteDefault) delete it.default;
		}
		return ddl2.defaults.hasDiff(it);
	}).filter(defaultsIdentityFilter("created")).filter(defaultsIdentityFilter("deleted")).map((it) => prepareStatement("recreate_default", {
		from: it.$left,
		to: it.$right
	}));
	const fksIdentityFilter = (type) => {
		return (it) => {
			return !jsonRecreateIdentityColumns.some((column) => {
				return (type === "created" ? column.constraintsToCreate : column.constraintsToDelete).some((constraint) => constraint.entityType === "fks" && constraint.name === it.name && (constraint.table === it.table && constraint.schema === it.schema || constraint.schemaTo === it.schemaTo && it.tableTo === constraint.tableTo));
			});
		};
	};
	const jsonCreateReferences = fksCreates.filter(fksIdentityFilter("created")).map((it) => prepareStatement("create_fk", { fk: it }));
	const jsonDropReferences = fksDeletes.filter((x) => {
		const fromDeletedTable = ddl2.tables.one({
			schema: x.schema,
			name: x.table
		}) === null;
		const toDeletedTable = (x.schema !== x.schemaTo || x.tableTo !== x.table) && ddl2.tables.one({
			schema: x.schemaTo,
			name: x.tableTo
		}) === null;
		if (fromDeletedTable && !toDeletedTable) return false;
		return true;
	}).filter(fksIdentityFilter("deleted")).map((it) => prepareStatement("drop_fk", { fk: it }));
	const jsonRenameReferences = fksRenames.map((it) => prepareStatement("rename_fk", {
		from: it.from,
		to: it.to
	}));
	alters.filter((it) => it.entityType === "fks").filter((x) => {
		if (x.nameExplicit) delete x.nameExplicit;
		return ddl2.fks.hasDiff(x);
	}).filter(fksIdentityFilter("created")).filter(fksIdentityFilter("deleted")).forEach((it) => {
		jsonDropReferences.push(prepareStatement("drop_fk", { fk: it.$left }));
		jsonCreateReferences.push(prepareStatement("create_fk", { fk: it.$right }));
	});
	const indexesIdentityFilter = (type) => {
		return (it) => {
			return !jsonRecreateIdentityColumns.some((column) => {
				return (type === "created" ? column.constraintsToCreate : column.constraintsToDelete).some((constraint) => constraint.entityType === "indexes" && constraint.name === it.name && constraint.table === it.table && constraint.schema === it.schema);
			});
		};
	};
	const jsonCreateIndexes = indexesCreates.filter(indexesIdentityFilter("created")).map((index) => prepareStatement("create_index", { index }));
	const jsonDropIndexes = indexesDeletes.filter(indexesIdentityFilter("deleted")).filter(tablesFilter("deleted")).map((index) => prepareStatement("drop_index", { index }));
	const jsonRenameIndex = indexesRenames.map((it) => prepareStatement("rename_index", {
		from: it.from,
		to: it.to
	}));
	for (const idx of alters.filter((it) => it.entityType === "indexes").filter(indexesIdentityFilter("created")).filter(indexesIdentityFilter("deleted"))) {
		const forWhere = !!idx.where && (idx.where.from !== null && idx.where.to !== null ? mode !== "push" : true);
		const forColumns = !!idx.columns && (idx.columns.from.length === idx.columns.to.length ? mode !== "push" : true);
		if (idx.isUnique || forColumns || forWhere) {
			const index = ddl2.indexes.one({
				schema: idx.schema,
				table: idx.table,
				name: idx.name
			});
			jsonDropIndexes.push(prepareStatement("drop_index", { index }));
			jsonCreateIndexes.push(prepareStatement("create_index", { index }));
		}
	}
	const createViews = createdViews.map((it) => prepareStatement("create_view", { view: it }));
	const jsonDropViews = deletedViews.map((it) => prepareStatement("drop_view", { view: it }));
	const jsonRenameViews = renamedViews.map((it) => prepareStatement("rename_view", it));
	const jsonMoveViews = movedViews.map((it) => prepareStatement("move_view", {
		fromSchema: it.from.schema,
		toSchema: it.to.schema,
		view: it.to
	}));
	const jsonAlterViews = alters.filter((it) => {
		if (it.entityType !== "views") return false;
		if (it.definition && mode === "push" && !it.schemaBinding) delete it.definition;
		return ddl2.views.hasDiff(it);
	}).map((it) => {
		return prepareStatement("alter_view", {
			diff: it,
			view: ddl2.views.one({
				schema: it.schema,
				name: it.name
			})
		});
	});
	jsonStatements.push(...createSchemas);
	jsonStatements.push(...renameSchemas);
	jsonStatements.push(...createTables);
	jsonStatements.push(...jsonDropViews);
	jsonStatements.push(...jsonRenameViews);
	jsonStatements.push(...jsonMoveViews);
	jsonStatements.push(...jsonAlterViews);
	jsonStatements.push(...jsonRecreatedDefaults);
	jsonStatements.push(...jsonRenameTables);
	jsonStatements.push(...jsonDropReferences);
	jsonStatements.push(...jsonDropTables);
	jsonStatements.push(...jsonSetTableSchemas);
	jsonStatements.push(...jsonDeletedCheckConstraints);
	jsonStatements.push(...jsonRenameColumnsStatements);
	jsonStatements.push(...jsonDeletedUniqueConstraints);
	jsonStatements.push(...jsonDropDefaults);
	jsonStatements.push(...jsonDropIndexes);
	jsonStatements.push(...jsonDropPrimaryKeys);
	jsonStatements.push(...jsonAddColumnsStatemets);
	jsonStatements.push(...jsonRecreateColumns);
	jsonStatements.push(...jsonRecreateIdentityColumns);
	jsonStatements.push(...jsonAlterColumns);
	jsonStatements.push(...jsonAddPrimaryKeys);
	jsonStatements.push(...jsonRenamePrimaryKeys);
	jsonStatements.push(...jsonCreateReferences);
	jsonStatements.push(...jsonCreateDefaults);
	jsonStatements.push(...jsonCreateIndexes);
	jsonStatements.push(...jsonRenameIndex);
	jsonStatements.push(...jsonDropColumnsStatemets);
	jsonStatements.push(...jsonAddedUniqueConstraints);
	jsonStatements.push(...jsonCreatedCheckConstraints);
	jsonStatements.push(...jsonRenamedCheckConstraints);
	jsonStatements.push(...jsonRenameUniqueConstraints);
	jsonStatements.push(...jsonRenameReferences);
	jsonStatements.push(...sortCreateViews(createViews, $metadata?.viewDependencies));
	jsonStatements.push(...dropSchemas);
	const { groupedStatements, sqlStatements } = fromJson(jsonStatements);
	return {
		statements: jsonStatements,
		sqlStatements,
		groupedStatements,
		renames: prepareMigrationRenames([
			...renameSchemas,
			...orMovedTables,
			...columnRenames,
			...uniqueRenames,
			...checkRenames,
			...indexesRenames,
			...pksRenames,
			...fksRenames,
			...renamedOrMovedViews
		])
	};
};
//#endregion
export { ddlDiff, ddlDiffDry };
