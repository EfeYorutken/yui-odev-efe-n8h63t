
//#region src/utils/mocks.ts
const mockResolver = (renames) => async (it) => {
	const { created, deleted } = it;
	if (created.length === 0 || deleted.length === 0 || renames.size === 0) return {
		created,
		deleted,
		renamedOrMoved: []
	};
	let createdItems = [...created];
	let deletedItems = [...deleted];
	const renamedOrMoved = [];
	for (let rename of renames) {
		const [from, to] = rename.split("->");
		const idxFrom = deletedItems.findIndex((it) => {
			return `${it.schema ? `${it.schema}.` : ""}${it.table ? `${it.table}.` : ""}${it.name}` === from;
		});
		if (idxFrom >= 0) {
			const idxTo = createdItems.findIndex((it) => {
				return `${it.schema ? `${it.schema}.` : ""}${it.table ? `${it.table}.` : ""}${it.name}` === to;
			});
			if (idxTo < 0) throw new Error(`unexpected`);
			renamedOrMoved.push({
				from: deletedItems[idxFrom],
				to: createdItems[idxTo]
			});
			delete createdItems[idxTo];
			delete deletedItems[idxFrom];
			createdItems = createdItems.filter(Boolean);
			deletedItems = deletedItems.filter(Boolean);
		}
	}
	return {
		created: createdItems,
		deleted: deletedItems,
		renamedOrMoved
	};
};
//#endregion
export { mockResolver as t };
