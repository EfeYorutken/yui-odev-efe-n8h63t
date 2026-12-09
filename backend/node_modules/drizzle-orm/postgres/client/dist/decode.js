import { customAt, customLeafFor } from "./registry.js";
import { extAt, extLeafFor } from "./geo.js";
import { BIN_TS_MS_EXPR, PG_EPOCH_MS, binTimestampMs, instantFromBytes, instantFromString, instantSnippet, nonIsoTemporal, nonIsoTemporalThrow } from "./temporal.js";
import { buildJsonWalk, genJsonParsers, specNeedsWalk } from "./json.js";
import { parseJsonBuffer } from "./jsonparse.js";
//#region src/decode.ts
const asString = (b) => b.toString("utf8");
const asNumber = (b) => Number(b.toString("utf8"));
const asBool = (b) => b[0] === 116;
const asJson = (b) => JSON.parse(b.toString("utf8"));
const asBytea = (b) => {
	const s = b.toString("utf8");
	return s.startsWith("\\x") ? Buffer.from(s.slice(2), "hex") : Buffer.from(s, "utf8");
};
/** OID -> decoder. Anything not listed (int8=20, numeric=1700, timestamps, arrays,
*  uuid, ...) falls back to a UTF-8 string. */
const defaultDecoders = /* @__PURE__ */ new Map([
	[16, asBool],
	[17, asBytea],
	[21, asNumber],
	[23, asNumber],
	[26, asNumber],
	[700, asNumber],
	[701, asNumber],
	[114, asJson],
	[3802, asJson]
]);
const jsonSourceSupported = (() => {
	try {
		let ok = false;
		JSON.parse("{\"x\":1}", function(_k, v, ctx) {
			if (ctx && typeof ctx.source === "string") ok = true;
			return v;
		});
		return ok;
	} catch {
		return false;
	}
})();
function bigintReviver(as) {
	return (_k, v, ctx) => typeof v === "number" && Number.isInteger(v) && !Number.isSafeInteger(v) && ctx && typeof ctx.source === "string" && /^-?\d+$/.test(ctx.source) ? as === "bigint" ? BigInt(ctx.source) : ctx.source : v;
}
const BIG_INT = /(?<![\d.eE+-])-?\d{16}(?!\d*[.eE])/;
/** JSON text -> value with integers past 2^53 kept exact (as digit strings or BigInts, per `mode`). The
*  common case (no big integer) is native JSON.parse; only flagged values pay the exact path: the
*  source-text reviver, or the pure-JS buffer parser when ctx.source is unavailable. `b` is the same text
*  as bytes when the caller already has them. */
function bigintJsonParser(mode) {
	if (jsonSourceSupported) {
		const rev = bigintReviver(mode);
		return (s) => BIG_INT.test(s) ? JSON.parse(s, rev) : JSON.parse(s);
	}
	return (s, b) => {
		if (!BIG_INT.test(s)) return JSON.parse(s);
		const buf = b ?? Buffer.from(s, "utf8");
		return parseJsonBuffer(buf, 0, buf.length, mode);
	};
}
/** The json/jsonb decoder for a given jsonBigints mode. 'number' = plain native JSON.parse.
*  'string'/'bigint' keep integers past 2^53 exact (see bigintJsonParser). Order-independent (covers
*  jsonb). Only whole integers are preserved; high-precision *decimals* still need a declared
*  Json({x:'numeric'}). */
function jsonDecoder(mode) {
	if (mode === "number") return asJson;
	const parse = bigintJsonParser(mode);
	return (b) => parse(b.toString("utf8"), b);
}
function buildDecoders(overrides, jsonBigints = "number") {
	if (!overrides && jsonBigints === "number") return defaultDecoders;
	const m = new Map(defaultDecoders);
	if (jsonBigints !== "number") {
		const d = jsonDecoder(jsonBigints);
		m.set(114, d);
		m.set(3802, d);
		const arr = parseArrayLiteral(bigintJsonParser(jsonBigints));
		const ad = (b) => arr(b.toString("utf8"));
		m.set(199, ad);
		m.set(3807, ad);
	}
	if (overrides) for (const [oid, fn] of Object.entries(overrides)) m.set(Number(oid), fn);
	return m;
}
const decoderFor = (oid, map) => map.get(oid) ?? asString;
const ELEM_OID = {
	1e3: 16,
	1005: 21,
	1007: 23,
	1028: 26,
	1016: 20,
	1021: 700,
	1022: 701,
	1231: 1700,
	791: 790,
	1009: 25,
	1015: 1043,
	1014: 1042,
	1002: 18,
	1003: 19,
	199: 114,
	3807: 3802,
	1001: 17,
	2951: 2950,
	1182: 1082,
	1183: 1083,
	1115: 1114,
	1185: 1184,
	1187: 1186,
	629: 628,
	1017: 600
};
const strLeaf = (s) => s;
const numLeaf = (s) => Number(s);
const bigIntLeaf = (s) => BigInt(s);
const boolLeaf = (s) => s === "t";
const jsonLeaf = (s) => JSON.parse(s);
const byteaLeaf = (s) => s.charCodeAt(0) === 92 && s.charCodeAt(1) === 120 ? Buffer.from(s.slice(2), "hex") : Buffer.from(s, "utf8");
/** ms-since-epoch from a PG temporal text element (src/temporal.ts) so array Date values are bit-identical
*  to the scalar timestamp path. ±infinity -> NaN (Invalid Date); non-ISO text throws (nonIsoTemporal). */
const parseInstantMs = (s) => {
	const ms = instantFromString(s);
	if (ms === void 0) throw nonIsoTemporal(s);
	return ms;
};
/** Element OID (+ optional element :target) -> leaf decoder, mirroring the scalar pickText/defaultJs defaults. */
function elemLeafFor(elemOid, js) {
	const ext = extLeafFor(elemOid, js);
	if (ext) return ext;
	switch (elemOid) {
		case 16: return boolLeaf;
		case 17: return byteaLeaf;
		case 20: return js === "number" ? numLeaf : js === "string" ? strLeaf : bigIntLeaf;
		case 21:
		case 23:
		case 26:
		case 700:
		case 701: return numLeaf;
		case 1700: return js === "number" ? numLeaf : js === "bigint" ? bigIntLeaf : strLeaf;
		case 790: return js === "number" ? numLeaf : strLeaf;
		case 114:
		case 3802: return jsonLeaf;
		case 1082:
		case 1114:
		case 1184: return js === "ms" ? parseInstantMs : js === "string" ? strLeaf : (s) => new Date(parseInstantMs(s));
		default: return strLeaf;
	}
}
/** Parse a PG array text literal ('{…}') into a nested JS array (inverse of arrayLiteral). Honors nesting,
*  empty {}, unquoted bare NULL -> null, quoted backslash-escaped elements, and a leading [lb:ub]= prefix.
*  `delim` is the element type's typdelim — ',' for almost everything, but ':' for PostGIS
*  geometry/geography and ';' for box, which emit '{a:b}' / '{a;b}'. */
function parseArrayLiteral(decodeLeaf, delim = ",") {
	return (text) => {
		let i = 0;
		if (text[0] === "[") {
			const eq = text.indexOf("=");
			if (eq >= 0) i = eq + 1;
		}
		function arr() {
			const out = [];
			i++;
			while (i < text.length) {
				const c = text[i];
				if (c === "}") {
					i++;
					break;
				}
				if (c === delim) {
					i++;
					continue;
				}
				if (c === "{") {
					out.push(arr());
					continue;
				}
				if (c === "\"") {
					i++;
					let s = "";
					while (i < text.length) {
						const ch = text[i];
						if (ch === "\\") {
							s += text[i + 1];
							i += 2;
							continue;
						}
						if (ch === "\"") {
							i++;
							break;
						}
						s += ch;
						i++;
					}
					out.push(decodeLeaf(s));
					continue;
				}
				let j = i;
				while (j < text.length && text[j] !== delim && text[j] !== "}") j++;
				const raw = text.slice(i, j);
				i = j;
				out.push(raw === "NULL" ? null : decodeLeaf(raw));
			}
			return out;
		}
		return arr();
	};
}
/** Whole-value Decoder for an array column, by ELEMENT type (works for extension elements whose
*  array OID is per-database — the shape's declared element drives the decode). */
function arrayDecoderForElem(elem, js, custom) {
	const parse = custom ? parseArrayLiteral(customLeafFor(custom, js), custom.delim) : elem === void 0 ? parseArrayLiteral(strLeaf) : parseArrayLiteral(elemLeafFor(elem, js), elem === 603 ? ";" : ",");
	return (b) => parse(b.toString("utf8"));
}
/** Same, keyed by a STATIC array OID (built-in types). */
function arrayDecoderFor(arrayOid, js) {
	return arrayDecoderForElem(ELEM_OID[arrayOid], js);
}
/** `true` if the column or its array element carries a defineType() or pgvector definition. */
function hasTypeDefinition(col) {
	return col.custom !== void 0 || col.array?.custom !== void 0;
}
/**
* Bind array parser to known array OIDs
*/
function tagArrayCol(col) {
	if (col.array || col.json || hasTypeDefinition(col)) return col;
	const elem = ELEM_OID[col.oid];
	return elem === void 0 ? col : {
		...col,
		array: { elem }
	};
}
const byteaAt = (b, o, l) => {
	const s = b.toString("utf8", o, o + l);
	return s.startsWith("\\x") ? Buffer.from(s.slice(2), "hex") : Buffer.from(s, "utf8");
};
const DEBUG = !!process.env.DRIZZLE_POSTGRES_CODEGEN_DEBUG;
const HAS_UTF8_SLICE = typeof Buffer !== "undefined" && typeof Buffer.prototype.utf8Slice === "function";
const HAS_LATIN1_SLICE = typeof Buffer !== "undefined" && typeof Buffer.prototype.latin1Slice === "function";
const str = (from, to) => HAS_UTF8_SLICE ? `b.utf8Slice(${from}, ${to})` : `b.toString('utf8', ${from}, ${to})`;
const lat = (from, to) => HAS_LATIN1_SLICE ? `b.latin1Slice(${from}, ${to})` : `b.toString('latin1', ${from}, ${to})`;
const ASCII_COMMON = [
	20,
	1700,
	1082,
	1083,
	1114,
	1184,
	1186,
	2950
];
const ASCII_EXTRA = [
	774,
	829,
	650,
	869,
	1266,
	1560,
	1562,
	3220,
	600,
	601,
	602,
	603,
	604,
	628,
	718,
	3904,
	3906,
	3908,
	3910,
	3912,
	3926,
	4451,
	4532,
	4533,
	4534,
	4535,
	4536
];
const ASCII_SAFE = /* @__PURE__ */ new Set([...ASCII_COMMON, ...ASCII_EXTRA]);
const ASCII_TEXT = /* @__PURE__ */ new Set([
	...ASCII_SAFE,
	16,
	17,
	21,
	23,
	26,
	700,
	701,
	1e3,
	1001,
	1005,
	1007,
	1016,
	1028,
	1021,
	1022,
	1231,
	1182,
	1183,
	1115,
	1185,
	1187,
	1270,
	2951,
	1041,
	651
]);
const BINARY_FAST = /* @__PURE__ */ new Set([
	21,
	23,
	26,
	20,
	701,
	1082,
	1114,
	1184,
	17
]);
const readLen = "l = (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]; o += 4;";
const intFromBytes = (v) => `{ if (l > 16) { ${v} = Number(${lat("o", "o + l")}) } else { let p = o, s = false, x = 0; const e = o + l; if (b[p] === 45) { s = true; p++ } for (; p < e; p++) x = x * 10 + (b[p] - 48); ${v} = s ? -x : x } }`;
const POW10 = [
	1,
	10,
	100,
	1e3,
	1e4,
	1e5,
	1e6,
	1e7,
	1e8,
	1e9,
	1e10,
	1e11,
	0xe8d4a51000,
	0x9184e72a000,
	0x5af3107a4000,
	0x38d7ea4c68000,
	0x2386f26fc10000,
	0x16345785d8a0000,
	0xde0b6b3a7640000,
	0x8ac7230489e80000,
	0x56bc75e2d63100000,
	1e21,
	1e22
];
const f64FromBytes = (v) => `{ let p = o; const e = o + l; const c0 = b[p]; let neg = false;
    if (c0 === 45) { neg = true; p++ } else if (c0 === 43) { p++ }
    if (b[p] === 78 || b[p] === 110) { ${v} = NaN }
    else if (b[p] === 73 || b[p] === 105) { ${v} = neg ? -Infinity : Infinity }
    else {
      let sig = 0, nd = 0, fd = 0, dot = false, hard = false;
      for (; p < e; p++) { const c = b[p];
        if (c === 46) { dot = true; continue }
        if (c < 48 || c > 57) break;
        if (sig === 0 && c === 48) { if (dot) fd++; continue }
        if (nd < 15) { sig = sig * 10 + (c - 48); nd++; if (dot) fd++ } else { hard = true }
      }
      let exp = 0, es = 1;
      if (b[p] === 101 || b[p] === 69) { p++; if (b[p] === 45) { es = -1; p++ } else if (b[p] === 43) { p++ } for (; p < e; p++) { const c = b[p]; if (c < 48 || c > 57) break; exp = exp * 10 + (c - 48) } }
      const eff = es * exp - fd;
      if (hard || eff > 22 || eff < -22) { ${v} = Number(${lat("o", "o + l")}) }
      else { const r = eff >= 0 ? sig * P[eff] : sig / P[-eff]; ${v} = neg ? -r : r }
    } }`;
const INSTANT_OIDS = /* @__PURE__ */ new Set([
	1082,
	1114,
	1184
]);
const tsFromBytes = (v, kind) => `{ let ems, ok; ${instantSnippet("b", "o", "o + l", "ems", "ok")} if (!ok) ${nonIsoTemporalThrow("b.toString('latin1', o, o + l)")}; ${kind === "date" ? `${v} = new Date(ems)` : `${v} = ems`} }`;
function defaultJs(oid) {
	switch (oid) {
		case 16: return "bool";
		case 17: return "bytea";
		case 114:
		case 3802: return "json";
		case 21:
		case 23:
		case 26:
		case 700:
		case 701: return "number";
		case 20:
		case 1700:
		case 790: return "string";
		case 18:
		case 19:
		case 25:
		case 1042:
		case 1043:
		case 1082:
		case 1083:
		case 1114:
		case 1184:
		case 1186:
		case 2950: return "string";
		default: return ASCII_SAFE.has(oid) ? "string" : "helper";
	}
}
const INT_OIDS = /* @__PURE__ */ new Set([
	20,
	21,
	23,
	26
]);
function inlineSnippet(oid, v, js) {
	if (!js && INSTANT_OIDS.has(oid)) js = "date";
	if (js === "date" || js === "ms") {
		if (INSTANT_OIDS.has(oid)) return [tsFromBytes(v, js), `temporal :${js}`];
		js = "string";
	}
	if (js === "bigint" || !js && oid === 20) return [`${v} = BigInt(${lat("o", "o + l")})`, "int8 bigint"];
	if (oid === 700 && js !== "string") {
		const base = f64FromBytes(v);
		return js === "precise" ? [`${base} ${v} = Math.fround(${v})`, "float4 :precise"] : [base, "float4 :pretty"];
	}
	switch (js ?? defaultJs(oid)) {
		case "number":
			if (INT_OIDS.has(oid)) return [intFromBytes(v), js ? "int<-bytes :number" : "int<-bytes"];
			return [f64FromBytes(v), js ? "f64<-bytes :number" : "float<-bytes"];
		case "string": {
			const ascii = ASCII_SAFE.has(oid);
			return [`${v} = ${(ascii ? lat : str)("o", "o + l")}`, (js ? "string :string" : "string") + (ascii ? " (latin1)" : "")];
		}
		case "latin1": return [`${v} = ${lat("o", "o + l")}`, "string :latin1"];
		case "bool": return [`${v} = b[o] === 116`, "bool"];
		case "json": return [`${v} = JSON.parse(${str("o", "o + l")})`, "json"];
		case "bytea": return [`{ const s = ${lat("o", "o + l")}; ${v} = s.charCodeAt(0) === 92 && s.charCodeAt(1) === 120 ? Buffer.from(s.slice(2), 'hex') : Buffer.from(s, 'utf8') }`, "bytea (latin1)"];
		default: return null;
	}
}
const RD64 = "const hi = (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3], lo = ((b[o + 4] << 24) | (b[o + 5] << 16) | (b[o + 6] << 8) | b[o + 7]) >>> 0";
function binarySnippet(oid, v, js) {
	switch (oid) {
		case 16: return [`${v} = b[o] === 1`, "bool bin"];
		case 21: return [`${v} = b.readInt16BE(o)`, "int2 bin"];
		case 23: return [`${v} = b.readInt32BE(o)`, "int4 bin"];
		case 26: return [`${v} = b.readUInt32BE(o)`, "oid bin"];
		case 20: return js === "number" ? [`{ ${RD64}; ${v} = hi * 4294967296 + lo }`, "int8 bin :number"] : js === "string" ? [`{ ${RD64}; const n = hi * 4294967296 + lo; ${v} = (n >= -9007199254740991 && n <= 9007199254740991) ? '' + n : b.readBigInt64BE(o).toString() }`, "int8 bin string"] : [`${v} = b.readBigInt64BE(o)`, "int8 bin bigint"];
		case 700: return [`${v} = b.readFloatBE(o)`, "float4 bin"];
		case 701: return [`${v} = b.readDoubleBE(o)`, "float8 bin (exact)"];
		case 1114:
		case 1184: {
			const ms = BIN_TS_MS_EXPR;
			return js === "ms" ? [`{ ${RD64}; ${v} = ${ms} }`, "timestamp bin :ms"] : [`{ ${RD64}; ${v} = new Date(${ms}) }`, "timestamp bin :date"];
		}
		case 1082: {
			const ms = `b.readInt32BE(o) * 86400000 + ${PG_EPOCH_MS}`;
			return js === "ms" ? [`${v} = ${ms}`, "date bin :ms"] : [`${v} = new Date(${ms})`, "date bin :date"];
		}
		case 2950: return [`{ const h = b.toString('hex', o, o + 16); ${v} = h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20, 32) }`, "uuid bin"];
		case 17: return [`{ const c = Buffer.allocUnsafe(l); b.copy(c, 0, o, o + l); ${v} = c }`, "bytea bin"];
		case 18:
		case 19:
		case 25:
		case 1042:
		case 1043: return [`${v} = ${str("o", "o + l")}`, "text bin"];
		default: return null;
	}
}
function helperFor(oid, map) {
	if (oid === 17 && map.get(17) === defaultDecoders.get(17)) return byteaAt;
	const dec = decoderFor(oid, map);
	return (b, o, l) => dec(b.subarray(o, o + l));
}
/** Helper decoder for a column: an array column ('{…}' text) decodes via arrayDecoderFor with its element
*  target — UNLESS the user overrode that array OID via config.types (map.has), which wins in both mappers
*  (interpreted checks the override first). Every scalar column keeps the OID-keyed helperFor path. */
function helperForCol(col, map) {
	const customDecoder = customAt(col);
	if (customDecoder) return customDecoder;
	if (col.array && (col.array.custom || !map.has(col.oid))) {
		const dec = arrayDecoderForElem(col.array.elem, col.array.js, col.array.custom);
		return (b, o, l) => dec(b.subarray(o, o + l));
	}
	if (!map.has(col.oid)) {
		const ext = extAt(col);
		if (ext) return ext;
	}
	return helperFor(col.oid, map);
}
const NO_CUSTOM = /* @__PURE__ */ new Set();
function customOidsOf(map) {
	if (map === defaultDecoders) return NO_CUSTOM;
	const s = /* @__PURE__ */ new Set();
	for (const [oid, fn] of map) if (fn !== defaultDecoders.get(oid)) s.add(oid);
	return s;
}
function jsonPrep(cols) {
	const markers = cols.filter((c) => c.json).map((c) => c.json);
	if (!markers.length) return {
		header: "",
		plan: /* @__PURE__ */ new Map()
	};
	const { plan } = genJsonParsers(markers);
	return {
		header: "",
		plan
	};
}
function columnLines(out, col, i, ind, helperCols, plan, custom, xforms) {
	const v = `v${i}`;
	if (col.format === "binary") {
		const bin = binarySnippet(col.oid, v, col.js);
		if (!bin) throw new Error(`decode2: no binary decoder for oid ${col.oid} (request text format for this column)`);
		if (DEBUG) out.push(`${ind}// ${JSON.stringify(col.name)} oid=${col.oid} binary (${bin[1]})`);
		out.push(`${ind}${readLen} let ${v} = null;`);
		out.push(`${ind}if (l !== -1) { ${bin[0]}; o += l }`);
		return;
	}
	if (col.json) {
		const pl = plan.get(col.json);
		if (DEBUG) out.push(`${ind}// ${JSON.stringify(col.name)} (${pl.fast ? "json fast: JSON.parse" : `json shaped: positional ${col.json.type}`})`);
		out.push(`${ind}${readLen} let ${v} = null;`);
		out.push(pl.fast ? `${ind}if (l !== -1) { ${v} = JSON.parse(${str("o", "o + l")}); o += l }` : `${ind}if (l !== -1) { let jb = b, jp = o, je = o + l; ${pl.inline(v)} o += l }`);
		if (pl.transformWalk) {
			const k = xforms.length;
			xforms.push(pl.transformWalk);
			out.push(`${ind}${v} = X[${k}](${v});`);
		}
		return;
	}
	const inl = col.array || hasTypeDefinition(col) || custom.has(col.oid) ? null : inlineSnippet(col.oid, v, col.js);
	const kind = inl ? inl[1] : col.array ? `${col.oid} array[]` : "helper";
	if (DEBUG) out.push(`${ind}// ${JSON.stringify(col.name)} oid=${col.oid}${col.js ? " :" + col.js : ""} (${kind})`);
	out.push(`${ind}${readLen} let ${v} = null;`);
	if (inl) out.push(`${ind}if (l !== -1) { ${inl[0]}; o += l }`);
	else {
		const hi = helperCols.length;
		helperCols.push(col);
		out.push(`${ind}if (l !== -1) { ${v} = d[${hi}](b, o, l); o += l }`);
	}
}
const litKey = (k) => k === "__proto__" ? "[\"__proto__\"]" : JSON.stringify(k);
/** Value expr for column i: `X[k](v_i)` when it has a Transform (SKIPPED for NULL cells — null stays null), else the raw temp `v_i`. */
function colVal(col, i, xforms) {
	if (!col.xform) return `v${i}`;
	const k = xforms.length;
	xforms.push(col.xform);
	return `(v${i} === null ? null : X[${k}](v${i}))`;
}
/** Build a (possibly nested) object literal from ordered cols with `path` nesting (Collect groups). A group
*  auto-nulls when any REQUIRED (non-nullable) leaf's RAW temp is null, or (all-Nullable groups) when EVERY field is null. The root never nulls. */
function buildObjectLiteral(cols, xforms) {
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
			col: c
		});
	});
	function body(node) {
		const parts = node.leaves.map((l) => `${litKey(l.key)}: ${colVal(l.col, l.i, xforms)}`);
		for (const g of node.groups) parts.push(`${litKey(g.key)}: ${group(g.node)}`);
		return `{ ${parts.join(", ")} }`;
	}
	function allIdx(node) {
		const out = node.leaves.map((l) => l.i);
		for (const g of node.groups) out.push(...allIdx(g.node));
		return out;
	}
	function group(node) {
		const b = body(node);
		if (!node.nullable) return b;
		const req = node.leaves.filter((l) => !l.col.nullable);
		if (req.length) return `(${req.map((l) => `v${l.i} === null`).join(" || ")}) ? null : ${b}`;
		const all = allIdx(node);
		return all.length ? `(${all.map((i) => `v${i} === null`).join(" && ")}) ? null : ${b}` : b;
	}
	return body(root);
}
const buildArrayLiteral = (cols, xforms) => "[" + cols.map((c, i) => colVal(c, i, xforms)).join(", ") + "]";
/** The row's return literal for the mode. Collect nesting requires object mode. */
function rowLiteral(cols, mode, xforms) {
	if (mode === "array") {
		if (cols.some((c) => c.path)) throw new Error("@drizzle/postgres: Collect() produces a nested object — use object mode (mode:\"array\" cannot nest)");
		return buildArrayLiteral(cols, xforms);
	}
	return buildObjectLiteral(cols, xforms);
}
function rowBuilderSource(cols, mode, custom = NO_CUSTOM) {
	const helperCols = [];
	const xforms = [];
	const { header, plan } = jsonPrep(cols);
	const lines = ["  let o = (s | 0) + 2, l;"];
	for (let i = 0; i < cols.length; i++) columnLines(lines, cols[i], i, "  ", helperCols, plan, custom, xforms);
	const ret = "  return " + rowLiteral(cols, mode, xforms) + ";";
	return {
		source: `function row(b, s) {\n  "use strict";${header}\n${lines.join("\n")}\n${ret}\n}`,
		helperCols,
		xforms
	};
}
function resultSetSource(cols, mode, custom = NO_CUSTOM) {
	const helperCols = [];
	const xforms = [];
	const { header, plan } = jsonPrep(cols);
	const decode = [];
	for (let i = 0; i < cols.length; i++) columnLines(decode, cols[i], i, "    ", helperCols, plan, custom, xforms);
	const assign = "    res[i] = " + rowLiteral(cols, mode, xforms) + ";";
	return {
		source: [
			"function rows(arr) {",
			"  \"use strict\";",
			"  const n = arr.length, res = new Array(n);",
			header,
			"  for (let i = 0; i < n; i++) {",
			"    const b = arr[i]; let o = 2, l;",
			...decode,
			assign,
			"  }",
			"  return res;",
			"}"
		].filter((x) => x !== "").join("\n"),
		helperCols,
		xforms
	};
}
let mapperSeq = 0;
function mapperSrcName(cols, mode) {
	const names = cols.map((c) => c.name).join("_").replace(/[^\w-]+/g, "").slice(0, 40) || "cols";
	return `postgres-mapper-${++mapperSeq}.${mode}.${names}.js`;
}
/** Compile a cached, monomorphic single-row builder (v2). */
function compileRow(cols, mode, map) {
	const { source, helperCols, xforms } = rowBuilderSource(cols, mode, customOidsOf(map));
	const helpers = helperCols.map((col) => helperForCol(col, map));
	const srcName = mapperSrcName(cols, mode);
	if (DEBUG) console.error(`\n[Drizzle Postgres decode2] ${mode} builder ${srcName} for (${cols.map((c) => c.name).join(", ")}):\n${source}\n`);
	const fn = new Function("d", "P", "X", `return (${source})\n//# sourceURL=${srcName}`)(helpers, POW10, xforms);
	Object.defineProperty(fn, "source", {
		value: source,
		enumerable: false
	});
	Object.defineProperty(fn, "sourceName", {
		value: srcName,
		enumerable: false
	});
	return fn;
}
/** Compile a cached, monomorphic WHOLE-RESULT-SET mapper (v2). */
function compileResultSet(cols, mode, map) {
	const { source, helperCols, xforms } = resultSetSource(cols, mode, customOidsOf(map));
	const helpers = helperCols.map((col) => helperForCol(col, map));
	const srcName = mapperSrcName(cols, mode);
	if (DEBUG) console.error(`\n[Drizzle Postgres decode2] ${mode} result-set mapper ${srcName} for (${cols.map((c) => c.name).join(", ")}):\n${source}\n`);
	const fn = new Function("d", "P", "X", `return (${source})\n//# sourceURL=${srcName}`)(helpers, POW10, xforms);
	Object.defineProperty(fn, "source", {
		value: source,
		enumerable: false
	});
	Object.defineProperty(fn, "sourceName", {
		value: srcName,
		enumerable: false
	});
	return fn;
}
const HAS_UTF8 = typeof Buffer !== "undefined" && typeof Buffer.prototype.utf8Slice === "function";
const HAS_LAT1 = typeof Buffer !== "undefined" && typeof Buffer.prototype.latin1Slice === "function";
const utf8 = HAS_UTF8 ? (b, o, l) => b.utf8Slice(o, o + l) : (b, o, l) => b.toString("utf8", o, o + l);
const lat1 = HAS_LAT1 ? (b, o, l) => b.latin1Slice(o, o + l) : (b, o, l) => b.toString("latin1", o, o + l);
const txtUtf8 = (b, o, l) => utf8(b, o, l);
const txtLatin1 = (b, o, l) => lat1(b, o, l);
const txtBool = (b, o) => b[o] === 116;
const txtJson = (b, o, l) => JSON.parse(utf8(b, o, l));
const txtBytea = (b, o, l) => {
	const s = lat1(b, o, l);
	return s.charCodeAt(0) === 92 && s.charCodeAt(1) === 120 ? Buffer.from(s.slice(2), "hex") : Buffer.from(s, "utf8");
};
const txtInt = (b, o, l) => {
	if (l > 16) return Number(lat1(b, o, l));
	let p = o, s = false, x = 0;
	const e = o + l;
	if (b[o] === 45) {
		s = true;
		p++;
	}
	for (; p < e; p++) x = x * 10 + (b[p] - 48);
	return s ? -x : x;
};
const txtBigInt = (b, o, l) => BigInt(lat1(b, o, l));
const txtF64 = (b, o, l) => {
	let p = o;
	const e = o + l;
	const c0 = b[p];
	let neg = false;
	if (c0 === 45) {
		neg = true;
		p++;
	} else if (c0 === 43) p++;
	if (b[p] === 78 || b[p] === 110) return NaN;
	if (b[p] === 73 || b[p] === 105) return neg ? -Infinity : Infinity;
	let sig = 0, nd = 0, fd = 0, dot = false, hard = false;
	for (; p < e; p++) {
		const c = b[p];
		if (c === 46) {
			dot = true;
			continue;
		}
		if (c < 48 || c > 57) break;
		if (sig === 0 && c === 48) {
			if (dot) fd++;
			continue;
		}
		if (nd < 15) {
			sig = sig * 10 + (c - 48);
			nd++;
			if (dot) fd++;
		} else hard = true;
	}
	let exp = 0, es = 1;
	if (b[p] === 101 || b[p] === 69) {
		p++;
		if (b[p] === 45) {
			es = -1;
			p++;
		} else if (b[p] === 43) p++;
		for (; p < e; p++) {
			const c = b[p];
			if (c < 48 || c > 57) break;
			exp = exp * 10 + (c - 48);
		}
	}
	const eff = es * exp - fd;
	if (hard || eff > 22 || eff < -22) return Number(lat1(b, o, l));
	const r = eff >= 0 ? sig * POW10[eff] : sig / POW10[-eff];
	return neg ? -r : r;
};
const txtF4Precise = (b, o, l) => Math.fround(txtF64(b, o, l));
const tsParse = (b, o, l) => {
	const ms = instantFromBytes(b, o, l);
	if (ms === void 0) throw nonIsoTemporal(b.toString("latin1", o, o + l));
	return ms;
};
const tsDate = (b, o, l) => new Date(tsParse(b, o, l));
const tsEpoch = (b, o, l) => tsParse(b, o, l);
const rd64 = (b, o) => {
	const hi = b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3], lo = (b[o + 4] << 24 | b[o + 5] << 16 | b[o + 6] << 8 | b[o + 7]) >>> 0;
	return hi * 4294967296 + lo;
};
const binBool = (b, o) => b[o] === 1;
const binInt2 = (b, o) => b.readInt16BE(o);
const binInt4 = (b, o) => b.readInt32BE(o);
const binOid = (b, o) => b.readUInt32BE(o);
const binFloat4 = (b, o) => b.readFloatBE(o);
const binFloat8 = (b, o) => b.readDoubleBE(o);
const binInt8Num = (b, o) => rd64(b, o);
const binInt8Str = (b, o) => {
	const n = rd64(b, o);
	return n >= -9007199254740991 && n <= 9007199254740991 ? "" + n : b.readBigInt64BE(o).toString();
};
const binInt8BigInt = (b, o) => b.readBigInt64BE(o);
const binTsEpoch = (b, o) => binTimestampMs(b, o);
const binTsDate = (b, o) => new Date(binTimestampMs(b, o));
const binDateEpoch = (b, o) => b.readInt32BE(o) * 864e5 + PG_EPOCH_MS;
const binDateDate = (b, o) => new Date(b.readInt32BE(o) * 864e5 + PG_EPOCH_MS);
const binBytea = (b, o, l) => {
	const c = Buffer.allocUnsafe(l);
	b.copy(c, 0, o, o + l);
	return c;
};
const binUuid = (b, o) => {
	const h = b.toString("hex", o, o + 16);
	return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20, 32);
};
const binText = (b, o, l) => utf8(b, o, l);
const wrap = (d) => (b, o, l) => d(b.subarray(o, o + l));
function pickBinary(oid, js) {
	switch (oid) {
		case 16: return binBool;
		case 21: return binInt2;
		case 23: return binInt4;
		case 26: return binOid;
		case 20: return js === "number" ? binInt8Num : js === "string" ? binInt8Str : binInt8BigInt;
		case 700: return binFloat4;
		case 701: return binFloat8;
		case 1114:
		case 1184: return js === "ms" ? binTsEpoch : binTsDate;
		case 1082: return js === "ms" ? binDateEpoch : binDateDate;
		case 2950: return binUuid;
		case 17: return binBytea;
		case 18:
		case 19:
		case 25:
		case 1042:
		case 1043: return binText;
		default: throw new Error(`@drizzle/postgres: no binary decoder for oid ${oid} (request text format for this column)`);
	}
}
function pickText(oid, js) {
	if (!js && INSTANT_OIDS.has(oid)) js = "date";
	if (js === "date" || js === "ms") {
		if (INSTANT_OIDS.has(oid)) return js === "date" ? tsDate : tsEpoch;
		js = "string";
	}
	if (js === "bigint" || !js && oid === 20) return txtBigInt;
	if (oid === 700 && js !== "string") {
		if (js === "precise") return txtF4Precise;
		js = void 0;
	}
	switch (js ?? defaultJs(oid)) {
		case "number": return INT_OIDS.has(oid) ? txtInt : txtF64;
		case "string": return ASCII_SAFE.has(oid) ? txtLatin1 : txtUtf8;
		case "latin1": return txtLatin1;
		case "bool": return txtBool;
		case "json": return txtJson;
		case "bytea": return txtBytea;
		default: return null;
	}
}
/** Resolve the CellDecoder for a column, mirroring decode2's dispatch exactly. */
function pickDecoder(col, map) {
	if (col.format === "binary") return pickBinary(col.oid, col.js);
	if (col.json) {
		const base = wrap(decoderFor(col.oid, map));
		if (!specNeedsWalk(col.json.spec)) return base;
		const walk = buildJsonWalk(col.json);
		return (b, o, l) => walk(base(b, o, l));
	}
	const customDecoder = customAt(col);
	if (customDecoder) return customDecoder;
	if (map !== defaultDecoders && !col.array?.custom) {
		const d = map.get(col.oid);
		if (d && d !== defaultDecoders.get(col.oid)) return wrap(d);
	}
	if (col.array) {
		const dec = arrayDecoderForElem(col.array.elem, col.array.js, col.array.custom);
		return (b, o, l) => dec(b.subarray(o, o + l));
	}
	const ext = extAt(col);
	if (ext) return ext;
	return pickText(col.oid, col.js) ?? wrap(decoderFor(col.oid, map));
}
const binNumericStr = (b, o) => {
	const nd = b.readUInt16BE(o), weight = b.readInt16BE(o + 2), sign = b.readUInt16BE(o + 4), dscale = b.readUInt16BE(o + 6);
	if (sign === 49152) return "NaN";
	if (sign === 53248) return "Infinity";
	if (sign === 61440) return "-Infinity";
	let s = sign === 16384 ? "-" : "";
	if (weight < 0 || nd === 0) s += "0";
	else for (let i = 0; i <= weight; i++) {
		const d = i < nd ? b.readUInt16BE(o + 8 + i * 2) : 0;
		s += i === 0 ? String(d) : String(d).padStart(4, "0");
	}
	if (dscale > 0) {
		let frac = "";
		for (let g = 0; frac.length < dscale; g++) {
			const i = weight + 1 + g;
			frac += i >= 0 && i < nd ? String(b.readUInt16BE(o + 8 + i * 2)).padStart(4, "0") : "0000";
		}
		s += "." + frac.slice(0, dscale);
	}
	return s;
};
const binArrayWith = (elem) => (b, o) => {
	const ndim = b.readInt32BE(o);
	if (ndim === 0) return [];
	let p = o + 12;
	const dims = new Array(ndim);
	for (let d = 0; d < ndim; d++) {
		dims[d] = b.readInt32BE(p);
		p += 8;
	}
	const read = (dim) => {
		const n = dims[dim], out = new Array(n);
		for (let i = 0; i < n; i++) {
			if (dim + 1 < ndim) {
				out[i] = read(dim + 1);
				continue;
			}
			const len = b.readInt32BE(p);
			p += 4;
			if (len === -1) out[i] = null;
			else {
				out[i] = elem(b, p, len);
				p += len;
			}
		}
		return out;
	};
	return read(0);
};
/** Binary-tuple decoder for a replication column, or null when the type has no binary read
*  (or a config.types text override claims the oid — binary bytes can't honor it). */
function replBinaryFor(oid, map) {
	if (map !== defaultDecoders) {
		const d = map.get(oid);
		if (d && d !== defaultDecoders.get(oid)) return null;
	}
	if (oid === 1700) return binNumericStr;
	if (oid === 114) {
		const d = decoderFor(oid, map);
		return (b, o, l) => d(b.subarray(o, o + l));
	}
	if (oid === 3802) {
		const d = decoderFor(oid, map);
		return (b, o, l) => d(b.subarray(o + 1, o + l));
	}
	const elemOid = ELEM_OID[oid];
	if (elemOid !== void 0) {
		const elem = replBinaryFor(elemOid, map);
		return elem ? binArrayWith(elem) : null;
	}
	try {
		return pickBinary(oid);
	} catch {
		return null;
	}
}
const BIN_TEXT_EXACT = /* @__PURE__ */ new Set([
	20,
	18,
	19,
	25,
	1042,
	1043,
	2950
]);
function replShapedLeaf(oid, map, js) {
	if (map !== defaultDecoders) {
		const d = map.get(oid);
		if (d && d !== defaultDecoders.get(oid)) return null;
	}
	if (oid === 1700) {
		if (js === "bigint") return (b, o, l) => BigInt(binNumericStr(b, o, l));
		if (js === "number") return (b, o, l) => Number(binNumericStr(b, o, l));
		return binNumericStr;
	}
	if (oid === 114 || oid === 3802) {
		const skip = oid === 3802 ? 1 : 0;
		if (js === "string" || js === "latin1") return (b, o, l) => utf8(b, o + skip, l - skip);
		const d = decoderFor(oid, map);
		return (b, o, l) => d(b.subarray(o + skip, o + l));
	}
	const elemOid = ELEM_OID[oid];
	if (elemOid !== void 0) {
		const elem = replShapedLeaf(elemOid, map, js);
		return elem ? binArrayWith(elem) : null;
	}
	if (js === "string" || js === "latin1") {
		if (oid === 21 || oid === 23 || oid === 26) {
			const d = pickBinary(oid);
			return (b, o, l) => "" + d(b, o, l);
		}
		if (!BIN_TEXT_EXACT.has(oid)) return null;
		js = "string";
	}
	if (oid === 700 && js !== "precise") return null;
	try {
		return pickBinary(oid, js);
	} catch {
		return null;
	}
}
/** Binary-tuple decoder for a shaped replication column, or null when binary can't honor the
*  declaration. Json() markers reuse the text decode path (the payload is the json text). */
function replBinaryForCol(col, map) {
	if (hasTypeDefinition(col)) return null;
	if (col.json) {
		const d = pickDecoder(col, map);
		return col.oid === 3802 ? (b, o, l) => d(b, o + 1, l - 1) : d;
	}
	if (col.array) {
		const elem = replShapedLeaf(col.array.elem, map, col.array.js);
		return elem ? binArrayWith(elem) : null;
	}
	return replShapedLeaf(col.oid, map, col.js);
}
//#endregion
export { ASCII_SAFE, ASCII_TEXT, BINARY_FAST, ELEM_OID, INSTANT_OIDS, INT_OIDS, arrayDecoderFor, arrayDecoderForElem, buildDecoders, compileResultSet, compileRow, decoderFor, defaultDecoders, defaultJs, hasTypeDefinition, jsonDecoder, jsonSourceSupported, parseArrayLiteral, pickDecoder, replBinaryFor, replBinaryForCol, resultSetSource, rowBuilderSource, tagArrayCol };
