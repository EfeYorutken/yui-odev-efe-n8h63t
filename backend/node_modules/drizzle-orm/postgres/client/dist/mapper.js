import { addBrand } from "./brand.js";
import { compileRow, pickDecoder } from "./decode.js";
import { parseRowDescription } from "./protocol.js";
import { reconcileCols } from "./shape-compat.js";
//#region src/mapper.ts
const customIds = /* @__PURE__ */ new WeakMap();
let lastCustomId = 0;
const customId = (def) => {
	if (!def) return "";
	let id = customIds.get(def);
	if (id === void 0) customIds.set(def, id = ++lastCustomId);
	return id;
};
function colsKey(cols, names) {
	let key = "";
	for (const c of cols) key += `${names ? c.name.length + ":" + c.name : ""}|${c.oid}|${c.format ?? "t"}|${c.js ?? ""}|${c.json ? JSON.stringify(c.json) : ""}|${c.array ? "a" + c.array.elem + (c.array.js ?? "") + ":" + customId(c.array.custom) : ""}|${customId(c.custom)}|${c.path ? c.path.map((p) => p.length + ":" + p).join("") : ""}|${c.groupNullable ? c.groupNullable.map((x) => x ? "1" : "0").join("") : ""}|${c.nullable ? "n" : ""}|${c.xformId ?? ""};`;
	return key;
}
/** Can this runtime compile functions from strings? (false under strict CSP / Cloudflare Workers.) */
function isEvalAvailable() {
	try {
		new Function("return 1")();
		return true;
	} catch {
		return false;
	}
}
const setKey = (obj, k, v) => {
	if (k === "__proto__") Object.defineProperty(obj, k, {
		value: v,
		writable: true,
		enumerable: true,
		configurable: true
	});
	else obj[k] = v;
};
function buildObjTree(cols) {
	const root = {
		leaves: [],
		groups: [],
		nullable: false
	};
	cols.forEach((c, i) => {
		let node = root;
		const gn = c.groupNullable ?? [];
		(c.path ?? []).forEach((seg, depth) => {
			let g = node.groups.find((x) => x.key === seg);
			if (!g) {
				g = {
					key: seg,
					node: {
						leaves: [],
						groups: [],
						nullable: gn[depth] ?? false
					}
				};
				node.groups.push(g);
			}
			node = g.node;
		});
		node.leaves.push({
			key: c.name,
			i,
			xform: c.xform,
			required: !c.nullable
		});
	});
	return root;
}
function assembleObj(node, vals) {
	const obj = {};
	for (const l of node.leaves) setKey(obj, l.key, l.xform && vals[l.i] !== null ? l.xform(vals[l.i]) : vals[l.i]);
	for (const g of node.groups) setKey(obj, g.key, assembleGroup(g.node, vals));
	return obj;
}
function groupAllNull(node, vals) {
	for (const l of node.leaves) if (vals[l.i] !== null) return false;
	for (const g of node.groups) if (!groupAllNull(g.node, vals)) return false;
	return true;
}
function assembleGroup(node, vals) {
	if (node.nullable) {
		let anyRequired = false;
		for (const l of node.leaves) if (l.required) {
			anyRequired = true;
			if (vals[l.i] === null) return null;
		}
		if (!anyRequired && groupAllNull(node, vals)) return null;
	}
	return assembleObj(node, vals);
}
function interpretedMapper(cols, mode, map) {
	const d = cols.map((c) => pickDecoder(c, map));
	const n = d.length;
	if (mode === "object") {
		if (!cols.some((c) => c.path || c.xform)) {
			const names = cols.map((c) => c.name);
			return (b, s) => {
				let o = (s | 0) + 2;
				const row = {};
				for (let i = 0; i < n; i++) {
					const l = b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3];
					o += 4;
					let v = null;
					if (l !== -1) {
						v = d[i](b, o, l);
						o += l;
					}
					setKey(row, names[i], v);
				}
				return row;
			};
		}
		const tree = buildObjTree(cols);
		return (b, s) => {
			let o = (s | 0) + 2;
			const vals = new Array(n);
			for (let i = 0; i < n; i++) {
				const l = b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3];
				o += 4;
				if (l === -1) vals[i] = null;
				else {
					vals[i] = d[i](b, o, l);
					o += l;
				}
			}
			return assembleObj(tree, vals);
		};
	}
	return (b, s) => {
		let o = (s | 0) + 2;
		const r = new Array(n);
		for (let i = 0; i < n; i++) {
			const l = b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3];
			o += 4;
			if (l === -1) r[i] = null;
			else {
				r[i] = d[i](b, o, l);
				o += l;
			}
		}
		return r;
	};
}
function jitMapper(cols, mode, map) {
	return compileRow(cols, mode, map);
}
/** Pick the mapper strategy for a `decode` setting (uncached: RowMappers caches). `'jit'` on a no-eval runtime throws (fail fast). */
function buildMapperFactory(decode = "auto", hasEval = isEvalAvailable()) {
	if (decode === "interpreted") return interpretedMapper;
	if (decode === "jit") {
		if (!hasEval) throw new Error("@drizzle/postgres: decode:'jit' needs eval (new Function), which this runtime disallows — use decode:'interpreted' or 'auto'");
		return jitMapper;
	}
	return hasEval ? jitMapper : interpretedMapper;
}
const MAX_MAPPERS = 1024;
function remember(map, key, value) {
	if (map.size >= MAX_MAPPERS) map.delete(map.keys().next().value);
	map.set(key, value);
	return value;
}
const MAX_SEEN = 16;
/** Values remembered under the exact bytes that described them: a RowDescription body, or /neon-http's
*  `fields` JSON. A lookup compares bytes in place, so a repeat costs no string, no hash and no parse.
*  The bytes are copied on `add`, so the caller's buffer may be a view that is reused afterwards. */
var SeenBytes = class {
	list = [];
	/** The entry whose bytes sit at `raw[at…]`. `end` is where they must stop. Pass -1 when the end is not
	*  known yet: that is only right for bytes that delimit themselves (one whole JSON value), where a
	*  match at `at` cannot be the start of a longer value. */
	find(raw, at, end) {
		const list = this.list;
		for (let k = 0; k < list.length; k++) {
			const e = list[k];
			const n = e.bytes.length;
			if (end < 0 ? at + n > raw.length : end - at !== n) continue;
			if (raw.compare(e.bytes, 0, n, at, at + n) === 0) return e;
		}
	}
	add(raw, at, end, value) {
		if (this.list.length < MAX_SEEN) this.list.push({
			bytes: Buffer.from(raw.subarray(at, end)),
			value
		});
	}
};
addBrand(SeenBytes, "SeenBytes");
var RowArena = class {
	buf = Buffer.allocUnsafe(2048);
	pos = 0;
	start = 0;
	nextSize = 8192;
	ensure(n) {
		if (this.pos + n <= this.buf.length) return;
		const used = this.pos - this.start;
		const nb = Buffer.allocUnsafe(Math.max(this.nextSize, used + n));
		if (this.nextSize < 262144) this.nextSize *= 2;
		this.buf.copy(nb, 0, this.start, this.pos);
		this.buf = nb;
		this.start = 0;
		this.pos = used;
	}
	begin() {
		this.start = this.pos;
		this.ensure(2);
		this.pos += 2;
	}
	push(s) {
		if (s === null) {
			this.ensure(4);
			this.buf.writeInt32BE(-1, this.pos);
			this.pos += 4;
			return;
		}
		this.ensure(4 + (s.length <= 256 ? s.length * 3 : Buffer.byteLength(s, "utf8")));
		const n = this.buf.write(s, this.pos + 4, "utf8");
		this.buf.writeInt32BE(n, this.pos);
		this.pos += 4 + n;
	}
	/** A cell whose bytes already are its PG text: `src[start…end)`. */
	pushSlice(src, start, end) {
		const n = end - start;
		this.ensure(4 + n);
		this.buf.writeInt32BE(n, this.pos);
		src.copy(this.buf, this.pos + 4, start, end);
		this.pos += 4 + n;
	}
	end(ncols) {
		this.buf.writeInt16BE(ncols, this.start);
		return this.buf.subarray(this.start, this.pos);
	}
};
addBrand(RowArena, "RowArena");
/** Row mappers for one client: a standalone Connection, a Pool (shared by its connections), or an HTTP
*  client. Never process-wide: two clients may point at different databases, where the same type (an
*  extension type, enum, domain) has a different OID. Lookups, cheapest first:
*    plan    — a declared shape object -> its plan (identity, no key)
*    forDesc — a RowDescription's raw bytes -> mapper (one map per text/binary × mode)
*    fieldsFor — a RowDescription's raw bytes -> its parsed fields
*    forCols — resolved columns -> mapper (one map per mode); the only place mappers are compiled
*  (Named statement re-executions skip all of these: their mappers sit in slots on the connection's
*  prepared-statement entries.) */
var RowMappers = class {
	decoders;
	shapes = /* @__PURE__ */ new WeakMap();
	build;
	byCols = {
		object: /* @__PURE__ */ new Map(),
		array: /* @__PURE__ */ new Map()
	};
	byDesc = {
		text: {
			object: /* @__PURE__ */ new Map(),
			array: /* @__PURE__ */ new Map()
		},
		binary: {
			object: /* @__PURE__ */ new Map(),
			array: /* @__PURE__ */ new Map()
		}
	};
	seenDesc = {
		text: {
			object: new SeenBytes(),
			array: new SeenBytes()
		},
		binary: {
			object: new SeenBytes(),
			array: new SeenBytes()
		}
	};
	seenFields = new SeenBytes();
	constructor(decode, decoders, hasEval = isEvalAvailable()) {
		this.decoders = decoders;
		this.build = buildMapperFactory(decode, hasEval);
	}
	/** Mapper for resolved columns. */
	forCols(cols, mode) {
		const map = this.byCols[mode];
		const key = colsKey(cols, mode === "object");
		return map.get(key) ?? remember(map, key, this.build(cols, mode, this.decoders));
	}
	/** The parsed fields of a RowDescription body. A description seen before returns the array parsed
	*  the first time, so every result with that layout shares one array. It is frozen for that reason. */
	fieldsFor(desc) {
		const hit = this.seenFields.find(desc, 0, desc.length);
		if (hit) return hit.value;
		const fields = parseRowDescription(desc);
		for (let i = 0; i < fields.length; i++) Object.freeze(fields[i]);
		Object.freeze(fields);
		this.seenFields.add(desc, 0, desc.length, fields);
		return fields;
	}
	/** Mapper for a RowDescription body. `cols` resolves its columns, called only on a miss. */
	forDesc(desc, binary, mode, cols) {
		const seen = this.seenDesc[binary ? "binary" : "text"][mode];
		const hit = seen.find(desc, 0, desc.length);
		if (hit) return hit.value;
		const mapper = this.forDescKey(desc.toString("latin1"), binary, mode, cols);
		seen.add(desc, 0, desc.length, mapper);
		return mapper;
	}
	/** The same, for a column description the caller already holds as a string (the RowDescription
	*  bytes as latin1, or /neon-http's `fields` JSON). Any string works if it determines the columns
	*  exactly; one client must use one kind of string. */
	forDescKey(key, binary, mode, cols) {
		const map = this.byDesc[binary ? "binary" : "text"][mode];
		return map.get(key) ?? remember(map, key, this.forCols(cols(), mode));
	}
	/** The plan for a declared shape. `resolve` turns it into columns, called only on a miss. */
	plan(shape, resolve) {
		let p = this.shapes.get(shape);
		if (p === void 0) {
			const cols = resolve();
			p = {
				cols,
				resultFormat: cols.map((c) => c.format === "binary" ? 1 : 0),
				deferred: cols.some((c) => c.oid === 0)
			};
			this.shapes.set(shape, p);
		}
		return p;
	}
	/** The columns of a shape plan as the server really returns them: 'unknown' ones filled in, and one whose
	*  declared type differs read by its real type. The work is done once per plan and column layout; after that
	*  this is one WeakMap lookup. Throws a ShapeMismatchError for a column that can't give its declared value. */
	reconciled(p, fields, resolve) {
		const known = (p.byFields ??= /* @__PURE__ */ new WeakMap()).get(fields);
		if (known) return known;
		const cols = reconcileCols(p.cols, fields);
		const plan = cols === p.cols ? p : { cols: resolve(cols) };
		p.byFields.set(fields, plan);
		return plan;
	}
	/** The mapper of {@link reconciled} in `mode`, compiled once. */
	reconciledMapper(plan, mode) {
		return plan[mode] ??= this.forCols(plan.cols, mode);
	}
	/** The mapper for a non-deferred plan in `mode`, compiled once per plan. */
	planMapper(p, mode) {
		return p[mode] ??= this.forCols(p.cols, mode);
	}
};
addBrand(RowMappers, "RowMappers");
//#endregion
export { RowArena, RowMappers, SeenBytes, buildMapperFactory, isEvalAvailable };
