//#region src/registry.ts
const isCustomMarker = (x) => typeof x === "object" && x !== null && typeof x.__customType === "object";
function defineType(name, spec) {
	if (spec.delim !== void 0 && spec.delim.length !== 1) throw new Error(`@drizzle/postgres: type "${name}" delim must be a single character, got ${JSON.stringify(spec.delim)}`);
	const def = {
		name,
		ascii: spec.ascii === true,
		delim: spec.delim ?? ",",
		targets: spec.targets ?? {},
		rawTargets: spec.rawTargets ?? {}
	};
	const check = (target) => {
		if (target !== void 0 && !(target in def.targets) && !(target in def.rawTargets)) throw new Error(`@drizzle/postgres: type "${name}" has no target ${JSON.stringify(target)} (known: ${[...Object.keys(def.targets), ...Object.keys(def.rawTargets)].join(", ") || "none — bare raw text only"})`);
	};
	const handle = ((target) => {
		check(target);
		return {
			__customType: def,
			target
		};
	});
	handle.array = (target) => {
		check(target);
		return {
			__customType: def,
			target,
			isArray: true
		};
	};
	handle.def = def;
	return handle;
}
const HAS_U8 = typeof Buffer !== "undefined" && typeof Buffer.prototype.utf8Slice === "function";
const HAS_L1 = typeof Buffer !== "undefined" && typeof Buffer.prototype.latin1Slice === "function";
const sliceUtf8 = HAS_U8 ? (b, o, l) => b.utf8Slice(o, o + l) : (b, o, l) => b.toString("utf8", o, o + l);
const sliceLat1 = HAS_L1 ? (b, o, l) => b.latin1Slice(o, o + l) : (b, o, l) => b.toString("latin1", o, o + l);
/** Zero-copy cell decoder for a column that carries a defineType() definition, or null when it has
*  none. Bare/unknown target -> the raw text string. */
function customAt(col) {
	const def = col.custom;
	if (!def) return null;
	const t = col.js;
	if (t !== void 0) {
		const raw = def.rawTargets[t];
		if (raw) return raw;
		const fn = def.targets[t];
		if (fn) {
			const slice = def.ascii ? sliceLat1 : sliceUtf8;
			return (b, o, l) => fn(slice(b, o, l));
		}
	}
	const slice = def.ascii ? sliceLat1 : sliceUtf8;
	return (b, o, l) => slice(b, o, l);
}
/** String-leaf for one ARRAY ELEMENT of a custom type (array literals carry element text). */
function customLeafFor(def, target) {
	if (target !== void 0) {
		const fn = def.targets[target];
		if (fn) return fn;
		const raw = def.rawTargets[target];
		if (raw) return (s) => {
			const b = Buffer.from(s, def.ascii ? "latin1" : "utf8");
			return raw(b, 0, b.length);
		};
	}
	return (s) => s;
}
//#endregion
export { customAt, customLeafFor, defineType, isCustomMarker };
