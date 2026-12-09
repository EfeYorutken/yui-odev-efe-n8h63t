import { addBrand } from "./brand.js";
//#region src/buffer-polyfill.ts
const enc = new TextEncoder();
const dec = new TextDecoder();
const HEX = [];
for (let i = 0; i < 256; i++) HEX.push(i.toString(16).padStart(2, "0"));
var MiniBuffer = class MiniBuffer extends Uint8Array {
	_dv;
	dv() {
		return this._dv ??= new DataView(this.buffer, this.byteOffset, this.byteLength);
	}
	static from(value, a, b) {
		if (typeof value === "string") {
			const encoding = a || "utf8";
			if (encoding === "hex") {
				const out = new MiniBuffer(value.length >> 1);
				for (let i = 0; i < out.length; i++) out[i] = parseInt(value.substr(i * 2, 2), 16);
				return out;
			}
			if (encoding === "latin1" || encoding === "binary" || encoding === "ascii") {
				const out = new MiniBuffer(value.length);
				for (let i = 0; i < value.length; i++) out[i] = value.charCodeAt(i) & 255;
				return out;
			}
			const u = enc.encode(value);
			return new MiniBuffer(u.buffer, u.byteOffset, u.byteLength);
		}
		if (value instanceof ArrayBuffer) return new MiniBuffer(value, a || 0, b);
		const src = value;
		const out = new MiniBuffer(src.length);
		out.set(src);
		return out;
	}
	static alloc(size) {
		return new MiniBuffer(size);
	}
	static allocUnsafe(size) {
		return new MiniBuffer(size);
	}
	static concat(list, totalLength) {
		let len = totalLength;
		if (len === void 0) {
			len = 0;
			for (const b of list) len += b.length;
		}
		const out = new MiniBuffer(len);
		let o = 0;
		for (const b of list) {
			if (o + b.length > len) {
				out.set(b.subarray(0, len - o), o);
				break;
			}
			out.set(b, o);
			o += b.length;
		}
		return out;
	}
	static isBuffer(x) {
		return x instanceof MiniBuffer;
	}
	static compare(a, b) {
		const len = Math.min(a.length, b.length);
		for (let i = 0; i < len; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
		return a.length === b.length ? 0 : a.length < b.length ? -1 : 1;
	}
	static byteLength(str, encoding = "utf8") {
		if (encoding === "hex") return str.length >> 1;
		if (encoding === "latin1" || encoding === "binary" || encoding === "ascii") return str.length;
		return enc.encode(str).length;
	}
	readInt16BE(o = 0) {
		return this.dv().getInt16(o, false);
	}
	readUInt16BE(o = 0) {
		return this.dv().getUint16(o, false);
	}
	readInt32BE(o = 0) {
		return this.dv().getInt32(o, false);
	}
	readUInt32BE(o = 0) {
		return this.dv().getUint32(o, false);
	}
	readFloatBE(o = 0) {
		return this.dv().getFloat32(o, false);
	}
	readDoubleBE(o = 0) {
		return this.dv().getFloat64(o, false);
	}
	readBigInt64BE(o = 0) {
		return this.dv().getBigInt64(o, false);
	}
	writeUInt8(v, o = 0) {
		this[o] = v & 255;
		return o + 1;
	}
	writeInt16BE(v, o = 0) {
		this.dv().setInt16(o, v, false);
		return o + 2;
	}
	writeUInt16BE(v, o = 0) {
		this.dv().setUint16(o, v, false);
		return o + 2;
	}
	writeInt32BE(v, o = 0) {
		this.dv().setInt32(o, v, false);
		return o + 4;
	}
	writeUInt32BE(v, o = 0) {
		this.dv().setUint32(o, v, false);
		return o + 4;
	}
	writeFloatBE(v, o = 0) {
		this.dv().setFloat32(o, v, false);
		return o + 4;
	}
	writeDoubleBE(v, o = 0) {
		this.dv().setFloat64(o, v, false);
		return o + 8;
	}
	writeBigInt64BE(v, o = 0) {
		this.dv().setBigInt64(o, v, false);
		return o + 8;
	}
	copy(target, targetStart = 0, sourceStart = 0, sourceEnd = this.length) {
		const slice = this.subarray(sourceStart, sourceEnd);
		target.set(slice, targetStart);
		return slice.length;
	}
	subarray(begin, end) {
		return super.subarray(begin, end);
	}
	toString(encoding, start = 0, end = this.length) {
		const sub = this.subarray(start, end);
		if (encoding === "hex") {
			let s = "";
			for (let i = 0; i < sub.length; i++) s += HEX[sub[i]];
			return s;
		}
		if (encoding === "latin1" || encoding === "binary" || encoding === "ascii") {
			let s = "";
			for (let i = 0; i < sub.length; i++) s += String.fromCharCode(sub[i]);
			return s;
		}
		return dec.decode(sub);
	}
};
addBrand(MiniBuffer, "MiniBuffer");
const g = globalThis;
if (typeof g.Buffer === "undefined") g.Buffer = MiniBuffer;
//#endregion
export { MiniBuffer };
