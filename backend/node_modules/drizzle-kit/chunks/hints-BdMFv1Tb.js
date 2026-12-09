
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { Dt as unionType, Ht as runWithCliContext, St as objectType, Tt as tupleType, bt as literalType, ht as arrayType, l as InvalidHintsCliError, m as MissingHintsError, wt as stringType } from "./errors-CwHut8V4.js";
import { readFile } from "fs/promises";
//#region src/cli/hints.ts
var hints_exports = /* @__PURE__ */ __exportAll({
	HintsHandler: () => HintsHandler,
	hintSchema: () => hintSchema,
	parseHints: () => parseHints,
	runWithApiHints: () => runWithApiHints,
	tuplesEqual: () => tuplesEqual
});
const singleTupleSchema = tupleType([stringType()]);
const pairTupleSchema = tupleType([stringType(), stringType()]);
const tripleTupleSchema = tupleType([
	stringType(),
	stringType(),
	stringType()
]);
const renameCreateEntitySchemas = [
	{
		kind: "table",
		schema: pairTupleSchema
	},
	{
		kind: "column",
		schema: tripleTupleSchema
	},
	{
		kind: "default",
		schema: tripleTupleSchema
	},
	{
		kind: "schema",
		schema: singleTupleSchema
	},
	{
		kind: "enum",
		schema: pairTupleSchema
	},
	{
		kind: "sequence",
		schema: pairTupleSchema
	},
	{
		kind: "view",
		schema: pairTupleSchema
	},
	{
		kind: "policy",
		schema: tripleTupleSchema
	},
	{
		kind: "role",
		schema: singleTupleSchema
	},
	{
		kind: "check",
		schema: tripleTupleSchema
	},
	{
		kind: "index",
		schema: tripleTupleSchema
	},
	{
		kind: "unique",
		schema: tripleTupleSchema
	},
	{
		kind: "primary_key",
		schema: tripleTupleSchema
	},
	{
		kind: "foreign key",
		schema: tripleTupleSchema
	}
];
const confirmEntitySchemas = [
	{
		kind: "table",
		schema: pairTupleSchema
	},
	{
		kind: "column",
		schema: tripleTupleSchema
	},
	{
		kind: "schema",
		schema: singleTupleSchema
	},
	{
		kind: "view",
		schema: pairTupleSchema
	},
	{
		kind: "primary_key",
		schema: tripleTupleSchema
	},
	{
		kind: "add_not_null",
		schema: tripleTupleSchema
	},
	{
		kind: "add_unique",
		schema: tripleTupleSchema
	}
];
const renameHintSchema = unionType(renameCreateEntitySchemas.map(({ kind, schema }) => objectType({
	type: literalType("rename"),
	kind: literalType(kind),
	from: schema,
	to: schema
}).strict()));
const createHintSchema = unionType(renameCreateEntitySchemas.map(({ kind, schema }) => objectType({
	type: literalType("create"),
	kind: literalType(kind),
	entity: schema
}).strict()));
const confirmHintSchema = unionType(confirmEntitySchemas.map(({ kind, schema }) => objectType({
	type: literalType("confirm_data_loss"),
	kind: literalType(kind),
	entity: schema
}).strict()));
const hintSchema = arrayType(unionType([
	renameHintSchema,
	createHintSchema,
	confirmHintSchema
]));
var InvalidHintShapeCliError = class extends Error {
	code = "invalid_hints";
	meta;
	constructor(meta) {
		const [issue] = meta.issues;
		const location = formatIssuePath(issue?.path ?? []);
		super(issue ? `Invalid hint shape at ${location}: ${issue.message}` : "Invalid hint shape");
		this.name = new.target.name;
		this.meta = meta;
	}
};
var HintsHandler = class HintsHandler {
	userHints;
	missingHints = [];
	constructor(hints = []) {
		this.userHints = buildHints(hints);
	}
	static async fromCli(opts) {
		let source;
		let parsedJson;
		if (Array.isArray(opts.hints)) {
			source = "inline";
			parsedJson = opts.hints;
		} else {
			let rawText;
			if (opts.hintsFile) {
				source = "file";
				try {
					rawText = await readFile(opts.hintsFile, "utf8");
				} catch (error) {
					throw new InvalidHintsCliError(`Failed to read hints file '${opts.hintsFile}': ${error.message}`, {
						source,
						path: opts.hintsFile
					}, { cause: error });
				}
			} else if (opts.hints) {
				source = "inline";
				rawText = opts.hints;
			} else return new HintsHandler();
			try {
				parsedJson = JSON.parse(rawText);
			} catch (error) {
				throw new InvalidHintsCliError(`Failed to parse hints JSON from ${source}: ${error.message}`, { source }, { cause: error });
			}
		}
		try {
			return new HintsHandler(parseHints(parsedJson));
		} catch (error) {
			if (error instanceof InvalidHintShapeCliError) throw new InvalidHintsCliError(error.message, {
				source,
				issues: error.meta.issues
			}, { cause: error });
			throw error;
		}
	}
	matchRename(kind, toId) {
		return this.userHints.renames.find((hint) => {
			return hint.kind === kind && tuplesEqual(hint.to, toId);
		});
	}
	matchCreate(kind, entityId) {
		return this.userHints.creates.find((hint) => {
			return hint.kind === kind && tuplesEqual(hint.entity, entityId);
		});
	}
	matchConfirm(kind, entityId) {
		return this.userHints.confirms.find((hint) => {
			return hint.kind === kind && tuplesEqual(hint.entity, entityId);
		});
	}
	pushMissingHint(...args) {
		if (args.length === 1) {
			this.missingHints.push(args[0]);
			return;
		}
		const [kind, entity] = args;
		this.missingHints.push({
			type: "rename_or_create",
			kind,
			entity
		});
	}
	hasMissingHints() {
		return this.missingHints.length > 0;
	}
	toResponse() {
		return {
			status: "missing_hints",
			unresolved: this.missingHints
		};
	}
	throwIfMissingHints() {
		if (this.hasMissingHints()) throw new MissingHintsError(this.missingHints);
	}
};
const runWithApiHints = async (raw, callback) => {
	const hints = await HintsHandler.fromCli({ hints: raw });
	return runWithCliContext({
		output: "json",
		interactive: false
	}, () => callback(hints));
};
function formatIssuePath(path) {
	if (path.length === 0) return "<root>";
	return path.map((segment) => typeof segment === "number" ? `[${segment}]` : `.${segment}`).join("");
}
function parseHints(raw) {
	const result = hintSchema.safeParse(raw);
	if (!result.success) throw new InvalidHintShapeCliError({ issues: result.error.issues });
	return result.data;
}
function buildHints(hints) {
	const set = {
		renames: [],
		creates: [],
		confirms: []
	};
	for (const hint of hints) {
		if (hint.type === "rename") {
			set.renames.push(hint);
			continue;
		}
		if (hint.type === "create") {
			set.creates.push(hint);
			continue;
		}
		set.confirms.push(hint);
	}
	return set;
}
function tuplesEqual(left, right) {
	if (left.length !== right.length) return false;
	return left.every((segment, index) => segment === right[index]);
}
//#endregion
export { hints_exports as n, tuplesEqual as r, HintsHandler as t };
