
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { g as groupBy } from "./grammar-B3vKKcPp.js";
import { l as parseDefaultValue } from "./grammar-B0r3Ax5G.js";
import { r as filterMigrationsSchema, t as batchQuery } from "./utils-DtR2nTSx.js";
//#region src/dialects/mysql/introspect.ts
var introspect_exports = /* @__PURE__ */ __exportAll({
	fromDatabase: () => fromDatabase,
	fromDatabaseForDrizzle: () => fromDatabaseForDrizzle
});
const fromDatabaseForDrizzle = async (db, schema, filter = () => true, progressCallback = () => {}, migrations) => {
	const res = await fromDatabase(db, schema, filter, progressCallback);
	const serialColumns = new Set(res.columns.filter((c) => c.type === "serial").map((c) => JSON.stringify([c.table, c.name])));
	const fkNames = new Set(res.fks.map((fk) => JSON.stringify([fk.table, fk.name])));
	res.indexes = res.indexes.filter((x) => {
		let skip = x.isUnique === true && x.columns.length === 1 && x.columns[0].isExpression === false;
		skip &&= serialColumns.has(JSON.stringify([x.table, x.columns[0].value]));
		skip ||= fkNames.has(JSON.stringify([x.table, x.name]));
		return !skip;
	});
	filterMigrationsSchema(res, migrations);
	return res;
};
const fromDatabase = async (db, schema, filter, progressCallback = () => {}, queryCallback = () => {}) => {
	const res = {
		tables: [],
		columns: [],
		pks: [],
		fks: [],
		checks: [],
		indexes: [],
		views: [],
		viewColumns: []
	};
	progressCallback("tables", 0, "fetching");
	const tablesAndViews = await batchQuery(db, ({ limit, cursor }) => `
			SELECT
				TABLE_NAME, 
				TABLE_TYPE,
				CREATE_TIME
			FROM INFORMATION_SCHEMA.TABLES
			WHERE TABLE_SCHEMA = '${schema}'
				AND CREATE_TIME IS NOT NULL
				${cursor ? `AND (CREATE_TIME > '${cursor.CREATE_TIME}' OR (CREATE_TIME = '${cursor.CREATE_TIME}' AND lower(TABLE_NAME) > '${cursor.TABLE_NAME}'))` : ""}
			ORDER BY CREATE_TIME, lower(TABLE_NAME)
			LIMIT ${limit}
		`, (count) => {
		progressCallback("tables", count, "fetching");
	}).then((rows) => {
		queryCallback("tables", rows, null);
		return rows.filter((it) => {
			return filter({
				type: "table",
				schema: false,
				name: it.TABLE_NAME
			});
		});
	}).catch((err) => {
		queryCallback("tables", [], err);
		throw err;
	});
	const tableNames = new Set(tablesAndViews.filter((it) => it.TABLE_TYPE === "BASE TABLE").map((it) => it.TABLE_NAME));
	for (const table of tableNames) res.tables.push({
		entityType: "tables",
		name: table
	});
	progressCallback("tables", res.tables.length, "done");
	progressCallback("indexes", 0, "fetching");
	const idxs = await db.query(`
		SELECT
			*
		FROM INFORMATION_SCHEMA.STATISTICS
		WHERE INFORMATION_SCHEMA.STATISTICS.TABLE_SCHEMA = '${schema}' 
			AND INFORMATION_SCHEMA.STATISTICS.INDEX_NAME != 'PRIMARY'
		ORDER BY SEQ_IN_INDEX ASC;
	`).then((rows) => {
		const filtered = rows.filter((it) => tableNames.has(it.TABLE_NAME));
		queryCallback("indexes", filtered, null);
		return filtered;
	}).catch((err) => {
		queryCallback("indexes", [], err);
		throw err;
	});
	const uniqueIndexRowsByColumn = groupBy(idxs.filter((it) => it.NON_UNIQUE === 0), (it) => JSON.stringify([it.TABLE_NAME, it.COLUMN_NAME]));
	const groupedIndexes = idxs.reduce((acc, it) => {
		const name = it.INDEX_NAME;
		const table = it.TABLE_NAME;
		const column = it.COLUMN_NAME;
		const isUnique = it.NON_UNIQUE === 0;
		const expression = it.EXPRESSION;
		const key = `${table}:${name}`;
		if (key in acc) acc[key].columns.push({
			value: expression ? expression : column,
			isExpression: !!expression
		});
		else acc[key] = {
			entityType: "indexes",
			table,
			name,
			columns: [{
				value: expression ? expression : column,
				isExpression: !!expression
			}],
			isUnique,
			algorithm: null,
			lock: null,
			using: null,
			nameExplicit: true
		};
		return acc;
	}, {});
	for (const index of Object.values(groupedIndexes)) res.indexes.push(index);
	progressCallback("indexes", res.indexes.length, "done");
	const tableNamesSQL = tablesAndViews.map((t) => `'${t.TABLE_NAME}'`).join(",");
	progressCallback("columns", 0, "fetching");
	const columns = tableNamesSQL ? await batchQuery(db, ({ limit, cursor }) => `
			SELECT
				TABLE_NAME,
				COLUMN_NAME,
				IS_NULLABLE,
				COLUMN_TYPE,
				DATA_TYPE,
				COLUMN_DEFAULT,
				COLLATION_NAME,
				CHARACTER_SET_NAME,
				GENERATION_EXPRESSION,
				EXTRA,
				ORDINAL_POSITION
			FROM INFORMATION_SCHEMA.COLUMNS
			WHERE TABLE_SCHEMA = '${schema}'
				AND TABLE_NAME IN (${tableNamesSQL})
				${cursor ? `AND (TABLE_NAME > '${cursor.TABLE_NAME}' OR (TABLE_NAME = '${cursor.TABLE_NAME}' AND ORDINAL_POSITION > ${cursor.ORDINAL_POSITION}))` : ""}
			ORDER BY TABLE_NAME, ORDINAL_POSITION
			LIMIT ${limit}
		`, (count) => {
		progressCallback("columns", count, "fetching");
	}).then((rows) => {
		queryCallback("columns", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("columns", [], err);
		throw err;
	}) : [];
	const defaultCharSetAndCollation = await db.query(`
		SELECT
			DEFAULT_CHARACTER_SET_NAME,
			DEFAULT_COLLATION_NAME
		FROM INFORMATION_SCHEMA.SCHEMATA
		WHERE SCHEMA_NAME = '${schema}';
		`);
	for (const column of columns) {
		if (!tableNames.has(column.TABLE_NAME)) continue;
		const table = column.TABLE_NAME;
		const name = column.COLUMN_NAME;
		const isNullable = column.IS_NULLABLE === "YES";
		const columnType = column.COLUMN_TYPE;
		const columnDefault = column.COLUMN_DEFAULT ?? void 0;
		const dbCollation = column.COLLATION_NAME;
		const dbCharSet = column.CHARACTER_SET_NAME;
		const generatedExpression = column.GENERATION_EXPRESSION;
		const extra = column.EXTRA ?? "";
		const isAutoincrement = extra === "auto_increment";
		const onUpdateNow = extra.includes("on update CURRENT_TIMESTAMP");
		const onUpdateNowFspMatch = typeof extra === "string" ? extra.match(/\bON\s+UPDATE\s+CURRENT_TIMESTAMP(?:\((\d+)\))?/i) : null;
		const onUpdateNowFsp = onUpdateNow && onUpdateNowFspMatch && onUpdateNowFspMatch[1] ? Number(onUpdateNowFspMatch[1]) : null;
		let changedType = columnType.replace("decimal(10,0)", "decimal");
		if (columnType === "bigint unsigned" && !isNullable && isAutoincrement) {
			const uniqueIdx = uniqueIndexRowsByColumn.get(JSON.stringify([table, name]));
			if (uniqueIdx && uniqueIdx.length === 1) changedType = columnType.replace("bigint unsigned", "serial");
		}
		const def = parseDefaultValue(changedType, columnDefault);
		const { DEFAULT_CHARACTER_SET_NAME: defDbCharSet, DEFAULT_COLLATION_NAME: defDbCollation } = defaultCharSetAndCollation[0];
		let charSet = dbCharSet;
		let collation = dbCollation;
		if (defDbCharSet === dbCharSet && defDbCollation === dbCollation) {
			charSet = null;
			collation = null;
		}
		res.columns.push({
			entityType: "columns",
			table,
			name,
			type: changedType,
			notNull: !isNullable,
			autoIncrement: isAutoincrement,
			collation,
			charSet,
			onUpdateNow,
			onUpdateNowFsp,
			default: def,
			generated: generatedExpression ? {
				as: generatedExpression,
				type: extra === "VIRTUAL GENERATED" ? "virtual" : "stored"
			} : null,
			isUnique: false,
			isPK: false,
			uniqueName: null
		});
	}
	progressCallback("columns", res.columns.length, "done");
	const tableToPKs = (await db.query(`
		SELECT
			CONSTRAINT_NAME,
			TABLE_NAME,
			COLUMN_NAME,
			ORDINAL_POSITION
		FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS t
		LEFT JOIN INFORMATION_SCHEMA.KEY_COLUMN_USAGE k USING(CONSTRAINT_NAME, TABLE_SCHEMA, TABLE_NAME)
		WHERE t.CONSTRAINT_TYPE='PRIMARY KEY'
			AND t.TABLE_SCHEMA = '${schema}'
		ORDER BY ORDINAL_POSITION
	`).then((rows) => {
		queryCallback("pks", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("pks", [], err);
		throw err;
	})).filter((it) => tableNames.has(it.TABLE_NAME)).reduce((acc, it) => {
		const table = it.TABLE_NAME;
		const column = it.COLUMN_NAME;
		if (table in acc) acc[table].columns.push(column);
		else acc[table] = {
			entityType: "pks",
			table,
			name: it.CONSTRAINT_NAME,
			columns: [column]
		};
		return acc;
	}, {});
	for (const pk of Object.values(tableToPKs)) res.pks.push(pk);
	progressCallback("fks", 0, "fetching");
	const groupedFKs = (await db.query(`
		SELECT
			kcu.TABLE_SCHEMA,
			kcu.TABLE_NAME,
			kcu.CONSTRAINT_NAME,
			kcu.COLUMN_NAME,
			kcu.REFERENCED_TABLE_SCHEMA,
			kcu.REFERENCED_TABLE_NAME,
			kcu.REFERENCED_COLUMN_NAME,
			rc.UPDATE_RULE,
			rc.DELETE_RULE
		FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE kcu
		LEFT JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS rc ON kcu.CONSTRAINT_NAME = rc.CONSTRAINT_NAME AND kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
		WHERE kcu.TABLE_SCHEMA = '${schema}' 
			AND kcu.CONSTRAINT_NAME != 'PRIMARY' 
			AND kcu.REFERENCED_TABLE_NAME IS NOT NULL;
	`).then((rows) => {
		queryCallback("fks", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("fks", [], err);
		throw err;
	})).filter((it) => tableNames.has(it.TABLE_NAME)).reduce((acc, it) => {
		const name = it.CONSTRAINT_NAME;
		const table = it.TABLE_NAME;
		const column = it.COLUMN_NAME;
		const refTable = it.REFERENCED_TABLE_NAME;
		const refColumn = it.REFERENCED_COLUMN_NAME;
		const updateRule = it.UPDATE_RULE;
		const deleteRule = it.DELETE_RULE;
		const key = `${table}:${name}`;
		if (key in acc) {
			const entry = acc[key];
			entry.columns.push(column);
			entry.columnsTo.push(refColumn);
		} else acc[key] = {
			entityType: "fks",
			name,
			table,
			tableTo: refTable,
			columns: [column],
			columnsTo: [refColumn],
			onDelete: deleteRule?.toUpperCase() ?? "NO ACTION",
			onUpdate: updateRule?.toUpperCase() ?? "NO ACTION",
			nameExplicit: true
		};
		return acc;
	}, {});
	for (const fk of Object.values(groupedFKs)) res.fks.push(fk);
	progressCallback("fks", res.fks.length, "done");
	progressCallback("checks", 0, "fetching");
	const checks = await db.query(`
		SELECT
			tc.TABLE_NAME, 
			tc.CONSTRAINT_NAME, 
			cc.CHECK_CLAUSE
		FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
		JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
			ON tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
			AND tc.CONSTRAINT_NAME = cc.CONSTRAINT_NAME
		WHERE tc.CONSTRAINT_SCHEMA = '${schema}'
			AND tc.CONSTRAINT_TYPE = 'CHECK';
	`).then((rows) => {
		queryCallback("checks", rows, null);
		return rows;
	}).catch((err) => {
		queryCallback("checks", [], err);
		throw err;
	});
	for (const check of checks.filter((it) => tableNames.has(it.TABLE_NAME))) {
		const table = check.TABLE_NAME;
		const name = check.CONSTRAINT_NAME;
		const value = check.CHECK_CLAUSE;
		res.checks.push({
			entityType: "checks",
			table,
			name,
			value
		});
	}
	progressCallback("checks", res.checks.length, "done");
	progressCallback("views", 0, "fetching");
	const views = await batchQuery(db, ({ limit, cursor }) => `SELECT
				TABLE_NAME,
				VIEW_DEFINITION,
				CHECK_OPTION,
				SECURITY_TYPE
			FROM INFORMATION_SCHEMA.VIEWS
			WHERE TABLE_SCHEMA = '${schema}'
				${cursor ? `AND TABLE_NAME > '${cursor.TABLE_NAME}'` : ""}
			ORDER BY TABLE_NAME
			LIMIT ${limit}`, (count) => {
		progressCallback("views", count, "fetching");
	}).then((rows) => {
		queryCallback("views", rows, null);
		return rows.filter((it) => {
			return filter({
				type: "table",
				schema: false,
				name: it.TABLE_NAME
			});
		});
	}).catch((err) => {
		queryCallback("views", [], err);
		throw err;
	});
	const columnsByTable = groupBy(columns, (it) => it.TABLE_NAME);
	for await (const view of views) {
		const name = view.TABLE_NAME;
		const definition = view.VIEW_DEFINITION;
		const checkOption = view.CHECK_OPTION;
		const withCheckOption = !checkOption || checkOption === "NONE" ? null : checkOption.toLowerCase();
		const sqlSecurity = view.SECURITY_TYPE.toLowerCase();
		const [createSqlStatement] = await db.query(`SHOW CREATE VIEW  \`${schema}\`.\`${name}\`;`);
		const algorithmMatch = createSqlStatement["Create View"].match(/ALGORITHM=([^ ]+)/);
		const algorithm = algorithmMatch ? algorithmMatch[1].toLowerCase() : null;
		const viewColumns = columnsByTable.get(name) ?? [];
		for (const column of viewColumns) {
			const columnType = column["COLUMN_TYPE"].replace("decimal(10,0)", "decimal");
			res.viewColumns.push({
				view: name,
				name: column["COLUMN_NAME"],
				notNull: column["IS_NULLABLE"] === "NO",
				type: columnType
			});
		}
		res.views.push({
			entityType: "views",
			name,
			definition,
			algorithm,
			sqlSecurity,
			withCheckOption
		});
	}
	progressCallback("views", res.views.length, "done");
	return res;
};
//#endregion
export { introspect_exports as n, fromDatabaseForDrizzle as t };
