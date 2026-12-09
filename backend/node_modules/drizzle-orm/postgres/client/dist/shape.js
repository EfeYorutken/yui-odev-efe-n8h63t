import { buildDecoders, compileResultSet } from "./decode.js";
import { shapeCols } from "./spec.js";
//#region src/shape.ts
/** Build a callable, codegen-compiled whole-result-set mapper from a declared shape.
*  Generic over the column names so editors autocomplete each value to the known type list. */
function Shape(spec, mode = "object") {
	const cols = shapeCols(spec);
	const mapper = compileResultSet(cols, mode, buildDecoders());
	const fn = ((rows) => mapper(rows));
	Object.defineProperties(fn, {
		$source: {
			value: mapper.source,
			enumerable: false
		},
		$cols: {
			value: cols,
			enumerable: false
		},
		$mapper: {
			value: () => mapper.source,
			enumerable: false
		},
		$printMapper: {
			value: () => console.log(mapper.source),
			enumerable: false
		}
	});
	return fn;
}
//#endregion
export { Shape };
