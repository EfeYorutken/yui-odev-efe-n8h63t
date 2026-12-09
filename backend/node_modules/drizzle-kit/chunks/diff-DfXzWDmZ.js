
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { E as prepareMigrationRenames } from "./grammar-B3vKKcPp.js";
import { r as diff } from "./dialect-DzNtZVGv.js";
import { a as groupDiffs, c as sortCreateViews, s as preserveEntityNames } from "./utils-DtR2nTSx.js";
import { a as isNonConstantDefault, n as defaultsCommutative } from "./grammar-BzMUS09K.js";
import { a as tableFromDDL } from "./ddl-crPXGVny.js";
import { t as mockResolver } from "./mocks-BQyexv60.js";
//#region src/dialects/sqlite/convertor.ts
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
	const { name: tableName, columns, fks: referenceData, pk, uniques: uniqueConstraints, checks: checkConstraints } = st.table;
	let statement = "";
	statement += `CREATE TABLE \`${tableName}\` (\n`;
	for (let i = 0; i < columns.length; i++) {
		const column = columns[i];
		const isColumnPk = pk && pk.columns.length === 1 && pk.columns[0] === column.name && pk.table === column.table;
		const omitNotNull = isColumnPk && column.type.toLowerCase().startsWith("int");
		const primaryKeyStatement = isColumnPk && !pk.nameExplicit ? " PRIMARY KEY" : "";
		const notNullStatement = column.notNull && !omitNotNull ? " NOT NULL" : "";
		const unique = uniqueConstraints.find((u) => u.columns.length === 1 && u.columns[0] === column.name && u.table === column.table);
		const unqiueConstraintPrefix = unique ? unique.nameExplicit ? ` CONSTRAINT \`${unique.name}\` UNIQUE` : " UNIQUE" : "";
		const defaultStatement = column.default ? ` DEFAULT ${column.default ?? ""}` : "";
		const autoincrementStatement = column.autoincrement ? " AUTOINCREMENT" : "";
		const generatedStatement = column.generated ? ` GENERATED ALWAYS AS ${column.generated.as} ${column.generated.type.toUpperCase()}` : "";
		statement += "	";
		statement += `\`${column.name}\` ${column.type}${primaryKeyStatement}${autoincrementStatement}${defaultStatement}${generatedStatement}${notNullStatement}${unqiueConstraintPrefix}`;
		statement += i === columns.length - 1 ? "" : ",\n";
	}
	if (pk && (pk.columns.length > 1 || pk.nameExplicit)) {
		statement += ",\n	";
		statement += `CONSTRAINT \`${pk.name}\` PRIMARY KEY(${pk.columns.map((it) => `\`${it}\``).join(", ")})`;
	}
	for (let i = 0; i < referenceData.length; i++) {
		const { name, tableTo, columns, columnsTo, onDelete, onUpdate } = referenceData[i];
		const onDeleteStatement = onDelete && onDelete !== "NO ACTION" ? ` ON DELETE ${onDelete}` : "";
		const onUpdateStatement = onUpdate && onUpdate !== "NO ACTION" ? ` ON UPDATE ${onUpdate}` : "";
		const fromColumnsString = columns.map((it) => `\`${it}\``).join(",");
		const toColumnsString = columnsTo.map((it) => `\`${it}\``).join(",");
		statement += ",";
		statement += "\n	";
		statement += `CONSTRAINT \`${name}\` FOREIGN KEY (${fromColumnsString}) REFERENCES \`${tableTo}\`(${toColumnsString})${onUpdateStatement}${onDeleteStatement}`;
	}
	for (const uniqueConstraint of uniqueConstraints.filter((u) => u.columns.length > 1)) {
		statement += ",\n";
		statement += `\tCONSTRAINT \`${uniqueConstraint.name}\` UNIQUE(\`${uniqueConstraint.columns.join(`\`,\``)}\`)`;
	}
	if (typeof checkConstraints !== "undefined" && checkConstraints.length > 0) for (const check of checkConstraints) {
		statement += ",\n";
		statement += `\tCONSTRAINT "${check.name}" CHECK(${check.value})`;
	}
	statement += `\n`;
	statement += `);`;
	statement += `\n`;
	return statement;
});
const dropTable = convertor("drop_table", (st) => {
	return `DROP TABLE \`${st.tableName}\`;`;
});
const renameTable = convertor("rename_table", (st) => {
	return `ALTER TABLE \`${st.from}\` RENAME TO \`${st.to}\`;`;
});
const createView = convertor("create_view", (st) => {
	const { definition, name } = st.view;
	return `CREATE VIEW \`${name}\` AS ${definition};`;
});
const dropView = convertor("drop_view", (st) => {
	return `DROP VIEW \`${st.view.name}\`;`;
});
const alterTableAddColumn = convertor("add_column", (st) => {
	const { fk, column } = st;
	const { table: tableName, name, type, notNull, generated } = st.column;
	const defaultStatement = column.default !== null ? ` DEFAULT ${column.default ?? ""}` : "";
	const notNullStatement = `${notNull ? " NOT NULL" : ""}`;
	let referenceStatement = "";
	if (fk) {
		const onDeleteStatement = fk.onDelete && fk.onDelete !== "NO ACTION" ? ` ON DELETE ${fk.onDelete}` : "";
		const onUpdateStatement = fk.onUpdate && fk.onUpdate !== "NO ACTION" ? ` ON UPDATE ${fk.onUpdate}` : "";
		referenceStatement = !fk.nameExplicit ? ` REFERENCES ${fk.tableTo}(${fk.columnsTo})${onUpdateStatement}${onDeleteStatement}` : ` CONSTRAINT \`${fk.name}\` REFERENCES ${fk.tableTo}(${fk.columnsTo})${onUpdateStatement}${onDeleteStatement}`;
	}
	return `ALTER TABLE \`${tableName}\` ADD \`${name}\` ${type}${defaultStatement}${generated ? ` GENERATED ALWAYS AS ${generated.as} ${generated.type.toUpperCase()}` : ""}${notNullStatement}${referenceStatement};`;
});
const alterTableRenameColumn = convertor("rename_column", (st) => {
	return `ALTER TABLE \`${st.table}\` RENAME COLUMN \`${st.from}\` TO \`${st.to}\`;`;
});
const alterTableDropColumn = convertor("drop_column", (st) => {
	return `ALTER TABLE \`${st.column.table}\` DROP COLUMN \`${st.column.name}\`;`;
});
const convertors = [
	createTable,
	dropTable,
	renameTable,
	createView,
	dropView,
	alterTableAddColumn,
	alterTableRenameColumn,
	alterTableDropColumn,
	convertor("recreate_column", (st) => {
		return [alterTableDropColumn.convert(st), alterTableAddColumn.convert(st)];
	}),
	convertor("create_index", (st) => {
		const { columns, isUnique, where, name, table } = st.index;
		return `CREATE ${isUnique ? "UNIQUE INDEX" : "INDEX"} \`${name}\` ON \`${table}\` (${columns.map((it) => it.isExpression ? it.value : `\`${it.value}\``).join(",")})${where ? ` WHERE ${where}` : ""};`;
	}),
	convertor("drop_index", (st) => {
		return `DROP INDEX \`${st.index.name}\`;`;
	}),
	convertor("recreate_table", (st) => {
		const { name } = st.to;
		const { columns: columnsFrom } = st.from;
		const columnNames = columnsFrom.filter((it) => {
			const newColumn = st.to.columns.find((col) => col.name === it.name);
			return !it.generated && newColumn && !newColumn.generated;
		}).map((it) => `\`${it.name}\``).join(", ");
		const newTableName = `__new_${name}`;
		const sqlStatements = [];
		sqlStatements.push(`PRAGMA foreign_keys=OFF;`);
		const tmpTable = {
			...st.to,
			name: newTableName,
			checks: st.to.checks.map((it) => ({
				...it,
				table: newTableName
			}))
		};
		sqlStatements.push(createTable.convert({ table: tmpTable }));
		sqlStatements.push(`INSERT INTO \`${newTableName}\`(${columnNames}) SELECT ${columnNames} FROM \`${st.to.name}\`;`);
		sqlStatements.push(dropTable.convert({ tableName: name }));
		sqlStatements.push(renameTable.convert({
			from: newTableName,
			to: name
		}));
		sqlStatements.push(`PRAGMA foreign_keys=ON;`);
		return sqlStatements;
	})
];
function fromJson(statements) {
	const grouped = statements.map((statement) => {
		const filtered = convertors.filter((it) => {
			return it.can(statement);
		});
		const convertor = filtered.length === 1 ? filtered[0] : void 0;
		if (!convertor) return null;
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
//#region src/dialects/sqlite/statements.ts
const prepareStatement = (type, args) => {
	return {
		type,
		...args
	};
};
const prepareAddColumns = (columns, fks) => {
	return columns.map((it) => {
		return {
			type: "add_column",
			column: it,
			fk: fks.find((t) => t.columns.length === 1 && t.columns[0] === it.name && t.table === it.table) || null
		};
	});
};
const prepareRecreateColumn = (diffColumn, column, fk) => {
	if (diffColumn.generated) return {
		type: "recreate_column",
		diffGenerated: diffColumn.generated,
		column,
		fk
	};
	throw new Error("unexpected");
};
//#endregion
//#region src/dialects/sqlite/diff.ts
var diff_exports = /* @__PURE__ */ __exportAll({
	ddlDiff: () => ddlDiff,
	ddlDiffDry: () => ddlDiffDry
});
const ddlDiffDry = async (left, right, mode, $metadata) => {
	const empty = /* @__PURE__ */ new Set();
	return ddlDiff(left, right, mockResolver(empty), mockResolver(empty), mode, $metadata);
};
const ddlDiff = async (ddl1, ddl2, tablesResolver, columnsResolver, mode, $metadata) => {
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
	const columnsToCreate = [];
	const columnsToDelete = [];
	for (let it of groupedByTable) {
		const { renamedOrMoved: renamed, created, deleted } = await columnsResolver({
			deleted: it.deleted,
			created: it.inserted
		});
		columnsToCreate.push(...created);
		columnsToDelete.push(...deleted);
		columnRenames.push(...renamed);
	}
	for (const rename of columnRenames) ddl1.columns.update({
		set: { name: rename.to.name },
		where: {
			table: rename.from.table,
			name: rename.from.name
		}
	});
	const createdFilteredColumns = columnsToCreate.filter((it) => (!it.generated || it.generated.type === "virtual") && !isNonConstantDefault(it.default));
	preserveEntityNames(ddl1.uniques, ddl2.uniques, mode);
	preserveEntityNames(ddl1.pks, ddl2.pks, mode);
	preserveEntityNames(ddl1.fks, ddl2.fks, mode);
	const pksDiff = diff(ddl1, ddl2, "pks").filter((it) => !deletedTables.some((table) => table.name === it.table));
	const uniquesDiff = diff(ddl1, ddl2, "uniques").filter((it) => !deletedTables.some((table) => table.name === it.table));
	const indexesDiff = diff(ddl1, ddl2, "indexes");
	const checksDiff = diff(ddl1, ddl2, "checks");
	const fksDiff = diff(ddl1, ddl2, "fks").filter((it) => it.columns.length > 0 && !createdFilteredColumns.some((column) => column.table === it.table && column.name === it.columns[0])).filter((it) => !deletedTables.some((table) => table.name === it.table));
	const indexesByTable = groupDiffs(indexesDiff);
	const viewsDiff = diff(ddl1, ddl2, "views").filter((it) => !it.isExisting);
	const createdViews = viewsDiff.filter((it) => it.$diffType === "create");
	const deletedViews = viewsDiff.filter((it) => it.$diffType === "drop");
	const updates = diff.alters(ddl1, ddl2);
	const uniquesAlters = updates.filter((it) => it.entityType === "uniques").filter((it) => {
		if (it.nameExplicit) delete it.nameExplicit;
		return ddl2.uniques.hasDiff(it);
	});
	const pksAlters = updates.filter((it) => it.entityType === "pks").filter((it) => {
		if (it.nameExplicit) delete it.nameExplicit;
		if (it.columns && it.columns.to && it.columns.from && it.columns.from.length === it.columns.to.length) {
			const unique = new Set(it.columns.to);
			if (it.columns.from.every((col) => unique.has(col))) delete it.columns;
		}
		return ddl2.pks.hasDiff(it);
	});
	const fksAlters = updates.filter((it) => it.entityType === "fks").filter((it) => {
		if (it.nameExplicit) delete it.nameExplicit;
		return ddl2.fks.hasDiff(it);
	});
	const checksAlters = updates.filter((it) => it.entityType === "checks");
	const indexesAlters = updates.filter((it) => it.entityType === "indexes");
	const alteredColumns = updates.filter((it) => it.entityType === "columns").filter((it) => {
		if (it.notNull && ddl2.pks.one({
			table: it.table,
			columns: [it.name]
		})) delete it.notNull;
		if (it.default && defaultsCommutative(it.default, it.$right.type)) delete it.default;
		return ddl2.columns.hasDiff(it);
	});
	const alteredColumnsBecameGenerated = alteredColumns.filter((it) => it.generated?.to?.type === "stored");
	const newStoredColumns = columnsToCreate.filter((it) => it.generated && it.generated.type === "stored");
	const newColumnsWithNonConstantDef = columnsToCreate.filter((it) => isNonConstantDefault(it.default));
	const setOfTablesToRecereate = new Set([
		...checksDiff,
		...uniquesDiff,
		...pksDiff,
		...fksDiff,
		...indexesDiff.filter((it) => it.isUnique && it.origin === "auto"),
		...alteredColumnsBecameGenerated,
		...newStoredColumns,
		...newColumnsWithNonConstantDef
	].map((it) => it.table));
	for (const it of createdTables) setOfTablesToRecereate.delete(it.name);
	for (const it of deletedTables) setOfTablesToRecereate.delete(it.name);
	for (const it of [
		...alteredColumns,
		...pksAlters,
		...fksAlters,
		...uniquesAlters,
		...checksAlters
	]) {
		if (it.entityType === "columns" && (it.type || it.default || it.autoincrement || it.notNull)) setOfTablesToRecereate.add(it.table);
		if (pksAlters.length > 0 && it.entityType === "pks") setOfTablesToRecereate.add(it.table);
		if (fksAlters.length > 0 && it.entityType === "fks") setOfTablesToRecereate.add(it.table);
		if (uniquesAlters.length > 0 && it.entityType === "uniques") setOfTablesToRecereate.add(it.table);
		if (checksAlters.length > 0 && it.entityType === "checks") setOfTablesToRecereate.add(it.table);
	}
	const jsonRecreateTables = Array.from(setOfTablesToRecereate).map((it) => {
		return prepareStatement("recreate_table", {
			to: tableFromDDL(it, ddl2),
			from: tableFromDDL(it, ddl1),
			alteredColumnsBecameGenerated: alteredColumnsBecameGenerated.filter((acbg) => acbg.table === it),
			newStoredColumns: newStoredColumns.filter((column) => column.table === it),
			checkDiffs: checksDiff.filter((checkDiff) => checkDiff.table === it),
			checksAlters: checksAlters.filter((checkAlter) => checkAlter.table === it),
			columnAlters: alteredColumns.filter((column) => column.table === it),
			fksAlters: fksAlters.filter((fkAlters) => fkAlters.table === it),
			fksDiff: fksDiff.filter((fkDiff) => fkDiff.table === it),
			indexesDiff: indexesDiff.filter((indexDiff) => indexDiff.table === it),
			pksAlters: pksAlters.filter((pkAlters) => pkAlters.table === it),
			pksDiff: pksDiff.filter((pkDiff) => pkDiff.table === it),
			uniquesAlters: uniquesAlters.filter((uniqueAlters) => uniqueAlters.table === it),
			uniquesDiff: uniquesDiff.filter((uniqueDiff) => uniqueDiff.table === it)
		});
	});
	const jsonTableAlternations = alteredColumns.filter((it) => !setOfTablesToRecereate.has(it.table)).map((it) => prepareRecreateColumn(it, ddl2.columns.one({
		table: it.table,
		name: it.name
	}), ddl2.fks.one({
		table: it.table,
		columns: [it.name]
	})));
	const jsonCreateTables = createdTables.map((it) => {
		return prepareStatement("create_table", { table: tableFromDDL(it.name, ddl2) });
	});
	const jsonCreateIndexes = [...jsonRecreateTables].map((it) => it.to.indexes).concat(indexesByTable.filter((it) => !setOfTablesToRecereate.has(it.table)).map((it) => it.inserted)).concat([indexesAlters.filter((it) => !setOfTablesToRecereate.has(it.table)).map((it) => it.$right)]).map((it) => {
		return it.map((index) => prepareStatement("create_index", { index }));
	}).flat();
	const jsonDropIndexes = indexesByTable.map((it) => it.deleted.map((index) => prepareStatement("drop_index", { index }))).flat();
	for (const it of indexesAlters) if (setOfTablesToRecereate.has(it.table)) continue;
	else jsonDropIndexes.push(prepareStatement("drop_index", { index: it.$left }));
	const jsonDropTables = sortDropTables(deletedTables.map((it) => prepareStatement("drop_table", { tableName: it.name })), ddl1.fks.list());
	const jsonRenameTables = renamedTables.map((it) => prepareStatement("rename_table", {
		from: it.from.name,
		to: it.to.name
	}));
	const jsonRenameColumnsStatements = columnRenames.map((it) => prepareStatement("rename_column", {
		table: it.from.table,
		from: it.from.name,
		to: it.to.name
	}));
	const jsonDropColumnsStatemets = columnsToDelete.filter((it) => !setOfTablesToRecereate.has(it.table)).filter((x) => {
		return !jsonDropTables.some((t) => t.tableName === x.table);
	}).map((it) => prepareStatement("drop_column", { column: it }));
	const warnings = [];
	for (const _ of newStoredColumns) warnings.push(`As SQLite docs mention: "It is not possible to ALTER TABLE ADD COLUMN a STORED column. One can add a VIRTUAL column, however", source: "https://www.sqlite.org/gencol.html"`);
	for (const column of newColumnsWithNonConstantDef) warnings.push(`As SQLite docs mention: "The column may not have a default value of CURRENT_TIME, CURRENT_DATE, CURRENT_TIMESTAMP, or an expression in parentheses", so table "${column.table}" will be recreated to add column "${column.name}", source: "https://www.sqlite.org/lang_altertable.html#:~:text=The%20column%20may%20not%20have%20a%20default%20value%20of%20CURRENT_TIME%2C%20CURRENT_DATE%2C%20CURRENT_TIMESTAMP%2C%20or%20an%20expression%20in%20parentheses."`);
	const jsonAddColumnsStatemets = Object.values(createdFilteredColumns.filter((it) => !setOfTablesToRecereate.has(it.table)).reduce((acc, prev) => {
		const entry = prev.table in acc ? acc[prev.table] : {
			table: prev.table,
			columns: []
		};
		acc[prev.table] = entry;
		entry.columns.push(prev);
		return acc;
	}, {})).map((it) => prepareAddColumns(it.columns, ddl2.fks.list({ table: it.table }))).flat();
	const createViews = [];
	const dropViews = [];
	createViews.push(...createdViews.map((it) => prepareStatement("create_view", { view: it })));
	dropViews.push(...deletedViews.map((it) => prepareStatement("drop_view", { view: it })));
	for (const view of updates.filter((it) => it.entityType === "views")) if (view.isExisting || view.definition && mode !== "push") {
		const entity = ddl2.views.one({ name: view.name });
		dropViews.push(prepareStatement("drop_view", { view: entity }));
		createViews.push(prepareStatement("create_view", { view: entity }));
	}
	const jsonStatements = [];
	jsonStatements.push(...jsonCreateTables);
	jsonStatements.push(...jsonRenameTables);
	jsonStatements.push(...jsonRenameColumnsStatements);
	jsonStatements.push(...jsonAddColumnsStatemets);
	jsonStatements.push(...jsonTableAlternations);
	jsonStatements.push(...jsonRecreateTables);
	jsonStatements.push(...jsonDropIndexes);
	jsonStatements.push(...jsonCreateIndexes);
	jsonStatements.push(...jsonDropTables);
	jsonStatements.push(...jsonDropColumnsStatemets);
	jsonStatements.push(...dropViews);
	jsonStatements.push(...sortCreateViews(createViews, $metadata?.viewDependencies));
	const { sqlStatements, groupedStatements } = fromJson(jsonStatements);
	return {
		statements: jsonStatements,
		sqlStatements,
		groupedStatements,
		renames: prepareMigrationRenames([...renamedTables, ...columnRenames]),
		warnings
	};
};
const sortDropTables = (statements, fks) => {
	const byName = new Map(statements.map((it) => [it.tableName, it]));
	const referencing = /* @__PURE__ */ new Map();
	for (const fk of fks) {
		if (fk.table === fk.tableTo || !byName.has(fk.table) || !byName.has(fk.tableTo)) continue;
		const list = referencing.get(fk.tableTo);
		if (list) list.push(fk.table);
		else referencing.set(fk.tableTo, [fk.table]);
	}
	const visited = /* @__PURE__ */ new Set();
	const sorted = [];
	const visit = (name) => {
		if (visited.has(name)) return;
		visited.add(name);
		for (const table of referencing.get(name) ?? []) visit(table);
		sorted.push(byName.get(name));
	};
	for (const name of byName.keys()) visit(name);
	return sorted;
};
//#endregion
export { ddlDiffDry as n, diff_exports as r, ddlDiff as t };
