//#region src/buffer-polyfill.d.ts
declare class MiniBuffer extends Uint8Array {
  static from(value: string | ArrayBuffer | ArrayLike<number> | Uint8Array, a?: number | string, b?: number): MiniBuffer;
  static alloc(size: number): MiniBuffer;
  static allocUnsafe(size: number): MiniBuffer;
  static concat(list: Uint8Array[], totalLength?: number): MiniBuffer;
  static isBuffer(x: unknown): x is MiniBuffer;
  static compare(a: Uint8Array, b: Uint8Array): number;
  static byteLength(str: string, encoding?: string): number;
  readInt16BE(o?: number): number;
  readUInt16BE(o?: number): number;
  readInt32BE(o?: number): number;
  readUInt32BE(o?: number): number;
  readFloatBE(o?: number): number;
  readDoubleBE(o?: number): number;
  readBigInt64BE(o?: number): bigint;
  writeUInt8(v: number, o?: number): number;
  writeInt16BE(v: number, o?: number): number;
  writeUInt16BE(v: number, o?: number): number;
  writeInt32BE(v: number, o?: number): number;
  writeUInt32BE(v: number, o?: number): number;
  writeFloatBE(v: number, o?: number): number;
  writeDoubleBE(v: number, o?: number): number;
  writeBigInt64BE(v: bigint, o?: number): number;
  copy(target: Uint8Array, targetStart?: number, sourceStart?: number, sourceEnd?: number): number;
  subarray(begin?: number, end?: number): MiniBuffer;
  toString(encoding?: string, start?: number, end?: number): string;
}
//#endregion
export { MiniBuffer };