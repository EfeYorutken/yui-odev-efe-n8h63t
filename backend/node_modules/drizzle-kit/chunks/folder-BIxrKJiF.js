
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { t as CheckCliError } from "./errors-CwHut8V4.js";
import "./grammar-B3vKKcPp.js";
import { l as validatorForDialect, s as prepareOutFolder, t as assertSnapshotStatus } from "./utils-node-CmcOj8DH.js";
import { a as isEqual, i as findRow, o as parseEntityKey } from "./dialect-DzNtZVGv.js";
import { s as fromEntities } from "./versions-jZYzyZXN.js";
import { readFileSync } from "fs";
import { basename, dirname } from "path";
//#region src/dialects/postgres/reconstruct.ts
var KeyCollisionError = class extends Error {
	snapshotId;
	constructor(message) {
		super(`${message} Two migrations gave one name to two different entities.`);
	}
};
const renameCollision = (state, delta) => {
	const [entityType, from] = parseEntityKey(delta.key);
	const to = state.key(entityType, {
		...findRow(state, delta.key),
		...delta.set
	});
	return new KeyCollisionError(`The ${delta.op} delta moves ${entityType} ${from} to ${to}, and another row of ${entityType} already has the key ${to}.`);
};
const applyDeltas = (state, deltas) => {
	for (const delta of deltas) if (delta.op === "create") {
		const { status, data: stored } = state.entities.push(delta.row);
		if (status === "OK") continue;
		if (Object.keys(stored).every((field) => isEqual(stored[field], delta.row[field] ?? null))) continue;
		const entityType = stored.entityType;
		throw new KeyCollisionError(`The create delta adds ${entityType} ${state.key(entityType, stored)}, and another entity of ${entityType} with other values already has this key.`);
	} else if (delta.op === "drop") state.entities.delete(delta.key);
	else {
		const { status } = state.entities.update({
			set: delta.set,
			where: delta.key
		});
		if (status === "CONFLICT") throw renameCollision(state, delta);
	}
	return state;
};
const lookup = (snapshots, id) => {
	const snapshot = snapshots.get(id);
	if (snapshot) return snapshot;
	throw new Error(`Cannot reconstruct snapshot ${id}: it is not in the migrations folder. Check the snapshot id, or restore the migration folder from git.`);
};
const historyOf = (snapshots, ids, known = /* @__PURE__ */ new Set()) => {
	const found = /* @__PURE__ */ new Set();
	const stack = [...ids];
	while (stack.length) {
		const id = stack.pop();
		if (id === "00000000-0000-0000-0000-000000000000" || found.has(id) || known.has(id)) continue;
		found.add(id);
		stack.push(...lookup(snapshots, id).prevIds);
	}
	return found;
};
const applySnapshot = (state, snapshot) => {
	try {
		applyDeltas(state, snapshot.deltas);
	} catch (e) {
		if (e instanceof KeyCollisionError) e.snapshotId = snapshot.id;
		throw e;
	}
};
const applyOtherParents = (state, snapshots, prevIds) => {
	const [first, ...others] = prevIds;
	const rest = historyOf(snapshots, others, historyOf(snapshots, [first]));
	for (const [id, snapshot] of snapshots) if (rest.has(id) && snapshot.type === "diff") applySnapshot(state, snapshot);
};
const reconstruct = (snapshots, id) => {
	const diffs = [];
	let snapshot = lookup(snapshots, id);
	while (snapshot.type === "diff") {
		diffs.push(snapshot);
		snapshot = lookup(snapshots, snapshot.prevIds[0]);
	}
	const state = fromEntities(snapshot.ddl);
	for (const it of diffs.reverse()) {
		if (it.prevIds.length > 1) applyOtherParents(state, snapshots, it.prevIds);
		applySnapshot(state, it);
	}
	return state;
};
const startingState = (snapshots, prevIds) => {
	if ((prevIds[0] ?? "00000000-0000-0000-0000-000000000000") === "00000000-0000-0000-0000-000000000000") return fromEntities([]);
	const state = reconstruct(snapshots, prevIds[0]);
	if (prevIds.length > 1) applyOtherParents(state, snapshots, prevIds);
	return state;
};
//#endregion
//#region src/dialects/postgres/folder.ts
var folder_exports = /* @__PURE__ */ __exportAll({
	assertHistory: () => assertHistory,
	combinedState: () => combinedState,
	folderOrderError: () => folderOrderError,
	leafFolders: () => leafFolders,
	loadFolder: () => loadFolder,
	readEntries: () => readEntries,
	readFolder: () => readFolder,
	sortsAfter: () => sortsAfter,
	stateOf: () => stateOf,
	validFiles: () => validFiles,
	withoutMigrations: () => withoutMigrations
});
const sortsAfter = (folder, parent) => folder > parent && folder.localeCompare(parent) > 0;
const folderOrderError = (node, parent) => new CheckCliError("order", `Migration ${node.folder} sorts before its parent ${parent.folder}, so migrate can run it first. Rename the folders so that ${node.folder} sorts after ${parent.folder}.`, {
	snapshot: node.path,
	parentSnapshot: parent.path
});
const missingParentMessage = (snapshot, parentId) => `Cannot reconstruct snapshot ${snapshot}: snapshot ${parentId} is missing from the migrations folder. Restore the missing migration folder from git, or delete ${snapshot} and every later migration, then run generate again.`;
const missingBaseMessage = (snapshot) => `Cannot reconstruct snapshot ${snapshot}: its history does not reach a base snapshot. Restore the first migration folder from git, or delete ${snapshot} and every later migration, then run generate again.`;
const hasHeader = (raw) => typeof raw?.id === "string" && (raw.dialect !== "postgres" || Array.isArray(raw.prevIds));
const assertHistory = (entries) => {
	const nodes = entries.flatMap(({ raw, ...file }) => hasHeader(raw) && raw.dialect === "postgres" ? [{
		...file,
		id: raw.id,
		prevIds: raw.prevIds,
		type: raw.type
	}] : []);
	if (nodes.length === 0) return;
	const unreadable = entries.find((it) => !hasHeader(it.raw));
	if (unreadable) assertSnapshotStatus(unreadable.path, "malformed");
	const byId = new Map(nodes.map((it) => [it.id, it]));
	const broken = (node, message, meta = {}) => new CheckCliError("malformed", message, {
		snapshot: node.path,
		...meta
	});
	if (nodes.every((it) => it.type === "diff")) throw broken(nodes[0], missingBaseMessage(nodes[0].folder));
	const [base, secondBase] = nodes.filter((it) => it.type === "base");
	if (secondBase) throw broken(secondBase, `The migrations folder has two base snapshots, in ${base.folder} and ${secondBase.folder}. A folder must have one base snapshot, which is its first migration. Delete one of the two migration folders together with every migration that follows it, then run generate again.`, { baseSnapshot: base.path });
	for (const node of nodes) {
		if (node.type === "diff" && (node.prevIds[0] ?? "00000000-0000-0000-0000-000000000000") === "00000000-0000-0000-0000-000000000000") throw broken(node, missingBaseMessage(node.folder));
		for (const parentId of node.prevIds) {
			if (parentId === "00000000-0000-0000-0000-000000000000") continue;
			const parent = byId.get(parentId);
			if (!parent) throw broken(node, missingParentMessage(node.folder, parentId), { parentId });
			if (!sortsAfter(node.folder, parent.folder)) throw folderOrderError(node, parent);
		}
	}
};
const validFiles = (entries) => {
	const validate = validatorForDialect("postgresql");
	return entries.map(({ folder, path, raw }) => {
		assertSnapshotStatus(path, typeof raw === "object" && raw !== null ? validate(raw).status : "malformed");
		return {
			folder,
			path,
			snapshot: raw
		};
	});
};
const loadFolder = (files) => {
	const snapshots = new Map(files.map((it) => [it.snapshot.id, it.snapshot]));
	const parentIds = new Set([...snapshots.values()].flatMap((it) => it.prevIds));
	return {
		files,
		snapshots,
		leafIds: [...snapshots.keys()].filter((id) => !parentIds.has(id)).reverse()
	};
};
const readEntries = (out) => prepareOutFolder(out).snapshots.map((path) => {
	let raw;
	try {
		raw = JSON.parse(readFileSync(path, "utf8"));
	} catch {}
	return {
		folder: basename(dirname(path)),
		path,
		raw
	};
});
const readFolder = (out) => {
	const entries = readEntries(out);
	assertHistory(entries);
	return loadFolder(validFiles(entries));
};
const withoutMigrations = (migrations, deleted) => loadFolder(migrations.files.filter((it) => !deleted.includes(dirname(it.path))));
const leafFolders = (migrations) => migrations.files.filter((it) => migrations.leafIds.includes(it.snapshot.id)).map((it) => it.folder);
const malformed = (file, problem) => new CheckCliError("malformed", `${problem} Restore the migration folder from git, or delete ${file.folder} and every later migration, then run generate again.`, { snapshot: file.path });
const fileOf = (migrations, id) => migrations.files.find((it) => it.snapshot === migrations.snapshots.get(id));
const stateOf = (migrations, id) => {
	try {
		return reconstruct(migrations.snapshots, id);
	} catch (e) {
		const file = fileOf(migrations, id);
		if (!file) throw e;
		throw malformed(file, `Cannot reconstruct the state of migration ${file.folder}: ${e.message}`);
	}
};
const combinedState = (migrations) => {
	const leaves = migrations.leafIds.map((id) => stateOf(migrations, id));
	if (leaves.length === 1) return leaves[0];
	try {
		return startingState(migrations.snapshots, migrations.leafIds);
	} catch (e) {
		if (!(e instanceof KeyCollisionError) || !e.snapshotId) throw e;
		const file = fileOf(migrations, e.snapshotId);
		throw malformed(file, `Cannot reconstruct the combined state at migration ${file.folder}: ${e.message}`);
	}
};
//#endregion
export { leafFolders as a, sortsAfter as c, applyDeltas as d, reconstruct as f, folder_exports as i, withoutMigrations as l, combinedState as n, readEntries as o, startingState as p, folderOrderError as r, readFolder as s, assertHistory as t, KeyCollisionError as u };
