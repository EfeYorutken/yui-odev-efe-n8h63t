import { defineType } from "./registry.js";
//#region src/geo.ts
const OID_POINT = 600;
const OID_LINE = 628;
const parsePoint = (s) => {
	const c = s.indexOf(",");
	return {
		x: Number(s.slice(1, c)),
		y: Number(s.slice(c + 1, -1))
	};
};
const parsePointTuple = (s) => {
	const c = s.indexOf(",");
	return [Number(s.slice(1, c)), Number(s.slice(c + 1, -1))];
};
const parseLineAbc = (s) => {
	const c1 = s.indexOf(","), c2 = s.indexOf(",", c1 + 1);
	return {
		a: Number(s.slice(1, c1)),
		b: Number(s.slice(c1 + 1, c2)),
		c: Number(s.slice(c2 + 1, -1))
	};
};
const parseLineTuple = (s) => {
	const c1 = s.indexOf(","), c2 = s.indexOf(",", c1 + 1);
	return [
		Number(s.slice(1, c1)),
		Number(s.slice(c1 + 1, c2)),
		Number(s.slice(c2 + 1, -1))
	];
};
const parseVector = (s) => JSON.parse(s);
function parseSparsevec(s) {
	const slash = s.lastIndexOf("/");
	const dim = Number(s.slice(slash + 1));
	const body = s.slice(1, slash - 1);
	const indices = [], values = [];
	if (body.length) for (const pair of body.split(",")) {
		const c = pair.indexOf(":");
		indices.push(Number(pair.slice(0, c)));
		values.push(Number(pair.slice(c + 1)));
	}
	return {
		dim,
		indices,
		values
	};
}
function sparseToDense(v) {
	const out = new Array(v.dim).fill(0);
	for (let i = 0; i < v.indices.length; i++) out[v.indices[i] - 1] = v.values[i];
	return out;
}
const vectorTargets = {
	array: parseVector,
	f32: (s) => Float32Array.from(JSON.parse(s))
};
const VECTOR_DEF = defineType("vector", {
	ascii: true,
	targets: vectorTargets
}).def;
const HALFVEC_DEF = defineType("halfvec", {
	ascii: true,
	targets: vectorTargets
}).def;
const SPARSEVEC_DEF = defineType("sparsevec", {
	ascii: true,
	targets: {
		sparse: parseSparsevec,
		array: (s) => sparseToDense(parseSparsevec(s))
	}
}).def;
/** Decoder for a built-in point/line shape column. Claims ONLY explicit parse targets. Bare
*  declarations ('point', 'line') default to the raw TEXT string via the normal string machinery
*  (returning null here). Parsing is opt-in per column. */
function extAt(col) {
	const js = col.js;
	switch (col.oid) {
		case 600:
			if (js === "xy") return (b, o, l) => parsePoint(b.toString("utf8", o, o + l));
			if (js === "tuple") return (b, o, l) => parsePointTuple(b.toString("utf8", o, o + l));
			return null;
		case 628:
			if (js === "abc") return (b, o, l) => parseLineAbc(b.toString("utf8", o, o + l));
			if (js === "tuple") return (b, o, l) => parseLineTuple(b.toString("utf8", o, o + l));
			return null;
		default: return null;
	}
}
/** String-leaf for one point/line ARRAY ELEMENT ('{…}' array literals carry element TEXT). It
*  mirrors extAt's target mapping exactly. null = target not parseable for this type (bare/raw). */
function extLeafFor(elem, js) {
	switch (elem) {
		case 600: return js === "xy" ? parsePoint : js === "tuple" ? parsePointTuple : null;
		case 628: return js === "abc" ? parseLineAbc : js === "tuple" ? parseLineTuple : null;
		default: return null;
	}
}
//#endregion
export { HALFVEC_DEF, OID_LINE, OID_POINT, SPARSEVEC_DEF, VECTOR_DEF, extAt, extLeafFor, parseLineAbc, parseLineTuple, parsePoint, parsePointTuple, parseSparsevec, parseVector, sparseToDense };
