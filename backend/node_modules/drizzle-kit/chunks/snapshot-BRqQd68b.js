
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { C as originUUID } from "./grammar-B3vKKcPp.js";
import { n as createDDLV1, t as createDDL } from "./ddl-Bt9weAUG.js";
import { randomUUID } from "crypto";
//#region src/dialects/simpleValidator.ts
function array(validate) {
	return {
		type: {},
		validate
	};
}
const validatorFor = (schema, path) => {
	const validators = {};
	for (const [key, value] of Object.entries(schema)) if (value === "string") validators[key] = (it) => {
		return typeof it === "string" ? null : `Field '${path}${key}' must be a string`;
	};
	else if (value === "number") validators[key] = (it) => {
		return typeof it === "number" ? null : `Field '${path}${key}' must be a number`;
	};
	else if (value === "boolean") validators[key] = (it) => {
		return typeof it === "boolean" ? null : `Field '${path}${key}' must be a boolean`;
	};
	else if (value === "array") validators[key] = (it) => {
		return Array.isArray(it) ? null : `Field '${path}${key}' must be an array`;
	};
	else if (value === "record") validators[key] = (it) => {
		return typeof it === "object" ? null : `Field '${path}${key}' must be an object`;
	};
	else if (Array.isArray(value)) validators[key] = (it) => {
		const msg = value.length === 1 ? `Field '${key}' must be exactly '${path}${value[0]}'` : `Field '${key}' must be exactly either of ['${value.join(", ")}']`;
		return value.some((entry) => entry === it) ? null : msg;
	};
	else if (typeof value === "object") {
		if ("type" in value && typeof value["type"] === "object" && Object.keys(value["type"]).length === 0) validators[key] = (it) => {
			if (!Array.isArray(it)) return `Field '${path}${key}' must be an array`;
			for (let item of it) if (!value["validate"](item)) return `${path}${key} array contains invalid value:\n${JSON.stringify(item, null, 2)}`;
			return null;
		};
		else {
			const validateRecord = validatorFor(value, `${key}.`);
			validators[key] = (it) => {
				if (it === null) return null;
				return validateRecord(it);
			};
		}
	}
	const validate = (input) => {
		const errors = [];
		for (const [key, validate] of Object.entries(validators)) {
			const value = input[key];
			if (value === void 0) {
				errors.push(`Missing required field: ${path}${key}`);
				continue;
			}
			const res = validate(value, path);
			if (!res) continue;
			if (typeof res === "string") errors.push(res);
			else errors.push(...res);
		}
		return errors;
	};
	return validate;
};
function validator(schema) {
	const validate = validatorFor(schema, "");
	return {
		shape: {},
		strict: (input) => {
			if (validate(input).length > 0) throw new Error("Validation failed");
			return input;
		},
		parse: (input) => {
			const errors = validate(input);
			const success = errors.length === 0;
			return {
				success,
				data: success ? input : null,
				errors: errors.length > 0 ? errors : void 0
			};
		}
	};
}
//#endregion
//#region src/dialects/mssql/snapshot.ts
var snapshot_exports = /* @__PURE__ */ __exportAll({
	drySnapshot: () => drySnapshot,
	snapshotValidator: () => snapshotValidator,
	toJsonSnapshot: () => toJsonSnapshot
});
const ddlV1 = createDDLV1();
validator({
	version: ["1"],
	dialect: ["mssql"],
	id: "string",
	prevIds: array((_) => true),
	ddl: array((it) => ddlV1.entities.validate(it)),
	renames: array((_) => true)
});
const ddl = createDDL();
const snapshotValidator = validator({
	version: ["2"],
	dialect: ["mssql"],
	id: "string",
	prevIds: array((_) => true),
	ddl: array((it) => ddl.entities.validate(it)),
	renames: array((_) => true)
});
const toJsonSnapshot = (ddl, prevIds, renames) => {
	return {
		dialect: "mssql",
		id: randomUUID(),
		prevIds,
		version: "2",
		ddl: ddl.entities.list(),
		renames
	};
};
const drySnapshot = snapshotValidator.strict({
	version: "2",
	dialect: "mssql",
	id: originUUID,
	prevIds: [],
	ddl: [],
	renames: []
});
//#endregion
export { array as a, toJsonSnapshot as i, snapshotValidator as n, validator as o, snapshot_exports as r, drySnapshot as t };
