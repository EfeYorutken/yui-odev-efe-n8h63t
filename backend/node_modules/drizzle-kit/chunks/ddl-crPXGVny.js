
import { t as create } from "./dialect-DzNtZVGv.js";
import { c as nameForUnique, s as nameForPk } from "./grammar-BzMUS09K.js";
//#region src/dialects/sqlite/ddl.ts
const createDDL = () => create({
	tables: { name: "string" },
	columns: {
		table: "string",
		name: "string",
		type: "string",
		notNull: "boolean",
		autoincrement: "boolean?",
		default: "string?",
		generated: {
			type: ["stored", "virtual"],
			as: "string"
		}
	},
	indexes: {
		table: "string",
		name: "string",
		columns: [{
			value: "string",
			isExpression: "boolean"
		}],
		isUnique: "boolean",
		where: "string?",
		origin: ["manual", "auto"]
	},
	fks: {
		table: "string",
		name: "string",
		columns: "string[]",
		tableTo: "string",
		columnsTo: "string[]",
		onUpdate: "string",
		onDelete: "string",
		nameExplicit: "boolean"
	},
	pks: {
		table: "string",
		name: "string",
		columns: "string[]",
		nameExplicit: "boolean"
	},
	/**
	* Unique constraints and unique indexes are functionally identical in terms of behavior
	* We decided to keep both constraints and indexes because when a unique constraint is created
	* it cannot be removed, whereas an index can be dropped
	* Removing unique constraints would require recreating the table
	* Before the beta v1 all unique constraints were created and stored in snapshots as indexes
	* We do not have sufficient information for upping snapshots to beta v1
	*/
	uniques: {
		table: "string",
		name: "string",
		columns: "string[]",
		nameExplicit: "boolean"
	},
	checks: {
		table: "string",
		name: "string",
		value: "string"
	},
	views: {
		name: "string",
		definition: "string?",
		isExisting: "boolean",
		error: "string?"
	}
}, {
	identity: {
		tables: (r) => JSON.stringify([r.name]),
		columns: (r) => JSON.stringify([r.table, r.name]),
		indexes: (r) => JSON.stringify([r.table, r.name]),
		fks: (r) => JSON.stringify([r.table, r.name]),
		pks: (r) => JSON.stringify([r.table, r.name]),
		uniques: (r) => JSON.stringify([r.table, r.name]),
		checks: (r) => JSON.stringify([r.table, r.name]),
		views: (r) => JSON.stringify([r.name])
	},
	edges: {
		columns: [{
			to: "tables",
			map: { name: "table" }
		}],
		checks: [{
			to: "tables",
			map: { name: "table" }
		}],
		indexes: [{
			to: "tables",
			map: { name: "table" }
		}, {
			to: "columns",
			map: {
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
			map: { name: "table" }
		}, {
			to: "columns",
			map: {
				table: "table",
				name: { list: "columns" }
			}
		}],
		uniques: [{
			to: "tables",
			map: { name: "table" }
		}, {
			to: "columns",
			map: {
				table: "table",
				name: { list: "columns" }
			}
		}],
		fks: [
			{
				to: "tables",
				map: { name: "table" }
			},
			{
				to: "columns",
				map: {
					table: "table",
					name: { list: "columns" }
				}
			},
			{
				to: "tables",
				map: { name: "tableTo" }
			},
			{
				to: "columns",
				map: {
					table: "tableTo",
					name: { list: "columnsTo" }
				}
			}
		]
	}
});
const tableFromDDL = (name, ddl) => {
	const filter = { table: name };
	return {
		name,
		columns: ddl.columns.list(filter),
		pk: ddl.pks.one(filter),
		fks: ddl.fks.list(filter),
		uniques: ddl.uniques.list(filter),
		checks: ddl.checks.list(filter),
		indexes: ddl.indexes.list(filter)
	};
};
const count = (arr, predicate) => {
	let count = 0;
	for (const it of arr) if (predicate(it)) count += 1;
	return count;
};
const fromEntities = (entities) => {
	const ddl = createDDL();
	for (const it of entities) ddl.entities.push(it);
	return ddl;
};
const interimToDDL = (schema) => {
	const ddl = createDDL();
	const errors = [];
	for (const table of schema.tables) {
		if (count(schema.columns, (it) => it.table === table.name) === 0) {
			errors.push({
				type: "table_no_columns",
				table: table.name
			});
			continue;
		}
		const res = ddl.tables.push(table);
		if (res.status === "CONFLICT") errors.push({
			type: "conflict_table",
			table: res.data.name
		});
	}
	for (const column of schema.columns) {
		const { isUnique: _1, uniqueName: _2, pk: _3, pkName: _4, ...rest } = column;
		if (ddl.columns.push(rest).status === "CONFLICT") errors.push({
			type: "conflict_column",
			table: column.table,
			column: column.name
		});
	}
	for (const fk of schema.fks) if (ddl.fks.push(fk).status === "CONFLICT") errors.push({
		type: "conflict_fk",
		name: fk.name
	});
	for (const pk of schema.pks) if (ddl.pks.push(pk).status === "CONFLICT") errors.push({
		type: "conflict_pk",
		name: pk.name
	});
	for (const column of schema.columns.filter((it) => it.pk)) {
		const name = column.pkName !== null ? column.pkName : nameForPk(column.table);
		if (ddl.pks.one({ table: column.table }) !== null) continue;
		ddl.pks.push({
			table: column.table,
			name,
			nameExplicit: column.pkName !== null,
			columns: [column.name]
		});
	}
	for (const index of schema.indexes) {
		const { status } = ddl.indexes.push(index, ["name"]);
		if (status === "CONFLICT") errors.push({
			type: "conflict_index",
			name: index.name
		});
	}
	for (const unique of schema.uniques) if (ddl.uniques.push(unique).status === "CONFLICT") errors.push({
		type: "conflict_unique",
		name: unique.name
	});
	for (const it of schema.columns.filter((it) => it.isUnique)) {
		const u = {
			entityType: "uniques",
			name: it.uniqueName ?? nameForUnique(it.table, [it.name]),
			columns: [it.name],
			table: it.table,
			nameExplicit: !!it.uniqueName
		};
		if (ddl.uniques.push(u).status === "CONFLICT") errors.push({
			type: "conflict_unique",
			name: u.name
		});
	}
	for (const check of schema.checks) {
		const res = ddl.checks.push(check);
		if (res.status === "CONFLICT") errors.push({
			type: "conflict_check",
			name: res.data.name
		});
	}
	for (const view of schema.views) if (ddl.views.push(view).status === "CONFLICT") errors.push({
		type: "conflict_view",
		view: view.name
	});
	return {
		ddl,
		errors
	};
};
function sqliteToRelationsPull(schema) {
	return Object.values(schema.tables.list()).map((table) => {
		const rawTable = tableFromDDL(table.name, schema);
		return {
			foreignKeys: rawTable.fks,
			columns: rawTable.columns.map((it) => ({ name: it.name })),
			uniques: [...Object.values(rawTable.uniques).map((unq) => ({ columns: unq.columns })), ...Object.values(rawTable.indexes).map((idx) => ({ columns: idx.columns.map((idxc) => {
				if (!idxc.isExpression && idx.isUnique) return idxc.value;
			}).filter((item) => item !== void 0) }))]
		};
	});
}
//#endregion
export { tableFromDDL as a, sqliteToRelationsPull as i, fromEntities as n, interimToDDL as r, createDDL as t };
