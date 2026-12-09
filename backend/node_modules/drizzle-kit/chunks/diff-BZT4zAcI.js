
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { N as trimChar } from "./grammar-B3vKKcPp.js";
import { r as diff } from "./dialect-DzNtZVGv.js";
import { a as commutative, i as charSetAndCollationCommutative } from "./grammar-B0r3Ax5G.js";
import { n as fullTableFromDDL } from "./ddl-m6qC1LhM.js";
import { a as groupDiffs, c as sortCreateViews, s as preserveEntityNames } from "./utils-DtR2nTSx.js";
import { t as mockResolver } from "./mocks-BQyexv60.js";
//#region src/dialects/mysql/convertor.ts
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
	const { name, columns, pk, checks, indexes } = st.table;
	const uniqueIndexes = indexes.filter((it) => it.isUnique);
	let statement = "";
	statement += `CREATE TABLE \`${name}\` (\n`;
	for (let i = 0; i < columns.length; i++) {
		const column = columns[i];
		const isPK = pk && pk.columns.length === 1 && pk.columns[0] === column.name;
		const primaryKeyStatement = isPK ? " PRIMARY KEY" : "";
		const notNullStatement = column.notNull && !isPK ? " NOT NULL" : "";
		const defaultStatement = column.default !== null ? ` DEFAULT ${column.default}` : "";
		const onUpdateStatement = column.onUpdateNow ? ` ON UPDATE CURRENT_TIMESTAMP${column.onUpdateNowFsp ? "(" + column.onUpdateNowFsp + ")" : ""}` : "";
		const autoincrementStatement = column.autoIncrement && column.type !== "serial" ? " AUTO_INCREMENT" : "";
		const generatedStatement = column.generated ? ` GENERATED ALWAYS AS (${column.generated?.as}) ${column.generated?.type.toUpperCase()}` : "";
		const charSetStatement = column.charSet ? ` CHARACTER SET ${column.charSet}` : "";
		const collationStatement = column.collation ? ` COLLATE ${column.collation}` : "";
		statement += `	\`${column.name}\` ${column.type}${charSetStatement}${collationStatement}${autoincrementStatement}${primaryKeyStatement}${generatedStatement}${notNullStatement}${defaultStatement}${onUpdateStatement}`;
		statement += i === columns.length - 1 ? "" : ",\n";
	}
	if (pk && pk.columns.length > 1) {
		statement += ",\n";
		statement += `\tCONSTRAINT PRIMARY KEY(\`${pk.columns.join(`\`,\``)}\`)`;
	}
	for (const unique of uniqueIndexes) {
		statement += ",\n";
		const uniqueString = unique.columns.map((it) => it.isExpression ? `${it.value}` : `\`${it.value}\``).join(",");
		statement += `\tCONSTRAINT \`${unique.name}\` UNIQUE INDEX(${uniqueString})`;
	}
	for (const check of checks) {
		statement += ",\n";
		statement += `\tCONSTRAINT \`${check.name}\` CHECK(${check.value})`;
	}
	statement += `\n);`;
	statement += `\n`;
	return statement;
});
const dropTable = convertor("drop_table", (st) => {
	return `DROP TABLE \`${st.table}\`;`;
});
const renameTable = convertor("rename_table", (st) => {
	return `RENAME TABLE \`${st.from}\` TO \`${st.to}\`;`;
});
const addColumn = convertor("add_column", (st) => {
	const { column, isPK } = st;
	const { name, type, notNull, table, onUpdateNow, autoIncrement, generated, onUpdateNowFsp } = column;
	const defaultStatement = column.default !== null ? ` DEFAULT ${column.default}` : "";
	const notNullStatement = `${notNull ? " NOT NULL" : ""}`;
	const primaryKeyStatement = `${isPK ? " PRIMARY KEY" : ""}`;
	const autoincrementStatement = `${autoIncrement ? " AUTO_INCREMENT" : ""}`;
	const onUpdateStatement = `${onUpdateNow ? ` ON UPDATE CURRENT_TIMESTAMP${onUpdateNowFsp ? "(" + onUpdateNowFsp + ")" : ""}` : ""}`;
	const generatedStatement = generated ? ` GENERATED ALWAYS AS (${generated?.as}) ${generated?.type.toUpperCase()}` : "";
	return `ALTER TABLE \`${table}\` ADD \`${name}\` ${type}${column.charSet ? ` CHARACTER SET ${column.charSet}` : ""}${column.collation ? ` COLLATE ${column.collation}` : ""}${primaryKeyStatement}${autoincrementStatement}${defaultStatement}${generatedStatement}${notNullStatement}${onUpdateStatement};`;
});
const dropColumn = convertor("drop_column", (st) => {
	return `ALTER TABLE \`${st.column.table}\` DROP COLUMN \`${st.column.name}\`;`;
});
const convertors = [
	createTable,
	dropTable,
	renameTable,
	addColumn,
	dropColumn,
	convertor("rename_column", (st) => {
		return `ALTER TABLE \`${st.table}\` RENAME COLUMN \`${st.from}\` TO \`${st.to}\`;`;
	}),
	convertor("alter_column", (st) => {
		const { column, isPK, wasPK } = st;
		const defaultStatement = column.default !== null ? ` DEFAULT ${column.default}` : "";
		const notNullStatement = `${column.notNull ? " NOT NULL" : ""}`;
		const primaryKeyStatement = `${isPK && !wasPK ? " PRIMARY KEY" : ""}`;
		const autoincrementStatement = `${column.autoIncrement ? " AUTO_INCREMENT" : ""}`;
		const onUpdateStatement = `${column.onUpdateNow ? ` ON UPDATE CURRENT_TIMESTAMP${column.onUpdateNowFsp ? "(" + column.onUpdateNowFsp + ")" : ""}` : ""}`;
		const generatedStatement = column.generated ? ` GENERATED ALWAYS AS (${column.generated.as}) ${column.generated.type.toUpperCase()}` : "";
		const charSetStatement = column.charSet ? ` CHARACTER SET ${column.charSet}` : "";
		const collationStatement = column.collation ? ` COLLATE ${column.collation}` : "";
		return `ALTER TABLE \`${column.table}\` MODIFY COLUMN \`${column.name}\` ${column.type}${charSetStatement}${collationStatement}${primaryKeyStatement}${autoincrementStatement}${defaultStatement}${generatedStatement}${notNullStatement}${onUpdateStatement};`;
	}),
	convertor("recreate_column", (st) => {
		return [dropColumn.convert(st), addColumn.convert(st)];
	}),
	convertor("create_index", (st) => {
		const { name, table, columns, isUnique } = st.index;
		return `CREATE ${isUnique ? "UNIQUE INDEX" : "INDEX"} \`${name}\` ON \`${table}\` (${columns.map((it) => it.isExpression ? `${it.value}` : `\`${it.value}\``).join(",")});`;
	}),
	convertor("drop_index", (st) => {
		return `DROP INDEX \`${st.index.name}\` ON \`${st.index.table}\`;`;
	}),
	convertor("create_fk", (st) => {
		const { name, table, columns, tableTo, columnsTo, onDelete, onUpdate } = st.fk;
		const onDeleteStatement = onDelete !== "NO ACTION" ? ` ON DELETE ${onDelete}` : "";
		const onUpdateStatement = onUpdate !== "NO ACTION" ? ` ON UPDATE ${onUpdate}` : "";
		return `ALTER TABLE \`${table}\` ADD CONSTRAINT \`${name}\` FOREIGN KEY (${columns.map((it) => `\`${it}\``).join(",")}) REFERENCES \`${tableTo}\`(${columnsTo.map((it) => `\`${it}\``).join(",")})${onDeleteStatement}${onUpdateStatement};`;
	}),
	convertor("create_pk", (st) => {
		return `ALTER TABLE \`${st.pk.table}\` ADD PRIMARY KEY (\`${st.pk.columns.join("`,`")}\`);`;
	}),
	convertor("drop_pk", (st) => {
		return `ALTER TABLE \`${st.pk.table}\` DROP PRIMARY KEY;`;
	}),
	convertor("create_check", (st) => {
		return `ALTER TABLE \`${st.check.table}\` ADD CONSTRAINT \`${st.check.name}\` CHECK (${st.check.value});`;
	}),
	convertor("drop_constraint", (st) => {
		const statements = [`ALTER TABLE \`${st.table}\` DROP CONSTRAINT \`${st.constraint}\`;`];
		if (st.dropAutoIndex) statements.push(`DROP INDEX \`${st.constraint}\` ON \`${st.table}\``);
		return statements;
	}),
	convertor("create_view", (st) => {
		const { definition, name, algorithm, sqlSecurity, withCheckOption } = st.view;
		let statement = `CREATE `;
		statement += st.replace ? `OR REPLACE ` : "";
		statement += algorithm ? `ALGORITHM = ${algorithm} ` : "";
		statement += sqlSecurity ? `SQL SECURITY ${sqlSecurity} ` : "";
		statement += `VIEW \`${name}\` AS (${definition})`;
		statement += withCheckOption ? ` WITH ${withCheckOption} CHECK OPTION` : "";
		statement += ";";
		return statement;
	}),
	convertor("drop_view", (st) => {
		return `DROP VIEW \`${st.name}\`;`;
	}),
	convertor("rename_view", (st) => {
		return `RENAME TABLE \`${st.from}\` TO \`${st.to}\`;`;
	}),
	convertor("alter_view", (st) => {
		const { name, definition, withCheckOption, algorithm, sqlSecurity } = st.view;
		let statement = `ALTER `;
		statement += `ALGORITHM = ${algorithm} `;
		statement += `SQL SECURITY ${sqlSecurity} `;
		statement += `VIEW \`${name}\` AS ${definition}`;
		statement += withCheckOption ? ` WITH ${withCheckOption} CHECK OPTION` : "";
		statement += ";";
		return statement;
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
//#region src/dialects/mysql/statements.ts
const prepareStatement = (type, args) => {
	return {
		type,
		...args
	};
};
//#endregion
//#region src/dialects/mysql/diff.ts
var diff_exports = /* @__PURE__ */ __exportAll({
	ddlDiff: () => ddlDiff,
	ddlDiffDry: () => ddlDiffDry
});
const ddlDiffDry = async (from, to, mode = "default", $metadata) => {
	const s = /* @__PURE__ */ new Set();
	return ddlDiff(from, to, mockResolver(s), mockResolver(s), mockResolver(s), mode, $metadata);
};
const ddlDiff = async (ddl1, ddl2, tablesResolver, columnsResolver, viewsResolver, mode, $metadata) => {
	const tablesDiff = diff(ddl1, ddl2, "tables");
	const { created: createdTables, deleted: deletedTables, renamedOrMoved: renamedTables } = await tablesResolver({
		created: tablesDiff.filter((it) => it.$diffType === "create"),
		deleted: tablesDiff.filter((it) => it.$diffType === "drop")
	});
	for (const renamed of renamedTables) ddl1.tables.update({
		set: { name: renamed.to.name },
		where: { name: renamed.from.name }
	});
	const columnsDiff = diff(ddl1, ddl2, "columns").filter((it) => !createdTables.some((table) => table.name === it.table));
	const groupedByTable = groupDiffs(columnsDiff);
	const columnRenames = [];
	const columnCreates = [];
	const columnDeletes = [];
	for (let it of groupedByTable) {
		const { renamedOrMoved: renamed, created, deleted } = await columnsResolver({
			deleted: it.deleted,
			created: it.inserted
		});
		columnCreates.push(...created);
		columnDeletes.push(...deleted);
		columnRenames.push(...renamed);
	}
	for (const rename of columnRenames) ddl1.columns.update({
		set: { name: rename.to.name },
		where: {
			table: rename.from.table,
			name: rename.from.name
		}
	});
	preserveEntityNames(ddl1.fks, ddl2.fks, mode);
	preserveEntityNames(ddl1.indexes, ddl2.indexes, mode);
	const viewsDiff = diff(ddl1, ddl2, "views");
	const { created: createdViews, deleted: deletedViews, renamedOrMoved: renamedViews } = await viewsResolver({
		created: viewsDiff.filter((it) => it.$diffType === "create"),
		deleted: viewsDiff.filter((it) => it.$diffType === "drop")
	});
	for (const rename of renamedViews) ddl1.views.update({
		set: { name: rename.to.name },
		where: { name: rename.from.name }
	});
	const checksDiff = diff(ddl1, ddl2, "checks");
	const indexesDiff = diff(ddl1, ddl2, "indexes");
	const fksDiff = diff(ddl1, ddl2, "fks");
	const pksDiff = diff(ddl1, ddl2, "pks");
	const alters = diff.alters(ddl1, ddl2);
	const createTableStatements = createdTables.map((it) => {
		const full = fullTableFromDDL(it, ddl2);
		return prepareStatement("create_table", { table: full });
	});
	const dropTableStatements = deletedTables.map((it) => {
		return prepareStatement("drop_table", { table: it.name });
	});
	const renameTableStatements = renamedTables.map((it) => {
		return prepareStatement("rename_table", {
			from: it.from.name,
			to: it.to.name
		});
	});
	const renameColumnsStatement = columnRenames.map((it) => {
		return prepareStatement("rename_column", {
			table: it.to.table,
			from: it.from.name,
			to: it.to.name
		});
	});
	const createViewStatements = createdViews.map((it) => prepareStatement("create_view", {
		view: it,
		replace: false
	}));
	const dropViewStatements = deletedViews.map((it) => {
		return prepareStatement("drop_view", { name: it.name });
	});
	const renameViewStatements = renamedViews.map((it) => {
		return prepareStatement("rename_view", {
			from: it.from.name,
			to: it.to.name
		});
	});
	const alterViewStatements = alters.filter((it) => it.entityType === "views").map((it) => {
		if (it.definition && mode === "push") delete it.definition;
		if (it.algorithm && it.algorithm.to === "undefined") delete it.algorithm;
		return it;
	}).filter((it) => ddl2.views.hasDiff(it)).map((it) => {
		const view = ddl2.views.one({ name: it.name });
		if (it.definition) return prepareStatement("create_view", {
			view,
			replace: true
		});
		return prepareStatement("alter_view", {
			diff: it,
			view
		});
	});
	const dropCheckStatements = checksDiff.filter((it) => it.$diffType === "drop").filter((it) => !deletedTables.some((x) => x.name === it.table)).map((it) => prepareStatement("drop_constraint", {
		constraint: it.name,
		table: it.table,
		dropAutoIndex: false
	}));
	const dropIndexeStatements = indexesDiff.filter((it) => it.$diffType === "drop").filter((it) => !deletedTables.some((x) => x.name === it.table)).map((it) => prepareStatement("drop_index", { index: it }));
	const dropFKStatements = fksDiff.filter((it) => it.$diffType === "drop").filter((it) => {
		const tableDeteled = deletedTables.some((x) => x.name === it.table);
		const tableToDeleted = deletedTables.some((x) => x.name === it.tableTo);
		return !(tableDeteled && !tableToDeleted);
	}).map((it) => {
		let dropAutoIndex = ddl2.indexes.one({
			table: it.table,
			name: it.name
		}) === null;
		dropAutoIndex &&= !deletedTables.some((x) => x.name === it.table);
		return prepareStatement("drop_constraint", {
			table: it.table,
			constraint: it.name,
			dropAutoIndex
		});
	});
	const dropPKStatements = pksDiff.filter((it) => it.$diffType === "drop").filter((it) => !deletedTables.some((x) => x.name === it.table)).filter((it) => {
		if (it.columns.length === 1 && ddl2.columns.one({
			table: it.table,
			name: it.columns[0]
		})?.autoIncrement) return false;
		return true;
	}).map((it) => prepareStatement("drop_pk", { pk: it }));
	const createCheckStatements = checksDiff.filter((it) => it.$diffType === "create").filter((it) => !createdTables.some((x) => x.name === it.table)).map((it) => prepareStatement("create_check", { check: it }));
	const createIndexesStatements = indexesDiff.filter((it) => it.$diffType === "create").filter((it) => !it.isUnique || !createdTables.some((x) => x.name === it.table)).map((it) => prepareStatement("create_index", { index: it }));
	const createFKsStatements = fksDiff.filter((it) => it.$diffType === "create").map((it) => prepareStatement("create_fk", { fk: it }));
	const createPKStatements = pksDiff.filter((it) => it.$diffType === "create").filter((it) => !createdTables.some((x) => x.name === it.table)).map((it) => prepareStatement("create_pk", { pk: it }));
	const addColumnsStatemets = columnCreates.filter((it) => it.entityType === "columns").map((it) => {
		const pk = ddl2.pks.one({ table: it.table });
		const isPK = pk && pk.columns.length === 1 && pk.columns[0] === it.name;
		return prepareStatement("add_column", {
			column: it,
			isPK: isPK ?? false
		});
	});
	const dropColumnStatements = columnDeletes.filter((it) => !deletedTables.some((x) => x.name === it.table)).filter((it) => it.entityType === "columns").map((it) => {
		return prepareStatement("drop_column", { column: it });
	});
	const alterColumnPredicate = (it) => {
		if (it.generated) {
			if (it.generated.from && it.generated.to) return false;
			if (it.generated.from && it.generated.from.type === "virtual") return false;
			if (it.generated.to && it.generated.to.type === "virtual") return false;
		}
		return true;
	};
	const columnAlterStatements = alters.filter((it) => it.entityType === "columns").filter((it) => {
		if (it.type && commutative(it.type.from, it.type.to, mode)) delete it.type;
		if (it.default && it.default.from && it.default.to && commutative(it.default.from, it.default.to, mode)) delete it.default;
		if (it.autoIncrement && it.autoIncrement.to && it.$right.type === "serial") delete it.autoIncrement;
		if (it.notNull && it.notNull.from && (it.$right.type === "serial" || it.$right.autoIncrement)) delete it.notNull;
		if (it.default) {
			let deleteDefault = false;
			deleteDefault ||= it.default.from === it.default.to;
			deleteDefault ||= it.default.from === `(${it.default.to})`;
			deleteDefault ||= it.default.to === `(${it.default.from})`;
			deleteDefault ||= it.default.from === `(${it.default.to?.toLowerCase()})`;
			deleteDefault ||= it.default.to === `(${it.default.from?.toLowerCase()})`;
			if (deleteDefault) delete it.default;
		}
		if (mode === "push" && it.generated && it.generated.from && it.generated.to && it.generated.from.as !== it.generated.to.as) delete it.generated;
		if (it.notNull) {
			const isPk = !!ddl2.pks.one({
				table: it.table,
				columns: { CONTAINS: it.name }
			});
			const wasPk = !!ddl1.pks.one({
				table: it.table,
				columns: { CONTAINS: it.name }
			});
			if (!isPk && wasPk) {} else if (isPk || wasPk) delete it.notNull;
		}
		if (mode === "push" && (it.charSet || it.collation) && charSetAndCollationCommutative({
			charSet: it.$left.charSet ?? null,
			collation: it.$left.collation ?? null
		}, {
			charSet: it.$right.charSet ?? null,
			collation: it.$right.collation ?? null
		})) {
			delete it.charSet;
			delete it.collation;
		}
		if (mode === "push" && !it.type && it.default && it.default.from && it.default.to && (it.$right.type === "datetime" || it.$right.type === "timestamp")) {
			if (Date.parse(trimChar(it.default.from, "'")) === Date.parse(trimChar(it.default.to, "'"))) delete it.default;
		}
		return ddl2.columns.hasDiff(it) && alterColumnPredicate(it);
	}).map((it) => {
		const isPK = !!ddl2.pks.one({
			table: it.table,
			columns: [it.name]
		});
		const wasPK = !!ddl1.pks.one({
			table: it.table,
			columns: [it.name]
		});
		const originTableName = renamedTables.find((x) => x.to.name === it.$left.table)?.from.name ?? it.$left.table;
		const originColumnName = columnRenames.find((x) => x.from.table === it.$left.table && x.to.name === it.$left.name)?.from.name ?? it.$left.name;
		return prepareStatement("alter_column", {
			diff: it,
			column: it.$right,
			isPK,
			wasPK,
			origin: {
				table: originTableName,
				column: originColumnName
			}
		});
	});
	const columnRecreateStatatements = alters.filter((it) => it.entityType === "columns").filter((it) => !alterColumnPredicate(it)).map((it) => {
		const column = ddl2.columns.one({
			name: it.name,
			table: it.table
		});
		const pk = ddl2.pks.one({ table: it.table });
		const isPK = pk && pk.columns.length === 1 && pk.columns[0] === column.name;
		return prepareStatement("recreate_column", {
			column,
			isPK: isPK ?? false,
			diff: it
		});
	});
	for (const pk of alters.filter((x) => x.entityType === "pks")) if (pk.columns) {
		const fksFound = ddl2.fks.list({ tableTo: pk.table }).filter((fk) => {
			if (fk.columnsTo.length !== pk.$left.columns.length) return false;
			return fk.columnsTo.every((fkCol) => pk.$left.columns.includes(fkCol));
		});
		for (const fk of fksFound) {
			dropFKStatements.push({
				type: "drop_constraint",
				table: fk.table,
				constraint: fk.name,
				dropAutoIndex: false
			});
			createFKsStatements.push({
				type: "create_fk",
				fk,
				cause: "alter_pk"
			});
		}
		dropPKStatements.push({
			type: "drop_pk",
			pk: pk.$left
		});
		createPKStatements.push({
			type: "create_pk",
			pk: pk.$right
		});
	}
	for (const fk of alters.filter((x) => x.entityType === "fks")) if (fk.onDelete || fk.onUpdate) {
		dropFKStatements.push({
			type: "drop_constraint",
			table: fk.table,
			constraint: fk.name,
			dropAutoIndex: false
		});
		createFKsStatements.push({
			type: "create_fk",
			fk: fk.$right
		});
	}
	const statements = [.../* @__PURE__ */ new Set([
		...createTableStatements,
		...dropFKStatements,
		...dropTableStatements,
		...renameTableStatements,
		...renameColumnsStatement,
		...dropViewStatements,
		...renameViewStatements,
		...alterViewStatements,
		...dropCheckStatements,
		...dropIndexeStatements,
		...dropPKStatements,
		...columnAlterStatements,
		...columnRecreateStatatements,
		...addColumnsStatemets,
		...createPKStatements,
		...createIndexesStatements,
		...createFKsStatements,
		...createCheckStatements,
		...dropColumnStatements,
		...sortCreateViews(createViewStatements, $metadata?.viewDependencies)
	])];
	const res = fromJson(statements);
	return {
		statements,
		sqlStatements: res.sqlStatements,
		groupedStatements: res.groupedStatements,
		renames: []
	};
};
//#endregion
export { ddlDiffDry as n, diff_exports as r, ddlDiff as t };
