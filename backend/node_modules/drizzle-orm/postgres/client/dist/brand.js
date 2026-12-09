//#region src/brand.ts
const nativeHasInstance = Function.prototype[Symbol.hasInstance];
const brandKey = (name) => Symbol.for(`@drizzle/postgres:${name}`);
function addBrand(target, name) {
	const key = brandKey(name);
	Object.defineProperty(target.prototype, key, { value: true });
	Object.defineProperty(target, Symbol.hasInstance, { value(value) {
		if (nativeHasInstance.call(this, value)) return true;
		return this === target && value != null && value[key] === true;
	} });
}
function isBrand(value, name) {
	return value != null && value[brandKey(name)] === true;
}
//#endregion
export { addBrand, isBrand };
