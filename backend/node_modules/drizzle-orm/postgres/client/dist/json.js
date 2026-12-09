import { isCustomMarker } from "./registry.js";
import { instantFromString, instantSnippet } from "./temporal.js";
//#region src/json.ts
/** A json field's base type, unwrapping Transform(type, fn) to `type` (the fn is applied after decode). */
const jsonBase = (f) => isTransformMarker(f) ? f.type : f;
const INDEX_KEY = /^(0|[1-9][0-9]*)$/;
/** Spec entries in DECLARED order — the ONE way every consumer iterates a spec. Entries arrays
*  pass through (order is theirs; duplicate keys throw); object literals go through
*  Object.entries with a guard: an integer-string key was ALREADY moved to the front by JS
*  before Drizzle Postgres could see the object, so positional matching can't be trusted -> throw. */
function specEntries(s) {
	if (Array.isArray(s)) {
		const seen = /* @__PURE__ */ new Set();
		for (const [k] of s) {
			if (seen.has(k)) throw new Error(`@drizzle/postgres: duplicate shape key ${JSON.stringify(k)} in entries form`);
			seen.add(k);
		}
		return s;
	}
	const es = Object.entries(s);
	for (const [k] of es) if (INDEX_KEY.test(k) && +k < 4294967295) throw new Error(`@drizzle/postgres: shape key ${JSON.stringify(k)} is an integer string — JS enumerates integer keys first (in numeric order), so its written position in an object literal is already lost; use the entries form [[${JSON.stringify(k)}, …], …] or alias the column`);
	return es;
}
/** Declare a `json` column that is a single object of a known shape (keys in declared order). */
function Json(spec) {
	return {
		__json: "object",
		type: "json",
		spec
	};
}
/** Declare a `json` column that is an array of objects of a known shape (json_agg). */
function JsonArray(spec) {
	return {
		__json: "array",
		type: "json",
		spec
	};
}
/** Declare a `jsonb` column that is a single object (keys read in jsonb's sorted order). */
function Jsonb(spec) {
	return {
		__json: "object",
		type: "jsonb",
		spec
	};
}
/** Declare a `jsonb` column that is an array of objects of a known shape (jsonb_agg). */
function JsonbArray(spec) {
	return {
		__json: "array",
		type: "jsonb",
		spec
	};
}
function isJsonMarker(x) {
	return typeof x === "object" && x !== null && typeof x.__json === "string";
}
function Collect(spec) {
	return {
		__collect: true,
		nullable: false,
		spec
	};
}
/** Like Collect(), but the whole group decodes to `null` on a LEFT-JOIN miss: when any REQUIRED field is NULL,
*  or — when every field is Nullable() — when ALL fields are NULL. */
function CollectNullable(spec) {
	return {
		__collect: true,
		nullable: true,
		spec
	};
}
const isCollectMarker = (x) => typeof x === "object" && x !== null && x.__collect === true;
const transformIdKey = Symbol.for("@drizzle/postgres:transformId");
function Transform(type, fn) {
	const ids = globalThis;
	const id = ids[transformIdKey] ?? 0;
	ids[transformIdKey] = id + 1;
	return {
		__transform: true,
		id,
		type,
		fn
	};
}
const isTransformMarker = (x) => typeof x === "object" && x !== null && x.__transform === true;
function Nullable(inner) {
	return {
		__nullable: true,
		inner
	};
}
const isNullableMarker = (x) => typeof x === "object" && x !== null && x.__nullable === true;
/** Split a "<pgtype>" or "<pgtype>:number|string|latin1|date|ms|bigint|precise|pretty" spec into PG type + JS-target override. */
function splitType(s) {
	const i = s.indexOf(":");
	if (i === -1) return { pg: s.trim() };
	const js = s.slice(i + 1).trim().toLowerCase();
	if (js !== "number" && js !== "string" && js !== "latin1" && js !== "date" && js !== "ms" && js !== "bigint" && js !== "precise" && js !== "pretty" && js !== "tuple" && js !== "xy" && js !== "abc" && js !== "array" && js !== "f32" && js !== "sparse" && js !== "hex" && js !== "wkb" && js !== "geojson") throw new Error(`unknown JS target ${JSON.stringify(js)} in ${JSON.stringify(s)} (use ':number', ':string', ':latin1', ':date', ':ms', ':bigint', ':precise', ':pretty', ':tuple', ':xy', ':abc', ':array', ':f32', ':sparse', ':hex', ':wkb' or ':geojson')`);
	const pg = s.slice(0, i).trim();
	if (js === "number" && /^money(\[\])?$/i.test(pg)) throw new Error(`${JSON.stringify(s)}: money has no :number target, because its text is in the server's locale format. Use 'money' for that text, or cast the column to numeric in SQL and use 'numeric:number'`);
	return {
		pg,
		js
	};
}
const NUMBER = /* @__PURE__ */ new Set([
	"int2",
	"smallint",
	"int4",
	"int",
	"integer",
	"serial",
	"oid",
	"float4",
	"real",
	"float8",
	"double precision"
]);
const PRECISION = /* @__PURE__ */ new Set([
	"int8",
	"bigint",
	"numeric",
	"decimal",
	"money"
]);
const BOOL = /* @__PURE__ */ new Set(["bool", "boolean"]);
const RAWJSON = /* @__PURE__ */ new Set([
	"json",
	"jsonb",
	"unknown"
]);
function category(alias) {
	const t = alias.toLowerCase().trim();
	if (NUMBER.has(t)) return "number";
	if (PRECISION.has(t)) return "precision";
	if (BOOL.has(t)) return "bool";
	if (RAWJSON.has(t)) return "json";
	return "string";
}
function effJs(cat, js) {
	if (js) return js === "number" ? "number" : "string";
	if (cat === "number") return "number";
	if (cat === "bool") return "bool";
	if (cat === "json") return "json";
	return "string";
}
const TEMPORAL = /* @__PURE__ */ new Set([
	"date",
	"timestamp",
	"timestamptz"
]);
function temporalTarget(pg, js) {
	if (js === "date" || js === "ms") return js;
	if (!js && TEMPORAL.has(pg.toLowerCase().trim())) return "date";
	return null;
}
const BIGINT_PG = /* @__PURE__ */ new Set(["int8", "bigint"]);
function bigintField(pg, js) {
	if (js === "bigint") return true;
	return !js && BIGINT_PG.has(pg.toLowerCase().trim());
}
const FLOAT4_PG = /* @__PURE__ */ new Set(["float4", "real"]);
function float4Target(pg, js) {
	if (js === "string") return null;
	if (!FLOAT4_PG.has(pg.toLowerCase().trim())) return null;
	return js === "precise" ? "precise" : "pretty";
}
const arrayCore = (pg) => {
	let c = pg;
	while (c.endsWith("[]")) c = c.slice(0, -2);
	return c;
};
/** True if anywhere in the shape there's a field whose exact value JSON.parse can't produce
*  (a precision type left as string). A `:number` override opts out — Number is JSON.parse-safe.
*  Array fields ('bigint[]') are judged by their ELEMENT type. */
function specHasPrecision(spec) {
	for (const [, raw] of specEntries(spec)) {
		const v = jsonBase(raw);
		if (isJsonMarker(v)) {
			if (specHasPrecision(v.spec)) return true;
			continue;
		}
		const { pg, js } = splitType(v);
		const core = arrayCore(pg);
		if (temporalTarget(core, js)) return true;
		if (PRECISION.has(core.toLowerCase().trim()) && js !== "number") return true;
	}
	return false;
}
/** Reject Json() field specs that would silently mis-decode: arrays of arbitrary-JSON elements
*  ('json[]'/'jsonb[]'/'unknown[]') have no scalar element read. Called at shape-build time. */
function validateJsonSpec(spec) {
	for (const [key, raw] of specEntries(spec)) {
		const v = jsonBase(raw);
		if (isCustomMarker(v)) throw new Error(`@drizzle/postgres: Json() field ${JSON.stringify(key)}: defineType() markers aren't supported inside a json shape yet — decode the field as 'unknown'/text and parse with Transform()`);
		if (isJsonMarker(v)) {
			validateJsonSpec(v.spec);
			continue;
		}
		const { pg } = splitType(v);
		if (pg.endsWith("[]") && RAWJSON.has(arrayCore(pg).toLowerCase().trim())) throw new Error(`@drizzle/postgres: Json() field ${JSON.stringify(key)}: ${JSON.stringify(pg)} isn't supported inside a json shape — use 'unknown' for an arbitrary JSON array, or JsonArray({…}) for an array of shaped objects`);
	}
}
/** True if the shape has any Transform field (anywhere) — the decoded value must be visited by its fn. */
function specHasTransform(spec) {
	for (const [, v] of specEntries(spec)) {
		if (isTransformMarker(v)) return true;
		if (isJsonMarker(v) && specHasTransform(v.spec)) return true;
	}
	return false;
}
/** True if the shape has any field the interpreted (no-eval) path must fix up after JSON.parse — a
*  :ms/:date temporal (ISO string -> Date/number) or an int8/bigint (number/string -> BigInt), scalar
*  or array element. Only shapes that answer true need the post-parse walk below. */
function specNeedsWalk(spec) {
	for (const [, raw] of specEntries(spec)) {
		if (isTransformMarker(raw)) return true;
		if (isJsonMarker(raw)) {
			if (specNeedsWalk(raw.spec)) return true;
			continue;
		}
		const { pg, js } = splitType(raw);
		const core = arrayCore(pg);
		if (temporalTarget(core, js) || bigintField(core, js) || float4Target(core, js) === "precise") return true;
		const cl = core.toLowerCase().trim();
		if (PRECISION.has(cl) && (js === "string" || !js && !BIGINT_PG.has(cl))) return true;
	}
	return false;
}
function isoEpoch(s) {
	const ms = instantFromString(s);
	if (ms !== void 0) return ms;
	if (s.length > 10 && s.charCodeAt(s.length - 1) !== 90) {
		const tail = s.slice(10);
		if (tail.indexOf("+") === -1 && tail.indexOf("-") === -1) return Date.parse(s + "Z");
	}
	return Date.parse(s);
}
/** Build a recursive post-JSON.parse walk that converts the shape's :ms/:date (ISO string -> Date/number)
*  and int8/bigint (number/string -> BigInt) fields in place. The interpreted path decodes shaped json with
*  JSON.parse, then applies this to match the jit scanner. NB: for int8 > 2^53 JSON.parse already lost
*  precision, so BigInt(that) is a BigInt of the ROUNDED value — exact only with jsonBigints preserving it
*  as a string. Access is by key, so jsonb's sorted wire order is irrelevant. */
function buildJsonWalk(marker) {
	const fixFor = (pg, js) => {
		if (pg.endsWith("[]")) {
			const el = fixFor(pg.slice(0, -2), js);
			if (!el) return null;
			const fixArr = (x) => Array.isArray(x) ? x.map((e) => e == null ? e : Array.isArray(e) ? fixArr(e) : el(e)) : x;
			return fixArr;
		}
		const tt = temporalTarget(pg, js);
		if (tt === "ms") return (x) => typeof x === "string" ? isoEpoch(x) : x;
		if (tt === "date") return (x) => typeof x === "string" ? new Date(isoEpoch(x)) : x;
		if (bigintField(pg, js)) return (x) => typeof x === "bigint" ? x : BigInt(x);
		if (float4Target(pg, js) === "precise") return (x) => typeof x === "number" ? Math.fround(x) : x;
		const pl = pg.toLowerCase().trim();
		if (PRECISION.has(pl) && (js === "string" || !js && !BIGINT_PG.has(pl))) return (x) => typeof x === "number" ? String(x) : x;
		return null;
	};
	const fns = [];
	for (const [key, raw] of specEntries(marker.spec)) {
		const field = isTransformMarker(raw) ? raw.type : raw;
		const xf = isTransformMarker(raw) ? raw.fn : null;
		let base = null;
		if (isJsonMarker(field)) {
			if (specNeedsWalk(field.spec)) base = buildJsonWalk(field);
		} else {
			const { pg, js } = splitType(field);
			base = fixFor(pg, js);
		}
		if (base && xf) fns.push([key, (x) => xf(base(x))]);
		else if (xf) fns.push([key, xf]);
		else if (base) fns.push([key, base]);
	}
	const walkObj = (o) => {
		for (const [k, f] of fns) {
			const val = o[k];
			if (val != null) o[k] = f(val);
		}
		return o;
	};
	return marker.__json === "array" ? (arr) => {
		if (Array.isArray(arr)) {
			for (const el of arr) if (el != null) walkObj(el);
		}
		return arr;
	} : (o) => o != null ? walkObj(o) : o;
}
/** Post-decode walk applying ONLY the Transform fns (base values already decoded by the JIT scanner or
*  JSON.parse). Recurses into nested json that has transforms; null passes through (fn never sees null). */
function buildJsonTransformWalk(marker) {
	const fns = [];
	for (const [key, raw] of specEntries(marker.spec)) if (isTransformMarker(raw)) fns.push([key, raw.fn]);
	else if (isJsonMarker(raw) && specHasTransform(raw.spec)) fns.push([key, buildJsonTransformWalk(raw)]);
	const walkObj = (o) => {
		for (const [k, f] of fns) {
			const val = o[k];
			if (val != null) o[k] = f(val);
		}
		return o;
	};
	return marker.__json === "array" ? (arr) => {
		if (Array.isArray(arr)) {
			for (const el of arr) if (el != null) walkObj(el);
		}
		return arr;
	} : (o) => o != null ? walkObj(o) : o;
}
function wireOrder(entries, type) {
	const idx = entries.map((_, i) => i);
	if (type === "json") return idx;
	return idx.sort((a, b) => {
		const ka = entries[a][0], kb = entries[b][0];
		const la = Buffer.byteLength(ka, "utf8"), lb = Buffer.byteLength(kb, "utf8");
		return la !== lb ? la - lb : Buffer.compare(Buffer.from(ka, "utf8"), Buffer.from(kb, "utf8"));
	});
}
const JSON_RUNTIME = "  let jb, jp, je; // shaped-JSON cursor: buffer, position, end";
const HAS_U8 = typeof Buffer !== "undefined" && typeof Buffer.prototype.utf8Slice === "function";
const HAS_L1 = typeof Buffer !== "undefined" && typeof Buffer.prototype.latin1Slice === "function";
const U8 = (s, e) => HAS_U8 ? `jb.utf8Slice(${s}, ${e})` : `jb.toString('utf8', ${s}, ${e})`;
const L1 = (s, e) => HAS_L1 ? `jb.latin1Slice(${s}, ${e})` : `jb.toString('latin1', ${s}, ${e})`;
const SKIPWS = "while (jp < je) { const _w = jb[jp]; if (_w === 32 || _w === 9 || _w === 10 || _w === 13) jp++; else break }";
const SKIPSTR = "jp++; while (jp < je) { const _k = jb[jp]; if (_k === 92) { jp += 2; continue } if (_k === 34) { jp++; break } jp++ }";
const rdStr = (v) => `{ jp++; const _s = jp; let _e = false; while (jp < je) { const _rc = jb[jp]; if (_rc === 92) { _e = true; jp += 2; continue } if (_rc === 34) break; jp++ } ${v} = _e ? JSON.parse(jb.toString('utf8', _s - 1, jp + 1)) : ${U8("_s", "jp")}; jp++ }`;
const rdStrNum = (v) => `{ jp++; const _s = jp; while (jp < je && jb[jp] !== 34) jp++; ${v} = Number(${L1("_s", "jp")}); jp++ }`;
const rdNum = (v) => `{ const _s = jp; if (jb[jp] === 45) jp++; while (jp < je) { const _n = jb[jp]; if ((_n >= 48 && _n <= 57) || _n === 46 || _n === 43 || _n === 45 || _n === 101 || _n === 69) jp++; else break } ${v} = Number(${L1("_s", "jp")}) }`;
const rdRaw = (v) => `{ const _s = jp; if (jb[jp] === 45) jp++; while (jp < je) { const _n = jb[jp]; if ((_n >= 48 && _n <= 57) || _n === 46 || _n === 43 || _n === 45 || _n === 101 || _n === 69) jp++; else break } ${v} = ${L1("_s", "jp")} }`;
const rdBigInt = (v) => `{ if (jb[jp] === 34) { jp++; const _s = jp; while (jp < je && jb[jp] !== 34) jp++; ${v} = BigInt(${U8("_s", "jp")}); jp++ } else { const _s = jp; if (jb[jp] === 45) jp++; while (jp < je) { const _n = jb[jp]; if (_n >= 48 && _n <= 57) jp++; else break } ${v} = BigInt(${L1("_s", "jp")}) } }`;
const SKIPVALUE = `{ ${SKIPWS} const _vc = jb[jp]; if (_vc === 34) { ${SKIPSTR} } else if (_vc === 123 || _vc === 91) { const _open = _vc, _close = _vc === 123 ? 125 : 93; let _depth = 0; while (jp < je) { const _d = jb[jp]; if (_d === 34) { ${SKIPSTR} continue } if (_d === _open) { _depth++; jp++; continue } if (_d === _close) { _depth--; jp++; if (_depth === 0) break; continue } jp++ } } else { while (jp < je) { const _d = jb[jp]; if (_d === 44 || _d === 125 || _d === 93) break; jp++ } } }`;
const SKIPOBJEND = `{ let _od = 1; while (jp < je) { const _oc = jb[jp]; if (_oc === 34) { ${SKIPSTR} continue } if (_oc === 123) _od++; else if (_oc === 125) { _od--; jp++; if (_od === 0) break; continue } jp++ } }`;
function inlineValue(field, target, ctx) {
	if (isTransformMarker(field)) field = field.type;
	if (isJsonMarker(field)) {
		if (!specHasPrecision(field.spec)) {
			const id = ctx.n++;
			return `if (jb[jp] === 110) { ${target} = null; jp += 4 } else { const _sv${id} = jp; ${SKIPVALUE} ${target} = JSON.parse(jb.toString('utf8', _sv${id}, jp)) }`;
		}
		return inlineMarker(field, target, ctx);
	}
	const { pg, js } = splitType(field);
	if (pg.endsWith("[]")) {
		const elemField = pg.slice(0, -2) + (js ? `:${js}` : "");
		const id = ctx.n++, F = `_jrd${id}`, A = `_ja${id}`, EL = `_jel${id}`, C = `_jac${id}`;
		return `${SKIPWS} if (jb[jp] === 110) { ${target} = null; jp += 4 } else { const ${F} = () => { jp++; const ${A} = []; ${SKIPWS} if (jb[jp] === 93) { jp++ } else { while (jp < je) { let ${EL} = null; ${SKIPWS} if (jb[jp] === 91) { ${EL} = ${F}() } else { ${inlineValue(elemField, EL, ctx)}; } ${A}.push(${EL}); ${SKIPWS} const ${C} = jb[jp]; if (${C} === 44) { jp++; continue } if (${C} === 93) { jp++; break } break } } return ${A} }; ${target} = ${F}(); }`;
	}
	const tt = temporalTarget(pg, js);
	if (tt) return inlineEpoch(target, tt, ctx);
	if (bigintField(pg, js)) return `if (jb[jp] === 110) { ${target} = null; jp += 4 } else ${rdBigInt(target)}`;
	const f4 = float4Target(pg, js);
	if (f4) {
		const rd = `if (jb[jp] === 110) { ${target} = null; jp += 4 } else if (jb[jp] === 34) ${rdStrNum(target)} else ${rdNum(target)}`;
		return f4 === "precise" ? `${rd} if (${target} !== null) ${target} = Math.fround(${target})` : rd;
	}
	switch (effJs(category(pg), js)) {
		case "number": return `if (jb[jp] === 110) { ${target} = null; jp += 4 } else if (jb[jp] === 34) ${rdStrNum(target)} else ${rdNum(target)}`;
		case "bool": return `if (jb[jp] === 110) { ${target} = null; jp += 4 } else { ${target} = jb[jp] === 116; jp += ${target} ? 4 : 5 }`;
		case "json": {
			const id = ctx.n++;
			return `if (jb[jp] === 110) { ${target} = null; jp += 4 } else { const _sv${id} = jp; ${SKIPVALUE} ${target} = JSON.parse(jb.toString('utf8', _sv${id}, jp)) }`;
		}
		default: return `if (jb[jp] === 110) { ${target} = null; jp += 4 } else if (jb[jp] === 34) ${rdStr(target)} else ${rdRaw(target)}`;
	}
}
function inlineEpoch(target, js, ctx) {
	const id = ctx.n++, S = `_ss${id}`, E = `_se${id}`, P = `_ep${id}`, K = `_ok${id}`;
	return `if (jb[jp] === 110) { ${target} = null; jp += 4 } else { jp++; const ${S} = jp; while (jp < je && jb[jp] !== 34) jp++; const ${E} = jp; jp++; let ${P}, ${K}; ${instantSnippet("jb", S, E, P, K)} if (!${K}) ${P} = Date.parse(jb.toString('utf8', ${S}, ${E})); ${target} = ${js === "date" ? `new Date(${P})` : P}; }`;
}
function inlineMarker(marker, target, ctx) {
	return marker.__json === "array" ? inlineArray(marker.spec, marker.type, target, ctx) : inlineObject(marker.spec, marker.type, target, ctx);
}
function inlineObject(spec, type, target, ctx) {
	const id = ctx.n++;
	const entries = specEntries(spec);
	const order = wireOrder(entries, type);
	const vs = entries.map((_, i) => `_o${id}_${i}`);
	const ret = "{ " + entries.map(([k], i) => k === "__proto__" ? `["__proto__"]: ${vs[i]}` : `${JSON.stringify(k)}: ${vs[i]}`).join(", ") + " }";
	const fields = [];
	order.forEach((di, pos) => {
		const [, field] = entries[di];
		fields.push(pos === 0 ? `${SKIPSTR} ${SKIPWS} jp++; ${SKIPWS}` : `${SKIPWS} jp++; ${SKIPWS} ${SKIPSTR} ${SKIPWS} jp++; ${SKIPWS}`);
		fields.push(`${inlineValue(field, vs[di], ctx)};`);
	});
	return `${SKIPWS} if (jb[jp] === 110) { ${target} = null; jp += 4 } else { jp++; let ${vs.map((v) => `${v} = null`).join(", ")}; ${SKIPWS} if (jb[jp] === 125) { jp++; ${target} = ${ret} } else { ${fields.join(" ")} ${SKIPOBJEND} ${target} = ${ret}; } }`;
}
function inlineArray(elemSpec, type, target, ctx) {
	const id = ctx.n++, A = `_a${id}`, EL = `_el${id}`, C = `_ac${id}`;
	return `${SKIPWS} if (jb[jp] === 110) { ${target} = null; jp += 4 } else { jp++; const ${A} = []; ${SKIPWS} if (jb[jp] === 93) { jp++ } else { while (jp < je) { let ${EL}; ${inlineObject(elemSpec, type, EL, ctx)} ${A}.push(${EL}); ${SKIPWS} const ${C} = jb[jp]; if (${C} === 44) { jp++; ${SKIPWS} continue } if (${C} === 93) { jp++; break } break; } } ${target} = ${A}; }`;
}
/** Plan the top-level markers. Fast (no exact value needed) -> { fast: true } (JSON.parse at the call
*  site). Otherwise -> { fast: false, inline } where `inline(v)` emits the positional scan code that
*  assigns the decoded value into `v`, spliced directly at the column site (no per-shape function, so the
*  jb/jp/je cursor stays a local — ~2x faster than closure-captured __jN parsers). */
function genJsonParsers(markers) {
	const plan = /* @__PURE__ */ new Map();
	for (const m of markers) {
		const transformWalk = specHasTransform(m.spec) ? buildJsonTransformWalk(m) : void 0;
		if (!specHasPrecision(m.spec)) plan.set(m, {
			fast: true,
			transformWalk
		});
		else plan.set(m, {
			fast: false,
			inline: (target) => inlineMarker(m, target, { n: 0 }),
			transformWalk
		});
	}
	return { plan };
}
//#endregion
export { Collect, CollectNullable, JSON_RUNTIME, Json, JsonArray, Jsonb, JsonbArray, Nullable, Transform, buildJsonTransformWalk, buildJsonWalk, float4Target, genJsonParsers, isCollectMarker, isJsonMarker, isNullableMarker, isTransformMarker, specEntries, specHasPrecision, specHasTransform, specNeedsWalk, splitType, validateJsonSpec };
