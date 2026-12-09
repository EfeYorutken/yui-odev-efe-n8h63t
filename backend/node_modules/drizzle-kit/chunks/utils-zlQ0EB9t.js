
import { t as camelCase } from "./camelcase-DHOmEh6r.js";
//#region src/@types/utils.ts
String.prototype.trimChar = function(char) {
	let start = 0;
	let end = this.length;
	while (start < end && this[start] === char) ++start;
	while (end > start && this[end - 1] === char) --end;
	return start > 0 || end < this.length ? this.substring(start, end) : this.toString();
};
String.prototype.squashSpaces = function() {
	return this.replace(/  +/g, " ").trim();
};
String.prototype.camelCase = function() {
	return camelCase(String(this));
};
String.prototype.capitalise = function() {
	return this && this.length > 0 ? `${this[0].toUpperCase()}${this.slice(1)}` : String(this);
};
String.prototype.concatIf = function(it, condition) {
	return condition ? `${this}${it}` : String(this);
};
String.prototype.snake_case = function() {
	return this && this.length > 0 ? `${this.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)}` : String(this);
};
Object.defineProperty(Array.prototype, "random", {
	value: function() {
		return this[~~(Math.random() * this.length)];
	},
	enumerable: false,
	writable: true,
	configurable: true
});
//#endregion
export {};
