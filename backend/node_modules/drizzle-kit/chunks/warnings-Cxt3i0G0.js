
//#region src/cli/commands/warnings.ts
const nameWithRename = (before, after) => {
	return before === after ? before : `${before} (would become ${after})`;
};
const tableNamesBeforeRenames = (renames, quoteTable) => {
	const identifier = (table, diffResult) => {
		let { schema, name } = table;
		if (diffResult === "kept") {
			schema = renames.moves?.find((it) => it.name === name && it.to === schema)?.from ?? schema;
			name = renames.tables.find((it) => it.to === name && it.schema === schema)?.from ?? name;
		}
		schema = renames.schemas?.find((it) => it.to.name === schema)?.from.name ?? schema;
		return quoteTable({
			schema,
			name
		});
	};
	const label = (table) => nameWithRename(identifier(table, "kept"), quoteTable(table));
	return {
		identifier,
		label
	};
};
const dropTableWarning = (table) => `You're about to delete non-empty ${table} table`;
const dropViewWarning = (view) => `You're about to delete non-empty ${view} materialized view`;
const dropColumnWarning = (column, table) => {
	return `You're about to delete non-empty ${column} column in ${table} table`;
};
const dropSchemaWarning = (schema, tableCount) => {
	return `You're about to delete ${schema} schema with ${tableCount} ${tableCount === 1 ? "table" : "tables"}`;
};
const dropPrimaryKeyWarning = (table) => {
	return `You're about to drop the primary key of ${table} table. The statements may fail, and the table may lose its primary key`;
};
const addNotNullColumnWarning = (column, table) => {
	return `You're about to add not-null ${column} column without default value to non-empty ${table} table`;
};
const changeColumnTypeWarning = (column, table, from, to) => {
	return `You're about to change ${column} column type in ${table} table from ${from} to ${to}`;
};
const dropReferencedPrimaryKeyWarning = (table, columns) => {
	const columnNames = columns.join(", ");
	return `You are trying to drop primary key from ${table} (${columnNames}), but there is an existing reference on this column. You must either add a UNIQUE constraint to (${columnNames}) or drop the foreign key constraint that references this column.`;
};
//#endregion
export { dropReferencedPrimaryKeyWarning as a, dropViewWarning as c, dropPrimaryKeyWarning as i, nameWithRename as l, changeColumnTypeWarning as n, dropSchemaWarning as o, dropColumnWarning as r, dropTableWarning as s, addNotNullColumnWarning as t, tableNamesBeforeRenames as u };
