//#region src/brand.d.ts
declare function addBrand(target: abstract new (...args: any[]) => unknown, name: string): void;
declare function isBrand<T>(value: unknown, name: string): value is T;
//#endregion
export { addBrand, isBrand };