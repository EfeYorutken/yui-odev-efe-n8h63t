
//#region src/utils/index.ts
const originUUID = "00000000-0000-0000-0000-000000000000";
const BREAKPOINT = "--> statement-breakpoint\n";
function assertUnreachable(_x) {
	throw new Error("Didn't expect to get here");
}
function softAssertUnreachable(_x) {
	return null;
}
const mapEntries = (obj, map) => {
	return Object.fromEntries(Object.entries(obj).map(([key, val]) => {
		const [newKey, newVal] = map(key, val);
		return [newKey, newVal];
	}));
};
const mapBy = (list, key) => {
	const map = /* @__PURE__ */ new Map();
	for (const it of list) {
		const k = key(it);
		if (!map.has(k)) map.set(k, it);
	}
	return map;
};
const groupBy = (list, key) => {
	const map = /* @__PURE__ */ new Map();
	for (const it of list) {
		const k = key(it);
		const group = map.get(k);
		if (group) group.push(it);
		else map.set(k, [it]);
	}
	return map;
};
function escapeSingleQuotes(str) {
	return str.replace(/'/g, "''");
}
const prepareMigrationRenames = (renames) => {
	return renames.map((it) => {
		const schema1 = it.from.schema ? `${it.from.schema}.` : "";
		const schema2 = it.to.schema ? `${it.to.schema}.` : "";
		const table1 = it.from.table ? `${it.from.table}.` : "";
		const table2 = it.to.table ? `${it.to.table}.` : "";
		return `${schema1}${table1}${it.from.name}->${schema2}${table2}${it.to.name}`;
	});
};
function stringifyArray(value, mode, mapCallback, depth = 0) {
	if (!Array.isArray(value)) return mapCallback(value, depth);
	depth += 1;
	const res = value.map((e) => {
		if (Array.isArray(e)) return stringifyArray(e, mode, mapCallback, depth);
		return mapCallback(e, depth);
	}).join(",");
	return mode === "ts" ? `[${res}]` : mode === "geometry-sql" ? `ARRAY[${res}]` : `{${res}}`;
}
function stringifyTuplesArray(array, mode, mapCallback, depth = 0) {
	if (!array.find((n) => Array.isArray(n))) return mapCallback(array, depth);
	depth += 1;
	const res = array.map((e) => {
		if (Array.isArray(e) && e.find((n) => Array.isArray(n))) return stringifyTuplesArray(e, mode, mapCallback, depth);
		return mapCallback(e, depth);
	}).join(",");
	return mode === "ts" ? `[${res}]` : mode === "geometry-sql" ? `ARRAY[${res}]` : `{${res}}`;
}
const trimChar = (str, char) => {
	if (str.length < 2) return str;
	if (typeof char === "string" && str.startsWith(char) && str.endsWith(char)) return str.substring(1, str.length - 1);
	if (Array.isArray(char) && str.startsWith(char[0]) && str.endsWith(char[1])) return str.substring(1, str.length - 1);
	return str;
};
const splitExpressions = (input) => {
	if (!input) return [];
	const expressions = [];
	let parenDepth = 0;
	let bracketDepth = 0;
	let inSingleQuotes = false;
	let inDoubleQuotes = false;
	let currentExpressionStart = 0;
	for (let i = 0; i < input.length; i++) {
		const char = input[i];
		if (char === "'" && input[i + 1] === "'") {
			i++;
			continue;
		}
		if (char === "\"" && input[i + 1] === "\"") {
			i++;
			continue;
		}
		if (char === "'") {
			if (!inDoubleQuotes) inSingleQuotes = !inSingleQuotes;
			continue;
		}
		if (char === "\"") {
			if (!inSingleQuotes) inDoubleQuotes = !inDoubleQuotes;
			continue;
		}
		if (!inSingleQuotes && !inDoubleQuotes) {
			if (char === "(") parenDepth++;
			else if (char === ")") parenDepth = Math.max(0, parenDepth - 1);
			else if (char === "[") bracketDepth++;
			else if (char === "]") bracketDepth = Math.max(0, bracketDepth - 1);
			else if (char === "," && parenDepth === 0 && bracketDepth === 0) {
				expressions.push(input.substring(currentExpressionStart, i).trim());
				currentExpressionStart = i + 1;
			}
		}
	}
	if (currentExpressionStart < input.length) expressions.push(input.substring(currentExpressionStart).trim());
	return expressions.filter((s) => s.length > 0);
};
const wrapWith = (it, char) => {
	if (!it.startsWith(char) || !it.endsWith(char)) return `${char}${it}${char}`;
	return it;
};
const timeTzRegex = /\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)?/;
const isTime = (it) => {
	return timeTzRegex.test(it);
};
const dateExtractRegex = /^\d{4}-\d{2}-\d{2}/;
const isDate = (it) => {
	return dateExtractRegex.test(it);
};
const timestampRegexp = /^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)?|\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)?)$/;
const isTimestamp = (it) => {
	return timestampRegexp.test(it);
};
const timezoneSuffixRegexp = /([+-]\d{2}(:\d{2})?|Z)$/i;
function hasTimeZoneSuffix(s) {
	return timezoneSuffixRegexp.test(s);
}
const possibleIntervals = [
	"year",
	"month",
	"day",
	"hour",
	"minute",
	"second",
	"year to month",
	"day to hour",
	"day to minute",
	"day to second",
	"hour to minute",
	"hour to second",
	"minute to second"
];
function parseIntervalFields(type) {
	const options = {};
	const splitted = type.split(" ");
	if (splitted.length === 1) return options;
	const rest = splitted.slice(1, splitted.length).join(" ");
	if (possibleIntervals.includes(rest)) return {
		...options,
		fields: rest
	};
	for (const s of possibleIntervals) if (rest.startsWith(`${s}(`)) return {
		...options,
		fields: s
	};
	return options;
}
function parseEWKB(hex) {
	const hexToBytes = (hex) => {
		const bytes = [];
		for (let c = 0; c < hex.length; c += 2) bytes.push(Number.parseInt(hex.slice(c, c + 2), 16));
		return new Uint8Array(bytes);
	};
	const bytesToFloat64 = (bytes, offset) => {
		const view = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
		for (let i = 0; i < 8; i++) view.setUint8(i, bytes[offset + i]);
		return view.getFloat64(0, true);
	};
	const bytes = hexToBytes(hex);
	let offset = 0;
	const byteOrder = bytes[offset];
	offset += 1;
	const view = new DataView(bytes.buffer);
	const geomType = view.getUint32(offset, byteOrder === 1);
	offset += 4;
	let srid;
	if (geomType & 536870912) {
		srid = view.getUint32(offset, byteOrder === 1);
		offset += 4;
	}
	if ((geomType & 65535) === 1) {
		const x = bytesToFloat64(bytes, offset);
		offset += 8;
		const y = bytesToFloat64(bytes, offset);
		offset += 8;
		return {
			srid,
			point: [x, y]
		};
	}
	throw new Error("Unsupported geometry type");
}
function areStringArraysEqual(arr1, arr2) {
	if (arr1.length !== arr2.length) return false;
	const sorted1 = [...arr1].sort();
	const sorted2 = [...arr2].sort();
	for (let i = 0; i < sorted1.length; i++) if (sorted1[i] !== sorted2[i]) return false;
	return true;
}
//#endregion
//#region src/utils/when-json-met-bigint/lib.ts
const error = `error`;
const ignore = `ignore`;
const preserve = `preserve`;
const CONSTRUCTOR_ACTIONS = [
	error,
	ignore,
	preserve
];
const PROTO_ACTIONS = CONSTRUCTOR_ACTIONS;
const isNonNullObject = (o) => {
	return o !== null && typeof o === `object`;
};
var Cache = class {
	_max;
	_cache = {};
	_size = 0;
	_old = {};
	constructor(_max = 5e5) {
		this._max = _max;
	}
	get(key) {
		return this.has(key) ? this._cache[key] : void 0;
	}
	set(key, value) {
		if (this._size >= this._max) {
			this._old = this._cache;
			this._cache = {};
			this._size = 0;
		}
		this._cache[key] = value;
		this._size++;
		return value;
	}
	has(key) {
		if (Object.prototype.hasOwnProperty.call(this._cache, key)) return true;
		if (Object.prototype.hasOwnProperty.call(this._old, key)) {
			this._cache[key] = this._old[key];
			return true;
		}
		return false;
	}
};
//#endregion
//#region src/utils/when-json-met-bigint/parse.ts
const bigint = `bigint`;
const number = `number`;
const SUSPECT_PROTO_RX = /(?:_|\\u005[Ff])(?:_|\\u005[Ff])(?:p|\\u0070)(?:r|\\u0072)(?:o|\\u006[Ff])(?:t|\\u0074)(?:o|\\u006[Ff])(?:_|\\u005[Ff])(?:_|\\u005[Ff])/;
const SUSPECT_CONSTRUCTOR_RX = /(?:c|\\u0063)(?:o|\\u006[Ff])(?:n|\\u006[Ee])(?:s|\\u0073)(?:t|\\u0074)(?:r|\\u0072)(?:u|\\u0075)(?:c|\\u0063)(?:t|\\u0074)(?:o|\\u006[Ff])(?:r|\\u0072)/;
const ESCAPEE = {
	"\"": `"`,
	"\\": `\\`,
	"/": `/`,
	b: `\b`,
	f: `\f`,
	n: `\n`,
	r: `\r`,
	t: `\t`
};
const newParse = (p_user_options) => {
	let p_current_char_index, p_current_char, p_text;
	const p_options = {
		errorOnBigIntDecimalOrScientific: false,
		errorOnDuplicatedKeys: false,
		parseBigIntAsString: false,
		alwaysParseAsBigInt: false,
		protoAction: preserve,
		constructorAction: preserve
	};
	if (p_user_options) {
		if (p_user_options.strict === true || p_user_options.errorOnBigIntDecimalOrScientific === true) p_options.errorOnBigIntDecimalOrScientific = true;
		if (p_user_options.strict === true || p_user_options.errorOnDuplicatedKeys === true) p_options.errorOnDuplicatedKeys = true;
		if (p_user_options.parseBigIntAsString === true) p_options.parseBigIntAsString = true;
		if (p_user_options.alwaysParseAsBigInt === true) p_options.alwaysParseAsBigInt = true;
		if (p_user_options.protoAction) {
			if (PROTO_ACTIONS.includes(p_user_options.protoAction)) p_options.protoAction = p_user_options.protoAction;
			else throw new Error(`Incorrect value for protoAction option, must be ${PROTO_ACTIONS.map((a) => `"${a}"`).join(` or `)} but passed ${p_user_options.protoAction}`);
		}
		if (p_user_options.constructorAction) {
			if (CONSTRUCTOR_ACTIONS.includes(p_user_options.constructorAction)) p_options.constructorAction = p_user_options.constructorAction;
			else throw new Error(`Incorrect value for constructorAction option, must be ${CONSTRUCTOR_ACTIONS.map((a) => `"${a}"`).join(` or `)} but passed ${p_user_options.constructorAction}`);
		}
	}
	const pError = (m) => {
		const error = new SyntaxError(m);
		error.at = p_current_char_index;
		error.text = p_text;
		throw error;
	};
	const pCurrentCharIs = (c) => {
		if (c !== p_current_char) return pError(`Expected '` + c + `' instead of '` + p_current_char + `'`);
	};
	const pNext = (c) => {
		p_current_char = p_text.charAt(++p_current_char_index);
		if (c) pCurrentCharIs(c);
		return p_current_char;
	};
	const pSkipWhite = () => {
		while (p_current_char && p_current_char <= ` `) pNext();
	};
	const pObject = (schema) => {
		const result = p_options.protoAction === preserve ? Object.create(null) : {};
		if (p_current_char === `{`) {
			pNext();
			pSkipWhite();
			if (p_current_char === `}`) {
				pNext();
				return result;
			}
			while (p_current_char) {
				const key = pString();
				const sub_schema = isNonNullObject(schema) && !Array.isArray(schema) ? schema[key] || schema[Symbol.for(`any`)] : void 0;
				pSkipWhite();
				pCurrentCharIs(`:`);
				pNext();
				if (p_options.errorOnDuplicatedKeys === true && Object.hasOwnProperty.call(result, key)) pError(`Duplicate key "${key}"`);
				if (SUSPECT_PROTO_RX.test(key) === true) {
					if (p_options.protoAction === error) pError(`Object contains forbidden prototype property`);
					else if (p_options.protoAction === ignore) pJsonValue();
					else result[key] = pJsonValue(sub_schema);
				} else if (SUSPECT_CONSTRUCTOR_RX.test(key) === true) {
					if (p_options.constructorAction === error) pError(`Object contains forbidden constructor property`);
					else if (p_options.constructorAction === ignore) pJsonValue();
					else result[key] = pJsonValue(sub_schema);
				} else result[key] = pJsonValue(sub_schema);
				pSkipWhite();
				if (p_current_char === `}`) {
					pNext();
					if (p_options.protoAction === preserve) Object.setPrototypeOf(result, Object.prototype);
					return result;
				}
				pCurrentCharIs(`,`);
				pNext();
				pSkipWhite();
			}
		}
		return pError(`Bad object`);
	};
	const pArray = (schema) => {
		const result = [];
		if (p_current_char === `[`) {
			pNext();
			pSkipWhite();
			if (p_current_char === `]`) {
				pNext();
				return result;
			}
			const is_array = Array.isArray(schema);
			const is_tuple_like = is_array && schema.length > 1;
			while (p_current_char) {
				result.push(pJsonValue(is_tuple_like ? schema[result.length] : is_array ? schema[0] : void 0));
				pSkipWhite();
				if (p_current_char === `]`) {
					pNext();
					return result;
				}
				pCurrentCharIs(`,`);
				pNext();
				pSkipWhite();
			}
		}
		return pError(`Bad array`);
	};
	const pString = () => {
		let result = ``;
		if (p_current_char === `"`) {
			let start_at = p_current_char_index + 1;
			while (pNext()) {
				if (p_current_char === `"`) {
					if (p_current_char_index > start_at) result += p_text.substring(start_at, p_current_char_index);
					pNext();
					return result;
				}
				if (p_current_char === `\\`) {
					if (p_current_char_index > start_at) result += p_text.substring(start_at, p_current_char_index);
					pNext();
					if (p_current_char === `u`) {
						let uffff = 0;
						for (let i = 0; i < 4; i += 1) {
							const hex = parseInt(pNext(), 16);
							if (!isFinite(hex)) break;
							uffff = uffff * 16 + hex;
						}
						result += String.fromCharCode(uffff);
					} else if (typeof ESCAPEE[p_current_char] === `string`) result += ESCAPEE[p_current_char];
					else break;
					start_at = p_current_char_index + 1;
				}
			}
		}
		return pError(`Bad string`);
	};
	const pNumber = (() => {
		const cache = new Cache();
		return (schema) => {
			let result_string = ``;
			let is_positive = true;
			if (p_current_char === `-`) {
				result_string = p_current_char;
				is_positive = false;
				pNext();
			}
			if (p_current_char === `0`) {
				result_string += p_current_char;
				pNext();
				if (p_current_char >= `0` && p_current_char <= `9`) pError(`Bad number`);
			}
			while (p_current_char >= `0` && p_current_char <= `9`) {
				result_string += p_current_char;
				pNext();
			}
			if (p_current_char === `.`) {
				result_string += p_current_char;
				while (pNext() && p_current_char >= `0` && p_current_char <= `9`) result_string += p_current_char;
			}
			if (p_current_char === `e` || p_current_char === `E`) {
				result_string += p_current_char;
				pNext();
				if (p_current_char === `-` || p_current_char === `+`) {
					result_string += p_current_char;
					pNext();
				}
				while (p_current_char >= `0` && p_current_char <= `9`) {
					result_string += p_current_char;
					pNext();
				}
			}
			const raw_schema = schema;
			const cache_string = cache.get(result_string);
			if (!cache_string || !cache_string.has(raw_schema)) {
				const cache_schema = cache_string || cache.set(result_string, /* @__PURE__ */ new Map());
				const result_number = Number(result_string);
				if (Number.isNaN(result_number)) cache_schema.set(raw_schema, NaN);
				else if (!Number.isFinite(result_number)) cache_schema.set(raw_schema, is_positive ? Infinity : -Infinity);
				else {
					const is_decimal_or_scientific = /[.eE]/.test(result_string);
					if (Number.isSafeInteger(result_number) || is_decimal_or_scientific) {
						if (typeof schema === `function`) schema = schema(result_number);
						cache_schema.set(raw_schema, schema === number || !p_options.alwaysParseAsBigInt && schema !== bigint || is_decimal_or_scientific && !p_options.errorOnBigIntDecimalOrScientific ? result_number : is_decimal_or_scientific ? pError(`Decimal and scientific notation cannot be bigint`) : BigInt(result_string));
					} else {
						let result_bigint;
						if (typeof schema === `function`) {
							result_bigint = BigInt(result_string);
							schema = schema(result_bigint);
						}
						if (schema === number) cache_schema.set(raw_schema, result_number);
						else cache_schema.set(raw_schema, p_options.parseBigIntAsString ? result_string : result_bigint || BigInt(result_string));
					}
				}
			}
			const result = cache.get(result_string).get(raw_schema);
			return Number.isNaN(result) ? pError(`Bad number`) : result;
		};
	})();
	const pBooleanOrNull = () => {
		switch (p_current_char) {
			case `t`:
				pNext(`r`);
				pNext(`u`);
				pNext(`e`);
				pNext();
				return true;
			case `f`:
				pNext(`a`);
				pNext(`l`);
				pNext(`s`);
				pNext(`e`);
				pNext();
				return false;
			case `n`:
				pNext(`u`);
				pNext(`l`);
				pNext(`l`);
				pNext();
				return null;
		}
		return pError(`Unexpected '${p_current_char}'`);
	};
	const pJsonValue = (schema) => {
		pSkipWhite();
		switch (p_current_char) {
			case `{`: return pObject(schema);
			case `[`: return pArray(schema);
			case `"`: return pString();
			case `-`: return pNumber(schema);
			default: return p_current_char >= `0` && p_current_char <= `9` ? pNumber(schema) : pBooleanOrNull();
		}
	};
	return (text, reviver, schema) => {
		p_current_char_index = -1;
		p_current_char = ` `;
		p_text = String(text);
		const result = pJsonValue(schema);
		pSkipWhite();
		if (p_current_char) pError(`Syntax error`);
		if (typeof reviver === `function`) return (function walk(object_or_array, key) {
			const value = object_or_array[key];
			if (isNonNullObject(value)) {
				const revived_keys = /* @__PURE__ */ new Set();
				for (const reviving_key in value) {
					const next_object_or_array = !Array.isArray(value) ? { ...value } : [...value];
					revived_keys.forEach((rk) => delete next_object_or_array[rk]);
					const v = walk(next_object_or_array, reviving_key);
					revived_keys.add(reviving_key);
					if (v !== void 0) value[reviving_key] = v;
					else delete value[reviving_key];
				}
			}
			return reviver.call(object_or_array, key, value);
		})({ "": result }, ``);
		return result;
	};
};
//#endregion
//#region src/utils/when-json-met-bigint/stringify.ts
const isNonNullObjectWithToJSOnImplemented = (o) => isNonNullObject(o) && typeof o.toJSON === `function`;
const toPrimitive = (o) => o instanceof Number ? Number(o) : o instanceof String ? String(o) : o;
const quote = (() => {
	const ESCAPABLE = /[\\"\x00-\x1f\x7f-\x9f\u00ad\u0600-\u0604\u070f\u17b4\u17b5\u200c-\u200f\u2028-\u202f\u2060-\u206f\ufeff\ufff0-\uffff]/g;
	const META = {
		"\b": `\\b`,
		"	": `\\t`,
		"\n": `\\n`,
		"\f": `\\f`,
		"\r": `\\r`,
		"\"": `\\"`,
		"\\": `\\\\`
	};
	const cache = new Cache();
	return (s) => {
		if (!cache.has(s)) {
			ESCAPABLE.lastIndex = 0;
			cache.set(s, ESCAPABLE.test(s) ? `"` + s.replace(ESCAPABLE, function(a) {
				const c = META[a];
				return typeof c === `string` ? c : `\\u` + (`0000` + a.charCodeAt(0).toString(16)).slice(-4);
			}) + `"` : `"` + s + `"`);
		}
		return cache.get(s);
	};
})();
const stringify = (() => {
	const stack = /* @__PURE__ */ new Set();
	let indent;
	let gap;
	let sReplacer;
	const s_replacer = /* @__PURE__ */ new Set();
	const sStringify = (object_or_array, key_or_index, delim, n) => {
		let value = object_or_array[key_or_index];
		if (isNonNullObjectWithToJSOnImplemented(value)) value = value.toJSON();
		if (typeof sReplacer === `function`) value = sReplacer.call(object_or_array, key_or_index.toString(), value);
		switch (typeof value) {
			case `string`: return quote(value);
			case `number`: return Number.isFinite(value) ? value.toString() : `null`;
			case `boolean`: return value.toString();
			case `bigint`: return n ? `${value.toString()}n` : value.toString();
			case `object`: {
				if (!value) return `null`;
				if (stack.has(value)) throw new TypeError(`cyclic object value`);
				stack.add(value);
				const last_gap = indent;
				indent += gap;
				if (Array.isArray(value)) {
					const partial = value.map((_v_, i) => sStringify(value, i, delim, n) || `null`);
					const result = partial.length === 0 ? `[]` : indent ? `[\n` + indent + partial.join(`${delim}\n` + indent) + `\n` + last_gap + `]` : `[` + partial.join(delim) + `]`;
					stack.delete(value);
					indent = last_gap;
					return result;
				}
				const partial = [];
				(s_replacer.size > 0 ? s_replacer : Object.keys(value)).forEach((key) => {
					const v = sStringify(value, key, delim, n);
					if (v) partial.push(quote(key) + (gap ? `: ` : `:`) + v);
				});
				const result = partial.length === 0 ? `{}` : indent ? `{\n` + indent + partial.join(`${delim}\n` + indent) + `\n` + last_gap + `}` : `{` + partial.join(delim) + `}`;
				stack.delete(value);
				indent = last_gap;
				return result;
			}
		}
	};
	return (value, replacer, space, n) => {
		value = toPrimitive(value);
		stack.clear();
		indent = ``;
		const primitive_space = toPrimitive(space);
		gap = typeof primitive_space === `number` && primitive_space > 0 ? new Array(primitive_space + 1).join(` `) : typeof primitive_space !== `string` ? `` : primitive_space.length > 10 ? primitive_space.slice(0, 10) : primitive_space;
		s_replacer.clear();
		if (Array.isArray(replacer)) {
			sReplacer = null;
			if (isNonNullObject(value)) replacer.forEach((e) => {
				const key = toPrimitive(e);
				if (typeof key === `string` || typeof key === `number`) {
					const key_string = key.toString();
					if (!s_replacer.has(key_string)) s_replacer.add(key_string);
				}
			});
		} else sReplacer = replacer;
		return sStringify({ "": value }, ``, ",", n);
	};
})();
//#endregion
//#region src/utils/when-json-met-bigint/index.ts
const parse = newParse();
const JSONB = Object.assign((options) => {
	return {
		parse: newParse(options),
		stringify
	};
}, {
	parse,
	stringify
});
//#endregion
//#region src/dialects/common.ts
const dictionary = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const hash = (input, len = 12) => {
	const dictLen = BigInt(dictionary.length);
	const combinationsCount = BigInt(dictionary.length) ** BigInt(len);
	const p = 53n;
	let power = 1n;
	let hash = 0n;
	for (const ch of input) {
		hash = (hash + BigInt(ch.codePointAt(0) || 0) * power) % combinationsCount;
		power = power * p % combinationsCount;
	}
	const result = [];
	let index = hash;
	for (let i = len - 1; i >= 0; i--) {
		const element = dictionary[Number(index % dictLen)];
		result.unshift(element);
		index = index / dictLen;
	}
	return result.join("");
};
//#endregion
//#region src/dialects/grammar.ts
const escapeForSqlDefault = (input, mode = "default") => {
	let value = input.replace(/\\/g, "\\\\").replace(/'/g, "''");
	if (mode === "pg-arr") value = value.replaceAll("\"", "\\\"");
	return value;
};
const unescapeFromSqlDefault = (input, mode = "default") => {
	let res = input.replace(/\\"/g, "\"").replace(/\\\\/g, "\\");
	if (mode === "arr") return res;
	return res.replace(/''/g, "'");
};
const escapeForTsLiteral = (input) => {
	return JSON.stringify(input);
};
/**
* Escapes raw sql so it can be embedded into a `sql` template literal of a generated file,
* a backslash of a sql escape sequence(`_utf8mb4\'\'`) would otherwise be eaten by TypeScript
*/
const escapeForSqlTemplate = (sql) => {
	return sql.replaceAll("\\", "\\\\").replaceAll("`", "\\`").replaceAll("${", "\\${");
};
const numberForTs = (value) => {
	const check = Number(value);
	if (Number.isNaN(check)) return {
		mode: "number",
		value: `sql\`${escapeForSqlTemplate(value)}\``
	};
	if (check >= Number.MIN_SAFE_INTEGER && check <= Number.MAX_SAFE_INTEGER) return {
		mode: "number",
		value
	};
	return {
		mode: "bigint",
		value: `${value}n`
	};
};
const parseParams = (type) => {
	return type.match(/\(((?:\d+(?:\s*,\s*\d+)*)|max)\)/i)?.[1].split(",").map((x) => x.trim()) ?? [];
};
//#endregion
export { stringifyTuplesArray as A, originUUID as C, softAssertUnreachable as D, prepareMigrationRenames as E, timezoneSuffixRegexp as M, trimChar as N, splitExpressions as O, wrapWith as P, mapEntries as S, parseIntervalFields as T, hasTimeZoneSuffix as _, parseParams as a, isTimestamp as b, JSONB as c, BREAKPOINT as d, areStringArraysEqual as f, groupBy as g, escapeSingleQuotes as h, numberForTs as i, timeTzRegex as j, stringifyArray as k, parse as l, dateExtractRegex as m, escapeForSqlTemplate as n, unescapeFromSqlDefault as o, assertUnreachable as p, escapeForTsLiteral as r, hash as s, escapeForSqlDefault as t, stringify as u, isDate as v, parseEWKB as w, mapBy as x, isTime as y };
