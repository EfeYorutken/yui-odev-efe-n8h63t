import { addBrand } from "./brand.js";
import { ELEM_OID } from "./decode.js";
import { W, Writer } from "./protocol.js";
//#region src/encode.ts
/** A value that is bytes, as a Buffer over the same memory: a Buffer, any other Uint8Array (how Deno, Workers and
*  browsers hold bytes), or an ArrayBuffer. Anything else is not bytes. */
const bytesOf = (v) => v instanceof Uint8Array ? Buffer.isBuffer(v) ? v : Buffer.from(v.buffer, v.byteOffset, v.byteLength) : v instanceof ArrayBuffer ? Buffer.from(v) : void 0;
/** Encode a JS param value for a Bind message. Kept for compatibility (tests, W.bind); the hot
*  path uses the zero-alloc write-through `encodeValueInto` below. */
function encodeParam(v) {
	if (v == null) return {
		format: 0,
		bytes: null
	};
	const bytes = bytesOf(v);
	if (bytes) return {
		format: 1,
		bytes
	};
	if (v instanceof Date) return {
		format: 0,
		bytes: Buffer.from(v.toISOString(), "utf8")
	};
	if (typeof v === "boolean") return {
		format: 0,
		bytes: Buffer.from(v ? "t" : "f", "utf8")
	};
	if (Array.isArray(v)) return {
		format: 0,
		bytes: Buffer.from(arrayLiteral(v), "utf8")
	};
	if (typeof v === "object") return {
		format: 0,
		bytes: Buffer.from(JSON.stringify(v), "utf8")
	};
	const s = String(v);
	if (s.indexOf("\0") !== -1) throw new Error(NUL_MSG);
	return {
		format: 0,
		bytes: Buffer.from(s, "utf8")
	};
}
const NUL_MSG = "parameter contains NUL byte (0x00), which PostgreSQL text values cannot represent";
/** Write-through param encoding: ONE value straight into the Bind message being built in `w`
*  (int32 length + payload), TEXT format, byte-identical to encodeParam — but with zero
*  intermediate allocations (no String() for safe integers, no Buffer.from, no wrapper object).
*  Returns the format code used: 0, or 1 for the Buffer (bytea) passthrough. */
function encodeValueInto(w, v) {
	if (v == null) {
		w.int32(-1);
		return 0;
	}
	if (v instanceof Uint8Array || v instanceof ArrayBuffer) {
		w.lpBytes(bytesOf(v));
		return 1;
	}
	switch (typeof v) {
		case "number":
			if (Number.isSafeInteger(v)) w.lpAsciiInt(v);
			else w.lpAsc(String(v));
			return 0;
		case "string":
			if (v.indexOf("\0") !== -1) throw new Error(NUL_MSG);
			w.lpStr(v);
			return 0;
		case "boolean":
			w.int32(1);
			w.byte(v ? 116 : 102);
			return 0;
		case "object":
			if (v instanceof Date) {
				const lp = w.mark();
				w.int32(0);
				const s = w.mark();
				writeIso(w, v);
				w.patch32(lp, w.mark() - s);
			} else if (Array.isArray(v)) arrayLiteralInto(w, v);
			else w.lpStr(JSON.stringify(v));
			return 0;
		default: {
			const s = String(v);
			if (s.indexOf("\0") !== -1) throw new Error(NUL_MSG);
			if (typeof v === "bigint") w.lpAsc(s);
			else w.lpStr(s);
			return 0;
		}
	}
}
const PG_EPOCH_MS = 9466848e5;
const MS_SAFE = 9007199254740;
const I64_MIN = -9223372036854775808n;
const I64_MAX = 9223372036854775807n;
function binEncoderFor(oid) {
	switch (oid) {
		case 16: return (w, v) => {
			if (typeof v !== "boolean") return encodeValueInto(w, v);
			w.int32(1);
			w.byte(v ? 1 : 0);
			return 1;
		};
		case 21: return (w, v) => {
			if (typeof v !== "number" || !Number.isInteger(v) || v < -32768 || v > 32767) return encodeValueInto(w, v);
			w.int32(2);
			w.int16(v & 65535);
			return 1;
		};
		case 23: return (w, v) => {
			if (typeof v !== "number" || !Number.isInteger(v) || v < -2147483648 || v > 2147483647) return encodeValueInto(w, v);
			w.int32(4);
			w.int32(v);
			return 1;
		};
		case 20: return (w, v) => {
			if (typeof v === "number" && Number.isSafeInteger(v)) {
				w.lpI64(v);
				return 1;
			}
			if (typeof v === "bigint" && v >= I64_MIN && v <= I64_MAX) {
				w.lpI64Big(v);
				return 1;
			}
			return encodeValueInto(w, v);
		};
		case 701: return (w, v) => {
			if (typeof v !== "number") return encodeValueInto(w, v);
			w.lpF8(v);
			return 1;
		};
		case 1114:
		case 1184: return (w, v) => {
			if (!(v instanceof Date)) return encodeValueInto(w, v);
			const ms = v.getTime() - PG_EPOCH_MS;
			if (Number.isNaN(ms)) return encodeValueInto(w, v);
			if (ms >= -9007199254740 && ms <= MS_SAFE) w.lpI64(ms * 1e3);
			else w.lpI64Big(BigInt(ms) * 1000n);
			return 1;
		};
		case 114:
		case 3802: return (w, v) => {
			w.lpStr(typeof v === "string" ? v : JSON.stringify(v));
			return 0;
		};
		default: {
			const elem = ELEM_OID[oid];
			return elem !== void 0 ? arrayEnc(elem) : null;
		}
	}
}
var ElemMismatch = class extends TypeError {
	constructor() {
		super("array element does not fit the declared element type");
	}
};
addBrand(ElemMismatch, "ElemMismatch");
const MISMATCH = new ElemMismatch();
function elemEncoderFor(elemOid) {
	switch (elemOid) {
		case 16: return (w, v) => {
			if (typeof v !== "boolean") throw MISMATCH;
			w.int32(1);
			w.byte(v ? 1 : 0);
		};
		case 21: return (w, v) => {
			if (typeof v !== "number" || !Number.isInteger(v) || v < -32768 || v > 32767) throw MISMATCH;
			w.int32(2);
			w.int16(v & 65535);
		};
		case 23: return (w, v) => {
			if (typeof v !== "number" || !Number.isInteger(v) || v < -2147483648 || v > 2147483647) throw MISMATCH;
			w.int32(4);
			w.int32(v);
		};
		case 20: return (w, v) => {
			if (typeof v === "number" && Number.isSafeInteger(v)) return w.lpI64(v);
			if (typeof v === "bigint" && v >= I64_MIN && v <= I64_MAX) return w.lpI64Big(v);
			throw MISMATCH;
		};
		case 701: return (w, v) => {
			if (typeof v !== "number") throw MISMATCH;
			w.lpF8(v);
		};
		case 25:
		case 1043: return (w, v) => {
			if (typeof v !== "string" || v.indexOf("\0") !== -1) throw MISMATCH;
			w.lpStr(v);
		};
		case 1114:
		case 1184: return (w, v) => {
			if (!(v instanceof Date)) throw MISMATCH;
			const ms = v.getTime() - PG_EPOCH_MS;
			if (Number.isNaN(ms)) throw MISMATCH;
			if (ms >= -9007199254740 && ms <= MS_SAFE) w.lpI64(ms * 1e3);
			else w.lpI64Big(BigInt(ms) * 1000n);
		};
		default: return () => {
			throw MISMATCH;
		};
	}
}
function arrayEnc(elemOid) {
	const elem = elemEncoderFor(elemOid);
	return (w, v) => {
		if (!Array.isArray(v)) return encodeValueInto(w, v);
		const mark = w.mark();
		try {
			const lenPos = w.mark();
			w.int32(0);
			if (v.length === 0) {
				w.int32(0);
				w.int32(0);
				w.int32(elemOid);
			} else {
				let hasNull = 0;
				for (let i = 0; i < v.length; i++) if (v[i] == null) {
					hasNull = 1;
					break;
				}
				w.int32(1);
				w.int32(hasNull);
				w.int32(elemOid);
				w.int32(v.length);
				w.int32(1);
				for (let i = 0; i < v.length; i++) {
					const e = v[i];
					if (e == null) w.int32(-1);
					else elem(w, e);
				}
			}
			w.patch32(lenPos, w.mark() - lenPos - 4);
			return 1;
		} catch (e) {
			if (e !== MISMATCH) throw e;
			w.rewind(mark);
			arrayLiteralInto(w, v);
			return 0;
		}
	};
}
/** True when every column of this OID list can be COPY-BINARY encoded (else use text format). */
const copyBinarySupported = (oids) => oids.every((o) => [
	16,
	21,
	23,
	20,
	701,
	25,
	1043,
	1114,
	1184
].includes(o));
let _copySig;
const COPY_SIG = () => _copySig ??= Buffer.from([
	80,
	71,
	67,
	79,
	80,
	89,
	10,
	255,
	13,
	10,
	0
]);
const cell = (row, names, c) => Array.isArray(row) ? row[c] : row[names[c]];
/** Rows -> COPY BINARY payload chunks (header + tuples + trailer). Strict per-column typing:
*  a value that doesn't fit its declared type rejects with the row/column named. */
function* copyRowsBinary(oids, names, rows, chunkBytes = 1 << 18) {
	const encs = oids.map(elemEncoderFor);
	const w = new Writer(chunkBytes + 4096);
	w.bytes(COPY_SIG());
	w.int32(0);
	w.int32(0);
	for (let r = 0; r < rows.length; r++) {
		const row = rows[r];
		w.int16(oids.length);
		for (let c = 0; c < oids.length; c++) {
			const v = cell(row, names, c);
			if (v == null) w.int32(-1);
			else try {
				encs[c](w, v);
			} catch (e) {
				if (e !== MISMATCH) throw e;
				throw new TypeError(`copy: row ${r}, column "${names[c]}" — value is incompatible with its declared type`, { cause: e });
			}
		}
		if (w.mark() >= chunkBytes) {
			yield Buffer.from(w.slice());
			w.reset();
		}
	}
	w.int16(65535);
	yield Buffer.from(w.slice());
}
/** Write s COPY-text-escaped ('\'->'\\', TAB->'\t', LF->'\n', CR->'\r') straight into w (user text is
*  utf8) — no intermediate .replace() strings. Only the 4 special chars break the fast utf8 run. */
function writeEscCopy(w, s) {
	let start = 0;
	for (let i = 0; i < s.length; i++) {
		const c = s.charCodeAt(i);
		const e = c === 92 ? 92 : c === 9 ? 116 : c === 10 ? 110 : c === 13 ? 114 : 0;
		if (e) {
			if (i > start) w.str(s.slice(start, i));
			w.byte(92);
			w.byte(e);
			start = i + 1;
		}
	}
	if (start < s.length) w.str(s.slice(start));
}
function copyTextCellInto(w, v) {
	if (typeof v === "string") {
		writeEscCopy(w, v);
		return;
	}
	if (typeof v === "number" || typeof v === "bigint") {
		w.asc(String(v));
		return;
	}
	if (typeof v === "boolean") {
		w.byte(v ? 116 : 102);
		return;
	}
	if (v instanceof Date) {
		writeIso(w, v);
		return;
	}
	const bytes = bytesOf(v);
	if (bytes) {
		w.asc("\\\\x");
		w.asc(bytes.toString("hex"));
		return;
	}
	writeEscCopy(w, typeof v === "object" ? JSON.stringify(v) : String(v));
}
/** Rows -> COPY text-format payload chunks (tab-separated, \N for NULL). Write-through into ONE reused
*  Writer — no per-line string, no parts.join(''), no per-cell .replace(). Universal: the server parses
*  each field with the column type's input function. */
function* copyRowsText(names, rows, chunkBytes = 1 << 18) {
	const w = new Writer(chunkBytes + 1024);
	for (const row of rows) {
		for (let c = 0; c < names.length; c++) {
			if (c) w.byte(9);
			const v = cell(row, names, c);
			if (v == null) w.asc("\\N");
			else copyTextCellInto(w, v);
		}
		w.byte(10);
		if (w.mark() >= chunkBytes) {
			yield Buffer.from(w.slice());
			w.reset();
		}
	}
	if (w.mark() > 0) yield Buffer.from(w.slice());
}
/** JS array -> PG text array literal ('{…}'), the fallback when an element can't go binary.
*  Handles nesting (multidimensional), NULLs, and quoted-element escaping. */
function arrayLiteral(arr) {
	let s = "{";
	for (let i = 0; i < arr.length; i++) {
		if (i) s += ",";
		const v = arr[i];
		if (v == null) {
			s += "NULL";
			continue;
		}
		if (Array.isArray(v)) {
			s += arrayLiteral(v);
			continue;
		}
		if (typeof v === "number" || typeof v === "bigint") {
			s += String(v);
			continue;
		}
		if (typeof v === "boolean") {
			s += v ? "t" : "f";
			continue;
		}
		const str = v instanceof Date ? v.toISOString() : bytesOf(v) ? "\\x" + bytesOf(v).toString("hex") : typeof v === "object" ? JSON.stringify(v) : String(v);
		s += "\"" + str.replace(/\\/g, "\\\\").replace(/"/g, "\\\"") + "\"";
	}
	return s + "}";
}
function p2(w, n) {
	w.byte(48 + (n / 10 | 0));
	w.byte(48 + n % 10);
}
/** ISO-8601 UTC bytes, byte-identical to Date.toISOString() for years 0000-9999. Extended years (±YYYYYY)
*  and Invalid Date fall back to toISOString — which throws on Invalid Date, exactly as the old text path. */
function writeIso(w, d) {
	const y = d.getUTCFullYear();
	if (!(y >= 0 && y <= 9999)) {
		w.asc(d.toISOString());
		return;
	}
	w.byte(48 + (y / 1e3 | 0) % 10);
	w.byte(48 + (y / 100 | 0) % 10);
	w.byte(48 + (y / 10 | 0) % 10);
	w.byte(48 + y % 10);
	w.byte(45);
	p2(w, d.getUTCMonth() + 1);
	w.byte(45);
	p2(w, d.getUTCDate());
	w.byte(84);
	p2(w, d.getUTCHours());
	w.byte(58);
	p2(w, d.getUTCMinutes());
	w.byte(58);
	p2(w, d.getUTCSeconds());
	const ms = d.getUTCMilliseconds();
	w.byte(46);
	w.byte(48 + (ms / 100 | 0));
	w.byte(48 + (ms / 10 | 0) % 10);
	w.byte(48 + ms % 10);
	w.byte(90);
}
/** Write s with '"' and '\' backslash-escaped (no surrounding quotes); user text stays utf8. */
function writeEscQuoted(w, s) {
	let start = 0;
	for (let i = 0; i < s.length; i++) {
		const c = s.charCodeAt(i);
		if (c === 34 || c === 92) {
			if (i > start) w.str(s.slice(start, i));
			w.byte(92);
			start = i;
		}
	}
	if (start < s.length) w.str(s.slice(start));
}
function writeArrayBody(w, arr) {
	w.byte(123);
	for (let i = 0; i < arr.length; i++) {
		if (i) w.byte(44);
		const v = arr[i];
		if (v == null) {
			w.asc("NULL");
			continue;
		}
		if (Array.isArray(v)) {
			writeArrayBody(w, v);
			continue;
		}
		if (typeof v === "number" || typeof v === "bigint") {
			w.asc(String(v));
			continue;
		}
		if (typeof v === "boolean") {
			w.byte(v ? 116 : 102);
			continue;
		}
		w.byte(34);
		if (v instanceof Date) writeIso(w, v);
		else writeEscQuoted(w, bytesOf(v) ? "\\x" + bytesOf(v).toString("hex") : typeof v === "object" ? JSON.stringify(v) : String(v));
		w.byte(34);
	}
	w.byte(125);
}
/** Write-through equivalent of w.lpStr(arrayLiteral(arr)): int32 length + '{…}' bytes, no JS string. */
function arrayLiteralInto(w, arr) {
	const lp = w.mark();
	w.int32(0);
	const s = w.mark();
	writeArrayBody(w, arr);
	w.patch32(lp, w.mark() - s);
}
/** Compile the per-statement param plan from cached ParameterDescription OIDs. Returns null when
*  no param has a binary encoder (pure-text statement — callers keep the plain path). */
function compileParamPlan(oids) {
	let any = false;
	const encs = oids.map((o) => {
		const e = binEncoderFor(o);
		if (e) any = true;
		return e;
	});
	if (!any) return null;
	return (w, v, i) => {
		const e = i < encs.length ? encs[i] : null;
		return e ? e(w, v) : encodeValueInto(w, v);
	};
}
const JIT_FAST = /* @__PURE__ */ new Set([
	16,
	21,
	23,
	20,
	701,
	1114,
	1184
]);
const JIT_MAX_PERIOD = 64;
let bindSeq = 0;
function paramPeriod(oids) {
	const n = oids.length;
	for (let p = 1; p < n; p++) {
		if (n % p !== 0) continue;
		let ok = true;
		for (let i = p; i < n; i++) if (oids[i] !== oids[i - p]) {
			ok = false;
			break;
		}
		if (ok) return p;
	}
	return n;
}
/** Returns null (=> caller uses the generic write-through plan) when the row width exceeds JIT_MAX_PERIOD. */
function compileBindEncoder(name, oids, resultFormat) {
	const n = oids.length;
	const p = n === 0 ? 0 : paramPeriod(oids);
	if (p > JIT_MAX_PERIOD) return null;
	const rowCount = p === 0 ? 0 : n / p;
	const i16 = (x) => {
		const b = Buffer.allocUnsafe(2);
		b.writeUInt16BE(x);
		return b;
	};
	const nameBuf = Buffer.from(name, "utf8");
	const fmtSection = Buffer.allocUnsafe(n * 2);
	for (let i = 0; i < n; i++) fmtSection.writeUInt16BE(JIT_FAST.has(oids[i % p]) ? 1 : 0, i * 2);
	const PREFIX = Buffer.concat([
		Buffer.from([0]),
		nameBuf,
		Buffer.from([0]),
		i16(n),
		fmtSection,
		i16(n)
	]);
	const FMT0 = 1 + nameBuf.length + 1 + 2;
	const RESULTFMT = Array.isArray(resultFormat) ? Buffer.concat([i16(resultFormat.length), ...resultFormat.map(i16)]) : Buffer.concat([i16(1), i16(resultFormat)]);
	const EXECSYNC = Buffer.concat([W.execute("", 0), W.sync()]);
	const C = [];
	for (let c = 0; c < p; c++) C.push(JIT_FAST.has(oids[c]) ? null : binEncoderFor(oids[c]) ?? encodeValueInto);
	const cols = [];
	for (let c = 0; c < p; c++) {
		const off = `fb + ${c * 2}`;
		const fb = `{ const f = enc(w, x); if (f !== 1) w.patch16(${off}, f) }`;
		let s;
		switch (oids[c]) {
			case 16:
				s = `if (typeof x !== 'boolean') ${fb} else { w.int32(1); w.byte(x ? 1 : 0) }`;
				break;
			case 21:
				s = `if (typeof x !== 'number' || !Number.isInteger(x) || x < -32768 || x > 32767) ${fb} else { w.int32(2); w.int16(x & 0xffff) }`;
				break;
			case 23:
				s = `if (typeof x !== 'number' || !Number.isInteger(x) || x < -2147483648 || x > 2147483647) ${fb} else { w.int32(4); w.int32(x) }`;
				break;
			case 20:
				s = `if (typeof x === 'number' && Number.isSafeInteger(x)) w.lpI64(x); else if (typeof x === 'bigint' && x >= I64_MIN && x <= I64_MAX) w.lpI64Big(x); else ${fb}`;
				break;
			case 701:
				s = `if (typeof x !== 'number') ${fb} else w.lpF8(x)`;
				break;
			case 1114:
			case 1184:
				s = `if (!(x instanceof Date)) ${fb} else { const ms = x.getTime() - PG_EPOCH_MS; if (Number.isNaN(ms)) ${fb} else if (ms >= -MS_SAFE && ms <= MS_SAFE) w.lpI64(ms * 1000); else w.lpI64Big(BigInt(ms) * 1000n) }`;
				break;
			case 25:
			case 1043:
				s = `if (typeof x === 'string') { if (x.indexOf('\\u0000') !== -1) throw new Error(NUL_MSG); w.lpStr(x) } else { const f = enc(w, x); if (f !== 0) w.patch16(${off}, f) }`;
				break;
			default: s = `const f = C[${c}](w, x); if (f !== 0) w.patch16(${off}, f)`;
		}
		cols.push(`{ const x = v[vb + ${c}]; ${s} }`);
	}
	const body = cols.join("\n");
	const src = `w.start("B"); const base = w.mark(); w.bytes(PREFIX); ${rowCount > 1 ? `for (let r = 0; r < ${rowCount}; r++) { const vb = r * ${p}, fb = base + ${FMT0} + r * ${p * 2}; ${body} }` : `{ const vb = 0, fb = base + ${FMT0}; ${body} }`} w.bytes(RESULTFMT); w.end(); w.bytes(EXECSYNC);`;
	const srcName = `postgres-bind-${++bindSeq}.${name.replace(/[^\w-]+/g, "").slice(0, 40) || "unnamed"}.p${p}.js`;
	return new Function("PREFIX", "RESULTFMT", "EXECSYNC", "enc", "C", "PG_EPOCH_MS", "MS_SAFE", "I64_MIN", "I64_MAX", "NUL_MSG", `return (w, v) => { ${src} }\n//# sourceURL=${srcName}`)(PREFIX, RESULTFMT, EXECSYNC, encodeValueInto, C, PG_EPOCH_MS, MS_SAFE, I64_MIN, I64_MAX, NUL_MSG);
}
/** Wrap pre-encoded parameter bytes for query(sql, rawParams({...}), opts). Combine with
*  `params: ['text','int8']` to pin the OIDs in Parse, and mode:'wire' for a no-conversion
*  gateway path. Only the formats/values length relationship is validated — the caller owns
*  the bytes' correctness, exactly as with 'wire' on the way back. */
function rawParams(spec) {
	const f = spec.formats ?? [];
	if (f.length !== 0 && f.length !== 1 && f.length !== spec.values.length) throw new Error(`@drizzle/postgres: rawParams formats must have 0, 1, or values.length (${spec.values.length}) entries — got ${f.length}`);
	return {
		__rawParams: true,
		formats: f,
		values: spec.values
	};
}
const isRawParams = (x) => typeof x === "object" && x !== null && x.__rawParams === true;
/** JS value -> JSON-transportable text parameter (the HTTP protocols' request encoding — mirrors the
*  wire driver's semantics: bytea as \x hex, Date ISO, BigInt decimal string, ARRAYS as a PG '{…}'
*  literal (encodeParam/encodeValueInto do the same — NOT JSON), other objects as JSON text).
*  Shared by @drizzle-team/postgres/neon-http and @drizzle-team/postgres/http.
*
*  `declaredOid` is the param's DECLARED type when the caller pinned one (`types: [...]`): a declared
*  json/jsonb wins over the value's shape, so a JS array bound to a json param goes out as JSON text —
*  exactly what the wire path's binEncoderFor(114/3802) does. */
function encodeJsonParam(v, declaredOid) {
	if (v == null) return null;
	if (declaredOid === 114 || declaredOid === 3802) return typeof v === "string" ? v : JSON.stringify(v);
	if (v instanceof Uint8Array) return "\\x" + (Buffer.isBuffer(v) ? v : Buffer.from(v.buffer, v.byteOffset, v.byteLength)).toString("hex");
	if (v instanceof Date) return v.toISOString();
	if (typeof v === "bigint") return v.toString();
	if (Array.isArray(v)) return arrayLiteral(v);
	if (typeof v === "object") return JSON.stringify(v);
	if (typeof v === "string" && v.indexOf("\0") !== -1) throw new Error("parameter contains NUL byte (0x00), which PostgreSQL text values cannot represent");
	return v;
}
/** encodeJsonParam over a whole param list. Use this instead of `params.map(encodeJsonParam)` — map
*  would pass the INDEX as `declaredOid`. `oids` (from resolveParamTypes) is optional and positional. */
const encodeJsonParams = (params, oids) => params.map((v, i) => encodeJsonParam(v, oids?.[i]));
/** `set transaction snapshot '…'` — the id is quoted as a literal. */
function setTransactionSnapshotSql(snapshot) {
	return `set transaction snapshot '${snapshot.replace(/'/g, "''")}'`;
}
//#endregion
export { arrayLiteral, arrayLiteralInto, bytesOf, compileBindEncoder, compileParamPlan, copyBinarySupported, copyRowsBinary, copyRowsText, encodeJsonParam, encodeJsonParams, encodeParam, encodeValueInto, isRawParams, rawParams, setTransactionSnapshotSql };
