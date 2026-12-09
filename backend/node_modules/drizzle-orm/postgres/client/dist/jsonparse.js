//#region src/jsonparse.ts
const MAX_SAFE_DIGITS = 16;
/** Cheap pre-scan: true if b[start, end) MIGHT contain an integer literal JSON.parse would
*  round (a run of >= 16 consecutive ASCII digits). No allocation, no parse, early-exit on the
*  first hit. NEVER a false negative for a PG-rendered bigint (so correctness is preserved);
*  false positives — a 16-digit-but-safe int, or a long digit run inside a string — only cost
*  a slow path. Lets a decoder fast-path the common (no-bigint) case through native JSON.parse. */
function mayHaveBigInt(b, start, end) {
	let run = 0;
	for (let p = start; p < end; p++) {
		const c = b[p];
		if (c >= 48 && c <= 57) {
			if (++run >= MAX_SAFE_DIGITS) return true;
		} else run = 0;
	}
	return false;
}
/** Parse the JSON value in b[start, end) with bigint-safe integers. Trusts well-formed JSON. */
function parseJsonBuffer(b, start, end, big = "number") {
	let p = start;
	const ws = () => {
		while (p < end) {
			const c = b[p];
			if (c === 32 || c === 9 || c === 10 || c === 13) p++;
			else break;
		}
	};
	function string() {
		p++;
		const s = p;
		let esc = false;
		while (p < end) {
			const c = b[p];
			if (c === 92) {
				esc = true;
				p += 2;
				continue;
			}
			if (c === 34) break;
			p++;
		}
		const out = esc ? JSON.parse(b.toString("utf8", s - 1, p + 1)) : b.toString("utf8", s, p);
		p++;
		return out;
	}
	function number() {
		const s = p;
		let isFloat = false;
		if (b[p] === 45) p++;
		while (p < end) {
			const c = b[p];
			if (c >= 48 && c <= 57) {
				p++;
				continue;
			}
			if (c === 46 || c === 101 || c === 69 || c === 43 || c === 45) {
				isFloat = true;
				p++;
				continue;
			}
			break;
		}
		if (isFloat || big === "number") return Number(b.toString("utf8", s, p));
		let neg = false, q = s, x = 0;
		if (b[q] === 45) {
			neg = true;
			q++;
		}
		for (; q < p; q++) x = x * 10 + (b[q] - 48);
		if (neg) x = -x;
		if (Number.isSafeInteger(x)) return x;
		const raw = b.toString("utf8", s, p);
		return big === "bigint" ? BigInt(raw) : raw;
	}
	function array() {
		p++;
		const a = [];
		ws();
		if (b[p] === 93) {
			p++;
			return a;
		}
		for (;;) {
			a.push(value());
			ws();
			if (b[p] === 44) {
				p++;
				continue;
			}
			p++;
			break;
		}
		return a;
	}
	function object() {
		p++;
		const o = {};
		ws();
		if (b[p] === 125) {
			p++;
			return o;
		}
		for (;;) {
			ws();
			const k = string();
			ws();
			p++;
			const v = value();
			if (k === "__proto__") Object.defineProperty(o, k, {
				value: v,
				writable: true,
				enumerable: true,
				configurable: true
			});
			else o[k] = v;
			ws();
			if (b[p] === 44) {
				p++;
				continue;
			}
			p++;
			break;
		}
		return o;
	}
	function value() {
		ws();
		const c = b[p];
		if (c === 123) return object();
		if (c === 91) return array();
		if (c === 34) return string();
		if (c === 116) {
			p += 4;
			return true;
		}
		if (c === 102) {
			p += 5;
			return false;
		}
		if (c === 110) {
			p += 4;
			return null;
		}
		return number();
	}
	return value();
}
//#endregion
export { mayHaveBigInt, parseJsonBuffer };
