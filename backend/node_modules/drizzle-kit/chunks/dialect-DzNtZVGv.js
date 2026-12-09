
//#region src/dialects/dialect.ts
const parseEntityKey = (k) => {
	const i = k.indexOf("\0");
	return [k.slice(0, i), k.slice(i + 1)];
};
const qualifiedKey = (t, k) => t + "\0" + k;
const COMMON_FIELDS = [
	"schema",
	"table",
	"name"
];
function isEqual(a, b) {
	if (a === b) return true;
	if (typeof a !== typeof b) return false;
	if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => isEqual(v, b[i]));
	if (a && b && typeof a === "object") return Array.from(/* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])).every((k) => isEqual(a[k], b[k]));
	return false;
}
function matches(row, where) {
	for (const [k, v] of Object.entries(where)) {
		if (v === void 0) continue;
		if (v && typeof v === "object" && v.CONTAINS !== void 0) {
			const t = row[k];
			if (!Array.isArray(t) || !t.some((e) => isEqual(e, v.CONTAINS))) return false;
		} else if (!isEqual(row[k], v)) return false;
	}
	return true;
}
const nonNullableType = (s) => s.endsWith("?") ? s.slice(0, -1) : s;
function validateRow(data, def, deep = false) {
	if (typeof data !== "object" || data === null) return false;
	for (const k of /* @__PURE__ */ new Set([...Object.keys(data), ...Object.keys(def)])) {
		if (!deep && k === "entityType") continue;
		const f = Object.hasOwn(def, k) ? def[k] : void 0;
		if (!f) return false;
		if (f === "string[]") {
			if (!Array.isArray(data[k]) || !data[k].every((e) => typeof e === "string")) return false;
		} else if (typeof f === "string") {
			const nullable = f.endsWith("?");
			if (data[k] === null) {
				if (!nullable) return false;
			} else if (typeof data[k] !== nonNullableType(f)) return false;
		} else if (Array.isArray(f)) {
			if (typeof f[0] === "string" || f[0] === null) {
				if (!f.some((e) => e === data[k])) return false;
			} else {
				if (!Array.isArray(data[k])) return false;
				if (!data[k].every((e) => validateRow(e, f[0], true))) return false;
			}
		} else if (data[k] !== null && !validateRow(data[k], f, true)) return false;
	}
	return true;
}
function compileEdge(spec, identityOf) {
	const scalars = [];
	let listEdge = null;
	for (const [targetField, source] of Object.entries(spec.map)) if (typeof source === "string") scalars.push([targetField, source]);
	else listEdge = {
		targetField,
		...source
	};
	return {
		to: spec.to,
		cascade: spec.cascade ?? true,
		resolve: (row) => {
			if (spec.when && !spec.when(row)) return [];
			const target = {};
			for (const [targetField, sourceField] of scalars) target[targetField] = row[sourceField];
			if (!listEdge) return [identityOf(target)];
			const elements = row[listEdge.list];
			if (!Array.isArray(elements)) return [];
			const identities = [];
			for (const element of elements) {
				if (listEdge.skipWhen && element?.[listEdge.skipWhen]) continue;
				const name = listEdge.pick ? element?.[listEdge.pick] : element;
				if (typeof name === "string") identities.push(identityOf({
					...target,
					[listEdge.targetField]: name
				}));
			}
			return identities;
		},
		relocate: (row, from, to) => {
			if (spec.when && !spec.when(row)) return null;
			for (const [targetField, sourceField] of scalars) if (!isEqual(row[sourceField], from[targetField])) return null;
			if (!listEdge) {
				const patch = {};
				for (const [targetField, sourceField] of scalars) patch[sourceField] = to[targetField];
				return patch;
			}
			const elements = row[listEdge.list];
			if (!Array.isArray(elements)) return null;
			let hasChanged = false;
			const nextElements = elements.map((element) => {
				if (listEdge.skipWhen && element?.[listEdge.skipWhen]) return element;
				if (!isEqual(listEdge.pick ? element?.[listEdge.pick] : element, from[listEdge.targetField])) return element;
				hasChanged = true;
				return listEdge.pick ? {
					...element,
					[listEdge.pick]: to[listEdge.targetField]
				} : to[listEdge.targetField];
			});
			if (!hasChanged) return null;
			const patch = { [listEdge.list]: nextElements };
			for (const [targetField, sourceField] of scalars) patch[sourceField] = to[targetField];
			return patch;
		}
	};
}
function reverseIndex(store, edges) {
	const idx = /* @__PURE__ */ new Map();
	for (const [type, bucket] of store) {
		const typeEdges = edges[type];
		if (!typeEdges || !typeEdges.length) continue;
		for (const row of bucket.values()) for (const edge of typeEdges) for (const targetKey of edge.resolve(row)) {
			const q = qualifiedKey(edge.to, targetKey);
			let list = idx.get(q);
			if (!list) idx.set(q, list = []);
			list.push({
				row,
				edge,
				type
			});
		}
	}
	return idx;
}
function makeProcessors(ctx, type) {
	const { store, defs, identity, edges, nulls } = ctx;
	const keyOf = (row) => identity[row.entityType](row);
	const bucketOf = (t) => {
		let b = store.get(t);
		if (!b) store.set(t, b = /* @__PURE__ */ new Map());
		return b;
	};
	const scope = () => {
		if (type) return [...store.get(type)?.values() ?? []];
		const out = [];
		for (const b of store.values()) out.push(...b.values());
		return out;
	};
	const setRow = (row) => bucketOf(row.entityType).set(keyOf(row), row);
	const rekey = () => {
		const all = [];
		for (const b of store.values()) all.push(...b.values());
		for (const b of store.values()) b.clear();
		for (const r of all) bucketOf(r.entityType).set(keyOf(r), r);
	};
	const prepare = (input) => {
		const entityType = type ?? input.entityType;
		const out = { ...nulls[entityType] };
		for (const k in input) if (input[k] !== void 0 && k in out) out[k] = input[k];
		out.entityType = entityType;
		return out;
	};
	const push = (input, uniques) => {
		const row = prepare(input);
		const k = keyOf(row);
		let conflict;
		if (uniques) conflict = scope().find((e) => e.entityType === row.entityType && uniques.every((u) => isEqual(row[u], e[u])));
		else conflict = store.get(row.entityType)?.get(k);
		if (conflict) return {
			status: "CONFLICT",
			data: conflict
		};
		setRow(row);
		return {
			status: "OK",
			data: row
		};
	};
	const pushAll = (items) => {
		const seen = /* @__PURE__ */ new Set();
		for (const [t, b] of store) for (const key of b.keys()) seen.add(qualifiedKey(t, key));
		const prepared = [];
		for (const it of items) {
			const row = prepare(it);
			const q = qualifiedKey(row.entityType, keyOf(row));
			if (seen.has(q)) return {
				status: "CONFLICT",
				key: keyOf(row)
			};
			seen.add(q);
			prepared.push(row);
		}
		for (const row of prepared) setRow(row);
		return {
			status: "OK",
			count: prepared.length
		};
	};
	const list = (where) => {
		const from = scope();
		return where ? from.filter((r) => matches(r, where)) : from;
	};
	const one = (where) => where ? scope().find((r) => matches(r, where)) ?? null : scope()[0] ?? null;
	const applySet = (row, set) => {
		const next = { ...row };
		for (const [k, v] of Object.entries(set)) {
			if (!(k in row)) continue;
			const cur = row[k];
			next[k] = typeof v === "function" ? Array.isArray(cur) ? cur.map(v) : v(cur) : v;
		}
		return next;
	};
	const select = (where) => {
		if (typeof where !== "string") return list(where);
		const row = findRow({ _: ctx }, where);
		return row && (!type || type === row.entityType) ? [row] : [];
	};
	const update = ({ set, where }) => {
		const targets = select(where);
		const planned = targets.map((row) => ({
			row,
			next: applySet(row, set)
		}));
		const snap = [];
		if (planned.some(({ row, next }) => keyOf(next) !== keyOf(row))) for (const b of store.values()) for (const r of b.values()) snap.push([r.entityType, { ...r }]);
		const seeds = [];
		for (const { row, next } of planned) {
			const oldRow = { ...row };
			const oldKey = keyOf(oldRow);
			Object.assign(row, next);
			if (keyOf(row) !== oldKey) seeds.push({
				type: row.entityType,
				oldKey,
				oldRow,
				newRow: row
			});
		}
		if (seeds.length) {
			const idx = reverseIndex(store, edges);
			const visited = new Set(seeds.map((s) => qualifiedKey(s.type, s.oldKey)));
			const queue = [...seeds];
			for (let i = 0; i < queue.length; i++) {
				const s = queue[i];
				for (const dep of idx.get(qualifiedKey(s.type, s.oldKey)) ?? []) {
					const patch = dep.edge.relocate(dep.row, s.oldRow, s.newRow);
					if (!patch) continue;
					const depOld = { ...dep.row };
					const depOldKey = keyOf(depOld);
					Object.assign(dep.row, patch);
					if (keyOf(dep.row) !== depOldKey) {
						const q = qualifiedKey(dep.type, depOldKey);
						if (!visited.has(q)) {
							visited.add(q);
							queue.push({
								type: dep.type,
								oldKey: depOldKey,
								oldRow: depOld,
								newRow: dep.row
							});
						}
					}
				}
			}
			const held = /* @__PURE__ */ new Set();
			const colliders = [];
			for (const b of store.values()) for (const r of b.values()) {
				const q = qualifiedKey(r.entityType, keyOf(r));
				if (held.has(q)) colliders.push(r);
				else held.add(q);
			}
			if (colliders.length) {
				for (const b of store.values()) b.clear();
				for (const [t, r] of snap) bucketOf(t).set(keyOf(r), r);
				return {
					status: "CONFLICT",
					data: colliders
				};
			}
			rekey();
		}
		return {
			status: "OK",
			data: targets
		};
	};
	const del = (where) => {
		const targets = select(where);
		for (const row of targets) store.get(row.entityType)?.delete(keyOf(row));
		return targets;
	};
	const drop = (where) => {
		const targets = list(where);
		if (!targets.length) return [];
		const idx = reverseIndex(store, edges);
		const seen = /* @__PURE__ */ new Set();
		const queue = [];
		const seed = (row) => {
			const q = qualifiedKey(row.entityType, keyOf(row));
			if (!seen.has(q)) {
				seen.add(q);
				queue.push(row);
			}
		};
		targets.forEach(seed);
		const deleted = [];
		for (let i = 0; i < queue.length; i++) {
			const row = queue[i];
			store.get(row.entityType)?.delete(keyOf(row));
			deleted.push(row);
			for (const dep of idx.get(qualifiedKey(row.entityType, keyOf(row))) ?? []) if (dep.edge.cascade) seed(dep.row);
		}
		return deleted;
	};
	const validate = (row) => {
		if (typeof row !== "object" || row === null) return false;
		const entityType = type ?? row.entityType;
		return typeof entityType === "string" && Object.hasOwn(defs, entityType) && validateRow(row, defs[entityType]);
	};
	const hasDiff = (alter) => Object.entries(alter).some(([k, v]) => k !== "$left" && k !== "$right" && isChangePair(v));
	return {
		push,
		pushAll,
		list,
		one,
		update,
		delete: del,
		drop,
		validate,
		hasDiff
	};
}
function create(defs, opts) {
	const { identity, edges: edgeSpecs = {} } = opts;
	const store = /* @__PURE__ */ new Map();
	const nulls = {};
	for (const t of Object.keys(defs)) {
		if ([
			"entities",
			"_",
			"key",
			"rename",
			"clone"
		].includes(t)) throw new Error(`Illegal entity type name: "${t}"`);
		if (!identity[t]) throw new Error(`Missing identity generator for "${t}"`);
		store.set(t, /* @__PURE__ */ new Map());
		nulls[t] = Object.fromEntries(Object.keys(defs[t]).map((k) => [k, null]));
	}
	const edges = {};
	for (const [t, specs] of Object.entries(edgeSpecs)) edges[t] = specs.map((s) => {
		if (!identity[s.to]) throw new Error(`Edge on "${t}" targets unknown type "${s.to}"`);
		return compileEdge(s, identity[s.to]);
	});
	return build({
		store,
		defs,
		identity,
		edges,
		nulls
	});
}
function build(internals) {
	const ddl = {
		_: internals,
		key: (t, row) => internals.identity[t](row)
	};
	ddl.entities = makeProcessors(internals);
	for (const t of Object.keys(internals.defs)) ddl[t] = makeProcessors(internals, t);
	ddl.rename = (from, set) => {
		const changes = {};
		for (const field of Object.keys(set)) if (!isEqual(from[field], set[field])) changes[field] = set[field];
		if (!Object.keys(changes).length) return null;
		const key = qualifiedKeyOf(ddl, from);
		const { status, data } = ddl.entities.update({
			set: changes,
			where: key
		});
		return status === "OK" && data.length ? {
			op: "rename",
			key,
			set: changes
		} : null;
	};
	ddl.clone = () => {
		const store = /* @__PURE__ */ new Map();
		for (const entityType of Object.keys(internals.defs)) store.set(entityType, /* @__PURE__ */ new Map());
		for (const [entityType, bucket] of internals.store) {
			const copy = store.get(entityType);
			for (const [identity, row] of bucket) copy.set(identity, structuredClone(row));
		}
		return build({
			...internals,
			store
		});
	};
	return ddl;
}
function _diff(a, b, type, mode) {
	const rowsOf = (ddl) => type ? ddl[type].list() : ddl.entities.list();
	const keyBy = (ddl, rows) => {
		const m = {};
		for (const r of rows) m[qualifiedKey(r.entityType, ddl.key(r.entityType, r))] = r;
		return m;
	};
	const left = keyBy(a, rowsOf(a));
	const right = keyBy(b, rowsOf(b));
	const created = [];
	const dropped = [];
	const altered = [];
	for (const [k, oldRow] of Object.entries(left)) {
		const newRow = right[k];
		if (!newRow) {
			if (mode === "all" || mode === "drop" || mode === "createdrop") dropped.push({
				$diffType: "drop",
				...oldRow
			});
		} else if (mode === "all" || mode === "alter") {
			const changes = {};
			let changed = false;
			for (const f of /* @__PURE__ */ new Set([...Object.keys(oldRow), ...Object.keys(newRow)])) {
				if (f === "entityType") continue;
				if (!isEqual(oldRow[f], newRow[f])) {
					changed = true;
					changes[f] = {
						from: oldRow[f],
						to: newRow[f]
					};
				}
			}
			if (changed) {
				const commons = {};
				for (const c of COMMON_FIELDS) if (newRow[c] !== void 0 && newRow[c] !== null) commons[c] = newRow[c];
				altered.push({
					$diffType: "alter",
					entityType: newRow.entityType,
					...commons,
					...changes,
					$left: oldRow,
					$right: newRow
				});
			}
		}
		delete right[k];
	}
	if (mode === "all" || mode === "create" || mode === "createdrop") for (const newRow of Object.values(right)) created.push({
		$diffType: "create",
		...newRow
	});
	return [
		...created,
		...dropped,
		...altered
	];
}
function diff(a, b, type) {
	return _diff(a, b, type, "createdrop");
}
(function(_diff2) {
	function all(a, b, type) {
		return _diff(a, b, type, "all");
	}
	_diff2.all = all;
	function creates(a, b, type) {
		return _diff(a, b, type, "create");
	}
	_diff2.creates = creates;
	function drops(a, b, type) {
		return _diff(a, b, type, "drop");
	}
	_diff2.drops = drops;
	function alters(a, b, type) {
		return _diff(a, b, type, "alter");
	}
	_diff2.alters = alters;
})(diff || (diff = {}));
const qualifiedKeyOf = (ddl, r) => qualifiedKey(r.entityType, ddl.key(r.entityType, r));
const findRow = (ddl, key) => {
	const [entityType, identity] = parseEntityKey(key);
	return ddl._.store.get(entityType)?.get(identity);
};
const stripMeta = (r) => {
	const { $diffType: _1, $left: _2, $right: _3, ...rest } = r;
	return rest;
};
const isChangePair = (v) => !!v && typeof v === "object" && "from" in v && "to" in v;
function delta(a, b, rows = _diff(a, b, void 0, "all")) {
	const out = [];
	for (const r of rows) if (r.$diffType === "create") out.push({
		op: "create",
		row: stripMeta(r)
	});
	else if (r.$diffType === "drop") out.push({
		op: "drop",
		key: qualifiedKeyOf(a, r)
	});
	else {
		const set = {};
		for (const [k, v] of Object.entries(r)) {
			if (k === "$diffType" || k === "$left" || k === "$right" || k === "entityType") continue;
			if (isChangePair(v)) set[k] = v.to;
		}
		out.push({
			op: "alter",
			key: qualifiedKeyOf(b, r.$right),
			set
		});
	}
	return out;
}
//#endregion
export { isEqual as a, findRow as i, delta as n, parseEntityKey as o, diff as r, create as t };
