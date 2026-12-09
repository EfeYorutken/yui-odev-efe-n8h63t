
import { _ as isSerialType, i as builtinPolicyRoles } from "./grammar-Qq_I-P_H.js";
import "./grammar-B3vKKcPp.js";
import { u as privilegeTypes } from "./versions-jZYzyZXN.js";
import { existsSync, readFileSync } from "fs";
import { basename, dirname } from "path";
import { createHash } from "crypto";
//#region src/commutativity/engine.ts
function buildPrevToChildren(nodes) {
	const prevToChildren = {};
	for (const node of Object.values(nodes)) for (const parentId of node.prevIds) (prevToChildren[parentId] ??= []).push(node.id);
	return prevToChildren;
}
function leafIdsOf(nodes) {
	const parents = new Set(Object.values(nodes).flatMap((it) => it.prevIds));
	return Object.keys(nodes).filter((id) => !parents.has(id));
}
function collectLeaves(prevToChildren, startId) {
	const leaves = [];
	const visited = /* @__PURE__ */ new Set();
	const stack = [startId];
	while (stack.length) {
		const id = stack.pop();
		if (visited.has(id)) continue;
		visited.add(id);
		const children = prevToChildren[id];
		if (!children || children.length === 0) {
			leaves.push(id);
			continue;
		}
		for (const child of children) if (!visited.has(child)) stack.push(child);
	}
	return leaves;
}
function ancestorsOf(nodes, startId, cache) {
	const cached = cache.get(startId);
	if (cached) return cached;
	const result = /* @__PURE__ */ new Set();
	const stack = [startId];
	while (stack.length) {
		const id = stack.pop();
		if (result.has(id)) continue;
		const node = nodes[id];
		if (!node) continue;
		result.add(id);
		for (const prev of node.prevIds) stack.push(prev);
	}
	cache.set(startId, result);
	return result;
}
/**
* Lowest common ancestor of a set of leaves in the snapshot DAG.
*
* Returns the deepest node that is an ancestor (inclusive of itself) of every
* leaf, i.e. the most recent point the open heads still share. Used as the merge
* base so that segments already collapsed by a merge node below it are not
* replayed. Returns `null` when the leaves share no real-node ancestor (their
* only common ancestor is the ORIGIN sentinel), in which case the caller falls
* back to the dry snapshot.
*
* For two leaves, this node is their fork point. `detectBranchConflicts` reports
* it as the parent of a conflict, and it reports ORIGIN when the result is `null`.
*/
function lowestCommonAncestor(nodes, leafIds) {
	const cache = /* @__PURE__ */ new Map();
	let common = null;
	for (const leafId of leafIds) {
		const ancestors = ancestorsOf(nodes, leafId, cache);
		if (common === null) {
			common = new Set(ancestors);
			continue;
		}
		for (const id of common) if (!ancestors.has(id)) common.delete(id);
		if (common.size === 0) return null;
	}
	if (!common || common.size === 0) return null;
	let best = null;
	let bestSize = -1;
	for (const candidate of common) {
		const candidateAncestors = ancestorsOf(nodes, candidate, cache);
		if ([...common].every((id) => candidateAncestors.has(id)) && candidateAncestors.size > bestSize) {
			best = candidate;
			bestSize = candidateAncestors.size;
		}
	}
	if (best !== null) return best;
	for (const candidate of common) {
		const size = ancestorsOf(nodes, candidate, cache).size;
		if (size > bestSize) {
			best = candidate;
			bestSize = size;
		}
	}
	return best;
}
function composeMergeStatements(leafStatements) {
	const seen = /* @__PURE__ */ new Set();
	const composed = [];
	for (const statements of leafStatements) for (const statement of statements) {
		const key = JSON.stringify(statement);
		if (seen.has(key)) continue;
		seen.add(key);
		composed.push(statement);
	}
	return composed;
}
var AbstractCommutativity = class {
	branchOf(chain, statement, source) {
		const { description, target, action } = this.describe(statement);
		return {
			chain,
			statementDescription: source ? `${description} (${basename(source.path)})` : description,
			target,
			action,
			...source && { source }
		};
	}
	buildSnapshotGraph(snapshots) {
		const byId = {};
		for (const input of snapshots) {
			let file;
			let raw;
			if (typeof input === "string") {
				file = input;
				if (!existsSync(file)) continue;
				raw = JSON.parse(readFileSync(file, "utf8"));
			} else {
				file = input.path;
				raw = input.snapshot;
			}
			byId[raw.id] = {
				id: raw.id,
				prevIds: raw.prevIds,
				path: file,
				folderPath: dirname(file),
				raw
			};
		}
		return byId;
	}
};
const isSameChange = (a, b) => a.sqlHash !== void 0 && a.statementType === b.statementType && a.sqlHash === b.sqlHash;
var FootprintCommutativity = class extends AbstractCommutativity {
	findConflict(a, b) {
		const firstConflict = (from, to) => {
			const touching = /* @__PURE__ */ new Map();
			for (const footprint of to) for (const node of [...footprint.writes, ...footprint.reads ?? []]) {
				const list = touching.get(node);
				if (list) list.push(footprint);
				else touching.set(node, [footprint]);
			}
			for (const footprint of from) for (const node of [...footprint.writes, ...footprint.sharedWrites ?? []]) {
				const others = touching.get(node) ?? [];
				for (let idx = others.length - 1; idx >= 0; idx--) if (!isSameChange(footprint, others[idx])) return {
					left: footprint,
					right: others[idx]
				};
			}
		};
		return firstConflict(a, b) ?? firstConflict(b, a);
	}
	async detectBranchConflicts(nodes, footprintsOfSnapshot) {
		const histories = /* @__PURE__ */ new Map();
		const sources = /* @__PURE__ */ new Map();
		for (const id of Object.keys(nodes)) for (const footprint of footprintsOfSnapshot(id)) sources.set(footprint, id);
		const conflicts = [];
		const leafIds = leafIdsOf(nodes);
		for (let i = 0; i < leafIds.length; i++) for (let j = i + 1; j < leafIds.length; j++) {
			const [x, y] = [leafIds[i], leafIds[j]];
			const historyX = ancestorsOf(nodes, x, histories);
			const historyY = ancestorsOf(nodes, y, histories);
			const branchX = Object.keys(nodes).filter((id) => historyX.has(id) && !historyY.has(id));
			const branchY = Object.keys(nodes).filter((id) => historyY.has(id) && !historyX.has(id));
			const found = this.findConflict(branchX.flatMap((id) => footprintsOfSnapshot(id)), branchY.flatMap((id) => footprintsOfSnapshot(id)));
			if (!found) continue;
			const [footprintX, footprintY] = historyX.has(sources.get(found.left)) ? [found.left, found.right] : [found.right, found.left];
			const describeLeafBranch = (branch, footprint) => {
				const sourceId = sources.get(footprint);
				return this.branchOf(branch.map((id) => ({
					id,
					path: nodes[id].folderPath
				})), footprint, {
					id: sourceId,
					path: nodes[sourceId].folderPath
				});
			};
			const forkId = lowestCommonAncestor(nodes, [x, y]);
			conflicts.push({
				parentId: forkId ?? "00000000-0000-0000-0000-000000000000",
				parentPath: forkId ? nodes[forkId].folderPath : void 0,
				branchA: describeLeafBranch(branchX, footprintX),
				branchB: describeLeafBranch(branchY, footprintY)
			});
		}
		return {
			conflicts,
			leafNodes: leafIds
		};
	}
};
var ConflictListCommutativity = class extends AbstractCommutativity {
	statementDefinitionsCache;
	getImplicitAncestors(_target) {
		return [];
	}
	resolveStatement(statement) {
		const definition = this.getSpecificStatementDefinition(statement);
		const built = definition.buildInfo(statement);
		return {
			conflicts: definition.conflicts,
			info: {
				action: statement.type,
				primary: built.primary,
				ancestors: built.ancestors ?? []
			}
		};
	}
	describe(statement) {
		const { info } = this.resolveStatement(statement);
		return {
			description: this.describeStatement(statement, info),
			target: this.describeStatementTarget(statement, info),
			action: statement.type
		};
	}
	footprint(statement) {
		const { info, conflicts } = this.resolveStatement(statement);
		return [this.statementTargets(info).map((target) => this.formatFootprintTarget(statement.type, target)), conflicts.map((conflictType) => this.formatFootprintTarget(conflictType, info.primary))];
	}
	async detectNonCommutative(snapshots) {
		const nodes = this.buildSnapshotGraph(snapshots);
		const prevToChildren = buildPrevToChildren(nodes);
		const diffCache = /* @__PURE__ */ new Map();
		const drySnapshot = this.getDrySnapshot();
		const drySnapshotId = "__dry__";
		const diffOnce = (from, to) => {
			const key = `${from === drySnapshot ? drySnapshotId : from.id}::${to.id}`;
			const cached = diffCache.get(key);
			if (cached) return cached;
			const pending = this.diffSnapshots(from, to);
			diffCache.set(key, pending);
			return pending;
		};
		const conflicts = [];
		const commutativeBranches = [];
		for (const [prevId, childIds] of Object.entries(prevToChildren)) {
			if (childIds.length <= 1) continue;
			const parentNode = nodes[prevId];
			const parentSnapshot = parentNode ? parentNode.raw : drySnapshot;
			const childToLeaves = {};
			for (const childId of childIds) childToLeaves[childId] = collectLeaves(prevToChildren, childId);
			const leafStatementsCache = {};
			const resolveLeaf = (leafId) => {
				const cached = leafStatementsCache[leafId];
				if (cached) return cached;
				const leafNode = nodes[leafId];
				const pending = diffOnce(parentSnapshot, leafNode.raw).then((d) => ({
					statements: d.statements,
					path: leafNode.folderPath
				}));
				leafStatementsCache[leafId] = pending;
				return pending;
			};
			for (let i = 0; i < childIds.length; i++) for (let j = i + 1; j < childIds.length; j++) {
				const groupA = childToLeaves[childIds[i]] ?? [];
				const groupB = childToLeaves[childIds[j]] ?? [];
				const groupASet = new Set(groupA);
				if (groupB.some((leafId) => groupASet.has(leafId))) continue;
				for (const aId of groupA) for (const bId of groupB) {
					if (aId === bId) continue;
					const [{ statements: aStatements }, { statements: bStatements }] = await Promise.all([resolveLeaf(aId), resolveLeaf(bId)]);
					const intersected = await this.getReasonsFromStatements(aStatements, bStatements);
					if (!intersected) continue;
					const chainA = this.buildChain(nodes, prevToChildren, childIds[i], aId);
					const chainB = this.buildChain(nodes, prevToChildren, childIds[j], bId);
					conflicts.push({
						parentId: prevId,
						parentPath: parentNode?.folderPath,
						branchA: this.branchOf(chainA, intersected.leftStatement),
						branchB: this.branchOf(chainB, intersected.rightStatement)
					});
				}
			}
		}
		const leafNodes = [];
		for (const id of Object.keys(nodes)) if (!prevToChildren[id]) leafNodes.push(id);
		if (conflicts.length === 0 && leafNodes.length > 1) {
			const lcaId = lowestCommonAncestor(nodes, leafNodes);
			const baseNode = lcaId ? nodes[lcaId] : void 0;
			const baseSnapshot = baseNode ? baseNode.raw : drySnapshot;
			const sortedLeafIds = [...leafNodes].sort((a, b) => a.localeCompare(b));
			const leafs = await Promise.all(sortedLeafIds.map(async (leafId) => {
				const leafNode = nodes[leafId];
				const { statements } = await diffOnce(baseSnapshot, leafNode.raw);
				return {
					id: leafId,
					path: leafNode.folderPath,
					statements
				};
			}));
			commutativeBranches.push({
				parentId: lcaId ?? drySnapshot.id,
				parentPath: baseNode?.folderPath,
				parentSnapshot: baseSnapshot,
				statements: composeMergeStatements(leafs.map((leaf) => leaf.statements)),
				leafs
			});
		}
		return {
			conflicts,
			leafNodes,
			commutativeBranches
		};
	}
	getDefinitions() {
		this.statementDefinitionsCache ??= this.getStatementDefinitions();
		return this.statementDefinitionsCache;
	}
	getSpecificStatementDefinition(statement) {
		return this.getDefinitions()[statement.type];
	}
	statementTargets(info) {
		return [
			info.primary,
			...info.ancestors,
			...this.getImplicitAncestors(info.primary)
		];
	}
	async getReasonsFromStatements(aStatements, bStatements) {
		const branchAFootprints = this.generateLeafFootprints(aStatements);
		const branchBFootprints = this.generateLeafFootprints(bStatements);
		return this.findFootprintIntersections(branchAFootprints.statementHashes, branchAFootprints.conflictFootprints, branchBFootprints.statementHashes, branchBFootprints.conflictFootprints);
	}
	findFootprintIntersections(branchAHashes, branchAConflicts, branchBHashes, branchBConflicts) {
		const branchAConflictByHash = /* @__PURE__ */ new Map();
		for (const c of branchAConflicts) branchAConflictByHash.set(c.hash, c.statement);
		const branchBConflictByHash = /* @__PURE__ */ new Map();
		for (const c of branchBConflicts) branchBConflictByHash.set(c.hash, c.statement);
		for (const a of branchAHashes) {
			const match = branchBConflictByHash.get(a.hash);
			if (match) return {
				leftStatement: a.statement,
				rightStatement: match
			};
		}
		for (const b of branchBHashes) {
			const match = branchAConflictByHash.get(b.hash);
			if (match) return {
				leftStatement: b.statement,
				rightStatement: match
			};
		}
	}
	generateLeafFootprints(statements) {
		const statementHashes = [];
		const conflictFootprints = [];
		for (const statement of statements) {
			const [hashes, conflicts] = this.footprint(statement);
			for (const hash of hashes) statementHashes.push({
				hash,
				statement
			});
			for (const conflict of conflicts) conflictFootprints.push({
				hash: conflict,
				statement
			});
		}
		return {
			statementHashes,
			conflictFootprints
		};
	}
	buildChain(graph, prevToChildren, startId, targetId) {
		const queue = [[startId]];
		const visited = /* @__PURE__ */ new Set();
		while (queue.length > 0) {
			const path = queue.shift();
			const current = path[path.length - 1];
			if (current === targetId) return path.map((id) => ({
				id,
				path: graph[id]?.folderPath ?? id
			}));
			if (visited.has(current)) continue;
			visited.add(current);
			const children = prevToChildren[current] ?? [];
			for (const child of children) if (!visited.has(child)) queue.push([...path, child]);
		}
		return [{
			id: targetId,
			path: graph[targetId]?.folderPath ?? targetId
		}];
	}
};
//#endregion
//#region src/dialects/postgres/commutativity.ts
function targetOf(statement) {
	const tableOf = (child) => [
		"table",
		child.schema,
		child.table
	];
	const columnOf = (column) => [
		"column",
		column.schema,
		column.table,
		column.name
	];
	switch (statement.type) {
		case "create_table":
		case "drop_table": return [
			"table",
			statement.table.schema,
			statement.table.name
		];
		case "rename_table": return [
			"table",
			statement.schema,
			statement.from
		];
		case "move_table": return [
			"table",
			statement.from,
			statement.name
		];
		case "alter_rls": return [
			"table",
			statement.schema,
			statement.name
		];
		case "add_column":
		case "drop_column": return columnOf(statement.column);
		case "recreate_column": return columnOf(statement.diff.$right);
		case "alter_column": return columnOf(statement.to);
		case "rename_column": return columnOf(statement.from);
		case "create_index":
		case "drop_index":
		case "recreate_index": return [
			"index",
			statement.index.schema,
			statement.index.table,
			statement.index.name
		];
		case "rename_index": return [
			"index",
			statement.schema,
			statement.table,
			statement.from
		];
		case "add_pk":
		case "drop_pk":
		case "alter_pk": return tableOf(statement.pk);
		case "create_fk":
		case "drop_fk":
		case "recreate_fk": return tableOf(statement.fk);
		case "add_unique":
		case "drop_unique": return tableOf(statement.unique);
		case "alter_unique": return tableOf(statement.diff.$right);
		case "add_check":
		case "drop_check": return tableOf(statement.check);
		case "alter_check": return tableOf(statement.diff.$right);
		case "rename_constraint": return tableOf(statement);
		case "create_policy":
		case "drop_policy":
		case "alter_policy":
		case "recreate_policy": return tableOf(statement.policy);
		case "rename_policy": return tableOf(statement.from);
		case "create_enum":
		case "drop_enum": return [
			"enum",
			statement.enum.schema,
			statement.enum.name
		];
		case "rename_enum": return [
			"enum",
			statement.schema,
			statement.from
		];
		case "alter_enum":
		case "recreate_enum": return [
			"enum",
			statement.to.schema,
			statement.to.name
		];
		case "move_enum": return [
			"enum",
			statement.from.schema,
			statement.from.name
		];
		case "create_sequence":
		case "drop_sequence":
		case "alter_sequence": return [
			"sequence",
			statement.sequence.schema,
			statement.sequence.name
		];
		case "rename_sequence":
		case "move_sequence": return [
			"sequence",
			statement.from.schema,
			statement.from.name
		];
		case "create_view":
		case "drop_view":
		case "alter_view": return [
			"view",
			statement.view.schema,
			statement.view.name
		];
		case "rename_view": return [
			"view",
			statement.from.schema,
			statement.from.name
		];
		case "move_view": return [
			"view",
			statement.fromSchema,
			statement.view.name
		];
		case "create_procedure":
		case "drop_procedure": return [
			"procedure",
			statement.procedure.schema,
			statement.procedure.name
		];
		case "create_schema":
		case "drop_schema": return ["schema", statement.name];
		case "rename_schema": return ["schema", statement.from.name];
		case "create_role":
		case "drop_role":
		case "alter_role": return ["role", statement.role.name];
		case "rename_role": return ["role", statement.from.name];
		case "grant_privilege":
		case "revoke_privilege":
		case "regrant_privilege": return [
			"table",
			statement.privilege.schema || "",
			statement.privilege.table || ""
		];
	}
}
const conflictTargetOf = ([kind, ...names]) => {
	const name = names[names.length - 1];
	if (names.length === 3) return {
		kind,
		schema: names[0],
		table: names[1],
		name
	};
	if (names.length === 2) return {
		kind,
		schema: names[0],
		name
	};
	return {
		kind,
		name
	};
};
/**
* Postgres-specific commutativity rules.
*
* `buildFootprint` decides which statements conflict. `targetOf` and `describe` feed only the report.
*/
var PostgresCommutativity = class extends FootprintCommutativity {
	schemaLevelActions = /* @__PURE__ */ new Set([
		"create_table",
		"drop_table",
		"rename_table",
		"move_table",
		"remove_from_schema",
		"set_new_schema",
		"create_view",
		"drop_view",
		"alter_view",
		"rename_view",
		"move_view",
		"create_enum",
		"drop_enum",
		"alter_enum",
		"recreate_enum",
		"rename_enum",
		"move_enum",
		"create_sequence",
		"drop_sequence",
		"alter_sequence",
		"rename_sequence",
		"move_sequence",
		"create_schema",
		"drop_schema",
		"rename_schema",
		"create_role",
		"drop_role",
		"alter_role",
		"rename_role"
	]);
	describe(footprint) {
		const action = footprint.statementType;
		const target = conflictTargetOf(footprint.statementTarget);
		let description = `${action} on ${target.name} table`;
		if (target.kind === "role") description = `${action}: ${target.name} role`;
		else if (target.kind === "index" || target.kind === "column") description = `${action}: ${target.name} on ${target.table} table`;
		else if (target.kind === "schema") description = `${action}: ${target.name} schema`;
		else if (this.schemaLevelActions.has(action)) description = `${action}: ${target.name} in ${target.schema || "schema"} schema`;
		return {
			description,
			target,
			action
		};
	}
	isIdempotent(statement) {
		switch (statement.type) {
			case "alter_column": {
				const { dimensions, generated, identity } = statement.diff;
				const dropsSequence = statement.wasSerial && !isSerialType(statement.to.type);
				const isArrayConversion = !!dimensions && (dimensions.from === 0 || dimensions.to === 0);
				return !dropsSequence && !statement.toSerial && !generated && !identity && !isArrayConversion;
			}
			case "alter_pk": return !statement.deleted;
			case "recreate_column":
			case "recreate_index":
			case "recreate_fk":
			case "alter_unique":
			case "alter_check":
			case "recreate_enum":
			case "alter_sequence":
			case "alter_view":
			case "alter_policy":
			case "recreate_policy":
			case "alter_rls":
			case "alter_role":
			case "grant_privilege":
			case "revoke_privilege":
			case "regrant_privilege": return true;
			default: return false;
		}
	}
	buildFootprint(statement, sql) {
		return {
			statementType: statement.type,
			statementTarget: targetOf(statement),
			...this.nodesOf(statement),
			...this.isIdempotent(statement) && { sqlHash: createHash("sha256").update(sql.join("\n")).digest("hex").slice(0, 16) }
		};
	}
	nodesOf(statement) {
		const self = (k, ...p) => `s|${k}|${p.join(".")}`;
		const name = (k, ...p) => `n|${k}|${p.join(".")}`;
		const exist = (k, ...p) => `e|${k}|${p.join(".")}`;
		const sharedNames = (k, p) => {
			switch (k) {
				case "tbl":
				case "view": return [name("rel", ...p), name("type", ...p)];
				case "seq":
				case "idx": return [name("rel", ...p)];
				case "enum": return [name("type", ...p)];
				case "uq": return [name("con", ...p), name("rel", p[0], p[2])];
				case "ck":
				case "fk": return [name("con", ...p)];
				default: return [];
			}
		};
		const pkNames = (schema, table, pk) => sharedNames("uq", [
			schema,
			table,
			pk
		]);
		const created = (k, ...p) => [
			self(k, ...p),
			name(k, ...p),
			exist(k, ...p),
			...sharedNames(k, p)
		];
		const endpoint = (k, ...p) => [
			self(k, ...p),
			name(k, ...p),
			...sharedNames(k, p)
		];
		const altered = (k, ...p) => [self(k, ...p)];
		const nref = (k, ...p) => name(k, ...p);
		const eref = (k, ...p) => exist(k, ...p);
		const underTable = (schema, table) => [nref("tbl", schema, table), nref("sch", schema)];
		const indexHome = (schema, table) => [eref("tbl", schema, table), nref("sch", schema)];
		const colEnum = (column) => column.typeSchema && column.typeSchema !== "pg_catalog" && column.type ? [nref("enum", column.typeSchema, column.type)] : [];
		const idxCols = (cols, ref) => cols.filter((c) => !c.isExpression).map((c) => ref(c.value));
		const uniqueness = (schema, table, columns) => exist("uniqueness", schema, table, ...[...columns].sort());
		const indexUniqueness = (index) => index.isUnique && !index.where && index.columns.every((c) => !c.isExpression) ? [uniqueness(index.schema, index.table, index.columns.map((c) => c.value))] : [];
		const policyRoles = (policy) => policy.roles.filter((role) => !builtinPolicyRoles.includes(role)).map((role) => nref("role", role));
		const s = statement;
		switch (s.type) {
			case "create_table": return {
				writes: [
					...created("tbl", s.table.schema, s.table.name),
					...s.table.pk ? [name("rel", s.table.schema, s.table.pk.name)] : [],
					...s.table.uniques.map((unique) => name("rel", s.table.schema, unique.name))
				],
				reads: [nref("sch", s.table.schema), ...s.table.columns.flatMap(colEnum)]
			};
			case "drop_table": return {
				writes: created("tbl", s.table.schema, s.table.name),
				reads: [nref("sch", s.table.schema)]
			};
			case "rename_table": return {
				writes: [...endpoint("tbl", s.schema, s.from), ...endpoint("tbl", s.schema, s.to)],
				reads: [nref("sch", s.schema)]
			};
			case "move_table": return {
				writes: [
					...endpoint("tbl", s.from, s.name),
					...endpoint("tbl", s.to, s.name),
					exist("tbl", s.from, s.name),
					exist("tbl", s.to, s.name),
					...s.indexNames.flatMap((index) => [name("rel", s.from, index), name("rel", s.to, index)])
				],
				reads: [nref("sch", s.from), nref("sch", s.to)]
			};
			case "add_column": return {
				writes: created("col", s.column.schema, s.column.table, s.column.name),
				reads: [...underTable(s.column.schema, s.column.table), ...colEnum(s.column)]
			};
			case "drop_column": return {
				writes: created("col", s.column.schema, s.column.table, s.column.name),
				reads: underTable(s.column.schema, s.column.table)
			};
			case "alter_column": {
				const d = s.diff;
				const properties = /* @__PURE__ */ new Set();
				if (d.notNull) properties.add("notNull");
				if (d.default) properties.add("default");
				if (d.type || d.typeSchema || d.dimensions) properties.add("type").add("default");
				if (d.generated) properties.add("generated").add("default");
				if (d.identity) properties.add("identity").add("default").add("notNull");
				const column = [
					s.to.schema,
					s.to.table,
					s.to.name
				];
				return {
					writes: [...properties].flatMap((property) => altered("colprop", ...column, property)),
					reads: [
						...underTable(s.to.schema, s.to.table),
						nref("col", ...column),
						...d.default || properties.has("type") ? colEnum(s.to) : []
					]
				};
			}
			case "recreate_column": {
				const column = s.diff.$right;
				return {
					writes: created("col", column.schema, column.table, column.name),
					reads: [...underTable(column.schema, column.table), ...colEnum(column)]
				};
			}
			case "rename_column": return {
				writes: [...endpoint("col", s.from.schema, s.from.table, s.from.name), ...endpoint("col", s.to.schema, s.to.table, s.to.name)],
				reads: underTable(s.from.schema, s.from.table)
			};
			case "create_index": return {
				writes: created("idx", s.index.schema, s.index.name),
				reads: [...underTable(s.index.schema, s.index.table), ...idxCols(s.index.columns, (c) => nref("col", s.index.schema, s.index.table, c))]
			};
			case "drop_index": {
				const key = indexUniqueness(s.index);
				return {
					writes: created("idx", s.index.schema, s.index.name),
					reads: [...(key.length > 0 ? underTable : indexHome)(s.index.schema, s.index.table), ...idxCols(s.index.columns, (c) => eref("col", s.index.schema, s.index.table, c))],
					sharedWrites: key
				};
			}
			case "recreate_index": return {
				writes: created("idx", s.index.schema, s.index.name),
				reads: [...underTable(s.index.schema, s.index.table), ...idxCols(s.index.columns, (c) => nref("col", s.index.schema, s.index.table, c))],
				sharedWrites: indexUniqueness(s.diff.$left)
			};
			case "rename_index": return {
				writes: [...endpoint("idx", s.schema, s.from), ...endpoint("idx", s.schema, s.to)],
				reads: [...indexHome(s.schema, s.table), ...s.columns.map((c) => eref("col", s.schema, s.table, c))]
			};
			case "add_pk": return {
				writes: [...created("pk", s.pk.schema, s.pk.table), ...pkNames(s.pk.schema, s.pk.table, s.pk.name)],
				reads: [...underTable(s.pk.schema, s.pk.table), ...s.pk.columns.map((c) => nref("col", s.pk.schema, s.pk.table, c))]
			};
			case "drop_pk": return {
				writes: [...created("pk", s.pk.schema, s.pk.table), ...pkNames(s.pk.schema, s.pk.table, s.pk.name)],
				reads: [...underTable(s.pk.schema, s.pk.table), ...s.pk.columns.map((c) => eref("col", s.pk.schema, s.pk.table, c))],
				sharedWrites: [uniqueness(s.pk.schema, s.pk.table, s.pk.columns)]
			};
			case "alter_pk": return {
				writes: altered("pk", s.pk.schema, s.pk.table),
				reads: [...underTable(s.pk.schema, s.pk.table), ...s.pk.columns.map((c) => nref("col", s.pk.schema, s.pk.table, c))],
				sharedWrites: [uniqueness(s.pk.schema, s.pk.table, s.diff.columns?.from ?? s.pk.columns)]
			};
			case "create_fk":
			case "recreate_fk": return {
				writes: created("fk", s.fk.schema, s.fk.table, s.fk.name),
				reads: [
					...underTable(s.fk.schema, s.fk.table),
					nref("tbl", s.fk.schemaTo, s.fk.tableTo),
					nref("sch", s.fk.schemaTo),
					...s.fk.columns.map((c) => nref("col", s.fk.schema, s.fk.table, c)),
					...s.fk.columnsTo.map((c) => nref("col", s.fk.schemaTo, s.fk.tableTo, c)),
					uniqueness(s.fk.schemaTo, s.fk.tableTo, s.fk.columnsTo)
				]
			};
			case "drop_fk": return {
				writes: created("fk", s.fk.schema, s.fk.table, s.fk.name),
				reads: [...underTable(s.fk.schema, s.fk.table), ...s.fk.columns.map((c) => eref("col", s.fk.schema, s.fk.table, c))]
			};
			case "add_unique": return {
				writes: created("uq", s.unique.schema, s.unique.table, s.unique.name),
				reads: [...underTable(s.unique.schema, s.unique.table), ...s.unique.columns.map((c) => nref("col", s.unique.schema, s.unique.table, c))]
			};
			case "drop_unique": return {
				writes: created("uq", s.unique.schema, s.unique.table, s.unique.name),
				reads: [...underTable(s.unique.schema, s.unique.table), ...s.unique.columns.map((c) => eref("col", s.unique.schema, s.unique.table, c))],
				sharedWrites: [uniqueness(s.unique.schema, s.unique.table, s.unique.columns)]
			};
			case "alter_unique": {
				const { $left: from, $right: to } = s.diff;
				return {
					writes: altered("uq", to.schema, to.table, to.name),
					reads: [
						...underTable(to.schema, to.table),
						...to.columns.map((c) => nref("col", to.schema, to.table, c)),
						...from.columns.map((c) => eref("col", to.schema, to.table, c))
					],
					sharedWrites: [uniqueness(to.schema, to.table, from.columns)]
				};
			}
			case "add_check": return {
				writes: created("ck", s.check.schema, s.check.table, s.check.name),
				reads: [...underTable(s.check.schema, s.check.table), ...s.columns.map((c) => nref("col", s.check.schema, s.check.table, c))]
			};
			case "drop_check": return {
				writes: created("ck", s.check.schema, s.check.table, s.check.name),
				reads: [...underTable(s.check.schema, s.check.table), ...s.columns.map((c) => eref("col", s.check.schema, s.check.table, c))]
			};
			case "alter_check": {
				const check = s.diff.$right;
				return {
					writes: altered("ck", check.schema, check.table, check.name),
					reads: [
						...underTable(check.schema, check.table),
						...s.newColumns.map((c) => nref("col", check.schema, check.table, c)),
						...s.oldColumns.map((c) => eref("col", check.schema, check.table, c))
					]
				};
			}
			case "rename_constraint": {
				const reads = [...underTable(s.schema, s.table), ...s.columns.map((c) => eref("col", s.schema, s.table, c))];
				const named = (k) => ({
					writes: [...endpoint(k, s.schema, s.table, s.from), ...endpoint(k, s.schema, s.table, s.to)],
					reads
				});
				switch (s.entityType) {
					case "pks": return {
						writes: [
							...endpoint("pk", s.schema, s.table),
							...pkNames(s.schema, s.table, s.from),
							...pkNames(s.schema, s.table, s.to)
						],
						reads
					};
					case "uniques": return named("uq");
					case "checks": return named("ck");
					case "fks": return named("fk");
					default: {
						const unhandled = s.entityType;
						throw new Error(`rename_constraint has the unknown constraint kind '${unhandled}'`);
					}
				}
			}
			case "create_enum": return {
				writes: created("enum", s.enum.schema, s.enum.name),
				reads: [nref("sch", s.enum.schema)]
			};
			case "drop_enum": return {
				writes: created("enum", s.enum.schema, s.enum.name),
				reads: [nref("sch", s.enum.schema)]
			};
			case "rename_enum": return {
				writes: [...endpoint("enum", s.schema, s.from), ...endpoint("enum", s.schema, s.to)],
				reads: [nref("sch", s.schema)]
			};
			case "alter_enum": return {
				writes: altered("enum", s.to.schema, s.to.name),
				reads: [nref("sch", s.to.schema)]
			};
			case "recreate_enum": return {
				writes: [...created("enum", s.to.schema, s.to.name), ...s.columns.flatMap((c) => ["type", "default"].flatMap((property) => altered("colprop", c.schema, c.table, c.name, property)))],
				reads: [nref("sch", s.to.schema), ...s.columns.flatMap((c) => [...underTable(c.schema, c.table), nref("col", c.schema, c.table, c.name)])]
			};
			case "move_enum": return {
				writes: [...endpoint("enum", s.from.schema, s.from.name), ...endpoint("enum", s.to.schema, s.to.name)],
				reads: [nref("sch", s.from.schema), nref("sch", s.to.schema)]
			};
			case "create_sequence": return {
				writes: created("seq", s.sequence.schema, s.sequence.name),
				reads: [nref("sch", s.sequence.schema)]
			};
			case "drop_sequence": return {
				writes: created("seq", s.sequence.schema, s.sequence.name),
				reads: [nref("sch", s.sequence.schema)]
			};
			case "rename_sequence": return {
				writes: [...endpoint("seq", s.from.schema, s.from.name), ...endpoint("seq", s.to.schema, s.to.name)],
				reads: [nref("sch", s.from.schema)]
			};
			case "alter_sequence": return {
				writes: altered("seq", s.sequence.schema, s.sequence.name),
				reads: [nref("sch", s.sequence.schema)]
			};
			case "move_sequence": return {
				writes: [...endpoint("seq", s.from.schema, s.from.name), ...endpoint("seq", s.to.schema, s.to.name)],
				reads: [nref("sch", s.from.schema), nref("sch", s.to.schema)]
			};
			case "create_view": return {
				writes: created("view", s.view.schema, s.view.name),
				reads: [nref("sch", s.view.schema)]
			};
			case "drop_view": return {
				writes: created("view", s.view.schema, s.view.name),
				reads: [nref("sch", s.view.schema)]
			};
			case "rename_view": return {
				writes: [...endpoint("view", s.from.schema, s.from.name), ...endpoint("view", s.to.schema, s.to.name)],
				reads: [nref("sch", s.from.schema)]
			};
			case "alter_view": return {
				writes: altered("view", s.view.schema, s.view.name),
				reads: [nref("sch", s.view.schema)]
			};
			case "move_view": return {
				writes: [...endpoint("view", s.fromSchema, s.view.name), ...endpoint("view", s.toSchema, s.view.name)],
				reads: [nref("sch", s.fromSchema), nref("sch", s.toSchema)]
			};
			case "create_procedure":
			case "drop_procedure": return {
				writes: created("proc", s.procedure.schema, s.procedure.name),
				reads: [nref("sch", s.procedure.schema)]
			};
			case "create_schema": return { writes: created("sch", s.name) };
			case "drop_schema": return { writes: created("sch", s.name) };
			case "rename_schema": return { writes: [...endpoint("sch", s.from.name), ...endpoint("sch", s.to.name)] };
			case "create_policy": return {
				writes: created("pol", s.policy.schema, s.policy.table, s.policy.name),
				reads: [
					...underTable(s.policy.schema, s.policy.table),
					...policyRoles(s.policy),
					eref("rls", s.policy.schema, s.policy.table)
				]
			};
			case "alter_policy":
			case "recreate_policy": return {
				writes: altered("pol", s.policy.schema, s.policy.table, s.policy.name),
				reads: [...underTable(s.policy.schema, s.policy.table), ...policyRoles(s.policy)]
			};
			case "drop_policy": return {
				writes: created("pol", s.policy.schema, s.policy.table, s.policy.name),
				reads: underTable(s.policy.schema, s.policy.table)
			};
			case "rename_policy": return {
				writes: [...endpoint("pol", s.from.schema, s.from.table, s.from.name), ...endpoint("pol", s.to.schema, s.to.table, s.to.name)],
				reads: underTable(s.from.schema, s.from.table)
			};
			case "alter_rls": return {
				writes: [...altered("rls", s.schema, s.name), ...s.isRlsEnabled ? [] : [exist("rls", s.schema, s.name)]],
				reads: underTable(s.schema, s.name)
			};
			case "create_role": return { writes: created("role", s.role.name) };
			case "alter_role": return { writes: altered("role", s.role.name) };
			case "drop_role": return { writes: created("role", s.role.name) };
			case "rename_role": return { writes: [...endpoint("role", s.from.name), ...endpoint("role", s.to.name)] };
			case "grant_privilege":
			case "revoke_privilege":
			case "regrant_privilege": {
				const { schema, table, grantee, grantor } = s.privilege;
				return {
					writes: (s.privilege.type === "ALL" ? privilegeTypes : [s.privilege.type]).flatMap((type) => altered("priv", schema || "", table || "", grantee, type)),
					reads: [
						...table ? underTable(schema || "public", table) : [],
						nref("role", grantee),
						nref("role", grantor)
					]
				};
			}
			default: throw new Error(`buildFootprint: unhandled statement type '${s.type}'`);
		}
	}
	async detectNonCommutative(snapshots) {
		const nodes = this.buildSnapshotGraph(snapshots);
		return this.detectBranchConflicts(nodes, (id) => nodes[id].raw.footprints);
	}
};
const postgresCommutativity = new PostgresCommutativity();
const footprintsOf = (grouped) => grouped.map((it) => postgresCommutativity.buildFootprint(it.jsonStatement, it.sqlStatements));
//#endregion
export { postgresCommutativity as n, ConflictListCommutativity as r, footprintsOf as t };
