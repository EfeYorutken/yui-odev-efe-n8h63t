
import { Vt as outputFormat, Wt as chalk } from "./errors-CwHut8V4.js";
import { N as trimChar } from "./grammar-B3vKKcPp.js";
import { c as validateWithReport, s as prepareOutFolder } from "./utils-node-CmcOj8DH.js";
import { r as Varbinary, t as Binary } from "./grammar-B0r3Ax5G.js";
import { t as createDDL } from "./ddl-m6qC1LhM.js";
import { n as migrateToFoldersV3 } from "./utils-DskVh_3F.js";
import { writeFileSync } from "fs";
//#region src/cli/commands/up-mysql.ts
const upMysqlHandler = (out) => {
	migrateToFoldersV3(out);
	const { snapshots } = prepareOutFolder(out);
	const report = validateWithReport(snapshots, "mysql");
	const upgraded = [];
	report.nonLatest.map((it) => ({
		path: it,
		raw: report.rawMap[it]
	})).forEach((it) => {
		const path = it.path;
		const snapshot = upToV6(it.raw);
		if (outputFormat() === "text") console.log(`[${chalk.green("✓")}] ${path}`);
		writeFileSync(path, JSON.stringify(snapshot, null, 2));
		upgraded.push(path);
	});
	if (outputFormat() === "text") console.log("Everything's fine 🐶🔥");
	return upgraded;
};
const upToV6 = (it) => {
	const json = it;
	const ddl = createDDL();
	for (const table of Object.values(json.tables)) {
		ddl.tables.push({ name: table.name });
		for (const column of Object.values(table.columns)) {
			let def = typeof column.default === "undefined" ? null : String(column.default);
			if (def !== null) {
				if (column.type.startsWith("decimal")) def = `(${trimChar(def, "'")})`;
				if (column.type.startsWith("binary")) {
					const trimmed = trimChar(def, "'");
					if (trimmed !== def) def = Binary.defaultFromDrizzle(trimmed);
				}
				if (column.type.startsWith("varbinary")) {
					const trimmed = trimChar(def, "'");
					if (trimmed !== def) def = Varbinary.defaultFromDrizzle(trimmed);
				}
			}
			ddl.columns.push({
				table: table.name,
				name: column.name,
				type: column.type,
				notNull: column.notNull,
				default: def,
				autoIncrement: column.autoincrement ?? false,
				onUpdateNow: column.onUpdate ?? false,
				generated: column.generated,
				charSet: null,
				collation: null,
				onUpdateNowFsp: null
			});
		}
	}
	for (const table of Object.values(json.tables)) {
		for (const index of Object.values(table.indexes)) {
			const columns = index.columns.map((x) => {
				const nameToCheck = trimChar(x, "`");
				return {
					value: x,
					isExpression: !!!ddl.columns.one({
						table: table.name,
						name: nameToCheck
					})
				};
			});
			ddl.indexes.push({
				table: table.name,
				name: index.name,
				columns,
				algorithm: index.algorithm ?? null,
				isUnique: index.isUnique,
				lock: index.lock ?? null,
				using: index.using ?? null,
				nameExplicit: true
			});
		}
		if (table.uniqueConstraints) for (const unique of Object.values(table.uniqueConstraints)) {
			const columns = unique.columns.map((x) => {
				const nameToCheck = trimChar(x, "`");
				return {
					value: x,
					isExpression: !!!ddl.columns.one({
						table: table.name,
						name: nameToCheck
					})
				};
			});
			let nameImplicit = `${table.name}_${unique.columns.join("_")}_unique` === unique.name || `${table.name}_${unique.columns.join("_")}` === unique.name;
			ddl.indexes.push({
				table: table.name,
				name: unique.name,
				columns,
				algorithm: null,
				isUnique: true,
				lock: null,
				using: null,
				nameExplicit: !nameImplicit
			});
		}
		if (table.foreignKeys) for (const fk of Object.values(table.foreignKeys)) {
			const isNameImplicit = `${fk.tableFrom}_${fk.columnsFrom.join("_")}_${fk.tableTo}_${fk.columnsTo.join("_")}_fk` === fk.name;
			ddl.fks.push({
				table: table.name,
				name: fk.name,
				columns: fk.columnsFrom,
				columnsTo: fk.columnsTo,
				tableTo: fk.tableTo,
				onUpdate: fk.onUpdate?.toUpperCase() ?? null,
				onDelete: fk.onDelete?.toUpperCase() ?? null,
				nameExplicit: !isNameImplicit
			});
		}
		if (table.checkConstraint) {
			for (const check of Object.values(table.checkConstraint)) ddl.checks.push({
				table: table.name,
				name: check.name,
				value: check.value
			});
			for (const pk of Object.values(table.compositePrimaryKeys)) ddl.pks.push({
				table: table.name,
				name: "PRIMARY",
				columns: pk.columns
			});
		}
	}
	if (json.views) for (const view of Object.values(json.views)) ddl.views.push({
		name: view.name,
		algorithm: view.algorithm ?? null,
		sqlSecurity: view.sqlSecurity ?? null,
		withCheckOption: view.withCheckOption ?? null,
		definition: view.definition
	});
	return {
		version: "6",
		id: json.id,
		prevIds: [json.prevId],
		dialect: "mysql",
		ddl: ddl.entities.list(),
		renames: []
	};
};
//#endregion
export { upToV6 as n, upMysqlHandler as t };
