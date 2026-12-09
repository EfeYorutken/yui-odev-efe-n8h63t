
import { o as __toESM, r as __exportAll, t as __commonJSMin } from "./rolldown-runtime-JzxLWLgU.js";
import { A as stringifyTuplesArray, N as trimChar, P as wrapWith, T as parseIntervalFields, _ as hasTimeZoneSuffix, a as parseParams, b as isTimestamp, i as numberForTs, k as stringifyArray, l as parse, n as escapeForSqlTemplate, o as unescapeFromSqlDefault, r as escapeForTsLiteral, s as hash, t as escapeForSqlDefault, u as stringify, v as isDate, w as parseEWKB, y as isTime } from "./grammar-B3vKKcPp.js";
//#endregion
//#region ../node_modules/.pnpm/@js-temporal+polyfill@0.5.1/node_modules/@js-temporal/polyfill/dist/index.esm.js
var import_jsbi_cjs = /* @__PURE__ */ __toESM((/* @__PURE__ */ __commonJSMin(((exports, module) => {
	var JSBI = class JSBI extends Array {
		constructor(i, _) {
			if (super(i), this.sign = _, Object.setPrototypeOf(this, JSBI.prototype), i > JSBI.__kMaxLength) throw new RangeError("Maximum BigInt size exceeded");
		}
		static BigInt(i) {
			var _ = Math.floor, t = Number.isFinite;
			if ("number" == typeof i) {
				if (0 === i) return JSBI.__zero();
				if (JSBI.__isOneDigitInt(i)) return 0 > i ? JSBI.__oneDigit(-i, !0) : JSBI.__oneDigit(i, !1);
				if (!t(i) || _(i) !== i) throw new RangeError("The number " + i + " cannot be converted to BigInt because it is not an integer");
				return JSBI.__fromDouble(i);
			}
			if ("string" == typeof i) {
				const _ = JSBI.__fromString(i);
				if (null === _) throw new SyntaxError("Cannot convert " + i + " to a BigInt");
				return _;
			}
			if ("boolean" == typeof i) return !0 === i ? JSBI.__oneDigit(1, !1) : JSBI.__zero();
			if ("object" == typeof i) {
				if (i.constructor === JSBI) return i;
				const _ = JSBI.__toPrimitive(i);
				return JSBI.BigInt(_);
			}
			throw new TypeError("Cannot convert " + i + " to a BigInt");
		}
		toDebugString() {
			const i = ["BigInt["];
			for (const _ of this) i.push((_ ? (_ >>> 0).toString(16) : _) + ", ");
			return i.push("]"), i.join("");
		}
		toString(i = 10) {
			if (2 > i || 36 < i) throw new RangeError("toString() radix argument must be between 2 and 36");
			return 0 === this.length ? "0" : 0 == (i & i - 1) ? JSBI.__toStringBasePowerOfTwo(this, i) : JSBI.__toStringGeneric(this, i, !1);
		}
		valueOf() {
			throw new Error("Convert JSBI instances to native numbers using `toNumber`.");
		}
		static toNumber(i) {
			const _ = i.length;
			if (0 === _) return 0;
			if (1 === _) {
				const _ = i.__unsignedDigit(0);
				return i.sign ? -_ : _;
			}
			const t = i.__digit(_ - 1), e = JSBI.__clz30(t), n = 30 * _ - e;
			if (1024 < n) return i.sign ? -Infinity : 1 / 0;
			let g = n - 1, o = t, s = _ - 1;
			const l = e + 3;
			let r = 32 === l ? 0 : o << l;
			r >>>= 12;
			const a = l - 12;
			let u = 12 <= l ? 0 : o << 20 + l, d = 20 + l;
			for (0 < a && 0 < s && (s--, o = i.__digit(s), r |= o >>> 30 - a, u = o << a + 2, d = a + 2); 0 < d && 0 < s;) s--, o = i.__digit(s), u |= 30 <= d ? o << d - 30 : o >>> 30 - d, d -= 30;
			const h = JSBI.__decideRounding(i, d, s, o);
			if ((1 === h || 0 === h && 1 == (1 & u)) && (u = u + 1 >>> 0, 0 === u && (r++, 0 != r >>> 20 && (r = 0, g++, 1023 < g)))) return i.sign ? -Infinity : 1 / 0;
			const m = i.sign ? -2147483648 : 0;
			return g = g + 1023 << 20, JSBI.__kBitConversionInts[JSBI.__kBitConversionIntHigh] = m | g | r, JSBI.__kBitConversionInts[JSBI.__kBitConversionIntLow] = u, JSBI.__kBitConversionDouble[0];
		}
		static unaryMinus(i) {
			if (0 === i.length) return i;
			const _ = i.__copy();
			return _.sign = !i.sign, _;
		}
		static bitwiseNot(i) {
			return i.sign ? JSBI.__absoluteSubOne(i).__trim() : JSBI.__absoluteAddOne(i, !0);
		}
		static exponentiate(i, _) {
			if (_.sign) throw new RangeError("Exponent must be positive");
			if (0 === _.length) return JSBI.__oneDigit(1, !1);
			if (0 === i.length) return i;
			if (1 === i.length && 1 === i.__digit(0)) return i.sign && 0 == (1 & _.__digit(0)) ? JSBI.unaryMinus(i) : i;
			if (1 < _.length) throw new RangeError("BigInt too big");
			let t = _.__unsignedDigit(0);
			if (1 === t) return i;
			if (t >= JSBI.__kMaxLengthBits) throw new RangeError("BigInt too big");
			if (1 === i.length && 2 === i.__digit(0)) {
				const _ = 1 + (0 | t / 30), e = i.sign && 0 != (1 & t), n = new JSBI(_, e);
				n.__initializeDigits();
				const g = 1 << t % 30;
				return n.__setDigit(_ - 1, g), n;
			}
			let e = null, n = i;
			for (0 != (1 & t) && (e = i), t >>= 1; 0 !== t; t >>= 1) n = JSBI.multiply(n, n), 0 != (1 & t) && (null === e ? e = n : e = JSBI.multiply(e, n));
			return e;
		}
		static multiply(_, t) {
			if (0 === _.length) return _;
			if (0 === t.length) return t;
			let i = _.length + t.length;
			30 <= _.__clzmsd() + t.__clzmsd() && i--;
			const e = new JSBI(i, _.sign !== t.sign);
			e.__initializeDigits();
			for (let n = 0; n < _.length; n++) JSBI.__multiplyAccumulate(t, _.__digit(n), e, n);
			return e.__trim();
		}
		static divide(i, _) {
			if (0 === _.length) throw new RangeError("Division by zero");
			if (0 > JSBI.__absoluteCompare(i, _)) return JSBI.__zero();
			const t = i.sign !== _.sign, e = _.__unsignedDigit(0);
			let n;
			if (1 === _.length && 32767 >= e) {
				if (1 === e) return t === i.sign ? i : JSBI.unaryMinus(i);
				n = JSBI.__absoluteDivSmall(i, e, null);
			} else n = JSBI.__absoluteDivLarge(i, _, !0, !1);
			return n.sign = t, n.__trim();
		}
		static remainder(i, _) {
			if (0 === _.length) throw new RangeError("Division by zero");
			if (0 > JSBI.__absoluteCompare(i, _)) return i;
			const t = _.__unsignedDigit(0);
			if (1 === _.length && 32767 >= t) {
				if (1 === t) return JSBI.__zero();
				const _ = JSBI.__absoluteModSmall(i, t);
				return 0 === _ ? JSBI.__zero() : JSBI.__oneDigit(_, i.sign);
			}
			const e = JSBI.__absoluteDivLarge(i, _, !1, !0);
			return e.sign = i.sign, e.__trim();
		}
		static add(i, _) {
			const t = i.sign;
			return t === _.sign ? JSBI.__absoluteAdd(i, _, t) : 0 <= JSBI.__absoluteCompare(i, _) ? JSBI.__absoluteSub(i, _, t) : JSBI.__absoluteSub(_, i, !t);
		}
		static subtract(i, _) {
			const t = i.sign;
			return t === _.sign ? 0 <= JSBI.__absoluteCompare(i, _) ? JSBI.__absoluteSub(i, _, t) : JSBI.__absoluteSub(_, i, !t) : JSBI.__absoluteAdd(i, _, t);
		}
		static leftShift(i, _) {
			return 0 === _.length || 0 === i.length ? i : _.sign ? JSBI.__rightShiftByAbsolute(i, _) : JSBI.__leftShiftByAbsolute(i, _);
		}
		static signedRightShift(i, _) {
			return 0 === _.length || 0 === i.length ? i : _.sign ? JSBI.__leftShiftByAbsolute(i, _) : JSBI.__rightShiftByAbsolute(i, _);
		}
		static unsignedRightShift() {
			throw new TypeError("BigInts have no unsigned right shift; use >> instead");
		}
		static lessThan(i, _) {
			return 0 > JSBI.__compareToBigInt(i, _);
		}
		static lessThanOrEqual(i, _) {
			return 0 >= JSBI.__compareToBigInt(i, _);
		}
		static greaterThan(i, _) {
			return 0 < JSBI.__compareToBigInt(i, _);
		}
		static greaterThanOrEqual(i, _) {
			return 0 <= JSBI.__compareToBigInt(i, _);
		}
		static equal(_, t) {
			if (_.sign !== t.sign) return !1;
			if (_.length !== t.length) return !1;
			for (let e = 0; e < _.length; e++) if (_.__digit(e) !== t.__digit(e)) return !1;
			return !0;
		}
		static notEqual(i, _) {
			return !JSBI.equal(i, _);
		}
		static bitwiseAnd(i, _) {
			var t = Math.max;
			if (!i.sign && !_.sign) return JSBI.__absoluteAnd(i, _).__trim();
			if (i.sign && _.sign) {
				const e = t(i.length, _.length) + 1;
				let n = JSBI.__absoluteSubOne(i, e);
				const g = JSBI.__absoluteSubOne(_);
				return n = JSBI.__absoluteOr(n, g, n), JSBI.__absoluteAddOne(n, !0, n).__trim();
			}
			return i.sign && ([i, _] = [_, i]), JSBI.__absoluteAndNot(i, JSBI.__absoluteSubOne(_)).__trim();
		}
		static bitwiseXor(i, _) {
			var t = Math.max;
			if (!i.sign && !_.sign) return JSBI.__absoluteXor(i, _).__trim();
			if (i.sign && _.sign) {
				const e = t(i.length, _.length), n = JSBI.__absoluteSubOne(i, e), g = JSBI.__absoluteSubOne(_);
				return JSBI.__absoluteXor(n, g, n).__trim();
			}
			const e = t(i.length, _.length) + 1;
			i.sign && ([i, _] = [_, i]);
			let n = JSBI.__absoluteSubOne(_, e);
			return n = JSBI.__absoluteXor(n, i, n), JSBI.__absoluteAddOne(n, !0, n).__trim();
		}
		static bitwiseOr(i, _) {
			var t = Math.max;
			const e = t(i.length, _.length);
			if (!i.sign && !_.sign) return JSBI.__absoluteOr(i, _).__trim();
			if (i.sign && _.sign) {
				let t = JSBI.__absoluteSubOne(i, e);
				const n = JSBI.__absoluteSubOne(_);
				return t = JSBI.__absoluteAnd(t, n, t), JSBI.__absoluteAddOne(t, !0, t).__trim();
			}
			i.sign && ([i, _] = [_, i]);
			let n = JSBI.__absoluteSubOne(_, e);
			return n = JSBI.__absoluteAndNot(n, i, n), JSBI.__absoluteAddOne(n, !0, n).__trim();
		}
		static asIntN(_, t) {
			var i = Math.floor;
			if (0 === t.length) return t;
			if (_ = i(_), 0 > _) throw new RangeError("Invalid value: not (convertible to) a safe integer");
			if (0 === _) return JSBI.__zero();
			if (_ >= JSBI.__kMaxLengthBits) return t;
			const e = 0 | (_ + 29) / 30;
			if (t.length < e) return t;
			const g = t.__unsignedDigit(e - 1), o = 1 << (_ - 1) % 30;
			if (t.length === e && g < o) return t;
			if (!((g & o) === o)) return JSBI.__truncateToNBits(_, t);
			if (!t.sign) return JSBI.__truncateAndSubFromPowerOfTwo(_, t, !0);
			if (0 == (g & o - 1)) {
				for (let n = e - 2; 0 <= n; n--) if (0 !== t.__digit(n)) return JSBI.__truncateAndSubFromPowerOfTwo(_, t, !1);
				return t.length === e && g === o ? t : JSBI.__truncateToNBits(_, t);
			}
			return JSBI.__truncateAndSubFromPowerOfTwo(_, t, !1);
		}
		static asUintN(i, _) {
			var t = Math.floor;
			if (0 === _.length) return _;
			if (i = t(i), 0 > i) throw new RangeError("Invalid value: not (convertible to) a safe integer");
			if (0 === i) return JSBI.__zero();
			if (_.sign) {
				if (i > JSBI.__kMaxLengthBits) throw new RangeError("BigInt too big");
				return JSBI.__truncateAndSubFromPowerOfTwo(i, _, !1);
			}
			if (i >= JSBI.__kMaxLengthBits) return _;
			const e = 0 | (i + 29) / 30;
			if (_.length < e) return _;
			const g = i % 30;
			if (_.length == e) {
				if (0 === g) return _;
				if (0 == _.__digit(e - 1) >>> g) return _;
			}
			return JSBI.__truncateToNBits(i, _);
		}
		static ADD(i, _) {
			if (i = JSBI.__toPrimitive(i), _ = JSBI.__toPrimitive(_), "string" == typeof i) return "string" != typeof _ && (_ = _.toString()), i + _;
			if ("string" == typeof _) return i.toString() + _;
			if (i = JSBI.__toNumeric(i), _ = JSBI.__toNumeric(_), JSBI.__isBigInt(i) && JSBI.__isBigInt(_)) return JSBI.add(i, _);
			if ("number" == typeof i && "number" == typeof _) return i + _;
			throw new TypeError("Cannot mix BigInt and other types, use explicit conversions");
		}
		static LT(i, _) {
			return JSBI.__compare(i, _, 0);
		}
		static LE(i, _) {
			return JSBI.__compare(i, _, 1);
		}
		static GT(i, _) {
			return JSBI.__compare(i, _, 2);
		}
		static GE(i, _) {
			return JSBI.__compare(i, _, 3);
		}
		static EQ(i, _) {
			for (;;) {
				if (JSBI.__isBigInt(i)) return JSBI.__isBigInt(_) ? JSBI.equal(i, _) : JSBI.EQ(_, i);
				if ("number" == typeof i) {
					if (JSBI.__isBigInt(_)) return JSBI.__equalToNumber(_, i);
					if ("object" != typeof _) return i == _;
					_ = JSBI.__toPrimitive(_);
				} else if ("string" == typeof i) {
					if (JSBI.__isBigInt(_)) return i = JSBI.__fromString(i), null !== i && JSBI.equal(i, _);
					if ("object" != typeof _) return i == _;
					_ = JSBI.__toPrimitive(_);
				} else if ("boolean" == typeof i) {
					if (JSBI.__isBigInt(_)) return JSBI.__equalToNumber(_, +i);
					if ("object" != typeof _) return i == _;
					_ = JSBI.__toPrimitive(_);
				} else if ("symbol" == typeof i) {
					if (JSBI.__isBigInt(_)) return !1;
					if ("object" != typeof _) return i == _;
					_ = JSBI.__toPrimitive(_);
				} else if ("object" == typeof i) {
					if ("object" == typeof _ && _.constructor !== JSBI) return i == _;
					i = JSBI.__toPrimitive(i);
				} else return i == _;
			}
		}
		static NE(i, _) {
			return !JSBI.EQ(i, _);
		}
		static DataViewGetBigInt64(i, _, t = !1) {
			return JSBI.asIntN(64, JSBI.DataViewGetBigUint64(i, _, t));
		}
		static DataViewGetBigUint64(i, _, t = !1) {
			const [e, n] = t ? [4, 0] : [0, 4], g = i.getUint32(_ + e, t), o = i.getUint32(_ + n, t), s = new JSBI(3, !1);
			return s.__setDigit(0, 1073741823 & o), s.__setDigit(1, (268435455 & g) << 2 | o >>> 30), s.__setDigit(2, g >>> 28), s.__trim();
		}
		static DataViewSetBigInt64(i, _, t, e = !1) {
			JSBI.DataViewSetBigUint64(i, _, t, e);
		}
		static DataViewSetBigUint64(i, _, t, e = !1) {
			t = JSBI.asUintN(64, t);
			let n = 0, g = 0;
			if (0 < t.length && (g = t.__digit(0), 1 < t.length)) {
				const i = t.__digit(1);
				g |= i << 30, n = i >>> 2, 2 < t.length && (n |= t.__digit(2) << 28);
			}
			const [o, s] = e ? [4, 0] : [0, 4];
			i.setUint32(_ + o, n, e), i.setUint32(_ + s, g, e);
		}
		static __zero() {
			return new JSBI(0, !1);
		}
		static __oneDigit(i, _) {
			const t = new JSBI(1, _);
			return t.__setDigit(0, i), t;
		}
		__copy() {
			const _ = new JSBI(this.length, this.sign);
			for (let t = 0; t < this.length; t++) _[t] = this[t];
			return _;
		}
		__trim() {
			let i = this.length, _ = this[i - 1];
			for (; 0 === _;) i--, _ = this[i - 1], this.pop();
			return 0 === i && (this.sign = !1), this;
		}
		__initializeDigits() {
			for (let _ = 0; _ < this.length; _++) this[_] = 0;
		}
		static __decideRounding(i, _, t, e) {
			if (0 < _) return -1;
			let n;
			if (0 > _) n = -_ - 1;
			else {
				if (0 === t) return -1;
				t--, e = i.__digit(t), n = 29;
			}
			let g = 1 << n;
			if (0 == (e & g)) return -1;
			if (g -= 1, 0 != (e & g)) return 1;
			for (; 0 < t;) if (t--, 0 !== i.__digit(t)) return 1;
			return 0;
		}
		static __fromDouble(i) {
			JSBI.__kBitConversionDouble[0] = i;
			const t = (2047 & JSBI.__kBitConversionInts[JSBI.__kBitConversionIntHigh] >>> 20) - 1023, e = (0 | t / 30) + 1, n = new JSBI(e, 0 > i);
			let g = 1048575 & JSBI.__kBitConversionInts[JSBI.__kBitConversionIntHigh] | 1048576, o = JSBI.__kBitConversionInts[JSBI.__kBitConversionIntLow];
			const s = 20, l = t % 30;
			let r, a = 0;
			if (l < 20) {
				const i = s - l;
				a = i + 32, r = g >>> i, g = g << 32 - i | o >>> i, o <<= 32 - i;
			} else if (l === 20) a = 32, r = g, g = o, o = 0;
			else {
				const i = l - s;
				a = 32 - i, r = g << i | o >>> 32 - i, g = o << i, o = 0;
			}
			n.__setDigit(e - 1, r);
			for (let _ = e - 2; 0 <= _; _--) 0 < a ? (a -= 30, r = g >>> 2, g = g << 30 | o >>> 2, o <<= 30) : r = 0, n.__setDigit(_, r);
			return n.__trim();
		}
		static __isWhitespace(i) {
			return !!(13 >= i && 9 <= i) || (159 >= i ? 32 == i : 131071 >= i ? 160 == i || 5760 == i : 196607 >= i ? (i &= 131071, 10 >= i || 40 == i || 41 == i || 47 == i || 95 == i || 4096 == i) : 65279 == i);
		}
		static __fromString(i, _ = 0) {
			let t = 0;
			const e = i.length;
			let n = 0;
			if (n === e) return JSBI.__zero();
			let g = i.charCodeAt(n);
			for (; JSBI.__isWhitespace(g);) {
				if (++n === e) return JSBI.__zero();
				g = i.charCodeAt(n);
			}
			if (43 === g) {
				if (++n === e) return null;
				g = i.charCodeAt(n), t = 1;
			} else if (45 === g) {
				if (++n === e) return null;
				g = i.charCodeAt(n), t = -1;
			}
			if (0 === _) {
				if (_ = 10, 48 === g) {
					if (++n === e) return JSBI.__zero();
					if (g = i.charCodeAt(n), 88 === g || 120 === g) {
						if (_ = 16, ++n === e) return null;
						g = i.charCodeAt(n);
					} else if (79 === g || 111 === g) {
						if (_ = 8, ++n === e) return null;
						g = i.charCodeAt(n);
					} else if (66 === g || 98 === g) {
						if (_ = 2, ++n === e) return null;
						g = i.charCodeAt(n);
					}
				}
			} else if (16 === _ && 48 === g) {
				if (++n === e) return JSBI.__zero();
				if (g = i.charCodeAt(n), 88 === g || 120 === g) {
					if (++n === e) return null;
					g = i.charCodeAt(n);
				}
			}
			if (0 != t && 10 !== _) return null;
			for (; 48 === g;) {
				if (++n === e) return JSBI.__zero();
				g = i.charCodeAt(n);
			}
			const o = e - n;
			let s = JSBI.__kMaxBitsPerChar[_], l = JSBI.__kBitsPerCharTableMultiplier - 1;
			if (o > 1073741824 / s) return null;
			const r = s * o + l >>> JSBI.__kBitsPerCharTableShift, a = new JSBI(0 | (r + 29) / 30, !1), u = 10 > _ ? _ : 10, h = 10 < _ ? _ - 10 : 0;
			if (0 == (_ & _ - 1)) {
				s >>= JSBI.__kBitsPerCharTableShift;
				const _ = [], t = [];
				let o = !1;
				do {
					let l = 0, r = 0;
					for (;;) {
						let _;
						if (g - 48 >>> 0 < u) _ = g - 48;
						else if ((32 | g) - 97 >>> 0 < h) _ = (32 | g) - 87;
						else {
							o = !0;
							break;
						}
						if (r += s, l = l << s | _, ++n === e) {
							o = !0;
							break;
						}
						if (g = i.charCodeAt(n), 30 < r + s) break;
					}
					_.push(l), t.push(r);
				} while (!o);
				JSBI.__fillFromParts(a, _, t);
			} else {
				a.__initializeDigits();
				let t = !1, o = 0;
				do {
					let r = 0, b = 1;
					for (;;) {
						let s;
						if (g - 48 >>> 0 < u) s = g - 48;
						else if ((32 | g) - 97 >>> 0 < h) s = (32 | g) - 87;
						else {
							t = !0;
							break;
						}
						const l = b * _;
						if (1073741823 < l) break;
						if (b = l, r = r * _ + s, o++, ++n === e) {
							t = !0;
							break;
						}
						g = i.charCodeAt(n);
					}
					l = 30 * JSBI.__kBitsPerCharTableMultiplier - 1;
					const D = 0 | (s * o + l >>> JSBI.__kBitsPerCharTableShift) / 30;
					a.__inplaceMultiplyAdd(b, r, D);
				} while (!t);
			}
			if (n !== e) {
				if (!JSBI.__isWhitespace(g)) return null;
				for (n++; n < e; n++) if (g = i.charCodeAt(n), !JSBI.__isWhitespace(g)) return null;
			}
			return a.sign = -1 == t, a.__trim();
		}
		static __fillFromParts(_, t, e) {
			let n = 0, g = 0, o = 0;
			for (let s = t.length - 1; 0 <= s; s--) {
				const i = t[s], l = e[s];
				g |= i << o, o += l, 30 === o ? (_.__setDigit(n++, g), o = 0, g = 0) : 30 < o && (_.__setDigit(n++, 1073741823 & g), o -= 30, g = i >>> l - o);
			}
			if (0 !== g) {
				if (n >= _.length) throw new Error("implementation bug");
				_.__setDigit(n++, g);
			}
			for (; n < _.length; n++) _.__setDigit(n, 0);
		}
		static __toStringBasePowerOfTwo(_, i) {
			const t = _.length;
			let e = i - 1;
			e = (85 & e >>> 1) + (85 & e), e = (51 & e >>> 2) + (51 & e), e = (15 & e >>> 4) + (15 & e);
			const n = e, g = i - 1, o = _.__digit(t - 1), s = JSBI.__clz30(o);
			let l = 0 | (30 * t - s + n - 1) / n;
			if (_.sign && l++, 268435456 < l) throw new Error("string too long");
			const r = Array(l);
			let a = l - 1, u = 0, d = 0;
			for (let e = 0; e < t - 1; e++) {
				const i = _.__digit(e), t = (u | i << d) & g;
				r[a--] = JSBI.__kConversionChars[t];
				const o = n - d;
				for (u = i >>> o, d = 30 - o; d >= n;) r[a--] = JSBI.__kConversionChars[u & g], u >>>= n, d -= n;
			}
			const h = (u | o << d) & g;
			for (r[a--] = JSBI.__kConversionChars[h], u = o >>> n - d; 0 !== u;) r[a--] = JSBI.__kConversionChars[u & g], u >>>= n;
			if (_.sign && (r[a--] = "-"), -1 != a) throw new Error("implementation bug");
			return r.join("");
		}
		static __toStringGeneric(_, i, t) {
			const e = _.length;
			if (0 === e) return "";
			if (1 === e) {
				let e = _.__unsignedDigit(0).toString(i);
				return !1 === t && _.sign && (e = "-" + e), e;
			}
			const n = 30 * e - JSBI.__clz30(_.__digit(e - 1)), o = JSBI.__kMaxBitsPerChar[i] - 1;
			let s = n * JSBI.__kBitsPerCharTableMultiplier;
			s += o - 1, s = 0 | s / o;
			const l = s + 1 >> 1, r = JSBI.exponentiate(JSBI.__oneDigit(i, !1), JSBI.__oneDigit(l, !1));
			let a, u;
			const d = r.__unsignedDigit(0);
			if (1 === r.length && 32767 >= d) {
				a = new JSBI(_.length, !1), a.__initializeDigits();
				let t = 0;
				for (let e = 2 * _.length - 1; 0 <= e; e--) {
					const i = t << 15 | _.__halfDigit(e);
					a.__setHalfDigit(e, 0 | i / d), t = 0 | i % d;
				}
				u = t.toString(i);
			} else {
				const t = JSBI.__absoluteDivLarge(_, r, !0, !0);
				a = t.quotient;
				const e = t.remainder.__trim();
				u = JSBI.__toStringGeneric(e, i, !0);
			}
			a.__trim();
			let h = JSBI.__toStringGeneric(a, i, !0);
			for (; u.length < l;) u = "0" + u;
			return !1 === t && _.sign && (h = "-" + h), h + u;
		}
		static __unequalSign(i) {
			return i ? -1 : 1;
		}
		static __absoluteGreater(i) {
			return i ? -1 : 1;
		}
		static __absoluteLess(i) {
			return i ? 1 : -1;
		}
		static __compareToBigInt(i, _) {
			const t = i.sign;
			if (t !== _.sign) return JSBI.__unequalSign(t);
			const e = JSBI.__absoluteCompare(i, _);
			return 0 < e ? JSBI.__absoluteGreater(t) : 0 > e ? JSBI.__absoluteLess(t) : 0;
		}
		static __compareToNumber(i, _) {
			if (JSBI.__isOneDigitInt(_)) {
				const t = i.sign, e = 0 > _;
				if (t !== e) return JSBI.__unequalSign(t);
				if (0 === i.length) {
					if (e) throw new Error("implementation bug");
					return 0 === _ ? 0 : -1;
				}
				if (1 < i.length) return JSBI.__absoluteGreater(t);
				const n = Math.abs(_), g = i.__unsignedDigit(0);
				return g > n ? JSBI.__absoluteGreater(t) : g < n ? JSBI.__absoluteLess(t) : 0;
			}
			return JSBI.__compareToDouble(i, _);
		}
		static __compareToDouble(i, _) {
			if (_ !== _) return _;
			if (_ === 1 / 0) return -1;
			if (_ === -Infinity) return 1;
			const t = i.sign;
			if (t !== 0 > _) return JSBI.__unequalSign(t);
			if (0 === _) throw new Error("implementation bug: should be handled elsewhere");
			if (0 === i.length) return -1;
			JSBI.__kBitConversionDouble[0] = _;
			const e = 2047 & JSBI.__kBitConversionInts[JSBI.__kBitConversionIntHigh] >>> 20;
			if (2047 == e) throw new Error("implementation bug: handled elsewhere");
			const n = e - 1023;
			if (0 > n) return JSBI.__absoluteGreater(t);
			const g = i.length;
			let o = i.__digit(g - 1);
			const s = JSBI.__clz30(o), l = 30 * g - s, r = n + 1;
			if (l < r) return JSBI.__absoluteLess(t);
			if (l > r) return JSBI.__absoluteGreater(t);
			let a = 1048576 | 1048575 & JSBI.__kBitConversionInts[JSBI.__kBitConversionIntHigh], u = JSBI.__kBitConversionInts[JSBI.__kBitConversionIntLow];
			const d = 20, h = 29 - s;
			if (h !== (0 | (l - 1) % 30)) throw new Error("implementation bug");
			let m, b = 0;
			if (20 > h) {
				const i = d - h;
				b = i + 32, m = a >>> i, a = a << 32 - i | u >>> i, u <<= 32 - i;
			} else if (20 === h) b = 32, m = a, a = u, u = 0;
			else {
				const i = h - d;
				b = 32 - i, m = a << i | u >>> 32 - i, a = u << i, u = 0;
			}
			if (o >>>= 0, m >>>= 0, o > m) return JSBI.__absoluteGreater(t);
			if (o < m) return JSBI.__absoluteLess(t);
			for (let e = g - 2; 0 <= e; e--) {
				0 < b ? (b -= 30, m = a >>> 2, a = a << 30 | u >>> 2, u <<= 30) : m = 0;
				const _ = i.__unsignedDigit(e);
				if (_ > m) return JSBI.__absoluteGreater(t);
				if (_ < m) return JSBI.__absoluteLess(t);
			}
			if (0 !== a || 0 !== u) {
				if (0 === b) throw new Error("implementation bug");
				return JSBI.__absoluteLess(t);
			}
			return 0;
		}
		static __equalToNumber(i, _) {
			var t = Math.abs;
			return JSBI.__isOneDigitInt(_) ? 0 === _ ? 0 === i.length : 1 === i.length && i.sign === 0 > _ && i.__unsignedDigit(0) === t(_) : 0 === JSBI.__compareToDouble(i, _);
		}
		static __comparisonResultToBool(i, _) {
			return 0 === _ ? 0 > i : 1 === _ ? 0 >= i : 2 === _ ? 0 < i : 3 === _ ? 0 <= i : void 0;
		}
		static __compare(i, _, t) {
			if (i = JSBI.__toPrimitive(i), _ = JSBI.__toPrimitive(_), "string" == typeof i && "string" == typeof _) switch (t) {
				case 0: return i < _;
				case 1: return i <= _;
				case 2: return i > _;
				case 3: return i >= _;
			}
			if (JSBI.__isBigInt(i) && "string" == typeof _) return _ = JSBI.__fromString(_), null !== _ && JSBI.__comparisonResultToBool(JSBI.__compareToBigInt(i, _), t);
			if ("string" == typeof i && JSBI.__isBigInt(_)) return i = JSBI.__fromString(i), null !== i && JSBI.__comparisonResultToBool(JSBI.__compareToBigInt(i, _), t);
			if (i = JSBI.__toNumeric(i), _ = JSBI.__toNumeric(_), JSBI.__isBigInt(i)) {
				if (JSBI.__isBigInt(_)) return JSBI.__comparisonResultToBool(JSBI.__compareToBigInt(i, _), t);
				if ("number" != typeof _) throw new Error("implementation bug");
				return JSBI.__comparisonResultToBool(JSBI.__compareToNumber(i, _), t);
			}
			if ("number" != typeof i) throw new Error("implementation bug");
			if (JSBI.__isBigInt(_)) return JSBI.__comparisonResultToBool(JSBI.__compareToNumber(_, i), 2 ^ t);
			if ("number" != typeof _) throw new Error("implementation bug");
			return 0 === t ? i < _ : 1 === t ? i <= _ : 2 === t ? i > _ : 3 === t ? i >= _ : void 0;
		}
		__clzmsd() {
			return JSBI.__clz30(this.__digit(this.length - 1));
		}
		static __absoluteAdd(_, t, e) {
			if (_.length < t.length) return JSBI.__absoluteAdd(t, _, e);
			if (0 === _.length) return _;
			if (0 === t.length) return _.sign === e ? _ : JSBI.unaryMinus(_);
			let n = _.length;
			(0 === _.__clzmsd() || t.length === _.length && 0 === t.__clzmsd()) && n++;
			const g = new JSBI(n, e);
			let o = 0, s = 0;
			for (; s < t.length; s++) {
				const i = _.__digit(s) + t.__digit(s) + o;
				o = i >>> 30, g.__setDigit(s, 1073741823 & i);
			}
			for (; s < _.length; s++) {
				const i = _.__digit(s) + o;
				o = i >>> 30, g.__setDigit(s, 1073741823 & i);
			}
			return s < g.length && g.__setDigit(s, o), g.__trim();
		}
		static __absoluteSub(_, t, e) {
			if (0 === _.length) return _;
			if (0 === t.length) return _.sign === e ? _ : JSBI.unaryMinus(_);
			const n = new JSBI(_.length, e);
			let g = 0, o = 0;
			for (; o < t.length; o++) {
				const i = _.__digit(o) - t.__digit(o) - g;
				g = 1 & i >>> 30, n.__setDigit(o, 1073741823 & i);
			}
			for (; o < _.length; o++) {
				const i = _.__digit(o) - g;
				g = 1 & i >>> 30, n.__setDigit(o, 1073741823 & i);
			}
			return n.__trim();
		}
		static __absoluteAddOne(_, i, t = null) {
			const e = _.length;
			null === t ? t = new JSBI(e, i) : t.sign = i;
			let n = 1;
			for (let g = 0; g < e; g++) {
				const i = _.__digit(g) + n;
				n = i >>> 30, t.__setDigit(g, 1073741823 & i);
			}
			return 0 != n && t.__setDigitGrow(e, 1), t;
		}
		static __absoluteSubOne(_, t) {
			const e = _.length;
			t = t || e;
			const n = new JSBI(t, !1);
			let g = 1;
			for (let o = 0; o < e; o++) {
				const i = _.__digit(o) - g;
				g = 1 & i >>> 30, n.__setDigit(o, 1073741823 & i);
			}
			if (0 != g) throw new Error("implementation bug");
			for (let g = e; g < t; g++) n.__setDigit(g, 0);
			return n;
		}
		static __absoluteAnd(_, t, e = null) {
			let n = _.length, g = t.length, o = g;
			if (n < g) {
				o = n;
				const i = _, e = n;
				_ = t, n = g, t = i, g = e;
			}
			let s = o;
			null === e ? e = new JSBI(s, !1) : s = e.length;
			let l = 0;
			for (; l < o; l++) e.__setDigit(l, _.__digit(l) & t.__digit(l));
			for (; l < s; l++) e.__setDigit(l, 0);
			return e;
		}
		static __absoluteAndNot(_, t, e = null) {
			const n = _.length, g = t.length;
			let o = g;
			n < g && (o = n);
			let s = n;
			null === e ? e = new JSBI(s, !1) : s = e.length;
			let l = 0;
			for (; l < o; l++) e.__setDigit(l, _.__digit(l) & ~t.__digit(l));
			for (; l < n; l++) e.__setDigit(l, _.__digit(l));
			for (; l < s; l++) e.__setDigit(l, 0);
			return e;
		}
		static __absoluteOr(_, t, e = null) {
			let n = _.length, g = t.length, o = g;
			if (n < g) {
				o = n;
				const i = _, e = n;
				_ = t, n = g, t = i, g = e;
			}
			let s = n;
			null === e ? e = new JSBI(s, !1) : s = e.length;
			let l = 0;
			for (; l < o; l++) e.__setDigit(l, _.__digit(l) | t.__digit(l));
			for (; l < n; l++) e.__setDigit(l, _.__digit(l));
			for (; l < s; l++) e.__setDigit(l, 0);
			return e;
		}
		static __absoluteXor(_, t, e = null) {
			let n = _.length, g = t.length, o = g;
			if (n < g) {
				o = n;
				const i = _, e = n;
				_ = t, n = g, t = i, g = e;
			}
			let s = n;
			null === e ? e = new JSBI(s, !1) : s = e.length;
			let l = 0;
			for (; l < o; l++) e.__setDigit(l, _.__digit(l) ^ t.__digit(l));
			for (; l < n; l++) e.__setDigit(l, _.__digit(l));
			for (; l < s; l++) e.__setDigit(l, 0);
			return e;
		}
		static __absoluteCompare(_, t) {
			const e = _.length - t.length;
			if (0 != e) return e;
			let n = _.length - 1;
			for (; 0 <= n && _.__digit(n) === t.__digit(n);) n--;
			return 0 > n ? 0 : _.__unsignedDigit(n) > t.__unsignedDigit(n) ? 1 : -1;
		}
		static __multiplyAccumulate(_, t, e, n) {
			if (0 === t) return;
			const g = 32767 & t, o = t >>> 15;
			let s = 0, l = 0;
			for (let r, a = 0; a < _.length; a++, n++) {
				r = e.__digit(n);
				const i = _.__digit(a), t = 32767 & i, u = i >>> 15, d = JSBI.__imul(t, g), h = JSBI.__imul(t, o), m = JSBI.__imul(u, g), b = JSBI.__imul(u, o);
				r += l + d + s, s = r >>> 30, r &= 1073741823, r += ((32767 & h) << 15) + ((32767 & m) << 15), s += r >>> 30, l = b + (h >>> 15) + (m >>> 15), e.__setDigit(n, 1073741823 & r);
			}
			for (; 0 != s || 0 !== l; n++) {
				let i = e.__digit(n);
				i += s + l, l = 0, s = i >>> 30, e.__setDigit(n, 1073741823 & i);
			}
		}
		static __internalMultiplyAdd(_, t, e, g, o) {
			let s = e, l = 0;
			for (let n = 0; n < g; n++) {
				const i = _.__digit(n), e = JSBI.__imul(32767 & i, t), g = JSBI.__imul(i >>> 15, t), a = e + ((32767 & g) << 15) + l + s;
				s = a >>> 30, l = g >>> 15, o.__setDigit(n, 1073741823 & a);
			}
			if (o.length > g) for (o.__setDigit(g++, s + l); g < o.length;) o.__setDigit(g++, 0);
			else if (0 !== s + l) throw new Error("implementation bug");
		}
		__inplaceMultiplyAdd(i, _, t) {
			t > this.length && (t = this.length);
			const e = 32767 & i, n = i >>> 15;
			let g = 0, o = _;
			for (let s = 0; s < t; s++) {
				const i = this.__digit(s), _ = 32767 & i, t = i >>> 15, l = JSBI.__imul(_, e), r = JSBI.__imul(_, n), a = JSBI.__imul(t, e), u = JSBI.__imul(t, n);
				let d = o + l + g;
				g = d >>> 30, d &= 1073741823, d += ((32767 & r) << 15) + ((32767 & a) << 15), g += d >>> 30, o = u + (r >>> 15) + (a >>> 15), this.__setDigit(s, 1073741823 & d);
			}
			if (0 != g || 0 !== o) throw new Error("implementation bug");
		}
		static __absoluteDivSmall(_, t, e = null) {
			null === e && (e = new JSBI(_.length, !1));
			let n = 0;
			for (let g, o = 2 * _.length - 1; 0 <= o; o -= 2) {
				g = (n << 15 | _.__halfDigit(o)) >>> 0;
				const i = 0 | g / t;
				n = 0 | g % t, g = (n << 15 | _.__halfDigit(o - 1)) >>> 0;
				const s = 0 | g / t;
				n = 0 | g % t, e.__setDigit(o >>> 1, i << 15 | s);
			}
			return e;
		}
		static __absoluteModSmall(_, t) {
			let e = 0;
			for (let n = 2 * _.length - 1; 0 <= n; n--) e = 0 | ((e << 15 | _.__halfDigit(n)) >>> 0) % t;
			return e;
		}
		static __absoluteDivLarge(i, _, t, e) {
			const g = _.__halfDigitLength(), n = _.length, o = i.__halfDigitLength() - g;
			let s = null;
			t && (s = new JSBI(o + 2 >>> 1, !1), s.__initializeDigits());
			const l = new JSBI(g + 2 >>> 1, !1);
			l.__initializeDigits();
			const r = JSBI.__clz15(_.__halfDigit(g - 1));
			0 < r && (_ = JSBI.__specialLeftShift(_, r, 0));
			const a = JSBI.__specialLeftShift(i, r, 1), u = _.__halfDigit(g - 1);
			let d = 0;
			for (let r, h = o; 0 <= h; h--) {
				r = 32767;
				const i = a.__halfDigit(h + g);
				if (i !== u) {
					const t = (i << 15 | a.__halfDigit(h + g - 1)) >>> 0;
					r = 0 | t / u;
					let e = 0 | t % u;
					const n = _.__halfDigit(g - 2), o = a.__halfDigit(h + g - 2);
					for (; JSBI.__imul(r, n) >>> 0 > (e << 16 | o) >>> 0 && (r--, e += u, !(32767 < e)););
				}
				JSBI.__internalMultiplyAdd(_, r, 0, n, l);
				let e = a.__inplaceSub(l, h, g + 1);
				0 !== e && (e = a.__inplaceAdd(_, h, g), a.__setHalfDigit(h + g, 32767 & a.__halfDigit(h + g) + e), r--), t && (1 & h ? d = r << 15 : s.__setDigit(h >>> 1, d | r));
			}
			if (e) return a.__inplaceRightShift(r), t ? {
				quotient: s,
				remainder: a
			} : a;
			if (t) return s;
			throw new Error("unreachable");
		}
		static __clz15(i) {
			return JSBI.__clz30(i) - 15;
		}
		__inplaceAdd(_, t, e) {
			let n = 0;
			for (let g = 0; g < e; g++) {
				const i = this.__halfDigit(t + g) + _.__halfDigit(g) + n;
				n = i >>> 15, this.__setHalfDigit(t + g, 32767 & i);
			}
			return n;
		}
		__inplaceSub(_, t, e) {
			let n = 0;
			if (1 & t) {
				t >>= 1;
				let g = this.__digit(t), o = 32767 & g, s = 0;
				for (; s < e - 1 >>> 1; s++) {
					const i = _.__digit(s), e = (g >>> 15) - (32767 & i) - n;
					n = 1 & e >>> 15, this.__setDigit(t + s, (32767 & e) << 15 | 32767 & o), g = this.__digit(t + s + 1), o = (32767 & g) - (i >>> 15) - n, n = 1 & o >>> 15;
				}
				const i = _.__digit(s), l = (g >>> 15) - (32767 & i) - n;
				n = 1 & l >>> 15, this.__setDigit(t + s, (32767 & l) << 15 | 32767 & o);
				if (t + s + 1 >= this.length) throw new RangeError("out of bounds");
				0 == (1 & e) && (g = this.__digit(t + s + 1), o = (32767 & g) - (i >>> 15) - n, n = 1 & o >>> 15, this.__setDigit(t + _.length, 1073709056 & g | 32767 & o));
			} else {
				t >>= 1;
				let g = 0;
				for (; g < _.length - 1; g++) {
					const i = this.__digit(t + g), e = _.__digit(g), o = (32767 & i) - (32767 & e) - n;
					n = 1 & o >>> 15;
					const s = (i >>> 15) - (e >>> 15) - n;
					n = 1 & s >>> 15, this.__setDigit(t + g, (32767 & s) << 15 | 32767 & o);
				}
				const i = this.__digit(t + g), o = _.__digit(g), s = (32767 & i) - (32767 & o) - n;
				n = 1 & s >>> 15;
				let l = 0;
				0 == (1 & e) && (l = (i >>> 15) - (o >>> 15) - n, n = 1 & l >>> 15), this.__setDigit(t + g, (32767 & l) << 15 | 32767 & s);
			}
			return n;
		}
		__inplaceRightShift(_) {
			if (0 === _) return;
			let t = this.__digit(0) >>> _;
			const e = this.length - 1;
			for (let n = 0; n < e; n++) {
				const i = this.__digit(n + 1);
				this.__setDigit(n, 1073741823 & i << 30 - _ | t), t = i >>> _;
			}
			this.__setDigit(e, t);
		}
		static __specialLeftShift(_, t, e) {
			const g = _.length, n = new JSBI(g + e, !1);
			if (0 === t) {
				for (let t = 0; t < g; t++) n.__setDigit(t, _.__digit(t));
				return 0 < e && n.__setDigit(g, 0), n;
			}
			let o = 0;
			for (let s = 0; s < g; s++) {
				const i = _.__digit(s);
				n.__setDigit(s, 1073741823 & i << t | o), o = i >>> 30 - t;
			}
			return 0 < e && n.__setDigit(g, o), n;
		}
		static __leftShiftByAbsolute(_, i) {
			const t = JSBI.__toShiftAmount(i);
			if (0 > t) throw new RangeError("BigInt too big");
			const e = 0 | t / 30, n = t % 30, g = _.length, o = 0 !== n && 0 != _.__digit(g - 1) >>> 30 - n, s = g + e + (o ? 1 : 0), l = new JSBI(s, _.sign);
			if (0 === n) {
				let t = 0;
				for (; t < e; t++) l.__setDigit(t, 0);
				for (; t < s; t++) l.__setDigit(t, _.__digit(t - e));
			} else {
				let t = 0;
				for (let _ = 0; _ < e; _++) l.__setDigit(_, 0);
				for (let o = 0; o < g; o++) {
					const i = _.__digit(o);
					l.__setDigit(o + e, 1073741823 & i << n | t), t = i >>> 30 - n;
				}
				if (o) l.__setDigit(g + e, t);
				else if (0 !== t) throw new Error("implementation bug");
			}
			return l.__trim();
		}
		static __rightShiftByAbsolute(_, i) {
			const t = _.length, e = _.sign, n = JSBI.__toShiftAmount(i);
			if (0 > n) return JSBI.__rightShiftByMaximum(e);
			const g = 0 | n / 30, o = n % 30;
			let s = t - g;
			if (0 >= s) return JSBI.__rightShiftByMaximum(e);
			let l = !1;
			if (e) {
				if (0 != (_.__digit(g) & (1 << o) - 1)) l = !0;
				else for (let t = 0; t < g; t++) if (0 !== _.__digit(t)) {
					l = !0;
					break;
				}
			}
			if (l && 0 === o) 0 == ~_.__digit(t - 1) && s++;
			let r = new JSBI(s, e);
			if (0 === o) {
				r.__setDigit(s - 1, 0);
				for (let e = g; e < t; e++) r.__setDigit(e - g, _.__digit(e));
			} else {
				let e = _.__digit(g) >>> o;
				const n = t - g - 1;
				for (let t = 0; t < n; t++) {
					const i = _.__digit(t + g + 1);
					r.__setDigit(t, 1073741823 & i << 30 - o | e), e = i >>> o;
				}
				r.__setDigit(n, e);
			}
			return l && (r = JSBI.__absoluteAddOne(r, !0, r)), r.__trim();
		}
		static __rightShiftByMaximum(i) {
			return i ? JSBI.__oneDigit(1, !0) : JSBI.__zero();
		}
		static __toShiftAmount(i) {
			if (1 < i.length) return -1;
			const _ = i.__unsignedDigit(0);
			return _ > JSBI.__kMaxLengthBits ? -1 : _;
		}
		static __toPrimitive(i, _ = "default") {
			if ("object" != typeof i) return i;
			if (i.constructor === JSBI) return i;
			if ("undefined" != typeof Symbol && "symbol" == typeof Symbol.toPrimitive && i[Symbol.toPrimitive]) {
				const t = i[Symbol.toPrimitive](_);
				if ("object" != typeof t) return t;
				throw new TypeError("Cannot convert object to primitive value");
			}
			const t = i.valueOf;
			if (t) {
				const _ = t.call(i);
				if ("object" != typeof _) return _;
			}
			const e = i.toString;
			if (e) {
				const _ = e.call(i);
				if ("object" != typeof _) return _;
			}
			throw new TypeError("Cannot convert object to primitive value");
		}
		static __toNumeric(i) {
			return JSBI.__isBigInt(i) ? i : +i;
		}
		static __isBigInt(i) {
			return "object" == typeof i && null !== i && i.constructor === JSBI;
		}
		static __truncateToNBits(i, _) {
			const t = 0 | (i + 29) / 30, e = new JSBI(t, _.sign), n = t - 1;
			for (let t = 0; t < n; t++) e.__setDigit(t, _.__digit(t));
			let g = _.__digit(n);
			if (0 != i % 30) {
				const _ = 32 - i % 30;
				g = g << _ >>> _;
			}
			return e.__setDigit(n, g), e.__trim();
		}
		static __truncateAndSubFromPowerOfTwo(_, t, e) {
			var n = Math.min;
			const g = 0 | (_ + 29) / 30, o = new JSBI(g, e);
			let s = 0;
			const l = g - 1;
			let a = 0;
			for (const i = n(l, t.length); s < i; s++) {
				const i = 0 - t.__digit(s) - a;
				a = 1 & i >>> 30, o.__setDigit(s, 1073741823 & i);
			}
			for (; s < l; s++) o.__setDigit(s, 0 | 1073741823 & -a);
			let u = l < t.length ? t.__digit(l) : 0;
			const d = _ % 30;
			let h;
			if (0 == d) h = 0 - u - a, h &= 1073741823;
			else {
				const i = 32 - d;
				u = u << i >>> i;
				const _ = 1 << 32 - i;
				h = _ - u - a, h &= _ - 1;
			}
			return o.__setDigit(l, h), o.__trim();
		}
		__digit(_) {
			return this[_];
		}
		__unsignedDigit(_) {
			return this[_] >>> 0;
		}
		__setDigit(_, i) {
			this[_] = 0 | i;
		}
		__setDigitGrow(_, i) {
			this[_] = 0 | i;
		}
		__halfDigitLength() {
			const i = this.length;
			return 32767 >= this.__unsignedDigit(i - 1) ? 2 * i - 1 : 2 * i;
		}
		__halfDigit(_) {
			return 32767 & this[_ >>> 1] >>> 15 * (1 & _);
		}
		__setHalfDigit(_, i) {
			const t = _ >>> 1, e = this.__digit(t), n = 1 & _ ? 32767 & e | i << 15 : 1073709056 & e | 32767 & i;
			this.__setDigit(t, n);
		}
		static __digitPow(i, _) {
			let t = 1;
			for (; 0 < _;) 1 & _ && (t *= i), _ >>>= 1, i *= i;
			return t;
		}
		static __detectBigEndian() {
			return JSBI.__kBitConversionDouble[0] = -0, 0 !== JSBI.__kBitConversionInts[0];
		}
		static __isOneDigitInt(i) {
			return (1073741823 & i) === i;
		}
	};
	JSBI.__kMaxLength = 33554432, JSBI.__kMaxLengthBits = JSBI.__kMaxLength << 5, JSBI.__kMaxBitsPerChar = [
		0,
		0,
		32,
		51,
		64,
		75,
		83,
		90,
		96,
		102,
		107,
		111,
		115,
		119,
		122,
		126,
		128,
		131,
		134,
		136,
		139,
		141,
		143,
		145,
		147,
		149,
		151,
		153,
		154,
		156,
		158,
		159,
		160,
		162,
		163,
		165,
		166
	], JSBI.__kBitsPerCharTableShift = 5, JSBI.__kBitsPerCharTableMultiplier = 1 << JSBI.__kBitsPerCharTableShift, JSBI.__kConversionChars = [
		"0",
		"1",
		"2",
		"3",
		"4",
		"5",
		"6",
		"7",
		"8",
		"9",
		"a",
		"b",
		"c",
		"d",
		"e",
		"f",
		"g",
		"h",
		"i",
		"j",
		"k",
		"l",
		"m",
		"n",
		"o",
		"p",
		"q",
		"r",
		"s",
		"t",
		"u",
		"v",
		"w",
		"x",
		"y",
		"z"
	], JSBI.__kBitConversionBuffer = /* @__PURE__ */ new ArrayBuffer(8), JSBI.__kBitConversionDouble = new Float64Array(JSBI.__kBitConversionBuffer), JSBI.__kBitConversionInts = new Int32Array(JSBI.__kBitConversionBuffer), JSBI.__kBitConversionIntHigh = JSBI.__detectBigEndian() ? 0 : 1, JSBI.__kBitConversionIntLow = JSBI.__detectBigEndian() ? 1 : 0, JSBI.__clz30 = Math.clz32 ? function(i) {
		return Math.clz32(i) - 2;
	} : function(i) {
		return 0 === i ? 30 : 0 | 29 - (0 | Math.log(i >>> 0) / Math.LN2);
	}, JSBI.__imul = Math.imul || function(i, _) {
		return 0 | i * _;
	}, module.exports = JSBI;
})))(), 1);
const t = import_jsbi_cjs.default.BigInt(0);
const n = import_jsbi_cjs.default.BigInt(1);
const r = import_jsbi_cjs.default.BigInt(2);
const o = import_jsbi_cjs.default.BigInt(10);
const i = import_jsbi_cjs.default.BigInt(24);
const a = import_jsbi_cjs.default.BigInt(60);
const s = import_jsbi_cjs.default.BigInt(1e3);
const c = import_jsbi_cjs.default.BigInt(1e6);
const d = import_jsbi_cjs.default.BigInt(1e9);
const h = import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(3600), d);
const u = import_jsbi_cjs.default.multiply(a, d);
const l = import_jsbi_cjs.default.multiply(h, i);
function m(t) {
	return "bigint" == typeof t ? import_jsbi_cjs.default.BigInt(t.toString(10)) : t;
}
function f(n) {
	return import_jsbi_cjs.default.equal(import_jsbi_cjs.default.remainder(n, r), t);
}
function y(n) {
	return import_jsbi_cjs.default.lessThan(n, t) ? import_jsbi_cjs.default.unaryMinus(n) : n;
}
function p(t, n) {
	return import_jsbi_cjs.default.lessThan(t, n) ? -1 : import_jsbi_cjs.default.greaterThan(t, n) ? 1 : 0;
}
function g(t, n) {
	return {
		quotient: import_jsbi_cjs.default.divide(t, n),
		remainder: import_jsbi_cjs.default.remainder(t, n)
	};
}
var w;
var v;
const b = "slot-epochNanoSeconds";
const D = "slot-iso-date";
const T = "slot-iso-date-time";
const M = "slot-time";
const E = "slot-calendar";
const I = "slot-date-brand";
const C = "slot-year-month-brand";
const O = "slot-month-day-brand";
const $ = "slot-time-zone";
const Y = "slot-years";
const R = "slot-months";
const S = "slot-weeks";
const j = "slot-days";
const k = "slot-hours";
const N = "slot-minutes";
const x = "slot-seconds";
const L = "slot-milliseconds";
const P = "slot-microseconds";
const U = "slot-nanoseconds";
const B = "date";
const Z = "ym";
const F = "md";
const H = "time";
const z = "datetime";
const A = "instant";
const q = "original";
const W = "timezone-canonical";
const _ = "timezone-original";
const J = "calendar-id";
const G = "locale";
const K = "options";
const V = /* @__PURE__ */ new WeakMap();
const X = Symbol.for("@@Temporal__GetSlots");
(w = globalThis)[X] || (w[X] = function(e) {
	return V.get(e);
});
const Q = globalThis[X];
const ee = Symbol.for("@@Temporal__CreateSlots");
(v = globalThis)[ee] || (v[ee] = function(e) {
	V.set(e, Object.create(null));
});
const te = globalThis[ee];
function ne(e, ...t) {
	if (!e || "object" != typeof e) return !1;
	const n = Q(e);
	return !!n && t.every(((e) => e in n));
}
function re(e, t) {
	const n = Q(e)?.[t];
	if (void 0 === n) throw new TypeError(`Missing internal slot ${t}`);
	return n;
}
function oe(e, t, n) {
	const r = Q(e);
	if (void 0 === r) throw new TypeError("Missing slots for the given container");
	if (r[t]) throw new TypeError(`${t} already has set`);
	r[t] = n;
}
const ie = {};
function ae(e, t) {
	Object.defineProperty(e.prototype, Symbol.toStringTag, {
		value: t,
		writable: !1,
		enumerable: !1,
		configurable: !0
	});
	const n = Object.getOwnPropertyNames(e);
	for (let t = 0; t < n.length; t++) {
		const r = n[t], o = Object.getOwnPropertyDescriptor(e, r);
		o.configurable && o.enumerable && (o.enumerable = !1, Object.defineProperty(e, r, o));
	}
	const r = Object.getOwnPropertyNames(e.prototype);
	for (let t = 0; t < r.length; t++) {
		const n = r[t], o = Object.getOwnPropertyDescriptor(e.prototype, n);
		o.configurable && o.enumerable && (o.enumerable = !1, Object.defineProperty(e.prototype, n, o));
	}
	se(t, e), se(`${t}.prototype`, e.prototype);
}
function se(e, t) {
	const n = `%${e}%`;
	if (void 0 !== ie[n]) throw new Error(`intrinsic ${e} already exists`);
	ie[n] = t;
}
function ce(e) {
	return ie[e];
}
function de(e, t) {
	let n = e;
	if (0 === n) return {
		div: n,
		mod: n
	};
	const r = Math.sign(n);
	n = Math.abs(n);
	const o = Math.trunc(1 + Math.log10(n));
	if (t >= o) return {
		div: 0 * r,
		mod: r * n
	};
	if (0 === t) return {
		div: r * n,
		mod: 0 * r
	};
	const i = n.toPrecision(o);
	return {
		div: r * Number.parseInt(i.slice(0, o - t), 10),
		mod: r * Number.parseInt(i.slice(o - t), 10)
	};
}
function he(e, t, n) {
	let r = e, o = n;
	if (0 === r) return o;
	const i = Math.sign(r) || Math.sign(o);
	r = Math.abs(r), o = Math.abs(o);
	const a = r.toPrecision(Math.trunc(1 + Math.log10(r)));
	if (0 === o) return i * Number.parseInt(a + "0".repeat(t), 10);
	const s = a + o.toPrecision(Math.trunc(1 + Math.log10(o))).padStart(t, "0");
	return i * Number.parseInt(s, 10);
}
function ue(e, t) {
	const n = "negative" === t;
	switch (e) {
		case "ceil": return n ? "zero" : "infinity";
		case "floor": return n ? "infinity" : "zero";
		case "expand": return "infinity";
		case "trunc": return "zero";
		case "halfCeil": return n ? "half-zero" : "half-infinity";
		case "halfFloor": return n ? "half-infinity" : "half-zero";
		case "halfExpand": return "half-infinity";
		case "halfTrunc": return "half-zero";
		case "halfEven": return "half-even";
	}
}
function le(e, t, n, r, o) {
	return "zero" === o ? e : "infinity" === o ? t : n < 0 ? e : n > 0 ? t : "half-zero" === o ? e : "half-infinity" === o ? t : r ? e : t;
}
var TimeDuration = class TimeDuration {
	constructor(t) {
		this.totalNs = m(t), this.sec = import_jsbi_cjs.default.toNumber(import_jsbi_cjs.default.divide(this.totalNs, d)), this.subsec = import_jsbi_cjs.default.toNumber(import_jsbi_cjs.default.remainder(this.totalNs, d));
	}
	static validateNew(t, n) {
		if (import_jsbi_cjs.default.greaterThan(y(t), TimeDuration.MAX)) throw new RangeError(`${n} of duration time units cannot exceed ${TimeDuration.MAX} s`);
		return new TimeDuration(t);
	}
	static fromEpochNsDiff(t, n) {
		const r = import_jsbi_cjs.default.subtract(m(t), m(n));
		return new TimeDuration(r);
	}
	static fromComponents(t, n, r, o, i, a) {
		const l = import_jsbi_cjs.default.add(import_jsbi_cjs.default.add(import_jsbi_cjs.default.add(import_jsbi_cjs.default.add(import_jsbi_cjs.default.add(import_jsbi_cjs.default.BigInt(a), import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(i), s)), import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(o), c)), import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(r), d)), import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(n), u)), import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(t), h));
		return TimeDuration.validateNew(l, "total");
	}
	abs() {
		return new TimeDuration(y(this.totalNs));
	}
	add(t) {
		return TimeDuration.validateNew(import_jsbi_cjs.default.add(this.totalNs, t.totalNs), "sum");
	}
	add24HourDays(t) {
		return TimeDuration.validateNew(import_jsbi_cjs.default.add(this.totalNs, import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(t), l)), "sum");
	}
	addToEpochNs(t) {
		return import_jsbi_cjs.default.add(m(t), this.totalNs);
	}
	cmp(e) {
		return p(this.totalNs, e.totalNs);
	}
	divmod(t) {
		const { quotient: n, remainder: r } = g(this.totalNs, import_jsbi_cjs.default.BigInt(t));
		return {
			quotient: import_jsbi_cjs.default.toNumber(n),
			remainder: new TimeDuration(r)
		};
	}
	fdiv(n) {
		const r = m(n), i = import_jsbi_cjs.default.BigInt(r);
		let { quotient: a, remainder: s } = g(this.totalNs, i);
		const c = [];
		let d;
		const h = (import_jsbi_cjs.default.lessThan(this.totalNs, t) ? -1 : 1) * Math.sign(import_jsbi_cjs.default.toNumber(r));
		for (; !import_jsbi_cjs.default.equal(s, t) && c.length < 50;) s = import_jsbi_cjs.default.multiply(s, o), {quotient: d, remainder: s} = g(s, i), c.push(Math.abs(import_jsbi_cjs.default.toNumber(d)));
		return h * Number(y(a).toString() + "." + c.join(""));
	}
	isZero() {
		return import_jsbi_cjs.default.equal(this.totalNs, t);
	}
	round(o, i) {
		const a = m(o);
		if (import_jsbi_cjs.default.equal(a, n)) return this;
		const { quotient: s, remainder: c } = g(this.totalNs, a), d = import_jsbi_cjs.default.lessThan(this.totalNs, t) ? "negative" : "positive", h = import_jsbi_cjs.default.multiply(y(s), a), u = import_jsbi_cjs.default.add(h, a), l = p(y(import_jsbi_cjs.default.multiply(c, r)), a), w = ue(i, d), v = import_jsbi_cjs.default.equal(y(this.totalNs), h) ? h : le(h, u, l, f(s), w), b = "positive" === d ? v : import_jsbi_cjs.default.unaryMinus(v);
		return TimeDuration.validateNew(b, "rounding");
	}
	sign() {
		return this.cmp(new TimeDuration(t));
	}
	subtract(t) {
		return TimeDuration.validateNew(import_jsbi_cjs.default.subtract(this.totalNs, t.totalNs), "difference");
	}
};
TimeDuration.MAX = import_jsbi_cjs.default.BigInt("9007199254740991999999999"), TimeDuration.ZERO = new TimeDuration(t);
const me = /[A-Za-z._][A-Za-z._0-9+-]*/;
const fe = new RegExp(`(?:${/(?:[+-](?:[01][0-9]|2[0-3])(?::?[0-5][0-9])?)/.source}|(?:${me.source})(?:\\/(?:${me.source}))*)`);
const ye = /(?:[+-]\d{6}|\d{4})/;
const pe = /(?:0[1-9]|1[0-2])/;
const ge = /(?:0[1-9]|[12]\d|3[01])/;
const we = new RegExp(`(${ye.source})(?:-(${pe.source})-(${ge.source})|(${pe.source})(${ge.source}))`);
const ve = /(\d{2})(?::(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?|(\d{2})(?:(\d{2})(?:[.,](\d{1,9}))?)?)?/;
const be = /((?:[+-])(?:[01][0-9]|2[0-3])(?::?(?:[0-5][0-9])(?::?(?:[0-5][0-9])(?:[.,](?:\d{1,9}))?)?)?)/;
const De = new RegExp(`([zZ])|${be.source}?`);
const Te = /\[(!)?([a-z_][a-z0-9_-]*)=([A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)\]/g;
const Me = new RegExp([
	`^${we.source}`,
	`(?:(?:[tT]|\\s+)${ve.source}(?:${De.source})?)?`,
	`(?:\\[!?(${fe.source})\\])?`,
	`((?:${Te.source})*)$`
].join(""));
const Ee = new RegExp([
	`^[tT]?${ve.source}`,
	`(?:${De.source})?`,
	`(?:\\[!?${fe.source}\\])?`,
	`((?:${Te.source})*)$`
].join(""));
const Ie = new RegExp(`^(${ye.source})-?(${pe.source})(?:\\[!?${fe.source}\\])?((?:${Te.source})*)$`);
const Ce = new RegExp(`^(?:--)?(${pe.source})-?(${ge.source})(?:\\[!?${fe.source}\\])?((?:${Te.source})*)$`);
const Oe = /(\d+)(?:[.,](\d{1,9}))?/;
const $e = new RegExp(`(?:${Oe.source}H)?(?:${Oe.source}M)?(?:${Oe.source}S)?`);
const Ye = new RegExp(`^([+-])?P${/(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?/.source}(?:T(?!$)${$e.source})?$`, "i");
const Re = 864e5;
const Se = 1e6 * Re;
const je = 6e10;
const ke = 1e8 * Re;
const Ne = xo(ke);
const xe = import_jsbi_cjs.default.unaryMinus(Ne);
const Le = import_jsbi_cjs.default.add(import_jsbi_cjs.default.subtract(xe, l), n);
const Pe = import_jsbi_cjs.default.subtract(import_jsbi_cjs.default.add(Ne, l), n);
const Ue = 146097 * Re;
const Be = -271821;
const Ze = 275760;
const Fe = Date.UTC(1847, 0, 1);
const He = [
	"iso8601",
	"hebrew",
	"islamic",
	"islamic-umalqura",
	"islamic-tbla",
	"islamic-civil",
	"islamic-rgsa",
	"islamicc",
	"persian",
	"ethiopic",
	"ethioaa",
	"ethiopic-amete-alem",
	"coptic",
	"chinese",
	"dangi",
	"roc",
	"indian",
	"buddhist",
	"japanese",
	"gregory"
];
const ze = /* @__PURE__ */ new Set([
	"ACT",
	"AET",
	"AGT",
	"ART",
	"AST",
	"BET",
	"BST",
	"CAT",
	"CNT",
	"CST",
	"CTT",
	"EAT",
	"ECT",
	"IET",
	"IST",
	"JST",
	"MIT",
	"NET",
	"NST",
	"PLT",
	"PNT",
	"PRT",
	"PST",
	"SST",
	"VST"
]);
function Ae(e) {
	return "object" == typeof e && null !== e || "function" == typeof e;
}
function qe(e) {
	if ("bigint" == typeof e) throw new TypeError("Cannot convert BigInt to number");
	return Number(e);
}
function We(e) {
	if ("symbol" == typeof e) throw new TypeError("Cannot convert a Symbol value to a String");
	return String(e);
}
function _e(e) {
	const t = qe(e);
	if (0 === t) return 0;
	if (Number.isNaN(t) || t === 1 / 0 || t === -1 / 0) throw new RangeError("invalid number value");
	const n = Math.trunc(t);
	return 0 === n ? 0 : n;
}
function Je(e, t) {
	const n = _e(e);
	if (n <= 0) {
		if (void 0 !== t) throw new RangeError(`property '${t}' cannot be a a number less than one`);
		throw new RangeError("Cannot convert a number less than one to a positive integer");
	}
	return n;
}
function Ge(e) {
	const t = qe(e);
	if (Number.isNaN(t)) throw new RangeError("not a number");
	if (t === 1 / 0 || t === -1 / 0) throw new RangeError("infinity is out of range");
	if (!function(e) {
		if ("number" != typeof e || Number.isNaN(e) || e === 1 / 0 || e === -1 / 0) return !1;
		const t = Math.abs(e);
		return Math.floor(t) === t;
	}(t)) throw new RangeError(`unsupported fractional value ${e}`);
	return 0 === t ? 0 : t;
}
function Ke(e, t) {
	return String(e).padStart(t, "0");
}
function Ve(e) {
	if ("string" != typeof e) throw new TypeError(`expected a string, not ${String(e)}`);
	return e;
}
function Xe(e, t) {
	if (Ae(e)) {
		const t = e?.toString();
		if ("string" == typeof t || "number" == typeof t) return t;
		throw new TypeError("Cannot convert object to primitive value");
	}
	return e;
}
const Qe = [
	"era",
	"eraYear",
	"year",
	"month",
	"monthCode",
	"day",
	"hour",
	"minute",
	"second",
	"millisecond",
	"microsecond",
	"nanosecond",
	"offset",
	"timeZone"
];
const et = {
	era: We,
	eraYear: _e,
	year: _e,
	month: Je,
	monthCode: function(e) {
		const t = Ve(Xe(e));
		if (t.length < 3 || t.length > 4 || "M" !== t[0] || -1 === "0123456789".indexOf(t[1]) || -1 === "0123456789".indexOf(t[2]) || t[1] + t[2] === "00" && "L" !== t[3] || "L" !== t[3] && void 0 !== t[3]) throw new RangeError(`bad month code ${t}; must match M01-M99 or M00L-M99L`);
		return t;
	},
	day: Je,
	hour: _e,
	minute: _e,
	second: _e,
	millisecond: _e,
	microsecond: _e,
	nanosecond: _e,
	offset: function(e) {
		const t = Ve(Xe(e));
		return sr(t), t;
	},
	timeZone: Bn
};
const tt = {
	hour: 0,
	minute: 0,
	second: 0,
	millisecond: 0,
	microsecond: 0,
	nanosecond: 0
};
const nt = [
	[
		"years",
		"year",
		"date"
	],
	[
		"months",
		"month",
		"date"
	],
	[
		"weeks",
		"week",
		"date"
	],
	[
		"days",
		"day",
		"date"
	],
	[
		"hours",
		"hour",
		"time"
	],
	[
		"minutes",
		"minute",
		"time"
	],
	[
		"seconds",
		"second",
		"time"
	],
	[
		"milliseconds",
		"millisecond",
		"time"
	],
	[
		"microseconds",
		"microsecond",
		"time"
	],
	[
		"nanoseconds",
		"nanosecond",
		"time"
	]
];
const rt = Object.fromEntries(nt.map(((e) => [e[0], e[1]])));
const ot = Object.fromEntries(nt.map((([e, t]) => [t, e])));
const it = nt.map((([, e]) => e));
const at = {
	day: Se,
	hour: 36e11,
	minute: 6e10,
	second: 1e9,
	millisecond: 1e6,
	microsecond: 1e3,
	nanosecond: 1
};
const st = [
	"days",
	"hours",
	"microseconds",
	"milliseconds",
	"minutes",
	"months",
	"nanoseconds",
	"seconds",
	"weeks",
	"years"
];
const ct = Intl.DateTimeFormat;
const dt = /* @__PURE__ */ new Map();
function ht(e) {
	const t = Ao(e);
	let n = dt.get(t);
	return void 0 === n && (n = new ct("en-us", {
		timeZone: t,
		hour12: !1,
		era: "short",
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		second: "numeric"
	}), dt.set(t, n)), n;
}
function ut(e) {
	return ne(e, b) && !ne(e, $, E);
}
function lt(e) {
	return ne(e, Y, R, j, k, N, x, L, P, U);
}
function mt(e) {
	return ne(e, I);
}
function ft(e) {
	return ne(e, M);
}
function yt(e) {
	return ne(e, T);
}
function pt(e) {
	return ne(e, C);
}
function gt(e) {
	return ne(e, O);
}
function wt(e) {
	return ne(e, b, $, E);
}
function vt(e, t) {
	if (!t(e)) throw new TypeError("invalid receiver: method called with the wrong type of this-object");
}
function bt(e) {
	if (ne(e, E) || ne(e, $)) throw new TypeError("with() does not support a calendar or timeZone property");
	if (ft(e)) throw new TypeError("with() does not accept Temporal.PlainTime, use withPlainTime() instead");
	if (void 0 !== e.calendar) throw new TypeError("with() does not support a calendar property");
	if (void 0 !== e.timeZone) throw new TypeError("with() does not support a timeZone property");
}
function Dt(e, t) {
	return "never" === t || "auto" === t && "iso8601" === e ? "" : `[${"critical" === t ? "!" : ""}u-ca=${e}]`;
}
function Tt(e) {
	let t, n, r = !1;
	for (Te.lastIndex = 0; n = Te.exec(e);) {
		const { 1: o, 2: i, 3: a } = n;
		if ("u-ca" === i) {
			if (void 0 === t) t = a, r = "!" === o;
			else if ("!" === o || r) throw new RangeError(`Invalid annotations in ${e}: more than one u-ca present with critical flag`);
		} else if ("!" === o) throw new RangeError(`Unrecognized annotation: !${i}=${a}`);
	}
	return t;
}
function Mt(e) {
	const t = Me.exec(e);
	if (!t) throw new RangeError(`invalid RFC 9557 string: ${e}`);
	const n = Tt(t[16]);
	let r = t[1];
	if ("-000000" === r) throw new RangeError(`invalid RFC 9557 string: ${e}`);
	const o = +r, i = +(t[2] ?? t[4] ?? 1), a = +(t[3] ?? t[5] ?? 1), s = void 0 !== t[6], c = +(t[6] ?? 0), d = +(t[7] ?? t[10] ?? 0);
	let h = +(t[8] ?? t[11] ?? 0);
	60 === h && (h = 59);
	const u = (t[9] ?? t[12] ?? "") + "000000000", l = +u.slice(0, 3), m = +u.slice(3, 6), f = +u.slice(6, 9);
	let y, p = !1;
	t[13] ? (y = void 0, p = !0) : t[14] && (y = t[14]);
	const g = t[15];
	return Ur(o, i, a, c, d, h, l, m, f), {
		year: o,
		month: i,
		day: a,
		time: s ? {
			hour: c,
			minute: d,
			second: h,
			millisecond: l,
			microsecond: m,
			nanosecond: f
		} : "start-of-day",
		tzAnnotation: g,
		offset: y,
		z: p,
		calendar: n
	};
}
function Et(e) {
	const t = Ee.exec(e);
	let n, r, o, i, a, s, c;
	if (t) {
		c = Tt(t[10]), n = +(t[1] ?? 0), r = +(t[2] ?? t[5] ?? 0), o = +(t[3] ?? t[6] ?? 0), 60 === o && (o = 59);
		const e = (t[4] ?? t[7] ?? "") + "000000000";
		if (i = +e.slice(0, 3), a = +e.slice(3, 6), s = +e.slice(6, 9), t[8]) throw new RangeError("Z designator not supported for PlainTime");
	} else {
		let t, d;
		if ({time: t, z: d, calendar: c} = Mt(e), "start-of-day" === t) throw new RangeError(`time is missing in string: ${e}`);
		if (d) throw new RangeError("Z designator not supported for PlainTime");
		({hour: n, minute: r, second: o, millisecond: i, microsecond: a, nanosecond: s} = t);
	}
	if (Pr(n, r, o, i, a, s), /[tT ][0-9][0-9]/.test(e)) return {
		hour: n,
		minute: r,
		second: o,
		millisecond: i,
		microsecond: a,
		nanosecond: s,
		calendar: c
	};
	try {
		const { month: t, day: n } = Ct(e);
		xr(1972, t, n);
	} catch {
		try {
			const { year: t, month: n } = It(e);
			xr(t, n, 1);
		} catch {
			return {
				hour: n,
				minute: r,
				second: o,
				millisecond: i,
				microsecond: a,
				nanosecond: s,
				calendar: c
			};
		}
	}
	throw new RangeError(`invalid RFC 9557 time-only string ${e}; may need a T prefix`);
}
function It(e) {
	const t = Ie.exec(e);
	let n, r, o, i;
	if (t) {
		o = Tt(t[3]);
		let a = t[1];
		if ("-000000" === a) throw new RangeError(`invalid RFC 9557 string: ${e}`);
		if (n = +a, r = +t[2], i = 1, void 0 !== o && "iso8601" !== o) throw new RangeError("YYYY-MM format is only valid with iso8601 calendar");
	} else {
		let t;
		if ({year: n, month: r, calendar: o, day: i, z: t} = Mt(e), t) throw new RangeError("Z designator not supported for PlainYearMonth");
	}
	return {
		year: n,
		month: r,
		calendar: o,
		referenceISODay: i
	};
}
function Ct(e) {
	const t = Ce.exec(e);
	let n, r, o, i;
	if (t) {
		if (o = Tt(t[3]), n = +t[1], r = +t[2], void 0 !== o && "iso8601" !== o) throw new RangeError("MM-DD format is only valid with iso8601 calendar");
	} else {
		let t;
		if ({month: n, day: r, calendar: o, year: i, z: t} = Mt(e), t) throw new RangeError("Z designator not supported for PlainMonthDay");
	}
	return {
		month: n,
		day: r,
		calendar: o,
		referenceISOYear: i
	};
}
const Ot = new RegExp(`^${fe.source}$`, "i");
const $t = new RegExp(`^${/([+-])([01][0-9]|2[0-3])(?::?([0-5][0-9])?)?/.source}$`);
function Yt(e) {
	const t = Wo.test(e) ? "Seconds not allowed in offset time zone" : "Invalid time zone";
	throw new RangeError(`${t}: ${e}`);
}
function Rt(e) {
	return Ot.test(e) || Yt(e), $t.test(e) ? { offsetMinutes: sr(e) / 6e10 } : { tzName: e };
}
function St(e, t, n, r) {
	let o = e, i = t, a = n;
	switch (r) {
		case "reject":
			xr(o, i, a);
			break;
		case "constrain": ({year: o, month: i, day: a} = kr(o, i, a));
	}
	return {
		year: o,
		month: i,
		day: a
	};
}
function jt(e, t, n, r, o, i, a) {
	let s = e, c = t, d = n, h = r, u = o, l = i;
	switch (a) {
		case "reject":
			Pr(s, c, d, h, u, l);
			break;
		case "constrain": s = jr(s, 0, 23), c = jr(c, 0, 59), d = jr(d, 0, 59), h = jr(h, 0, 999), u = jr(u, 0, 999), l = jr(l, 0, 999);
	}
	return {
		hour: s,
		minute: c,
		second: d,
		millisecond: h,
		microsecond: u,
		nanosecond: l
	};
}
function kt(e) {
	if (!Ae(e)) throw new TypeError("invalid duration-like");
	const t = {
		years: void 0,
		months: void 0,
		weeks: void 0,
		days: void 0,
		hours: void 0,
		minutes: void 0,
		seconds: void 0,
		milliseconds: void 0,
		microseconds: void 0,
		nanoseconds: void 0
	};
	let n = !1;
	for (let r = 0; r < st.length; r++) {
		const o = st[r], i = e[o];
		void 0 !== i && (n = !0, t[o] = Ge(i));
	}
	if (!n) throw new TypeError("invalid duration-like");
	return t;
}
function Nt({ years: e, months: t, weeks: n, days: r }, o, i, a) {
	return {
		years: e,
		months: a ?? t,
		weeks: i ?? n,
		days: o ?? r
	};
}
function xt(e, t) {
	return {
		isoDate: e,
		time: t
	};
}
function Lt(e) {
	return Ho(e, "overflow", ["constrain", "reject"], "constrain");
}
function Pt(e) {
	return Ho(e, "disambiguation", [
		"compatible",
		"earlier",
		"later",
		"reject"
	], "compatible");
}
function Ut(e, t) {
	return Ho(e, "roundingMode", [
		"ceil",
		"floor",
		"expand",
		"trunc",
		"halfCeil",
		"halfFloor",
		"halfExpand",
		"halfTrunc",
		"halfEven"
	], t);
}
function Bt(e, t) {
	return Ho(e, "offset", [
		"prefer",
		"use",
		"ignore",
		"reject"
	], t);
}
function Zt(e) {
	return Ho(e, "calendarName", [
		"auto",
		"always",
		"never",
		"critical"
	], "auto");
}
function Ft(e) {
	let t = e.roundingIncrement;
	if (void 0 === t) return 1;
	const n = _e(t);
	if (n < 1 || n > 1e9) throw new RangeError(`roundingIncrement must be at least 1 and at most 1e9, not ${t}`);
	return n;
}
function Ht(e, t, n) {
	const r = n ? t : t - 1;
	if (e > r) throw new RangeError(`roundingIncrement must be at least 1 and less than ${r}, not ${e}`);
	if (t % e != 0) throw new RangeError(`Rounding increment must divide evenly into ${t}`);
}
function zt(e) {
	const t = e.fractionalSecondDigits;
	if (void 0 === t) return "auto";
	if ("number" != typeof t) {
		if ("auto" !== We(t)) throw new RangeError(`fractionalSecondDigits must be 'auto' or 0 through 9, not ${t}`);
		return "auto";
	}
	const n = Math.floor(t);
	if (!Number.isFinite(n) || n < 0 || n > 9) throw new RangeError(`fractionalSecondDigits must be 'auto' or 0 through 9, not ${t}`);
	return n;
}
function At(e, t) {
	switch (e) {
		case "minute": return {
			precision: "minute",
			unit: "minute",
			increment: 1
		};
		case "second": return {
			precision: 0,
			unit: "second",
			increment: 1
		};
		case "millisecond": return {
			precision: 3,
			unit: "millisecond",
			increment: 1
		};
		case "microsecond": return {
			precision: 6,
			unit: "microsecond",
			increment: 1
		};
		case "nanosecond": return {
			precision: 9,
			unit: "nanosecond",
			increment: 1
		};
	}
	switch (t) {
		case "auto": return {
			precision: t,
			unit: "nanosecond",
			increment: 1
		};
		case 0: return {
			precision: t,
			unit: "second",
			increment: 1
		};
		case 1:
		case 2:
		case 3: return {
			precision: t,
			unit: "millisecond",
			increment: 10 ** (3 - t)
		};
		case 4:
		case 5:
		case 6: return {
			precision: t,
			unit: "microsecond",
			increment: 10 ** (6 - t)
		};
		case 7:
		case 8:
		case 9: return {
			precision: t,
			unit: "nanosecond",
			increment: 10 ** (9 - t)
		};
		default: throw new RangeError(`fractionalSecondDigits must be 'auto' or 0 through 9, not ${t}`);
	}
}
const qt = Symbol("~required~");
function Wt(e, t, n, r, o = []) {
	let i = [];
	for (let e = 0; e < nt.length; e++) {
		const t = nt[e], r = t[1], o = t[2];
		"datetime" !== n && n !== o || i.push(r);
	}
	i = i.concat(o);
	let a = r;
	a === qt ? a = void 0 : void 0 !== a && i.push(a);
	let s = [];
	s = s.concat(i);
	for (let e = 0; e < i.length; e++) {
		const t = i[e], n = ot[t];
		void 0 !== n && s.push(n);
	}
	let c = Ho(e, t, s, a);
	if (void 0 === c && r === qt) throw new RangeError(`${t} is required`);
	return c && c in rt ? rt[c] : c;
}
function _t(e) {
	const t = e.relativeTo;
	if (void 0 === t) return {};
	let n, r, o, i, a, s = "option", c = !1;
	if (Ae(t)) {
		if (wt(t)) return { zonedRelativeTo: t };
		if (mt(t)) return { plainRelativeTo: t };
		if (yt(t)) return { plainRelativeTo: pn(re(t, T).isoDate, re(t, E)) };
		o = Nn(t);
		const e = tn(o, t, [
			"year",
			"month",
			"monthCode",
			"day"
		], [
			"hour",
			"minute",
			"second",
			"millisecond",
			"microsecond",
			"nanosecond",
			"offset",
			"timeZone"
		], []);
		({isoDate: n, time: r} = on(o, e, "constrain")), {offset: a, timeZone: i} = e, void 0 === a && (s = "wall");
	} else {
		let e, d, h, u, l;
		if ({year: h, month: u, day: l, time: r, calendar: o, tzAnnotation: e, offset: a, z: d} = Mt(Ve(t)), e) i = Bn(e), d ? s = "exact" : a || (s = "wall"), c = !0;
		else if (d) throw new RangeError("Z designator not supported for PlainDate relativeTo; either remove the Z or add a bracketed time zone");
		o || (o = "iso8601"), o = zo(o), n = {
			year: h,
			month: u,
			day: l
		};
	}
	return void 0 === i ? { plainRelativeTo: pn(n, o) } : { zonedRelativeTo: $n(mn(n, r, s, "option" === s ? sr(a) : 0, i, "compatible", "reject", c), i, o) };
}
function Jt(e) {
	return 0 !== re(e, Y) ? "year" : 0 !== re(e, R) ? "month" : 0 !== re(e, S) ? "week" : 0 !== re(e, j) ? "day" : 0 !== re(e, k) ? "hour" : 0 !== re(e, N) ? "minute" : 0 !== re(e, x) ? "second" : 0 !== re(e, L) ? "millisecond" : 0 !== re(e, P) ? "microsecond" : "nanosecond";
}
function Gt(e, t) {
	return it.indexOf(e) > it.indexOf(t) ? t : e;
}
function Kt(e) {
	return "year" === e || "month" === e || "week" === e;
}
function Vt(e) {
	return Kt(e) || "day" === e ? "date" : "time";
}
function Xt(e) {
	return ce("%calendarImpl%")(e);
}
function Qt(e) {
	return ce("%calendarImpl%")(re(e, E));
}
function en(e, t, n = "date") {
	const r = Object.create(null), o = Xt(e).isoToDate(t, {
		year: !0,
		monthCode: !0,
		day: !0
	});
	return r.monthCode = o.monthCode, "month-day" !== n && "date" !== n || (r.day = o.day), "year-month" !== n && "date" !== n || (r.year = o.year), r;
}
function tn(e, t, n, r, o) {
	const i = Xt(e).extraFields(n), a = n.concat(r, i), s = Object.create(null);
	let c = !1;
	a.sort();
	for (let e = 0; e < a.length; e++) {
		const n = a[e], r = t[n];
		if (void 0 !== r) c = !0, s[n] = (0, et[n])(r);
		else if ("partial" !== o) {
			if (o.includes(n)) throw new TypeError(`required property '${n}' missing or undefined`);
			s[n] = tt[n];
		}
	}
	if ("partial" === o && !c) throw new TypeError("no supported properties found");
	return s;
}
function nn(e, t = "complete") {
	const n = [
		"hour",
		"microsecond",
		"millisecond",
		"minute",
		"nanosecond",
		"second"
	];
	let r = !1;
	const o = Object.create(null);
	for (let i = 0; i < n.length; i++) {
		const a = n[i], s = e[a];
		void 0 !== s ? (o[a] = _e(s), r = !0) : "complete" === t && (o[a] = 0);
	}
	if (!r) throw new TypeError("invalid time-like");
	return o;
}
function rn(e, t) {
	if (Ae(e)) {
		if (mt(e)) return Lt(Zo(t)), pn(re(e, D), re(e, E));
		if (wt(e)) {
			const n = zn(re(e, $), re(e, b));
			return Lt(Zo(t)), pn(n.isoDate, re(e, E));
		}
		if (yt(e)) return Lt(Zo(t)), pn(re(e, T).isoDate, re(e, E));
		const n = Nn(e);
		return pn(Ln(n, tn(n, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [], []), Lt(Zo(t))), n);
	}
	let { year: n, month: r, day: o, calendar: i, z: a } = Mt(Ve(e));
	if (a) throw new RangeError("Z designator not supported for PlainDate");
	return i || (i = "iso8601"), i = zo(i), Lt(Zo(t)), pn({
		year: n,
		month: r,
		day: o
	}, i);
}
function on(e, t, n) {
	return xt(Ln(e, t, n), jt(t.hour, t.minute, t.second, t.millisecond, t.microsecond, t.nanosecond, n));
}
function an(e, t) {
	let n, r, o;
	if (Ae(e)) {
		if (yt(e)) return Lt(Zo(t)), wn(re(e, T), re(e, E));
		if (wt(e)) {
			const n = zn(re(e, $), re(e, b));
			return Lt(Zo(t)), wn(n, re(e, E));
		}
		if (mt(e)) return Lt(Zo(t)), wn(xt(re(e, D), {
			deltaDays: 0,
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		}), re(e, E));
		o = Nn(e);
		const i = tn(o, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [
			"hour",
			"minute",
			"second",
			"millisecond",
			"microsecond",
			"nanosecond"
		], []), a = Lt(Zo(t));
		({isoDate: n, time: r} = on(o, i, a));
	} else {
		let i, a, s, c;
		if ({year: a, month: s, day: c, time: r, calendar: o, z: i} = Mt(Ve(e)), i) throw new RangeError("Z designator not supported for PlainDateTime");
		"start-of-day" === r && (r = {
			deltaDays: 0,
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		}), Ur(a, s, c, r.hour, r.minute, r.second, r.millisecond, r.microsecond, r.nanosecond), o || (o = "iso8601"), o = zo(o), Lt(Zo(t)), n = {
			year: a,
			month: s,
			day: c
		};
	}
	return wn(xt(n, r), o);
}
function sn(e) {
	const t = ce("%Temporal.Duration%");
	if (lt(e)) return new t(re(e, Y), re(e, R), re(e, S), re(e, j), re(e, k), re(e, N), re(e, x), re(e, L), re(e, P), re(e, U));
	if (!Ae(e)) return function(e) {
		const { years: t, months: n, weeks: r, days: o, hours: i, minutes: a, seconds: s, milliseconds: c, microseconds: d, nanoseconds: h } = function(e) {
			const t = Ye.exec(e);
			if (!t) throw new RangeError(`invalid duration: ${e}`);
			if (t.every(((e, t) => t < 2 || void 0 === e))) throw new RangeError(`invalid duration: ${e}`);
			const n = "-" === t[1] ? -1 : 1, r = void 0 === t[2] ? 0 : _e(t[2]) * n, o = void 0 === t[3] ? 0 : _e(t[3]) * n, i = void 0 === t[4] ? 0 : _e(t[4]) * n, a = void 0 === t[5] ? 0 : _e(t[5]) * n, s = void 0 === t[6] ? 0 : _e(t[6]) * n, c = t[7], d = t[8], h = t[9], u = t[10], l = t[11];
			let m = 0, f = 0, y = 0;
			if (void 0 !== c) {
				if (d ?? h ?? u ?? l) throw new RangeError("only the smallest unit can be fractional");
				y = 3600 * _e((c + "000000000").slice(0, 9)) * n;
			} else if (m = void 0 === d ? 0 : _e(d) * n, void 0 !== h) {
				if (u ?? l) throw new RangeError("only the smallest unit can be fractional");
				y = 60 * _e((h + "000000000").slice(0, 9)) * n;
			} else f = void 0 === u ? 0 : _e(u) * n, void 0 !== l && (y = _e((l + "000000000").slice(0, 9)) * n);
			const p = y % 1e3, g = Math.trunc(y / 1e3) % 1e3, w = Math.trunc(y / 1e6) % 1e3;
			return f += Math.trunc(y / 1e9) % 60, m += Math.trunc(y / 6e10), zr(r, o, i, a, s, m, f, w, g, p), {
				years: r,
				months: o,
				weeks: i,
				days: a,
				hours: s,
				minutes: m,
				seconds: f,
				milliseconds: w,
				microseconds: g,
				nanoseconds: p
			};
		}(e);
		return new (ce("%Temporal.Duration%"))(t, n, r, o, i, a, s, c, d, h);
	}(Ve(e));
	const n = {
		years: 0,
		months: 0,
		weeks: 0,
		days: 0,
		hours: 0,
		minutes: 0,
		seconds: 0,
		milliseconds: 0,
		microseconds: 0,
		nanoseconds: 0
	};
	let r = kt(e);
	for (let e = 0; e < st.length; e++) {
		const t = st[e], o = r[t];
		void 0 !== o && (n[t] = o);
	}
	return new t(n.years, n.months, n.weeks, n.days, n.hours, n.minutes, n.seconds, n.milliseconds, n.microseconds, n.nanoseconds);
}
function cn(e) {
	let t;
	if (Ae(e)) {
		if (ut(e) || wt(e)) return Cn(re(e, b));
		t = Xe(e);
	} else t = e;
	const { year: n, month: r, day: o, time: i, offset: a, z: s } = function(e) {
		const t = Mt(e);
		if (!t.z && !t.offset) throw new RangeError("Temporal.Instant requires a time zone offset");
		return t;
	}(Ve(t)), { hour: c = 0, minute: d = 0, second: h = 0, millisecond: u = 0, microsecond: l = 0, nanosecond: m = 0 } = "start-of-day" === i ? {} : i, f = $r(n, r, o, c, d, h, u, l, m - (s ? 0 : sr(a)));
	return Kr(f.isoDate), Cn(pr(f));
}
function dn(e, t) {
	if (Ae(e)) {
		if (gt(e)) return Lt(Zo(t)), bn(re(e, D), re(e, E));
		let n;
		return ne(e, E) ? n = re(e, E) : (n = e.calendar, void 0 === n && (n = "iso8601"), n = kn(n)), bn(Un(n, tn(n, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [], []), Lt(Zo(t))), n);
	}
	let { month: n, day: r, referenceISOYear: o, calendar: i } = Ct(Ve(e));
	if (void 0 === i && (i = "iso8601"), i = zo(i), Lt(Zo(t)), "iso8601" === i) return bn({
		year: 1972,
		month: n,
		day: r
	}, i);
	let a = {
		year: o,
		month: n,
		day: r
	};
	return Lr(a), a = Un(i, en(i, a, "month-day"), "constrain"), bn(a, i);
}
function hn(e, t) {
	let n;
	if (Ae(e)) {
		if (ft(e)) return Lt(Zo(t)), Tn(re(e, M));
		if (yt(e)) return Lt(Zo(t)), Tn(re(e, T).time);
		if (wt(e)) {
			const n = zn(re(e, $), re(e, b));
			return Lt(Zo(t)), Tn(n.time);
		}
		const { hour: r, minute: o, second: i, millisecond: a, microsecond: s, nanosecond: c } = nn(e);
		n = jt(r, o, i, a, s, c, Lt(Zo(t)));
	} else n = Et(Ve(e)), Lt(Zo(t));
	return Tn(n);
}
function un(e) {
	return void 0 === e ? {
		deltaDays: 0,
		hour: 0,
		minute: 0,
		second: 0,
		millisecond: 0,
		microsecond: 0,
		nanosecond: 0
	} : re(hn(e), M);
}
function ln(e, t) {
	if (Ae(e)) {
		if (pt(e)) return Lt(Zo(t)), En(re(e, D), re(e, E));
		const n = Nn(e);
		return En(Pn(n, tn(n, e, [
			"year",
			"month",
			"monthCode"
		], [], []), Lt(Zo(t))), n);
	}
	let { year: n, month: r, referenceISODay: o, calendar: i } = It(Ve(e));
	void 0 === i && (i = "iso8601"), i = zo(i), Lt(Zo(t));
	let a = {
		year: n,
		month: r,
		day: o
	};
	return Hr(a), a = Pn(i, en(i, a, "year-month"), "constrain"), En(a, i);
}
function mn(t, n, r, o, i, a, s, c) {
	if ("start-of-day" === n) return _n(i, t);
	const d = xt(t, n);
	if ("wall" === r || "ignore" === s) return An(i, d, a);
	if ("exact" === r || "use" === s) {
		const e = $r(t.year, t.month, t.day, n.hour, n.minute, n.second, n.millisecond, n.microsecond, n.nanosecond - o);
		Kr(e.isoDate);
		const r = pr(e);
		return Fr(r), r;
	}
	Kr(t);
	const h = pr(d), u = Wn(i, d);
	for (let t = 0; t < u.length; t++) {
		const n = u[t], r = import_jsbi_cjs.default.toNumber(import_jsbi_cjs.default.subtract(h, n)), i = Eo(r, 6e10, "halfExpand");
		if (r === o || c && i === o) return n;
	}
	if ("reject" === s) {
		const e = Hn(o), t = nr(d, "iso8601", "auto");
		throw new RangeError(`Offset ${e} is invalid for ${t} in ${i}`);
	}
	return qn(u, i, d, a);
}
function fn(e, t) {
	let n, r, o, i, a, s, c, d = !1, h = "option";
	if (Ae(e)) {
		if (wt(e)) {
			const n = Zo(t);
			return Pt(n), Bt(n, "reject"), Lt(n), $n(re(e, b), re(e, $), re(e, E));
		}
		a = Nn(e);
		const d = tn(a, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [
			"hour",
			"minute",
			"second",
			"millisecond",
			"microsecond",
			"nanosecond",
			"offset",
			"timeZone"
		], ["timeZone"]);
		({offset: i, timeZone: o} = d), void 0 === i && (h = "wall");
		const u = Zo(t);
		s = Pt(u), c = Bt(u, "reject");
		const l = Lt(u);
		({isoDate: n, time: r} = on(a, d, l));
	} else {
		let u, l, m, f, y;
		({year: m, month: f, day: y, time: r, tzAnnotation: u, offset: i, z: l, calendar: a} = function(e) {
			const t = Mt(e);
			if (!t.tzAnnotation) throw new RangeError("Temporal.ZonedDateTime requires a time zone ID in brackets");
			return t;
		}(Ve(e))), o = Bn(u), l ? h = "exact" : i || (h = "wall"), a || (a = "iso8601"), a = zo(a), d = !0;
		const p = Zo(t);
		s = Pt(p), c = Bt(p, "reject"), Lt(p), n = {
			year: m,
			month: f,
			day: y
		};
	}
	let u = 0;
	return "option" === h && (u = sr(i)), $n(mn(n, r, h, u, o, s, c, d), o, a);
}
function yn(e, t, n) {
	Lr(t), te(e), oe(e, D, t), oe(e, E, n), oe(e, I, !0);
}
function pn(e, t) {
	const n = ce("%Temporal.PlainDate%"), r = Object.create(n.prototype);
	return yn(r, e, t), r;
}
function gn(e, t, n) {
	Br(t), te(e), oe(e, T, t), oe(e, E, n);
}
function wn(e, t) {
	const n = ce("%Temporal.PlainDateTime%"), r = Object.create(n.prototype);
	return gn(r, e, t), r;
}
function vn(e, t, n) {
	Lr(t), te(e), oe(e, D, t), oe(e, E, n), oe(e, O, !0);
}
function bn(e, t) {
	const n = ce("%Temporal.PlainMonthDay%"), r = Object.create(n.prototype);
	return vn(r, e, t), r;
}
function Dn(e, t) {
	te(e), oe(e, M, t);
}
function Tn(e) {
	const t = ce("%Temporal.PlainTime%"), n = Object.create(t.prototype);
	return Dn(n, e), n;
}
function Mn(e, t, n) {
	Hr(t), te(e), oe(e, D, t), oe(e, E, n), oe(e, C, !0);
}
function En(e, t) {
	const n = ce("%Temporal.PlainYearMonth%"), r = Object.create(n.prototype);
	return Mn(r, e, t), r;
}
function In(e, t) {
	Fr(t), te(e), oe(e, b, t);
}
function Cn(e) {
	const t = ce("%Temporal.Instant%"), n = Object.create(t.prototype);
	return In(n, e), n;
}
function On(e, t, n, r) {
	Fr(t), te(e), oe(e, b, t), oe(e, $, n), oe(e, E, r);
}
function $n(e, t, n = "iso8601") {
	const r = ce("%Temporal.ZonedDateTime%"), o = Object.create(r.prototype);
	return On(o, e, t, n), o;
}
function Yn(e) {
	return Qe.filter(((t) => void 0 !== e[t]));
}
function Rn(e, t, n) {
	const r = Yn(n), o = Xt(e).fieldKeysToIgnore(r), i = Object.create(null), a = Yn(t);
	for (let e = 0; e < Qe.length; e++) {
		let s;
		const c = Qe[e];
		a.includes(c) && !o.includes(c) && (s = t[c]), r.includes(c) && (s = n[c]), void 0 !== s && (i[c] = s);
	}
	return i;
}
function Sn(e, t, n, r) {
	const o = Xt(e).dateAdd(t, n, r);
	return Lr(o), o;
}
function jn(e, t, n, r) {
	return Xt(e).dateUntil(t, n, r);
}
function kn(e) {
	if (Ae(e) && ne(e, E)) return re(e, E);
	const t = Ve(e);
	try {
		return zo(t);
	} catch {}
	let n;
	try {
		({calendar: n} = Mt(t));
	} catch {
		try {
			({calendar: n} = Et(t));
		} catch {
			try {
				({calendar: n} = It(t));
			} catch {
				({calendar: n} = Ct(t));
			}
		}
	}
	return n || (n = "iso8601"), zo(n);
}
function Nn(e) {
	if (ne(e, E)) return re(e, E);
	const { calendar: t } = e;
	return void 0 === t ? "iso8601" : kn(t);
}
function xn(e, t) {
	return zo(e) === zo(t);
}
function Ln(e, t, n) {
	const r = Xt(e);
	r.resolveFields(t, "date");
	const o = r.dateToISO(t, n);
	return Lr(o), o;
}
function Pn(e, t, n) {
	const r = Xt(e);
	r.resolveFields(t, "year-month"), t.day = 1;
	const o = r.dateToISO(t, n);
	return Hr(o), o;
}
function Un(e, t, n) {
	const r = Xt(e);
	r.resolveFields(t, "month-day");
	const o = r.monthDayToISOReferenceDate(t, n);
	return Lr(o), o;
}
function Bn(e) {
	if (Ae(e) && wt(e)) return re(e, $);
	const t = Ve(e);
	if ("UTC" === t) return "UTC";
	const { tzName: n, offsetMinutes: r } = function(e) {
		const { tzAnnotation: t, offset: n, z: r } = function(e) {
			if (Ot.test(e)) return {
				tzAnnotation: e,
				offset: void 0,
				z: !1
			};
			try {
				const { tzAnnotation: t, offset: n, z: r } = Mt(e);
				if (r || t || n) return {
					tzAnnotation: t,
					offset: n,
					z: r
				};
			} catch {}
			Yt(e);
		}(e);
		return t ? Rt(t) : r ? Rt("UTC") : n ? Rt(n) : void 0;
	}(t);
	if (void 0 !== r) return mr(r);
	const o = hr(n);
	if (!o) throw new RangeError(`Unrecognized time zone ${n}`);
	return o.identifier;
}
function Zn(e, t) {
	if (e === t) return !0;
	const n = Rt(e).offsetMinutes, r = Rt(t).offsetMinutes;
	if (void 0 === n && void 0 === r) {
		const n = hr(t);
		if (!n) return !1;
		const r = hr(e);
		return !!r && r.primaryIdentifier === n.primaryIdentifier;
	}
	return n === r;
}
function Fn(e, t) {
	const n = Rt(e).offsetMinutes;
	return void 0 !== n ? 6e10 * n : lr(e, t);
}
function Hn(e) {
	const t = e < 0 ? "-" : "+", n = Math.abs(e), r = Math.floor(n / 36e11), o = Math.floor(n / 6e10) % 60, i = Math.floor(n / 1e9) % 60, a = n % 1e9;
	return `${t}${Vn(r, o, i, a, 0 === i && 0 === a ? "minute" : "auto")}`;
}
function zn(e, t) {
	const n = Fn(e, t);
	let { isoDate: { year: r, month: o, day: i }, time: { hour: a, minute: s, second: c, millisecond: d, microsecond: h, nanosecond: u } } = gr(t);
	return $r(r, o, i, a, s, c, d, h, u + n);
}
function An(e, t, n) {
	return qn(Wn(e, t), e, t, n);
}
function qn(t, n, r, o) {
	const i = t.length;
	if (1 === i) return t[0];
	if (i) switch (o) {
		case "compatible":
		case "earlier": return t[0];
		case "later": return t[i - 1];
		case "reject": throw new RangeError("multiple instants found");
	}
	if ("reject" === o) throw new RangeError("multiple instants found");
	const a = pr(r), s = import_jsbi_cjs.default.subtract(a, l);
	Fr(s);
	const c = Fn(n, s), d = import_jsbi_cjs.default.add(a, l);
	Fr(d);
	const h = Fn(n, d) - c;
	switch (o) {
		case "earlier": {
			const e = TimeDuration.fromComponents(0, 0, 0, 0, 0, -h), t = fo(r.time, e);
			return Wn(n, xt(Or(r.isoDate.year, r.isoDate.month, r.isoDate.day + t.deltaDays), t))[0];
		}
		case "compatible":
		case "later": {
			const e = TimeDuration.fromComponents(0, 0, 0, 0, 0, h), t = fo(r.time, e), o = Wn(n, xt(Or(r.isoDate.year, r.isoDate.month, r.isoDate.day + t.deltaDays), t));
			return o[o.length - 1];
		}
	}
}
function Wn(t, n) {
	if ("UTC" === t) return Kr(n.isoDate), [pr(n)];
	const r = Rt(t).offsetMinutes;
	if (void 0 !== r) {
		const e = $r(n.isoDate.year, n.isoDate.month, n.isoDate.day, n.time.hour, n.time.minute - r, n.time.second, n.time.millisecond, n.time.microsecond, n.time.nanosecond);
		Kr(e.isoDate);
		const t = pr(e);
		return Fr(t), [t];
	}
	return Kr(n.isoDate), function(t, n) {
		let r = pr(n), o = import_jsbi_cjs.default.subtract(r, l);
		import_jsbi_cjs.default.lessThan(o, xe) && (o = r);
		let i = import_jsbi_cjs.default.add(r, l);
		import_jsbi_cjs.default.greaterThan(i, Ne) && (i = r);
		const a = lr(t, o), s = lr(t, i);
		return (a === s ? [a] : [a, s]).map(((o) => {
			const i = import_jsbi_cjs.default.subtract(r, import_jsbi_cjs.default.BigInt(o));
			if (0 === jo(n, function(e, t) {
				const { epochMilliseconds: n, time: { millisecond: r, microsecond: o, nanosecond: i } } = gr(t), { year: a, month: s, day: c, hour: d, minute: h, second: u } = br(e, n);
				return $r(a, s, c, d, h, u, r, o, i);
			}(t, i))) return Fr(i), i;
		})).filter(((e) => void 0 !== e));
	}(t, n);
}
function _n(t, n) {
	const r = xt(n, {
		deltaDays: 0,
		hour: 0,
		minute: 0,
		second: 0,
		millisecond: 0,
		microsecond: 0,
		nanosecond: 0
	}), o = Wn(t, r);
	if (o.length) return o[0];
	const i = pr(r), a = import_jsbi_cjs.default.subtract(i, l);
	return Fr(a), wr(t, a);
}
function Jn(e) {
	let t;
	return t = e < 0 || e > 9999 ? (e < 0 ? "-" : "+") + Ke(Math.abs(e), 6) : Ke(e, 4), t;
}
function Gn(e) {
	return Ke(e, 2);
}
function Kn(e, t) {
	let n;
	if ("auto" === t) {
		if (0 === e) return "";
		n = Ke(e, 9).replace(/0+$/, "");
	} else {
		if (0 === t) return "";
		n = Ke(e, 9).slice(0, t);
	}
	return `.${n}`;
}
function Vn(e, t, n, r, o) {
	let i = `${Gn(e)}:${Gn(t)}`;
	return "minute" === o || (i += `:${Gn(n)}`, i += Kn(r, o)), i;
}
function Xn(e, t, n) {
	let r = t;
	void 0 === r && (r = "UTC");
	const o = re(e, b), i = nr(zn(r, o), "iso8601", n, "never");
	let a = "Z";
	return void 0 !== t && (a = fr(Fn(r, o))), `${i}${a}`;
}
function Qn(e, t) {
	const n = re(e, Y), r = re(e, R), o = re(e, S), i = re(e, j), a = re(e, k), s = re(e, N), c = Mr(e);
	let d = "";
	0 !== n && (d += `${Math.abs(n)}Y`), 0 !== r && (d += `${Math.abs(r)}M`), 0 !== o && (d += `${Math.abs(o)}W`), 0 !== i && (d += `${Math.abs(i)}D`);
	let h = "";
	0 !== a && (h += `${Math.abs(a)}H`), 0 !== s && (h += `${Math.abs(s)}M`);
	const u = TimeDuration.fromComponents(0, 0, re(e, x), re(e, L), re(e, P), re(e, U));
	u.isZero() && ![
		"second",
		"millisecond",
		"microsecond",
		"nanosecond"
	].includes(Jt(e)) && "auto" === t || (h += `${Math.abs(u.sec)}${Kn(Math.abs(u.subsec), t)}S`);
	let l = `${c < 0 ? "-" : ""}P${d}`;
	return h && (l = `${l}T${h}`), l;
}
function er(e, t = "auto") {
	const { year: n, month: r, day: o } = re(e, D);
	return `${Jn(n)}-${Gn(r)}-${Gn(o)}${Dt(re(e, E), t)}`;
}
function tr({ hour: e, minute: t, second: n, millisecond: r, microsecond: o, nanosecond: i }, a) {
	return Vn(e, t, n, 1e6 * r + 1e3 * o + i, a);
}
function nr(e, t, n, r = "auto") {
	const { isoDate: { year: o, month: i, day: a }, time: { hour: s, minute: c, second: d, millisecond: h, microsecond: u, nanosecond: l } } = e;
	return `${Jn(o)}-${Gn(i)}-${Gn(a)}T${Vn(s, c, d, 1e6 * h + 1e3 * u + l, n)}${Dt(t, r)}`;
}
function rr(e, t = "auto") {
	const { year: n, month: r, day: o } = re(e, D);
	let i = `${Gn(r)}-${Gn(o)}`;
	const a = re(e, E);
	"always" !== t && "critical" !== t && "iso8601" === a || (i = `${Jn(n)}-${i}`);
	const s = Dt(a, t);
	return s && (i += s), i;
}
function or(e, t = "auto") {
	const { year: n, month: r, day: o } = re(e, D);
	let i = `${Jn(n)}-${Gn(r)}`;
	const a = re(e, E);
	"always" !== t && "critical" !== t && "iso8601" === a || (i += `-${Gn(o)}`);
	const s = Dt(a, t);
	return s && (i += s), i;
}
function ir(e, t, n = "auto", r = "auto", o = "auto", i = void 0) {
	let a = re(e, b);
	if (i) {
		const { unit: e, increment: t, roundingMode: n } = i;
		a = Io(a, t, e, n);
	}
	const s = re(e, $), c = Fn(s, a);
	let d = nr(zn(s, a), "iso8601", t, "never");
	return "never" !== o && (d += fr(c)), "never" !== r && (d += `[${"critical" === r ? "!" : ""}${s}]`), d += Dt(re(e, E), n), d;
}
function ar(e) {
	return $t.test(e);
}
function sr(e) {
	const t = _o.exec(e);
	if (!t) throw new RangeError(`invalid time zone offset: ${e}; must match ±HH:MM[:SS.SSSSSSSSS]`);
	return ("-" === t[1] ? -1 : 1) * (1e9 * (60 * (60 * +t[2] + +(t[3] || 0)) + +(t[4] || 0)) + +((t[5] || 0) + "000000000").slice(0, 9));
}
let cr;
const dr = Object.assign(Object.create(null), {
	"/": !0,
	"-": !0,
	_: !0
});
function hr(e) {
	if (void 0 === cr) {
		const e = Intl.supportedValuesOf?.("timeZone");
		if (e) {
			cr = /* @__PURE__ */ new Map();
			for (let t = 0; t < e.length; t++) {
				const n = e[t];
				cr.set(Ao(n), n);
			}
		} else cr = null;
	}
	const t = Ao(e);
	let n = cr?.get(t);
	if (n) return {
		identifier: n,
		primaryIdentifier: n
	};
	try {
		n = ht(e).resolvedOptions().timeZone;
	} catch {
		return;
	}
	if ("antarctica/south_pole" === t && (n = "Antarctica/McMurdo"), ze.has(e)) throw new RangeError(`${e} is a legacy time zone identifier from ICU. Use ${n} instead`);
	const r = [...t].map(((e, n) => 0 === n || dr[t[n - 1]] ? e.toUpperCase() : e)).join("").split("/");
	if (1 === r.length) return "gb-eire" === t ? {
		identifier: "GB-Eire",
		primaryIdentifier: n
	} : {
		identifier: t.length <= 3 || /[-0-9]/.test(t) ? t.toUpperCase() : r[0],
		primaryIdentifier: n
	};
	if ("Etc" === r[0]) return {
		identifier: `Etc/${[
			"Zulu",
			"Greenwich",
			"Universal"
		].includes(r[1]) ? r[1] : r[1].toUpperCase()}`,
		primaryIdentifier: n
	};
	if ("Us" === r[0]) return {
		identifier: `US/${r[1]}`,
		primaryIdentifier: n
	};
	const o = /* @__PURE__ */ new Map([
		["Act", "ACT"],
		["Lhi", "LHI"],
		["Nsw", "NSW"],
		["Dar_Es_Salaam", "Dar_es_Salaam"],
		["Port_Of_Spain", "Port_of_Spain"],
		["Port-Au-Prince", "Port-au-Prince"],
		["Isle_Of_Man", "Isle_of_Man"],
		["Comodrivadavia", "ComodRivadavia"],
		["Knox_In", "Knox_IN"],
		["Dumontdurville", "DumontDUrville"],
		["Mcmurdo", "McMurdo"],
		["Denoronha", "DeNoronha"],
		["Easterisland", "EasterIsland"],
		["Bajanorte", "BajaNorte"],
		["Bajasur", "BajaSur"]
	]);
	return r[1] = o.get(r[1]) ?? r[1], r.length > 2 && (r[2] = o.get(r[2]) ?? r[2]), {
		identifier: r.join("/"),
		primaryIdentifier: n
	};
}
function ur(e, t) {
	const { year: n, month: r, day: o, hour: i, minute: a, second: s } = br(e, t);
	let c = t % 1e3;
	return c < 0 && (c += 1e3), 1e6 * (yr({
		isoDate: {
			year: n,
			month: r,
			day: o
		},
		time: {
			hour: i,
			minute: a,
			second: s,
			millisecond: c
		}
	}) - t);
}
function lr(e, t) {
	return ur(e, No(t, "floor"));
}
function mr(e) {
	const t = e < 0 ? "-" : "+", n = Math.abs(e);
	return `${t}${Vn(Math.floor(n / 60), n % 60, 0, 0, "minute")}`;
}
function fr(e) {
	return mr(Eo(e, je, "halfExpand") / 6e10);
}
function yr({ isoDate: { year: e, month: t, day: n }, time: { hour: r, minute: o, second: i, millisecond: a } }) {
	const s = e % 400, c = (e - s) / 400, d = /* @__PURE__ */ new Date();
	return d.setUTCHours(r, o, i, a), d.setUTCFullYear(s, t - 1, n), d.getTime() + Ue * c;
}
function pr(t) {
	const n = yr(t), r = 1e3 * t.time.microsecond + t.time.nanosecond;
	return import_jsbi_cjs.default.add(xo(n), import_jsbi_cjs.default.BigInt(r));
}
function gr(t) {
	let n = No(t, "trunc"), r = import_jsbi_cjs.default.toNumber(import_jsbi_cjs.default.remainder(t, c));
	r < 0 && (r += 1e6, n -= 1);
	const o = Math.floor(r / 1e3) % 1e3, i = r % 1e3, a = new Date(n);
	return {
		epochMilliseconds: n,
		isoDate: {
			year: a.getUTCFullYear(),
			month: a.getUTCMonth() + 1,
			day: a.getUTCDate()
		},
		time: {
			hour: a.getUTCHours(),
			minute: a.getUTCMinutes(),
			second: a.getUTCSeconds(),
			millisecond: a.getUTCMilliseconds(),
			microsecond: o,
			nanosecond: i
		}
	};
}
function wr(e, t) {
	if ("UTC" === e) return null;
	const n = No(t, "floor");
	if (n < Fe) return wr(e, xo(Fe));
	const o = Math.max(n, Date.now()) + 366 * Re * 3;
	let i = n, a = ur(e, i), s = i, c = a;
	for (; a === c && i < o;) {
		if (s = i + 2 * Re * 7, s > ke) return null;
		c = ur(e, s), a === c && (i = s);
	}
	return a === c ? null : xo(Jo(((t) => ur(e, t)), i, s, a, c));
}
function vr(t, n) {
	if ("UTC" === t) return null;
	const r = No(n, "ceil"), o = Date.now(), i = o + 366 * Re * 3;
	if (r > i) {
		const n = vr(t, xo(i));
		if (null === n || import_jsbi_cjs.default.lessThan(n, xo(o))) return n;
	}
	if ("Africa/Casablanca" === t || "Africa/El_Aaiun" === t) {
		const e = Date.UTC(2088, 0, 1);
		if (e < r) return vr(t, xo(e));
	}
	let a = r - 1;
	if (a < Fe) return null;
	let s = ur(t, a), c = a, d = s;
	for (; s === d && a > Fe;) {
		if (c = a - 2 * Re * 7, c < Fe) return null;
		d = ur(t, c), s === d && (a = c);
	}
	return s === d ? null : xo(Jo(((e) => ur(t, e)), c, a, d, s));
}
function br(e, t) {
	return function(e) {
		const t = e.split(/[^\w]+/);
		if (7 !== t.length) throw new RangeError(`expected 7 parts in "${e}`);
		const n = +t[0], r = +t[1];
		let o = +t[2];
		const i = t[3];
		if ("b" === i[0] || "B" === i[0]) o = 1 - o;
		else if ("a" !== i[0] && "A" !== i[0]) throw new RangeError(`Unknown era ${i} in "${e}`);
		const a = "24" === t[4] ? 0 : +t[4], s = +t[5], c = +t[6];
		if (!(Number.isFinite(o) && Number.isFinite(n) && Number.isFinite(r) && Number.isFinite(a) && Number.isFinite(s) && Number.isFinite(c))) throw new RangeError(`Invalid number in "${e}`);
		return {
			year: o,
			month: n,
			day: r,
			hour: a,
			minute: s,
			second: c
		};
	}(ht(e).format(t));
}
function Dr(e) {
	return void 0 !== e && !(e % 4 != 0 || e % 100 == 0 && e % 400 != 0);
}
function Tr(e, t) {
	return {
		standard: [
			31,
			28,
			31,
			30,
			31,
			30,
			31,
			31,
			30,
			31,
			30,
			31
		],
		leapyear: [
			31,
			29,
			31,
			30,
			31,
			30,
			31,
			31,
			30,
			31,
			30,
			31
		]
	}[Dr(e) ? "leapyear" : "standard"][t - 1];
}
function Mr(e) {
	const t = [
		re(e, Y),
		re(e, R),
		re(e, S),
		re(e, j),
		re(e, k),
		re(e, N),
		re(e, x),
		re(e, L),
		re(e, P),
		re(e, U)
	];
	for (let e = 0; e < t.length; e++) {
		const n = t[e];
		if (0 !== n) return n < 0 ? -1 : 1;
	}
	return 0;
}
function Er(e) {
	const t = [
		"years",
		"months",
		"weeks",
		"days"
	];
	for (let n = 0; n < t.length; n++) {
		const r = e[t[n]];
		if (0 !== r) return r < 0 ? -1 : 1;
	}
	return 0;
}
function Ir(e) {
	const t = Er(e.date);
	return 0 !== t ? t : e.time.sign();
}
function Cr(e, t) {
	let n = e, r = t;
	if (!Number.isFinite(n) || !Number.isFinite(r)) throw new RangeError("infinity is out of range");
	return r -= 1, n += Math.floor(r / 12), r %= 12, r < 0 && (r += 12), r += 1, {
		year: n,
		month: r
	};
}
function Or(e, t, n) {
	let r = e, o = t, i = n;
	if (!Number.isFinite(i)) throw new RangeError("infinity is out of range");
	({year: r, month: o} = Cr(r, o));
	const a = 146097;
	if (Math.abs(i) > a) {
		const e = Math.trunc(i / a);
		r += 400 * e, i -= e * a;
	}
	let s = 0, c = o > 2 ? r : r - 1;
	for (; s = Dr(c) ? 366 : 365, i < -s;) r -= 1, c -= 1, i += s;
	for (c += 1; s = Dr(c) ? 366 : 365, i > s;) r += 1, c += 1, i -= s;
	for (; i < 1;) ({year: r, month: o} = Cr(r, o - 1)), i += Tr(r, o);
	for (; i > Tr(r, o);) i -= Tr(r, o), {year: r, month: o} = Cr(r, o + 1);
	return {
		year: r,
		month: o,
		day: i
	};
}
function $r(e, t, n, r, o, i, a, s, c) {
	const d = Yr(r, o, i, a, s, c);
	return xt(Or(e, t, n + d.deltaDays), d);
}
function Yr(e, t, n, r, o, i) {
	let a, s = e, c = t, d = n, h = r, u = o, l = i;
	({div: a, mod: l} = de(l, 3)), u += a, l < 0 && (u -= 1, l += 1e3), {div: a, mod: u} = de(u, 3), h += a, u < 0 && (h -= 1, u += 1e3), d += Math.trunc(h / 1e3), h %= 1e3, h < 0 && (d -= 1, h += 1e3), c += Math.trunc(d / 60), d %= 60, d < 0 && (c -= 1, d += 60), s += Math.trunc(c / 60), c %= 60, c < 0 && (s -= 1, c += 60);
	let m = Math.trunc(s / 24);
	return s %= 24, s < 0 && (m -= 1, s += 24), m += 0, s += 0, c += 0, d += 0, h += 0, u += 0, l += 0, {
		deltaDays: m,
		hour: s,
		minute: c,
		second: d,
		millisecond: h,
		microsecond: u,
		nanosecond: l
	};
}
function Rr(e, t) {
	const n = Nt(e, 0);
	if (0 === Er(n)) return e.days;
	const r = re(t, D), o = Sn(re(t, E), r, n, "constrain"), i = Gr(r.year, r.month - 1, r.day), a = Gr(o.year, o.month - 1, o.day) - i;
	return e.days + a;
}
function Sr(e) {
	return new (ce("%Temporal.Duration%"))(-re(e, Y), -re(e, R), -re(e, S), -re(e, j), -re(e, k), -re(e, N), -re(e, x), -re(e, L), -re(e, P), -re(e, U));
}
function jr(e, t, n) {
	return Math.min(n, Math.max(t, e));
}
function kr(e, t, n) {
	const r = jr(t, 1, 12);
	return {
		year: e,
		month: r,
		day: jr(n, 1, Tr(e, r))
	};
}
function Nr(e, t, n) {
	if (e < t || e > n) throw new RangeError(`value out of range: ${t} <= ${e} <= ${n}`);
}
function xr(e, t, n) {
	Nr(t, 1, 12), Nr(n, 1, Tr(e, t));
}
function Lr(e) {
	Br(xt(e, {
		deltaDays: 0,
		hour: 12,
		minute: 0,
		second: 0,
		millisecond: 0,
		microsecond: 0,
		nanosecond: 0
	}));
}
function Pr(e, t, n, r, o, i) {
	Nr(e, 0, 23), Nr(t, 0, 59), Nr(n, 0, 59), Nr(r, 0, 999), Nr(o, 0, 999), Nr(i, 0, 999);
}
function Ur(e, t, n, r, o, i, a, s, c) {
	xr(e, t, n), Pr(r, o, i, a, s, c);
}
function Br(t) {
	const n = pr(t);
	(import_jsbi_cjs.default.lessThan(n, Le) || import_jsbi_cjs.default.greaterThan(n, Pe)) && Fr(n);
}
function Zr(e) {
	pr(e);
}
function Fr(t) {
	if (import_jsbi_cjs.default.lessThan(t, xe) || import_jsbi_cjs.default.greaterThan(t, Ne)) throw new RangeError("date/time value is outside of supported range");
}
function Hr({ year: e, month: t }) {
	Nr(e, Be, Ze), e === Be ? Nr(t, 4, 12) : e === Ze && Nr(t, 1, 9);
}
function zr(e, t, n, r, o, i, a, s, c, d) {
	let h = 0;
	const u = [
		e,
		t,
		n,
		r,
		o,
		i,
		a,
		s,
		c,
		d
	];
	for (let e = 0; e < u.length; e++) {
		const t = u[e];
		if (t === 1 / 0 || t === -1 / 0) throw new RangeError("infinite values not allowed as duration fields");
		if (0 !== t) {
			const e = t < 0 ? -1 : 1;
			if (0 !== h && e !== h) throw new RangeError("mixed-sign values not allowed as duration fields");
			h = e;
		}
	}
	if (Math.abs(e) >= 2 ** 32 || Math.abs(t) >= 2 ** 32 || Math.abs(n) >= 2 ** 32) throw new RangeError("years, months, and weeks must be < 2³²");
	const l = de(s, 3), m = de(c, 6), f = de(d, 9), y = de(1e6 * l.mod + 1e3 * m.mod + f.mod, 9).div, p = 86400 * r + 3600 * o + 60 * i + a + l.div + m.div + f.div + y;
	if (!Number.isSafeInteger(p)) throw new RangeError("total of duration time units cannot exceed 9007199254740991.999999999 s");
}
function Ar(e) {
	return {
		date: {
			years: re(e, Y),
			months: re(e, R),
			weeks: re(e, S),
			days: re(e, j)
		},
		time: TimeDuration.fromComponents(re(e, k), re(e, N), re(e, x), re(e, L), re(e, P), re(e, U))
	};
}
function qr(e) {
	const t = TimeDuration.fromComponents(re(e, k), re(e, N), re(e, x), re(e, L), re(e, P), re(e, U)).add24HourDays(re(e, j));
	return {
		date: {
			years: re(e, Y),
			months: re(e, R),
			weeks: re(e, S),
			days: 0
		},
		time: t
	};
}
function Wr(e) {
	const t = qr(e), n = Math.trunc(t.time.sec / 86400);
	return zr(t.date.years, t.date.months, t.date.weeks, n, 0, 0, 0, 0, 0, 0), {
		...t.date,
		days: n
	};
}
function _r(e, t) {
	const n = e.time.sign();
	let r = e.time.abs().subsec, o = 0, i = 0, a = e.time.abs().sec, s = 0, c = 0, d = 0;
	switch (t) {
		case "year":
		case "month":
		case "week":
		case "day":
			o = Math.trunc(r / 1e3), r %= 1e3, i = Math.trunc(o / 1e3), o %= 1e3, a += Math.trunc(i / 1e3), i %= 1e3, s = Math.trunc(a / 60), a %= 60, c = Math.trunc(s / 60), s %= 60, d = Math.trunc(c / 24), c %= 24;
			break;
		case "hour":
			o = Math.trunc(r / 1e3), r %= 1e3, i = Math.trunc(o / 1e3), o %= 1e3, a += Math.trunc(i / 1e3), i %= 1e3, s = Math.trunc(a / 60), a %= 60, c = Math.trunc(s / 60), s %= 60;
			break;
		case "minute":
			o = Math.trunc(r / 1e3), r %= 1e3, i = Math.trunc(o / 1e3), o %= 1e3, a += Math.trunc(i / 1e3), i %= 1e3, s = Math.trunc(a / 60), a %= 60;
			break;
		case "second":
			o = Math.trunc(r / 1e3), r %= 1e3, i = Math.trunc(o / 1e3), o %= 1e3, a += Math.trunc(i / 1e3), i %= 1e3;
			break;
		case "millisecond":
			o = Math.trunc(r / 1e3), r %= 1e3, i = he(a, 3, Math.trunc(o / 1e3)), o %= 1e3, a = 0;
			break;
		case "microsecond":
			o = he(a, 6, Math.trunc(r / 1e3)), r %= 1e3, a = 0;
			break;
		case "nanosecond": r = he(a, 9, r), a = 0;
	}
	return new (ce("%Temporal.Duration%"))(e.date.years, e.date.months, e.date.weeks, e.date.days + n * d, n * c, n * s, n * a, n * i, n * o, n * r);
}
function Jr(e, t) {
	return Er(e), t.sign(), {
		date: e,
		time: t
	};
}
function Gr(e, t, n) {
	return yr({
		isoDate: {
			year: e,
			month: t + 1,
			day: n
		},
		time: {
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0
		}
	}) / Re;
}
function Kr({ year: e, month: t, day: n }) {
	if (Math.abs(Gr(e, t - 1, n)) > 1e8) throw new RangeError("date/time value is outside the supported range");
}
function Vr(e, t) {
	const n = t.hour - e.hour, r = t.minute - e.minute, o = t.second - e.second, i = t.millisecond - e.millisecond, a = t.microsecond - e.microsecond, s = t.nanosecond - e.nanosecond;
	return TimeDuration.fromComponents(n, r, o, i, a, s);
}
function Xr(e, t, n, r, o) {
	let i = TimeDuration.fromEpochNsDiff(t, e);
	return i = $o(i, n, r, o), Jr({
		years: 0,
		months: 0,
		weeks: 0,
		days: 0
	}, i);
}
function Qr(e, t, n, r) {
	Zr(e), Zr(t);
	let o = Vr(e.time, t.time);
	const i = o.sign(), a = Ro(e.isoDate, t.isoDate);
	let s = t.isoDate;
	a === i && (s = Or(s.year, s.month, s.day + i), o = o.add24HourDays(-i));
	const c = Gt("day", r), d = jn(n, e.isoDate, s, c);
	return r !== c && (o = o.add24HourDays(d.days), d.days = 0), Jr(d, o);
}
function eo(n, r, o, i, a) {
	const s = import_jsbi_cjs.default.subtract(r, n);
	if (import_jsbi_cjs.default.equal(s, t)) return {
		date: {
			years: 0,
			months: 0,
			weeks: 0,
			days: 0
		},
		time: TimeDuration.ZERO
	};
	const c = import_jsbi_cjs.default.lessThan(s, t) ? -1 : 1, d = zn(o, n), h = zn(o, r);
	let u, l = 0, m = 1 === c ? 2 : 1, f = Vr(d.time, h.time);
	for (f.sign() === -c && l++; l <= m; l++) {
		u = xt(Or(h.isoDate.year, h.isoDate.month, h.isoDate.day - l * c), d.time);
		const e = An(o, u, "compatible");
		if (f = TimeDuration.fromEpochNsDiff(r, e), f.sign() !== -c) break;
	}
	const y = Gt("day", a);
	return Jr(jn(i, d.isoDate, u.isoDate, y), f);
}
function to(t, n, r, o, i, a, s, c, d) {
	let h, u, l, m, f = n;
	switch (c) {
		case "year": {
			const e = Eo(f.date.years, s, "trunc");
			h = e, u = e + s * t, l = {
				years: h,
				months: 0,
				weeks: 0,
				days: 0
			}, m = {
				...l,
				years: u
			};
			break;
		}
		case "month": {
			const e = Eo(f.date.months, s, "trunc");
			h = e, u = e + s * t, l = Nt(f.date, 0, 0, h), m = Nt(f.date, 0, 0, u);
			break;
		}
		case "week": {
			const e = Nt(f.date, 0, 0), n = Sn(a, o.isoDate, e, "constrain"), r = jn(a, n, Or(n.year, n.month, n.day + f.date.days), "week"), i = Eo(f.date.weeks + r.weeks, s, "trunc");
			h = i, u = i + s * t, l = Nt(f.date, 0, h), m = Nt(f.date, 0, u);
			break;
		}
		case "day": {
			const e = Eo(f.date.days, s, "trunc");
			h = e, u = e + s * t, l = Nt(f.date, h), m = Nt(f.date, u);
			break;
		}
	}
	const y = Sn(a, o.isoDate, l, "constrain"), p = Sn(a, o.isoDate, m, "constrain");
	let g, w;
	const v = xt(y, o.time), b = xt(p, o.time);
	i ? (g = An(i, v, "compatible"), w = An(i, b, "compatible")) : (g = pr(v), w = pr(b));
	const D = TimeDuration.fromEpochNsDiff(r, g), T = TimeDuration.fromEpochNsDiff(w, g), M = ue(d, t < 0 ? "negative" : "positive"), E = D.add(D).abs().subtract(T.abs()).sign(), I = Math.abs(h) / s % 2 == 0, C = D.isZero() ? Math.abs(h) : D.cmp(T) ? le(Math.abs(h), Math.abs(u), E, I, M) : Math.abs(u), O = new TimeDuration(import_jsbi_cjs.default.add(import_jsbi_cjs.default.multiply(T.totalNs, import_jsbi_cjs.default.BigInt(h)), import_jsbi_cjs.default.multiply(D.totalNs, import_jsbi_cjs.default.BigInt(s * t)))).fdiv(T.totalNs), $ = C === Math.abs(u);
	return f = {
		date: $ ? m : l,
		time: TimeDuration.ZERO
	}, {
		nudgeResult: {
			duration: f,
			nudgedEpochNs: $ ? w : g,
			didExpandCalendarUnit: $
		},
		total: O
	};
}
function no(t, n, r, o, i, a, s, c, d) {
	let h = t;
	const u = Kt(c) || o && "day" === c, l = Ir(h) < 0 ? -1 : 1;
	let m;
	return u ? {nudgeResult: m} = to(l, h, n, r, o, i, s, c, d) : m = o ? function(t, n, r, o, i, a, s, c) {
		let d = n;
		const h = Sn(i, r.isoDate, d.date, "constrain"), u = xt(h, r.time), l = xt(Or(h.year, h.month, h.day + t), r.time), m = An(o, u, "compatible"), f = An(o, l, "compatible"), y = TimeDuration.fromEpochNsDiff(f, m);
		if (y.sign() !== t) throw new RangeError("time zone returned inconsistent Instants");
		const p = import_jsbi_cjs.default.BigInt(at[s] * a);
		let g = d.time.round(p, c);
		const w = g.subtract(y), v = w.sign() !== -t;
		let b, D;
		return v ? (b = t, g = w.round(p, c), D = g.addToEpochNs(f)) : (b = 0, D = g.addToEpochNs(m)), {
			duration: Jr(Nt(d.date, d.date.days + b), g),
			nudgedEpochNs: D,
			didExpandCalendarUnit: v
		};
	}(l, h, r, o, i, s, c, d) : function(t, n, r, o, i, a) {
		let s = t;
		const c = s.time.add24HourDays(s.date.days), d = c.round(import_jsbi_cjs.default.BigInt(o * at[i]), a), h = d.subtract(c), { quotient: u } = c.divmod(Se), { quotient: l } = d.divmod(Se), m = Math.sign(l - u) === c.sign(), f = h.addToEpochNs(n);
		let y = 0, p = d;
		return "date" === Vt(r) && (y = l, p = d.add(TimeDuration.fromComponents(24 * -l, 0, 0, 0, 0, 0))), {
			duration: {
				date: Nt(s.date, y),
				time: p
			},
			nudgedEpochNs: f,
			didExpandCalendarUnit: m
		};
	}(h, n, a, s, c, d), h = m.duration, m.didExpandCalendarUnit && "week" !== c && (h = function(e, t, n, r, o, i, a, s) {
		let c = t;
		if (s === a) return c;
		const d = it.indexOf(a);
		for (let t = it.indexOf(s) - 1; t >= d; t--) {
			const s = it[t];
			if ("week" === s && "week" !== a) continue;
			let d;
			switch (s) {
				case "year":
					d = {
						years: c.date.years + e,
						months: 0,
						weeks: 0,
						days: 0
					};
					break;
				case "month": {
					const t = c.date.months + e;
					d = Nt(c.date, 0, 0, t);
					break;
				}
				case "week": {
					const t = c.date.weeks + e;
					d = Nt(c.date, 0, t);
					break;
				}
			}
			const h = xt(Sn(i, r.isoDate, d, "constrain"), r.time);
			let u;
			if (u = o ? An(o, h, "compatible") : pr(h), p(n, u) === -e) break;
			c = {
				date: d,
				time: TimeDuration.ZERO
			};
		}
		return c;
	}(l, h, m.nudgedEpochNs, r, o, i, a, Gt(c, "day"))), h;
}
function ro(e, t, n, r, o, i) {
	return Kt(i) || r && "day" === i ? to(Ir(e) < 0 ? -1 : 1, e, t, n, r, o, 1, i, "trunc").total : Yo(e.time.add24HourDays(e.date.days), i);
}
function oo(e, t, n, r, o, i, a) {
	if (0 == jo(e, t)) return {
		date: {
			years: 0,
			months: 0,
			weeks: 0,
			days: 0
		},
		time: TimeDuration.ZERO
	};
	Br(e), Br(t);
	const s = Qr(e, t, n, r);
	return "nanosecond" === i && 1 === o ? s : no(s, pr(t), e, null, n, r, o, i, a);
}
function io(e, t, n, r, o, i, a, s) {
	if ("time" === Vt(o)) return Xr(e, t, i, a, s);
	const c = eo(e, t, n, r, o);
	return "nanosecond" === a && 1 === i ? c : no(c, t, zn(n, e), n, r, o, i, a, s);
}
function ao(e, t, n, r, o, i) {
	const a = nt.reduce(((e, t) => {
		const o = t[0], i = t[1], a = t[2];
		return "datetime" !== n && a !== n || r.includes(i) || e.push(i, o), e;
	}), []);
	let s = Wt(t, "largestUnit", n, "auto");
	if (r.includes(s)) throw new RangeError(`largestUnit must be one of ${a.join(", ")}, not ${s}`);
	const c = Ft(t);
	let d = Ut(t, "trunc");
	"since" === e && (d = function(e) {
		switch (e) {
			case "ceil": return "floor";
			case "floor": return "ceil";
			case "halfCeil": return "halfFloor";
			case "halfFloor": return "halfCeil";
			default: return e;
		}
	}(d));
	const h = Wt(t, "smallestUnit", n, o);
	if (r.includes(h)) throw new RangeError(`smallestUnit must be one of ${a.join(", ")}, not ${h}`);
	const u = Gt(i, h);
	if ("auto" === s && (s = u), Gt(s, h) !== s) throw new RangeError(`largestUnit ${s} cannot be smaller than smallestUnit ${h}`);
	const l = {
		hour: 24,
		minute: 60,
		second: 60,
		millisecond: 1e3,
		microsecond: 1e3,
		nanosecond: 1e3
	}[h];
	return void 0 !== l && Ht(c, l, !1), {
		largestUnit: s,
		roundingIncrement: c,
		roundingMode: d,
		smallestUnit: h
	};
}
function so(e, t, n, r) {
	const o = cn(n), i = ao(e, Zo(r), "time", [], "nanosecond", "second");
	let a = _r(Xr(re(t, b), re(o, b), i.roundingIncrement, i.smallestUnit, i.roundingMode), i.largestUnit);
	return "since" === e && (a = Sr(a)), a;
}
function co(e, t, n, r) {
	const o = rn(n), i = re(t, E), a = re(o, E);
	if (!xn(i, a)) throw new RangeError(`cannot compute difference between dates of ${i} and ${a} calendars`);
	const s = ao(e, Zo(r), "date", [], "day", "day"), c = ce("%Temporal.Duration%"), d = re(t, D), h = re(o, D);
	if (0 === Ro(d, h)) return new c();
	let u = {
		date: jn(i, d, h, s.largestUnit),
		time: TimeDuration.ZERO
	};
	if ("day" !== s.smallestUnit || 1 !== s.roundingIncrement) {
		const e = xt(d, {
			deltaDays: 0,
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		});
		u = no(u, pr(xt(h, {
			deltaDays: 0,
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		})), e, null, i, s.largestUnit, s.roundingIncrement, s.smallestUnit, s.roundingMode);
	}
	let l = _r(u, "day");
	return "since" === e && (l = Sr(l)), l;
}
function ho(e, t, n, r) {
	const o = an(n), i = re(t, E), a = re(o, E);
	if (!xn(i, a)) throw new RangeError(`cannot compute difference between dates of ${i} and ${a} calendars`);
	const s = ao(e, Zo(r), "datetime", [], "nanosecond", "day"), c = ce("%Temporal.Duration%"), d = re(t, T), h = re(o, T);
	if (0 === jo(d, h)) return new c();
	let u = _r(oo(d, h, i, s.largestUnit, s.roundingIncrement, s.smallestUnit, s.roundingMode), s.largestUnit);
	return "since" === e && (u = Sr(u)), u;
}
function uo(e, t, n, r) {
	const o = hn(n), i = ao(e, Zo(r), "time", [], "nanosecond", "hour");
	let a = Vr(re(t, M), re(o, M));
	a = $o(a, i.roundingIncrement, i.smallestUnit, i.roundingMode);
	let s = _r(Jr({
		years: 0,
		months: 0,
		weeks: 0,
		days: 0
	}, a), i.largestUnit);
	return "since" === e && (s = Sr(s)), s;
}
function lo(e, t, n, r) {
	const o = ln(n), i = re(t, E), a = re(o, E);
	if (!xn(i, a)) throw new RangeError(`cannot compute difference between months of ${i} and ${a} calendars`);
	const s = ao(e, Zo(r), "date", ["week", "day"], "month", "year"), c = ce("%Temporal.Duration%");
	if (0 == Ro(re(t, D), re(o, D))) return new c();
	const d = en(i, re(t, D), "year-month");
	d.day = 1;
	const h = Ln(i, d, "constrain"), u = en(i, re(o, D), "year-month");
	u.day = 1;
	const l = Ln(i, u, "constrain");
	let m = {
		date: Nt(jn(i, h, l, s.largestUnit), 0, 0),
		time: TimeDuration.ZERO
	};
	if ("month" !== s.smallestUnit || 1 !== s.roundingIncrement) {
		const e = xt(h, {
			deltaDays: 0,
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		});
		m = no(m, pr(xt(l, {
			deltaDays: 0,
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		})), e, null, i, s.largestUnit, s.roundingIncrement, s.smallestUnit, s.roundingMode);
	}
	let f = _r(m, "day");
	return "since" === e && (f = Sr(f)), f;
}
function mo(t, n, r, o) {
	const i = fn(r), a = re(n, E), s = re(i, E);
	if (!xn(a, s)) throw new RangeError(`cannot compute difference between dates of ${a} and ${s} calendars`);
	const c = ao(t, Zo(o), "datetime", [], "nanosecond", "hour"), d = re(n, b), h = re(i, b), u = ce("%Temporal.Duration%");
	let l;
	if ("date" !== Vt(c.largestUnit)) l = _r(Xr(d, h, c.roundingIncrement, c.smallestUnit, c.roundingMode), c.largestUnit);
	else {
		const t = re(n, $);
		if (!Zn(t, re(i, $))) throw new RangeError("When calculating difference between time zones, largestUnit must be 'hours' or smaller because day lengths can vary between time zones due to DST or time zone offset changes.");
		if (import_jsbi_cjs.default.equal(d, h)) return new u();
		l = _r(io(d, h, t, a, c.largestUnit, c.roundingIncrement, c.smallestUnit, c.roundingMode), "hour");
	}
	return "since" === t && (l = Sr(l)), l;
}
function fo({ hour: e, minute: t, second: n, millisecond: r, microsecond: o, nanosecond: i }, a) {
	let s = n, c = i;
	return s += a.sec, c += a.subsec, Yr(e, t, s, r, o, c);
}
function yo(e, t) {
	const n = t.addToEpochNs(e);
	return Fr(n), n;
}
function po(e, t, n, r, o = "constrain") {
	if (0 === Er(r.date)) return yo(e, r.time);
	const i = zn(t, e);
	return yo(An(t, xt(Sn(n, i.isoDate, r.date, o), i.time), "compatible"), r.time);
}
function go(e, t, n) {
	let r = sn(n);
	"subtract" === e && (r = Sr(r));
	const o = Gt(Jt(t), Jt(r));
	if (Kt(o)) throw new RangeError("For years, months, or weeks arithmetic, use date arithmetic relative to a starting point");
	const i = qr(t), a = qr(r);
	return _r(Jr({
		years: 0,
		months: 0,
		weeks: 0,
		days: 0
	}, i.time.add(a.time)), o);
}
function wo(e, t, n) {
	let r = sn(n);
	"subtract" === e && (r = Sr(r));
	const o = Jt(r);
	if ("date" === Vt(o)) throw new RangeError(`Duration field ${o} not supported by Temporal.Instant. Try Temporal.ZonedDateTime instead.`);
	const i = qr(r);
	return Cn(yo(re(t, b), i.time));
}
function vo(e, t, n, r) {
	const o = re(t, E);
	let i = sn(n);
	"subtract" === e && (i = Sr(i));
	const a = Wr(i), s = Lt(Zo(r));
	return pn(Sn(o, re(t, D), a, s), o);
}
function bo(e, t, n, r) {
	let o = sn(n);
	"subtract" === e && (o = Sr(o));
	const i = Lt(Zo(r)), a = re(t, E), s = qr(o), c = re(t, T), d = fo(c.time, s.time), h = Nt(s.date, d.deltaDays);
	return zr(h.years, h.months, h.weeks, h.days, 0, 0, 0, 0, 0, 0), wn(xt(Sn(a, c.isoDate, h, i), d), a);
}
function Do(e, t, n) {
	let r = sn(n);
	"subtract" === e && (r = Sr(r));
	const o = qr(r), { hour: i, minute: a, second: s, millisecond: c, microsecond: d, nanosecond: h } = fo(re(t, M), o.time);
	return Tn(jt(i, a, s, c, d, h, "reject"));
}
function To(e, t, n, r) {
	let o = sn(n);
	"subtract" === e && (o = Sr(o));
	const i = Lt(Zo(r)), a = Mr(o), s = re(t, E), c = en(s, re(t, D), "year-month");
	c.day = 1;
	let d = Ln(s, c, "constrain");
	if (a < 0) {
		const e = Sn(s, d, { months: 1 }, "constrain");
		d = Or(e.year, e.month, e.day - 1);
	}
	const h = Wr(o);
	return Lr(d), En(Pn(s, en(s, Sn(s, d, h, i), "year-month"), i), s);
}
function Mo(e, t, n, r) {
	let o = sn(n);
	"subtract" === e && (o = Sr(o));
	const i = Lt(Zo(r)), a = re(t, $), s = re(t, E), c = Ar(o);
	return $n(po(re(t, b), a, s, c, i), a, s);
}
function Eo(e, t, n) {
	const r = Math.trunc(e / t), o = e % t, i = e < 0 ? "negative" : "positive", a = Math.abs(r), s = a + 1, c = Bo(Math.abs(2 * o) - t), d = a % 2 == 0, h = ue(n, i), u = 0 === o ? a : le(a, s, c, d, h);
	return t * ("positive" === i ? u : -u);
}
function Io(o, i, a, s) {
	const c = at[a] * i;
	return function(o, i, a) {
		const s = m(o), c = m(i), d = import_jsbi_cjs.default.divide(s, c), h = import_jsbi_cjs.default.remainder(s, c), u = ue(a, "positive");
		let l, g;
		import_jsbi_cjs.default.lessThan(s, t) ? (l = import_jsbi_cjs.default.subtract(d, n), g = d) : (l = d, g = import_jsbi_cjs.default.add(d, n));
		const w = p(y(import_jsbi_cjs.default.multiply(h, r)), c) * (import_jsbi_cjs.default.lessThan(s, t) ? -1 : 1) + 0, v = import_jsbi_cjs.default.equal(h, t) ? d : le(l, g, w, f(l), u);
		return import_jsbi_cjs.default.multiply(v, c);
	}(o, import_jsbi_cjs.default.BigInt(c), s);
}
function Co(e, t, n, r) {
	Zr(e);
	const { year: o, month: i, day: a } = e.isoDate, s = Oo(e.time, t, n, r);
	return xt(Or(o, i, a + s.deltaDays), s);
}
function Oo({ hour: e, minute: t, second: n, millisecond: r, microsecond: o, nanosecond: i }, a, s, c) {
	let d;
	switch (s) {
		case "day":
		case "hour":
			d = 1e3 * (1e3 * (1e3 * (60 * (60 * e + t) + n) + r) + o) + i;
			break;
		case "minute":
			d = 1e3 * (1e3 * (1e3 * (60 * t + n) + r) + o) + i;
			break;
		case "second":
			d = 1e3 * (1e3 * (1e3 * n + r) + o) + i;
			break;
		case "millisecond":
			d = 1e3 * (1e3 * r + o) + i;
			break;
		case "microsecond":
			d = 1e3 * o + i;
			break;
		case "nanosecond": d = i;
	}
	const h = at[s], u = Eo(d, h * a, c) / h;
	switch (s) {
		case "day": return {
			deltaDays: u,
			hour: 0,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		};
		case "hour": return Yr(u, 0, 0, 0, 0, 0);
		case "minute": return Yr(e, u, 0, 0, 0, 0);
		case "second": return Yr(e, t, u, 0, 0, 0);
		case "millisecond": return Yr(e, t, n, u, 0, 0);
		case "microsecond": return Yr(e, t, n, r, u, 0);
		case "nanosecond": return Yr(e, t, n, r, o, u);
		default: throw new Error(`Invalid unit ${s}`);
	}
}
function $o(t, n, r, o) {
	const i = at[r];
	return t.round(import_jsbi_cjs.default.BigInt(i * n), o);
}
function Yo(t, n) {
	const r = at[n];
	return t.fdiv(import_jsbi_cjs.default.BigInt(r));
}
function Ro(e, t) {
	return e.year !== t.year ? Bo(e.year - t.year) : e.month !== t.month ? Bo(e.month - t.month) : e.day !== t.day ? Bo(e.day - t.day) : 0;
}
function So(e, t) {
	return e.hour !== t.hour ? Bo(e.hour - t.hour) : e.minute !== t.minute ? Bo(e.minute - t.minute) : e.second !== t.second ? Bo(e.second - t.second) : e.millisecond !== t.millisecond ? Bo(e.millisecond - t.millisecond) : e.microsecond !== t.microsecond ? Bo(e.microsecond - t.microsecond) : e.nanosecond !== t.nanosecond ? Bo(e.nanosecond - t.nanosecond) : 0;
}
function jo(e, t) {
	const n = Ro(e.isoDate, t.isoDate);
	return 0 !== n ? n : So(e.time, t.time);
}
function ko(e) {
	const t = Lo(e);
	return void 0 !== globalThis.BigInt ? globalThis.BigInt(t.toString(10)) : t;
}
function No(t, n) {
	const { quotient: o, remainder: i } = g(m(t), c);
	let a = import_jsbi_cjs.default.toNumber(o);
	return "floor" === n && import_jsbi_cjs.default.toNumber(i) < 0 && (a -= 1), "ceil" === n && import_jsbi_cjs.default.toNumber(i) > 0 && (a += 1), a;
}
function xo(t) {
	if (!Number.isInteger(t)) throw new RangeError("epoch milliseconds must be an integer");
	return import_jsbi_cjs.default.multiply(import_jsbi_cjs.default.BigInt(t), c);
}
function Lo(t) {
	let n = t;
	if ("object" == typeof t) {
		const e = t[Symbol.toPrimitive];
		e && "function" == typeof e && (n = e.call(t, "number"));
	}
	if ("number" == typeof n) throw new TypeError("cannot convert number to bigint");
	return "bigint" == typeof n ? import_jsbi_cjs.default.BigInt(n.toString(10)) : import_jsbi_cjs.default.BigInt(n);
}
const Po = (() => {
	let t = import_jsbi_cjs.default.BigInt(Date.now() % 1e6);
	return () => {
		const n = Date.now(), r = import_jsbi_cjs.default.BigInt(n), o = import_jsbi_cjs.default.add(xo(n), t);
		return t = import_jsbi_cjs.default.remainder(r, c), import_jsbi_cjs.default.greaterThan(o, Ne) ? Ne : import_jsbi_cjs.default.lessThan(o, xe) ? xe : o;
	};
})();
function Uo() {
	return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}
function Bo(e) {
	return e < 0 ? -1 : e > 0 ? 1 : e;
}
function Zo(e) {
	if (void 0 === e) return Object.create(null);
	if (Ae(e) && null !== e) return e;
	throw new TypeError("Options parameter must be an object, not " + (null === e ? "null" : typeof e));
}
function Fo(e, t) {
	const n = Object.create(null);
	return n[e] = t, n;
}
function Ho(e, t, n, r) {
	let o = e[t];
	if (void 0 !== o) {
		if (o = We(o), !n.includes(o)) throw new RangeError(`${t} must be one of ${n.join(", ")}, not ${o}`);
		return o;
	}
	if (r === qt) throw new RangeError(`${t} option is required`);
	return r;
}
function zo(e) {
	const t = Ao(e);
	if (!He.includes(Ao(t))) throw new RangeError(`invalid calendar identifier ${t}`);
	switch (t) {
		case "ethiopic-amete-alem": return "ethioaa";
		case "islamicc": return "islamic-civil";
	}
	return t;
}
function Ao(e) {
	let t = "";
	for (let n = 0; n < e.length; n++) {
		const r = e.charCodeAt(n);
		t += r >= 65 && r <= 90 ? String.fromCharCode(r + 32) : String.fromCharCode(r);
	}
	return t;
}
function qo(e) {
	throw new TypeError(`Do not use built-in arithmetic operators with Temporal objects. When comparing, use ${"PlainMonthDay" === e ? "Temporal.PlainDate.compare(obj1.toPlainDate(year), obj2.toPlainDate(year))" : `Temporal.${e}.compare(obj1, obj2)`}, not obj1 > obj2. When coercing to strings, use \`\${obj}\` or String(obj), not '' + obj. When coercing to numbers, use properties or methods of the object, not \`+obj\`. When concatenating with strings, use \`\${str}\${obj}\` or str.concat(obj), not str + obj. In React, coerce to a string before rendering a Temporal object.`);
}
const Wo = new RegExp(`^${be.source}$`);
const _o = new RegExp(`^${/([+-])([01][0-9]|2[0-3])(?::?([0-5][0-9])(?::?([0-5][0-9])(?:[.,](\d{1,9}))?)?)?/.source}$`);
function Jo(e, t, n, r = e(t), o = e(n)) {
	let i = t, a = n, s = r, c = o;
	for (; a - i > 1;) {
		let t = Math.trunc((i + a) / 2);
		const n = e(t);
		n === s ? (i = t, s = n) : n === c && (a = t, c = n);
	}
	return a;
}
function Go(e) {
	return [...e];
}
function Ko(e, t) {
	if ("gregory" !== e && "iso8601" !== e) return;
	const n = Xo[e];
	let r = t.year;
	const { dayOfWeek: o, dayOfYear: i, daysInYear: a } = n.isoToDate(t, {
		dayOfWeek: !0,
		dayOfYear: !0,
		daysInYear: !0
	}), s = n.getFirstDayOfWeek(), c = n.getMinimalDaysInFirstWeek();
	let d = (o + 7 - s) % 7, h = (o - i + 7001 - s) % 7, u = Math.floor((i - 1 + h) / 7);
	if (7 - h >= c && ++u, 0 == u) u = function(e, t, n, r) {
		let o = (r - e - n + 1) % 7;
		o < 0 && (o += 7);
		let i = Math.floor((n + o - 1) / 7);
		return 7 - o >= t && ++i, i;
	}(s, c, i + n.isoToDate(n.dateAdd(t, { years: -1 }, "constrain"), { daysInYear: !0 }).daysInYear, o), r--;
	else if (i >= a - 5) {
		let e = (d + a - i) % 7;
		e < 0 && (e += 7), 6 - e >= c && i + 7 - d > a && (u = 1, r++);
	}
	return {
		week: u,
		year: r
	};
}
function Vo(e, t, n, r, o) {
	if (t !== o.year) {
		if (e * (t - o.year) > 0) return !0;
	} else if (n !== o.month) {
		if (e * (n - o.month) > 0) return !0;
	} else if (r !== o.day && e * (r - o.day) > 0) return !0;
	return !1;
}
const Xo = {};
function Qo(e) {
	if (!e.startsWith("M")) throw new RangeError(`Invalid month code: ${e}.  Month codes must start with M.`);
	const t = +e.slice(1);
	if (Number.isNaN(t)) throw new RangeError(`Invalid month code: ${e}`);
	return t;
}
function ei(e, t = !1) {
	return `M${`${e}`.padStart(2, "0")}${t ? "L" : ""}`;
}
function ti(e, t = void 0, n = 12) {
	let { month: r, monthCode: o } = e;
	if (void 0 === o) {
		if (void 0 === r) throw new TypeError("Either month or monthCode are required");
		"reject" === t && Nr(r, 1, n), "constrain" === t && (r = jr(r, 1, n)), o = ei(r);
	} else {
		const e = Qo(o);
		if (o !== ei(e)) throw new RangeError(`Invalid month code: ${o}`);
		if (void 0 !== r && r !== e) throw new RangeError(`monthCode ${o} and month ${r} must match if both are present`);
		if (r = e, r < 1 || r > n) throw new RangeError(`Invalid monthCode: ${o}`);
	}
	return {
		...e,
		month: r,
		monthCode: o
	};
}
Xo.iso8601 = {
	resolveFields(e, t) {
		if (("date" === t || "year-month" === t) && void 0 === e.year) throw new TypeError("year is required");
		if (("date" === t || "month-day" === t) && void 0 === e.day) throw new TypeError("day is required");
		Object.assign(e, ti(e));
	},
	dateToISO: (e, t) => St(e.year, e.month, e.day, t),
	monthDayToISOReferenceDate(e, t) {
		const { month: n, day: r } = St(e.year ?? 1972, e.month, e.day, t);
		return {
			month: n,
			day: r,
			year: 1972
		};
	},
	extraFields: () => [],
	fieldKeysToIgnore(e) {
		const t = /* @__PURE__ */ new Set();
		for (let n = 0; n < e.length; n++) {
			const r = e[n];
			t.add(r), "month" === r ? t.add("monthCode") : "monthCode" === r && t.add("month");
		}
		return Go(t);
	},
	dateAdd(e, { years: t = 0, months: n = 0, weeks: r = 0, days: o = 0 }, i) {
		let { year: a, month: s, day: c } = e;
		return a += t, s += n, {year: a, month: s} = Cr(a, s), {year: a, month: s, day: c} = St(a, s, c, i), c += o + 7 * r, Or(a, s, c);
	},
	dateUntil(e, t, n) {
		const r = -Ro(e, t);
		if (0 === r) return {
			years: 0,
			months: 0,
			weeks: 0,
			days: 0
		};
		let o, i = 0, a = 0;
		if ("year" === n || "month" === n) {
			let s = t.year - e.year;
			for (0 !== s && (s -= r); !Vo(r, e.year + s, e.month, e.day, t);) i = s, s += r;
			let c = r;
			for (o = Cr(e.year + i, e.month + c); !Vo(r, o.year, o.month, e.day, t);) a = c, c += r, o = Cr(o.year, o.month + r);
			"month" === n && (a += 12 * i, i = 0);
		}
		o = Cr(e.year + i, e.month + a);
		const s = kr(o.year, o.month, e.day);
		let c = 0, d = Gr(t.year, t.month - 1, t.day) - Gr(s.year, s.month - 1, s.day);
		return "week" === n && (c = Math.trunc(d / 7), d %= 7), {
			years: i,
			months: a,
			weeks: c,
			days: d
		};
	},
	isoToDate({ year: e, month: t, day: n }, r) {
		const o = {
			era: void 0,
			eraYear: void 0,
			year: e,
			month: t,
			day: n,
			daysInWeek: 7,
			monthsInYear: 12
		};
		if (r.monthCode && (o.monthCode = ei(t)), r.dayOfWeek) {
			const r = t + (t < 3 ? 10 : -2), i = e - (t < 3 ? 1 : 0), a = Math.floor(i / 100), s = i - 100 * a, c = (n + Math.floor(2.6 * r - .2) + (s + Math.floor(s / 4)) + (Math.floor(a / 4) - 2 * a)) % 7;
			o.dayOfWeek = c + (c <= 0 ? 7 : 0);
		}
		if (r.dayOfYear) {
			let r = n;
			for (let n = t - 1; n > 0; n--) r += Tr(e, n);
			o.dayOfYear = r;
		}
		return r.weekOfYear && (o.weekOfYear = Ko("iso8601", {
			year: e,
			month: t,
			day: n
		})), r.daysInMonth && (o.daysInMonth = Tr(e, t)), (r.daysInYear || r.inLeapYear) && (o.inLeapYear = Dr(e), o.daysInYear = o.inLeapYear ? 366 : 365), o;
	},
	getFirstDayOfWeek: () => 1,
	getMinimalDaysInFirstWeek: () => 4
};
var OneObjectCache = class OneObjectCache {
	constructor(e) {
		if (this.map = /* @__PURE__ */ new Map(), this.calls = 0, this.hits = 0, this.misses = 0, void 0 !== e) {
			let t = 0;
			for (const n of e.map.entries()) {
				if (++t > OneObjectCache.MAX_CACHE_ENTRIES) break;
				this.map.set(...n);
			}
		}
	}
	get(e) {
		const t = this.map.get(e);
		return t && (this.hits++, this.report()), this.calls++, t;
	}
	set(e, t) {
		this.map.set(e, t), this.misses++, this.report();
	}
	report() {}
	setObject(e) {
		if (OneObjectCache.objectMap.get(e)) throw new RangeError("object already cached");
		OneObjectCache.objectMap.set(e, this), this.report();
	}
	static getCacheForObject(e) {
		let t = OneObjectCache.objectMap.get(e);
		return t || (t = new OneObjectCache(), OneObjectCache.objectMap.set(e, t)), t;
	}
};
function ni({ isoYear: e, isoMonth: t, isoDay: n }) {
	return `${Jn(e)}-${Gn(t)}-${Gn(n)}T00:00Z`;
}
function ri(e, t) {
	return {
		years: e.year - t.year,
		months: e.month - t.month,
		days: e.day - t.day
	};
}
OneObjectCache.objectMap = /* @__PURE__ */ new WeakMap(), OneObjectCache.MAX_CACHE_ENTRIES = 1e3;
var HelperBase = class {
	constructor() {
		this.eras = [], this.hasEra = !1, this.erasBeginMidYear = !1;
	}
	getFormatter() {
		return void 0 === this.formatter && (this.formatter = new Intl.DateTimeFormat(`en-US-u-ca-${this.id}`, {
			day: "numeric",
			month: "numeric",
			year: "numeric",
			era: "short",
			timeZone: "UTC"
		})), this.formatter;
	}
	getCalendarParts(e) {
		let t = this.getFormatter(), n = new Date(e);
		if ("-271821-04-19T00:00Z" === e) {
			const e = t.resolvedOptions();
			t = new Intl.DateTimeFormat(e.locale, {
				...e,
				timeZone: "Etc/GMT+1"
			}), n = /* @__PURE__ */ new Date("-271821-04-20T00:00Z");
		}
		try {
			return t.formatToParts(n);
		} catch (t) {
			throw new RangeError(`Invalid ISO date: ${e}`);
		}
	}
	isoToCalendarDate(e, t) {
		const { year: n, month: r, day: o } = e, i = JSON.stringify({
			func: "isoToCalendarDate",
			isoYear: n,
			isoMonth: r,
			isoDay: o,
			id: this.id
		}), a = t.get(i);
		if (a) return a;
		const s = ni({
			isoYear: n,
			isoMonth: r,
			isoDay: o
		}), c = this.getCalendarParts(s), d = {};
		for (let e = 0; e < c.length; e++) {
			const { type: t, value: n } = c[e];
			if ("year" !== t && "relatedYear" !== t || (this.hasEra ? d.eraYear = +n : d.year = +n), "month" === t) {
				const e = /^([0-9]*)(.*?)$/.exec(n);
				if (!e || 3 != e.length || !e[1] && !e[2]) throw new RangeError(`Unexpected month: ${n}`);
				if (d.month = e[1] ? +e[1] : 1, d.month < 1) throw new RangeError(`Invalid month ${n} from ${s}[u-ca-${this.id}] (probably due to https://bugs.chromium.org/p/v8/issues/detail?id=10527)`);
				if (d.month > 13) throw new RangeError(`Invalid month ${n} from ${s}[u-ca-${this.id}] (probably due to https://bugs.chromium.org/p/v8/issues/detail?id=10529)`);
				e[2] && (d.monthExtra = e[2]);
			}
			"day" === t && (d.day = +n), this.hasEra && "era" === t && null != n && "" !== n && (d.era = n.split(" (")[0].normalize("NFD").replace(/[^-0-9 \p{L}]/gu, "").replace(/ /g, "-").toLowerCase());
		}
		if (this.hasEra && void 0 === d.eraYear) throw new RangeError(`Intl.DateTimeFormat.formatToParts lacks relatedYear in ${this.id} calendar. Try Node 14+ or modern browsers.`);
		if (this.hasEra) {
			const e = this.eras.find(((e) => d.era === e.genericName));
			e && (d.era = e.code);
		}
		if (this.reviseIntlEra) {
			const { era: t, eraYear: n } = this.reviseIntlEra(d, e);
			d.era = t, d.eraYear = n;
		}
		this.checkIcuBugs && this.checkIcuBugs(e);
		const h = this.adjustCalendarDate(d, t, "constrain", !0);
		if (void 0 === h.year) throw new RangeError(`Missing year converting ${JSON.stringify(e)}`);
		if (void 0 === h.month) throw new RangeError(`Missing month converting ${JSON.stringify(e)}`);
		if (void 0 === h.day) throw new RangeError(`Missing day converting ${JSON.stringify(e)}`);
		return t.set(i, h), ["constrain", "reject"].forEach(((n) => {
			const r = JSON.stringify({
				func: "calendarToIsoDate",
				year: h.year,
				month: h.month,
				day: h.day,
				overflow: n,
				id: this.id
			});
			t.set(r, e);
		})), h;
	}
	validateCalendarDate(e) {
		const { month: t, year: n, day: r, eraYear: o, monthCode: i, monthExtra: a } = e;
		if (void 0 !== a) throw new RangeError("Unexpected `monthExtra` value");
		if (void 0 === n && void 0 === o) throw new TypeError("year or eraYear is required");
		if (void 0 === t && void 0 === i) throw new TypeError("month or monthCode is required");
		if (void 0 === r) throw new RangeError("Missing day");
		if (void 0 !== i) {
			if ("string" != typeof i) throw new RangeError("monthCode must be a string, not " + typeof i);
			if (!/^M([01]?\d)(L?)$/.test(i)) throw new RangeError(`Invalid monthCode: ${i}`);
		}
		if (this.hasEra && void 0 === e.era != (void 0 === e.eraYear)) throw new TypeError("properties era and eraYear must be provided together");
	}
	adjustCalendarDate(e, t = void 0, n = "constrain", r = !1) {
		if ("lunisolar" === this.calendarType) throw new RangeError("Override required for lunisolar calendars");
		let o = e;
		this.validateCalendarDate(o);
		const i = this.monthsInYear(o, t);
		let { month: a, monthCode: s } = o;
		return {month: a, monthCode: s} = ti(o, n, i), {
			...o,
			month: a,
			monthCode: s
		};
	}
	regulateMonthDayNaive(e, t, n) {
		const r = this.monthsInYear(e, n);
		let { month: o, day: i } = e;
		return "reject" === t ? (Nr(o, 1, r), Nr(i, 1, this.maximumMonthLength(e))) : (o = jr(o, 1, r), i = jr(i, 1, this.maximumMonthLength({
			...e,
			month: o
		}))), {
			...e,
			month: o,
			day: i
		};
	}
	calendarToIsoDate(e, t = "constrain", n) {
		const r = e;
		let o = this.adjustCalendarDate(e, n, t, !1);
		o = this.regulateMonthDayNaive(o, t, n);
		const { year: i, month: a, day: s } = o, c = JSON.stringify({
			func: "calendarToIsoDate",
			year: i,
			month: a,
			day: s,
			overflow: t,
			id: this.id
		});
		let d, h = n.get(c);
		if (h) return h;
		if (void 0 !== r.year && void 0 !== r.month && void 0 !== r.day && (r.year !== o.year || r.month !== o.month || r.day !== o.day) && (d = JSON.stringify({
			func: "calendarToIsoDate",
			year: r.year,
			month: r.month,
			day: r.day,
			overflow: t,
			id: this.id
		}), h = n.get(d), h)) return h;
		let u = this.estimateIsoDate({
			year: i,
			month: a,
			day: s
		});
		const l = (e) => {
			let r = this.addDaysIso(u, e);
			if (o.day > this.minimumMonthLength(o)) {
				let e = this.isoToCalendarDate(r, n);
				for (; e.month !== a || e.year !== i;) {
					if ("reject" === t) throw new RangeError(`day ${s} does not exist in month ${a} of year ${i}`);
					r = this.addDaysIso(r, -1), e = this.isoToCalendarDate(r, n);
				}
			}
			return r;
		};
		let m = 0, f = this.isoToCalendarDate(u, n), y = ri(o, f);
		if (0 !== y.years || 0 !== y.months || 0 !== y.days) {
			const e = 365 * y.years + 30 * y.months + y.days;
			u = this.addDaysIso(u, e), f = this.isoToCalendarDate(u, n), y = ri(o, f), 0 === y.years && 0 === y.months ? u = l(y.days) : m = this.compareCalendarDates(o, f);
		}
		let p = 8;
		for (; m;) {
			u = this.addDaysIso(u, m * p);
			const e = f;
			f = this.isoToCalendarDate(u, n);
			const i = m;
			if (m = this.compareCalendarDates(o, f), m) {
				if (y = ri(o, f), 0 === y.years && 0 === y.months) u = l(y.days), m = 0;
				else if (i && m !== i) if (p > 1) p /= 2;
				else {
					if ("reject" === t) throw new RangeError(`Can't find ISO date from calendar date: ${JSON.stringify({ ...r })}`);
					this.compareCalendarDates(f, e) > 0 && (u = this.addDaysIso(u, -1)), m = 0;
				}
			}
		}
		if (n.set(c, u), d && n.set(d, u), void 0 === o.year || void 0 === o.month || void 0 === o.day || void 0 === o.monthCode || this.hasEra && (void 0 === o.era || void 0 === o.eraYear)) throw new RangeError("Unexpected missing property");
		return u;
	}
	compareCalendarDates(e, t) {
		return e.year !== t.year ? Bo(e.year - t.year) : e.month !== t.month ? Bo(e.month - t.month) : e.day !== t.day ? Bo(e.day - t.day) : 0;
	}
	regulateDate(e, t = "constrain", n) {
		const r = this.calendarToIsoDate(e, t, n);
		return this.isoToCalendarDate(r, n);
	}
	addDaysIso(e, t) {
		return Or(e.year, e.month, e.day + t);
	}
	addDaysCalendar(e, t, n) {
		const r = this.calendarToIsoDate(e, "constrain", n), o = this.addDaysIso(r, t);
		return this.isoToCalendarDate(o, n);
	}
	addMonthsCalendar(e, t, n, r) {
		let o = e;
		const { day: i } = o;
		for (let e = 0, n = Math.abs(t); e < n; e++) {
			const { month: e } = o, n = o, a = t < 0 ? -Math.max(i, this.daysInPreviousMonth(o, r)) : this.daysInMonth(o, r), s = this.calendarToIsoDate(o, "constrain", r);
			let c = this.addDaysIso(s, a);
			if (o = this.isoToCalendarDate(c, r), t > 0) {
				const t = this.monthsInYear(n, r);
				for (; o.month - 1 != e % t;) c = this.addDaysIso(c, -1), o = this.isoToCalendarDate(c, r);
			}
			o.day !== i && (o = this.regulateDate({
				...o,
				day: i
			}, "constrain", r));
		}
		if ("reject" === n && o.day !== i) throw new RangeError(`Day ${i} does not exist in resulting calendar month`);
		return o;
	}
	addCalendar(e, { years: t = 0, months: n = 0, weeks: r = 0, days: o = 0 }, i, a) {
		const { year: s, day: c, monthCode: d } = e, h = this.adjustCalendarDate({
			year: s + t,
			monthCode: d,
			day: c
		}, a), u = this.addMonthsCalendar(h, n, i, a), l = o + 7 * r;
		return this.addDaysCalendar(u, l, a);
	}
	untilCalendar(e, t, n, r) {
		let o = 0, i = 0, a = 0, s = 0;
		switch (n) {
			case "day":
				o = this.calendarDaysUntil(e, t, r);
				break;
			case "week": {
				const n = this.calendarDaysUntil(e, t, r);
				o = n % 7, i = (n - o) / 7;
				break;
			}
			case "month":
			case "year": {
				const i = this.compareCalendarDates(t, e);
				if (!i) return {
					years: 0,
					months: 0,
					weeks: 0,
					days: 0
				};
				const c = t.year - e.year, d = t.day - e.day;
				if ("year" === n && c) {
					let n = 0;
					t.monthCode > e.monthCode && (n = 1), t.monthCode < e.monthCode && (n = -1), n || (n = Math.sign(d)), s = n * i < 0 ? c - i : c;
				}
				let h, u = s ? this.addCalendar(e, { years: s }, "constrain", r) : e;
				do
					a += i, h = u, u = this.addMonthsCalendar(h, i, "constrain", r), u.day !== e.day && (u = this.regulateDate({
						...u,
						day: e.day
					}, "constrain", r));
				while (this.compareCalendarDates(t, u) * i >= 0);
				a -= i, o = this.calendarDaysUntil(h, t, r);
				break;
			}
		}
		return {
			years: s,
			months: a,
			weeks: i,
			days: o
		};
	}
	daysInMonth(e, t) {
		const { day: n } = e, r = this.maximumMonthLength(e), o = this.minimumMonthLength(e);
		if (o === r) return o;
		const i = n <= r - o ? r : o, a = this.calendarToIsoDate(e, "constrain", t), s = this.addDaysIso(a, i), c = this.isoToCalendarDate(s, t), d = this.addDaysIso(s, -c.day);
		return this.isoToCalendarDate(d, t).day;
	}
	daysInPreviousMonth(e, t) {
		const { day: n, month: r, year: o } = e;
		let i = {
			year: r > 1 ? o : o - 1,
			month: r,
			day: 1
		};
		const a = r > 1 ? r - 1 : this.monthsInYear(i, t);
		i = {
			...i,
			month: a
		};
		const s = this.minimumMonthLength(i), c = this.maximumMonthLength(i);
		if (s === c) return c;
		const d = this.calendarToIsoDate(e, "constrain", t), h = this.addDaysIso(d, -n);
		return this.isoToCalendarDate(h, t).day;
	}
	startOfCalendarYear(e) {
		return {
			year: e.year,
			month: 1,
			monthCode: "M01",
			day: 1
		};
	}
	startOfCalendarMonth(e) {
		return {
			year: e.year,
			month: e.month,
			day: 1
		};
	}
	calendarDaysUntil(e, t, n) {
		const r = this.calendarToIsoDate(e, "constrain", n), o = this.calendarToIsoDate(t, "constrain", n);
		return Gr(o.year, o.month - 1, o.day) - Gr(r.year, r.month - 1, r.day);
	}
	monthDaySearchStartYear(e, t) {
		return 1972;
	}
	monthDayFromFields(e, t, n) {
		let r, o, i, a, s, { era: c, eraYear: d, year: h, month: u, monthCode: l, day: m } = e;
		if (void 0 !== u && void 0 === h && (!this.hasEra || void 0 === c || void 0 === d)) throw new TypeError("when month is present, year (or era and eraYear) are required");
		(void 0 === l || void 0 !== h || this.hasEra && void 0 !== d) && ({monthCode: l, day: m} = this.isoToCalendarDate(this.calendarToIsoDate(e, t, n), n));
		const f = {
			year: this.monthDaySearchStartYear(l, m),
			month: 12,
			day: 31
		}, y = this.isoToCalendarDate(f, n), p = y.monthCode > l || y.monthCode === l && y.day >= m ? y.year : y.year - 1;
		for (let e = 0; e < 20; e++) {
			const c = this.adjustCalendarDate({
				day: m,
				monthCode: l,
				year: p - e
			}, n), d = this.calendarToIsoDate(c, "constrain", n), h = this.isoToCalendarDate(d, n);
			if ({year: r, month: o, day: i} = d, h.monthCode === l && h.day === m) return {
				month: o,
				day: i,
				year: r
			};
			if ("constrain" === t) {
				const e = this.maxLengthOfMonthCodeInAnyYear(h.monthCode);
				if (h.monthCode === l && h.day === e && m > e) return {
					month: o,
					day: i,
					year: r
				};
				(void 0 === a || h.monthCode === a.monthCode && h.day > a.day) && (a = h, s = d);
			}
		}
		if ("constrain" === t && void 0 !== s) return s;
		throw new RangeError(`No recent ${this.id} year with monthCode ${l} and day ${m}`);
	}
	getFirstDayOfWeek() {}
	getMinimalDaysInFirstWeek() {}
};
var HebrewHelper = class extends HelperBase {
	constructor() {
		super(...arguments), this.id = "hebrew", this.calendarType = "lunisolar", this.months = {
			Tishri: {
				leap: 1,
				regular: 1,
				monthCode: "M01",
				days: 30
			},
			Heshvan: {
				leap: 2,
				regular: 2,
				monthCode: "M02",
				days: {
					min: 29,
					max: 30
				}
			},
			Kislev: {
				leap: 3,
				regular: 3,
				monthCode: "M03",
				days: {
					min: 29,
					max: 30
				}
			},
			Tevet: {
				leap: 4,
				regular: 4,
				monthCode: "M04",
				days: 29
			},
			Shevat: {
				leap: 5,
				regular: 5,
				monthCode: "M05",
				days: 30
			},
			Adar: {
				leap: void 0,
				regular: 6,
				monthCode: "M06",
				days: 29
			},
			"Adar I": {
				leap: 6,
				regular: void 0,
				monthCode: "M05L",
				days: 30
			},
			"Adar II": {
				leap: 7,
				regular: void 0,
				monthCode: "M06",
				days: 29
			},
			Nisan: {
				leap: 8,
				regular: 7,
				monthCode: "M07",
				days: 30
			},
			Iyar: {
				leap: 9,
				regular: 8,
				monthCode: "M08",
				days: 29
			},
			Sivan: {
				leap: 10,
				regular: 9,
				monthCode: "M09",
				days: 30
			},
			Tamuz: {
				leap: 11,
				regular: 10,
				monthCode: "M10",
				days: 29
			},
			Av: {
				leap: 12,
				regular: 11,
				monthCode: "M11",
				days: 30
			},
			Elul: {
				leap: 13,
				regular: 12,
				monthCode: "M12",
				days: 29
			}
		};
	}
	inLeapYear(e) {
		const { year: t } = e;
		return (7 * t + 1) % 19 < 7;
	}
	monthsInYear(e) {
		return this.inLeapYear(e) ? 13 : 12;
	}
	minimumMonthLength(e) {
		return this.minMaxMonthLength(e, "min");
	}
	maximumMonthLength(e) {
		return this.minMaxMonthLength(e, "max");
	}
	minMaxMonthLength(e, t) {
		const { month: n, year: r } = e, o = this.getMonthCode(r, n), i = Object.entries(this.months).find(((e) => e[1].monthCode === o));
		if (void 0 === i) throw new RangeError(`unmatched Hebrew month: ${n}`);
		const a = i[1].days;
		return "number" == typeof a ? a : a[t];
	}
	maxLengthOfMonthCodeInAnyYear(e) {
		return [
			"M04",
			"M06",
			"M08",
			"M10",
			"M12"
		].includes(e) ? 29 : 30;
	}
	estimateIsoDate(e) {
		const { year: t } = e;
		return {
			year: t - 3760,
			month: 1,
			day: 1
		};
	}
	getMonthCode(e, t) {
		return this.inLeapYear({ year: e }) ? 6 === t ? ei(5, !0) : ei(t < 6 ? t : t - 1) : ei(t);
	}
	adjustCalendarDate(e, t, n = "constrain", r = !1) {
		let { year: o, month: i, monthCode: a, day: s, monthExtra: c } = e;
		if (void 0 === o) throw new TypeError("Missing property: year");
		if (r) {
			if (c) {
				const e = this.months[c];
				if (!e) throw new RangeError(`Unrecognized month from formatToParts: ${c}`);
				i = this.inLeapYear({ year: o }) ? e.leap : e.regular;
			}
			return a = this.getMonthCode(o, i), {
				year: o,
				month: i,
				day: s,
				monthCode: a
			};
		}
		if (this.validateCalendarDate(e), void 0 === i) if (a.endsWith("L")) {
			if ("M05L" !== a) throw new RangeError(`Hebrew leap month must have monthCode M05L, not ${a}`);
			if (i = 6, !this.inLeapYear({ year: o })) {
				if ("reject" === n) throw new RangeError(`Hebrew monthCode M05L is invalid in year ${o} which is not a leap year`);
				i = 6, a = "M06";
			}
		} else {
			i = Qo(a), this.inLeapYear({ year: o }) && i >= 6 && i++;
			const e = this.monthsInYear({ year: o });
			if (i < 1 || i > e) throw new RangeError(`Invalid monthCode: ${a}`);
		}
		else if ("reject" === n ? (Nr(i, 1, this.monthsInYear({ year: o })), Nr(s, 1, this.maximumMonthLength({
			year: o,
			month: i
		}))) : (i = jr(i, 1, this.monthsInYear({ year: o })), s = jr(s, 1, this.maximumMonthLength({
			year: o,
			month: i
		}))), void 0 === a) a = this.getMonthCode(o, i);
		else if (this.getMonthCode(o, i) !== a) throw new RangeError(`monthCode ${a} doesn't correspond to month ${i} in Hebrew year ${o}`);
		return {
			...e,
			day: s,
			month: i,
			monthCode: a,
			year: o
		};
	}
};
var IslamicBaseHelper = class extends HelperBase {
	constructor() {
		super(...arguments), this.calendarType = "lunar", this.DAYS_PER_ISLAMIC_YEAR = 354 + 11 / 30, this.DAYS_PER_ISO_YEAR = 365.2425;
	}
	inLeapYear(e, t) {
		const n = {
			year: e.year,
			month: 1,
			monthCode: "M01",
			day: 1
		}, r = {
			year: e.year + 1,
			month: 1,
			monthCode: "M01",
			day: 1
		};
		return 355 === this.calendarDaysUntil(n, r, t);
	}
	monthsInYear() {
		return 12;
	}
	minimumMonthLength() {
		return 29;
	}
	maximumMonthLength() {
		return 30;
	}
	maxLengthOfMonthCodeInAnyYear() {
		return 30;
	}
	estimateIsoDate(e) {
		const { year: t } = this.adjustCalendarDate(e);
		return {
			year: Math.floor(t * this.DAYS_PER_ISLAMIC_YEAR / this.DAYS_PER_ISO_YEAR) + 622,
			month: 1,
			day: 1
		};
	}
};
var IslamicHelper = class extends IslamicBaseHelper {
	constructor() {
		super(...arguments), this.id = "islamic";
	}
};
var IslamicUmalquraHelper = class extends IslamicBaseHelper {
	constructor() {
		super(...arguments), this.id = "islamic-umalqura";
	}
};
var IslamicTblaHelper = class extends IslamicBaseHelper {
	constructor() {
		super(...arguments), this.id = "islamic-tbla";
	}
};
var IslamicCivilHelper = class extends IslamicBaseHelper {
	constructor() {
		super(...arguments), this.id = "islamic-civil";
	}
};
var IslamicRgsaHelper = class extends IslamicBaseHelper {
	constructor() {
		super(...arguments), this.id = "islamic-rgsa";
	}
};
var IslamicCcHelper = class extends IslamicBaseHelper {
	constructor() {
		super(...arguments), this.id = "islamicc";
	}
};
var PersianHelper = class extends HelperBase {
	constructor() {
		super(...arguments), this.id = "persian", this.calendarType = "solar";
	}
	inLeapYear(e, t) {
		return 30 === this.daysInMonth({
			year: e.year,
			month: 12,
			day: 1
		}, t);
	}
	monthsInYear() {
		return 12;
	}
	minimumMonthLength(e) {
		const { month: t } = e;
		return 12 === t ? 29 : t <= 6 ? 31 : 30;
	}
	maximumMonthLength(e) {
		const { month: t } = e;
		return 12 === t ? 30 : t <= 6 ? 31 : 30;
	}
	maxLengthOfMonthCodeInAnyYear(e) {
		return Qo(e) <= 6 ? 31 : 30;
	}
	estimateIsoDate(e) {
		const { year: t } = this.adjustCalendarDate(e);
		return {
			year: t + 621,
			month: 1,
			day: 1
		};
	}
};
var IndianHelper = class extends HelperBase {
	constructor() {
		super(...arguments), this.id = "indian", this.calendarType = "solar", this.months = {
			1: {
				length: 30,
				month: 3,
				day: 22,
				leap: {
					length: 31,
					month: 3,
					day: 21
				}
			},
			2: {
				length: 31,
				month: 4,
				day: 21
			},
			3: {
				length: 31,
				month: 5,
				day: 22
			},
			4: {
				length: 31,
				month: 6,
				day: 22
			},
			5: {
				length: 31,
				month: 7,
				day: 23
			},
			6: {
				length: 31,
				month: 8,
				day: 23
			},
			7: {
				length: 30,
				month: 9,
				day: 23
			},
			8: {
				length: 30,
				month: 10,
				day: 23
			},
			9: {
				length: 30,
				month: 11,
				day: 22
			},
			10: {
				length: 30,
				month: 12,
				day: 22
			},
			11: {
				length: 30,
				month: 1,
				nextYear: !0,
				day: 21
			},
			12: {
				length: 30,
				month: 2,
				nextYear: !0,
				day: 20
			}
		}, this.vulnerableToBceBug = "10/11/-79 Saka" !== (/* @__PURE__ */ new Date("0000-01-01T00:00Z")).toLocaleDateString("en-US-u-ca-indian", { timeZone: "UTC" });
	}
	inLeapYear(e) {
		return oi(e.year + 78);
	}
	monthsInYear() {
		return 12;
	}
	minimumMonthLength(e) {
		return this.getMonthInfo(e).length;
	}
	maximumMonthLength(e) {
		return this.getMonthInfo(e).length;
	}
	maxLengthOfMonthCodeInAnyYear(e) {
		const t = Qo(e);
		let n = this.months[t];
		return n = n.leap ?? n, n.length;
	}
	getMonthInfo(e) {
		const { month: t } = e;
		let n = this.months[t];
		if (void 0 === n) throw new RangeError(`Invalid month: ${t}`);
		return this.inLeapYear(e) && n.leap && (n = n.leap), n;
	}
	estimateIsoDate(e) {
		const t = this.adjustCalendarDate(e), n = this.getMonthInfo(t);
		return Or(t.year + 78 + (n.nextYear ? 1 : 0), n.month, n.day + t.day - 1);
	}
	checkIcuBugs(e) {
		if (this.vulnerableToBceBug && e.year < 1) throw new RangeError(`calendar '${this.id}' is broken for ISO dates before 0001-01-01 (see https://bugs.chromium.org/p/v8/issues/detail?id=10529)`);
	}
};
function oi(e) {
	return e % 4 == 0 && (e % 100 != 0 || e % 400 == 0);
}
var GregorianBaseHelperFixedEpoch = class extends HelperBase {
	constructor(e, t) {
		super(), this.calendarType = "solar", this.id = e, this.isoEpoch = t;
	}
	inLeapYear(e) {
		const { year: t } = this.estimateIsoDate({
			month: 1,
			day: 1,
			year: e.year
		});
		return oi(t);
	}
	monthsInYear() {
		return 12;
	}
	minimumMonthLength(e) {
		const { month: t } = e;
		return 2 === t ? this.inLeapYear(e) ? 29 : 28 : [
			4,
			6,
			9,
			11
		].indexOf(t) >= 0 ? 30 : 31;
	}
	maximumMonthLength(e) {
		return this.minimumMonthLength(e);
	}
	maxLengthOfMonthCodeInAnyYear(e) {
		return [
			31,
			29,
			31,
			30,
			31,
			30,
			31,
			31,
			30,
			31,
			30,
			31
		][Qo(e) - 1];
	}
	estimateIsoDate(e) {
		const t = this.adjustCalendarDate(e);
		return St(t.year + this.isoEpoch.year, t.month + this.isoEpoch.month, t.day + this.isoEpoch.day, "constrain");
	}
};
var GregorianBaseHelper = class extends HelperBase {
	constructor(e, t) {
		super(), this.hasEra = !0, this.calendarType = "solar", this.id = e;
		const { eras: n, anchorEra: r } = function(e) {
			let t, n = e;
			if (0 === n.length) throw new RangeError("Invalid era data: eras are required");
			if (1 === n.length && n[0].reverseOf) throw new RangeError("Invalid era data: anchor era cannot count years backwards");
			if (1 === n.length && !n[0].code) throw new RangeError("Invalid era data: at least one named era is required");
			if (n.filter(((e) => null != e.reverseOf)).length > 1) throw new RangeError("Invalid era data: only one era can count years backwards");
			n.forEach(((e) => {
				if (e.isAnchor || !e.anchorEpoch && !e.reverseOf) {
					if (t) throw new RangeError("Invalid era data: cannot have multiple anchor eras");
					t = e, e.anchorEpoch = { year: e.hasYearZero ? 0 : 1 };
				} else if (!e.code) throw new RangeError("If era name is blank, it must be the anchor era");
			})), n = n.filter(((e) => e.code)), n.forEach(((e) => {
				const { reverseOf: t } = e;
				if (t) {
					const r = n.find(((e) => e.code === t));
					if (void 0 === r) throw new RangeError(`Invalid era data: unmatched reverseOf era: ${t}`);
					e.reverseOf = r, e.anchorEpoch = r.anchorEpoch, e.isoEpoch = r.isoEpoch;
				}
				void 0 === e.anchorEpoch.month && (e.anchorEpoch.month = 1), void 0 === e.anchorEpoch.day && (e.anchorEpoch.day = 1);
			})), n.sort(((e, t) => {
				if (e.reverseOf) return 1;
				if (t.reverseOf) return -1;
				if (!e.isoEpoch || !t.isoEpoch) throw new RangeError("Invalid era data: missing ISO epoch");
				return t.isoEpoch.year - e.isoEpoch.year;
			}));
			const r = n[n.length - 1].reverseOf;
			if (r && r !== n[n.length - 2]) throw new RangeError("Invalid era data: invalid reverse-sign era");
			return n.forEach(((e, t) => {
				e.genericName = "era" + (n.length - 1 - t);
			})), {
				eras: n,
				anchorEra: t || n[0]
			};
		}(t);
		this.anchorEra = r, this.eras = n;
	}
	inLeapYear(e) {
		const { year: t } = this.estimateIsoDate({
			month: 1,
			day: 1,
			year: e.year
		});
		return oi(t);
	}
	monthsInYear() {
		return 12;
	}
	minimumMonthLength(e) {
		const { month: t } = e;
		return 2 === t ? this.inLeapYear(e) ? 29 : 28 : [
			4,
			6,
			9,
			11
		].indexOf(t) >= 0 ? 30 : 31;
	}
	maximumMonthLength(e) {
		return this.minimumMonthLength(e);
	}
	maxLengthOfMonthCodeInAnyYear(e) {
		return [
			31,
			29,
			31,
			30,
			31,
			30,
			31,
			31,
			30,
			31,
			30,
			31
		][Qo(e) - 1];
	}
	completeEraYear(e) {
		const t = (t, n, r) => {
			const o = e[t];
			if (null != o && o != n && !(r || []).includes(o)) {
				const e = r?.[0];
				throw new RangeError(`Input ${t} ${o} doesn't match calculated value ${e ? `${n} (also called ${e})` : n}`);
			}
		}, n = (t) => {
			let n;
			const r = {
				...e,
				year: t
			}, o = this.eras.find(((e, o) => {
				if (o === this.eras.length - 1) {
					if (e.reverseOf) {
						if (t > 0) throw new RangeError(`Signed year ${t} is invalid for era ${e.code}`);
						return n = e.anchorEpoch.year - t, !0;
					}
					return n = t - e.anchorEpoch.year + (e.hasYearZero ? 0 : 1), !0;
				}
				return this.compareCalendarDates(r, e.anchorEpoch) >= 0 && (n = t - e.anchorEpoch.year + (e.hasYearZero ? 0 : 1), !0);
			}));
			if (!o) throw new RangeError(`Year ${t} was not matched by any era`);
			return {
				eraYear: n,
				era: o.code,
				eraNames: o.names
			};
		};
		let { year: r, eraYear: o, era: i } = e;
		if (null != r) {
			const e = n(r);
			({eraYear: o, era: i} = e), t("era", i, e?.eraNames), t("eraYear", o);
		} else {
			if (null == o) throw new RangeError("Either year or eraYear and era are required");
			{
				if (void 0 === i) throw new RangeError("era and eraYear must be provided together");
				const e = this.eras.find((({ code: e, names: t = [] }) => e === i || t.includes(i)));
				if (!e) throw new RangeError(`Era ${i} (ISO year ${o}) was not matched by any era`);
				r = e.reverseOf ? e.anchorEpoch.year - o : o + e.anchorEpoch.year - (e.hasYearZero ? 0 : 1), t("year", r), {eraYear: o, era: i} = n(r);
			}
		}
		return {
			...e,
			year: r,
			eraYear: o,
			era: i
		};
	}
	adjustCalendarDate(e, t, n = "constrain") {
		let r = e;
		const { month: o, monthCode: i } = r;
		return void 0 === o && (r = {
			...r,
			month: Qo(i)
		}), this.validateCalendarDate(r), r = this.completeEraYear(r), super.adjustCalendarDate(r, t, n);
	}
	estimateIsoDate(e) {
		const { year: n, month: r, day: o } = this.adjustCalendarDate(e), { anchorEra: i } = this;
		return St(n + i.isoEpoch.year - (i.hasYearZero ? 0 : 1), r, o, "constrain");
	}
};
var SameMonthDayAsGregorianBaseHelper = class extends GregorianBaseHelper {
	constructor(e, t) {
		super(e, t);
	}
	isoToCalendarDate(e) {
		const { year: t, month: n, day: r } = e, o = ei(n), i = t - this.anchorEra.isoEpoch.year + 1;
		return this.completeEraYear({
			year: i,
			month: n,
			monthCode: o,
			day: r
		});
	}
};
const ii = {
	inLeapYear(e) {
		const { year: t } = e;
		return (t + 1) % 4 == 0;
	},
	monthsInYear: () => 13,
	minimumMonthLength(e) {
		const { month: t } = e;
		return 13 === t ? this.inLeapYear(e) ? 6 : 5 : 30;
	},
	maximumMonthLength(e) {
		return this.minimumMonthLength(e);
	},
	maxLengthOfMonthCodeInAnyYear: (e) => "M13" === e ? 6 : 30
};
var OrthodoxBaseHelperFixedEpoch = class extends GregorianBaseHelperFixedEpoch {
	constructor(e, t) {
		super(e, t), this.inLeapYear = ii.inLeapYear, this.monthsInYear = ii.monthsInYear, this.minimumMonthLength = ii.minimumMonthLength, this.maximumMonthLength = ii.maximumMonthLength, this.maxLengthOfMonthCodeInAnyYear = ii.maxLengthOfMonthCodeInAnyYear;
	}
};
var OrthodoxBaseHelper = class extends GregorianBaseHelper {
	constructor(e, t) {
		super(e, t), this.inLeapYear = ii.inLeapYear, this.monthsInYear = ii.monthsInYear, this.minimumMonthLength = ii.minimumMonthLength, this.maximumMonthLength = ii.maximumMonthLength, this.maxLengthOfMonthCodeInAnyYear = ii.maxLengthOfMonthCodeInAnyYear;
	}
};
var EthioaaHelper = class extends OrthodoxBaseHelperFixedEpoch {
	constructor() {
		super("ethioaa", {
			year: -5492,
			month: 7,
			day: 17
		});
	}
};
var CopticHelper = class extends OrthodoxBaseHelper {
	constructor() {
		super("coptic", [{
			code: "coptic",
			isoEpoch: {
				year: 284,
				month: 8,
				day: 29
			}
		}, {
			code: "coptic-inverse",
			reverseOf: "coptic"
		}]);
	}
};
var EthiopicHelper = class extends OrthodoxBaseHelper {
	constructor() {
		super("ethiopic", [{
			code: "ethioaa",
			names: ["ethiopic-amete-alem", "mundi"],
			isoEpoch: {
				year: -5492,
				month: 7,
				day: 17
			}
		}, {
			code: "ethiopic",
			names: ["incar"],
			isoEpoch: {
				year: 8,
				month: 8,
				day: 27
			},
			anchorEpoch: { year: 5501 }
		}]);
	}
};
var RocHelper = class extends SameMonthDayAsGregorianBaseHelper {
	constructor() {
		super("roc", [{
			code: "roc",
			names: ["minguo"],
			isoEpoch: {
				year: 1912,
				month: 1,
				day: 1
			}
		}, {
			code: "roc-inverse",
			names: ["before-roc"],
			reverseOf: "roc"
		}]);
	}
};
var BuddhistHelper = class extends GregorianBaseHelperFixedEpoch {
	constructor() {
		super("buddhist", {
			year: -543,
			month: 1,
			day: 1
		});
	}
};
var GregoryHelper = class extends SameMonthDayAsGregorianBaseHelper {
	constructor() {
		super("gregory", [{
			code: "gregory",
			names: ["ad", "ce"],
			isoEpoch: {
				year: 1,
				month: 1,
				day: 1
			}
		}, {
			code: "gregory-inverse",
			names: ["be", "bce"],
			reverseOf: "gregory"
		}]);
	}
	reviseIntlEra(e) {
		let { era: t, eraYear: n } = e;
		return "b" === t && (t = "gregory-inverse"), "a" === t && (t = "gregory"), {
			era: t,
			eraYear: n
		};
	}
	getFirstDayOfWeek() {
		return 1;
	}
	getMinimalDaysInFirstWeek() {
		return 1;
	}
};
var JapaneseHelper = class extends SameMonthDayAsGregorianBaseHelper {
	constructor() {
		super("japanese", [
			{
				code: "reiwa",
				isoEpoch: {
					year: 2019,
					month: 5,
					day: 1
				},
				anchorEpoch: {
					year: 2019,
					month: 5,
					day: 1
				}
			},
			{
				code: "heisei",
				isoEpoch: {
					year: 1989,
					month: 1,
					day: 8
				},
				anchorEpoch: {
					year: 1989,
					month: 1,
					day: 8
				}
			},
			{
				code: "showa",
				isoEpoch: {
					year: 1926,
					month: 12,
					day: 25
				},
				anchorEpoch: {
					year: 1926,
					month: 12,
					day: 25
				}
			},
			{
				code: "taisho",
				isoEpoch: {
					year: 1912,
					month: 7,
					day: 30
				},
				anchorEpoch: {
					year: 1912,
					month: 7,
					day: 30
				}
			},
			{
				code: "meiji",
				isoEpoch: {
					year: 1868,
					month: 9,
					day: 8
				},
				anchorEpoch: {
					year: 1868,
					month: 9,
					day: 8
				}
			},
			{
				code: "japanese",
				names: [
					"japanese",
					"gregory",
					"ad",
					"ce"
				],
				isoEpoch: {
					year: 1,
					month: 1,
					day: 1
				}
			},
			{
				code: "japanese-inverse",
				names: [
					"japanese-inverse",
					"gregory-inverse",
					"bc",
					"bce"
				],
				reverseOf: "japanese"
			}
		]), this.erasBeginMidYear = !0;
	}
	reviseIntlEra(e, t) {
		const { era: n, eraYear: r } = e, { year: o } = t;
		return this.eras.find(((e) => e.code === n)) ? {
			era: n,
			eraYear: r
		} : o < 1 ? {
			era: "japanese-inverse",
			eraYear: 1 - o
		} : {
			era: "japanese",
			eraYear: o
		};
	}
};
var ChineseBaseHelper = class extends HelperBase {
	constructor() {
		super(...arguments), this.calendarType = "lunisolar";
	}
	inLeapYear(e, t) {
		const n = this.getMonthList(e.year, t);
		return 13 === Object.entries(n).length;
	}
	monthsInYear(e, t) {
		return this.inLeapYear(e, t) ? 13 : 12;
	}
	minimumMonthLength() {
		return 29;
	}
	maximumMonthLength() {
		return 30;
	}
	maxLengthOfMonthCodeInAnyYear(e) {
		return [
			"M01L",
			"M09L",
			"M10L",
			"M11L",
			"M12L"
		].includes(e) ? 29 : 30;
	}
	monthDaySearchStartYear(e, t) {
		const n = {
			M01L: [1651, 1651],
			M02L: [1947, 1765],
			M03L: [1966, 1955],
			M04L: [1963, 1944],
			M05L: [1971, 1952],
			M06L: [1960, 1941],
			M07L: [1968, 1938],
			M08L: [1957, 1718],
			M09L: [1832, 1832],
			M10L: [1870, 1870],
			M11L: [1814, 1814],
			M12L: [1890, 1890]
		}[e] ?? [1972, 1972];
		return t < 30 ? n[0] : n[1];
	}
	getMonthList(e, t) {
		if (void 0 === e) throw new TypeError("Missing year");
		const n = JSON.stringify({
			func: "getMonthList",
			calendarYear: e,
			id: this.id
		}), r = t.get(n);
		if (r) return r;
		const o = this.getFormatter(), i = (e, t) => {
			const n = ni({
				isoYear: e,
				isoMonth: 2,
				isoDay: 1
			}), r = new Date(n);
			r.setUTCDate(t + 1);
			const i = o.formatToParts(r), a = i.find(((e) => "month" === e.type)).value, s = +i.find(((e) => "day" === e.type)).value, c = i.find(((e) => "relatedYear" === e.type));
			let d;
			if (void 0 === c) throw new RangeError(`Intl.DateTimeFormat.formatToParts lacks relatedYear in ${this.id} calendar. Try Node 14+ or modern browsers.`);
			return d = +c.value, {
				calendarMonthString: a,
				calendarDay: s,
				calendarYearToVerify: d
			};
		};
		let a = 17, { calendarMonthString: s, calendarDay: c, calendarYearToVerify: d } = i(e, a);
		"1" !== s && (a += 29, {calendarMonthString: s, calendarDay: c} = i(e, a)), a -= c - 5;
		const h = {};
		let u, l, m = 1, f = !1;
		do
			({calendarMonthString: s, calendarDay: c, calendarYearToVerify: d} = i(e, a)), u && (h[l].daysInMonth = u + 30 - c), d !== e ? f = !0 : (h[s] = { monthIndex: m++ }, a += 30), u = c, l = s;
		while (!f);
		return h[l].daysInMonth = u + 30 - c, t.set(n, h), h;
	}
	estimateIsoDate(e) {
		const { year: t, month: n } = e;
		return {
			year: t,
			month: n >= 12 ? 12 : n + 1,
			day: 1
		};
	}
	adjustCalendarDate(e, t, n = "constrain", r = !1) {
		let { year: o, month: i, monthExtra: a, day: s, monthCode: c } = e;
		if (void 0 === o) throw new TypeError("Missing property: year");
		if (r) {
			if (a && "bis" !== a) throw new RangeError(`Unexpected leap month suffix: ${a}`);
			const e = ei(i, void 0 !== a), n = `${i}${a || ""}`, r = this.getMonthList(o, t)[n];
			if (void 0 === r) throw new RangeError(`Unmatched month ${n} in Chinese year ${o}`);
			return i = r.monthIndex, {
				year: o,
				month: i,
				day: s,
				monthCode: e
			};
		}
		if (this.validateCalendarDate(e), void 0 === i) {
			const e = this.getMonthList(o, t);
			let r = c.replace(/^M|L$/g, ((e) => "L" === e ? "bis" : ""));
			"0" === r[0] && (r = r.slice(1));
			let a = e[r];
			if (i = a && a.monthIndex, void 0 === i && c.endsWith("L") && "M13L" != c && "constrain" === n) {
				const t = +c.replace(/^M0?|L$/g, "");
				a = e[t], a && (i = a.monthIndex, c = ei(t));
			}
			if (void 0 === i) throw new RangeError(`Unmatched month ${c} in Chinese year ${o}`);
		} else if (void 0 === c) {
			const e = this.getMonthList(o, t), r = Object.entries(e), a = r.length;
			"reject" === n ? (Nr(i, 1, a), Nr(s, 1, this.maximumMonthLength())) : (i = jr(i, 1, a), s = jr(s, 1, this.maximumMonthLength()));
			const d = r.find(((e) => e[1].monthIndex === i));
			if (void 0 === d) throw new RangeError(`Invalid month ${i} in Chinese year ${o}`);
			c = ei(+d[0].replace("bis", ""), -1 !== d[0].indexOf("bis"));
		} else {
			const e = this.getMonthList(o, t);
			let n = c.replace(/^M|L$/g, ((e) => "L" === e ? "bis" : ""));
			"0" === n[0] && (n = n.slice(1));
			const r = e[n];
			if (!r) throw new RangeError(`Unmatched monthCode ${c} in Chinese year ${o}`);
			if (i !== r.monthIndex) throw new RangeError(`monthCode ${c} doesn't correspond to month ${i} in Chinese year ${o}`);
		}
		return {
			...e,
			year: o,
			month: i,
			monthCode: c,
			day: s
		};
	}
};
var ChineseHelper = class extends ChineseBaseHelper {
	constructor() {
		super(...arguments), this.id = "chinese";
	}
};
var DangiHelper = class extends ChineseBaseHelper {
	constructor() {
		super(...arguments), this.id = "dangi";
	}
};
var NonIsoCalendar = class {
	constructor(e) {
		this.helper = e;
	}
	extraFields(e) {
		return this.helper.hasEra && e.includes("year") ? ["era", "eraYear"] : [];
	}
	resolveFields(e) {
		if ("lunisolar" !== this.helper.calendarType) {
			const t = new OneObjectCache();
			ti(e, void 0, this.helper.monthsInYear({ year: e.year ?? 1972 }, t));
		}
	}
	dateToISO(e, t) {
		const n = new OneObjectCache(), r = this.helper.calendarToIsoDate(e, t, n);
		return n.setObject(r), r;
	}
	monthDayToISOReferenceDate(e, t) {
		const n = new OneObjectCache(), r = this.helper.monthDayFromFields(e, t, n);
		return n.setObject(r), r;
	}
	fieldKeysToIgnore(e) {
		const t = /* @__PURE__ */ new Set();
		for (let n = 0; n < e.length; n++) {
			const r = e[n];
			switch (t.add(r), r) {
				case "era":
					t.add("eraYear"), t.add("year");
					break;
				case "eraYear":
					t.add("era"), t.add("year");
					break;
				case "year":
					t.add("era"), t.add("eraYear");
					break;
				case "month":
					t.add("monthCode"), this.helper.erasBeginMidYear && (t.add("era"), t.add("eraYear"));
					break;
				case "monthCode":
					t.add("month"), this.helper.erasBeginMidYear && (t.add("era"), t.add("eraYear"));
					break;
				case "day": this.helper.erasBeginMidYear && (t.add("era"), t.add("eraYear"));
			}
		}
		return Go(t);
	}
	dateAdd(e, { years: t, months: n, weeks: r, days: o }, i) {
		const a = OneObjectCache.getCacheForObject(e), s = this.helper.isoToCalendarDate(e, a), c = this.helper.addCalendar(s, {
			years: t,
			months: n,
			weeks: r,
			days: o
		}, i, a), d = this.helper.calendarToIsoDate(c, "constrain", a);
		return OneObjectCache.getCacheForObject(d) || new OneObjectCache(a).setObject(d), d;
	}
	dateUntil(e, t, n) {
		const r = OneObjectCache.getCacheForObject(e), o = OneObjectCache.getCacheForObject(t), i = this.helper.isoToCalendarDate(e, r), a = this.helper.isoToCalendarDate(t, o);
		return this.helper.untilCalendar(i, a, n, r);
	}
	isoToDate(e, t) {
		const n = OneObjectCache.getCacheForObject(e), r = this.helper.isoToCalendarDate(e, n);
		if (t.dayOfWeek && (r.dayOfWeek = Xo.iso8601.isoToDate(e, { dayOfWeek: !0 }).dayOfWeek), t.dayOfYear) {
			const e = this.helper.startOfCalendarYear(r);
			r.dayOfYear = this.helper.calendarDaysUntil(e, r, n) + 1;
		}
		if (t.weekOfYear && (r.weekOfYear = Ko(this.helper.id, e)), r.daysInWeek = 7, t.daysInMonth && (r.daysInMonth = this.helper.daysInMonth(r, n)), t.daysInYear) {
			const e = this.helper.startOfCalendarYear(r), t = this.helper.addCalendar(e, { years: 1 }, "constrain", n);
			r.daysInYear = this.helper.calendarDaysUntil(e, t, n);
		}
		return t.monthsInYear && (r.monthsInYear = this.helper.monthsInYear(r, n)), t.inLeapYear && (r.inLeapYear = this.helper.inLeapYear(r, n)), r;
	}
	getFirstDayOfWeek() {
		return this.helper.getFirstDayOfWeek();
	}
	getMinimalDaysInFirstWeek() {
		return this.helper.getMinimalDaysInFirstWeek();
	}
};
for (const e of [
	HebrewHelper,
	PersianHelper,
	EthiopicHelper,
	EthioaaHelper,
	CopticHelper,
	ChineseHelper,
	DangiHelper,
	RocHelper,
	IndianHelper,
	BuddhistHelper,
	GregoryHelper,
	JapaneseHelper,
	IslamicHelper,
	IslamicUmalquraHelper,
	IslamicTblaHelper,
	IslamicCivilHelper,
	IslamicRgsaHelper,
	IslamicCcHelper
]) {
	const t = new e();
	Xo[t.id] = new NonIsoCalendar(t);
}
se("calendarImpl", (function(e) {
	return Xo[e];
}));
const ai = Intl.DateTimeFormat;
function si(e, t) {
	let n = re(e, t);
	return "function" == typeof n && (n = new ai(re(e, G), n(re(e, K))), function(e, t, n) {
		const r = Q(e);
		if (void 0 === r) throw new TypeError("Missing slots for the given container");
		if (void 0 === r[t]) throw new TypeError(`tried to reset ${t} which was not set`);
		r[t] = n;
	}(e, t, n)), n;
}
function ci(e) {
	return ne(e, q);
}
var DateTimeFormatImpl = class {
	constructor(e = void 0, t = void 0) {
		(function(e, t, n) {
			const r = void 0 !== n;
			let o;
			if (r) {
				const e = [
					"localeMatcher",
					"calendar",
					"numberingSystem",
					"hour12",
					"hourCycle",
					"timeZone",
					"weekday",
					"era",
					"year",
					"month",
					"day",
					"dayPeriod",
					"hour",
					"minute",
					"second",
					"fractionalSecondDigits",
					"timeZoneName",
					"formatMatcher",
					"dateStyle",
					"timeStyle"
				];
				o = function(e) {
					if (null == e) throw new TypeError(`Expected object not ${e}`);
					return Object(e);
				}(n);
				const t = Object.create(null);
				for (let n = 0; n < e.length; n++) {
					const r = e[n];
					Object.prototype.hasOwnProperty.call(o, r) && (t[r] = o[r]);
				}
				o = t;
			} else o = Object.create(null);
			const i = new ai(t, o), a = i.resolvedOptions();
			if (te(e), r) {
				const t = Object.assign(Object.create(null), a);
				for (const e in t) Object.prototype.hasOwnProperty.call(o, e) || delete t[e];
				t.hour12 = o.hour12, t.hourCycle = o.hourCycle, oe(e, K, t);
			} else oe(e, K, o);
			oe(e, G, a.locale), oe(e, q, i), oe(e, W, a.timeZone), oe(e, J, a.calendar), oe(e, B, vi), oe(e, Z, gi), oe(e, F, wi), oe(e, H, pi), oe(e, z, bi), oe(e, A, Di);
			const s = r ? o.timeZone : void 0;
			if (void 0 === s) oe(e, _, a.timeZone);
			else {
				const t = We(s);
				if (t.startsWith("−")) throw new RangeError("Unicode minus (U+2212) is not supported in time zone offsets");
				oe(e, _, Bn(t));
			}
		})(this, e, t);
	}
	get format() {
		vt(this, ci);
		const e = ui.bind(this);
		return Object.defineProperties(e, {
			length: {
				value: 1,
				enumerable: !1,
				writable: !1,
				configurable: !0
			},
			name: {
				value: "",
				enumerable: !1,
				writable: !1,
				configurable: !0
			}
		}), e;
	}
	formatRange(e, t) {
		return vt(this, ci), mi.call(this, e, t);
	}
	formatToParts(e, ...t) {
		return vt(this, ci), li.call(this, e, ...t);
	}
	formatRangeToParts(e, t) {
		return vt(this, ci), fi.call(this, e, t);
	}
	resolvedOptions() {
		return vt(this, ci), hi.call(this);
	}
};
"formatToParts" in ai.prototype || delete DateTimeFormatImpl.prototype.formatToParts, "formatRangeToParts" in ai.prototype || delete DateTimeFormatImpl.prototype.formatRangeToParts;
const di = function(e = void 0, t = void 0) {
	return new DateTimeFormatImpl(e, t);
};
function hi() {
	const e = re(this, q).resolvedOptions();
	return e.timeZone = re(this, _), e;
}
function ui(e, ...t) {
	let n, r, o = $i(e, this);
	return o.formatter ? (n = o.formatter, r = [No(o.epochNs, "floor")]) : (n = re(this, q), r = [e, ...t]), n.format(...r);
}
function li(e, ...t) {
	let n, r, o = $i(e, this);
	return o.formatter ? (n = o.formatter, r = [No(o.epochNs, "floor")]) : (n = re(this, q), r = [e, ...t]), n.formatToParts(...r);
}
function mi(e, t) {
	if (void 0 === e || void 0 === t) throw new TypeError("Intl.DateTimeFormat.formatRange requires two values");
	const n = Ci(e), r = Ci(t);
	let o, i = [n, r];
	if (Ii(n) !== Ii(r)) throw new TypeError("Intl.DateTimeFormat.formatRange accepts two values of the same type");
	if (Ii(n)) {
		if (!Oi(n, r)) throw new TypeError("Intl.DateTimeFormat.formatRange accepts two values of the same type");
		const { epochNs: e, formatter: t } = $i(n, this), { epochNs: a, formatter: s } = $i(r, this);
		t && (o = t, i = [No(e, "floor"), No(a, "floor")]);
	}
	return o || (o = re(this, q)), o.formatRange(...i);
}
function fi(e, t) {
	if (void 0 === e || void 0 === t) throw new TypeError("Intl.DateTimeFormat.formatRange requires two values");
	const n = Ci(e), r = Ci(t);
	let o, i = [n, r];
	if (Ii(n) !== Ii(r)) throw new TypeError("Intl.DateTimeFormat.formatRangeToParts accepts two values of the same type");
	if (Ii(n)) {
		if (!Oi(n, r)) throw new TypeError("Intl.DateTimeFormat.formatRangeToParts accepts two values of the same type");
		const { epochNs: e, formatter: t } = $i(n, this), { epochNs: a, formatter: s } = $i(r, this);
		t && (o = t, i = [No(e, "floor"), No(a, "floor")]);
	}
	return o || (o = re(this, q)), o.formatRangeToParts(...i);
}
function yi(e = {}, t = {}) {
	const n = Object.assign({}, e), r = [
		"year",
		"month",
		"day",
		"hour",
		"minute",
		"second",
		"weekday",
		"dayPeriod",
		"timeZoneName",
		"dateStyle",
		"timeStyle"
	];
	for (let e = 0; e < r.length; e++) {
		const o = r[e];
		n[o] = o in t ? t[o] : n[o], !1 !== n[o] && void 0 !== n[o] || delete n[o];
	}
	return n;
}
function pi(e) {
	const t = yi(e, {
		year: !1,
		month: !1,
		day: !1,
		weekday: !1,
		timeZoneName: !1,
		dateStyle: !1
	});
	if ("long" !== t.timeStyle && "full" !== t.timeStyle || (delete t.timeStyle, Object.assign(t, {
		hour: "numeric",
		minute: "2-digit",
		second: "2-digit"
	})), !Mi(t)) {
		if (Ei(e)) throw new TypeError(`cannot format Temporal.PlainTime with options [${Object.keys(e)}]`);
		Object.assign(t, {
			hour: "numeric",
			minute: "numeric",
			second: "numeric"
		});
	}
	return t;
}
function gi(e) {
	const t = {
		short: {
			year: "2-digit",
			month: "numeric"
		},
		medium: {
			year: "numeric",
			month: "short"
		},
		long: {
			year: "numeric",
			month: "long"
		},
		full: {
			year: "numeric",
			month: "long"
		}
	}, n = yi(e, {
		day: !1,
		hour: !1,
		minute: !1,
		second: !1,
		weekday: !1,
		dayPeriod: !1,
		timeZoneName: !1,
		timeStyle: !1
	});
	if ("dateStyle" in n && n.dateStyle) {
		const e = n.dateStyle;
		delete n.dateStyle, Object.assign(n, t[e]);
	}
	if (!("year" in n || "month" in n || "era" in n)) {
		if (Ei(e)) throw new TypeError(`cannot format PlainYearMonth with options [${Object.keys(e)}]`);
		Object.assign(n, {
			year: "numeric",
			month: "numeric"
		});
	}
	return n;
}
function wi(e) {
	const t = {
		short: {
			month: "numeric",
			day: "numeric"
		},
		medium: {
			month: "short",
			day: "numeric"
		},
		long: {
			month: "long",
			day: "numeric"
		},
		full: {
			month: "long",
			day: "numeric"
		}
	}, n = yi(e, {
		year: !1,
		hour: !1,
		minute: !1,
		second: !1,
		weekday: !1,
		dayPeriod: !1,
		timeZoneName: !1,
		timeStyle: !1
	});
	if ("dateStyle" in n && n.dateStyle) {
		const e = n.dateStyle;
		delete n.dateStyle, Object.assign(n, t[e]);
	}
	if (!("month" in n) && !("day" in n)) {
		if (Ei(e)) throw new TypeError(`cannot format PlainMonthDay with options [${Object.keys(e)}]`);
		Object.assign(n, {
			month: "numeric",
			day: "numeric"
		});
	}
	return n;
}
function vi(e) {
	const t = yi(e, {
		hour: !1,
		minute: !1,
		second: !1,
		dayPeriod: !1,
		timeZoneName: !1,
		timeStyle: !1
	});
	if (!Ti(t)) {
		if (Ei(e)) throw new TypeError(`cannot format PlainDate with options [${Object.keys(e)}]`);
		Object.assign(t, {
			year: "numeric",
			month: "numeric",
			day: "numeric"
		});
	}
	return t;
}
function bi(e) {
	const t = yi(e, { timeZoneName: !1 });
	if (("long" === t.timeStyle || "full" === t.timeStyle) && (delete t.timeStyle, Object.assign(t, {
		hour: "numeric",
		minute: "2-digit",
		second: "2-digit"
	}), t.dateStyle)) Object.assign(t, {
		short: {
			year: "numeric",
			month: "numeric",
			day: "numeric"
		},
		medium: {
			year: "numeric",
			month: "short",
			day: "numeric"
		},
		long: {
			year: "numeric",
			month: "long",
			day: "numeric"
		},
		full: {
			year: "numeric",
			month: "long",
			day: "numeric",
			weekday: "long"
		}
	}[t.dateStyle]), delete t.dateStyle;
	if (!Mi(t) && !Ti(t)) {
		if (Ei(e)) throw new TypeError(`cannot format PlainDateTime with options [${Object.keys(e)}]`);
		Object.assign(t, {
			year: "numeric",
			month: "numeric",
			day: "numeric",
			hour: "numeric",
			minute: "numeric",
			second: "numeric"
		});
	}
	return t;
}
function Di(e) {
	let t = e;
	return Mi(t) || Ti(t) || (t = Object.assign({}, t, {
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		second: "numeric"
	})), t;
}
function Ti(e) {
	return "year" in e || "month" in e || "day" in e || "weekday" in e || "dateStyle" in e || "era" in e;
}
function Mi(e) {
	return "hour" in e || "minute" in e || "second" in e || "timeStyle" in e || "dayPeriod" in e || "fractionalSecondDigits" in e;
}
function Ei(e) {
	return Ti(e) || Mi(e) || "dateStyle" in e || "timeStyle" in e || "timeZoneName" in e;
}
function Ii(e) {
	return mt(e) || ft(e) || yt(e) || wt(e) || pt(e) || gt(e) || ut(e);
}
function Ci(e) {
	return Ii(e) ? e : qe(e);
}
function Oi(e, t) {
	return !(!Ii(e) || !Ii(t) || ft(e) && !ft(t) || mt(e) && !mt(t) || yt(e) && !yt(t) || wt(e) && !wt(t) || pt(e) && !pt(t) || gt(e) && !gt(t) || ut(e) && !ut(t));
}
function $i(e, t) {
	if (ft(e)) {
		const n = {
			isoDate: {
				year: 1970,
				month: 1,
				day: 1
			},
			time: re(e, M)
		};
		return {
			epochNs: An(re(t, W), n, "compatible"),
			formatter: si(t, H)
		};
	}
	if (pt(e)) {
		const n = re(e, E), r = re(t, J);
		if (n !== r) throw new RangeError(`cannot format PlainYearMonth with calendar ${n} in locale with calendar ${r}`);
		const o = xt(re(e, D), {
			deltaDays: 0,
			hour: 12,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		});
		return {
			epochNs: An(re(t, W), o, "compatible"),
			formatter: si(t, Z)
		};
	}
	if (gt(e)) {
		const n = re(e, E), r = re(t, J);
		if (n !== r) throw new RangeError(`cannot format PlainMonthDay with calendar ${n} in locale with calendar ${r}`);
		const o = xt(re(e, D), {
			deltaDays: 0,
			hour: 12,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		});
		return {
			epochNs: An(re(t, W), o, "compatible"),
			formatter: si(t, F)
		};
	}
	if (mt(e)) {
		const n = re(e, E), r = re(t, J);
		if ("iso8601" !== n && n !== r) throw new RangeError(`cannot format PlainDate with calendar ${n} in locale with calendar ${r}`);
		const o = xt(re(e, D), {
			deltaDays: 0,
			hour: 12,
			minute: 0,
			second: 0,
			millisecond: 0,
			microsecond: 0,
			nanosecond: 0
		});
		return {
			epochNs: An(re(t, W), o, "compatible"),
			formatter: si(t, B)
		};
	}
	if (yt(e)) {
		const n = re(e, E), r = re(t, J);
		if ("iso8601" !== n && n !== r) throw new RangeError(`cannot format PlainDateTime with calendar ${n} in locale with calendar ${r}`);
		const o = re(e, T);
		return {
			epochNs: An(re(t, W), o, "compatible"),
			formatter: si(t, z)
		};
	}
	if (wt(e)) throw new TypeError("Temporal.ZonedDateTime not supported in DateTimeFormat methods. Use toLocaleString() instead.");
	return ut(e) ? {
		epochNs: re(e, b),
		formatter: si(t, A)
	} : {};
}
function Yi(e) {
	const t = Object.create(null);
	return t.years = re(e, Y), t.months = re(e, R), t.weeks = re(e, S), t.days = re(e, j), t.hours = re(e, k), t.minutes = re(e, N), t.seconds = re(e, x), t.milliseconds = re(e, L), t.microseconds = re(e, P), t.nanoseconds = re(e, U), t;
}
DateTimeFormatImpl.prototype.constructor = di, Object.defineProperty(di, "prototype", {
	value: DateTimeFormatImpl.prototype,
	writable: !1,
	enumerable: !1,
	configurable: !1
}), di.supportedLocalesOf = ai.supportedLocalesOf, ae(di, "Intl.DateTimeFormat");
const { format: Ri, formatToParts: Si } = Intl.DurationFormat?.prototype ?? Object.create(null);
function ji(e) {
	Intl.DurationFormat.prototype.resolvedOptions.call(this);
	const t = Yi(sn(e));
	return Ri.call(this, t);
}
Intl.DurationFormat?.prototype && (Intl.DurationFormat.prototype.format = ji, Intl.DurationFormat.prototype.formatToParts = function(e) {
	Intl.DurationFormat.prototype.resolvedOptions.call(this);
	const t = Yi(sn(e));
	return Si.call(this, t);
});
Object.freeze({
	__proto__: null,
	DateTimeFormat: di,
	ModifiedIntlDurationFormatPrototypeFormat: ji
});
var Instant = class {
	constructor(e) {
		if (arguments.length < 1) throw new TypeError("missing argument: epochNanoseconds is required");
		In(this, Lo(e));
	}
	get epochMilliseconds() {
		return vt(this, ut), No(re(this, b), "floor");
	}
	get epochNanoseconds() {
		return vt(this, ut), ko(import_jsbi_cjs.default.BigInt(re(this, b)));
	}
	add(e) {
		return vt(this, ut), wo("add", this, e);
	}
	subtract(e) {
		return vt(this, ut), wo("subtract", this, e);
	}
	until(e, t = void 0) {
		return vt(this, ut), so("until", this, e, t);
	}
	since(e, t = void 0) {
		return vt(this, ut), so("since", this, e, t);
	}
	round(e) {
		if (vt(this, ut), void 0 === e) throw new TypeError("options parameter is required");
		const t = "string" == typeof e ? Fo("smallestUnit", e) : Zo(e), n = Ft(t), r = Ut(t, "halfExpand"), o = Wt(t, "smallestUnit", "time", qt);
		return Ht(n, {
			hour: 24,
			minute: 1440,
			second: 86400,
			millisecond: 864e5,
			microsecond: 864e8,
			nanosecond: 864e11
		}[o], !0), Cn(Io(re(this, b), n, o, r));
	}
	equals(t) {
		vt(this, ut);
		const n = cn(t), r = re(this, b), o = re(n, b);
		return import_jsbi_cjs.default.equal(import_jsbi_cjs.default.BigInt(r), import_jsbi_cjs.default.BigInt(o));
	}
	toString(e = void 0) {
		vt(this, ut);
		const t = Zo(e), n = zt(t), r = Ut(t, "trunc"), o = Wt(t, "smallestUnit", "time", void 0);
		if ("hour" === o) throw new RangeError("smallestUnit must be a time unit other than \"hour\"");
		let i = t.timeZone;
		void 0 !== i && (i = Bn(i));
		const { precision: a, unit: s, increment: c } = At(o, n);
		return Xn(Cn(Io(re(this, b), c, s, r)), i, a);
	}
	toJSON() {
		return vt(this, ut), Xn(this, void 0, "auto");
	}
	toLocaleString(e = void 0, t = void 0) {
		return vt(this, ut), new di(e, t).format(this);
	}
	valueOf() {
		qo("Instant");
	}
	toZonedDateTimeISO(e) {
		vt(this, ut);
		const t = Bn(e);
		return $n(re(this, b), t, "iso8601");
	}
	static fromEpochMilliseconds(e) {
		return Cn(xo(qe(e)));
	}
	static fromEpochNanoseconds(e) {
		return Cn(Lo(e));
	}
	static from(e) {
		return cn(e);
	}
	static compare(t, n) {
		const r = cn(t), o = cn(n), i = re(r, b), a = re(o, b);
		return import_jsbi_cjs.default.lessThan(i, a) ? -1 : import_jsbi_cjs.default.greaterThan(i, a) ? 1 : 0;
	}
};
ae(Instant, "Temporal.Instant");
var PlainDate = class {
	constructor(e, t, n, r = "iso8601") {
		const o = _e(e), i = _e(t), a = _e(n), s = zo(void 0 === r ? "iso8601" : Ve(r));
		xr(o, i, a), yn(this, {
			year: o,
			month: i,
			day: a
		}, s);
	}
	get calendarId() {
		return vt(this, mt), re(this, E);
	}
	get era() {
		return Ni(this, "era");
	}
	get eraYear() {
		return Ni(this, "eraYear");
	}
	get year() {
		return Ni(this, "year");
	}
	get month() {
		return Ni(this, "month");
	}
	get monthCode() {
		return Ni(this, "monthCode");
	}
	get day() {
		return Ni(this, "day");
	}
	get dayOfWeek() {
		return Ni(this, "dayOfWeek");
	}
	get dayOfYear() {
		return Ni(this, "dayOfYear");
	}
	get weekOfYear() {
		return Ni(this, "weekOfYear")?.week;
	}
	get yearOfWeek() {
		return Ni(this, "weekOfYear")?.year;
	}
	get daysInWeek() {
		return Ni(this, "daysInWeek");
	}
	get daysInMonth() {
		return Ni(this, "daysInMonth");
	}
	get daysInYear() {
		return Ni(this, "daysInYear");
	}
	get monthsInYear() {
		return Ni(this, "monthsInYear");
	}
	get inLeapYear() {
		return Ni(this, "inLeapYear");
	}
	with(e, t = void 0) {
		if (vt(this, mt), !Ae(e)) throw new TypeError("invalid argument");
		bt(e);
		const n = re(this, E);
		let r = en(n, re(this, D));
		return r = Rn(n, r, tn(n, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [], "partial")), pn(Ln(n, r, Lt(Zo(t))), n);
	}
	withCalendar(e) {
		vt(this, mt);
		const t = kn(e);
		return pn(re(this, D), t);
	}
	add(e, t = void 0) {
		return vt(this, mt), vo("add", this, e, t);
	}
	subtract(e, t = void 0) {
		return vt(this, mt), vo("subtract", this, e, t);
	}
	until(e, t = void 0) {
		return vt(this, mt), co("until", this, e, t);
	}
	since(e, t = void 0) {
		return vt(this, mt), co("since", this, e, t);
	}
	equals(e) {
		vt(this, mt);
		const t = rn(e);
		return 0 === Ro(re(this, D), re(t, D)) && xn(re(this, E), re(t, E));
	}
	toString(e = void 0) {
		return vt(this, mt), er(this, Zt(Zo(e)));
	}
	toJSON() {
		return vt(this, mt), er(this);
	}
	toLocaleString(e = void 0, t = void 0) {
		return vt(this, mt), new di(e, t).format(this);
	}
	valueOf() {
		qo("PlainDate");
	}
	toPlainDateTime(e = void 0) {
		vt(this, mt);
		const t = un(e);
		return wn(xt(re(this, D), t), re(this, E));
	}
	toZonedDateTime(e) {
		let t, n;
		if (vt(this, mt), Ae(e)) {
			const r = e.timeZone;
			void 0 === r ? t = Bn(e) : (t = Bn(r), n = e.plainTime);
		} else t = Bn(e);
		const r = re(this, D);
		let o;
		return void 0 === n ? o = _n(t, r) : (n = hn(n), o = An(t, xt(r, re(n, M)), "compatible")), $n(o, t, re(this, E));
	}
	toPlainYearMonth() {
		vt(this, mt);
		const e = re(this, E);
		return En(Pn(e, en(e, re(this, D)), "constrain"), e);
	}
	toPlainMonthDay() {
		vt(this, mt);
		const e = re(this, E);
		return bn(Un(e, en(e, re(this, D)), "constrain"), e);
	}
	static from(e, t = void 0) {
		return rn(e, t);
	}
	static compare(e, t) {
		const n = rn(e), r = rn(t);
		return Ro(re(n, D), re(r, D));
	}
};
function Ni(e, t) {
	vt(e, mt);
	const n = re(e, D);
	return Qt(e).isoToDate(n, { [t]: !0 })[t];
}
ae(PlainDate, "Temporal.PlainDate");
var PlainDateTime = class {
	constructor(e, t, n, r = 0, o = 0, i = 0, a = 0, s = 0, c = 0, d = "iso8601") {
		const h = _e(e), u = _e(t), l = _e(n), m = void 0 === r ? 0 : _e(r), f = void 0 === o ? 0 : _e(o), y = void 0 === i ? 0 : _e(i), p = void 0 === a ? 0 : _e(a), g = void 0 === s ? 0 : _e(s), w = void 0 === c ? 0 : _e(c), v = zo(void 0 === d ? "iso8601" : Ve(d));
		Ur(h, u, l, m, f, y, p, g, w), gn(this, {
			isoDate: {
				year: h,
				month: u,
				day: l
			},
			time: {
				hour: m,
				minute: f,
				second: y,
				millisecond: p,
				microsecond: g,
				nanosecond: w
			}
		}, v);
	}
	get calendarId() {
		return vt(this, yt), re(this, E);
	}
	get year() {
		return xi(this, "year");
	}
	get month() {
		return xi(this, "month");
	}
	get monthCode() {
		return xi(this, "monthCode");
	}
	get day() {
		return xi(this, "day");
	}
	get hour() {
		return Li(this, "hour");
	}
	get minute() {
		return Li(this, "minute");
	}
	get second() {
		return Li(this, "second");
	}
	get millisecond() {
		return Li(this, "millisecond");
	}
	get microsecond() {
		return Li(this, "microsecond");
	}
	get nanosecond() {
		return Li(this, "nanosecond");
	}
	get era() {
		return xi(this, "era");
	}
	get eraYear() {
		return xi(this, "eraYear");
	}
	get dayOfWeek() {
		return xi(this, "dayOfWeek");
	}
	get dayOfYear() {
		return xi(this, "dayOfYear");
	}
	get weekOfYear() {
		return xi(this, "weekOfYear")?.week;
	}
	get yearOfWeek() {
		return xi(this, "weekOfYear")?.year;
	}
	get daysInWeek() {
		return xi(this, "daysInWeek");
	}
	get daysInYear() {
		return xi(this, "daysInYear");
	}
	get daysInMonth() {
		return xi(this, "daysInMonth");
	}
	get monthsInYear() {
		return xi(this, "monthsInYear");
	}
	get inLeapYear() {
		return xi(this, "inLeapYear");
	}
	with(e, t = void 0) {
		if (vt(this, yt), !Ae(e)) throw new TypeError("invalid argument");
		bt(e);
		const n = re(this, E), r = re(this, T);
		let o = {
			...en(n, r.isoDate),
			...r.time
		};
		return o = Rn(n, o, tn(n, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [
			"hour",
			"minute",
			"second",
			"millisecond",
			"microsecond",
			"nanosecond"
		], "partial")), wn(on(n, o, Lt(Zo(t))), n);
	}
	withPlainTime(e = void 0) {
		vt(this, yt);
		const t = un(e);
		return wn(xt(re(this, T).isoDate, t), re(this, E));
	}
	withCalendar(e) {
		vt(this, yt);
		const t = kn(e);
		return wn(re(this, T), t);
	}
	add(e, t = void 0) {
		return vt(this, yt), bo("add", this, e, t);
	}
	subtract(e, t = void 0) {
		return vt(this, yt), bo("subtract", this, e, t);
	}
	until(e, t = void 0) {
		return vt(this, yt), ho("until", this, e, t);
	}
	since(e, t = void 0) {
		return vt(this, yt), ho("since", this, e, t);
	}
	round(e) {
		if (vt(this, yt), void 0 === e) throw new TypeError("options parameter is required");
		const t = "string" == typeof e ? Fo("smallestUnit", e) : Zo(e), n = Ft(t), r = Ut(t, "halfExpand"), o = Wt(t, "smallestUnit", "time", qt, ["day"]), i = {
			day: 1,
			hour: 24,
			minute: 60,
			second: 60,
			millisecond: 1e3,
			microsecond: 1e3,
			nanosecond: 1e3
		}[o];
		Ht(n, i, 1 === i);
		const a = re(this, T);
		return wn(1 === n && "nanosecond" === o ? a : Co(a, n, o, r), re(this, E));
	}
	equals(e) {
		vt(this, yt);
		const t = an(e);
		return 0 === jo(re(this, T), re(t, T)) && xn(re(this, E), re(t, E));
	}
	toString(e = void 0) {
		vt(this, yt);
		const t = Zo(e), n = Zt(t), r = zt(t), o = Ut(t, "trunc"), i = Wt(t, "smallestUnit", "time", void 0);
		if ("hour" === i) throw new RangeError("smallestUnit must be a time unit other than \"hour\"");
		const { precision: a, unit: s, increment: c } = At(i, r), d = Co(re(this, T), c, s, o);
		return Br(d), nr(d, re(this, E), a, n);
	}
	toJSON() {
		return vt(this, yt), nr(re(this, T), re(this, E), "auto");
	}
	toLocaleString(e = void 0, t = void 0) {
		return vt(this, yt), new di(e, t).format(this);
	}
	valueOf() {
		qo("PlainDateTime");
	}
	toZonedDateTime(e, t = void 0) {
		vt(this, yt);
		const n = Bn(e), r = Pt(Zo(t));
		return $n(An(n, re(this, T), r), n, re(this, E));
	}
	toPlainDate() {
		return vt(this, yt), pn(re(this, T).isoDate, re(this, E));
	}
	toPlainTime() {
		return vt(this, yt), Tn(re(this, T).time);
	}
	static from(e, t = void 0) {
		return an(e, t);
	}
	static compare(e, t) {
		const n = an(e), r = an(t);
		return jo(re(n, T), re(r, T));
	}
};
function xi(e, t) {
	vt(e, yt);
	const n = re(e, T).isoDate;
	return Qt(e).isoToDate(n, { [t]: !0 })[t];
}
function Li(e, t) {
	return vt(e, yt), re(e, T).time[t];
}
ae(PlainDateTime, "Temporal.PlainDateTime");
var Duration = class Duration {
	constructor(e = 0, t = 0, n = 0, r = 0, o = 0, i = 0, a = 0, s = 0, c = 0, d = 0) {
		const h = void 0 === e ? 0 : Ge(e), u = void 0 === t ? 0 : Ge(t), l = void 0 === n ? 0 : Ge(n), m = void 0 === r ? 0 : Ge(r), f = void 0 === o ? 0 : Ge(o), y = void 0 === i ? 0 : Ge(i), p = void 0 === a ? 0 : Ge(a), g = void 0 === s ? 0 : Ge(s), w = void 0 === c ? 0 : Ge(c), v = void 0 === d ? 0 : Ge(d);
		zr(h, u, l, m, f, y, p, g, w, v), te(this), oe(this, Y, h), oe(this, R, u), oe(this, S, l), oe(this, j, m), oe(this, k, f), oe(this, N, y), oe(this, x, p), oe(this, L, g), oe(this, P, w), oe(this, U, v);
	}
	get years() {
		return vt(this, lt), re(this, Y);
	}
	get months() {
		return vt(this, lt), re(this, R);
	}
	get weeks() {
		return vt(this, lt), re(this, S);
	}
	get days() {
		return vt(this, lt), re(this, j);
	}
	get hours() {
		return vt(this, lt), re(this, k);
	}
	get minutes() {
		return vt(this, lt), re(this, N);
	}
	get seconds() {
		return vt(this, lt), re(this, x);
	}
	get milliseconds() {
		return vt(this, lt), re(this, L);
	}
	get microseconds() {
		return vt(this, lt), re(this, P);
	}
	get nanoseconds() {
		return vt(this, lt), re(this, U);
	}
	get sign() {
		return vt(this, lt), Mr(this);
	}
	get blank() {
		return vt(this, lt), 0 === Mr(this);
	}
	with(e) {
		vt(this, lt);
		const { years: n = re(this, Y), months: r = re(this, R), weeks: o = re(this, S), days: i = re(this, j), hours: a = re(this, k), minutes: s = re(this, N), seconds: c = re(this, x), milliseconds: d = re(this, L), microseconds: h = re(this, P), nanoseconds: u = re(this, U) } = kt(e);
		return new Duration(n, r, o, i, a, s, c, d, h, u);
	}
	negated() {
		return vt(this, lt), Sr(this);
	}
	abs() {
		return vt(this, lt), new Duration(Math.abs(re(this, Y)), Math.abs(re(this, R)), Math.abs(re(this, S)), Math.abs(re(this, j)), Math.abs(re(this, k)), Math.abs(re(this, N)), Math.abs(re(this, x)), Math.abs(re(this, L)), Math.abs(re(this, P)), Math.abs(re(this, U)));
	}
	add(e) {
		return vt(this, lt), go("add", this, e);
	}
	subtract(e) {
		return vt(this, lt), go("subtract", this, e);
	}
	round(e) {
		if (vt(this, lt), void 0 === e) throw new TypeError("options parameter is required");
		const t = Jt(this), n = "string" == typeof e ? Fo("smallestUnit", e) : Zo(e);
		let r = Wt(n, "largestUnit", "datetime", void 0, ["auto"]), { plainRelativeTo: o, zonedRelativeTo: i } = _t(n);
		const a = Ft(n), s = Ut(n, "halfExpand");
		let c = Wt(n, "smallestUnit", "datetime", void 0), d = !0;
		c || (d = !1, c = "nanosecond");
		const h = Gt(t, c);
		let u = !0;
		if (r || (u = !1, r = h), "auto" === r && (r = h), !d && !u) throw new RangeError("at least one of smallestUnit or largestUnit is required");
		if (Gt(r, c) !== r) throw new RangeError(`largestUnit ${r} cannot be smaller than smallestUnit ${c}`);
		const l = {
			hour: 24,
			minute: 60,
			second: 60,
			millisecond: 1e3,
			microsecond: 1e3,
			nanosecond: 1e3
		}[c];
		if (void 0 !== l && Ht(a, l, !1), a > 1 && "date" === Vt(c) && r !== c) throw new RangeError("For calendar units with roundingIncrement > 1, use largestUnit = smallestUnit");
		if (i) {
			let e = Ar(this);
			const t = re(i, $), n = re(i, E), o = re(i, b);
			return e = io(o, po(o, t, n, e), t, n, r, a, c, s), "date" === Vt(r) && (r = "hour"), _r(e, r);
		}
		if (o) {
			let e = qr(this);
			const t = fo({
				deltaDays: 0,
				hour: 0,
				minute: 0,
				second: 0,
				millisecond: 0,
				microsecond: 0,
				nanosecond: 0
			}, e.time), n = re(o, D), i = re(o, E), d = Sn(i, n, Nt(e.date, t.deltaDays), "constrain");
			return e = oo(xt(n, {
				deltaDays: 0,
				hour: 0,
				minute: 0,
				second: 0,
				millisecond: 0,
				microsecond: 0,
				nanosecond: 0
			}), xt(d, t), i, r, a, c, s), _r(e, r);
		}
		if (Kt(t)) throw new RangeError(`a starting point is required for ${t}s balancing`);
		if (Kt(r)) throw new RangeError(`a starting point is required for ${r}s balancing`);
		let m = qr(this);
		if ("day" === c) {
			const { quotient: e, remainder: t } = m.time.divmod(Se);
			let n = m.date.days + e + Yo(t, "day");
			n = Eo(n, a, s), m = Jr({
				years: 0,
				months: 0,
				weeks: 0,
				days: n
			}, TimeDuration.ZERO);
		} else m = Jr({
			years: 0,
			months: 0,
			weeks: 0,
			days: 0
		}, $o(m.time, a, c, s));
		return _r(m, r);
	}
	total(t) {
		if (vt(this, lt), void 0 === t) throw new TypeError("options argument is required");
		const n = "string" == typeof t ? Fo("unit", t) : Zo(t);
		let { plainRelativeTo: r, zonedRelativeTo: o } = _t(n);
		const i = Wt(n, "unit", "datetime", qt);
		if (o) {
			const e = Ar(this), t = re(o, $), n = re(o, E), r = re(o, b);
			return function(e, t, n, r, o) {
				return "time" === Vt(o) ? Yo(TimeDuration.fromEpochNsDiff(t, e), o) : ro(eo(e, t, n, r, o), t, zn(n, e), n, r, o);
			}(r, po(r, t, n, e), t, n, i);
		}
		if (r) {
			const t = qr(this);
			let n = fo({
				deltaDays: 0,
				hour: 0,
				minute: 0,
				second: 0,
				millisecond: 0,
				microsecond: 0,
				nanosecond: 0
			}, t.time);
			const o = re(r, D), a = re(r, E), s = Sn(a, o, Nt(t.date, n.deltaDays), "constrain");
			return function(t, n, r, o) {
				if (0 == jo(t, n)) return 0;
				Br(t), Br(n);
				const i = Qr(t, n, r, o);
				return "nanosecond" === o ? import_jsbi_cjs.default.toNumber(i.time.totalNs) : ro(i, pr(n), t, null, r, o);
			}(xt(o, {
				deltaDays: 0,
				hour: 0,
				minute: 0,
				second: 0,
				millisecond: 0,
				microsecond: 0,
				nanosecond: 0
			}), xt(s, n), a, i);
		}
		const a = Jt(this);
		if (Kt(a)) throw new RangeError(`a starting point is required for ${a}s total`);
		if (Kt(i)) throw new RangeError(`a starting point is required for ${i}s total`);
		return Yo(qr(this).time, i);
	}
	toString(e = void 0) {
		vt(this, lt);
		const t = Zo(e), n = zt(t), r = Ut(t, "trunc"), o = Wt(t, "smallestUnit", "time", void 0);
		if ("hour" === o || "minute" === o) throw new RangeError("smallestUnit must be a time unit other than \"hours\" or \"minutes\"");
		const { precision: i, unit: a, increment: s } = At(o, n);
		if ("nanosecond" === a && 1 === s) return Qn(this, i);
		const c = Jt(this);
		let d = Ar(this);
		const h = $o(d.time, s, a, r);
		return d = Jr(d.date, h), Qn(_r(d, Gt(c, "second")), i);
	}
	toJSON() {
		return vt(this, lt), Qn(this, "auto");
	}
	toLocaleString(e = void 0, t = void 0) {
		if (vt(this, lt), "function" == typeof Intl.DurationFormat) {
			const n = new Intl.DurationFormat(e, t);
			return ji.call(n, this);
		}
		return console.warn("Temporal.Duration.prototype.toLocaleString() requires Intl.DurationFormat."), Qn(this, "auto");
	}
	valueOf() {
		qo("Duration");
	}
	static from(e) {
		return sn(e);
	}
	static compare(t, n, r = void 0) {
		const o = sn(t), i = sn(n), { plainRelativeTo: s, zonedRelativeTo: c } = _t(Zo(r));
		if (re(o, Y) === re(i, Y) && re(o, R) === re(i, R) && re(o, S) === re(i, S) && re(o, j) === re(i, j) && re(o, k) === re(i, k) && re(o, N) === re(i, N) && re(o, x) === re(i, x) && re(o, L) === re(i, L) && re(o, P) === re(i, P) && re(o, U) === re(i, U)) return 0;
		const d = Jt(o), h = Jt(i), u = Ar(o), l = Ar(i);
		if (c && ("date" === Vt(d) || "date" === Vt(h))) {
			const t = re(c, $), n = re(c, E), r = re(c, b), o = po(r, t, n, u), i = po(r, t, n, l);
			return Bo(import_jsbi_cjs.default.toNumber(import_jsbi_cjs.default.subtract(o, i)));
		}
		let m = u.date.days, f = l.date.days;
		if (Kt(d) || Kt(h)) {
			if (!s) throw new RangeError("A starting point is required for years, months, or weeks comparison");
			m = Rr(u.date, s), f = Rr(l.date, s);
		}
		const y = u.time.add24HourDays(m), p = l.time.add24HourDays(f);
		return y.cmp(p);
	}
};
ae(Duration, "Temporal.Duration");
var PlainMonthDay = class {
	constructor(e, t, n = "iso8601", r = 1972) {
		const o = _e(e), i = _e(t), a = zo(void 0 === n ? "iso8601" : Ve(n)), s = _e(r);
		xr(s, o, i), vn(this, {
			year: s,
			month: o,
			day: i
		}, a);
	}
	get monthCode() {
		return Pi(this, "monthCode");
	}
	get day() {
		return Pi(this, "day");
	}
	get calendarId() {
		return vt(this, gt), re(this, E);
	}
	with(e, t = void 0) {
		if (vt(this, gt), !Ae(e)) throw new TypeError("invalid argument");
		bt(e);
		const n = re(this, E);
		let r = en(n, re(this, D), "month-day");
		return r = Rn(n, r, tn(n, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [], "partial")), bn(Un(n, r, Lt(Zo(t))), n);
	}
	equals(e) {
		vt(this, gt);
		const t = dn(e);
		return 0 === Ro(re(this, D), re(t, D)) && xn(re(this, E), re(t, E));
	}
	toString(e = void 0) {
		return vt(this, gt), rr(this, Zt(Zo(e)));
	}
	toJSON() {
		return vt(this, gt), rr(this);
	}
	toLocaleString(e = void 0, t = void 0) {
		return vt(this, gt), new di(e, t).format(this);
	}
	valueOf() {
		qo("PlainMonthDay");
	}
	toPlainDate(e) {
		if (vt(this, gt), !Ae(e)) throw new TypeError("argument should be an object");
		const t = re(this, E);
		return pn(Ln(t, Rn(t, en(t, re(this, D), "month-day"), tn(t, e, ["year"], [], [])), "constrain"), t);
	}
	static from(e, t = void 0) {
		return dn(e, t);
	}
};
function Pi(e, t) {
	vt(e, gt);
	const n = re(e, D);
	return Qt(e).isoToDate(n, { [t]: !0 })[t];
}
function Ui(e) {
	return zn(e, Po());
}
ae(PlainMonthDay, "Temporal.PlainMonthDay");
const Bi = {
	instant: () => Cn(Po()),
	plainDateTimeISO: (e = Uo()) => wn(Ui(Bn(e)), "iso8601"),
	plainDateISO: (e = Uo()) => pn(Ui(Bn(e)).isoDate, "iso8601"),
	plainTimeISO: (e = Uo()) => Tn(Ui(Bn(e)).time),
	timeZoneId: () => Uo(),
	zonedDateTimeISO: (e = Uo()) => {
		const t = Bn(e);
		return $n(Po(), t, "iso8601");
	},
	[Symbol.toStringTag]: "Temporal.Now"
};
Object.defineProperty(Bi, Symbol.toStringTag, {
	value: "Temporal.Now",
	writable: !1,
	enumerable: !1,
	configurable: !0
});
var PlainTime = class PlainTime {
	constructor(e = 0, t = 0, n = 0, r = 0, o = 0, i = 0) {
		const a = void 0 === e ? 0 : _e(e), s = void 0 === t ? 0 : _e(t), c = void 0 === n ? 0 : _e(n), d = void 0 === r ? 0 : _e(r), h = void 0 === o ? 0 : _e(o), u = void 0 === i ? 0 : _e(i);
		Pr(a, s, c, d, h, u), Dn(this, {
			hour: a,
			minute: s,
			second: c,
			millisecond: d,
			microsecond: h,
			nanosecond: u
		});
	}
	get hour() {
		return vt(this, ft), re(this, M).hour;
	}
	get minute() {
		return vt(this, ft), re(this, M).minute;
	}
	get second() {
		return vt(this, ft), re(this, M).second;
	}
	get millisecond() {
		return vt(this, ft), re(this, M).millisecond;
	}
	get microsecond() {
		return vt(this, ft), re(this, M).microsecond;
	}
	get nanosecond() {
		return vt(this, ft), re(this, M).nanosecond;
	}
	with(e, t = void 0) {
		if (vt(this, ft), !Ae(e)) throw new TypeError("invalid argument");
		bt(e);
		const n = nn(e, "partial"), r = nn(this);
		let { hour: o, minute: i, second: a, millisecond: s, microsecond: c, nanosecond: d } = Object.assign(r, n);
		const h = Lt(Zo(t));
		return {hour: o, minute: i, second: a, millisecond: s, microsecond: c, nanosecond: d} = jt(o, i, a, s, c, d, h), new PlainTime(o, i, a, s, c, d);
	}
	add(e) {
		return vt(this, ft), Do("add", this, e);
	}
	subtract(e) {
		return vt(this, ft), Do("subtract", this, e);
	}
	until(e, t = void 0) {
		return vt(this, ft), uo("until", this, e, t);
	}
	since(e, t = void 0) {
		return vt(this, ft), uo("since", this, e, t);
	}
	round(e) {
		if (vt(this, ft), void 0 === e) throw new TypeError("options parameter is required");
		const t = "string" == typeof e ? Fo("smallestUnit", e) : Zo(e), n = Ft(t), r = Ut(t, "halfExpand"), o = Wt(t, "smallestUnit", "time", qt);
		return Ht(n, {
			hour: 24,
			minute: 60,
			second: 60,
			millisecond: 1e3,
			microsecond: 1e3,
			nanosecond: 1e3
		}[o], !1), Tn(Oo(re(this, M), n, o, r));
	}
	equals(e) {
		vt(this, ft);
		const t = hn(e);
		return 0 === So(re(this, M), re(t, M));
	}
	toString(e = void 0) {
		vt(this, ft);
		const t = Zo(e), n = zt(t), r = Ut(t, "trunc"), o = Wt(t, "smallestUnit", "time", void 0);
		if ("hour" === o) throw new RangeError("smallestUnit must be a time unit other than \"hour\"");
		const { precision: i, unit: a, increment: s } = At(o, n);
		return tr(Oo(re(this, M), s, a, r), i);
	}
	toJSON() {
		return vt(this, ft), tr(re(this, M), "auto");
	}
	toLocaleString(e = void 0, t = void 0) {
		return vt(this, ft), new di(e, t).format(this);
	}
	valueOf() {
		qo("PlainTime");
	}
	static from(e, t = void 0) {
		return hn(e, t);
	}
	static compare(e, t) {
		const n = hn(e), r = hn(t);
		return So(re(n, M), re(r, M));
	}
};
ae(PlainTime, "Temporal.PlainTime");
var PlainYearMonth = class {
	constructor(e, t, n = "iso8601", r = 1) {
		const o = _e(e), i = _e(t), a = zo(void 0 === n ? "iso8601" : Ve(n)), s = _e(r);
		xr(o, i, s), Mn(this, {
			year: o,
			month: i,
			day: s
		}, a);
	}
	get year() {
		return Zi(this, "year");
	}
	get month() {
		return Zi(this, "month");
	}
	get monthCode() {
		return Zi(this, "monthCode");
	}
	get calendarId() {
		return vt(this, pt), re(this, E);
	}
	get era() {
		return Zi(this, "era");
	}
	get eraYear() {
		return Zi(this, "eraYear");
	}
	get daysInMonth() {
		return Zi(this, "daysInMonth");
	}
	get daysInYear() {
		return Zi(this, "daysInYear");
	}
	get monthsInYear() {
		return Zi(this, "monthsInYear");
	}
	get inLeapYear() {
		return Zi(this, "inLeapYear");
	}
	with(e, t = void 0) {
		if (vt(this, pt), !Ae(e)) throw new TypeError("invalid argument");
		bt(e);
		const n = re(this, E);
		let r = en(n, re(this, D), "year-month");
		return r = Rn(n, r, tn(n, e, [
			"year",
			"month",
			"monthCode"
		], [], "partial")), En(Pn(n, r, Lt(Zo(t))), n);
	}
	add(e, t = void 0) {
		return vt(this, pt), To("add", this, e, t);
	}
	subtract(e, t = void 0) {
		return vt(this, pt), To("subtract", this, e, t);
	}
	until(e, t = void 0) {
		return vt(this, pt), lo("until", this, e, t);
	}
	since(e, t = void 0) {
		return vt(this, pt), lo("since", this, e, t);
	}
	equals(e) {
		vt(this, pt);
		const t = ln(e);
		return 0 === Ro(re(this, D), re(t, D)) && xn(re(this, E), re(t, E));
	}
	toString(e = void 0) {
		return vt(this, pt), or(this, Zt(Zo(e)));
	}
	toJSON() {
		return vt(this, pt), or(this);
	}
	toLocaleString(e = void 0, t = void 0) {
		return vt(this, pt), new di(e, t).format(this);
	}
	valueOf() {
		qo("PlainYearMonth");
	}
	toPlainDate(e) {
		if (vt(this, pt), !Ae(e)) throw new TypeError("argument should be an object");
		const t = re(this, E);
		return pn(Ln(t, Rn(t, en(t, re(this, D), "year-month"), tn(t, e, ["day"], [], [])), "constrain"), t);
	}
	static from(e, t = void 0) {
		return ln(e, t);
	}
	static compare(e, t) {
		const n = ln(e), r = ln(t);
		return Ro(re(n, D), re(r, D));
	}
};
function Zi(e, t) {
	vt(e, pt);
	const n = re(e, D);
	return Qt(e).isoToDate(n, { [t]: !0 })[t];
}
ae(PlainYearMonth, "Temporal.PlainYearMonth");
const Fi = di.prototype.resolvedOptions;
var ZonedDateTime = class {
	constructor(e, t, n = "iso8601") {
		if (arguments.length < 1) throw new TypeError("missing argument: epochNanoseconds is required");
		const r = Lo(e);
		let o = Ve(t);
		const { tzName: i, offsetMinutes: a } = Rt(o);
		if (void 0 === a) {
			const e = hr(i);
			if (!e) throw new RangeError(`unknown time zone ${i}`);
			o = e.identifier;
		} else o = mr(a);
		On(this, r, o, zo(void 0 === n ? "iso8601" : Ve(n)));
	}
	get calendarId() {
		return vt(this, wt), re(this, E);
	}
	get timeZoneId() {
		return vt(this, wt), re(this, $);
	}
	get year() {
		return zi(this, "year");
	}
	get month() {
		return zi(this, "month");
	}
	get monthCode() {
		return zi(this, "monthCode");
	}
	get day() {
		return zi(this, "day");
	}
	get hour() {
		return Ai(this, "hour");
	}
	get minute() {
		return Ai(this, "minute");
	}
	get second() {
		return Ai(this, "second");
	}
	get millisecond() {
		return Ai(this, "millisecond");
	}
	get microsecond() {
		return Ai(this, "microsecond");
	}
	get nanosecond() {
		return Ai(this, "nanosecond");
	}
	get era() {
		return zi(this, "era");
	}
	get eraYear() {
		return zi(this, "eraYear");
	}
	get epochMilliseconds() {
		return vt(this, wt), No(re(this, b), "floor");
	}
	get epochNanoseconds() {
		return vt(this, wt), ko(re(this, b));
	}
	get dayOfWeek() {
		return zi(this, "dayOfWeek");
	}
	get dayOfYear() {
		return zi(this, "dayOfYear");
	}
	get weekOfYear() {
		return zi(this, "weekOfYear")?.week;
	}
	get yearOfWeek() {
		return zi(this, "weekOfYear")?.year;
	}
	get hoursInDay() {
		vt(this, wt);
		const e = re(this, $), t = Hi(this).isoDate, n = Or(t.year, t.month, t.day + 1), r = _n(e, t), o = _n(e, n);
		return Yo(TimeDuration.fromEpochNsDiff(o, r), "hour");
	}
	get daysInWeek() {
		return zi(this, "daysInWeek");
	}
	get daysInMonth() {
		return zi(this, "daysInMonth");
	}
	get daysInYear() {
		return zi(this, "daysInYear");
	}
	get monthsInYear() {
		return zi(this, "monthsInYear");
	}
	get inLeapYear() {
		return zi(this, "inLeapYear");
	}
	get offset() {
		return vt(this, wt), Hn(Fn(re(this, $), re(this, b)));
	}
	get offsetNanoseconds() {
		return vt(this, wt), Fn(re(this, $), re(this, b));
	}
	with(e, t = void 0) {
		if (vt(this, wt), !Ae(e)) throw new TypeError("invalid zoned-date-time-like");
		bt(e);
		const n = re(this, E), r = re(this, $), o = Fn(r, re(this, b)), i = Hi(this);
		let a = {
			...en(n, i.isoDate),
			...i.time,
			offset: Hn(o)
		};
		a = Rn(n, a, tn(n, e, [
			"year",
			"month",
			"monthCode",
			"day"
		], [
			"hour",
			"minute",
			"second",
			"millisecond",
			"microsecond",
			"nanosecond",
			"offset"
		], "partial"));
		const s = Zo(t), c = Pt(s), d = Bt(s, "prefer"), h = on(n, a, Lt(s)), u = sr(a.offset);
		return $n(mn(h.isoDate, h.time, "option", u, r, c, d, !1), r, n);
	}
	withPlainTime(e = void 0) {
		vt(this, wt);
		const t = re(this, $), n = re(this, E), r = Hi(this).isoDate;
		let o;
		return o = void 0 === e ? _n(t, r) : An(t, xt(r, re(hn(e), M)), "compatible"), $n(o, t, n);
	}
	withTimeZone(e) {
		vt(this, wt);
		const t = Bn(e);
		return $n(re(this, b), t, re(this, E));
	}
	withCalendar(e) {
		vt(this, wt);
		const t = kn(e);
		return $n(re(this, b), re(this, $), t);
	}
	add(e, t = void 0) {
		return vt(this, wt), Mo("add", this, e, t);
	}
	subtract(e, t = void 0) {
		return vt(this, wt), Mo("subtract", this, e, t);
	}
	until(e, t = void 0) {
		return vt(this, wt), mo("until", this, e, t);
	}
	since(e, t = void 0) {
		return vt(this, wt), mo("since", this, e, t);
	}
	round(t) {
		if (vt(this, wt), void 0 === t) throw new TypeError("options parameter is required");
		const n = "string" == typeof t ? Fo("smallestUnit", t) : Zo(t), r = Ft(n), o = Ut(n, "halfExpand"), i = Wt(n, "smallestUnit", "time", qt, ["day"]), a = {
			day: 1,
			hour: 24,
			minute: 60,
			second: 60,
			millisecond: 1e3,
			microsecond: 1e3,
			nanosecond: 1e3
		}[i];
		if (Ht(r, a, 1 === a), "nanosecond" === i && 1 === r) return $n(re(this, b), re(this, $), re(this, E));
		const s = re(this, $), c = re(this, b), d = Hi(this);
		let h;
		if ("day" === i) {
			const t = d.isoDate, n = Or(t.year, t.month, t.day + 1), r = _n(s, t), i = _n(s, n), a = import_jsbi_cjs.default.subtract(i, r);
			h = TimeDuration.fromEpochNsDiff(c, r).round(a, o).addToEpochNs(r);
		} else {
			const e = Co(d, r, i, o), t = Fn(s, c);
			h = mn(e.isoDate, e.time, "option", t, s, "compatible", "prefer", !1);
		}
		return $n(h, s, re(this, E));
	}
	equals(t) {
		vt(this, wt);
		const n = fn(t), r = re(this, b), o = re(n, b);
		return !!import_jsbi_cjs.default.equal(import_jsbi_cjs.default.BigInt(r), import_jsbi_cjs.default.BigInt(o)) && !!Zn(re(this, $), re(n, $)) && xn(re(this, E), re(n, E));
	}
	toString(e = void 0) {
		vt(this, wt);
		const t = Zo(e), n = Zt(t), r = zt(t), o = function(e) {
			return Ho(e, "offset", ["auto", "never"], "auto");
		}(t), i = Ut(t, "trunc"), a = Wt(t, "smallestUnit", "time", void 0);
		if ("hour" === a) throw new RangeError("smallestUnit must be a time unit other than \"hour\"");
		const s = function(e) {
			return Ho(e, "timeZoneName", [
				"auto",
				"never",
				"critical"
			], "auto");
		}(t), { precision: c, unit: d, increment: h } = At(a, r);
		return ir(this, c, n, s, o, {
			unit: d,
			increment: h,
			roundingMode: i
		});
	}
	toLocaleString(e = void 0, t = void 0) {
		vt(this, wt);
		const n = Zo(t), r = Object.create(null);
		if (function(e, t, n, r) {
			if (null == t) return;
			const o = Reflect.ownKeys(t);
			for (let i = 0; i < o.length; i++) {
				const a = o[i];
				if (!n.some(((e) => Object.is(e, a))) && Object.prototype.propertyIsEnumerable.call(t, a)) e[a] = t[a];
			}
		}(r, n, ["timeZone"]), void 0 !== n.timeZone) throw new TypeError("ZonedDateTime toLocaleString does not accept a timeZone option");
		if (void 0 === r.year && void 0 === r.month && void 0 === r.day && void 0 === r.era && void 0 === r.weekday && void 0 === r.dateStyle && void 0 === r.hour && void 0 === r.minute && void 0 === r.second && void 0 === r.fractionalSecondDigits && void 0 === r.timeStyle && void 0 === r.dayPeriod && void 0 === r.timeZoneName && (r.timeZoneName = "short"), r.timeZone = re(this, $), ar(r.timeZone)) throw new RangeError("toLocaleString does not currently support offset time zones");
		const o = new di(e, r), i = Fi.call(o).calendar, a = re(this, E);
		if ("iso8601" !== a && "iso8601" !== i && !xn(i, a)) throw new RangeError(`cannot format ZonedDateTime with calendar ${a} in locale with calendar ${i}`);
		return o.format(Cn(re(this, b)));
	}
	toJSON() {
		return vt(this, wt), ir(this, "auto");
	}
	valueOf() {
		qo("ZonedDateTime");
	}
	startOfDay() {
		vt(this, wt);
		const e = re(this, $);
		return $n(_n(e, Hi(this).isoDate), e, re(this, E));
	}
	getTimeZoneTransition(e) {
		vt(this, wt);
		const t = re(this, $);
		if (void 0 === e) throw new TypeError("options parameter is required");
		const n = Ho("string" == typeof e ? Fo("direction", e) : Zo(e), "direction", ["next", "previous"], qt);
		if (void 0 === n) throw new TypeError("direction option is required");
		if (ar(t) || "UTC" === t) return null;
		const r = re(this, b), o = "next" === n ? wr(t, r) : vr(t, r);
		return null === o ? null : $n(o, t, re(this, E));
	}
	toInstant() {
		return vt(this, wt), Cn(re(this, b));
	}
	toPlainDate() {
		return vt(this, wt), pn(Hi(this).isoDate, re(this, E));
	}
	toPlainTime() {
		return vt(this, wt), Tn(Hi(this).time);
	}
	toPlainDateTime() {
		return vt(this, wt), wn(Hi(this), re(this, E));
	}
	static from(e, t = void 0) {
		return fn(e, t);
	}
	static compare(t, n) {
		const r = fn(t), o = fn(n), i = re(r, b), a = re(o, b);
		return import_jsbi_cjs.default.lessThan(import_jsbi_cjs.default.BigInt(i), import_jsbi_cjs.default.BigInt(a)) ? -1 : import_jsbi_cjs.default.greaterThan(import_jsbi_cjs.default.BigInt(i), import_jsbi_cjs.default.BigInt(a)) ? 1 : 0;
	}
};
function Hi(e) {
	return zn(re(e, $), re(e, b));
}
function zi(e, t) {
	vt(e, wt);
	const n = Hi(e).isoDate;
	return Qt(e).isoToDate(n, { [t]: !0 })[t];
}
function Ai(e, t) {
	return vt(e, wt), Hi(e).time[t];
}
ae(ZonedDateTime, "Temporal.ZonedDateTime");
var qi = Object.freeze({
	__proto__: null,
	Duration,
	Instant,
	Now: Bi,
	PlainDate,
	PlainDateTime,
	PlainMonthDay,
	PlainTime,
	PlainYearMonth,
	ZonedDateTime
});
(class LegacyDateImpl {
	toTemporalInstant() {
		return Cn(xo(Date.prototype.valueOf.call(this)));
	}
}).prototype.toTemporalInstant;
const _i = [
	Instant,
	PlainDate,
	PlainDateTime,
	Duration,
	PlainMonthDay,
	PlainTime,
	PlainYearMonth,
	ZonedDateTime
];
for (const e of _i) {
	const t = Object.getOwnPropertyDescriptor(e, "prototype");
	(t.configurable || t.enumerable || t.writable) && (t.configurable = !1, t.enumerable = !1, t.writable = !1, Object.defineProperty(e, "prototype", t));
}
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/common.js
var common_exports = /* @__PURE__ */ __exportAll({
	StringBuffer: () => StringBuffer,
	abstract: () => abstract,
	assert: () => assert,
	checkNotNull: () => checkNotNull,
	clone: () => clone,
	copyWithoutDuplicates: () => copyWithoutDuplicates,
	defineLazyProperty: () => defineLazyProperty,
	getDuplicates: () => getDuplicates,
	isLexical: () => isLexical,
	isSyntactic: () => isSyntactic,
	padLeft: () => padLeft,
	repeat: () => repeat,
	repeatFn: () => repeatFn,
	repeatStr: () => repeatStr,
	unescapeCodePoint: () => unescapeCodePoint,
	unexpectedObjToString: () => unexpectedObjToString
});
const escapeStringFor = {};
for (let c = 0; c < 128; c++) escapeStringFor[c] = String.fromCharCode(c);
escapeStringFor["'".charCodeAt(0)] = "\\'";
escapeStringFor["\"".charCodeAt(0)] = "\\\"";
escapeStringFor["\\".charCodeAt(0)] = "\\\\";
escapeStringFor["\b".charCodeAt(0)] = "\\b";
escapeStringFor["\f".charCodeAt(0)] = "\\f";
escapeStringFor["\n".charCodeAt(0)] = "\\n";
escapeStringFor["\r".charCodeAt(0)] = "\\r";
escapeStringFor["	".charCodeAt(0)] = "\\t";
escapeStringFor["\v".charCodeAt(0)] = "\\v";
function abstract(optMethodName) {
	const methodName = optMethodName || "";
	return function() {
		throw new Error("this method " + methodName + " is abstract! (it has no implementation in class " + this.constructor.name + ")");
	};
}
function assert(cond, message) {
	if (!cond) throw new Error(message || "Assertion failed");
}
function defineLazyProperty(obj, propName, getterFn) {
	let memo;
	Object.defineProperty(obj, propName, { get() {
		if (!memo) memo = getterFn.call(this);
		return memo;
	} });
}
function clone(obj) {
	if (obj) return Object.assign({}, obj);
	return obj;
}
function repeatFn(fn, n) {
	const arr = [];
	while (n-- > 0) arr.push(fn());
	return arr;
}
function repeatStr(str, n) {
	return new Array(n + 1).join(str);
}
function repeat(x, n) {
	return repeatFn(() => x, n);
}
function getDuplicates(array) {
	const duplicates = [];
	for (let idx = 0; idx < array.length; idx++) {
		const x = array[idx];
		if (array.lastIndexOf(x) !== idx && duplicates.indexOf(x) < 0) duplicates.push(x);
	}
	return duplicates;
}
function copyWithoutDuplicates(array) {
	const noDuplicates = [];
	array.forEach((entry) => {
		if (noDuplicates.indexOf(entry) < 0) noDuplicates.push(entry);
	});
	return noDuplicates;
}
function isSyntactic(ruleName) {
	const firstChar = ruleName[0];
	return firstChar === firstChar.toUpperCase();
}
function isLexical(ruleName) {
	return !isSyntactic(ruleName);
}
function padLeft(str, len, optChar) {
	const ch = optChar || " ";
	if (str.length < len) return repeatStr(ch, len - str.length) + str;
	return str;
}
function StringBuffer() {
	this.strings = [];
}
StringBuffer.prototype.append = function(str) {
	this.strings.push(str);
};
StringBuffer.prototype.contents = function() {
	return this.strings.join("");
};
const escapeUnicode = (str) => String.fromCodePoint(parseInt(str, 16));
function unescapeCodePoint(s) {
	if (s.charAt(0) === "\\") switch (s.charAt(1)) {
		case "b": return "\b";
		case "f": return "\f";
		case "n": return "\n";
		case "r": return "\r";
		case "t": return "	";
		case "v": return "\v";
		case "x": return escapeUnicode(s.slice(2, 4));
		case "u": return s.charAt(2) === "{" ? escapeUnicode(s.slice(3, -1)) : escapeUnicode(s.slice(2, 6));
		default: return s.charAt(1);
	}
	else return s;
}
function unexpectedObjToString(obj) {
	if (obj == null) return String(obj);
	const baseToString = Object.prototype.toString.call(obj);
	try {
		let typeName;
		if (obj.constructor && obj.constructor.name) typeName = obj.constructor.name;
		else if (baseToString.indexOf("[object ") === 0) typeName = baseToString.slice(8, -1);
		else typeName = typeof obj;
		return typeName + ": " + JSON.stringify(String(obj));
	} catch (e) {
		return baseToString;
	}
}
function checkNotNull(obj, message = "unexpected null value") {
	if (obj == null) throw new Error(message);
	return obj;
}
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/UnicodeCategories.js
const UnicodeCategories = {
	Lu: /\p{Lu}/u,
	Ll: /\p{Ll}/u,
	Lt: /\p{Lt}/u,
	Lm: /\p{Lm}/u,
	Lo: /\p{Lo}/u,
	Nl: /\p{Nl}/u,
	Nd: /\p{Nd}/u,
	Mn: /\p{Mn}/u,
	Mc: /\p{Mc}/u,
	Pc: /\p{Pc}/u,
	Zs: /\p{Zs}/u,
	L: /\p{Letter}/u,
	Ltmo: /\p{Lt}|\p{Lm}|\p{Lo}/u
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-main.js
var PExpr = class PExpr {
	constructor() {
		if (this.constructor === PExpr) throw new Error("PExpr cannot be instantiated -- it's abstract");
	}
	withSource(interval) {
		if (interval) this.source = interval.trimmed();
		return this;
	}
};
const any = Object.create(PExpr.prototype);
const end = Object.create(PExpr.prototype);
var Terminal = class extends PExpr {
	constructor(obj) {
		super();
		this.obj = obj;
	}
};
var Range = class extends PExpr {
	constructor(from, to) {
		super();
		this.from = from;
		this.to = to;
		this.matchCodePoint = from.length > 1 || to.length > 1;
	}
};
var Param = class extends PExpr {
	constructor(index) {
		super();
		this.index = index;
	}
};
var Alt = class extends PExpr {
	constructor(terms) {
		super();
		this.terms = terms;
	}
};
var Extend = class extends Alt {
	constructor(superGrammar, name, body) {
		const origBody = superGrammar.rules[name].body;
		super([body, origBody]);
		this.superGrammar = superGrammar;
		this.name = name;
		this.body = body;
	}
};
var Splice = class extends Alt {
	constructor(superGrammar, ruleName, beforeTerms, afterTerms) {
		const origBody = superGrammar.rules[ruleName].body;
		super([
			...beforeTerms,
			origBody,
			...afterTerms
		]);
		this.superGrammar = superGrammar;
		this.ruleName = ruleName;
		this.expansionPos = beforeTerms.length;
	}
};
var Seq = class extends PExpr {
	constructor(factors) {
		super();
		this.factors = factors;
	}
};
var Iter = class extends PExpr {
	constructor(expr) {
		super();
		this.expr = expr;
	}
};
var Star = class extends Iter {};
var Plus = class extends Iter {};
var Opt = class extends Iter {};
Star.prototype.operator = "*";
Plus.prototype.operator = "+";
Opt.prototype.operator = "?";
Star.prototype.minNumMatches = 0;
Plus.prototype.minNumMatches = 1;
Opt.prototype.minNumMatches = 0;
Star.prototype.maxNumMatches = Number.POSITIVE_INFINITY;
Plus.prototype.maxNumMatches = Number.POSITIVE_INFINITY;
Opt.prototype.maxNumMatches = 1;
var Not = class extends PExpr {
	constructor(expr) {
		super();
		this.expr = expr;
	}
};
var Lookahead = class extends PExpr {
	constructor(expr) {
		super();
		this.expr = expr;
	}
};
var Lex = class extends PExpr {
	constructor(expr) {
		super();
		this.expr = expr;
	}
};
var Apply = class extends PExpr {
	constructor(ruleName, args = []) {
		super();
		this.ruleName = ruleName;
		this.args = args;
	}
	isSyntactic() {
		return isSyntactic(this.ruleName);
	}
	toMemoKey() {
		if (!this._memoKey) Object.defineProperty(this, "_memoKey", { value: this.toString() });
		return this._memoKey;
	}
};
var UnicodeChar = class extends PExpr {
	constructor(category) {
		super();
		this.category = category;
		this.pattern = UnicodeCategories[category];
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/errors.js
function createError(message, optInterval) {
	let e;
	if (optInterval) {
		e = new Error(optInterval.getLineAndColumnMessage() + message);
		e.shortMessage = message;
		e.interval = optInterval;
	} else e = new Error(message);
	return e;
}
function intervalSourcesDontMatch() {
	return createError("Interval sources don't match");
}
function undeclaredGrammar(grammarName, namespace, interval) {
	return createError(namespace ? `Grammar ${grammarName} is not declared in namespace '${namespace}'` : "Undeclared grammar " + grammarName, interval);
}
function duplicateGrammarDeclaration(grammar, namespace) {
	return createError("Grammar " + grammar.name + " is already declared in this namespace");
}
function grammarDoesNotSupportIncrementalParsing(grammar) {
	return createError(`Grammar '${grammar.name}' does not support incremental parsing`);
}
function undeclaredRule(ruleName, grammarName, optInterval) {
	return createError("Rule " + ruleName + " is not declared in grammar " + grammarName, optInterval);
}
function cannotOverrideUndeclaredRule(ruleName, grammarName, optSource) {
	return createError("Cannot override rule " + ruleName + " because it is not declared in " + grammarName, optSource);
}
function cannotExtendUndeclaredRule(ruleName, grammarName, optSource) {
	return createError("Cannot extend rule " + ruleName + " because it is not declared in " + grammarName, optSource);
}
function duplicateRuleDeclaration(ruleName, grammarName, declGrammarName, optSource) {
	let message = "Duplicate declaration for rule '" + ruleName + "' in grammar '" + grammarName + "'";
	if (grammarName !== declGrammarName) message += " (originally declared in '" + declGrammarName + "')";
	return createError(message, optSource);
}
function wrongNumberOfParameters(ruleName, expected, actual, source) {
	return createError("Wrong number of parameters for rule " + ruleName + " (expected " + expected + ", got " + actual + ")", source);
}
function wrongNumberOfArguments(ruleName, expected, actual, expr) {
	return createError("Wrong number of arguments for rule " + ruleName + " (expected " + expected + ", got " + actual + ")", expr);
}
function duplicateParameterNames(ruleName, duplicates, source) {
	return createError("Duplicate parameter names in rule " + ruleName + ": " + duplicates.join(", "), source);
}
function invalidParameter(ruleName, expr) {
	return createError("Invalid parameter to rule " + ruleName + ": " + expr + " has arity " + expr.getArity() + ", but parameter expressions must have arity 1", expr.source);
}
function applicationOfSyntacticRuleFromLexicalContext(ruleName, applyExpr) {
	return createError("Cannot apply syntactic rule " + ruleName + " from here (inside a lexical context)", applyExpr.source);
}
function applySyntacticWithLexicalRuleApplication(applyExpr) {
	const { ruleName } = applyExpr;
	return createError(`applySyntactic is for syntactic rules, but '${ruleName}' is a lexical rule. NOTE: A _syntactic rule_ is a rule whose name begins with a capital letter. See https://ohmjs.org/d/svl for more details.`, applyExpr.source);
}
function unnecessaryExperimentalApplySyntactic(applyExpr) {
	return createError("applySyntactic is not required here (in a syntactic context)", applyExpr.source);
}
function incorrectArgumentType(expectedType, expr) {
	return createError("Incorrect argument type: expected " + expectedType, expr.source);
}
function multipleSuperSplices(expr) {
	return createError("'...' can appear at most once in a rule body", expr.source);
}
function invalidCodePoint(applyWrapper) {
	const node = applyWrapper._node;
	assert(node && node.isNonterminal() && node.ctorName === "escapeChar_unicodeCodePoint");
	const digitIntervals = applyWrapper.children.slice(1, -1).map((d) => d.source);
	const fullInterval = digitIntervals[0].coverageWith(...digitIntervals.slice(1));
	return createError(`U+${fullInterval.contents} is not a valid Unicode code point`, fullInterval);
}
function kleeneExprHasNullableOperand(kleeneExpr, applicationStack) {
	const actuals = applicationStack.length > 0 ? applicationStack[applicationStack.length - 1].args : [];
	let message = "Nullable expression " + kleeneExpr.expr.substituteParams(actuals) + " is not allowed inside '" + kleeneExpr.operator + "' (possible infinite loop)";
	if (applicationStack.length > 0) {
		const stackTrace = applicationStack.map((app) => new Apply(app.ruleName, app.args)).join("\n");
		message += "\nApplication stack (most recent application last):\n" + stackTrace;
	}
	return createError(message, kleeneExpr.expr.source);
}
function inconsistentArity(ruleName, expected, actual, expr) {
	return createError("Rule " + ruleName + " involves an alternation which has inconsistent arity (expected " + expected + ", got " + actual + ")", expr.source);
}
function multipleErrors(errors) {
	const messages = errors.map((e) => e.message);
	return createError(["Errors:"].concat(messages).join("\n- "), errors[0].interval);
}
function missingSemanticAction(ctorName, name, type, stack) {
	let stackTrace = stack.slice(0, -1).map((info) => {
		const ans = "  " + info[0].name + " > " + info[1];
		return info.length === 3 ? ans + " for '" + info[2] + "'" : ans;
	}).join("\n");
	stackTrace += "\n  " + name + " > " + ctorName;
	let moreInfo = "";
	if (ctorName === "_iter") moreInfo = ["\nNOTE: as of Ohm v16, there is no default action for iteration nodes — see ", "  https://ohmjs.org/d/dsa for details."].join("\n");
	const e = createError([
		`Missing semantic action for '${ctorName}' in ${type} '${name}'.${moreInfo}`,
		"Action stack (most recent call last):",
		stackTrace
	].join("\n"));
	e.name = "missingSemanticAction";
	return e;
}
function throwErrors(errors) {
	if (errors.length === 1) throw errors[0];
	if (errors.length > 1) throw multipleErrors(errors);
}
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/util.js
function padNumbersToEqualLength(arr) {
	let maxLen = 0;
	return arr.map((n) => {
		const str = n.toString();
		maxLen = Math.max(maxLen, str.length);
		return str;
	}).map((s) => padLeft(s, maxLen));
}
function strcpy(dest, src, offset) {
	const origDestLen = dest.length;
	const start = dest.slice(0, offset);
	const end = dest.slice(offset + src.length);
	return (start + src + end).substr(0, origDestLen);
}
function lineAndColumnToMessage(...ranges) {
	const lineAndCol = this;
	const { offset } = lineAndCol;
	const { repeatStr } = common_exports;
	const sb = new StringBuffer();
	sb.append("Line " + lineAndCol.lineNum + ", col " + lineAndCol.colNum + ":\n");
	const lineNumbers = padNumbersToEqualLength([
		lineAndCol.prevLine == null ? 0 : lineAndCol.lineNum - 1,
		lineAndCol.lineNum,
		lineAndCol.nextLine == null ? 0 : lineAndCol.lineNum + 1
	]);
	const appendLine = (num, content, prefix) => {
		sb.append(prefix + lineNumbers[num] + " | " + content + "\n");
	};
	if (lineAndCol.prevLine != null) appendLine(0, lineAndCol.prevLine, "  ");
	appendLine(1, lineAndCol.line, "> ");
	const lineLen = lineAndCol.line.length;
	let indicationLine = repeatStr(" ", lineLen + 1);
	for (let i = 0; i < ranges.length; ++i) {
		let startIdx = ranges[i][0];
		let endIdx = ranges[i][1];
		assert(startIdx >= 0 && startIdx <= endIdx, "range start must be >= 0 and <= end");
		const lineStartOffset = offset - lineAndCol.colNum + 1;
		startIdx = Math.max(0, startIdx - lineStartOffset);
		endIdx = Math.min(endIdx - lineStartOffset, lineLen);
		indicationLine = strcpy(indicationLine, repeatStr("~", endIdx - startIdx), startIdx);
	}
	const gutterWidth = 2 + lineNumbers[1].length + 3;
	sb.append(repeatStr(" ", gutterWidth));
	indicationLine = strcpy(indicationLine, "^", lineAndCol.colNum - 1);
	sb.append(indicationLine.replace(/ +$/, "") + "\n");
	if (lineAndCol.nextLine != null) appendLine(2, lineAndCol.nextLine, "  ");
	return sb.contents();
}
let builtInRulesCallbacks = [];
function awaitBuiltInRules(cb) {
	builtInRulesCallbacks.push(cb);
}
function announceBuiltInRules(grammar) {
	builtInRulesCallbacks.forEach((cb) => {
		cb(grammar);
	});
	builtInRulesCallbacks = null;
}
function getLineAndColumn(str, offset) {
	let lineNum = 1;
	let colNum = 1;
	let currOffset = 0;
	let lineStartOffset = 0;
	let nextLine = null;
	let prevLine = null;
	let prevLineStartOffset = -1;
	while (currOffset < offset) {
		const c = str.charAt(currOffset++);
		if (c === "\n") {
			lineNum++;
			colNum = 1;
			prevLineStartOffset = lineStartOffset;
			lineStartOffset = currOffset;
		} else if (c !== "\r") colNum++;
	}
	let lineEndOffset = str.indexOf("\n", lineStartOffset);
	if (lineEndOffset === -1) lineEndOffset = str.length;
	else {
		const nextLineEndOffset = str.indexOf("\n", lineEndOffset + 1);
		nextLine = nextLineEndOffset === -1 ? str.slice(lineEndOffset) : str.slice(lineEndOffset, nextLineEndOffset);
		nextLine = nextLine.replace(/^\r?\n/, "").replace(/\r$/, "");
	}
	if (prevLineStartOffset >= 0) prevLine = str.slice(prevLineStartOffset, lineStartOffset).replace(/\r?\n$/, "");
	const line = str.slice(lineStartOffset, lineEndOffset).replace(/\r$/, "");
	return {
		offset,
		lineNum,
		colNum,
		line,
		prevLine,
		nextLine,
		toString: lineAndColumnToMessage
	};
}
function getLineAndColumnMessage(str, offset, ...ranges) {
	return getLineAndColumn(str, offset).toString(...ranges);
}
const uniqueId = (() => {
	let idCounter = 0;
	return (prefix) => "" + prefix + idCounter++;
})();
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/Interval.js
var Interval$1 = class Interval$1 {
	constructor(sourceString, startIdx, endIdx) {
		this.sourceString = sourceString;
		this.startIdx = startIdx;
		this.endIdx = endIdx;
	}
	get contents() {
		if (this._contents === void 0) this._contents = this.sourceString.slice(this.startIdx, this.endIdx);
		return this._contents;
	}
	get length() {
		return this.endIdx - this.startIdx;
	}
	coverageWith(...intervals) {
		return Interval$1.coverage(...intervals, this);
	}
	collapsedLeft() {
		return new Interval$1(this.sourceString, this.startIdx, this.startIdx);
	}
	collapsedRight() {
		return new Interval$1(this.sourceString, this.endIdx, this.endIdx);
	}
	getLineAndColumn() {
		return getLineAndColumn(this.sourceString, this.startIdx);
	}
	getLineAndColumnMessage() {
		const range = [this.startIdx, this.endIdx];
		return getLineAndColumnMessage(this.sourceString, this.startIdx, range);
	}
	minus(that) {
		if (this.sourceString !== that.sourceString) throw intervalSourcesDontMatch();
		else if (this.startIdx === that.startIdx && this.endIdx === that.endIdx) return [];
		else if (this.startIdx < that.startIdx && that.endIdx < this.endIdx) return [new Interval$1(this.sourceString, this.startIdx, that.startIdx), new Interval$1(this.sourceString, that.endIdx, this.endIdx)];
		else if (this.startIdx < that.endIdx && that.endIdx < this.endIdx) return [new Interval$1(this.sourceString, that.endIdx, this.endIdx)];
		else if (this.startIdx < that.startIdx && that.startIdx < this.endIdx) return [new Interval$1(this.sourceString, this.startIdx, that.startIdx)];
		else return [this];
	}
	relativeTo(that) {
		if (this.sourceString !== that.sourceString) throw intervalSourcesDontMatch();
		assert(this.startIdx >= that.startIdx && this.endIdx <= that.endIdx, "other interval does not cover this one");
		return new Interval$1(this.sourceString, this.startIdx - that.startIdx, this.endIdx - that.startIdx);
	}
	trimmed() {
		const { contents } = this;
		const startIdx = this.startIdx + contents.match(/^\s*/)[0].length;
		const endIdx = this.endIdx - contents.match(/\s*$/)[0].length;
		return new Interval$1(this.sourceString, startIdx, endIdx);
	}
	subInterval(offset, len) {
		const newStartIdx = this.startIdx + offset;
		return new Interval$1(this.sourceString, newStartIdx, newStartIdx + len);
	}
};
Interval$1.coverage = function(firstInterval, ...intervals) {
	let { startIdx, endIdx } = firstInterval;
	for (const interval of intervals) if (interval.sourceString !== firstInterval.sourceString) throw intervalSourcesDontMatch();
	else {
		startIdx = Math.min(startIdx, interval.startIdx);
		endIdx = Math.max(endIdx, interval.endIdx);
	}
	return new Interval$1(firstInterval.sourceString, startIdx, endIdx);
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/InputStream.js
const MAX_CHAR_CODE = 65535;
var InputStream = class {
	constructor(source) {
		this.source = source;
		this.pos = 0;
		this.examinedLength = 0;
	}
	atEnd() {
		const ans = this.pos >= this.source.length;
		this.examinedLength = Math.max(this.examinedLength, this.pos + 1);
		return ans;
	}
	next() {
		const ans = this.source[this.pos++];
		this.examinedLength = Math.max(this.examinedLength, this.pos);
		return ans;
	}
	nextCharCode() {
		const nextChar = this.next();
		return nextChar && nextChar.charCodeAt(0);
	}
	nextCodePoint() {
		const cp = this.source.slice(this.pos++).codePointAt(0);
		if (cp > MAX_CHAR_CODE) this.pos += 1;
		this.examinedLength = Math.max(this.examinedLength, this.pos);
		return cp;
	}
	matchString(s, optIgnoreCase) {
		let idx;
		if (optIgnoreCase) {
			for (idx = 0; idx < s.length; idx++) {
				const actual = this.next();
				const expected = s[idx];
				if (actual == null || actual.toUpperCase() !== expected.toUpperCase()) return false;
			}
			return true;
		}
		for (idx = 0; idx < s.length; idx++) if (this.next() !== s[idx]) return false;
		return true;
	}
	sourceSlice(startIdx, endIdx) {
		return this.source.slice(startIdx, endIdx);
	}
	interval(startIdx, optEndIdx) {
		return new Interval$1(this.source, startIdx, optEndIdx ? optEndIdx : this.pos);
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/MatchResult.js
var MatchResult = class {
	constructor(matcher, input, startExpr, cst, cstOffset, rightmostFailurePosition, optRecordedFailures) {
		this.matcher = matcher;
		this.input = input;
		this.startExpr = startExpr;
		this._cst = cst;
		this._cstOffset = cstOffset;
		this._rightmostFailurePosition = rightmostFailurePosition;
		this._rightmostFailures = optRecordedFailures;
		if (this.failed()) {
			defineLazyProperty(this, "message", function() {
				const detail = "Expected " + this.getExpectedText();
				return getLineAndColumnMessage(this.input, this.getRightmostFailurePosition()) + detail;
			});
			defineLazyProperty(this, "shortMessage", function() {
				const detail = "expected " + this.getExpectedText();
				const errorInfo = getLineAndColumn(this.input, this.getRightmostFailurePosition());
				return "Line " + errorInfo.lineNum + ", col " + errorInfo.colNum + ": " + detail;
			});
		}
	}
	succeeded() {
		return !!this._cst;
	}
	failed() {
		return !this.succeeded();
	}
	getRightmostFailurePosition() {
		return this._rightmostFailurePosition;
	}
	getRightmostFailures() {
		if (!this._rightmostFailures) {
			this.matcher.setInput(this.input);
			const matchResultWithFailures = this.matcher._match(this.startExpr, {
				tracing: false,
				positionToRecordFailures: this.getRightmostFailurePosition()
			});
			this._rightmostFailures = matchResultWithFailures.getRightmostFailures();
		}
		return this._rightmostFailures;
	}
	toString() {
		return this.succeeded() ? "[match succeeded]" : "[match failed at position " + this.getRightmostFailurePosition() + "]";
	}
	getExpectedText() {
		if (this.succeeded()) throw new Error("cannot get expected text of a successful MatchResult");
		const sb = new StringBuffer();
		let failures = this.getRightmostFailures();
		failures = failures.filter((failure) => !failure.isFluffy());
		for (let idx = 0; idx < failures.length; idx++) {
			if (idx > 0) {
				if (idx === failures.length - 1) sb.append(failures.length > 2 ? ", or " : " or ");
				else sb.append(", ");
			}
			sb.append(failures[idx].toString());
		}
		return sb.contents();
	}
	getInterval() {
		const pos = this.getRightmostFailurePosition();
		return new Interval$1(this.input, pos, pos);
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/PosInfo.js
var PosInfo = class {
	constructor() {
		this.applicationMemoKeyStack = [];
		this.memo = {};
		this.maxExaminedLength = 0;
		this.maxRightmostFailureOffset = -1;
		this.currentLeftRecursion = void 0;
	}
	isActive(application) {
		return this.applicationMemoKeyStack.indexOf(application.toMemoKey()) >= 0;
	}
	enter(application) {
		this.applicationMemoKeyStack.push(application.toMemoKey());
	}
	exit() {
		this.applicationMemoKeyStack.pop();
	}
	startLeftRecursion(headApplication, memoRec) {
		memoRec.isLeftRecursion = true;
		memoRec.headApplication = headApplication;
		memoRec.nextLeftRecursion = this.currentLeftRecursion;
		this.currentLeftRecursion = memoRec;
		const { applicationMemoKeyStack } = this;
		const indexOfFirstInvolvedRule = applicationMemoKeyStack.indexOf(headApplication.toMemoKey()) + 1;
		const involvedApplicationMemoKeys = applicationMemoKeyStack.slice(indexOfFirstInvolvedRule);
		memoRec.isInvolved = function(applicationMemoKey) {
			return involvedApplicationMemoKeys.indexOf(applicationMemoKey) >= 0;
		};
		memoRec.updateInvolvedApplicationMemoKeys = function() {
			for (let idx = indexOfFirstInvolvedRule; idx < applicationMemoKeyStack.length; idx++) {
				const applicationMemoKey = applicationMemoKeyStack[idx];
				if (!this.isInvolved(applicationMemoKey)) involvedApplicationMemoKeys.push(applicationMemoKey);
			}
		};
	}
	endLeftRecursion() {
		this.currentLeftRecursion = this.currentLeftRecursion.nextLeftRecursion;
	}
	shouldUseMemoizedResult(memoRec) {
		if (!memoRec.isLeftRecursion) return true;
		const { applicationMemoKeyStack } = this;
		for (let idx = 0; idx < applicationMemoKeyStack.length; idx++) {
			const applicationMemoKey = applicationMemoKeyStack[idx];
			if (memoRec.isInvolved(applicationMemoKey)) return false;
		}
		return true;
	}
	memoize(memoKey, memoRec) {
		this.memo[memoKey] = memoRec;
		this.maxExaminedLength = Math.max(this.maxExaminedLength, memoRec.examinedLength);
		this.maxRightmostFailureOffset = Math.max(this.maxRightmostFailureOffset, memoRec.rightmostFailureOffset);
		return memoRec;
	}
	clearObsoleteEntries(pos, invalidatedIdx) {
		if (pos + this.maxExaminedLength <= invalidatedIdx) return;
		const { memo } = this;
		this.maxExaminedLength = 0;
		this.maxRightmostFailureOffset = -1;
		Object.keys(memo).forEach((k) => {
			const memoRec = memo[k];
			if (pos + memoRec.examinedLength > invalidatedIdx) delete memo[k];
			else {
				this.maxExaminedLength = Math.max(this.maxExaminedLength, memoRec.examinedLength);
				this.maxRightmostFailureOffset = Math.max(this.maxRightmostFailureOffset, memoRec.rightmostFailureOffset);
			}
		});
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/Trace.js
const BALLOT_X = "✗";
const CHECK_MARK = "✓";
const DOT_OPERATOR = "⋅";
const SYMBOL_FOR_HORIZONTAL_TABULATION = "␉";
const SYMBOL_FOR_LINE_FEED = "␊";
const SYMBOL_FOR_CARRIAGE_RETURN = "␍";
const Flags = {
	succeeded: 1,
	isRootNode: 2,
	isImplicitSpaces: 4,
	isMemoized: 8,
	isHeadOfLeftRecursion: 16,
	terminatesLR: 32
};
function spaces(n) {
	return repeat(" ", n).join("");
}
function getInputExcerpt(input, pos, len) {
	const excerpt = asEscapedString(input.slice(pos, pos + len));
	if (excerpt.length < len) return excerpt + repeat(" ", len - excerpt.length).join("");
	return excerpt;
}
function asEscapedString(obj) {
	if (typeof obj === "string") return obj.replace(/ /g, DOT_OPERATOR).replace(/\t/g, SYMBOL_FOR_HORIZONTAL_TABULATION).replace(/\n/g, SYMBOL_FOR_LINE_FEED).replace(/\r/g, SYMBOL_FOR_CARRIAGE_RETURN);
	return String(obj);
}
var Trace = class Trace {
	constructor(input, pos1, pos2, expr, succeeded, bindings, optChildren) {
		this.input = input;
		this.pos = this.pos1 = pos1;
		this.pos2 = pos2;
		this.source = new Interval$1(input, pos1, pos2);
		this.expr = expr;
		this.bindings = bindings;
		this.children = optChildren || [];
		this.terminatingLREntry = null;
		this._flags = succeeded ? Flags.succeeded : 0;
	}
	get displayString() {
		return this.expr.toDisplayString();
	}
	clone() {
		return this.cloneWithExpr(this.expr);
	}
	cloneWithExpr(expr) {
		const ans = new Trace(this.input, this.pos, this.pos2, expr, this.succeeded, this.bindings, this.children);
		ans.isHeadOfLeftRecursion = this.isHeadOfLeftRecursion;
		ans.isImplicitSpaces = this.isImplicitSpaces;
		ans.isMemoized = this.isMemoized;
		ans.isRootNode = this.isRootNode;
		ans.terminatesLR = this.terminatesLR;
		ans.terminatingLREntry = this.terminatingLREntry;
		return ans;
	}
	recordLRTermination(ruleBodyTrace, value) {
		this.terminatingLREntry = new Trace(this.input, this.pos, this.pos2, this.expr, false, [value], [ruleBodyTrace]);
		this.terminatingLREntry.terminatesLR = true;
	}
	walk(visitorObjOrFn, optThisArg) {
		let visitor = visitorObjOrFn;
		if (typeof visitor === "function") visitor = { enter: visitor };
		function _walk(node, parent, depth) {
			let recurse = true;
			if (visitor.enter) {
				if (visitor.enter.call(optThisArg, node, parent, depth) === Trace.prototype.SKIP) recurse = false;
			}
			if (recurse) {
				node.children.forEach((child) => {
					_walk(child, node, depth + 1);
				});
				if (visitor.exit) visitor.exit.call(optThisArg, node, parent, depth);
			}
		}
		if (this.isRootNode) this.children.forEach((c) => {
			_walk(c, null, 0);
		});
		else _walk(this, null, 0);
	}
	toString() {
		const sb = new StringBuffer();
		this.walk((node, parent, depth) => {
			if (!node) return this.SKIP;
			if (node.expr.constructor.name === "Alt") return;
			sb.append(getInputExcerpt(node.input, node.pos, 10) + spaces(depth * 2 + 1));
			sb.append((node.succeeded ? CHECK_MARK : BALLOT_X) + " " + node.displayString);
			if (node.isHeadOfLeftRecursion) sb.append(" (LR)");
			if (node.succeeded) {
				const contents = asEscapedString(node.source.contents);
				sb.append(" ⇒  ");
				sb.append(typeof contents === "string" ? "\"" + contents + "\"" : contents);
			}
			sb.append("\n");
		});
		return sb.contents();
	}
};
Trace.prototype.SKIP = {};
Object.keys(Flags).forEach((name) => {
	const mask = Flags[name];
	Object.defineProperty(Trace.prototype, name, {
		get() {
			return (this._flags & mask) !== 0;
		},
		set(val) {
			if (val) this._flags |= mask;
			else this._flags &= ~mask;
		}
	});
});
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-allowsSkippingPrecedingSpace.js
PExpr.prototype.allowsSkippingPrecedingSpace = abstract("allowsSkippingPrecedingSpace");
any.allowsSkippingPrecedingSpace = end.allowsSkippingPrecedingSpace = Apply.prototype.allowsSkippingPrecedingSpace = Terminal.prototype.allowsSkippingPrecedingSpace = Range.prototype.allowsSkippingPrecedingSpace = UnicodeChar.prototype.allowsSkippingPrecedingSpace = function() {
	return true;
};
Alt.prototype.allowsSkippingPrecedingSpace = Iter.prototype.allowsSkippingPrecedingSpace = Lex.prototype.allowsSkippingPrecedingSpace = Lookahead.prototype.allowsSkippingPrecedingSpace = Not.prototype.allowsSkippingPrecedingSpace = Param.prototype.allowsSkippingPrecedingSpace = Seq.prototype.allowsSkippingPrecedingSpace = function() {
	return false;
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-assertAllApplicationsAreValid.js
let BuiltInRules;
awaitBuiltInRules((g) => {
	BuiltInRules = g;
});
let lexifyCount;
PExpr.prototype.assertAllApplicationsAreValid = function(ruleName, grammar) {
	lexifyCount = 0;
	this._assertAllApplicationsAreValid(ruleName, grammar);
};
PExpr.prototype._assertAllApplicationsAreValid = abstract("_assertAllApplicationsAreValid");
any._assertAllApplicationsAreValid = end._assertAllApplicationsAreValid = Terminal.prototype._assertAllApplicationsAreValid = Range.prototype._assertAllApplicationsAreValid = Param.prototype._assertAllApplicationsAreValid = UnicodeChar.prototype._assertAllApplicationsAreValid = function(ruleName, grammar) {};
Lex.prototype._assertAllApplicationsAreValid = function(ruleName, grammar) {
	lexifyCount++;
	this.expr._assertAllApplicationsAreValid(ruleName, grammar);
	lexifyCount--;
};
Alt.prototype._assertAllApplicationsAreValid = function(ruleName, grammar) {
	for (let idx = 0; idx < this.terms.length; idx++) this.terms[idx]._assertAllApplicationsAreValid(ruleName, grammar);
};
Seq.prototype._assertAllApplicationsAreValid = function(ruleName, grammar) {
	for (let idx = 0; idx < this.factors.length; idx++) this.factors[idx]._assertAllApplicationsAreValid(ruleName, grammar);
};
Iter.prototype._assertAllApplicationsAreValid = Not.prototype._assertAllApplicationsAreValid = Lookahead.prototype._assertAllApplicationsAreValid = function(ruleName, grammar) {
	this.expr._assertAllApplicationsAreValid(ruleName, grammar);
};
Apply.prototype._assertAllApplicationsAreValid = function(ruleName, grammar, skipSyntacticCheck = false) {
	const ruleInfo = grammar.rules[this.ruleName];
	const isContextSyntactic = isSyntactic(ruleName) && lexifyCount === 0;
	if (!ruleInfo) throw undeclaredRule(this.ruleName, grammar.name, this.source);
	if (!skipSyntacticCheck && isSyntactic(this.ruleName) && !isContextSyntactic) throw applicationOfSyntacticRuleFromLexicalContext(this.ruleName, this);
	const actual = this.args.length;
	const expected = ruleInfo.formals.length;
	if (actual !== expected) throw wrongNumberOfArguments(this.ruleName, expected, actual, this.source);
	const isBuiltInApplySyntactic = BuiltInRules && ruleInfo === BuiltInRules.rules.applySyntactic;
	if (BuiltInRules && ruleInfo === BuiltInRules.rules.caseInsensitive) {
		if (!(this.args[0] instanceof Terminal)) throw incorrectArgumentType("a Terminal (e.g. \"abc\")", this.args[0]);
	}
	if (isBuiltInApplySyntactic) {
		const arg = this.args[0];
		if (!(arg instanceof Apply)) throw incorrectArgumentType("a syntactic rule application", arg);
		if (!isSyntactic(arg.ruleName)) throw applySyntacticWithLexicalRuleApplication(arg);
		if (isContextSyntactic) throw unnecessaryExperimentalApplySyntactic(this);
	}
	this.args.forEach((arg) => {
		arg._assertAllApplicationsAreValid(ruleName, grammar, isBuiltInApplySyntactic);
		if (arg.getArity() !== 1) throw invalidParameter(this.ruleName, arg);
	});
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-assertChoicesHaveUniformArity.js
PExpr.prototype.assertChoicesHaveUniformArity = abstract("assertChoicesHaveUniformArity");
any.assertChoicesHaveUniformArity = end.assertChoicesHaveUniformArity = Terminal.prototype.assertChoicesHaveUniformArity = Range.prototype.assertChoicesHaveUniformArity = Param.prototype.assertChoicesHaveUniformArity = Lex.prototype.assertChoicesHaveUniformArity = UnicodeChar.prototype.assertChoicesHaveUniformArity = function(ruleName) {};
Alt.prototype.assertChoicesHaveUniformArity = function(ruleName) {
	if (this.terms.length === 0) return;
	const arity = this.terms[0].getArity();
	for (let idx = 0; idx < this.terms.length; idx++) {
		const term = this.terms[idx];
		term.assertChoicesHaveUniformArity();
		const otherArity = term.getArity();
		if (arity !== otherArity) throw inconsistentArity(ruleName, arity, otherArity, term);
	}
};
Extend.prototype.assertChoicesHaveUniformArity = function(ruleName) {
	const actualArity = this.terms[0].getArity();
	const expectedArity = this.terms[1].getArity();
	if (actualArity !== expectedArity) throw inconsistentArity(ruleName, expectedArity, actualArity, this.terms[0]);
};
Seq.prototype.assertChoicesHaveUniformArity = function(ruleName) {
	for (let idx = 0; idx < this.factors.length; idx++) this.factors[idx].assertChoicesHaveUniformArity(ruleName);
};
Iter.prototype.assertChoicesHaveUniformArity = function(ruleName) {
	this.expr.assertChoicesHaveUniformArity(ruleName);
};
Not.prototype.assertChoicesHaveUniformArity = function(ruleName) {};
Lookahead.prototype.assertChoicesHaveUniformArity = function(ruleName) {
	this.expr.assertChoicesHaveUniformArity(ruleName);
};
Apply.prototype.assertChoicesHaveUniformArity = function(ruleName) {};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-assertIteratedExprsAreNotNullable.js
PExpr.prototype.assertIteratedExprsAreNotNullable = abstract("assertIteratedExprsAreNotNullable");
any.assertIteratedExprsAreNotNullable = end.assertIteratedExprsAreNotNullable = Terminal.prototype.assertIteratedExprsAreNotNullable = Range.prototype.assertIteratedExprsAreNotNullable = Param.prototype.assertIteratedExprsAreNotNullable = UnicodeChar.prototype.assertIteratedExprsAreNotNullable = function(grammar) {};
Alt.prototype.assertIteratedExprsAreNotNullable = function(grammar) {
	for (let idx = 0; idx < this.terms.length; idx++) this.terms[idx].assertIteratedExprsAreNotNullable(grammar);
};
Seq.prototype.assertIteratedExprsAreNotNullable = function(grammar) {
	for (let idx = 0; idx < this.factors.length; idx++) this.factors[idx].assertIteratedExprsAreNotNullable(grammar);
};
Iter.prototype.assertIteratedExprsAreNotNullable = function(grammar) {
	this.expr.assertIteratedExprsAreNotNullable(grammar);
	if (this.expr.isNullable(grammar)) throw kleeneExprHasNullableOperand(this, []);
};
Opt.prototype.assertIteratedExprsAreNotNullable = Not.prototype.assertIteratedExprsAreNotNullable = Lookahead.prototype.assertIteratedExprsAreNotNullable = Lex.prototype.assertIteratedExprsAreNotNullable = function(grammar) {
	this.expr.assertIteratedExprsAreNotNullable(grammar);
};
Apply.prototype.assertIteratedExprsAreNotNullable = function(grammar) {
	this.args.forEach((arg) => {
		arg.assertIteratedExprsAreNotNullable(grammar);
	});
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/nodes.js
var Node = class {
	constructor(matchLength) {
		this.matchLength = matchLength;
	}
	get ctorName() {
		throw new Error("subclass responsibility");
	}
	numChildren() {
		return this.children ? this.children.length : 0;
	}
	childAt(idx) {
		if (this.children) return this.children[idx];
	}
	indexOfChild(arg) {
		return this.children.indexOf(arg);
	}
	hasChildren() {
		return this.numChildren() > 0;
	}
	hasNoChildren() {
		return !this.hasChildren();
	}
	onlyChild() {
		if (this.numChildren() !== 1) throw new Error("cannot get only child of a node of type " + this.ctorName + " (it has " + this.numChildren() + " children)");
		else return this.firstChild();
	}
	firstChild() {
		if (this.hasNoChildren()) throw new Error("cannot get first child of a " + this.ctorName + " node, which has no children");
		else return this.childAt(0);
	}
	lastChild() {
		if (this.hasNoChildren()) throw new Error("cannot get last child of a " + this.ctorName + " node, which has no children");
		else return this.childAt(this.numChildren() - 1);
	}
	childBefore(child) {
		const childIdx = this.indexOfChild(child);
		if (childIdx < 0) throw new Error("Node.childBefore() called w/ an argument that is not a child");
		else if (childIdx === 0) throw new Error("cannot get child before first child");
		else return this.childAt(childIdx - 1);
	}
	childAfter(child) {
		const childIdx = this.indexOfChild(child);
		if (childIdx < 0) throw new Error("Node.childAfter() called w/ an argument that is not a child");
		else if (childIdx === this.numChildren() - 1) throw new Error("cannot get child after last child");
		else return this.childAt(childIdx + 1);
	}
	isTerminal() {
		return false;
	}
	isNonterminal() {
		return false;
	}
	isIteration() {
		return false;
	}
	isOptional() {
		return false;
	}
};
var TerminalNode = class extends Node {
	get ctorName() {
		return "_terminal";
	}
	isTerminal() {
		return true;
	}
	get primitiveValue() {
		throw new Error("The `primitiveValue` property was removed in Ohm v17.");
	}
};
var NonterminalNode = class extends Node {
	constructor(ruleName, children, childOffsets, matchLength) {
		super(matchLength);
		this.ruleName = ruleName;
		this.children = children;
		this.childOffsets = childOffsets;
	}
	get ctorName() {
		return this.ruleName;
	}
	isNonterminal() {
		return true;
	}
	isLexical() {
		return isLexical(this.ctorName);
	}
	isSyntactic() {
		return isSyntactic(this.ctorName);
	}
};
var IterationNode = class extends Node {
	constructor(children, childOffsets, matchLength, isOptional) {
		super(matchLength);
		this.children = children;
		this.childOffsets = childOffsets;
		this.optional = isOptional;
	}
	get ctorName() {
		return "_iter";
	}
	isIteration() {
		return true;
	}
	isOptional() {
		return this.optional;
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-eval.js
PExpr.prototype.eval = abstract("eval");
any.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	const cp = inputStream.nextCodePoint();
	if (cp !== void 0) {
		state.pushBinding(new TerminalNode(String.fromCodePoint(cp).length), origPos);
		return true;
	} else {
		state.processFailure(origPos, this);
		return false;
	}
};
end.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	if (inputStream.atEnd()) {
		state.pushBinding(new TerminalNode(0), origPos);
		return true;
	} else {
		state.processFailure(origPos, this);
		return false;
	}
};
Terminal.prototype.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	if (!inputStream.matchString(this.obj)) {
		state.processFailure(origPos, this);
		return false;
	} else {
		state.pushBinding(new TerminalNode(this.obj.length), origPos);
		return true;
	}
};
Range.prototype.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	const cp = this.matchCodePoint ? inputStream.nextCodePoint() : inputStream.nextCharCode();
	if (cp !== void 0 && this.from.codePointAt(0) <= cp && cp <= this.to.codePointAt(0)) {
		state.pushBinding(new TerminalNode(String.fromCodePoint(cp).length), origPos);
		return true;
	} else {
		state.processFailure(origPos, this);
		return false;
	}
};
Param.prototype.eval = function(state) {
	return state.eval(state.currentApplication().args[this.index]);
};
Lex.prototype.eval = function(state) {
	state.enterLexifiedContext();
	const ans = state.eval(this.expr);
	state.exitLexifiedContext();
	return ans;
};
Alt.prototype.eval = function(state) {
	for (let idx = 0; idx < this.terms.length; idx++) if (state.eval(this.terms[idx])) return true;
	return false;
};
Seq.prototype.eval = function(state) {
	for (let idx = 0; idx < this.factors.length; idx++) {
		const factor = this.factors[idx];
		if (!state.eval(factor)) return false;
	}
	return true;
};
Iter.prototype.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	const arity = this.getArity();
	const cols = [];
	const colOffsets = [];
	while (cols.length < arity) {
		cols.push([]);
		colOffsets.push([]);
	}
	let numMatches = 0;
	let prevPos = origPos;
	let idx;
	while (numMatches < this.maxNumMatches && state.eval(this.expr)) {
		if (inputStream.pos === prevPos) throw kleeneExprHasNullableOperand(this, state._applicationStack);
		prevPos = inputStream.pos;
		numMatches++;
		const row = state._bindings.splice(state._bindings.length - arity, arity);
		const rowOffsets = state._bindingOffsets.splice(state._bindingOffsets.length - arity, arity);
		for (idx = 0; idx < row.length; idx++) {
			cols[idx].push(row[idx]);
			colOffsets[idx].push(rowOffsets[idx]);
		}
	}
	if (numMatches < this.minNumMatches) return false;
	let offset = state.posToOffset(origPos);
	let matchLength = 0;
	if (numMatches > 0) {
		const lastCol = cols[arity - 1];
		const lastColOffsets = colOffsets[arity - 1];
		const endOffset = lastColOffsets[lastColOffsets.length - 1] + lastCol[lastCol.length - 1].matchLength;
		offset = colOffsets[0][0];
		matchLength = endOffset - offset;
	}
	const isOptional = this instanceof Opt;
	for (idx = 0; idx < cols.length; idx++) {
		state._bindings.push(new IterationNode(cols[idx], colOffsets[idx], matchLength, isOptional));
		state._bindingOffsets.push(offset);
	}
	return true;
};
Not.prototype.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	state.pushFailuresInfo();
	const ans = state.eval(this.expr);
	state.popFailuresInfo();
	if (ans) {
		state.processFailure(origPos, this);
		return false;
	}
	inputStream.pos = origPos;
	return true;
};
Lookahead.prototype.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	if (state.eval(this.expr)) {
		inputStream.pos = origPos;
		return true;
	} else return false;
};
Apply.prototype.eval = function(state) {
	const caller = state.currentApplication();
	const actuals = caller ? caller.args : [];
	const app = this.substituteParams(actuals);
	const posInfo = state.getCurrentPosInfo();
	if (posInfo.isActive(app)) return app.handleCycle(state);
	const memoKey = app.toMemoKey();
	const memoRec = posInfo.memo[memoKey];
	if (memoRec && posInfo.shouldUseMemoizedResult(memoRec)) {
		if (state.hasNecessaryInfo(memoRec)) return state.useMemoizedResult(state.inputStream.pos, memoRec);
		delete posInfo.memo[memoKey];
	}
	return app.reallyEval(state);
};
Apply.prototype.handleCycle = function(state) {
	const posInfo = state.getCurrentPosInfo();
	const { currentLeftRecursion } = posInfo;
	const memoKey = this.toMemoKey();
	let memoRec = posInfo.memo[memoKey];
	if (currentLeftRecursion && currentLeftRecursion.headApplication.toMemoKey() === memoKey) memoRec.updateInvolvedApplicationMemoKeys();
	else if (!memoRec) {
		memoRec = posInfo.memoize(memoKey, {
			matchLength: 0,
			examinedLength: 0,
			value: false,
			rightmostFailureOffset: -1
		});
		posInfo.startLeftRecursion(this, memoRec);
	}
	return state.useMemoizedResult(state.inputStream.pos, memoRec);
};
Apply.prototype.reallyEval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	const origPosInfo = state.getCurrentPosInfo();
	const ruleInfo = state.grammar.rules[this.ruleName];
	const { body } = ruleInfo;
	const { description } = ruleInfo;
	state.enterApplication(origPosInfo, this);
	if (description) state.pushFailuresInfo();
	const origInputStreamExaminedLength = inputStream.examinedLength;
	inputStream.examinedLength = 0;
	let value = this.evalOnce(body, state);
	const currentLR = origPosInfo.currentLeftRecursion;
	const memoKey = this.toMemoKey();
	const isHeadOfLeftRecursion = currentLR && currentLR.headApplication.toMemoKey() === memoKey;
	let memoRec;
	if (state.doNotMemoize) state.doNotMemoize = false;
	else if (isHeadOfLeftRecursion) {
		value = this.growSeedResult(body, state, origPos, currentLR, value);
		origPosInfo.endLeftRecursion();
		memoRec = currentLR;
		memoRec.examinedLength = inputStream.examinedLength - origPos;
		memoRec.rightmostFailureOffset = state._getRightmostFailureOffset();
		origPosInfo.memoize(memoKey, memoRec);
	} else if (!currentLR || !currentLR.isInvolved(memoKey)) memoRec = origPosInfo.memoize(memoKey, {
		matchLength: inputStream.pos - origPos,
		examinedLength: inputStream.examinedLength - origPos,
		value,
		failuresAtRightmostPosition: state.cloneRecordedFailures(),
		rightmostFailureOffset: state._getRightmostFailureOffset()
	});
	const succeeded = !!value;
	if (description) {
		state.popFailuresInfo();
		if (!succeeded) state.processFailure(origPos, this);
		if (memoRec) memoRec.failuresAtRightmostPosition = state.cloneRecordedFailures();
	}
	if (state.isTracing() && memoRec) {
		const entry = state.getTraceEntry(origPos, this, succeeded, succeeded ? [value] : []);
		if (isHeadOfLeftRecursion) {
			assert(entry.terminatingLREntry != null || !succeeded);
			entry.isHeadOfLeftRecursion = true;
		}
		memoRec.traceEntry = entry;
	}
	inputStream.examinedLength = Math.max(inputStream.examinedLength, origInputStreamExaminedLength);
	state.exitApplication(origPosInfo, value);
	return succeeded;
};
Apply.prototype.evalOnce = function(expr, state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	if (state.eval(expr)) {
		const arity = expr.getArity();
		const bindings = state._bindings.splice(state._bindings.length - arity, arity);
		const offsets = state._bindingOffsets.splice(state._bindingOffsets.length - arity, arity);
		const matchLength = inputStream.pos - origPos;
		return new NonterminalNode(this.ruleName, bindings, offsets, matchLength);
	} else return false;
};
Apply.prototype.growSeedResult = function(body, state, origPos, lrMemoRec, newValue) {
	if (!newValue) return false;
	const { inputStream } = state;
	while (true) {
		lrMemoRec.matchLength = inputStream.pos - origPos;
		lrMemoRec.value = newValue;
		lrMemoRec.failuresAtRightmostPosition = state.cloneRecordedFailures();
		if (state.isTracing()) {
			const seedTrace = state.trace[state.trace.length - 1];
			lrMemoRec.traceEntry = new Trace(state.input, origPos, inputStream.pos, this, true, [newValue], [seedTrace.clone()]);
		}
		inputStream.pos = origPos;
		newValue = this.evalOnce(body, state);
		if (inputStream.pos - origPos <= lrMemoRec.matchLength) break;
		if (state.isTracing()) state.trace.splice(-2, 1);
	}
	if (state.isTracing()) lrMemoRec.traceEntry.recordLRTermination(state.trace.pop(), newValue);
	inputStream.pos = origPos + lrMemoRec.matchLength;
	return lrMemoRec.value;
};
UnicodeChar.prototype.eval = function(state) {
	const { inputStream } = state;
	const origPos = inputStream.pos;
	const ch = inputStream.next();
	if (ch && this.pattern.test(ch)) {
		state.pushBinding(new TerminalNode(ch.length), origPos);
		return true;
	} else {
		state.processFailure(origPos, this);
		return false;
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-getArity.js
PExpr.prototype.getArity = abstract("getArity");
any.getArity = end.getArity = Terminal.prototype.getArity = Range.prototype.getArity = Param.prototype.getArity = Apply.prototype.getArity = UnicodeChar.prototype.getArity = function() {
	return 1;
};
Alt.prototype.getArity = function() {
	return this.terms.length === 0 ? 0 : this.terms[0].getArity();
};
Seq.prototype.getArity = function() {
	let arity = 0;
	for (let idx = 0; idx < this.factors.length; idx++) arity += this.factors[idx].getArity();
	return arity;
};
Iter.prototype.getArity = function() {
	return this.expr.getArity();
};
Not.prototype.getArity = function() {
	return 0;
};
Lookahead.prototype.getArity = Lex.prototype.getArity = function() {
	return this.expr.getArity();
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-outputRecipe.js
function getMetaInfo(expr, grammarInterval) {
	const metaInfo = {};
	if (expr.source && grammarInterval) {
		const adjusted = expr.source.relativeTo(grammarInterval);
		metaInfo.sourceInterval = [adjusted.startIdx, adjusted.endIdx];
	}
	return metaInfo;
}
PExpr.prototype.outputRecipe = abstract("outputRecipe");
any.outputRecipe = function(formals, grammarInterval) {
	return ["any", getMetaInfo(this, grammarInterval)];
};
end.outputRecipe = function(formals, grammarInterval) {
	return ["end", getMetaInfo(this, grammarInterval)];
};
Terminal.prototype.outputRecipe = function(formals, grammarInterval) {
	return [
		"terminal",
		getMetaInfo(this, grammarInterval),
		this.obj
	];
};
Range.prototype.outputRecipe = function(formals, grammarInterval) {
	return [
		"range",
		getMetaInfo(this, grammarInterval),
		this.from,
		this.to
	];
};
Param.prototype.outputRecipe = function(formals, grammarInterval) {
	return [
		"param",
		getMetaInfo(this, grammarInterval),
		this.index
	];
};
Alt.prototype.outputRecipe = function(formals, grammarInterval) {
	return ["alt", getMetaInfo(this, grammarInterval)].concat(this.terms.map((term) => term.outputRecipe(formals, grammarInterval)));
};
Extend.prototype.outputRecipe = function(formals, grammarInterval) {
	return this.terms[0].outputRecipe(formals, grammarInterval);
};
Splice.prototype.outputRecipe = function(formals, grammarInterval) {
	const beforeTerms = this.terms.slice(0, this.expansionPos);
	const afterTerms = this.terms.slice(this.expansionPos + 1);
	return [
		"splice",
		getMetaInfo(this, grammarInterval),
		beforeTerms.map((term) => term.outputRecipe(formals, grammarInterval)),
		afterTerms.map((term) => term.outputRecipe(formals, grammarInterval))
	];
};
Seq.prototype.outputRecipe = function(formals, grammarInterval) {
	return ["seq", getMetaInfo(this, grammarInterval)].concat(this.factors.map((factor) => factor.outputRecipe(formals, grammarInterval)));
};
Star.prototype.outputRecipe = Plus.prototype.outputRecipe = Opt.prototype.outputRecipe = Not.prototype.outputRecipe = Lookahead.prototype.outputRecipe = Lex.prototype.outputRecipe = function(formals, grammarInterval) {
	return [
		this.constructor.name.toLowerCase(),
		getMetaInfo(this, grammarInterval),
		this.expr.outputRecipe(formals, grammarInterval)
	];
};
Apply.prototype.outputRecipe = function(formals, grammarInterval) {
	return [
		"app",
		getMetaInfo(this, grammarInterval),
		this.ruleName,
		this.args.map((arg) => arg.outputRecipe(formals, grammarInterval))
	];
};
UnicodeChar.prototype.outputRecipe = function(formals, grammarInterval) {
	return [
		"unicodeChar",
		getMetaInfo(this, grammarInterval),
		this.category
	];
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-introduceParams.js
PExpr.prototype.introduceParams = abstract("introduceParams");
any.introduceParams = end.introduceParams = Terminal.prototype.introduceParams = Range.prototype.introduceParams = Param.prototype.introduceParams = UnicodeChar.prototype.introduceParams = function(formals) {
	return this;
};
Alt.prototype.introduceParams = function(formals) {
	this.terms.forEach((term, idx, terms) => {
		terms[idx] = term.introduceParams(formals);
	});
	return this;
};
Seq.prototype.introduceParams = function(formals) {
	this.factors.forEach((factor, idx, factors) => {
		factors[idx] = factor.introduceParams(formals);
	});
	return this;
};
Iter.prototype.introduceParams = Not.prototype.introduceParams = Lookahead.prototype.introduceParams = Lex.prototype.introduceParams = function(formals) {
	this.expr = this.expr.introduceParams(formals);
	return this;
};
Apply.prototype.introduceParams = function(formals) {
	const index = formals.indexOf(this.ruleName);
	if (index >= 0) {
		if (this.args.length > 0) throw new Error("Parameterized rules cannot be passed as arguments to another rule.");
		return new Param(index).withSource(this.source);
	} else {
		this.args.forEach((arg, idx, args) => {
			args[idx] = arg.introduceParams(formals);
		});
		return this;
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-isNullable.js
PExpr.prototype.isNullable = function(grammar) {
	return this._isNullable(grammar, Object.create(null));
};
PExpr.prototype._isNullable = abstract("_isNullable");
any._isNullable = Range.prototype._isNullable = Param.prototype._isNullable = Plus.prototype._isNullable = UnicodeChar.prototype._isNullable = function(grammar, memo) {
	return false;
};
end._isNullable = function(grammar, memo) {
	return true;
};
Terminal.prototype._isNullable = function(grammar, memo) {
	if (typeof this.obj === "string") return this.obj === "";
	else return false;
};
Alt.prototype._isNullable = function(grammar, memo) {
	return this.terms.length === 0 || this.terms.some((term) => term._isNullable(grammar, memo));
};
Seq.prototype._isNullable = function(grammar, memo) {
	return this.factors.every((factor) => factor._isNullable(grammar, memo));
};
Star.prototype._isNullable = Opt.prototype._isNullable = Not.prototype._isNullable = Lookahead.prototype._isNullable = function(grammar, memo) {
	return true;
};
Lex.prototype._isNullable = function(grammar, memo) {
	return this.expr._isNullable(grammar, memo);
};
Apply.prototype._isNullable = function(grammar, memo) {
	const key = this.toMemoKey();
	if (!Object.prototype.hasOwnProperty.call(memo, key)) {
		const { body } = grammar.rules[this.ruleName];
		const inlined = body.substituteParams(this.args);
		memo[key] = false;
		memo[key] = inlined._isNullable(grammar, memo);
	}
	return memo[key];
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-substituteParams.js
PExpr.prototype.substituteParams = abstract("substituteParams");
any.substituteParams = end.substituteParams = Terminal.prototype.substituteParams = Range.prototype.substituteParams = UnicodeChar.prototype.substituteParams = function(actuals) {
	return this;
};
Param.prototype.substituteParams = function(actuals) {
	return checkNotNull(actuals[this.index]);
};
Alt.prototype.substituteParams = function(actuals) {
	return new Alt(this.terms.map((term) => term.substituteParams(actuals)));
};
Seq.prototype.substituteParams = function(actuals) {
	return new Seq(this.factors.map((factor) => factor.substituteParams(actuals)));
};
Iter.prototype.substituteParams = Not.prototype.substituteParams = Lookahead.prototype.substituteParams = Lex.prototype.substituteParams = function(actuals) {
	return new this.constructor(this.expr.substituteParams(actuals));
};
Apply.prototype.substituteParams = function(actuals) {
	if (this.args.length === 0) return this;
	else {
		const args = this.args.map((arg) => arg.substituteParams(actuals));
		return new Apply(this.ruleName, args);
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-toArgumentNameList.js
function isRestrictedJSIdentifier(str) {
	return /^[a-zA-Z_$][0-9a-zA-Z_$]*$/.test(str);
}
function resolveDuplicatedNames(argumentNameList) {
	const count = Object.create(null);
	argumentNameList.forEach((argName) => {
		count[argName] = (count[argName] || 0) + 1;
	});
	Object.keys(count).forEach((dupArgName) => {
		if (count[dupArgName] <= 1) return;
		let subscript = 1;
		argumentNameList.forEach((argName, idx) => {
			if (argName === dupArgName) argumentNameList[idx] = argName + "_" + subscript++;
		});
	});
}
PExpr.prototype.toArgumentNameList = abstract("toArgumentNameList");
any.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return ["any"];
};
end.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return ["end"];
};
Terminal.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	if (typeof this.obj === "string" && /^[_a-zA-Z0-9]+$/.test(this.obj)) return ["_" + this.obj];
	else return ["$" + firstArgIndex];
};
Range.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	let argName = this.from + "_to_" + this.to;
	if (!isRestrictedJSIdentifier(argName)) argName = "_" + argName;
	if (!isRestrictedJSIdentifier(argName)) argName = "$" + firstArgIndex;
	return [argName];
};
Alt.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	const termArgNameLists = this.terms.map((term) => term.toArgumentNameList(firstArgIndex, true));
	const argumentNameList = [];
	const numArgs = termArgNameLists[0].length;
	for (let colIdx = 0; colIdx < numArgs; colIdx++) {
		const col = [];
		for (let rowIdx = 0; rowIdx < this.terms.length; rowIdx++) col.push(termArgNameLists[rowIdx][colIdx]);
		const uniqueNames = copyWithoutDuplicates(col);
		argumentNameList.push(uniqueNames.join("_or_"));
	}
	if (!noDupCheck) resolveDuplicatedNames(argumentNameList);
	return argumentNameList;
};
Seq.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	let argumentNameList = [];
	this.factors.forEach((factor) => {
		const factorArgumentNameList = factor.toArgumentNameList(firstArgIndex, true);
		argumentNameList = argumentNameList.concat(factorArgumentNameList);
		firstArgIndex += factorArgumentNameList.length;
	});
	if (!noDupCheck) resolveDuplicatedNames(argumentNameList);
	return argumentNameList;
};
Iter.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	const argumentNameList = this.expr.toArgumentNameList(firstArgIndex, noDupCheck).map((exprArgumentString) => exprArgumentString[exprArgumentString.length - 1] === "s" ? exprArgumentString + "es" : exprArgumentString + "s");
	if (!noDupCheck) resolveDuplicatedNames(argumentNameList);
	return argumentNameList;
};
Opt.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return this.expr.toArgumentNameList(firstArgIndex, noDupCheck).map((argName) => {
		return "opt" + argName[0].toUpperCase() + argName.slice(1);
	});
};
Not.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return [];
};
Lookahead.prototype.toArgumentNameList = Lex.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return this.expr.toArgumentNameList(firstArgIndex, noDupCheck);
};
Apply.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return [this.ruleName];
};
UnicodeChar.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return ["$" + firstArgIndex];
};
Param.prototype.toArgumentNameList = function(firstArgIndex, noDupCheck) {
	return ["param" + this.index];
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-toDisplayString.js
PExpr.prototype.toDisplayString = abstract("toDisplayString");
Alt.prototype.toDisplayString = Seq.prototype.toDisplayString = function() {
	if (this.source) return this.source.trimmed().contents;
	return "[" + this.constructor.name + "]";
};
any.toDisplayString = end.toDisplayString = Iter.prototype.toDisplayString = Not.prototype.toDisplayString = Lookahead.prototype.toDisplayString = Lex.prototype.toDisplayString = Terminal.prototype.toDisplayString = Range.prototype.toDisplayString = Param.prototype.toDisplayString = function() {
	return this.toString();
};
Apply.prototype.toDisplayString = function() {
	if (this.args.length > 0) {
		const ps = this.args.map((arg) => arg.toDisplayString());
		return this.ruleName + "<" + ps.join(",") + ">";
	} else return this.ruleName;
};
UnicodeChar.prototype.toDisplayString = function() {
	return "Unicode [" + this.category + "] character";
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/Failure.js
function isValidType(type) {
	return type === "description" || type === "string" || type === "code";
}
var Failure = class Failure {
	constructor(pexpr, text, type) {
		if (!isValidType(type)) throw new Error("invalid Failure type: " + type);
		this.pexpr = pexpr;
		this.text = text;
		this.type = type;
		this.fluffy = false;
	}
	getPExpr() {
		return this.pexpr;
	}
	getText() {
		return this.text;
	}
	getType() {
		return this.type;
	}
	isDescription() {
		return this.type === "description";
	}
	isStringTerminal() {
		return this.type === "string";
	}
	isCode() {
		return this.type === "code";
	}
	isFluffy() {
		return this.fluffy;
	}
	makeFluffy() {
		this.fluffy = true;
	}
	clearFluffy() {
		this.fluffy = false;
	}
	subsumes(that) {
		return this.getText() === that.getText() && this.type === that.type && (!this.isFluffy() || this.isFluffy() && that.isFluffy());
	}
	toString() {
		return this.type === "string" ? JSON.stringify(this.getText()) : this.getText();
	}
	clone() {
		const failure = new Failure(this.pexpr, this.text, this.type);
		if (this.isFluffy()) failure.makeFluffy();
		return failure;
	}
	toKey() {
		return this.toString() + "#" + this.type;
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-toFailure.js
PExpr.prototype.toFailure = abstract("toFailure");
any.toFailure = function(grammar) {
	return new Failure(this, "any object", "description");
};
end.toFailure = function(grammar) {
	return new Failure(this, "end of input", "description");
};
Terminal.prototype.toFailure = function(grammar) {
	return new Failure(this, this.obj, "string");
};
Range.prototype.toFailure = function(grammar) {
	return new Failure(this, JSON.stringify(this.from) + ".." + JSON.stringify(this.to), "code");
};
Not.prototype.toFailure = function(grammar) {
	const description = this.expr === any ? "nothing" : "not " + this.expr.toFailure(grammar);
	return new Failure(this, description, "description");
};
Lookahead.prototype.toFailure = function(grammar) {
	return this.expr.toFailure(grammar);
};
Apply.prototype.toFailure = function(grammar) {
	let { description } = grammar.rules[this.ruleName];
	if (!description) description = (/^[aeiouAEIOU]/.test(this.ruleName) ? "an" : "a") + " " + this.ruleName;
	return new Failure(this, description, "description");
};
UnicodeChar.prototype.toFailure = function(grammar) {
	return new Failure(this, "a Unicode [" + this.category + "] character", "description");
};
Alt.prototype.toFailure = function(grammar) {
	const description = "(" + this.terms.map((t) => t.toFailure(grammar)).join(" or ") + ")";
	return new Failure(this, description, "description");
};
Seq.prototype.toFailure = function(grammar) {
	const description = "(" + this.factors.map((f) => f.toFailure(grammar)).join(" ") + ")";
	return new Failure(this, description, "description");
};
Iter.prototype.toFailure = function(grammar) {
	const description = "(" + this.expr.toFailure(grammar) + this.operator + ")";
	return new Failure(this, description, "description");
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/pexprs-toString.js
PExpr.prototype.toString = abstract("toString");
any.toString = function() {
	return "any";
};
end.toString = function() {
	return "end";
};
Terminal.prototype.toString = function() {
	return JSON.stringify(this.obj);
};
Range.prototype.toString = function() {
	return JSON.stringify(this.from) + ".." + JSON.stringify(this.to);
};
Param.prototype.toString = function() {
	return "$" + this.index;
};
Lex.prototype.toString = function() {
	return "#(" + this.expr.toString() + ")";
};
Alt.prototype.toString = function() {
	return this.terms.length === 1 ? this.terms[0].toString() : "(" + this.terms.map((term) => term.toString()).join(" | ") + ")";
};
Seq.prototype.toString = function() {
	return this.factors.length === 1 ? this.factors[0].toString() : "(" + this.factors.map((factor) => factor.toString()).join(" ") + ")";
};
Iter.prototype.toString = function() {
	return this.expr + this.operator;
};
Not.prototype.toString = function() {
	return "~" + this.expr;
};
Lookahead.prototype.toString = function() {
	return "&" + this.expr;
};
Apply.prototype.toString = function() {
	if (this.args.length > 0) {
		const ps = this.args.map((arg) => arg.toString());
		return this.ruleName + "<" + ps.join(",") + ">";
	} else return this.ruleName;
};
UnicodeChar.prototype.toString = function() {
	return "\\p{" + this.category + "}";
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/CaseInsensitiveTerminal.js
var CaseInsensitiveTerminal = class CaseInsensitiveTerminal extends PExpr {
	constructor(param) {
		super();
		this.obj = param;
	}
	_getString(state) {
		const terminal = state.currentApplication().args[this.obj.index];
		assert(terminal instanceof Terminal, "expected a Terminal expression");
		return terminal.obj;
	}
	allowsSkippingPrecedingSpace() {
		return true;
	}
	eval(state) {
		const { inputStream } = state;
		const origPos = inputStream.pos;
		const matchStr = this._getString(state);
		if (!inputStream.matchString(matchStr, true)) {
			state.processFailure(origPos, this);
			return false;
		} else {
			state.pushBinding(new TerminalNode(matchStr.length), origPos);
			return true;
		}
	}
	getArity() {
		return 1;
	}
	substituteParams(actuals) {
		return new CaseInsensitiveTerminal(this.obj.substituteParams(actuals));
	}
	toDisplayString() {
		return this.obj.toDisplayString() + " (case-insensitive)";
	}
	toFailure(grammar) {
		return new Failure(this, this.obj.toFailure(grammar) + " (case-insensitive)", "description");
	}
	_isNullable(grammar, memo) {
		return this.obj._isNullable(grammar, memo);
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/MatchState.js
let builtInApplySyntacticBody;
awaitBuiltInRules((builtInRules) => {
	builtInApplySyntacticBody = builtInRules.rules.applySyntactic.body;
});
const applySpaces = new Apply("spaces");
var MatchState = class {
	constructor(matcher, startExpr, optPositionToRecordFailures) {
		this.matcher = matcher;
		this.startExpr = startExpr;
		this.grammar = matcher.grammar;
		this.input = matcher.getInput();
		this.inputStream = new InputStream(this.input);
		this.memoTable = matcher._memoTable;
		this.userData = void 0;
		this.doNotMemoize = false;
		this._bindings = [];
		this._bindingOffsets = [];
		this._applicationStack = [];
		this._posStack = [0];
		this.inLexifiedContextStack = [false];
		this.rightmostFailurePosition = -1;
		this._rightmostFailurePositionStack = [];
		this._recordedFailuresStack = [];
		if (optPositionToRecordFailures !== void 0) {
			this.positionToRecordFailures = optPositionToRecordFailures;
			this.recordedFailures = Object.create(null);
		}
	}
	posToOffset(pos) {
		return pos - this._posStack[this._posStack.length - 1];
	}
	enterApplication(posInfo, app) {
		this._posStack.push(this.inputStream.pos);
		this._applicationStack.push(app);
		this.inLexifiedContextStack.push(false);
		posInfo.enter(app);
		this._rightmostFailurePositionStack.push(this.rightmostFailurePosition);
		this.rightmostFailurePosition = -1;
	}
	exitApplication(posInfo, optNode) {
		const origPos = this._posStack.pop();
		this._applicationStack.pop();
		this.inLexifiedContextStack.pop();
		posInfo.exit();
		this.rightmostFailurePosition = Math.max(this.rightmostFailurePosition, this._rightmostFailurePositionStack.pop());
		if (optNode) this.pushBinding(optNode, origPos);
	}
	enterLexifiedContext() {
		this.inLexifiedContextStack.push(true);
	}
	exitLexifiedContext() {
		this.inLexifiedContextStack.pop();
	}
	currentApplication() {
		return this._applicationStack[this._applicationStack.length - 1];
	}
	inSyntacticContext() {
		const currentApplication = this.currentApplication();
		if (currentApplication) return currentApplication.isSyntactic() && !this.inLexifiedContext();
		else return this.startExpr.factors[0].isSyntactic();
	}
	inLexifiedContext() {
		return this.inLexifiedContextStack[this.inLexifiedContextStack.length - 1];
	}
	skipSpaces() {
		this.pushFailuresInfo();
		this.eval(applySpaces);
		this.popBinding();
		this.popFailuresInfo();
		return this.inputStream.pos;
	}
	skipSpacesIfInSyntacticContext() {
		return this.inSyntacticContext() ? this.skipSpaces() : this.inputStream.pos;
	}
	maybeSkipSpacesBefore(expr) {
		if (expr.allowsSkippingPrecedingSpace() && expr !== applySpaces) return this.skipSpacesIfInSyntacticContext();
		else return this.inputStream.pos;
	}
	pushBinding(node, origPos) {
		this._bindings.push(node);
		this._bindingOffsets.push(this.posToOffset(origPos));
	}
	popBinding() {
		this._bindings.pop();
		this._bindingOffsets.pop();
	}
	numBindings() {
		return this._bindings.length;
	}
	truncateBindings(newLength) {
		while (this._bindings.length > newLength) this.popBinding();
	}
	getCurrentPosInfo() {
		return this.getPosInfo(this.inputStream.pos);
	}
	getPosInfo(pos) {
		let posInfo = this.memoTable[pos];
		if (!posInfo) posInfo = this.memoTable[pos] = new PosInfo();
		return posInfo;
	}
	processFailure(pos, expr) {
		this.rightmostFailurePosition = Math.max(this.rightmostFailurePosition, pos);
		if (this.recordedFailures && pos === this.positionToRecordFailures) {
			const app = this.currentApplication();
			if (app) expr = expr.substituteParams(app.args);
			this.recordFailure(expr.toFailure(this.grammar), false);
		}
	}
	recordFailure(failure, shouldCloneIfNew) {
		const key = failure.toKey();
		if (!this.recordedFailures[key]) this.recordedFailures[key] = shouldCloneIfNew ? failure.clone() : failure;
		else if (this.recordedFailures[key].isFluffy() && !failure.isFluffy()) this.recordedFailures[key].clearFluffy();
	}
	recordFailures(failures, shouldCloneIfNew) {
		Object.keys(failures).forEach((key) => {
			this.recordFailure(failures[key], shouldCloneIfNew);
		});
	}
	cloneRecordedFailures() {
		if (!this.recordedFailures) return;
		const ans = Object.create(null);
		Object.keys(this.recordedFailures).forEach((key) => {
			ans[key] = this.recordedFailures[key].clone();
		});
		return ans;
	}
	getRightmostFailurePosition() {
		return this.rightmostFailurePosition;
	}
	_getRightmostFailureOffset() {
		return this.rightmostFailurePosition >= 0 ? this.posToOffset(this.rightmostFailurePosition) : -1;
	}
	getMemoizedTraceEntry(pos, expr) {
		const posInfo = this.memoTable[pos];
		if (posInfo && expr instanceof Apply) {
			const memoRec = posInfo.memo[expr.toMemoKey()];
			if (memoRec && memoRec.traceEntry) {
				const entry = memoRec.traceEntry.cloneWithExpr(expr);
				entry.isMemoized = true;
				return entry;
			}
		}
		return null;
	}
	getTraceEntry(pos, expr, succeeded, bindings) {
		if (expr instanceof Apply) {
			const app = this.currentApplication();
			const actuals = app ? app.args : [];
			expr = expr.substituteParams(actuals);
		}
		return this.getMemoizedTraceEntry(pos, expr) || new Trace(this.input, pos, this.inputStream.pos, expr, succeeded, bindings, this.trace);
	}
	isTracing() {
		return !!this.trace;
	}
	hasNecessaryInfo(memoRec) {
		if (this.trace && !memoRec.traceEntry) return false;
		if (this.recordedFailures && this.inputStream.pos + memoRec.rightmostFailureOffset === this.positionToRecordFailures) return !!memoRec.failuresAtRightmostPosition;
		return true;
	}
	useMemoizedResult(origPos, memoRec) {
		if (this.trace) this.trace.push(memoRec.traceEntry);
		const memoRecRightmostFailurePosition = this.inputStream.pos + memoRec.rightmostFailureOffset;
		this.rightmostFailurePosition = Math.max(this.rightmostFailurePosition, memoRecRightmostFailurePosition);
		if (this.recordedFailures && this.positionToRecordFailures === memoRecRightmostFailurePosition && memoRec.failuresAtRightmostPosition) this.recordFailures(memoRec.failuresAtRightmostPosition, true);
		this.inputStream.examinedLength = Math.max(this.inputStream.examinedLength, memoRec.examinedLength + origPos);
		if (memoRec.value) {
			this.inputStream.pos += memoRec.matchLength;
			this.pushBinding(memoRec.value, origPos);
			return true;
		}
		return false;
	}
	eval(expr) {
		const { inputStream } = this;
		const origNumBindings = this._bindings.length;
		const origUserData = this.userData;
		let origRecordedFailures;
		if (this.recordedFailures) {
			origRecordedFailures = this.recordedFailures;
			this.recordedFailures = Object.create(null);
		}
		const origPos = inputStream.pos;
		const memoPos = this.maybeSkipSpacesBefore(expr);
		let origTrace;
		if (this.trace) {
			origTrace = this.trace;
			this.trace = [];
		}
		const ans = expr.eval(this);
		if (this.trace) {
			const bindings = this._bindings.slice(origNumBindings);
			const traceEntry = this.getTraceEntry(memoPos, expr, ans, bindings);
			traceEntry.isImplicitSpaces = expr === applySpaces;
			traceEntry.isRootNode = expr === this.startExpr;
			origTrace.push(traceEntry);
			this.trace = origTrace;
		}
		if (ans) {
			if (this.recordedFailures && inputStream.pos === this.positionToRecordFailures) Object.keys(this.recordedFailures).forEach((key) => {
				this.recordedFailures[key].makeFluffy();
			});
		} else {
			inputStream.pos = origPos;
			this.truncateBindings(origNumBindings);
			this.userData = origUserData;
		}
		if (this.recordedFailures) this.recordFailures(origRecordedFailures, false);
		if (expr === builtInApplySyntacticBody) this.skipSpaces();
		return ans;
	}
	getMatchResult() {
		this.grammar._setUpMatchState(this);
		this.eval(this.startExpr);
		let rightmostFailures;
		if (this.recordedFailures) rightmostFailures = Object.keys(this.recordedFailures).map((key) => this.recordedFailures[key]);
		const cst = this._bindings[0];
		if (cst) cst.grammar = this.grammar;
		return new MatchResult(this.matcher, this.input, this.startExpr, cst, this._bindingOffsets[0], this.rightmostFailurePosition, rightmostFailures);
	}
	getTrace() {
		this.trace = [];
		const matchResult = this.getMatchResult();
		const rootTrace = this.trace[this.trace.length - 1];
		rootTrace.result = matchResult;
		return rootTrace;
	}
	pushFailuresInfo() {
		this._rightmostFailurePositionStack.push(this.rightmostFailurePosition);
		this._recordedFailuresStack.push(this.recordedFailures);
	}
	popFailuresInfo() {
		this.rightmostFailurePosition = this._rightmostFailurePositionStack.pop();
		this.recordedFailures = this._recordedFailuresStack.pop();
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/Matcher.js
var Matcher = class {
	constructor(grammar) {
		this.grammar = grammar;
		this._memoTable = [];
		this._input = "";
		this._isMemoTableStale = false;
	}
	_resetMemoTable() {
		this._memoTable = [];
		this._isMemoTableStale = false;
	}
	getInput() {
		return this._input;
	}
	setInput(str) {
		if (this._input !== str) this.replaceInputRange(0, this._input.length, str);
		return this;
	}
	replaceInputRange(startIdx, endIdx, str) {
		const prevInput = this._input;
		const memoTable = this._memoTable;
		if (startIdx < 0 || startIdx > prevInput.length || endIdx < 0 || endIdx > prevInput.length || startIdx > endIdx) throw new Error("Invalid indices: " + startIdx + " and " + endIdx);
		this._input = prevInput.slice(0, startIdx) + str + prevInput.slice(endIdx);
		if (this._input !== prevInput && memoTable.length > 0) this._isMemoTableStale = true;
		const restOfMemoTable = memoTable.slice(endIdx);
		memoTable.length = startIdx;
		for (let idx = 0; idx < str.length; idx++) memoTable.push(void 0);
		for (const posInfo of restOfMemoTable) memoTable.push(posInfo);
		for (let pos = 0; pos < startIdx; pos++) {
			const posInfo = memoTable[pos];
			if (posInfo) posInfo.clearObsoleteEntries(pos, startIdx);
		}
		return this;
	}
	match(optStartApplicationStr, options = { incremental: true }) {
		return this._match(this._getStartExpr(optStartApplicationStr), {
			incremental: options.incremental,
			tracing: false
		});
	}
	trace(optStartApplicationStr, options = { incremental: true }) {
		return this._match(this._getStartExpr(optStartApplicationStr), {
			incremental: options.incremental,
			tracing: true
		});
	}
	_match(startExpr, options = {}) {
		const opts = {
			tracing: false,
			incremental: true,
			positionToRecordFailures: void 0,
			...options
		};
		if (!opts.incremental) this._resetMemoTable();
		else if (this._isMemoTableStale && !this.grammar.supportsIncrementalParsing) throw grammarDoesNotSupportIncrementalParsing(this.grammar);
		const state = new MatchState(this, startExpr, opts.positionToRecordFailures);
		return opts.tracing ? state.getTrace() : state.getMatchResult();
	}
	_getStartExpr(optStartApplicationStr) {
		const applicationStr = optStartApplicationStr || this.grammar.defaultStartRule;
		if (!applicationStr) throw new Error("Missing start rule argument -- the grammar has no default start rule.");
		return new Seq([this.grammar.parseApplication(applicationStr), end]);
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/Semantics.js
const globalActionStack = [];
const hasOwnProperty = (x, prop) => Object.prototype.hasOwnProperty.call(x, prop);
var Wrapper = class {
	constructor(node, sourceInterval, baseInterval) {
		this._node = node;
		this.source = sourceInterval;
		this._baseInterval = baseInterval;
		if (node.isNonterminal()) assert(sourceInterval === baseInterval);
		this._childWrappers = [];
	}
	_forgetMemoizedResultFor(attributeName) {
		delete this._node[this._semantics.attributeKeys[attributeName]];
		this.children.forEach((child) => {
			child._forgetMemoizedResultFor(attributeName);
		});
	}
	child(idx) {
		if (!(0 <= idx && idx < this._node.numChildren())) return;
		let childWrapper = this._childWrappers[idx];
		if (!childWrapper) {
			const childNode = this._node.childAt(idx);
			const offset = this._node.childOffsets[idx];
			const source = this._baseInterval.subInterval(offset, childNode.matchLength);
			const base = childNode.isNonterminal() ? source : this._baseInterval;
			childWrapper = this._childWrappers[idx] = this._semantics.wrap(childNode, source, base);
		}
		return childWrapper;
	}
	_children() {
		for (let idx = 0; idx < this._node.numChildren(); idx++) this.child(idx);
		return this._childWrappers;
	}
	isIteration() {
		return this._node.isIteration();
	}
	isTerminal() {
		return this._node.isTerminal();
	}
	isNonterminal() {
		return this._node.isNonterminal();
	}
	isSyntactic() {
		return this.isNonterminal() && this._node.isSyntactic();
	}
	isLexical() {
		return this.isNonterminal() && this._node.isLexical();
	}
	isOptional() {
		return this._node.isOptional();
	}
	iteration(optChildWrappers) {
		const childWrappers = optChildWrappers || [];
		const iter = new IterationNode(childWrappers.map((c) => c._node), [], -1, false);
		const wrapper = this._semantics.wrap(iter, null, null);
		wrapper._childWrappers = childWrappers;
		return wrapper;
	}
	get children() {
		return this._children();
	}
	get ctorName() {
		return this._node.ctorName;
	}
	get numChildren() {
		return this._node.numChildren();
	}
	get sourceString() {
		return this.source.contents;
	}
};
var Semantics = class Semantics {
	constructor(grammar, superSemantics) {
		const self = this;
		this.grammar = grammar;
		this.checkedActionDicts = false;
		this.Wrapper = class extends (superSemantics ? superSemantics.Wrapper : Wrapper) {
			constructor(node, sourceInterval, baseInterval) {
				super(node, sourceInterval, baseInterval);
				self.checkActionDictsIfHaventAlready();
				this._semantics = self;
			}
			toString() {
				return "[semantics wrapper for " + self.grammar.name + "]";
			}
		};
		this.super = superSemantics;
		if (superSemantics) {
			if (!(grammar.equals(this.super.grammar) || grammar._inheritsFrom(this.super.grammar))) throw new Error("Cannot extend a semantics for grammar '" + this.super.grammar.name + "' for use with grammar '" + grammar.name + "' (not a sub-grammar)");
			this.operations = Object.create(this.super.operations);
			this.attributes = Object.create(this.super.attributes);
			this.attributeKeys = Object.create(null);
			for (const attributeName in this.attributes) Object.defineProperty(this.attributeKeys, attributeName, { value: uniqueId(attributeName) });
		} else {
			this.operations = Object.create(null);
			this.attributes = Object.create(null);
			this.attributeKeys = Object.create(null);
		}
	}
	toString() {
		return "[semantics for " + this.grammar.name + "]";
	}
	checkActionDictsIfHaventAlready() {
		if (!this.checkedActionDicts) {
			this.checkActionDicts();
			this.checkedActionDicts = true;
		}
	}
	checkActionDicts() {
		let name;
		for (name in this.operations) this.operations[name].checkActionDict(this.grammar);
		for (name in this.attributes) this.attributes[name].checkActionDict(this.grammar);
	}
	toRecipe(semanticsOnly) {
		function hasSuperSemantics(s) {
			return s.super !== Semantics.BuiltInSemantics._getSemantics();
		}
		let str = "(function(g) {\n";
		if (hasSuperSemantics(this)) {
			str += "  var semantics = " + this.super.toRecipe(true) + "(g";
			const superSemanticsGrammar = this.super.grammar;
			let relatedGrammar = this.grammar;
			while (relatedGrammar !== superSemanticsGrammar) {
				str += ".superGrammar";
				relatedGrammar = relatedGrammar.superGrammar;
			}
			str += ");\n";
			str += "  return g.extendSemantics(semantics)";
		} else str += "  return g.createSemantics()";
		["Operation", "Attribute"].forEach((type) => {
			const semanticOperations = this[type.toLowerCase() + "s"];
			Object.keys(semanticOperations).forEach((name) => {
				const { actionDict, formals, builtInDefault } = semanticOperations[name];
				let signature = name;
				if (formals.length > 0) signature += "(" + formals.join(", ") + ")";
				let method;
				if (hasSuperSemantics(this) && this.super[type.toLowerCase() + "s"][name]) method = "extend" + type;
				else method = "add" + type;
				str += "\n    ." + method + "(" + JSON.stringify(signature) + ", {";
				const srcArray = [];
				Object.keys(actionDict).forEach((actionName) => {
					if (actionDict[actionName] !== builtInDefault) {
						let source = actionDict[actionName].toString().trim();
						source = source.replace(/^.*\(/, "function(");
						srcArray.push("\n      " + JSON.stringify(actionName) + ": " + source);
					}
				});
				str += srcArray.join(",") + "\n    })";
			});
		});
		str += ";\n  })";
		if (!semanticsOnly) str = "(function() {\n  var grammar = this.fromRecipe(" + this.grammar.toRecipe() + ");\n  var semantics = " + str + "(grammar);\n  return semantics;\n});\n";
		return str;
	}
	addOperationOrAttribute(type, signature, actionDict) {
		const typePlural = type + "s";
		const parsedNameAndFormalArgs = parseSignature(signature, type);
		const { name } = parsedNameAndFormalArgs;
		const { formals } = parsedNameAndFormalArgs;
		this.assertNewName(name, type);
		const builtInDefault = newDefaultAction(type, name, doIt);
		const realActionDict = { _default: builtInDefault };
		Object.keys(actionDict).forEach((name) => {
			realActionDict[name] = actionDict[name];
		});
		const entry = type === "operation" ? new Operation(name, formals, realActionDict, builtInDefault) : new Attribute(name, realActionDict, builtInDefault);
		entry.checkActionDict(this.grammar);
		this[typePlural][name] = entry;
		function doIt(...args) {
			const thisThing = this._semantics[typePlural][name];
			if (arguments.length !== thisThing.formals.length) throw new Error("Invalid number of arguments passed to " + name + " " + type + " (expected " + thisThing.formals.length + ", got " + arguments.length + ")");
			const argsObj = Object.create(null);
			for (const [idx, val] of Object.entries(args)) {
				const formal = thisThing.formals[idx];
				argsObj[formal] = val;
			}
			const oldArgs = this.args;
			this.args = argsObj;
			const ans = thisThing.execute(this._semantics, this);
			this.args = oldArgs;
			return ans;
		}
		if (type === "operation") {
			this.Wrapper.prototype[name] = doIt;
			this.Wrapper.prototype[name].toString = function() {
				return "[" + name + " operation]";
			};
		} else {
			Object.defineProperty(this.Wrapper.prototype, name, {
				get: doIt,
				configurable: true
			});
			Object.defineProperty(this.attributeKeys, name, { value: uniqueId(name) });
		}
	}
	extendOperationOrAttribute(type, name, actionDict) {
		const typePlural = type + "s";
		parseSignature(name, "attribute");
		if (!(this.super && name in this.super[typePlural])) throw new Error("Cannot extend " + type + " '" + name + "': did not inherit an " + type + " with that name");
		if (hasOwnProperty(this[typePlural], name)) throw new Error("Cannot extend " + type + " '" + name + "' again");
		const inheritedFormals = this[typePlural][name].formals;
		const inheritedActionDict = this[typePlural][name].actionDict;
		const newActionDict = Object.create(inheritedActionDict);
		Object.keys(actionDict).forEach((name) => {
			newActionDict[name] = actionDict[name];
		});
		this[typePlural][name] = type === "operation" ? new Operation(name, inheritedFormals, newActionDict) : new Attribute(name, newActionDict);
		this[typePlural][name].checkActionDict(this.grammar);
	}
	assertNewName(name, type) {
		if (hasOwnProperty(Wrapper.prototype, name)) throw new Error("Cannot add " + type + " '" + name + "': that's a reserved name");
		if (name in this.operations) throw new Error("Cannot add " + type + " '" + name + "': an operation with that name already exists");
		if (name in this.attributes) throw new Error("Cannot add " + type + " '" + name + "': an attribute with that name already exists");
	}
	wrap(node, source, optBaseInterval) {
		const baseInterval = optBaseInterval || source;
		return node instanceof this.Wrapper ? node : new this.Wrapper(node, source, baseInterval);
	}
};
function parseSignature(signature, type) {
	if (!Semantics.prototypeGrammar) {
		assert(signature.indexOf("(") === -1);
		return {
			name: signature,
			formals: []
		};
	}
	const r = Semantics.prototypeGrammar.match(signature, type === "operation" ? "OperationSignature" : "AttributeSignature");
	if (r.failed()) throw new Error(r.message);
	return Semantics.prototypeGrammarSemantics(r).parse();
}
function newDefaultAction(type, name, doIt) {
	return function(...children) {
		const args = (this._semantics.operations[name] || this._semantics.attributes[name]).formals.map((formal) => this.args[formal]);
		if (!this.isIteration() && children.length === 1) return doIt.apply(children[0], args);
		else throw missingSemanticAction(this.ctorName, name, type, globalActionStack);
	};
}
Semantics.createSemantics = function(grammar, optSuperSemantics) {
	const s = new Semantics(grammar, optSuperSemantics !== void 0 ? optSuperSemantics : Semantics.BuiltInSemantics._getSemantics());
	const proxy = function ASemantics(matchResult) {
		if (!(matchResult instanceof MatchResult)) throw new TypeError("Semantics expected a MatchResult, but got " + unexpectedObjToString(matchResult));
		if (matchResult.failed()) throw new TypeError("cannot apply Semantics to " + matchResult.toString());
		const cst = matchResult._cst;
		if (cst.grammar !== grammar) throw new Error("Cannot use a MatchResult from grammar '" + cst.grammar.name + "' with a semantics for '" + grammar.name + "'");
		const inputStream = new InputStream(matchResult.input);
		return s.wrap(cst, inputStream.interval(matchResult._cstOffset, matchResult.input.length));
	};
	proxy.addOperation = function(signature, actionDict) {
		s.addOperationOrAttribute("operation", signature, actionDict);
		return proxy;
	};
	proxy.extendOperation = function(name, actionDict) {
		s.extendOperationOrAttribute("operation", name, actionDict);
		return proxy;
	};
	proxy.addAttribute = function(name, actionDict) {
		s.addOperationOrAttribute("attribute", name, actionDict);
		return proxy;
	};
	proxy.extendAttribute = function(name, actionDict) {
		s.extendOperationOrAttribute("attribute", name, actionDict);
		return proxy;
	};
	proxy._getActionDict = function(operationOrAttributeName) {
		const action = s.operations[operationOrAttributeName] || s.attributes[operationOrAttributeName];
		if (!action) throw new Error("\"" + operationOrAttributeName + "\" is not a valid operation or attribute name in this semantics for \"" + grammar.name + "\"");
		return action.actionDict;
	};
	proxy._remove = function(operationOrAttributeName) {
		let semantic;
		if (operationOrAttributeName in s.operations) {
			semantic = s.operations[operationOrAttributeName];
			delete s.operations[operationOrAttributeName];
		} else if (operationOrAttributeName in s.attributes) {
			semantic = s.attributes[operationOrAttributeName];
			delete s.attributes[operationOrAttributeName];
		}
		delete s.Wrapper.prototype[operationOrAttributeName];
		return semantic;
	};
	proxy.getOperationNames = function() {
		return Object.keys(s.operations);
	};
	proxy.getAttributeNames = function() {
		return Object.keys(s.attributes);
	};
	proxy.getGrammar = function() {
		return s.grammar;
	};
	proxy.toRecipe = function(semanticsOnly) {
		return s.toRecipe(semanticsOnly);
	};
	proxy.toString = s.toString.bind(s);
	proxy._getSemantics = function() {
		return s;
	};
	return proxy;
};
var Operation = class {
	constructor(name, formals, actionDict, builtInDefault) {
		this.name = name;
		this.formals = formals;
		this.actionDict = actionDict;
		this.builtInDefault = builtInDefault;
	}
	checkActionDict(grammar) {
		grammar._checkTopDownActionDict(this.typeName, this.name, this.actionDict);
	}
	execute(semantics, nodeWrapper) {
		try {
			const { ctorName } = nodeWrapper._node;
			let actionFn = this.actionDict[ctorName];
			if (actionFn) {
				globalActionStack.push([this, ctorName]);
				return actionFn.apply(nodeWrapper, nodeWrapper._children());
			}
			if (nodeWrapper.isNonterminal()) {
				actionFn = this.actionDict._nonterminal;
				if (actionFn) {
					globalActionStack.push([
						this,
						"_nonterminal",
						ctorName
					]);
					return actionFn.apply(nodeWrapper, nodeWrapper._children());
				}
			}
			globalActionStack.push([
				this,
				"default action",
				ctorName
			]);
			return this.actionDict._default.apply(nodeWrapper, nodeWrapper._children());
		} finally {
			globalActionStack.pop();
		}
	}
};
Operation.prototype.typeName = "operation";
var Attribute = class extends Operation {
	constructor(name, actionDict, builtInDefault) {
		super(name, [], actionDict, builtInDefault);
	}
	execute(semantics, nodeWrapper) {
		const node = nodeWrapper._node;
		const key = semantics.attributeKeys[this.name];
		if (!hasOwnProperty(node, key)) node[key] = Operation.prototype.execute.call(this, semantics, nodeWrapper);
		return node[key];
	}
};
Attribute.prototype.typeName = "attribute";
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/Grammar.js
const SPECIAL_ACTION_NAMES = [
	"_iter",
	"_terminal",
	"_nonterminal",
	"_default"
];
function getSortedRuleValues(grammar) {
	return Object.keys(grammar.rules).sort().map((name) => grammar.rules[name]);
}
const jsonToJS = (str) => str.replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
let ohmGrammar;
let buildGrammar$1;
var Grammar = class Grammar {
	constructor(name, superGrammar, rules, optDefaultStartRule) {
		this.name = name;
		this.superGrammar = superGrammar;
		this.rules = rules;
		if (optDefaultStartRule) {
			if (!(optDefaultStartRule in rules)) throw new Error("Invalid start rule: '" + optDefaultStartRule + "' is not a rule in grammar '" + name + "'");
			this.defaultStartRule = optDefaultStartRule;
		}
		this._matchStateInitializer = void 0;
		this.supportsIncrementalParsing = true;
	}
	matcher() {
		return new Matcher(this);
	}
	isBuiltIn() {
		return this === Grammar.ProtoBuiltInRules || this === Grammar.BuiltInRules;
	}
	equals(g) {
		if (this === g) return true;
		if (g == null || this.name !== g.name || this.defaultStartRule !== g.defaultStartRule || !(this.superGrammar === g.superGrammar || this.superGrammar.equals(g.superGrammar))) return false;
		const myRules = getSortedRuleValues(this);
		const otherRules = getSortedRuleValues(g);
		return myRules.length === otherRules.length && myRules.every((rule, i) => {
			return rule.description === otherRules[i].description && rule.formals.join(",") === otherRules[i].formals.join(",") && rule.body.toString() === otherRules[i].body.toString();
		});
	}
	match(input, optStartApplication) {
		const m = this.matcher();
		m.replaceInputRange(0, 0, input);
		return m.match(optStartApplication);
	}
	trace(input, optStartApplication) {
		const m = this.matcher();
		m.replaceInputRange(0, 0, input);
		return m.trace(optStartApplication);
	}
	createSemantics() {
		return Semantics.createSemantics(this);
	}
	extendSemantics(superSemantics) {
		return Semantics.createSemantics(this, superSemantics._getSemantics());
	}
	_checkTopDownActionDict(what, name, actionDict) {
		const problems = [];
		for (const k in actionDict) {
			const v = actionDict[k];
			if (!SPECIAL_ACTION_NAMES.includes(k) && !(k in this.rules)) {
				problems.push(`'${k}' is not a valid semantic action for '${this.name}'`);
				continue;
			}
			if (typeof v !== "function") {
				problems.push(`'${k}' must be a function in an action dictionary for '${this.name}'`);
				continue;
			}
			const actual = v.length;
			const expected = this._topDownActionArity(k);
			if (actual !== expected) {
				let details;
				if (k === "_iter" || k === "_nonterminal") details = `it should use a rest parameter, e.g. \`${k}(...children) {}\`. NOTE: this is new in Ohm v16 — see https://ohmjs.org/d/ati for details.`;
				else details = `expected ${expected}, got ${actual}`;
				problems.push(`Semantic action '${k}' has the wrong arity: ${details}`);
			}
		}
		if (problems.length > 0) {
			const prettyProblems = problems.map((problem) => "- " + problem);
			const error = new Error([`Found errors in the action dictionary of the '${name}' ${what}:`, ...prettyProblems].join("\n"));
			error.problems = problems;
			throw error;
		}
	}
	_topDownActionArity(actionName) {
		return SPECIAL_ACTION_NAMES.includes(actionName) ? 0 : this.rules[actionName].body.getArity();
	}
	_inheritsFrom(grammar) {
		let g = this.superGrammar;
		while (g) {
			if (g.equals(grammar, true)) return true;
			g = g.superGrammar;
		}
		return false;
	}
	toRecipe(superGrammarExpr = void 0) {
		const metaInfo = {};
		if (this.source) metaInfo.source = this.source.contents;
		let startRule = null;
		if (this.defaultStartRule) startRule = this.defaultStartRule;
		const rules = {};
		Object.keys(this.rules).forEach((ruleName) => {
			const ruleInfo = this.rules[ruleName];
			const { body } = ruleInfo;
			const isDefinition = !this.superGrammar || !this.superGrammar.rules[ruleName];
			let operation;
			if (isDefinition) operation = "define";
			else operation = body instanceof Extend ? "extend" : "override";
			const metaInfo = {};
			if (ruleInfo.source && this.source) {
				const adjusted = ruleInfo.source.relativeTo(this.source);
				metaInfo.sourceInterval = [adjusted.startIdx, adjusted.endIdx];
			}
			const description = isDefinition ? ruleInfo.description : null;
			const bodyRecipe = body.outputRecipe(ruleInfo.formals, this.source);
			rules[ruleName] = [
				operation,
				metaInfo,
				description,
				ruleInfo.formals,
				bodyRecipe
			];
		});
		let superGrammarOutput = "null";
		if (superGrammarExpr) superGrammarOutput = superGrammarExpr;
		else if (this.superGrammar && !this.superGrammar.isBuiltIn()) superGrammarOutput = this.superGrammar.toRecipe();
		const recipeElements = [
			...[
				"grammar",
				metaInfo,
				this.name
			].map(JSON.stringify),
			superGrammarOutput,
			...[startRule, rules].map(JSON.stringify)
		];
		return jsonToJS(`[${recipeElements.join(",")}]`);
	}
	toOperationActionDictionaryTemplate() {
		return this._toOperationOrAttributeActionDictionaryTemplate();
	}
	toAttributeActionDictionaryTemplate() {
		return this._toOperationOrAttributeActionDictionaryTemplate();
	}
	_toOperationOrAttributeActionDictionaryTemplate() {
		const sb = new StringBuffer();
		sb.append("{");
		let first = true;
		for (const ruleName in this.rules) {
			const { body } = this.rules[ruleName];
			if (first) first = false;
			else sb.append(",");
			sb.append("\n");
			sb.append("  ");
			this.addSemanticActionTemplate(ruleName, body, sb);
		}
		sb.append("\n}");
		return sb.contents();
	}
	addSemanticActionTemplate(ruleName, body, sb) {
		sb.append(ruleName);
		sb.append(": function(");
		const arity = this._topDownActionArity(ruleName);
		sb.append(repeat("_", arity).join(", "));
		sb.append(") {\n");
		sb.append("  }");
	}
	parseApplication(str) {
		let app;
		if (str.indexOf("<") === -1) app = new Apply(str);
		else {
			const cst = ohmGrammar.match(str, "Base_application");
			app = buildGrammar$1(cst, {});
		}
		if (!(app.ruleName in this.rules)) throw undeclaredRule(app.ruleName, this.name);
		const { formals } = this.rules[app.ruleName];
		if (formals.length !== app.args.length) {
			const { source } = this.rules[app.ruleName];
			throw wrongNumberOfParameters(app.ruleName, formals.length, app.args.length, source);
		}
		return app;
	}
	_setUpMatchState(state) {
		if (this._matchStateInitializer) this._matchStateInitializer(state);
	}
};
Grammar.ProtoBuiltInRules = new Grammar("ProtoBuiltInRules", void 0, {
	any: {
		body: any,
		formals: [],
		description: "any character",
		primitive: true
	},
	end: {
		body: end,
		formals: [],
		description: "end of input",
		primitive: true
	},
	caseInsensitive: {
		body: new CaseInsensitiveTerminal(new Param(0)),
		formals: ["str"],
		primitive: true
	},
	lower: {
		body: new UnicodeChar("Ll"),
		formals: [],
		description: "a lowercase letter",
		primitive: true
	},
	upper: {
		body: new UnicodeChar("Lu"),
		formals: [],
		description: "an uppercase letter",
		primitive: true
	},
	unicodeLtmo: {
		body: new UnicodeChar("Ltmo"),
		formals: [],
		description: "a Unicode character in Lt, Lm, or Lo",
		primitive: true
	},
	spaces: {
		body: new Star(new Apply("space")),
		formals: []
	},
	space: {
		body: new Range("\0", " "),
		formals: [],
		description: "a space"
	}
});
Grammar.initApplicationParser = function(grammar, builderFn) {
	ohmGrammar = grammar;
	buildGrammar$1 = builderFn;
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/GrammarDecl.js
var GrammarDecl = class {
	constructor(name) {
		this.name = name;
	}
	sourceInterval(startIdx, endIdx) {
		return this.source.subInterval(startIdx, endIdx - startIdx);
	}
	ensureSuperGrammar() {
		if (!this.superGrammar) this.withSuperGrammar(this.name === "BuiltInRules" ? Grammar.ProtoBuiltInRules : Grammar.BuiltInRules);
		return this.superGrammar;
	}
	ensureSuperGrammarRuleForOverriding(name, source) {
		const ruleInfo = this.ensureSuperGrammar().rules[name];
		if (!ruleInfo) throw cannotOverrideUndeclaredRule(name, this.superGrammar.name, source);
		return ruleInfo;
	}
	installOverriddenOrExtendedRule(name, formals, body, source) {
		const duplicateParameterNames$1 = getDuplicates(formals);
		if (duplicateParameterNames$1.length > 0) throw duplicateParameterNames(name, duplicateParameterNames$1, source);
		const ruleInfo = this.ensureSuperGrammar().rules[name];
		const expectedFormals = ruleInfo.formals;
		const expectedNumFormals = expectedFormals ? expectedFormals.length : 0;
		if (formals.length !== expectedNumFormals) throw wrongNumberOfParameters(name, expectedNumFormals, formals.length, source);
		return this.install(name, formals, body, ruleInfo.description, source);
	}
	install(name, formals, body, description, source, primitive = false) {
		this.rules[name] = {
			body: body.introduceParams(formals),
			formals,
			description,
			source,
			primitive
		};
		return this;
	}
	withSuperGrammar(superGrammar) {
		if (this.superGrammar) throw new Error("the super grammar of a GrammarDecl cannot be set more than once");
		this.superGrammar = superGrammar;
		this.rules = Object.create(superGrammar.rules);
		if (!superGrammar.isBuiltIn()) this.defaultStartRule = superGrammar.defaultStartRule;
		return this;
	}
	withDefaultStartRule(ruleName) {
		this.defaultStartRule = ruleName;
		return this;
	}
	withSource(source) {
		this.source = new InputStream(source).interval(0, source.length);
		return this;
	}
	build() {
		const grammar = new Grammar(this.name, this.ensureSuperGrammar(), this.rules, this.defaultStartRule);
		grammar._matchStateInitializer = grammar.superGrammar._matchStateInitializer;
		grammar.supportsIncrementalParsing = grammar.superGrammar.supportsIncrementalParsing;
		const grammarErrors = [];
		let grammarHasInvalidApplications = false;
		Object.keys(grammar.rules).forEach((ruleName) => {
			const { body } = grammar.rules[ruleName];
			try {
				body.assertChoicesHaveUniformArity(ruleName);
			} catch (e) {
				grammarErrors.push(e);
			}
			try {
				body.assertAllApplicationsAreValid(ruleName, grammar);
			} catch (e) {
				grammarErrors.push(e);
				grammarHasInvalidApplications = true;
			}
		});
		if (!grammarHasInvalidApplications) Object.keys(grammar.rules).forEach((ruleName) => {
			const { body } = grammar.rules[ruleName];
			try {
				body.assertIteratedExprsAreNotNullable(grammar, []);
			} catch (e) {
				grammarErrors.push(e);
			}
		});
		if (grammarErrors.length > 0) throwErrors(grammarErrors);
		if (this.source) grammar.source = this.source;
		return grammar;
	}
	define(name, formals, body, description, source, primitive) {
		this.ensureSuperGrammar();
		if (this.superGrammar.rules[name]) throw duplicateRuleDeclaration(name, this.name, this.superGrammar.name, source);
		else if (this.rules[name]) throw duplicateRuleDeclaration(name, this.name, this.name, source);
		const duplicateParameterNames$2 = getDuplicates(formals);
		if (duplicateParameterNames$2.length > 0) throw duplicateParameterNames(name, duplicateParameterNames$2, source);
		return this.install(name, formals, body, description, source, primitive);
	}
	override(name, formals, body, descIgnored, source) {
		this.ensureSuperGrammarRuleForOverriding(name, source);
		this.installOverriddenOrExtendedRule(name, formals, body, source);
		return this;
	}
	extend(name, formals, fragment, descIgnored, source) {
		if (!this.ensureSuperGrammar().rules[name]) throw cannotExtendUndeclaredRule(name, this.superGrammar.name, source);
		const body = new Extend(this.superGrammar, name, fragment);
		body.source = fragment.source;
		this.installOverriddenOrExtendedRule(name, formals, body, source);
		return this;
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/Builder.js
var Builder = class {
	constructor() {
		this.currentDecl = null;
		this.currentRuleName = null;
	}
	newGrammar(name) {
		return new GrammarDecl(name);
	}
	grammar(metaInfo, name, superGrammar, defaultStartRule, rules) {
		const gDecl = new GrammarDecl(name);
		if (superGrammar) gDecl.withSuperGrammar(superGrammar instanceof Grammar ? superGrammar : this.fromRecipe(superGrammar));
		if (defaultStartRule) gDecl.withDefaultStartRule(defaultStartRule);
		if (metaInfo && metaInfo.source) gDecl.withSource(metaInfo.source);
		this.currentDecl = gDecl;
		Object.keys(rules).forEach((ruleName) => {
			this.currentRuleName = ruleName;
			const ruleRecipe = rules[ruleName];
			const action = ruleRecipe[0];
			const metaInfo = ruleRecipe[1];
			const description = ruleRecipe[2];
			const formals = ruleRecipe[3];
			const body = this.fromRecipe(ruleRecipe[4]);
			let source;
			if (gDecl.source && metaInfo && metaInfo.sourceInterval) source = gDecl.source.subInterval(metaInfo.sourceInterval[0], metaInfo.sourceInterval[1] - metaInfo.sourceInterval[0]);
			gDecl[action](ruleName, formals, body, description, source);
		});
		this.currentRuleName = this.currentDecl = null;
		return gDecl.build();
	}
	terminal(x) {
		return new Terminal(x);
	}
	range(from, to) {
		return new Range(from, to);
	}
	param(index) {
		return new Param(index);
	}
	alt(...termArgs) {
		let terms = [];
		for (let arg of termArgs) {
			if (!(arg instanceof PExpr)) arg = this.fromRecipe(arg);
			if (arg instanceof Alt) terms = terms.concat(arg.terms);
			else terms.push(arg);
		}
		return terms.length === 1 ? terms[0] : new Alt(terms);
	}
	seq(...factorArgs) {
		let factors = [];
		for (let arg of factorArgs) {
			if (!(arg instanceof PExpr)) arg = this.fromRecipe(arg);
			if (arg instanceof Seq) factors = factors.concat(arg.factors);
			else factors.push(arg);
		}
		return factors.length === 1 ? factors[0] : new Seq(factors);
	}
	star(expr) {
		if (!(expr instanceof PExpr)) expr = this.fromRecipe(expr);
		return new Star(expr);
	}
	plus(expr) {
		if (!(expr instanceof PExpr)) expr = this.fromRecipe(expr);
		return new Plus(expr);
	}
	opt(expr) {
		if (!(expr instanceof PExpr)) expr = this.fromRecipe(expr);
		return new Opt(expr);
	}
	not(expr) {
		if (!(expr instanceof PExpr)) expr = this.fromRecipe(expr);
		return new Not(expr);
	}
	lookahead(expr) {
		if (!(expr instanceof PExpr)) expr = this.fromRecipe(expr);
		return new Lookahead(expr);
	}
	lex(expr) {
		if (!(expr instanceof PExpr)) expr = this.fromRecipe(expr);
		return new Lex(expr);
	}
	app(ruleName, optParams) {
		if (optParams && optParams.length > 0) optParams = optParams.map(function(param) {
			return param instanceof PExpr ? param : this.fromRecipe(param);
		}, this);
		return new Apply(ruleName, optParams);
	}
	splice(beforeTerms, afterTerms) {
		return new Splice(this.currentDecl.superGrammar, this.currentRuleName, beforeTerms.map((term) => this.fromRecipe(term)), afterTerms.map((term) => this.fromRecipe(term)));
	}
	fromRecipe(recipe) {
		const args = recipe[0] === "grammar" ? recipe.slice(1) : recipe.slice(2);
		const result = this[recipe[0]](...args);
		const metaInfo = recipe[1];
		if (metaInfo) {
			if (metaInfo.sourceInterval && this.currentDecl) result.withSource(this.currentDecl.sourceInterval(...metaInfo.sourceInterval));
		}
		return result;
	}
};
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/makeRecipe.js
function makeRecipe(recipe) {
	if (typeof recipe === "function") return recipe.call(new Builder());
	else {
		if (typeof recipe === "string") recipe = JSON.parse(recipe);
		return new Builder().fromRecipe(recipe);
	}
}
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/dist/built-in-rules.js
var built_in_rules_default = makeRecipe([
	"grammar",
	{ "source": "BuiltInRules {\n\n  alnum  (an alpha-numeric character)\n    = letter\n    | digit\n\n  letter  (a letter)\n    = lower\n    | upper\n    | unicodeLtmo\n\n  digit  (a digit)\n    = \"0\"..\"9\"\n\n  hexDigit  (a hexadecimal digit)\n    = digit\n    | \"a\"..\"f\"\n    | \"A\"..\"F\"\n\n  ListOf<elem, sep>\n    = NonemptyListOf<elem, sep>\n    | EmptyListOf<elem, sep>\n\n  NonemptyListOf<elem, sep>\n    = elem (sep elem)*\n\n  EmptyListOf<elem, sep>\n    = /* nothing */\n\n  listOf<elem, sep>\n    = nonemptyListOf<elem, sep>\n    | emptyListOf<elem, sep>\n\n  nonemptyListOf<elem, sep>\n    = elem (sep elem)*\n\n  emptyListOf<elem, sep>\n    = /* nothing */\n\n  // Allows a syntactic rule application within a lexical context.\n  applySyntactic<app> = app\n}" },
	"BuiltInRules",
	null,
	null,
	{
		"alnum": [
			"define",
			{ "sourceInterval": [18, 78] },
			"an alpha-numeric character",
			[],
			[
				"alt",
				{ "sourceInterval": [60, 78] },
				[
					"app",
					{ "sourceInterval": [60, 66] },
					"letter",
					[]
				],
				[
					"app",
					{ "sourceInterval": [73, 78] },
					"digit",
					[]
				]
			]
		],
		"letter": [
			"define",
			{ "sourceInterval": [82, 142] },
			"a letter",
			[],
			[
				"alt",
				{ "sourceInterval": [107, 142] },
				[
					"app",
					{ "sourceInterval": [107, 112] },
					"lower",
					[]
				],
				[
					"app",
					{ "sourceInterval": [119, 124] },
					"upper",
					[]
				],
				[
					"app",
					{ "sourceInterval": [131, 142] },
					"unicodeLtmo",
					[]
				]
			]
		],
		"digit": [
			"define",
			{ "sourceInterval": [146, 177] },
			"a digit",
			[],
			[
				"range",
				{ "sourceInterval": [169, 177] },
				"0",
				"9"
			]
		],
		"hexDigit": [
			"define",
			{ "sourceInterval": [181, 254] },
			"a hexadecimal digit",
			[],
			[
				"alt",
				{ "sourceInterval": [219, 254] },
				[
					"app",
					{ "sourceInterval": [219, 224] },
					"digit",
					[]
				],
				[
					"range",
					{ "sourceInterval": [231, 239] },
					"a",
					"f"
				],
				[
					"range",
					{ "sourceInterval": [246, 254] },
					"A",
					"F"
				]
			]
		],
		"ListOf": [
			"define",
			{ "sourceInterval": [258, 336] },
			null,
			["elem", "sep"],
			[
				"alt",
				{ "sourceInterval": [282, 336] },
				[
					"app",
					{ "sourceInterval": [282, 307] },
					"NonemptyListOf",
					[[
						"param",
						{ "sourceInterval": [297, 301] },
						0
					], [
						"param",
						{ "sourceInterval": [303, 306] },
						1
					]]
				],
				[
					"app",
					{ "sourceInterval": [314, 336] },
					"EmptyListOf",
					[[
						"param",
						{ "sourceInterval": [326, 330] },
						0
					], [
						"param",
						{ "sourceInterval": [332, 335] },
						1
					]]
				]
			]
		],
		"NonemptyListOf": [
			"define",
			{ "sourceInterval": [340, 388] },
			null,
			["elem", "sep"],
			[
				"seq",
				{ "sourceInterval": [372, 388] },
				[
					"param",
					{ "sourceInterval": [372, 376] },
					0
				],
				[
					"star",
					{ "sourceInterval": [377, 388] },
					[
						"seq",
						{ "sourceInterval": [378, 386] },
						[
							"param",
							{ "sourceInterval": [378, 381] },
							1
						],
						[
							"param",
							{ "sourceInterval": [382, 386] },
							0
						]
					]
				]
			]
		],
		"EmptyListOf": [
			"define",
			{ "sourceInterval": [392, 434] },
			null,
			["elem", "sep"],
			["seq", { "sourceInterval": [438, 438] }]
		],
		"listOf": [
			"define",
			{ "sourceInterval": [438, 516] },
			null,
			["elem", "sep"],
			[
				"alt",
				{ "sourceInterval": [462, 516] },
				[
					"app",
					{ "sourceInterval": [462, 487] },
					"nonemptyListOf",
					[[
						"param",
						{ "sourceInterval": [477, 481] },
						0
					], [
						"param",
						{ "sourceInterval": [483, 486] },
						1
					]]
				],
				[
					"app",
					{ "sourceInterval": [494, 516] },
					"emptyListOf",
					[[
						"param",
						{ "sourceInterval": [506, 510] },
						0
					], [
						"param",
						{ "sourceInterval": [512, 515] },
						1
					]]
				]
			]
		],
		"nonemptyListOf": [
			"define",
			{ "sourceInterval": [520, 568] },
			null,
			["elem", "sep"],
			[
				"seq",
				{ "sourceInterval": [552, 568] },
				[
					"param",
					{ "sourceInterval": [552, 556] },
					0
				],
				[
					"star",
					{ "sourceInterval": [557, 568] },
					[
						"seq",
						{ "sourceInterval": [558, 566] },
						[
							"param",
							{ "sourceInterval": [558, 561] },
							1
						],
						[
							"param",
							{ "sourceInterval": [562, 566] },
							0
						]
					]
				]
			]
		],
		"emptyListOf": [
			"define",
			{ "sourceInterval": [572, 682] },
			null,
			["elem", "sep"],
			["seq", { "sourceInterval": [685, 685] }]
		],
		"applySyntactic": [
			"define",
			{ "sourceInterval": [685, 710] },
			null,
			["app"],
			[
				"param",
				{ "sourceInterval": [707, 710] },
				0
			]
		]
	}
]);
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/main-kernel.js
Grammar.BuiltInRules = built_in_rules_default;
announceBuiltInRules(Grammar.BuiltInRules);
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/dist/ohm-grammar.js
var ohm_grammar_default = makeRecipe([
	"grammar",
	{ "source": "Ohm {\n\n  Grammars\n    = Grammar*\n\n  Grammar\n    = ident SuperGrammar? \"{\" Rule* \"}\"\n\n  SuperGrammar\n    = \"<:\" ident\n\n  Rule\n    = ident Formals? ruleDescr? \"=\"  RuleBody  -- define\n    | ident Formals?            \":=\" OverrideRuleBody  -- override\n    | ident Formals?            \"+=\" RuleBody  -- extend\n\n  RuleBody\n    = \"|\"? NonemptyListOf<TopLevelTerm, \"|\">\n\n  TopLevelTerm\n    = Seq caseName  -- inline\n    | Seq\n\n  OverrideRuleBody\n    = \"|\"? NonemptyListOf<OverrideTopLevelTerm, \"|\">\n\n  OverrideTopLevelTerm\n    = \"...\"  -- superSplice\n    | TopLevelTerm\n\n  Formals\n    = \"<\" ListOf<ident, \",\"> \">\"\n\n  Params\n    = \"<\" ListOf<Seq, \",\"> \">\"\n\n  Alt\n    = NonemptyListOf<Seq, \"|\">\n\n  Seq\n    = Iter*\n\n  Iter\n    = Pred \"*\"  -- star\n    | Pred \"+\"  -- plus\n    | Pred \"?\"  -- opt\n    | Pred\n\n  Pred\n    = \"~\" Lex  -- not\n    | \"&\" Lex  -- lookahead\n    | Lex\n\n  Lex\n    = \"#\" Base  -- lex\n    | Base\n\n  Base\n    = ident Params? ~(ruleDescr? \"=\" | \":=\" | \"+=\")  -- application\n    | oneCharTerminal \"..\" oneCharTerminal           -- range\n    | terminal                                       -- terminal\n    | \"(\" Alt \")\"                                    -- paren\n\n  ruleDescr  (a rule description)\n    = \"(\" ruleDescrText \")\"\n\n  ruleDescrText\n    = (~\")\" any)*\n\n  caseName\n    = \"--\" (~\"\\n\" space)* name (~\"\\n\" space)* (\"\\n\" | &\"}\")\n\n  name  (a name)\n    = nameFirst nameRest*\n\n  nameFirst\n    = \"_\"\n    | letter\n\n  nameRest\n    = \"_\"\n    | alnum\n\n  ident  (an identifier)\n    = name\n\n  terminal\n    = \"\\\"\" terminalChar* \"\\\"\"\n\n  oneCharTerminal\n    = \"\\\"\" terminalChar \"\\\"\"\n\n  terminalChar\n    = escapeChar\n      | ~\"\\\\\" ~\"\\\"\" ~\"\\n\" \"\\u{0}\"..\"\\u{10FFFF}\"\n\n  escapeChar  (an escape sequence)\n    = \"\\\\\\\\\"                                     -- backslash\n    | \"\\\\\\\"\"                                     -- doubleQuote\n    | \"\\\\\\'\"                                     -- singleQuote\n    | \"\\\\b\"                                      -- backspace\n    | \"\\\\n\"                                      -- lineFeed\n    | \"\\\\r\"                                      -- carriageReturn\n    | \"\\\\t\"                                      -- tab\n    | \"\\\\u{\" hexDigit hexDigit? hexDigit?\n             hexDigit? hexDigit? hexDigit? \"}\"   -- unicodeCodePoint\n    | \"\\\\u\" hexDigit hexDigit hexDigit hexDigit  -- unicodeEscape\n    | \"\\\\x\" hexDigit hexDigit                    -- hexEscape\n\n  space\n   += comment\n\n  comment\n    = \"//\" (~\"\\n\" any)* &(\"\\n\" | end)  -- singleLine\n    | \"/*\" (~\"*/\" any)* \"*/\"  -- multiLine\n\n  tokens = token*\n\n  token = caseName | comment | ident | operator | punctuation | terminal | any\n\n  operator = \"<:\" | \"=\" | \":=\" | \"+=\" | \"*\" | \"+\" | \"?\" | \"~\" | \"&\"\n\n  punctuation = \"<\" | \">\" | \",\" | \"--\"\n}" },
	"Ohm",
	null,
	"Grammars",
	{
		"Grammars": [
			"define",
			{ "sourceInterval": [9, 32] },
			null,
			[],
			[
				"star",
				{ "sourceInterval": [24, 32] },
				[
					"app",
					{ "sourceInterval": [24, 31] },
					"Grammar",
					[]
				]
			]
		],
		"Grammar": [
			"define",
			{ "sourceInterval": [36, 83] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [50, 83] },
				[
					"app",
					{ "sourceInterval": [50, 55] },
					"ident",
					[]
				],
				[
					"opt",
					{ "sourceInterval": [56, 69] },
					[
						"app",
						{ "sourceInterval": [56, 68] },
						"SuperGrammar",
						[]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [70, 73] },
					"{"
				],
				[
					"star",
					{ "sourceInterval": [74, 79] },
					[
						"app",
						{ "sourceInterval": [74, 78] },
						"Rule",
						[]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [80, 83] },
					"}"
				]
			]
		],
		"SuperGrammar": [
			"define",
			{ "sourceInterval": [87, 116] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [106, 116] },
				[
					"terminal",
					{ "sourceInterval": [106, 110] },
					"<:"
				],
				[
					"app",
					{ "sourceInterval": [111, 116] },
					"ident",
					[]
				]
			]
		],
		"Rule_define": [
			"define",
			{ "sourceInterval": [131, 181] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [131, 170] },
				[
					"app",
					{ "sourceInterval": [131, 136] },
					"ident",
					[]
				],
				[
					"opt",
					{ "sourceInterval": [137, 145] },
					[
						"app",
						{ "sourceInterval": [137, 144] },
						"Formals",
						[]
					]
				],
				[
					"opt",
					{ "sourceInterval": [146, 156] },
					[
						"app",
						{ "sourceInterval": [146, 155] },
						"ruleDescr",
						[]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [157, 160] },
					"="
				],
				[
					"app",
					{ "sourceInterval": [162, 170] },
					"RuleBody",
					[]
				]
			]
		],
		"Rule_override": [
			"define",
			{ "sourceInterval": [188, 248] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [188, 235] },
				[
					"app",
					{ "sourceInterval": [188, 193] },
					"ident",
					[]
				],
				[
					"opt",
					{ "sourceInterval": [194, 202] },
					[
						"app",
						{ "sourceInterval": [194, 201] },
						"Formals",
						[]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [214, 218] },
					":="
				],
				[
					"app",
					{ "sourceInterval": [219, 235] },
					"OverrideRuleBody",
					[]
				]
			]
		],
		"Rule_extend": [
			"define",
			{ "sourceInterval": [255, 305] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [255, 294] },
				[
					"app",
					{ "sourceInterval": [255, 260] },
					"ident",
					[]
				],
				[
					"opt",
					{ "sourceInterval": [261, 269] },
					[
						"app",
						{ "sourceInterval": [261, 268] },
						"Formals",
						[]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [281, 285] },
					"+="
				],
				[
					"app",
					{ "sourceInterval": [286, 294] },
					"RuleBody",
					[]
				]
			]
		],
		"Rule": [
			"define",
			{ "sourceInterval": [120, 305] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [131, 305] },
				[
					"app",
					{ "sourceInterval": [131, 170] },
					"Rule_define",
					[]
				],
				[
					"app",
					{ "sourceInterval": [188, 235] },
					"Rule_override",
					[]
				],
				[
					"app",
					{ "sourceInterval": [255, 294] },
					"Rule_extend",
					[]
				]
			]
		],
		"RuleBody": [
			"define",
			{ "sourceInterval": [309, 362] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [324, 362] },
				[
					"opt",
					{ "sourceInterval": [324, 328] },
					[
						"terminal",
						{ "sourceInterval": [324, 327] },
						"|"
					]
				],
				[
					"app",
					{ "sourceInterval": [329, 362] },
					"NonemptyListOf",
					[[
						"app",
						{ "sourceInterval": [344, 356] },
						"TopLevelTerm",
						[]
					], [
						"terminal",
						{ "sourceInterval": [358, 361] },
						"|"
					]]
				]
			]
		],
		"TopLevelTerm_inline": [
			"define",
			{ "sourceInterval": [385, 408] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [385, 397] },
				[
					"app",
					{ "sourceInterval": [385, 388] },
					"Seq",
					[]
				],
				[
					"app",
					{ "sourceInterval": [389, 397] },
					"caseName",
					[]
				]
			]
		],
		"TopLevelTerm": [
			"define",
			{ "sourceInterval": [366, 418] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [385, 418] },
				[
					"app",
					{ "sourceInterval": [385, 397] },
					"TopLevelTerm_inline",
					[]
				],
				[
					"app",
					{ "sourceInterval": [415, 418] },
					"Seq",
					[]
				]
			]
		],
		"OverrideRuleBody": [
			"define",
			{ "sourceInterval": [422, 491] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [445, 491] },
				[
					"opt",
					{ "sourceInterval": [445, 449] },
					[
						"terminal",
						{ "sourceInterval": [445, 448] },
						"|"
					]
				],
				[
					"app",
					{ "sourceInterval": [450, 491] },
					"NonemptyListOf",
					[[
						"app",
						{ "sourceInterval": [465, 485] },
						"OverrideTopLevelTerm",
						[]
					], [
						"terminal",
						{ "sourceInterval": [487, 490] },
						"|"
					]]
				]
			]
		],
		"OverrideTopLevelTerm_superSplice": [
			"define",
			{ "sourceInterval": [522, 543] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [522, 527] },
				"..."
			]
		],
		"OverrideTopLevelTerm": [
			"define",
			{ "sourceInterval": [495, 562] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [522, 562] },
				[
					"app",
					{ "sourceInterval": [522, 527] },
					"OverrideTopLevelTerm_superSplice",
					[]
				],
				[
					"app",
					{ "sourceInterval": [550, 562] },
					"TopLevelTerm",
					[]
				]
			]
		],
		"Formals": [
			"define",
			{ "sourceInterval": [566, 606] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [580, 606] },
				[
					"terminal",
					{ "sourceInterval": [580, 583] },
					"<"
				],
				[
					"app",
					{ "sourceInterval": [584, 602] },
					"ListOf",
					[[
						"app",
						{ "sourceInterval": [591, 596] },
						"ident",
						[]
					], [
						"terminal",
						{ "sourceInterval": [598, 601] },
						","
					]]
				],
				[
					"terminal",
					{ "sourceInterval": [603, 606] },
					">"
				]
			]
		],
		"Params": [
			"define",
			{ "sourceInterval": [610, 647] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [623, 647] },
				[
					"terminal",
					{ "sourceInterval": [623, 626] },
					"<"
				],
				[
					"app",
					{ "sourceInterval": [627, 643] },
					"ListOf",
					[[
						"app",
						{ "sourceInterval": [634, 637] },
						"Seq",
						[]
					], [
						"terminal",
						{ "sourceInterval": [639, 642] },
						","
					]]
				],
				[
					"terminal",
					{ "sourceInterval": [644, 647] },
					">"
				]
			]
		],
		"Alt": [
			"define",
			{ "sourceInterval": [651, 685] },
			null,
			[],
			[
				"app",
				{ "sourceInterval": [661, 685] },
				"NonemptyListOf",
				[[
					"app",
					{ "sourceInterval": [676, 679] },
					"Seq",
					[]
				], [
					"terminal",
					{ "sourceInterval": [681, 684] },
					"|"
				]]
			]
		],
		"Seq": [
			"define",
			{ "sourceInterval": [689, 704] },
			null,
			[],
			[
				"star",
				{ "sourceInterval": [699, 704] },
				[
					"app",
					{ "sourceInterval": [699, 703] },
					"Iter",
					[]
				]
			]
		],
		"Iter_star": [
			"define",
			{ "sourceInterval": [719, 736] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [719, 727] },
				[
					"app",
					{ "sourceInterval": [719, 723] },
					"Pred",
					[]
				],
				[
					"terminal",
					{ "sourceInterval": [724, 727] },
					"*"
				]
			]
		],
		"Iter_plus": [
			"define",
			{ "sourceInterval": [743, 760] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [743, 751] },
				[
					"app",
					{ "sourceInterval": [743, 747] },
					"Pred",
					[]
				],
				[
					"terminal",
					{ "sourceInterval": [748, 751] },
					"+"
				]
			]
		],
		"Iter_opt": [
			"define",
			{ "sourceInterval": [767, 783] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [767, 775] },
				[
					"app",
					{ "sourceInterval": [767, 771] },
					"Pred",
					[]
				],
				[
					"terminal",
					{ "sourceInterval": [772, 775] },
					"?"
				]
			]
		],
		"Iter": [
			"define",
			{ "sourceInterval": [708, 794] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [719, 794] },
				[
					"app",
					{ "sourceInterval": [719, 727] },
					"Iter_star",
					[]
				],
				[
					"app",
					{ "sourceInterval": [743, 751] },
					"Iter_plus",
					[]
				],
				[
					"app",
					{ "sourceInterval": [767, 775] },
					"Iter_opt",
					[]
				],
				[
					"app",
					{ "sourceInterval": [790, 794] },
					"Pred",
					[]
				]
			]
		],
		"Pred_not": [
			"define",
			{ "sourceInterval": [809, 824] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [809, 816] },
				[
					"terminal",
					{ "sourceInterval": [809, 812] },
					"~"
				],
				[
					"app",
					{ "sourceInterval": [813, 816] },
					"Lex",
					[]
				]
			]
		],
		"Pred_lookahead": [
			"define",
			{ "sourceInterval": [831, 852] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [831, 838] },
				[
					"terminal",
					{ "sourceInterval": [831, 834] },
					"&"
				],
				[
					"app",
					{ "sourceInterval": [835, 838] },
					"Lex",
					[]
				]
			]
		],
		"Pred": [
			"define",
			{ "sourceInterval": [798, 862] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [809, 862] },
				[
					"app",
					{ "sourceInterval": [809, 816] },
					"Pred_not",
					[]
				],
				[
					"app",
					{ "sourceInterval": [831, 838] },
					"Pred_lookahead",
					[]
				],
				[
					"app",
					{ "sourceInterval": [859, 862] },
					"Lex",
					[]
				]
			]
		],
		"Lex_lex": [
			"define",
			{ "sourceInterval": [876, 892] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [876, 884] },
				[
					"terminal",
					{ "sourceInterval": [876, 879] },
					"#"
				],
				[
					"app",
					{ "sourceInterval": [880, 884] },
					"Base",
					[]
				]
			]
		],
		"Lex": [
			"define",
			{ "sourceInterval": [866, 903] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [876, 903] },
				[
					"app",
					{ "sourceInterval": [876, 884] },
					"Lex_lex",
					[]
				],
				[
					"app",
					{ "sourceInterval": [899, 903] },
					"Base",
					[]
				]
			]
		],
		"Base_application": [
			"define",
			{ "sourceInterval": [918, 979] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [918, 963] },
				[
					"app",
					{ "sourceInterval": [918, 923] },
					"ident",
					[]
				],
				[
					"opt",
					{ "sourceInterval": [924, 931] },
					[
						"app",
						{ "sourceInterval": [924, 930] },
						"Params",
						[]
					]
				],
				[
					"not",
					{ "sourceInterval": [932, 963] },
					[
						"alt",
						{ "sourceInterval": [934, 962] },
						[
							"seq",
							{ "sourceInterval": [934, 948] },
							[
								"opt",
								{ "sourceInterval": [934, 944] },
								[
									"app",
									{ "sourceInterval": [934, 943] },
									"ruleDescr",
									[]
								]
							],
							[
								"terminal",
								{ "sourceInterval": [945, 948] },
								"="
							]
						],
						[
							"terminal",
							{ "sourceInterval": [951, 955] },
							":="
						],
						[
							"terminal",
							{ "sourceInterval": [958, 962] },
							"+="
						]
					]
				]
			]
		],
		"Base_range": [
			"define",
			{ "sourceInterval": [986, 1041] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [986, 1022] },
				[
					"app",
					{ "sourceInterval": [986, 1001] },
					"oneCharTerminal",
					[]
				],
				[
					"terminal",
					{ "sourceInterval": [1002, 1006] },
					".."
				],
				[
					"app",
					{ "sourceInterval": [1007, 1022] },
					"oneCharTerminal",
					[]
				]
			]
		],
		"Base_terminal": [
			"define",
			{ "sourceInterval": [1048, 1106] },
			null,
			[],
			[
				"app",
				{ "sourceInterval": [1048, 1056] },
				"terminal",
				[]
			]
		],
		"Base_paren": [
			"define",
			{ "sourceInterval": [1113, 1168] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [1113, 1124] },
				[
					"terminal",
					{ "sourceInterval": [1113, 1116] },
					"("
				],
				[
					"app",
					{ "sourceInterval": [1117, 1120] },
					"Alt",
					[]
				],
				[
					"terminal",
					{ "sourceInterval": [1121, 1124] },
					")"
				]
			]
		],
		"Base": [
			"define",
			{ "sourceInterval": [907, 1168] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [918, 1168] },
				[
					"app",
					{ "sourceInterval": [918, 963] },
					"Base_application",
					[]
				],
				[
					"app",
					{ "sourceInterval": [986, 1022] },
					"Base_range",
					[]
				],
				[
					"app",
					{ "sourceInterval": [1048, 1056] },
					"Base_terminal",
					[]
				],
				[
					"app",
					{ "sourceInterval": [1113, 1124] },
					"Base_paren",
					[]
				]
			]
		],
		"ruleDescr": [
			"define",
			{ "sourceInterval": [1172, 1231] },
			"a rule description",
			[],
			[
				"seq",
				{ "sourceInterval": [1210, 1231] },
				[
					"terminal",
					{ "sourceInterval": [1210, 1213] },
					"("
				],
				[
					"app",
					{ "sourceInterval": [1214, 1227] },
					"ruleDescrText",
					[]
				],
				[
					"terminal",
					{ "sourceInterval": [1228, 1231] },
					")"
				]
			]
		],
		"ruleDescrText": [
			"define",
			{ "sourceInterval": [1235, 1266] },
			null,
			[],
			[
				"star",
				{ "sourceInterval": [1255, 1266] },
				[
					"seq",
					{ "sourceInterval": [1256, 1264] },
					[
						"not",
						{ "sourceInterval": [1256, 1260] },
						[
							"terminal",
							{ "sourceInterval": [1257, 1260] },
							")"
						]
					],
					[
						"app",
						{ "sourceInterval": [1261, 1264] },
						"any",
						[]
					]
				]
			]
		],
		"caseName": [
			"define",
			{ "sourceInterval": [1270, 1338] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [1285, 1338] },
				[
					"terminal",
					{ "sourceInterval": [1285, 1289] },
					"--"
				],
				[
					"star",
					{ "sourceInterval": [1290, 1304] },
					[
						"seq",
						{ "sourceInterval": [1291, 1302] },
						[
							"not",
							{ "sourceInterval": [1291, 1296] },
							[
								"terminal",
								{ "sourceInterval": [1292, 1296] },
								"\n"
							]
						],
						[
							"app",
							{ "sourceInterval": [1297, 1302] },
							"space",
							[]
						]
					]
				],
				[
					"app",
					{ "sourceInterval": [1305, 1309] },
					"name",
					[]
				],
				[
					"star",
					{ "sourceInterval": [1310, 1324] },
					[
						"seq",
						{ "sourceInterval": [1311, 1322] },
						[
							"not",
							{ "sourceInterval": [1311, 1316] },
							[
								"terminal",
								{ "sourceInterval": [1312, 1316] },
								"\n"
							]
						],
						[
							"app",
							{ "sourceInterval": [1317, 1322] },
							"space",
							[]
						]
					]
				],
				[
					"alt",
					{ "sourceInterval": [1326, 1337] },
					[
						"terminal",
						{ "sourceInterval": [1326, 1330] },
						"\n"
					],
					[
						"lookahead",
						{ "sourceInterval": [1333, 1337] },
						[
							"terminal",
							{ "sourceInterval": [1334, 1337] },
							"}"
						]
					]
				]
			]
		],
		"name": [
			"define",
			{ "sourceInterval": [1342, 1382] },
			"a name",
			[],
			[
				"seq",
				{ "sourceInterval": [1363, 1382] },
				[
					"app",
					{ "sourceInterval": [1363, 1372] },
					"nameFirst",
					[]
				],
				[
					"star",
					{ "sourceInterval": [1373, 1382] },
					[
						"app",
						{ "sourceInterval": [1373, 1381] },
						"nameRest",
						[]
					]
				]
			]
		],
		"nameFirst": [
			"define",
			{ "sourceInterval": [1386, 1418] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [1402, 1418] },
				[
					"terminal",
					{ "sourceInterval": [1402, 1405] },
					"_"
				],
				[
					"app",
					{ "sourceInterval": [1412, 1418] },
					"letter",
					[]
				]
			]
		],
		"nameRest": [
			"define",
			{ "sourceInterval": [1422, 1452] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [1437, 1452] },
				[
					"terminal",
					{ "sourceInterval": [1437, 1440] },
					"_"
				],
				[
					"app",
					{ "sourceInterval": [1447, 1452] },
					"alnum",
					[]
				]
			]
		],
		"ident": [
			"define",
			{ "sourceInterval": [1456, 1489] },
			"an identifier",
			[],
			[
				"app",
				{ "sourceInterval": [1485, 1489] },
				"name",
				[]
			]
		],
		"terminal": [
			"define",
			{ "sourceInterval": [1493, 1531] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [1508, 1531] },
				[
					"terminal",
					{ "sourceInterval": [1508, 1512] },
					"\""
				],
				[
					"star",
					{ "sourceInterval": [1513, 1526] },
					[
						"app",
						{ "sourceInterval": [1513, 1525] },
						"terminalChar",
						[]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [1527, 1531] },
					"\""
				]
			]
		],
		"oneCharTerminal": [
			"define",
			{ "sourceInterval": [1535, 1579] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [1557, 1579] },
				[
					"terminal",
					{ "sourceInterval": [1557, 1561] },
					"\""
				],
				[
					"app",
					{ "sourceInterval": [1562, 1574] },
					"terminalChar",
					[]
				],
				[
					"terminal",
					{ "sourceInterval": [1575, 1579] },
					"\""
				]
			]
		],
		"terminalChar": [
			"define",
			{ "sourceInterval": [1583, 1660] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [1602, 1660] },
				[
					"app",
					{ "sourceInterval": [1602, 1612] },
					"escapeChar",
					[]
				],
				[
					"seq",
					{ "sourceInterval": [1621, 1660] },
					[
						"not",
						{ "sourceInterval": [1621, 1626] },
						[
							"terminal",
							{ "sourceInterval": [1622, 1626] },
							"\\"
						]
					],
					[
						"not",
						{ "sourceInterval": [1627, 1632] },
						[
							"terminal",
							{ "sourceInterval": [1628, 1632] },
							"\""
						]
					],
					[
						"not",
						{ "sourceInterval": [1633, 1638] },
						[
							"terminal",
							{ "sourceInterval": [1634, 1638] },
							"\n"
						]
					],
					[
						"range",
						{ "sourceInterval": [1639, 1660] },
						"\0",
						"􏿿"
					]
				]
			]
		],
		"escapeChar_backslash": [
			"define",
			{ "sourceInterval": [1703, 1758] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [1703, 1709] },
				"\\\\"
			]
		],
		"escapeChar_doubleQuote": [
			"define",
			{ "sourceInterval": [1765, 1822] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [1765, 1771] },
				"\\\""
			]
		],
		"escapeChar_singleQuote": [
			"define",
			{ "sourceInterval": [1829, 1886] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [1829, 1835] },
				"\\'"
			]
		],
		"escapeChar_backspace": [
			"define",
			{ "sourceInterval": [1893, 1948] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [1893, 1898] },
				"\\b"
			]
		],
		"escapeChar_lineFeed": [
			"define",
			{ "sourceInterval": [1955, 2009] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [1955, 1960] },
				"\\n"
			]
		],
		"escapeChar_carriageReturn": [
			"define",
			{ "sourceInterval": [2016, 2076] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [2016, 2021] },
				"\\r"
			]
		],
		"escapeChar_tab": [
			"define",
			{ "sourceInterval": [2083, 2132] },
			null,
			[],
			[
				"terminal",
				{ "sourceInterval": [2083, 2088] },
				"\\t"
			]
		],
		"escapeChar_unicodeCodePoint": [
			"define",
			{ "sourceInterval": [2139, 2243] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [2139, 2221] },
				[
					"terminal",
					{ "sourceInterval": [2139, 2145] },
					"\\u{"
				],
				[
					"app",
					{ "sourceInterval": [2146, 2154] },
					"hexDigit",
					[]
				],
				[
					"opt",
					{ "sourceInterval": [2155, 2164] },
					[
						"app",
						{ "sourceInterval": [2155, 2163] },
						"hexDigit",
						[]
					]
				],
				[
					"opt",
					{ "sourceInterval": [2165, 2174] },
					[
						"app",
						{ "sourceInterval": [2165, 2173] },
						"hexDigit",
						[]
					]
				],
				[
					"opt",
					{ "sourceInterval": [2188, 2197] },
					[
						"app",
						{ "sourceInterval": [2188, 2196] },
						"hexDigit",
						[]
					]
				],
				[
					"opt",
					{ "sourceInterval": [2198, 2207] },
					[
						"app",
						{ "sourceInterval": [2198, 2206] },
						"hexDigit",
						[]
					]
				],
				[
					"opt",
					{ "sourceInterval": [2208, 2217] },
					[
						"app",
						{ "sourceInterval": [2208, 2216] },
						"hexDigit",
						[]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [2218, 2221] },
					"}"
				]
			]
		],
		"escapeChar_unicodeEscape": [
			"define",
			{ "sourceInterval": [2250, 2309] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [2250, 2291] },
				[
					"terminal",
					{ "sourceInterval": [2250, 2255] },
					"\\u"
				],
				[
					"app",
					{ "sourceInterval": [2256, 2264] },
					"hexDigit",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2265, 2273] },
					"hexDigit",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2274, 2282] },
					"hexDigit",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2283, 2291] },
					"hexDigit",
					[]
				]
			]
		],
		"escapeChar_hexEscape": [
			"define",
			{ "sourceInterval": [2316, 2371] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [2316, 2339] },
				[
					"terminal",
					{ "sourceInterval": [2316, 2321] },
					"\\x"
				],
				[
					"app",
					{ "sourceInterval": [2322, 2330] },
					"hexDigit",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2331, 2339] },
					"hexDigit",
					[]
				]
			]
		],
		"escapeChar": [
			"define",
			{ "sourceInterval": [1664, 2371] },
			"an escape sequence",
			[],
			[
				"alt",
				{ "sourceInterval": [1703, 2371] },
				[
					"app",
					{ "sourceInterval": [1703, 1709] },
					"escapeChar_backslash",
					[]
				],
				[
					"app",
					{ "sourceInterval": [1765, 1771] },
					"escapeChar_doubleQuote",
					[]
				],
				[
					"app",
					{ "sourceInterval": [1829, 1835] },
					"escapeChar_singleQuote",
					[]
				],
				[
					"app",
					{ "sourceInterval": [1893, 1898] },
					"escapeChar_backspace",
					[]
				],
				[
					"app",
					{ "sourceInterval": [1955, 1960] },
					"escapeChar_lineFeed",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2016, 2021] },
					"escapeChar_carriageReturn",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2083, 2088] },
					"escapeChar_tab",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2139, 2221] },
					"escapeChar_unicodeCodePoint",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2250, 2291] },
					"escapeChar_unicodeEscape",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2316, 2339] },
					"escapeChar_hexEscape",
					[]
				]
			]
		],
		"space": [
			"extend",
			{ "sourceInterval": [2375, 2394] },
			null,
			[],
			[
				"app",
				{ "sourceInterval": [2387, 2394] },
				"comment",
				[]
			]
		],
		"comment_singleLine": [
			"define",
			{ "sourceInterval": [2412, 2458] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [2412, 2443] },
				[
					"terminal",
					{ "sourceInterval": [2412, 2416] },
					"//"
				],
				[
					"star",
					{ "sourceInterval": [2417, 2429] },
					[
						"seq",
						{ "sourceInterval": [2418, 2427] },
						[
							"not",
							{ "sourceInterval": [2418, 2423] },
							[
								"terminal",
								{ "sourceInterval": [2419, 2423] },
								"\n"
							]
						],
						[
							"app",
							{ "sourceInterval": [2424, 2427] },
							"any",
							[]
						]
					]
				],
				[
					"lookahead",
					{ "sourceInterval": [2430, 2443] },
					[
						"alt",
						{ "sourceInterval": [2432, 2442] },
						[
							"terminal",
							{ "sourceInterval": [2432, 2436] },
							"\n"
						],
						[
							"app",
							{ "sourceInterval": [2439, 2442] },
							"end",
							[]
						]
					]
				]
			]
		],
		"comment_multiLine": [
			"define",
			{ "sourceInterval": [2465, 2501] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [2465, 2487] },
				[
					"terminal",
					{ "sourceInterval": [2465, 2469] },
					"/*"
				],
				[
					"star",
					{ "sourceInterval": [2470, 2482] },
					[
						"seq",
						{ "sourceInterval": [2471, 2480] },
						[
							"not",
							{ "sourceInterval": [2471, 2476] },
							[
								"terminal",
								{ "sourceInterval": [2472, 2476] },
								"*/"
							]
						],
						[
							"app",
							{ "sourceInterval": [2477, 2480] },
							"any",
							[]
						]
					]
				],
				[
					"terminal",
					{ "sourceInterval": [2483, 2487] },
					"*/"
				]
			]
		],
		"comment": [
			"define",
			{ "sourceInterval": [2398, 2501] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [2412, 2501] },
				[
					"app",
					{ "sourceInterval": [2412, 2443] },
					"comment_singleLine",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2465, 2487] },
					"comment_multiLine",
					[]
				]
			]
		],
		"tokens": [
			"define",
			{ "sourceInterval": [2505, 2520] },
			null,
			[],
			[
				"star",
				{ "sourceInterval": [2514, 2520] },
				[
					"app",
					{ "sourceInterval": [2514, 2519] },
					"token",
					[]
				]
			]
		],
		"token": [
			"define",
			{ "sourceInterval": [2524, 2600] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [2532, 2600] },
				[
					"app",
					{ "sourceInterval": [2532, 2540] },
					"caseName",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2543, 2550] },
					"comment",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2553, 2558] },
					"ident",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2561, 2569] },
					"operator",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2572, 2583] },
					"punctuation",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2586, 2594] },
					"terminal",
					[]
				],
				[
					"app",
					{ "sourceInterval": [2597, 2600] },
					"any",
					[]
				]
			]
		],
		"operator": [
			"define",
			{ "sourceInterval": [2604, 2669] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [2615, 2669] },
				[
					"terminal",
					{ "sourceInterval": [2615, 2619] },
					"<:"
				],
				[
					"terminal",
					{ "sourceInterval": [2622, 2625] },
					"="
				],
				[
					"terminal",
					{ "sourceInterval": [2628, 2632] },
					":="
				],
				[
					"terminal",
					{ "sourceInterval": [2635, 2639] },
					"+="
				],
				[
					"terminal",
					{ "sourceInterval": [2642, 2645] },
					"*"
				],
				[
					"terminal",
					{ "sourceInterval": [2648, 2651] },
					"+"
				],
				[
					"terminal",
					{ "sourceInterval": [2654, 2657] },
					"?"
				],
				[
					"terminal",
					{ "sourceInterval": [2660, 2663] },
					"~"
				],
				[
					"terminal",
					{ "sourceInterval": [2666, 2669] },
					"&"
				]
			]
		],
		"punctuation": [
			"define",
			{ "sourceInterval": [2673, 2709] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [2687, 2709] },
				[
					"terminal",
					{ "sourceInterval": [2687, 2690] },
					"<"
				],
				[
					"terminal",
					{ "sourceInterval": [2693, 2696] },
					">"
				],
				[
					"terminal",
					{ "sourceInterval": [2699, 2702] },
					","
				],
				[
					"terminal",
					{ "sourceInterval": [2705, 2709] },
					"--"
				]
			]
		]
	}
]);
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/buildGrammar.js
const superSplicePlaceholder = Object.create(PExpr.prototype);
function namespaceHas(ns, name) {
	for (const prop in ns) if (prop === name) return true;
	return false;
}
function buildGrammar(match, namespace, optOhmGrammarForTesting) {
	const builder = new Builder();
	let decl;
	let currentRuleName;
	let currentRuleFormals;
	let overriding = false;
	return (optOhmGrammarForTesting || ohm_grammar_default).createSemantics().addOperation("visit", {
		Grammars(grammarIter) {
			return grammarIter.children.map((c) => c.visit());
		},
		Grammar(id, s, _open, rules, _close) {
			const grammarName = id.visit();
			decl = builder.newGrammar(grammarName);
			s.child(0) && s.child(0).visit();
			rules.children.map((c) => c.visit());
			const g = decl.build();
			g.source = this.source.trimmed();
			if (namespaceHas(namespace, grammarName)) throw duplicateGrammarDeclaration(g, namespace);
			namespace[grammarName] = g;
			return g;
		},
		SuperGrammar(_, n) {
			const superGrammarName = n.visit();
			if (superGrammarName === "null") decl.withSuperGrammar(null);
			else {
				if (!namespace || !namespaceHas(namespace, superGrammarName)) throw undeclaredGrammar(superGrammarName, namespace, n.source);
				decl.withSuperGrammar(namespace[superGrammarName]);
			}
		},
		Rule_define(n, fs, d, _, b) {
			currentRuleName = n.visit();
			currentRuleFormals = fs.children.map((c) => c.visit())[0] || [];
			if (!decl.defaultStartRule && decl.ensureSuperGrammar() !== Grammar.ProtoBuiltInRules) decl.withDefaultStartRule(currentRuleName);
			const body = b.visit();
			const description = d.children.map((c) => c.visit())[0];
			const source = this.source.trimmed();
			return decl.define(currentRuleName, currentRuleFormals, body, description, source);
		},
		Rule_override(n, fs, _, b) {
			currentRuleName = n.visit();
			currentRuleFormals = fs.children.map((c) => c.visit())[0] || [];
			const source = this.source.trimmed();
			decl.ensureSuperGrammarRuleForOverriding(currentRuleName, source);
			overriding = true;
			const body = b.visit();
			overriding = false;
			return decl.override(currentRuleName, currentRuleFormals, body, null, source);
		},
		Rule_extend(n, fs, _, b) {
			currentRuleName = n.visit();
			currentRuleFormals = fs.children.map((c) => c.visit())[0] || [];
			const body = b.visit();
			const source = this.source.trimmed();
			return decl.extend(currentRuleName, currentRuleFormals, body, null, source);
		},
		RuleBody(_, terms) {
			return builder.alt(...terms.visit()).withSource(this.source);
		},
		OverrideRuleBody(_, terms) {
			const args = terms.visit();
			const expansionPos = args.indexOf(superSplicePlaceholder);
			if (expansionPos >= 0) {
				const beforeTerms = args.slice(0, expansionPos);
				const afterTerms = args.slice(expansionPos + 1);
				afterTerms.forEach((t) => {
					if (t === superSplicePlaceholder) throw multipleSuperSplices(t);
				});
				return new Splice(decl.superGrammar, currentRuleName, beforeTerms, afterTerms).withSource(this.source);
			} else return builder.alt(...args).withSource(this.source);
		},
		Formals(opointy, fs, cpointy) {
			return fs.visit();
		},
		Params(opointy, ps, cpointy) {
			return ps.visit();
		},
		Alt(seqs) {
			return builder.alt(...seqs.visit()).withSource(this.source);
		},
		TopLevelTerm_inline(b, n) {
			const inlineRuleName = currentRuleName + "_" + n.visit();
			const body = b.visit();
			const source = this.source.trimmed();
			const isNewRuleDeclaration = !(decl.superGrammar && decl.superGrammar.rules[inlineRuleName]);
			if (overriding && !isNewRuleDeclaration) decl.override(inlineRuleName, currentRuleFormals, body, null, source);
			else decl.define(inlineRuleName, currentRuleFormals, body, null, source);
			const params = currentRuleFormals.map((formal) => builder.app(formal));
			return builder.app(inlineRuleName, params).withSource(body.source);
		},
		OverrideTopLevelTerm_superSplice(_) {
			return superSplicePlaceholder;
		},
		Seq(expr) {
			return builder.seq(...expr.children.map((c) => c.visit())).withSource(this.source);
		},
		Iter_star(x, _) {
			return builder.star(x.visit()).withSource(this.source);
		},
		Iter_plus(x, _) {
			return builder.plus(x.visit()).withSource(this.source);
		},
		Iter_opt(x, _) {
			return builder.opt(x.visit()).withSource(this.source);
		},
		Pred_not(_, x) {
			return builder.not(x.visit()).withSource(this.source);
		},
		Pred_lookahead(_, x) {
			return builder.lookahead(x.visit()).withSource(this.source);
		},
		Lex_lex(_, x) {
			return builder.lex(x.visit()).withSource(this.source);
		},
		Base_application(rule, ps) {
			const params = ps.children.map((c) => c.visit())[0] || [];
			return builder.app(rule.visit(), params).withSource(this.source);
		},
		Base_range(from, _, to) {
			return builder.range(from.visit(), to.visit()).withSource(this.source);
		},
		Base_terminal(expr) {
			return builder.terminal(expr.visit()).withSource(this.source);
		},
		Base_paren(open, x, close) {
			return x.visit();
		},
		ruleDescr(open, t, close) {
			return t.visit();
		},
		ruleDescrText(_) {
			return this.sourceString.trim();
		},
		caseName(_, space1, n, space2, end) {
			return n.visit();
		},
		name(first, rest) {
			return this.sourceString;
		},
		nameFirst(expr) {},
		nameRest(expr) {},
		terminal(open, cs, close) {
			return cs.children.map((c) => c.visit()).join("");
		},
		oneCharTerminal(open, c, close) {
			return c.visit();
		},
		escapeChar(c) {
			try {
				return unescapeCodePoint(this.sourceString);
			} catch (err) {
				if (err instanceof RangeError && err.message.startsWith("Invalid code point ")) throw invalidCodePoint(c);
				throw err;
			}
		},
		NonemptyListOf(x, _, xs) {
			return [x.visit()].concat(xs.children.map((c) => c.visit()));
		},
		EmptyListOf() {
			return [];
		},
		_terminal() {
			return this.sourceString;
		}
	})(match).visit();
}
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/dist/operations-and-attributes.js
var operations_and_attributes_default = makeRecipe([
	"grammar",
	{ "source": "OperationsAndAttributes {\n\n  AttributeSignature =\n    name\n\n  OperationSignature =\n    name Formals?\n\n  Formals\n    = \"(\" ListOf<name, \",\"> \")\"\n\n  name  (a name)\n    = nameFirst nameRest*\n\n  nameFirst\n    = \"_\"\n    | letter\n\n  nameRest\n    = \"_\"\n    | alnum\n\n}" },
	"OperationsAndAttributes",
	null,
	"AttributeSignature",
	{
		"AttributeSignature": [
			"define",
			{ "sourceInterval": [29, 58] },
			null,
			[],
			[
				"app",
				{ "sourceInterval": [54, 58] },
				"name",
				[]
			]
		],
		"OperationSignature": [
			"define",
			{ "sourceInterval": [62, 100] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [87, 100] },
				[
					"app",
					{ "sourceInterval": [87, 91] },
					"name",
					[]
				],
				[
					"opt",
					{ "sourceInterval": [92, 100] },
					[
						"app",
						{ "sourceInterval": [92, 99] },
						"Formals",
						[]
					]
				]
			]
		],
		"Formals": [
			"define",
			{ "sourceInterval": [104, 143] },
			null,
			[],
			[
				"seq",
				{ "sourceInterval": [118, 143] },
				[
					"terminal",
					{ "sourceInterval": [118, 121] },
					"("
				],
				[
					"app",
					{ "sourceInterval": [122, 139] },
					"ListOf",
					[[
						"app",
						{ "sourceInterval": [129, 133] },
						"name",
						[]
					], [
						"terminal",
						{ "sourceInterval": [135, 138] },
						","
					]]
				],
				[
					"terminal",
					{ "sourceInterval": [140, 143] },
					")"
				]
			]
		],
		"name": [
			"define",
			{ "sourceInterval": [147, 187] },
			"a name",
			[],
			[
				"seq",
				{ "sourceInterval": [168, 187] },
				[
					"app",
					{ "sourceInterval": [168, 177] },
					"nameFirst",
					[]
				],
				[
					"star",
					{ "sourceInterval": [178, 187] },
					[
						"app",
						{ "sourceInterval": [178, 186] },
						"nameRest",
						[]
					]
				]
			]
		],
		"nameFirst": [
			"define",
			{ "sourceInterval": [191, 223] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [207, 223] },
				[
					"terminal",
					{ "sourceInterval": [207, 210] },
					"_"
				],
				[
					"app",
					{ "sourceInterval": [217, 223] },
					"letter",
					[]
				]
			]
		],
		"nameRest": [
			"define",
			{ "sourceInterval": [227, 257] },
			null,
			[],
			[
				"alt",
				{ "sourceInterval": [242, 257] },
				[
					"terminal",
					{ "sourceInterval": [242, 245] },
					"_"
				],
				[
					"app",
					{ "sourceInterval": [252, 257] },
					"alnum",
					[]
				]
			]
		]
	}
]);
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/semanticsDeferredInit.js
initBuiltInSemantics(Grammar.BuiltInRules);
initPrototypeParser(operations_and_attributes_default);
function initBuiltInSemantics(builtInRules) {
	const actions = {
		empty() {
			return this.iteration();
		},
		nonEmpty(first, _, rest) {
			return this.iteration([first].concat(rest.children));
		},
		self(..._children) {
			return this;
		}
	};
	Semantics.BuiltInSemantics = Semantics.createSemantics(builtInRules, null).addOperation("asIteration", {
		emptyListOf: actions.empty,
		nonemptyListOf: actions.nonEmpty,
		EmptyListOf: actions.empty,
		NonemptyListOf: actions.nonEmpty,
		_iter: actions.self
	});
}
function initPrototypeParser(grammar) {
	Semantics.prototypeGrammarSemantics = grammar.createSemantics().addOperation("parse", {
		AttributeSignature(name) {
			return {
				name: name.parse(),
				formals: []
			};
		},
		OperationSignature(name, optFormals) {
			return {
				name: name.parse(),
				formals: optFormals.children.map((c) => c.parse())[0] || []
			};
		},
		Formals(oparen, fs, cparen) {
			return fs.asIteration().children.map((c) => c.parse());
		},
		name(first, rest) {
			return this.sourceString;
		}
	});
	Semantics.prototypeGrammar = grammar;
}
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/findIndentation.js
function findIndentation(input) {
	let pos = 0;
	const stack = [0];
	const topOfStack = () => stack[stack.length - 1];
	const result = {};
	const regex = /( *).*(?:$|\r?\n|\r)/g;
	let match;
	while ((match = regex.exec(input)) != null) {
		const [line, indent] = match;
		if (line.length === 0) break;
		const indentSize = indent.length;
		const prevSize = topOfStack();
		const indentPos = pos + indentSize;
		if (indentSize > prevSize) {
			stack.push(indentSize);
			result[indentPos] = 1;
		} else if (indentSize < prevSize) {
			const prevLength = stack.length;
			while (topOfStack() !== indentSize) stack.pop();
			result[indentPos] = -1 * (prevLength - stack.length);
		}
		pos += line.length;
	}
	if (stack.length > 1) result[pos] = 1 - stack.length;
	return result;
}
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/IndentationSensitive.js
const INDENT_DESCRIPTION = "an indented block";
const DEDENT_DESCRIPTION = "a dedent";
const INVALID_CODE_POINT = 1114112;
var InputStreamWithIndentation = class extends InputStream {
	constructor(state) {
		super(state.input);
		this.state = state;
	}
	_indentationAt(pos) {
		return this.state.userData[pos] || 0;
	}
	atEnd() {
		return super.atEnd() && this._indentationAt(this.pos) === 0;
	}
	next() {
		if (this._indentationAt(this.pos) !== 0) {
			this.examinedLength = Math.max(this.examinedLength, this.pos);
			return;
		}
		return super.next();
	}
	nextCharCode() {
		if (this._indentationAt(this.pos) !== 0) {
			this.examinedLength = Math.max(this.examinedLength, this.pos);
			return INVALID_CODE_POINT;
		}
		return super.nextCharCode();
	}
	nextCodePoint() {
		if (this._indentationAt(this.pos) !== 0) {
			this.examinedLength = Math.max(this.examinedLength, this.pos);
			return INVALID_CODE_POINT;
		}
		return super.nextCodePoint();
	}
};
var Indentation = class extends PExpr {
	constructor(isIndent = true) {
		super();
		this.isIndent = isIndent;
	}
	allowsSkippingPrecedingSpace() {
		return true;
	}
	eval(state) {
		const { inputStream } = state;
		const pseudoTokens = state.userData;
		state.doNotMemoize = true;
		const origPos = inputStream.pos;
		const sign = this.isIndent ? 1 : -1;
		if ((pseudoTokens[origPos] || 0) * sign > 0) {
			state.userData = Object.create(pseudoTokens);
			state.userData[origPos] -= sign;
			state.pushBinding(new TerminalNode(0), origPos);
			return true;
		} else {
			state.processFailure(origPos, this);
			return false;
		}
	}
	getArity() {
		return 1;
	}
	_assertAllApplicationsAreValid(ruleName, grammar) {}
	_isNullable(grammar, memo) {
		return false;
	}
	assertChoicesHaveUniformArity(ruleName) {}
	assertIteratedExprsAreNotNullable(grammar) {}
	introduceParams(formals) {
		return this;
	}
	substituteParams(actuals) {
		return this;
	}
	toString() {
		return this.isIndent ? "indent" : "dedent";
	}
	toDisplayString() {
		return this.toString();
	}
	toFailure(grammar) {
		const description = this.isIndent ? INDENT_DESCRIPTION : DEDENT_DESCRIPTION;
		return new Failure(this, description, "description");
	}
};
const newAnyBody = new Splice(built_in_rules_default, "any", [new Apply("indent"), new Apply("dedent")], []);
const IndentationSensitive = new Builder().newGrammar("IndentationSensitive").withSuperGrammar(built_in_rules_default).define("indent", [], new Indentation(true), INDENT_DESCRIPTION, void 0, true).define("dedent", [], new Indentation(false), DEDENT_DESCRIPTION, void 0, true).extend("any", [], newAnyBody, "any character", void 0).build();
Object.assign(IndentationSensitive, {
	_matchStateInitializer(state) {
		state.userData = findIndentation(state.input);
		state.inputStream = new InputStreamWithIndentation(state);
	},
	supportsIncrementalParsing: false
});
//#endregion
//#region ../node_modules/.pnpm/ohm-js@17.2.1/node_modules/ohm-js/src/main.js
Grammar.initApplicationParser(ohm_grammar_default, buildGrammar);
//#endregion
//#region src/utils/parse-pgarray/grammar/grammar.ohm-bundle.js
const result = {};
result.PGArrayExpression = makeRecipe([
	"grammar",
	{ source: "PGArrayExpression {    \n    Array = \"ARRAY[\" ListOf<ArrayItem, \",\"> \"]\"\n\n    ArrayItem = stringLiteral | Array | quotelessString  | nullLiteral\n\n    stringLiteral = \"\\\"\" ((~(\"\\\"\" | escapedSymbol) any) | escapedSymbol)* \"\\\"\"\n    \n    quotelessString = (~forbiddenSymbolForQuoteless any)+\n\n	escapedSymbol = \"\\\\\" any\n\n    nullLiteral = \"NULL\"\n\n	forbiddenSymbolForQuoteless = \"[\" | \"]\" | \" , \" | \"\\\"\"  | nullLiteral\n}" },
	"PGArrayExpression",
	null,
	"Array",
	{
		Array: [
			"define",
			{ sourceInterval: [28, 71] },
			null,
			[],
			[
				"seq",
				{ sourceInterval: [36, 71] },
				[
					"terminal",
					{ sourceInterval: [36, 44] },
					"ARRAY["
				],
				[
					"app",
					{ sourceInterval: [45, 67] },
					"ListOf",
					[[
						"app",
						{ sourceInterval: [52, 61] },
						"ArrayItem",
						[]
					], [
						"terminal",
						{ sourceInterval: [63, 66] },
						","
					]]
				],
				[
					"terminal",
					{ sourceInterval: [68, 71] },
					"]"
				]
			]
		],
		ArrayItem: [
			"define",
			{ sourceInterval: [77, 143] },
			null,
			[],
			[
				"alt",
				{ sourceInterval: [89, 143] },
				[
					"app",
					{ sourceInterval: [89, 102] },
					"stringLiteral",
					[]
				],
				[
					"app",
					{ sourceInterval: [105, 110] },
					"Array",
					[]
				],
				[
					"app",
					{ sourceInterval: [113, 128] },
					"quotelessString",
					[]
				],
				[
					"app",
					{ sourceInterval: [132, 143] },
					"nullLiteral",
					[]
				]
			]
		],
		stringLiteral: [
			"define",
			{ sourceInterval: [149, 223] },
			null,
			[],
			[
				"seq",
				{ sourceInterval: [165, 223] },
				[
					"terminal",
					{ sourceInterval: [165, 169] },
					"\""
				],
				[
					"star",
					{ sourceInterval: [170, 218] },
					[
						"alt",
						{ sourceInterval: [171, 216] },
						[
							"seq",
							{ sourceInterval: [171, 200] },
							[
								"not",
								{ sourceInterval: [172, 195] },
								[
									"alt",
									{ sourceInterval: [174, 194] },
									[
										"terminal",
										{ sourceInterval: [174, 178] },
										"\""
									],
									[
										"app",
										{ sourceInterval: [181, 194] },
										"escapedSymbol",
										[]
									]
								]
							],
							[
								"app",
								{ sourceInterval: [196, 199] },
								"any",
								[]
							]
						],
						[
							"app",
							{ sourceInterval: [203, 216] },
							"escapedSymbol",
							[]
						]
					]
				],
				[
					"terminal",
					{ sourceInterval: [219, 223] },
					"\""
				]
			]
		],
		quotelessString: [
			"define",
			{ sourceInterval: [233, 286] },
			null,
			[],
			[
				"plus",
				{ sourceInterval: [251, 286] },
				[
					"seq",
					{ sourceInterval: [252, 284] },
					[
						"not",
						{ sourceInterval: [252, 280] },
						[
							"app",
							{ sourceInterval: [253, 280] },
							"forbiddenSymbolForQuoteless",
							[]
						]
					],
					[
						"app",
						{ sourceInterval: [281, 284] },
						"any",
						[]
					]
				]
			]
		],
		escapedSymbol: [
			"define",
			{ sourceInterval: [289, 313] },
			null,
			[],
			[
				"seq",
				{ sourceInterval: [305, 313] },
				[
					"terminal",
					{ sourceInterval: [305, 309] },
					"\\"
				],
				[
					"app",
					{ sourceInterval: [310, 313] },
					"any",
					[]
				]
			]
		],
		nullLiteral: [
			"define",
			{ sourceInterval: [319, 339] },
			null,
			[],
			[
				"terminal",
				{ sourceInterval: [333, 339] },
				"NULL"
			]
		],
		forbiddenSymbolForQuoteless: [
			"define",
			{ sourceInterval: [342, 411] },
			null,
			[],
			[
				"alt",
				{ sourceInterval: [372, 411] },
				[
					"terminal",
					{ sourceInterval: [372, 375] },
					"["
				],
				[
					"terminal",
					{ sourceInterval: [378, 381] },
					"]"
				],
				[
					"terminal",
					{ sourceInterval: [384, 389] },
					" , "
				],
				[
					"terminal",
					{ sourceInterval: [392, 396] },
					"\""
				],
				[
					"app",
					{ sourceInterval: [400, 411] },
					"nullLiteral",
					[]
				]
			]
		]
	}
]);
result.PGArrayLiteral = makeRecipe([
	"grammar",
	{ source: "PGArrayLiteral {    \n    Array = \"{\" ListOf<ArrayItem, \",\"> \"}\"\n\n    ArrayItem = stringLiteral | quotelessString | nullLiteral | Array\n\n    stringLiteral = \"\\\"\" ((~(\"\\\"\" | escapedSymbol) any) | escapedSymbol)* \"\\\"\"\n    \n    quotelessString = (~forbiddenSymbolForQuoteless any)+\n\n	escapedSymbol = \"\\\\\" any \n\n    nullLiteral = \"NULL\"\n\n	forbiddenSymbolForQuoteless = \"{\" | \"}\" | \",\" | \"\\\"\"  | nullLiteral\n}" },
	"PGArrayLiteral",
	null,
	"Array",
	{
		Array: [
			"define",
			{ sourceInterval: [25, 63] },
			null,
			[],
			[
				"seq",
				{ sourceInterval: [33, 63] },
				[
					"terminal",
					{ sourceInterval: [33, 36] },
					"{"
				],
				[
					"app",
					{ sourceInterval: [37, 59] },
					"ListOf",
					[[
						"app",
						{ sourceInterval: [44, 53] },
						"ArrayItem",
						[]
					], [
						"terminal",
						{ sourceInterval: [55, 58] },
						","
					]]
				],
				[
					"terminal",
					{ sourceInterval: [60, 63] },
					"}"
				]
			]
		],
		ArrayItem: [
			"define",
			{ sourceInterval: [69, 134] },
			null,
			[],
			[
				"alt",
				{ sourceInterval: [81, 134] },
				[
					"app",
					{ sourceInterval: [81, 94] },
					"stringLiteral",
					[]
				],
				[
					"app",
					{ sourceInterval: [97, 112] },
					"quotelessString",
					[]
				],
				[
					"app",
					{ sourceInterval: [115, 126] },
					"nullLiteral",
					[]
				],
				[
					"app",
					{ sourceInterval: [129, 134] },
					"Array",
					[]
				]
			]
		],
		stringLiteral: [
			"define",
			{ sourceInterval: [140, 214] },
			null,
			[],
			[
				"seq",
				{ sourceInterval: [156, 214] },
				[
					"terminal",
					{ sourceInterval: [156, 160] },
					"\""
				],
				[
					"star",
					{ sourceInterval: [161, 209] },
					[
						"alt",
						{ sourceInterval: [162, 207] },
						[
							"seq",
							{ sourceInterval: [162, 191] },
							[
								"not",
								{ sourceInterval: [163, 186] },
								[
									"alt",
									{ sourceInterval: [165, 185] },
									[
										"terminal",
										{ sourceInterval: [165, 169] },
										"\""
									],
									[
										"app",
										{ sourceInterval: [172, 185] },
										"escapedSymbol",
										[]
									]
								]
							],
							[
								"app",
								{ sourceInterval: [187, 190] },
								"any",
								[]
							]
						],
						[
							"app",
							{ sourceInterval: [194, 207] },
							"escapedSymbol",
							[]
						]
					]
				],
				[
					"terminal",
					{ sourceInterval: [210, 214] },
					"\""
				]
			]
		],
		quotelessString: [
			"define",
			{ sourceInterval: [224, 277] },
			null,
			[],
			[
				"plus",
				{ sourceInterval: [242, 277] },
				[
					"seq",
					{ sourceInterval: [243, 275] },
					[
						"not",
						{ sourceInterval: [243, 271] },
						[
							"app",
							{ sourceInterval: [244, 271] },
							"forbiddenSymbolForQuoteless",
							[]
						]
					],
					[
						"app",
						{ sourceInterval: [272, 275] },
						"any",
						[]
					]
				]
			]
		],
		escapedSymbol: [
			"define",
			{ sourceInterval: [280, 304] },
			null,
			[],
			[
				"seq",
				{ sourceInterval: [296, 304] },
				[
					"terminal",
					{ sourceInterval: [296, 300] },
					"\\"
				],
				[
					"app",
					{ sourceInterval: [301, 304] },
					"any",
					[]
				]
			]
		],
		nullLiteral: [
			"define",
			{ sourceInterval: [311, 331] },
			null,
			[],
			[
				"terminal",
				{ sourceInterval: [325, 331] },
				"NULL"
			]
		],
		forbiddenSymbolForQuoteless: [
			"define",
			{ sourceInterval: [334, 401] },
			null,
			[],
			[
				"alt",
				{ sourceInterval: [364, 401] },
				[
					"terminal",
					{ sourceInterval: [364, 367] },
					"{"
				],
				[
					"terminal",
					{ sourceInterval: [370, 373] },
					"}"
				],
				[
					"terminal",
					{ sourceInterval: [376, 379] },
					","
				],
				[
					"terminal",
					{ sourceInterval: [382, 386] },
					"\""
				],
				[
					"app",
					{ sourceInterval: [390, 401] },
					"nullLiteral",
					[]
				]
			]
		]
	}
]);
//#endregion
//#region src/utils/parse-pgarray/index.ts
const literalArraySemantics = result.PGArrayLiteral.createSemantics();
literalArraySemantics.addOperation("parseArray", {
	Array(_lBracket, argList, _rBracket) {
		return argList["parseArray"]();
	},
	ArrayItem(arg0) {
		return arg0["parseArray"]();
	},
	NonemptyListOf(arg0, arg1, arg2) {
		return [
			arg0["parseArray"](),
			...arg1["parseArray"](),
			...arg2["parseArray"]()
		];
	},
	EmptyListOf() {
		return [];
	},
	_iter(...children) {
		return children.map((c) => c["parseArray"]()).filter((e) => e !== void 0);
	},
	_terminal() {},
	stringLiteral(_lQuote, string, _rQuote) {
		return JSON.parse("\"" + string.sourceString.replaceAll("''", "'") + "\"");
	},
	quotelessString(string) {
		return string.sourceString.replaceAll("''", "'");
	},
	nullLiteral(_) {
		return null;
	}
});
const expressionArraySemantics = result.PGArrayExpression.createSemantics();
expressionArraySemantics.addOperation("parseExpressionArray", {
	Array(_lBracket, argList, _rBracket) {
		return argList["parseExpressionArray"]();
	},
	ArrayItem(arg0) {
		return arg0["parseExpressionArray"]();
	},
	NonemptyListOf(arg0, arg1, arg2) {
		return [
			arg0["parseExpressionArray"](),
			...arg1["parseExpressionArray"](),
			...arg2["parseExpressionArray"]()
		];
	},
	EmptyListOf() {
		return [];
	},
	_iter(...children) {
		return children.map((c) => c["parseExpressionArray"]()).filter((e) => e !== void 0);
	},
	_terminal() {},
	stringLiteral(_lQuote, string, _rQuote) {
		return JSON.parse("\"" + string.sourceString.replaceAll("''", "'") + "\"");
	},
	quotelessString(string) {
		return string.sourceString.replaceAll("''", "'");
	},
	nullLiteral(_) {
		return null;
	}
});
function parseArray(array) {
	const match = result.PGArrayLiteral.match(array, "Array");
	if (match.failed()) throw new Error(`Failed to parse array: '${array}'`);
	return literalArraySemantics(match)["parseArray"]();
}
function parseExpressionArray(array) {
	const match = result.PGArrayExpression.match(array, "Array");
	if (match.failed()) throw new Error(`Failed to parse array: '${array}'`);
	return expressionArraySemantics(match)["parseExpressionArray"]();
}
//#endregion
//#region src/dialects/postgres/grammar.ts
const isQuotedLiteral = (value) => /^'(?:[^']|'')*'$/s.test(value);
const SmallInt = {
	is: (type) => /^\s*smallint(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "smallint",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return trimChar(value, "'");
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return { default: "" };
		const { value: def } = numberForTs(value);
		return { default: def };
	},
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return { default: stringifyArray(res, "ts", (v) => {
				return `${v}`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Int = {
	is: (type) => /^\s*integer(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "integer",
	defaultFromDrizzle: SmallInt.defaultFromDrizzle,
	defaultArrayFromDrizzle: SmallInt.defaultArrayFromDrizzle,
	defaultFromIntrospect: SmallInt.defaultFromIntrospect,
	defaultArrayFromIntrospect: SmallInt.defaultArrayFromIntrospect,
	toTs: SmallInt.toTs,
	toArrayTs: SmallInt.toArrayTs
};
const BigInt = {
	is: (type) => /^\s*bigint(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "bigint",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return trimChar(value, "'");
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return {
			options: { mode: "number" },
			default: ""
		};
		const { mode, value: def } = numberForTs(value);
		return {
			options: { mode },
			default: def
		};
	},
	toArrayTs: (_, value) => {
		if (!value) return {
			options: { mode: "number" },
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				options: { mode: "bigint" },
				default: stringifyArray(res, "ts", (v) => `${v}n`)
			};
		} catch {
			return {
				options: { mode: "bigint" },
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Numeric = {
	is: (type) => /^\s*numeric|decimal(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "numeric",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		const trimmed = trimChar(value, "'");
		if (isNaN(Number(trimmed))) return value;
		return `'${trimmed}'`;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const [precision, scale] = parseParams(type);
		const options = {};
		if (precision) options["precision"] = Number(precision);
		if (scale) options["scale"] = Number(scale);
		if (!value) return {
			options,
			default: ""
		};
		const trimmed = trimChar(value, "'");
		const { mode, value: def } = numberForTs(trimmed);
		return {
			options: {
				mode,
				...options
			},
			default: def
		};
	},
	toArrayTs: (type, value) => {
		const [precision, scale] = parseParams(type);
		const options = {};
		if (precision) options["precision"] = Number(precision);
		if (scale) options["scale"] = Number(scale);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
	}
};
const Real = {
	is: (type) => /^\s*real(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "real",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return trimChar(value, "'");
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return { default: "" };
		const { value: def } = numberForTs(value);
		return { default: def };
	},
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return { default: stringifyArray(res, "ts", (v) => {
				return `${v}`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Double = {
	is: (type) => /^\s*(?:double|double precision)(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "doublePrecision",
	defaultFromDrizzle: Real.defaultFromDrizzle,
	defaultArrayFromDrizzle: Real.defaultArrayFromDrizzle,
	defaultFromIntrospect: Real.defaultFromIntrospect,
	defaultArrayFromIntrospect: Real.defaultArrayFromIntrospect,
	toTs: Real.toTs,
	toArrayTs: Real.toArrayTs
};
const Boolean = {
	is: (type) => /^\s*boolean(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "boolean",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => v === true ? "t" : "f")}'`;
	},
	defaultFromIntrospect: (value) => {
		return trimChar(value, "'");
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return { default: "" };
		if (value !== "true" && value !== "false") return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		return { default: value ?? "" };
	},
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return { default: stringifyArray(res, "ts", (v) => {
				return v === "t" ? "true" : "false";
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Char = {
	is: (type) => /^\s*char|character(?:\(\d+\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "char",
	defaultFromDrizzle: (value) => {
		return `'${escapeForSqlDefault(value)}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			const escaped = v.replaceAll("'", "''").replaceAll("\\", "\\\\").replaceAll("\"", "\\\"");
			if (v.includes("\\") || v.includes("\"") || v.includes(",") || v.length === 0) return `"${escaped}"`;
			return escaped;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		if (!isQuotedLiteral(value)) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options,
			default: escapeForTsLiteral(unescapeFromSqlDefault(trimChar(value, "'")))
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return escapeForTsLiteral(unescapeFromSqlDefault(trimChar(v, "'"), "arr"));
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Varchar = {
	is: (type) => /^\s*varchar|character varying(?:\(\d+\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "varchar",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultArrayFromDrizzle: Char.defaultArrayFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	defaultArrayFromIntrospect: Char.defaultArrayFromIntrospect,
	toTs: Char.toTs,
	toArrayTs: Char.toArrayTs
};
const Text = {
	is: (type) => /^\s*text(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "text",
	defaultFromDrizzle: Char.defaultFromDrizzle,
	defaultArrayFromDrizzle: Char.defaultArrayFromDrizzle,
	defaultFromIntrospect: Char.defaultFromIntrospect,
	defaultArrayFromIntrospect: Char.defaultArrayFromIntrospect,
	toTs: Char.toTs,
	toArrayTs: Char.toArrayTs
};
const toDefaultArray = (value, dimensions, cb, depth = 0) => {
	if (depth === dimensions) {
		const res = cb(value);
		if (res.includes("\"")) return `"${res.replaceAll("\"", "\\\"")}"`;
		return `"${res}"`;
	}
	if (Array.isArray(value)) {
		const inner = value.map((v) => {
			return toDefaultArray(v, dimensions, cb, depth + 1);
		}).join(",");
		if (depth === 0) return `{${inner}}`;
		return `${inner}`;
	}
	return cb(value);
};
const Json = {
	is: (type) => /^\s*json(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "json",
	defaultFromDrizzle: (value) => {
		return `'${stringify(value, (_, value) => {
			if (typeof value !== "string") return value;
			return value.replaceAll("'", "''");
		})}'`;
	},
	defaultArrayFromDrizzle: (def, dimensions) => {
		return `'${toDefaultArray(def, dimensions, (it) => stringify(it, (_, value) => {
			if (typeof value !== "string") return value;
			return value.replaceAll("'", "''");
		}))}'`;
	},
	defaultFromIntrospect: (value) => value,
	defaultArrayFromIntrospect: (value) => value,
	toTs: (_, value) => {
		if (!value) return { default: "" };
		const trimmed = trimChar(value, "'");
		try {
			const parsed = parse(trimmed);
			return { default: stringify(parsed, (_, value) => {
				if (typeof value !== "string") return value;
				return value.replaceAll("''", "'");
			}, void 0, true) };
		} catch {}
		return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
	},
	toArrayTs: (_, def) => {
		if (!def) return { default: "" };
		return { default: `sql\`${escapeForSqlTemplate(def)}\`` };
	}
};
const Jsonb = {
	is: (type) => /^\s*jsonb(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "jsonb",
	defaultFromDrizzle: (value) => {
		return `'${stringify(value, (_, value) => {
			if (typeof value !== "string") return value;
			return value.replaceAll("'", "''");
		})}'`;
	},
	defaultArrayFromDrizzle: (def, dimensions) => {
		return `'${toDefaultArray(def, dimensions, (it) => stringify(it, (_, value) => {
			if (typeof value !== "string") return value;
			return value.replaceAll("'", "''");
		}))}'`;
	},
	defaultFromIntrospect: (value) => value.replaceAll(`": "`, `":"`),
	defaultArrayFromIntrospect: (value) => value,
	toTs: Json.toTs,
	toArrayTs: Json.toArrayTs
};
const Time = {
	is: (type) => /^\s*time(?:\(\d+\))?(?:\[\])*?\s*$/i.test(type),
	drizzleImport: () => "time",
	defaultFromDrizzle: (value) => {
		return wrapWith(String(value), "'");
	},
	defaultArrayFromDrizzle: (value) => {
		return wrapWith(stringifyArray(value, "sql", (v) => String(v)), "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		if (!value) return {
			options,
			default: ""
		};
		const trimmed = trimChar(value, "'");
		if (!isTime(trimmed)) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options,
			default: value
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					const trimmed = trimChar(v, "'");
					if (!isTime(trimmed)) return `sql\`${trimmed}\``;
					return wrapWith(v, "'");
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const TimeTz = {
	is: (type) => /^\s*time(?:\(\d+\))?\s+with time zone(?:\[\])*?\s*$/i.test(type),
	drizzleImport: () => "time",
	defaultFromDrizzle: (value) => {
		const v = String(value);
		const def = hasTimeZoneSuffix(v) ? v : v + "+00";
		return wrapWith(def, "'");
	},
	defaultArrayFromDrizzle: (value) => {
		return wrapWith(stringifyArray(value, "sql", (v) => {
			return hasTimeZoneSuffix(v) ? v : v + "+00";
		}), "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		options["withTimezone"] = true;
		if (!value) return {
			options,
			default: ""
		};
		const trimmed = trimChar(value, "'");
		if (!isTime(trimmed)) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options,
			default: value
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		options["withTimezone"] = true;
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			let isDrizzleSql = false;
			const def = stringifyArray(res, "ts", (v) => {
				const trimmed = trimChar(v, "'");
				if (!isTime(trimmed)) isDrizzleSql = true;
				return wrapWith(v, "'");
			});
			return {
				options,
				default: isDrizzleSql ? `sql\`${value}\`` : def
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const DateType = {
	is: (type) => /^\s*date(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "date",
	defaultFromDrizzle: (value) => {
		if (typeof value === "string") return wrapWith(value, "'");
		if (!(value instanceof Date)) throw new Error("\"date\" default value must be instance of Date or String");
		const mapped = value.toISOString().split("T")[0];
		return wrapWith(mapped, "'");
	},
	defaultArrayFromDrizzle: (value) => {
		const res = stringifyArray(value, "sql", (v) => {
			if (typeof v === "string") return v;
			if (v instanceof Date) return v.toISOString().split("T")[0];
			throw new Error("Unexpected default value for \"date\", must be String or Date");
		});
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		if (!value) return { default: "" };
		const trimmed = trimChar(value, "'");
		if (!isDate(trimmed)) return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		return { default: value };
	},
	toArrayTs: (type, value) => {
		if (!value) return { default: "" };
		let isDrizzleSql = false;
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			const mapped = stringifyArray(res, "ts", (v) => {
				const trimmed = trimChar(v, "'");
				if (!isDate(trimmed)) isDrizzleSql = true;
				return wrapWith(v, "'");
			});
			return { default: isDrizzleSql ? mapped : `sql\`${value}\`` };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Timestamp = {
	is: (type) => /^\s*timestamp(?:\s)?(?:\(\d+\))?(?:\[\])*?\s*$/i.test(type),
	drizzleImport: () => "timestamp",
	defaultFromDrizzle: (value, _type) => {
		if (typeof value === "string") return wrapWith(value, "'");
		if (!(value instanceof Date)) throw new Error("Timestamp default value must be instance of Date or String");
		const mapped = value.toISOString().replace("T", " ").replace("Z", " ").slice(0, 23);
		return wrapWith(mapped, "'");
	},
	defaultArrayFromDrizzle: (value, _type) => {
		const res = stringifyArray(value, "sql", (v) => {
			if (typeof v === "string") return wrapWith(v, "\"");
			if (v instanceof Date) return wrapWith(v.toISOString().replace("T", " ").replace("Z", " ").slice(0, 23), "\"");
			throw new Error("Unexpected default value for Timestamp, must be String or Date");
		});
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		if (!value) return {
			options,
			default: ""
		};
		let patched = trimChar(value, "'");
		patched = patched.includes("T") ? patched : patched.replace(" ", "T") + "Z";
		const test = new Date(patched);
		if (isNaN(test.getTime())) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options,
			default: `new Date('${patched}')`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		if (!value) return {
			options,
			default: ""
		};
		let isDrizzleSql = false;
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			const def = stringifyArray(res, "ts", (v) => {
				const patched = v.includes("T") ? v : v.replace(" ", "T") + "Z";
				const check = new Date(patched);
				if (isNaN(check.getTime())) isDrizzleSql = true;
				return `new Date("${patched}")`;
			});
			return {
				options,
				default: isDrizzleSql ? `sql\`${value}\`` : def
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const TimestampTz = {
	is: (type) => /^\s*timestamp(?:\s)?(?:\(\d+\))?\s+with time zone(?:\[\])*?\s*$/i.test(type),
	drizzleImport: () => "timestamp",
	defaultFromDrizzle: (value, _type) => {
		if (typeof value === "string") {
			const mapped = hasTimeZoneSuffix(value) ? value : value + "+00";
			return wrapWith(mapped, "'");
		}
		if (!(value instanceof Date)) throw new Error("Timestamp default value must be instance of Date or String");
		const mapped = value.toISOString().replace("T", " ").replace("Z", "+00");
		return wrapWith(mapped, "'");
	},
	defaultArrayFromDrizzle: (value, _type) => {
		const res = stringifyArray(value, "sql", (v) => {
			if (typeof v === "string") {
				const mapped = hasTimeZoneSuffix(v) ? v : v + "+00";
				return wrapWith(mapped, "\"");
			}
			if (v instanceof Date) return wrapWith(v.toISOString().replace("T", " ").replace("Z", "+00"), "\"");
			throw new Error("Unexpected default value for Timestamp, must be String or Date");
		});
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		options["withTimezone"] = true;
		if (!value) return {
			options,
			default: ""
		};
		let patched = trimChar(value, "'");
		const test = new Date(patched);
		if (isNaN(test.getTime())) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options,
			default: `new Date('${patched}')`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		options["withTimezone"] = true;
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			let isDrizzleSql = false;
			const def = stringifyArray(res, "ts", (v) => {
				const trimmed = trimChar(v, "'");
				const check = new Date(trimmed);
				if (isNaN(check.getTime())) isDrizzleSql = true;
				return `new Date("${trimmed}")`;
			});
			return {
				options,
				default: isDrizzleSql ? `sql\`${value}\`` : def
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Uuid = {
	is: (type) => /^\s*uuid(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "uuid",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return v;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: ""
		};
		if (value === "gen_random_uuid()") return {
			options,
			default: ".defaultRandom()"
		};
		if (!isQuotedLiteral(value)) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options,
			default: `"${trimChar(value, "'")}"`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return `"${v}"`;
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Interval = {
	is: (type) => /^interval(\s+(year|month|day|hour|minute|second)(\s+to\s+(month|day|hour|minute|second))?)?(?:\((\d+)\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "interval",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return `"${v}"`;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		const fields = parseIntervalFields(type);
		if (fields.fields) options["fields"] = fields.fields;
		if (!value) return {
			options,
			default: ""
		};
		if (!isQuotedLiteral(value)) return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
		return {
			options,
			default: `"${trimChar(value, "'")}"`
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [precision] = parseParams(type);
		if (precision) options["precision"] = Number(precision);
		const fields = parseIntervalFields(type);
		if (fields.fields) options["fields"] = fields.fields;
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return `"${v}"`;
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Inet = {
	is: (type) => /^inet(?:\((\d+)\))?(\[\])?$/i.test(type),
	drizzleImport: () => "inet",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		const res = stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return v;
		});
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return { default: "" };
		if (!isQuotedLiteral(value)) return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		return { default: `"${trimChar(value, "'")}"` };
	},
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return { default: stringifyArray(res, "ts", (v) => {
				return `"${v}"`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Cidr = {
	is: (type) => /^cidr(?:\((\d+)\))?(\[\])?$/i.test(type),
	drizzleImport: () => "cidr",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		const res = stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return v;
		});
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return { default: "" };
		if (!isQuotedLiteral(value)) return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		return { default: `"${trimChar(value, "'")}"` };
	},
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return { default: stringifyArray(res, "ts", (v) => {
				return `"${v}"`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const MacAddr = {
	is: (type) => /^macaddr(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "macaddr",
	defaultFromDrizzle: (value) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		const res = stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			return v;
		});
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (_, value) => {
		if (!value) return { default: "" };
		if (!isQuotedLiteral(value)) return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		return { default: `"${trimChar(value, "'")}"` };
	},
	toArrayTs: (_, value) => {
		if (!value) return { default: "" };
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return { default: stringifyArray(res, "ts", (v) => {
				return `"${v}"`;
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const MacAddr8 = {
	is: (type) => /^macaddr8(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "macaddr8",
	defaultFromDrizzle: MacAddr.defaultFromDrizzle,
	defaultArrayFromDrizzle: MacAddr.defaultArrayFromDrizzle,
	defaultFromIntrospect: MacAddr.defaultFromIntrospect,
	defaultArrayFromIntrospect: MacAddr.defaultArrayFromIntrospect,
	toTs: MacAddr.toTs,
	toArrayTs: MacAddr.toArrayTs
};
const Vector = {
	is: (type) => /^\s*vector(?:\(\d+\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "vector",
	defaultFromDrizzle: (value) => {
		return `'[${String(value).replaceAll(" ", "")}]'`;
	},
	defaultArrayFromDrizzle: (value, _dimensions) => {
		const res = stringifyTuplesArray(value, "sql", (v) => {
			return v.length > 0 ? `"[${String(v).replaceAll(" ", "")}]"` : "\"[]\"";
		});
		return wrapWith(res.replaceAll(" ", ""), "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [dimensions] = parseParams(type);
		if (dimensions) options["dimensions"] = Number(dimensions);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: trimChar(value, "'")
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [dimensions] = parseParams(type);
		if (dimensions) options["dimensions"] = Number(dimensions);
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return v;
				}, Number(dimensions))
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const HalfVec = {
	is: (type) => /^\s*halfvec(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "halfvec",
	defaultFromDrizzle: Vector.defaultFromDrizzle,
	defaultArrayFromDrizzle: Vector.defaultArrayFromDrizzle,
	defaultFromIntrospect: Vector.defaultFromIntrospect,
	defaultArrayFromIntrospect: Vector.defaultArrayFromIntrospect,
	toTs: Vector.toTs,
	toArrayTs: Vector.toArrayTs
};
const SparseVec = {
	is: (type) => /^\s*sparsevec(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "sparsevec",
	defaultFromDrizzle: (value) => {
		return wrapWith(String(value), "'");
	},
	defaultArrayFromDrizzle: (value) => {
		const res = stringifyArray(value, "sql", (v) => {
			return `"${String(v).replaceAll(" ", "")}"`;
		});
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [dimensions] = parseParams(type);
		if (dimensions) options["dimensions"] = Number(dimensions);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: value
		};
	},
	toArrayTs: (type, value) => {
		const options = {};
		const [dimensions] = parseParams(type);
		if (dimensions) options["dimensions"] = Number(dimensions);
		if (!value) return {
			options,
			default: ""
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				options,
				default: stringifyArray(res, "ts", (v) => {
					return wrapWith(v, "'");
				})
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Bit = {
	is: (type) => /^\s*bit(?:\(\d+(?:,\d+)?\))?(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "bit",
	defaultFromDrizzle: (value, _) => {
		return `'${value}'`;
	},
	defaultArrayFromDrizzle: (value, _type) => {
		return `'${stringifyArray(value, "sql", (v) => String(v))}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const [dimensions] = parseParams(type);
		const options = dimensions ? { dimensions: Number(dimensions) } : {};
		if (!value) return {
			options,
			default: ""
		};
		if (/^'[01]+'$/.test(value)) return {
			options,
			default: value
		};
		return {
			options,
			default: `sql\`${escapeForSqlTemplate(value)}\``
		};
	},
	toArrayTs: (type, value) => {
		const [dimensions] = parseParams(type);
		const options = dimensions ? { dimensions: Number(dimensions) } : {};
		if (!value) return { default: "" };
		let isDrizzleSql = false;
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			const def = stringifyArray(res, "ts", (v) => {
				if (!/^[01]+$/.test(v)) isDrizzleSql = true;
				return `"${v}"`;
			});
			return {
				options,
				default: isDrizzleSql ? `sql\`${value}\`` : def
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Point = {
	is: (type) => /^\s*point(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "point",
	defaultFromDrizzle: (value, mode) => {
		if (!value) return "";
		if (mode === "xy") {
			const v = value;
			return Object.values(v).length > 0 ? `'(${v.x},${v.y})'` : "";
		}
		if (mode === "tuple") {
			const v = value;
			return v.length > 0 ? `'(${v[0]},${v[1]})'` : "";
		}
		throw new Error("unknown point type");
	},
	defaultArrayFromDrizzle: function(value, dimensions, mode) {
		let res;
		if (mode === "tuple") res = stringifyTuplesArray(value, "sql", (x) => {
			return `"${x.length > 0 ? `(${x[0]},${x[1]})` : "{}"}"`;
		});
		else if (mode === "xy") res = stringifyArray(value, "sql", (x, _depth) => {
			return `"${Object.values(x).length > 0 ? `(${x.x},${x.y})` : "{}"}"`;
		});
		else throw new Error("unknown point type");
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: function(value) {
		return value;
	},
	defaultArrayFromIntrospect: function(value) {
		return value;
	},
	toTs: function(type, value) {
		if (!value) return { default: "" };
		if (/^'\(\d+,\d+\)'$/.test(value)) return {
			default: trimChar(value, "'").replace("(", "[").replace(")", "]"),
			options: {}
		};
		return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options: {}
		};
	},
	toArrayTs: function(type, value) {
		if (!value) return { default: "" };
		let isDrizzleSql = false;
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			const def = stringifyArray(res, "ts", (v) => {
				if (!/^\(\d+,\d+\)$/.test(v)) isDrizzleSql = true;
				return v.replace("(", "[").replace(")", "]");
			});
			return { default: isDrizzleSql ? `sql\`${value}\`` : def };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Line = {
	is: (type) => /^\s*line(?:\s*\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "line",
	defaultFromDrizzle: (value, mode) => {
		if (!value) return "";
		if (mode === "tuple") {
			const v = value;
			return v.length > 0 ? `'{${v[0]},${v[1]},${v[2]}}'` : "";
		}
		if (mode === "abc") {
			const v = value;
			return Object.values(v).length > 0 ? `'{${v.a},${v.b},${v.c}}'` : "";
		}
		throw new Error("unknown line type");
	},
	defaultArrayFromDrizzle: function(value, dimensions, mode) {
		let res;
		if (mode === "tuple") res = stringifyTuplesArray(value, "sql", (x) => {
			return `"${x.length > 0 ? `{${x[0]},${x[1]},${x[2]}}` : "{}"}"`;
		});
		else if (mode === "abc") res = stringifyArray(value, "sql", (x, _depth) => {
			return `"${Object.values(x).length > 0 ? `{${x.a},${x.b},${x.c}}` : "{}"}"`;
		});
		else throw new Error("unknown line type");
		return wrapWith(res, "'");
	},
	defaultFromIntrospect: function(value) {
		return value;
	},
	defaultArrayFromIntrospect: function(value) {
		return value;
	},
	toTs: function(type, value) {
		if (!value) return { default: "" };
		if (/^'\{\d+,\d+,\d+\}'$/.test(value)) return {
			default: trimChar(value, "'").replace("{", "[").replace("}", "]"),
			options: {}
		};
		return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options: {}
		};
	},
	toArrayTs: function(type, value) {
		if (!value) return { default: "" };
		let isDrizzleSql = false;
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			const def = stringifyArray(res, "ts", (v) => {
				if (!/^\{\d+,\d+,\d+\}$/.test(v)) isDrizzleSql = true;
				return v.replace("{", "[").replace("}", "]");
			});
			return { default: isDrizzleSql ? `sql\`${value}\`` : def };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const GeometryPoint = {
	is: (type) => /^\s*geometry\(point(?:,\d+)?\)(?:\[\s*\])*\s*$/i.test(type),
	drizzleImport: () => "geometry",
	defaultFromDrizzle: (value, mode, config) => {
		if (!value) return "";
		const srid = config ? Number(config) : void 0;
		let sridPrefix = srid ? `SRID=${srid};` : "";
		if (mode === "tuple") {
			const v = value;
			return v.length > 0 ? `'${sridPrefix}POINT(${v[0]} ${v[1]})'` : "";
		}
		if (mode === "object") {
			const v = value;
			return Object.values(v).length > 0 ? `'${sridPrefix}POINT(${v.x} ${v.y})'` : "";
		}
		throw new Error("unknown geometry type");
	},
	defaultArrayFromDrizzle: function(value, dimensions, mode, config) {
		let res;
		const srid = config ? Number(config) : void 0;
		let sridPrefix = srid ? `SRID=${srid};` : "";
		if (mode === "tuple") res = stringifyTuplesArray(value, "geometry-sql", (x) => {
			return `'${`${sridPrefix}POINT(${x[0]} ${x[1]})`}'`;
		});
		else if (mode === "object") res = stringifyArray(value, "geometry-sql", (x, _depth) => {
			return `'${`${sridPrefix}POINT(${x.x} ${x.y})`}'`;
		});
		else throw new Error("unknown geometry type");
		return res;
	},
	defaultFromIntrospect: function(value) {
		let def;
		try {
			const { srid, point } = parseEWKB(trimChar(value, "'"));
			def = `'${srid ? `SRID=${srid};` : ""}POINT(${point[0]} ${point[1]})'`;
		} catch {
			def = value;
		}
		return def;
	},
	defaultArrayFromIntrospect: function(value) {
		/**
		* Potential values here are:
		* DEFAULT {'POINT(10 10)'} -> '{010100000000000000000024400000000000002440}'::geometry(Point,435)[]
		* DEFAULT ARRAY['POINT(10 10)'] -> ARRAY['POINT(10 10)'::text]
		* DEFAULT ARRAY['POINT(10 10)']::geometry(point) -> ARRAY['010100000000000000000024400000000000002440'::geometry(Point)]
		* DEFAULT ARRAY['POINT(10 10)'::text]::geometry(point) -> ARRAY[('POINT(10 10)'::text)::geometry(Point)]
		*/
		let def = value;
		if (def === "'{}'") return def;
		try {
			if (value.startsWith("'{") && value.endsWith("}'")) {
				const parsed = parseArray(trimChar(value, "'"));
				def = stringifyArray(parsed, "geometry-sql", (v) => {
					try {
						const { srid, point } = parseEWKB(v);
						return `'${srid ? `SRID=${srid};` : ""}POINT(${point[0]} ${point[1]})'`;
					} catch {
						return v;
					}
				});
			} else {
				const parsed = parseExpressionArray(value);
				def = stringifyArray(parsed, "geometry-sql", (v) => {
					v = trimDefaultValueSuffix(trimDefaultValueSuffix(v).replace(/^\((.*)\)$/, "$1"));
					try {
						const { srid, point } = parseEWKB(trimChar(v, "'"));
						return `'${srid ? `SRID=${srid};` : ""}POINT(${point[0]} ${point[1]})'`;
					} catch {
						return v;
					}
				});
			}
		} catch {}
		return def;
	},
	toTs: function(type, value) {
		if (!value) return { default: "" };
		const options = { type: "point" };
		const sridOption = splitSqlType(type).options?.split(",")[1];
		if (sridOption) options.srid = Number(sridOption);
		if (!value.includes("POINT(")) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		const sridInDef = value.startsWith("'SRID=") ? Number(value.split("SRID=")[1].split(";")[0]) : void 0;
		if (!sridOption && sridInDef) return {
			default: `sql\`${escapeForSqlTemplate(value)}\``,
			options
		};
		const [res1, res2] = value.split("POINT(")[1].split(")")[0].split(" ");
		return {
			default: `[${res1},${res2}]`,
			options
		};
	},
	toArrayTs: function(type, value) {
		if (!value) return { default: "" };
		const options = { type: "point" };
		const sridOption = splitSqlType(type).options?.split(",")[1];
		if (sridOption) options.srid = Number(sridOption);
		if (!value) return {
			default: "",
			options
		};
		if (value === "'{}'") return {
			default: "[]",
			options
		};
		let isDrizzleSql;
		const srids = [];
		try {
			const res = parseExpressionArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			const def = stringifyArray(res, "ts", (v) => {
				if (v.includes("SRID=")) srids.push(Number(v.split("SRID=")[1].split(";")[0]));
				const [res1, res2] = value.split("POINT(")[1].split(")")[0].split(" ");
				if (!value.includes("POINT(")) isDrizzleSql = true;
				return `[${res1}, ${res2}]`;
			});
			if (!isDrizzleSql) isDrizzleSql = srids.some((it) => it !== srids[0]);
			if (!isDrizzleSql && !sridOption && srids.length > 0) isDrizzleSql = true;
			return {
				options,
				default: isDrizzleSql ? `sql\`${escapeForSqlTemplate(value)}\`` : def
			};
		} catch {
			return {
				options,
				default: `sql\`${escapeForSqlTemplate(value)}\``
			};
		}
	}
};
const Enum = {
	is: (_type) => {
		throw Error("Mocked");
	},
	drizzleImport: () => "pgEnum",
	defaultFromDrizzle: (value) => {
		if (!value) return "";
		return `'${value.replaceAll("'", "''")}'`;
	},
	defaultArrayFromDrizzle: (value) => {
		return `'${stringifyArray(value, "sql", (v) => {
			if (typeof v !== "string") throw new Error();
			const escaped = escapeForSqlDefault(v, "pg-arr");
			if (v.includes("\\") || v.includes("\"") || v.includes(",")) return `"${escaped}"`;
			return escaped;
		})}'`;
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		const [length] = parseParams(type);
		if (length) options["length"] = Number(length);
		if (!value) return {
			options,
			default: ""
		};
		return {
			options,
			default: escapeForTsLiteral(trimChar(value, "'").replaceAll("''", "'"))
		};
	},
	toArrayTs: (type, value) => {
		if (!value) return { default: "" };
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return { default: stringifyArray(res, "ts", (v) => {
				return escapeForTsLiteral(unescapeFromSqlDefault(trimChar(v, "'")));
			}) };
		} catch {
			return { default: `sql\`${escapeForSqlTemplate(value)}\`` };
		}
	}
};
const Serial = {
	is: (type) => /^(?:serial)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "serial",
	defaultFromDrizzle: (value) => {
		throw new Error(`Unexpected default for serial type: ${value}`);
	},
	defaultArrayFromDrizzle: (v) => {
		throw new Error(`Unexpected default for serial type: ${v}`);
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: function(value) {
		return value;
	},
	toTs: () => {
		return { default: "" };
	},
	toArrayTs: () => {
		return { default: "" };
	}
};
const BigSerial = {
	is: (type) => /^(?:bigserial)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "bigserial",
	defaultFromDrizzle: Serial.defaultFromDrizzle,
	defaultArrayFromDrizzle: Serial.defaultArrayFromDrizzle,
	defaultFromIntrospect: Serial.defaultFromIntrospect,
	defaultArrayFromIntrospect: Serial.defaultArrayFromIntrospect,
	toTs: () => {
		return {
			options: { mode: "number" },
			default: ""
		};
	},
	toArrayTs: () => {
		return {
			options: { mode: "number" },
			default: ""
		};
	}
};
const SmallSerial = {
	is: (type) => /^(?:smallserial)(?:[\s(].*)?$/i.test(type),
	drizzleImport: () => "smallserial",
	defaultFromDrizzle: Serial.defaultFromDrizzle,
	defaultArrayFromDrizzle: Serial.defaultArrayFromDrizzle,
	defaultFromIntrospect: Serial.defaultFromIntrospect,
	defaultArrayFromIntrospect: Serial.defaultArrayFromIntrospect,
	toTs: Serial.toTs,
	toArrayTs: Serial.toArrayTs
};
const Custom = {
	is: (_type) => {
		throw Error("Mocked");
	},
	drizzleImport: () => "customType",
	defaultFromDrizzle: (value) => {
		return String(value);
	},
	defaultArrayFromDrizzle: (value) => {
		return String(value);
	},
	defaultFromIntrospect: (value) => {
		return value;
	},
	defaultArrayFromIntrospect: (value) => {
		return value;
	},
	toTs: (type, value) => {
		const options = {};
		if (!value) return {
			options,
			default: "",
			customType: type
		};
		return {
			default: escapeForTsLiteral(value),
			customType: type
		};
	},
	toArrayTs: (type, value) => {
		if (!value) return {
			default: "",
			customType: type
		};
		try {
			const res = parseArray(trimChar(trimChar(value, ["(", ")"]), "'"));
			return {
				default: stringifyArray(res, "ts", (v) => {
					return escapeForTsLiteral(v);
				}),
				customType: type
			};
		} catch {
			return {
				default: `sql\`${escapeForSqlTemplate(value)}\``,
				customType: type
			};
		}
	}
};
const typeFor = (type, isEnum) => {
	if (isEnum) return Enum;
	if (SmallInt.is(type)) return SmallInt;
	if (Int.is(type)) return Int;
	if (BigInt.is(type)) return BigInt;
	if (Numeric.is(type)) return Numeric;
	if (Real.is(type)) return Real;
	if (Double.is(type)) return Double;
	if (Boolean.is(type)) return Boolean;
	if (Char.is(type)) return Char;
	if (Varchar.is(type)) return Varchar;
	if (Text.is(type)) return Text;
	if (Json.is(type)) return Json;
	if (Jsonb.is(type)) return Jsonb;
	if (Time.is(type)) return Time;
	if (TimeTz.is(type)) return TimeTz;
	if (Timestamp.is(type)) return Timestamp;
	if (TimestampTz.is(type)) return TimestampTz;
	if (Uuid.is(type)) return Uuid;
	if (Interval.is(type)) return Interval;
	if (Inet.is(type)) return Inet;
	if (Cidr.is(type)) return Cidr;
	if (MacAddr.is(type)) return MacAddr;
	if (MacAddr8.is(type)) return MacAddr8;
	if (Vector.is(type)) return Vector;
	if (HalfVec.is(type)) return HalfVec;
	if (SparseVec.is(type)) return SparseVec;
	if (Bit.is(type)) return Bit;
	if (Point.is(type)) return Point;
	if (Line.is(type)) return Line;
	if (DateType.is(type)) return DateType;
	if (GeometryPoint.is(type)) return GeometryPoint;
	if (Serial.is(type)) return Serial;
	if (SmallSerial.is(type)) return SmallSerial;
	if (BigSerial.is(type)) return BigSerial;
	return Custom;
};
const splitSqlType = (sqlType) => {
	const toMatch = sqlType.replaceAll("[]", "");
	const match = toMatch.match(/^(\w+(?:\s+\w+)*)\(([^)]*)\)(?:\s+with time zone)?$/i);
	return {
		type: match ? match[1] + (match[3] ?? "") : toMatch,
		options: match ? match[2].replaceAll(", ", ",") : null
	};
};
const vectorOps = [
	"vector_l2_ops",
	"vector_ip_ops",
	"vector_cosine_ops",
	"vector_l1_ops",
	"bit_hamming_ops",
	"bit_jaccard_ops",
	"halfvec_l2_ops",
	"sparsevec_l2_ops"
];
const indexName = (tableName, columns) => {
	return `${tableName}_${columns.join("_")}_index`;
};
function stringFromIdentityProperty(field) {
	return typeof field === "string" ? field : typeof field === "undefined" ? void 0 : String(field);
}
function maxRangeForIdentityBasedOn(columnType) {
	return columnType === "integer" ? "2147483647" : columnType === "bigint" ? "9223372036854775807" : "32767";
}
function minRangeForIdentityBasedOn(columnType) {
	return columnType === "integer" ? "-2147483648" : columnType === "bigint" ? "-9223372036854775808" : "-32768";
}
const isSerialExpression = (expr, schema) => {
	const schemaPrefix = schema === "public" ? "" : `${schema}`;
	return (expr.startsWith(`nextval('${schemaPrefix}`) || expr.startsWith(`nextval('"${schemaPrefix}"${schemaPrefix ? "." : ""}`)) && /_seq\d*"?'::regclass\)$/.test(expr);
};
function stringFromDatabaseIdentityProperty(field) {
	return typeof field === "string" ? field : typeof field === "undefined" || field === null ? null : typeof field === "bigint" ? field.toString() : String(field);
}
const parseOnType = (type) => {
	switch (type) {
		case "a": return "NO ACTION";
		case "r": return "RESTRICT";
		case "n": return "SET NULL";
		case "c": return "CASCADE";
		case "d": return "SET DEFAULT";
		default: throw new Error(`Unknown foreign key type: ${type}`);
	}
};
const planetscaleNamespaces = ["pscale_extensions", "__neki"];
const dsqlNamespaces = ["sys"];
const systemNamespaceNames = [
	"pg_toast",
	"pg_catalog",
	"information_schema",
	...planetscaleNamespaces,
	...dsqlNamespaces
];
const isSystemNamespace = (name) => {
	return name.startsWith("pg_toast") || name === "pg_default" || name === "pg_global" || name.startsWith("pg_temp_") || systemNamespaceNames.indexOf(name) >= 0;
};
const builtinPolicyRoles = [
	"current_user",
	"current_role",
	"session_user",
	"public"
];
const wrapRecord = (it) => {
	return {
		bool: (key) => {
			if (key in it) {
				const value = it[key];
				if (value === "true" || value === "1" || value === "on" || value === "yes") return true;
				if (value === "false" || value === "0" || value === "off" || value === "no") return false;
				throw new Error(`Invalid options boolean value for ${key}: ${it[key]}`);
			}
			return null;
		},
		num: (key) => {
			if (key in it) {
				const value = Number(it[key]);
				if (isNaN(value)) throw new Error(`Invalid options number value for ${key}: ${it[key]}`);
				return value;
			}
			return null;
		},
		str: (key) => {
			if (key in it) return it[key];
			return null;
		},
		literal: (key, allowed) => {
			if (!(key in it)) return null;
			const value = it[key];
			if (allowed.includes(value)) return value;
			throw new Error(`Invalid options literal value for ${key}: ${it[key]}`);
		}
	};
};
const parseViewDefinition = (value) => {
	if (!value) return null;
	return value.replace(/\s+/g, " ").replace(";", "").trim();
};
const defaultNameForIdentitySequence = (table, column) => {
	return `${table}_${column}_seq`;
};
const defaultNameForPK = (table) => {
	return `${table}_pkey`;
};
const defaultNameForFK = (table, columns, tableTo, columnsTo) => {
	const desired = `${table}_${columns.join("_")}_${tableTo}_${columnsTo.join("_")}_fkey`;
	return desired.length > 63 ? table.length < 45 ? `${table}_${hash(desired)}_fkey` : `${hash(desired)}_fkey` : desired;
};
const defaultNameForUnique = (table, ...columns) => {
	return `${table}_${columns.join("_")}_key`;
};
const defaultNameForIndex = (table, columns) => {
	return `${table}_${columns.join("_")}_idx`;
};
const trimDefaultValueSuffix = (value) => {
	let res = value.endsWith("[]") ? value.slice(0, -2) : value;
	res = res.replace(/(::["\w.\s-]+(?:\([^)]*\))?(?:\swith(?:out)?\stime\szone)?(?:\[\])?)+$/gi, "");
	return res;
};
const defaultForColumn = (type, def, dimensions, isEnum) => {
	if (def === null || def === void 0 || type === "serial" || type === "smallserial" || type === "bigserial") return null;
	if (typeof def === "boolean") return String(def);
	if (typeof def === "number") return String(def);
	let value = trimDefaultValueSuffix(def);
	const grammarType = typeFor(type, isEnum);
	if (dimensions > 0) return grammarType.defaultArrayFromIntrospect(value);
	return grammarType.defaultFromIntrospect(String(value));
};
const defaultToSQL = (it) => {
	if (!it.default) return "";
	const { type: columnType, dimensions, typeSchema } = it;
	const value = it.default;
	if (typeSchema) return `${value}::${typeSchema && typeSchema !== "public" ? `"${typeSchema}".` : ""}"${columnType}"${dimensions > 0 ? "[]" : ""}`;
	const suffix = dimensions > 0 ? `::${columnType}[]` : "";
	return `${it.default ?? ""}${suffix}`;
};
const isDefaultAction = (action) => {
	return action.toLowerCase() === "no action";
};
const isSerialType = (type) => {
	return /^(?:serial|bigserial|smallserial)$/i.test(type);
};
const mapSerialToInt = (type) => {
	switch (type) {
		case "smallserial": return "smallint";
		case "serial": return "int";
		case "bigserial": return "bigint";
		default: throw new Error(`Unsupported type: ${type}`);
	}
};
function formatTimestampTz(date) {
	if (!isTimestamp(date)) return date;
	return qi.Instant.from(date).toString({ timeZone: "UTC" });
}
function formatTime(date) {
	if (!isTime(date)) return date;
	return qi.Instant.from(`1970-01-01 ${date}`).toString({ timeZone: "UTC" });
}
const defaultsCommutative = (diffDef, type, dimensions) => {
	if (!diffDef) return false;
	let from = diffDef.from;
	let to = diffDef.to;
	if (from === to) return true;
	if (from === `(${to})`) return true;
	if (to === `(${from})`) return true;
	if (type.startsWith("timestamp") && type.includes("with time zone")) {
		if (from && to) {
			from = trimChar(from, "'");
			to = trimChar(to, "'");
			if (dimensions > 0) {
				try {
					const fromArray = stringifyArray(parseArray(from), "sql", (v) => {
						return `"${formatTimestampTz(v)}"`;
					});
					if (stringifyArray(parseArray(to), "sql", (v) => {
						return `"${formatTimestampTz(v)}"`;
					}) === fromArray) return true;
				} catch {}
				return false;
			}
			if (formatTimestampTz(to) === formatTimestampTz(from)) return true;
		}
		return false;
	}
	if (type.startsWith("time") && type.includes("with time zone")) {
		if (from && to) {
			from = trimChar(from, "'");
			to = trimChar(to, "'");
			if (dimensions > 0) {
				try {
					const fromArray = stringifyArray(parseArray(from), "sql", (v) => {
						return `"${formatTime(v)}"`;
					});
					if (stringifyArray(parseArray(to), "sql", (v) => {
						return `"${formatTime(v)}"`;
					}) === fromArray) return true;
				} catch {}
				return false;
			}
			if (formatTime(to) === formatTime(from)) return true;
		}
		return false;
	}
	if (type.startsWith("vector")) {
		if (from?.replaceAll(".0", "") === to) return true;
	}
	return false;
};
const defaults = {
	tablespace: "pg_default",
	accessMethod: "heap",
	nullsNotDistinct: false,
	identity: {
		startWith: "1",
		increment: "1",
		min: "1",
		maxFor: (type) => {
			if (type === "smallint") return "32767";
			if (type === "integer") return "2147483647";
			if (type === "bigint") return "9223372036854775807";
			throw new Error(`Unknow identity column type: ${type}`);
		},
		cache: 1,
		cycle: false
	},
	index: { method: "btree" },
	types: { geometry: { defSrid: 0 } }
};
//#endregion
export { wrapRecord as A, parseViewDefinition as C, trimDefaultValueSuffix as D, stringFromIdentityProperty as E, qi as M, typeFor as O, parseOnType as S, stringFromDatabaseIdentityProperty as T, isSerialType as _, defaultForColumn as a, maxRangeForIdentityBasedOn as b, defaultNameForIndex as c, defaultToSQL as d, defaults as f, isSerialExpression as g, isDefaultAction as h, builtinPolicyRoles as i, parseArray as j, vectorOps as k, defaultNameForPK as l, indexName as m, Line as n, defaultNameForFK as o, defaultsCommutative as p, Point as r, defaultNameForIdentitySequence as s, GeometryPoint as t, defaultNameForUnique as u, isSystemNamespace as v, splitSqlType as w, minRangeForIdentityBasedOn as x, mapSerialToInt as y };
