
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { At as require_hanji, Bt as isInteractive, I as humanLog, L as humanizeKind, O as ResolveSelect, R as isRenamePromptItem, Wt as chalk, l as InvalidHintsCliError } from "./errors-CwHut8V4.js";
import { r as tuplesEqual } from "./hints-BdMFv1Tb.js";
//#region src/cli/prompts.ts
var prompts_exports = /* @__PURE__ */ __exportAll({ resolver: () => resolver });
var import_hanji = require_hanji();
const entityId = (kind, entity, defaultSchema) => {
	switch (kind) {
		case "schema": return [entity.name];
		case "role": return [entity.name];
		case "table":
		case "enum":
		case "sequence":
		case "view": return [entity.schema ?? defaultSchema, entity.name];
		case "column":
		case "default":
		case "policy":
		case "check":
		case "index":
		case "unique":
		case "primary_key":
		case "foreign key":
			if (typeof entity.table !== "string") throw new Error(`Expected ${kind} resolver entity to include a table name`);
			return [
				entity.schema ?? defaultSchema,
				entity.table,
				entity.name
			];
	}
};
const resolver = (entity, hints, defaultSchema = "public") => {
	/**
	* Resolves rename-or-create ambiguity for one entity kind by comparing the
	* created and deleted sides of a diff.
	*
	* Hint-driven mode and TTY mode follow different control flows: hint-driven
	* mode consults pre-supplied hints and records any missing hints without
	* prompting, while TTY mode interactively asks the user to choose the
	* resolution.
	*/
	return async (it) => {
		const { created, deleted } = it;
		if (created.length === 0 || deleted.length === 0) return {
			created,
			deleted,
			renamedOrMoved: []
		};
		const createResult = () => ({
			created: [],
			deleted: [],
			renamedOrMoved: []
		});
		const resolveFromHints = async () => {
			const kind = entity;
			if (!hints) throw new Error(`Internal error: resolver(${entity}) was called without a HintsHandler`);
			const result = createResult();
			let index = 0;
			let leftMissing = [...deleted];
			do {
				const newItem = created[index];
				const newItemId = entityId(kind, newItem, defaultSchema);
				const renameHint = hints.matchRename(kind, newItemId);
				const createHint = hints.matchCreate(kind, newItemId);
				const renameSource = renameHint ? leftMissing.find((item) => tuplesEqual(entityId(kind, item, defaultSchema), renameHint.from)) : void 0;
				if (renameSource) {
					applySelection({
						from: renameSource,
						to: newItem
					}, newItem, leftMissing, result, entity, defaultSchema);
					leftMissing = leftMissing.filter(Boolean);
					index += 1;
					continue;
				}
				if (renameHint) throw new InvalidHintsCliError(`rename hint's \`from\` ${JSON.stringify(renameHint.from)} doesn't match any deleted ${kind}`, {
					kind,
					from: [...renameHint.from]
				});
				if (!createHint && leftMissing.length > 0) hints.pushMissingHint(kind, newItemId);
				applySelection(newItem, newItem, leftMissing, result, entity, defaultSchema);
				index += 1;
			} while (index < created.length);
			humanLog(chalk.gray(`--- all ${humanizeKind(entity)} conflicts resolved ---\n`));
			result.deleted.push(...leftMissing);
			return result;
		};
		const resolveTtyMode = async () => {
			const kind = entity;
			const result = createResult();
			let index = 0;
			let leftMissing = [...deleted];
			do {
				const newItem = created[index];
				if (hints) {
					const newItemId = entityId(kind, newItem, defaultSchema);
					const renameHint = hints.matchRename(kind, newItemId);
					const createHint = hints.matchCreate(kind, newItemId);
					const renameSource = renameHint ? leftMissing.find((item) => tuplesEqual(entityId(kind, item, defaultSchema), renameHint.from)) : void 0;
					if (renameSource) {
						applySelection({
							from: renameSource,
							to: newItem
						}, newItem, leftMissing, result, entity, defaultSchema);
						leftMissing = leftMissing.filter(Boolean);
						index += 1;
						continue;
					}
					if (renameHint) throw new InvalidHintsCliError(`rename hint's \`from\` ${JSON.stringify(renameHint.from)} doesn't match any deleted ${kind}`, {
						kind,
						from: [...renameHint.from]
					});
					if (createHint) {
						applySelection(newItem, newItem, leftMissing, result, entity, defaultSchema);
						leftMissing = leftMissing.filter(Boolean);
						index += 1;
						continue;
					}
				}
				const promptData = [newItem, ...leftMissing.map((item) => ({
					from: item,
					to: newItem
				}))];
				const { status, data } = await (0, import_hanji.render)(new ResolveSelect(newItem, promptData, entity, defaultSchema));
				if (status === "aborted") {
					console.error("ERROR");
					process.exit(1);
				}
				applySelection(data, newItem, leftMissing, result, entity, defaultSchema);
				leftMissing = leftMissing.filter(Boolean);
				index += 1;
			} while (index < created.length);
			humanLog(chalk.gray(`--- all ${humanizeKind(entity)} conflicts resolved ---\n`));
			result.deleted.push(...leftMissing);
			return result;
		};
		return isInteractive() ? resolveTtyMode() : resolveFromHints();
	};
};
const applySelection = (selection, newItem, leftMissing, result, entity, defaultSchema) => {
	if (isRenamePromptItem(selection)) {
		const to = selection.to;
		const fromEntity = `${newItem.schema ? newItem.schema !== defaultSchema ? `${newItem.schema}.` : "" : ""}${newItem.table ? `${newItem.table}.` : ""}${selection.from.name}`;
		const toEntity = `${to.schema ? to.schema !== defaultSchema ? `${to.schema}.` : "" : ""}${to.table ? `${to.table}.` : ""}${to.name}`;
		humanLog(`${chalk.yellow("~")} ${fromEntity} › ${toEntity} ${chalk.gray(`${humanizeKind(entity)} will be renamed/moved`)}`);
		result.renamedOrMoved.push(selection);
		const idx = leftMissing.indexOf(selection.from);
		if (idx === -1) throw new Error(`applySelection: rename source not present in leftMissing for ${entity} ${selection.from.name}`);
		delete leftMissing[idx];
		return;
	}
	humanLog(`${chalk.green("+")} ${newItem.name} ${chalk.gray(`${humanizeKind(entity)} will be created`)}`);
	result.created.push(newItem);
};
//#endregion
export { resolver as n, prompts_exports as t };
