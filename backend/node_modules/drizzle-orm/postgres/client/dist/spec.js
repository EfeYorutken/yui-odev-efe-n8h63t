import { isCustomMarker } from "./registry.js";
import { HALFVEC_DEF, SPARSEVEC_DEF, VECTOR_DEF } from "./geo.js";
import { isCollectMarker, isJsonMarker, isNullableMarker, isTransformMarker, specEntries, splitType, validateJsonSpec } from "./json.js";
import { BINARY_FAST } from "./decode.js";
//#region src/spec.ts
const TYPE_OID = {
	int2: 21,
	smallint: 21,
	int4: 23,
	int: 23,
	integer: 23,
	serial: 23,
	oid: 26,
	int8: 20,
	bigint: 20,
	float4: 700,
	real: 700,
	float8: 701,
	"double precision": 701,
	numeric: 1700,
	decimal: 1700,
	money: 790,
	bool: 16,
	boolean: 16,
	text: 25,
	varchar: 1043,
	bpchar: 1042,
	char: 18,
	name: 19,
	json: 114,
	jsonb: 3802,
	bytea: 17,
	uuid: 2950,
	date: 1082,
	time: 1083,
	timestamp: 1114,
	timestamptz: 1184,
	interval: 1186,
	point: 600,
	line: 628,
	box: 603
};
const ARRAY_OID = {
	16: 1e3,
	21: 1005,
	23: 1007,
	26: 1028,
	20: 1016,
	700: 1021,
	701: 1022,
	1700: 1231,
	790: 791,
	25: 1009,
	1043: 1015,
	1042: 1014,
	18: 1002,
	19: 1003,
	114: 199,
	3802: 3807,
	17: 1001,
	2950: 2951,
	1082: 1182,
	1083: 1183,
	1114: 1115,
	1184: 1185,
	1186: 1187,
	628: 629,
	600: 1017,
	603: 1020
};
/** Resolve ONE declared param type ('int8', 'text[]', or a raw OID) to its wire OID. */
function paramTypeOid(t) {
	if (typeof t === "number") return t;
	const arr = t.endsWith("[]");
	const base = TYPE_OID[(arr ? t.slice(0, -2) : t).toLowerCase()];
	if (base === void 0) throw new Error(`@drizzle/postgres: unknown param type ${JSON.stringify(t)} (known: ${Object.keys(TYPE_OID).join(", ")}, each also with [])`);
	if (!arr) return base;
	const a = ARRAY_OID[base];
	if (a === void 0) throw new Error(`@drizzle/postgres: no array type known for ${JSON.stringify(t)}`);
	return a;
}
const resolvedParams = /* @__PURE__ */ new WeakMap();
function resolveParamTypes(ts) {
	let r = resolvedParams.get(ts);
	if (!r) {
		r = ts.map(paramTypeOid);
		resolvedParams.set(ts, r);
	}
	return r;
}
/** Resolve a ShapeSpec into columns (name + wire OID + optional JS target / JSON marker / array / nesting path
*  / transform). Collect() flattens into several path-tagged columns; Transform() attaches an xform closure;
*  Nullable() marks a Collect field non-required. Emitted in DFS pre-order = the SELECT's wire column order. */
function shapeCols(spec) {
	const out = [];
	const walk = (s, path, gn) => {
		for (const [name, t] of specEntries(s)) {
			if (isCollectMarker(t)) {
				walk(t.spec, [...path, name], [...gn, t.nullable]);
				continue;
			}
			let m = t;
			let nullable = false;
			if (isNullableMarker(m)) {
				nullable = true;
				m = m.inner;
			}
			let xform, xformId;
			if (isTransformMarker(m)) {
				xform = m.fn;
				xformId = m.id;
				m = m.type;
			}
			const col = resolveLeaf(name, m);
			if (path.length) {
				col.path = [...path];
				col.groupNullable = [...gn];
			}
			if (nullable) col.nullable = true;
			if (xform) {
				col.xform = xform;
				col.xformId = xformId;
			}
			out.push(col);
		}
	};
	walk(spec, [], []);
	return out;
}
const PGVECTOR_DEFS = /* @__PURE__ */ new Map([
	["vector", VECTOR_DEF],
	["halfvec", HALFVEC_DEF],
	["sparsevec", SPARSEVEC_DEF]
]);
/** Resolve a single non-nesting leaf (a scalar/array TypeSpec, a Json marker, or a defineType
*  marker) to a CodegenCol. */
function resolveLeaf(name, t) {
	if (isCustomMarker(t)) return t.isArray ? {
		name,
		oid: 0,
		array: {
			elem: 0,
			js: t.target,
			custom: t.__customType
		}
	} : {
		name,
		oid: 0,
		js: t.target,
		custom: t.__customType
	};
	if (isJsonMarker(t)) {
		validateJsonSpec(t.spec);
		return {
			name,
			oid: t.type === "jsonb" ? 3802 : 114,
			json: t
		};
	}
	if (t === "unknown") return {
		name,
		oid: 0
	};
	{
		const { pg, js } = splitType(t);
		const def = PGVECTOR_DEFS.get(pg.toLowerCase());
		if (def) return {
			name,
			oid: 0,
			js,
			custom: def
		};
	}
	const { pg, js } = splitType(t);
	if (pg.endsWith("[]")) {
		const elemName = pg.slice(0, -2).toLowerCase();
		const extDef = PGVECTOR_DEFS.get(elemName);
		if (extDef) return {
			name,
			oid: 0,
			array: {
				elem: 0,
				js,
				custom: extDef
			}
		};
		const elem = TYPE_OID[elemName];
		if (elem === void 0) throw new Error(`@drizzle/postgres: unknown array element type ${JSON.stringify(elemName)} for column "${name}" in shape (known: ${Object.keys(TYPE_OID).join(", ")})`);
		const arrayOid = ARRAY_OID[elem];
		if (arrayOid === void 0) throw new Error(`@drizzle/postgres: no array type known for ${JSON.stringify(pg)}`);
		return {
			name,
			oid: arrayOid,
			array: {
				elem,
				js
			}
		};
	}
	const oid = TYPE_OID[pg.toLowerCase()];
	if (oid === void 0) throw new Error(`@drizzle/postgres: unknown type ${JSON.stringify(pg)} for column "${name}" in shape (known: ${Object.keys(TYPE_OID).join(", ")})`);
	const binaryUnsafe = js === "string" && oid !== 20;
	let binary = BINARY_FAST.has(oid) && !binaryUnsafe;
	if (oid === 700) binary = js === "precise";
	return binary ? {
		name,
		oid,
		js,
		format: "binary"
	} : {
		name,
		oid,
		js
	};
}
/** Fill 'unknown' (oid 0) shape columns with the REAL type OIDs the server reported, positionally.
*  `'unknown'` is the shape contract for "you tell me: use the OID from the result", so EVERY transport
*  must run this before planning decoders — otherwise the column decodes as raw text (count(*) as "2",
*  `jsonb -> 'k'` as "\"v\"", …). The field shape differs per transport (wire/http: `dataTypeOid`,
*  neon-http: `dataTypeID`), so the OID is read through `oidOf`. Allocation-free when nothing defers. */
function mergeUnknownCols(cols, fields, oidOf) {
	for (let i = 0; i < cols.length; i++) {
		if (cols[i].oid !== 0) continue;
		return cols.map((c, j) => {
			if (c.oid !== 0) return c;
			const f = fields[j];
			return {
				...c,
				oid: f === void 0 ? 0 : oidOf(f)
			};
		});
	}
	return cols;
}
/** A shape's columns with binary downgraded to text, for the HTTP drivers: their protocols only carry text. */
function shapeTextCols(shape) {
	return (typeof shape === "function" ? shape.$cols : shapeCols(shape)).map((c) => c.format === "binary" ? {
		...c,
		format: "text"
	} : c);
}
//#endregion
export { ARRAY_OID, mergeUnknownCols, paramTypeOid, resolveParamTypes, shapeCols, shapeTextCols };
