
import { $ as drivers, At as require_hanji, E as MigrateProgress, I as humanLog, J as assertCollisions, L as humanizeKind, Mt as assertOrmCoreVersion, Nt as assertPackages, P as grey, Pt as assertStudioNodeVersion, Rt as ormVersionGt, S as UnsupportedSnapshotVersionCliError, Ut as setCliContext, Vt as outputFormat, Wt as chalk, b as UnsupportedCommandDialectCliError, c as DrizzleCliError, dt as dialects, h as OrmDriverVersionCliError, n as CommandOutputCliError, q as withStyle, s as DatabaseDriverCliError, t as CheckCliError, y as UnsupportedCommandCliError } from "./errors-CwHut8V4.js";
import { l as defaultNameForPK } from "./grammar-Qq_I-P_H.js";
import { C as originUUID, N as trimChar, p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import "./utils-zlQ0EB9t.js";
import { S as drySnapshot, b as stateDifference, c as validateWithReport, l as validatorForDialect, n as assertV3OutFolder, o as prepareFilenames, s as prepareOutFolder, t as assertSnapshotStatus, u as drySqliteSnapshot, y as snapshotValidator } from "./utils-node-CmcOj8DH.js";
import { i as findRow, n as delta, o as parseEntityKey } from "./dialect-DzNtZVGv.js";
import { r as Varbinary, t as Binary } from "./grammar-B0r3Ax5G.js";
import { t as createDDL } from "./ddl-m6qC1LhM.js";
import { a as DuplicateEntityError, i as upToV8, n as isSnapshotV8, o as createDDL$1, r as upToV10, s as fromEntities, t as isDeltaSnapshot } from "./versions-jZYzyZXN.js";
import { t as createDDL$2 } from "./ddl-crPXGVny.js";
import { c as sortsAfter, d as applyDeltas, f as reconstruct, p as startingState, r as folderOrderError, s as readFolder, u as KeyCollisionError } from "./folder-BIxrKJiF.js";
import { n as postgresCommutativity, r as ConflictListCommutativity, t as footprintsOf } from "./commutativity-BMBjzOsV.js";
import { t as mockResolver } from "./mocks-BQyexv60.js";
import { n as ddlDiffDry } from "./diff-BZT4zAcI.js";
import { n as ddlDiffDry$1 } from "./diff-DfXzWDmZ.js";
import { t as upToV2$1 } from "./versions-LQAZmhYe.js";
import { a as prepareExportConfig, c as preparePullConfig, i as prepareCheckParams, l as preparePushConfig, n as migrateToFoldersV3, o as prepareGenerateConfig, r as planFoldersV3, s as prepareMigrateConfig, t as applyFoldersV3, u as prepareStudioConfig } from "./utils-DskVh_3F.js";
import { t as upMysqlHandler } from "./up-mysql-p2sFplBv.js";
import { t as ddlDiff } from "./diff-XqHGTscN.js";
import { t as upSqliteHandler } from "./up-sqlite-CKVuDPHY.js";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { basename, dirname, join } from "path";
import { spawn, spawnSync } from "node:child_process";
import { existsSync as existsSync$1 } from "node:fs";
import { dirname as dirname$1, resolve as resolve$1 } from "node:path";
import { fileURLToPath } from "node:url";
//#region ../node_modules/.pnpm/@drizzle-team+brocli@0.12.1/node_modules/@drizzle-team/brocli/index.js
var BroCliError = class extends Error {
	constructor(message, event) {
		super(message === void 0 ? message : `BroCli error: ${message}`);
		this.event = event;
	}
};
var getOptionTypeText = (option) => {
	let result = "";
	switch (option.type) {
		case "boolean":
			result = "";
			break;
		case "number":
			if ((option.minVal ?? option.maxVal) !== void 0) {
				let text = "";
				if (option.isInt) text = text + `integer `;
				if (option.minVal !== void 0) text = text + `[${option.minVal};`;
				else text = text + `(\u221E;`;
				if (option.maxVal !== void 0) text = text + `${option.maxVal}]`;
				else text = text + `\u221E)`;
				result = text;
				break;
			}
			if (option.isInt) {
				result = "integer";
				break;
			}
			result = "number";
			break;
		case "string":
			if (option.enumVals) {
				result = "[ " + option.enumVals.join(" | ") + " ]";
				break;
			}
			result = "string";
			break;
		case "positional": result = `${option.isRequired ? "<" : "["}${option.enumVals ? option.enumVals.join("|") : option.name}${option.isRequired ? ">" : "]"}`;
	}
	if (option.isRequired && option.type !== "positional") result = "!" + (result.length ? "" + result : " ");
	return result;
};
var defaultEventHandler = async (event) => {
	switch (event.type) {
		case "command_help": {
			const command2 = event.command;
			const commandName = getCommandNameWithParents(command2);
			const cliName = event.name;
			const desc = command2.desc ?? command2.shortDesc;
			const subs = command2.subcommands?.filter((s) => !s.hidden);
			const subcommands = subs && subs.length ? subs : void 0;
			const defaultGlobals = [{
				config: {
					name: "--help",
					aliases: ["-h"],
					type: "boolean",
					description: `help for ${commandName}`,
					default: void 0
				},
				$output: void 0
			}, {
				config: {
					name: "--version",
					aliases: ["-v"],
					type: "boolean",
					description: `version${cliName ? ` for ${cliName}` : ""}`,
					default: void 0
				},
				$output: void 0
			}];
			const globals = event.globals ? [...Object.values(event.globals), ...defaultGlobals] : defaultGlobals;
			if (desc !== void 0) console.log(`
${desc}`);
			const opts = Object.values(command2.options ?? {}).filter((opt) => !opt.config.isHidden);
			const positionals = opts.filter((opt) => opt.config.type === "positional");
			const options = [...opts.filter((opt) => opt.config.type !== "positional"), ...globals];
			console.log("\nUsage:");
			if (command2.handler) console.log(`  ${cliName ? cliName + " " : ""}${commandName}${positionals.length ? " " + positionals.map(({ config: p }) => getOptionTypeText(p)).join(" ") : ""} [flags]`);
			else console.log(`  ${cliName ? cliName + " " : ""}${commandName} [command]`);
			if (command2.aliases) {
				console.log(`
Aliases:`);
				console.log(`  ${[command2.name, ...command2.aliases].join(", ")}`);
			}
			if (subcommands) {
				console.log("\nAvailable Commands:");
				const paddedLength = subcommands.reduce((p, e) => e.name.length > p ? e.name.length : p, 0) + 3;
				const preDescPad = 2 + paddedLength;
				const data = subcommands.map((s) => `  ${s.name.padEnd(paddedLength)}${(() => {
					const description = s.shortDesc ?? s.desc;
					if (!description?.length) return "";
					const split = description.split("\n");
					return [split.shift(), ...split.map((s2) => "".padEnd(preDescPad) + s2)].join("\n");
				})()}`).join("\n");
				console.log(data);
			}
			if (options.length) {
				const aliasLength = options.reduce((p, e) => {
					const currentLength = e.config.aliases.reduce((pa, a) => pa + a.length, 0) + (e.config.aliases.length - 1) * 2 + 1;
					return currentLength > p ? currentLength : p;
				}, 0);
				const paddedAliasLength = aliasLength > 0 ? aliasLength + 1 : 0;
				const nameLength = options.reduce((p, e) => {
					const typeLen = getOptionTypeText(e.config).length;
					const length = typeLen > 0 ? e.config.name.length + 1 + typeLen : e.config.name.length;
					return length > p ? length : p;
				}, 0) + 3;
				const preDescPad = paddedAliasLength + nameLength + 2;
				const data = options.map(({ config: opt }) => `  ${`${opt.aliases.length ? opt.aliases.join(", ") + "," : ""}`.padEnd(paddedAliasLength)}${`${opt.name}${(() => {
					const typeText = getOptionTypeText(opt);
					return typeText.length ? " " + typeText : "";
				})()}`.padEnd(nameLength)}${(() => {
					if (!opt.description?.length) return opt.default !== void 0 ? `default: ${JSON.stringify(opt.default)}` : "";
					const split = opt.description.split("\n");
					const first = split.shift();
					const def = opt.default !== void 0 ? ` (default: ${JSON.stringify(opt.default)})` : "";
					return [first, ...split.map((s) => "".padEnd(preDescPad) + s)].join("\n") + def;
				})()}`).join("\n");
				console.log("\nFlags:");
				console.log(data);
			}
			if (subcommands) console.log(`
Use "${cliName ? cliName + " " : ""}${commandName} [command] --help" for more information about a command.
`);
			return true;
		}
		case "global_help": {
			const cliName = event.name;
			const desc = event.description;
			const commands = event.commands.filter((c) => !c.hidden);
			const defaultGlobals = [{
				config: {
					name: "--help",
					aliases: ["-h"],
					type: "boolean",
					description: `help${cliName ? ` for ${cliName}` : ""}`,
					default: void 0
				},
				$output: void 0
			}, {
				config: {
					name: "--version",
					aliases: ["-v"],
					type: "boolean",
					description: `version${cliName ? ` for ${cliName}` : ""}`,
					default: void 0
				},
				$output: void 0
			}];
			const globals = event.globals ? [...defaultGlobals, ...Object.values(event.globals)] : defaultGlobals;
			if (desc !== void 0) console.log(`${desc}
`);
			console.log("Usage:");
			console.log(`  ${cliName ? cliName + " " : ""}[command]`);
			if (commands.length) {
				console.log("\nAvailable Commands:");
				const paddedLength = commands.reduce((p, e) => e.name.length > p ? e.name.length : p, 0) + 3;
				const data = commands.map((c) => `  ${c.name.padEnd(paddedLength)}${(() => {
					const desc2 = c.shortDesc ?? c.desc;
					if (!desc2?.length) return "";
					const split = desc2.split("\n");
					return [split.shift(), ...split.map((s) => "".padEnd(paddedLength + 2) + s)].join("\n");
				})()}`).join("\n");
				console.log(data);
			} else console.log("\nNo available commands.");
			const aliasLength = globals.reduce((p, e) => {
				const currentLength = e.config.aliases.reduce((pa, a) => pa + a.length, 0) + (e.config.aliases.length - 1) * 2 + 1;
				return currentLength > p ? currentLength : p;
			}, 0);
			const paddedAliasLength = aliasLength > 0 ? aliasLength + 1 : 0;
			const nameLength = globals.reduce((p, e) => {
				const typeLen = getOptionTypeText(e.config).length;
				const length = typeLen > 0 ? e.config.name.length + 1 + typeLen : e.config.name.length;
				return length > p ? length : p;
			}, 0) + 3;
			const preDescPad = paddedAliasLength + nameLength + 2;
			const gData = globals.map(({ config: opt }) => `  ${`${opt.aliases.length ? opt.aliases.join(", ") + "," : ""}`.padEnd(paddedAliasLength)}${`${opt.name}${(() => {
				const typeText = getOptionTypeText(opt);
				return typeText.length ? " " + typeText : "";
			})()}`.padEnd(nameLength)}${(() => {
				if (!opt.description?.length) return opt.default !== void 0 ? `default: ${JSON.stringify(opt.default)}` : "";
				const split = opt.description.split("\n");
				const first = split.shift();
				const def = opt.default !== void 0 ? ` (default: ${JSON.stringify(opt.default)})` : "";
				return [first, ...split.map((s) => "".padEnd(preDescPad) + s)].join("\n") + def;
			})()}`).join("\n");
			console.log("\nFlags:");
			console.log(gData);
			return true;
		}
		case "version": return true;
		case "error": {
			let msg;
			switch (event.violation) {
				case "above_max": {
					const matchedName = event.offender.namePart;
					const data = event.offender.dataPart;
					msg = `Invalid value: number type argument '${matchedName}' expects maximal value of ${event.option.maxVal} as an input, got: ${data}`;
					break;
				}
				case "below_min": {
					const matchedName = event.offender.namePart;
					const data = event.offender.dataPart;
					msg = `Invalid value: number type argument '${matchedName}' expects minimal value of ${event.option.minVal} as an input, got: ${data}`;
					break;
				}
				case "expected_int":
					msg = `Invalid value: number type argument '${event.offender.namePart}' expects an integer as an input, got: ${event.offender.dataPart}`;
					break;
				case "invalid_boolean_syntax": {
					const matchedName = event.offender.namePart;
					event.offender.dataPart;
					msg = `Invalid syntax: boolean type argument '${matchedName}' must have it's value passed in the following formats: ${matchedName}=<value> | ${matchedName} <value> | ${matchedName}.
Allowed values: true, false, 0, 1`;
					break;
				}
				case "invalid_string_syntax": {
					const matchedName = event.offender.namePart;
					msg = `Invalid syntax: string type argument '${matchedName}' must have it's value passed in the following formats: ${matchedName}=<value> | ${matchedName} <value>`;
					break;
				}
				case "invalid_number_syntax": {
					const matchedName = event.offender.namePart;
					msg = `Invalid syntax: number type argument '${matchedName}' must have it's value passed in the following formats: ${matchedName}=<value> | ${matchedName} <value>`;
					break;
				}
				case "invalid_number_value":
					msg = `Invalid value: number type argument '${event.offender.namePart}' expects a number as an input, got: ${event.offender.dataPart}`;
					break;
				case "enum_violation": {
					const matchedName = event.offender.namePart;
					const data = event.offender.dataPart;
					const option = event.option;
					const values = option.enumVals;
					msg = option.type === "positional" ? `Invalid value: value for the positional argument '${option.name}' must be either one of the following: ${values.join(", ")}; Received: ${data}` : `Invalid value: value for the argument '${matchedName}' must be either one of the following: ${values.join(", ")}; Received: ${data}`;
					break;
				}
				case "unknown_command_error": {
					const msg2 = `Unknown command: '${event.offender}'.
Type '--help' to get help on the cli.`;
					console.error(msg2);
					return true;
				}
				case "unknown_subcommand_error": {
					const cName = getCommandNameWithParents(event.command);
					const msg2 = `Unknown command: ${cName} ${event.offender}.
Type '${cName} --help' to get the help on command.`;
					console.error(msg2);
					return true;
				}
				case "missing_args_error": {
					const { missing: missingOpts, command: command2 } = event;
					msg = command2 === "globals" ? `Missing` : `Command '${command2.name}' is missing following required options: ${missingOpts.map((opt) => {
						const name = opt.shift();
						const aliases = opt;
						if (aliases.length) return `${name} [${aliases.join(", ")}]`;
						return name;
					}).join(", ")}`;
					break;
				}
				case "unrecognized_args_error": {
					const { command: command2, unrecognized } = event;
					msg = `Unrecognized options for command '${command2.name}': ${unrecognized.join(", ")}`;
					break;
				}
				case "unknown_error": {
					const e = event.error;
					console.error(typeof e === "object" && e !== null && "message" in e ? e.message : e);
					return true;
				}
			}
			console.error(msg);
			return true;
		}
	}
	return false;
};
var eventHandlerWrapper = (customEventHandler) => async (event, options) => await customEventHandler(event, options) ? true : await defaultEventHandler(event, options);
function isInt(value) {
	return value === Math.floor(value);
}
var clone = (value, seen = /* @__PURE__ */ new WeakMap()) => {
	if (typeof value !== "object" || value === null) return value;
	const existing = seen.get(value);
	if (existing !== void 0) return existing;
	if (value instanceof Date) return new Date(value.getTime());
	if (value instanceof RegExp) return new RegExp(value.source, value.flags);
	if (Array.isArray(value)) {
		const copy2 = [];
		seen.set(value, copy2);
		for (let i = 0; i < value.length; ++i) if (i in value) copy2[i] = clone(value[i], seen);
		copy2.length = value.length;
		return copy2;
	}
	if (value instanceof Map) {
		const copy2 = /* @__PURE__ */ new Map();
		seen.set(value, copy2);
		for (const [k, v] of value) copy2.set(clone(k, seen), clone(v, seen));
		return copy2;
	}
	if (value instanceof Set) {
		const copy2 = /* @__PURE__ */ new Set();
		seen.set(value, copy2);
		for (const v of value) copy2.add(clone(v, seen));
		return copy2;
	}
	if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer || value instanceof Promise) return value;
	const copy = Object.create(Object.getPrototypeOf(value));
	seen.set(value, copy);
	for (const key of Reflect.ownKeys(value)) {
		const descriptor = Object.getOwnPropertyDescriptor(value, key);
		if (descriptor.get || descriptor.set) {
			Object.defineProperty(copy, key, descriptor);
			continue;
		}
		descriptor.value = clone(descriptor.value, seen);
		Object.defineProperty(copy, key, descriptor);
	}
	return copy;
};
var executeOrLog = async (target, arg) => typeof target === "string" ? console.log(target) : target ? await target(arg) : void 0;
var generatePrefix = (name) => name.startsWith("-") ? name : name.length > 1 ? `--${name}` : `-${name}`;
var validateOptions = (config) => {
	const cloned = clone(config);
	const entries = [];
	const storedNames = [];
	const cfgEntries = Object.entries(cloned);
	for (const [key, value] of cfgEntries) {
		const cfg = value._.config;
		if (cfg.name === void 0) cfg.name = key;
		if (cfg.type === "positional") continue;
		if (cfg.name.includes("=")) throw new BroCliError(`Can't define option '${generatePrefix(cfg.name)}' - option names and aliases cannot contain '='!`);
		for (const alias of cfg.aliases) if (alias.includes("=")) throw new BroCliError(`Can't define option '${generatePrefix(cfg.name)}' - option names and aliases cannot contain '='!`);
		cfg.name = generatePrefix(cfg.name);
		cfg.aliases = cfg.aliases.map((a) => generatePrefix(a));
	}
	for (const [key, value] of cfgEntries) {
		const cfg = value._.config;
		if (cfg.type === "positional") {
			entries.push([key, {
				config: cfg,
				$output: void 0
			}]);
			continue;
		}
		const reservedNames = [
			"--help",
			"-h",
			"--version",
			"-v"
		];
		const allNames = [cfg.name, ...cfg.aliases];
		for (const name of allNames) {
			const match = reservedNames.find((n) => n === name);
			if (match) throw new BroCliError(`Can't define option '${cfg.name}' - name '${match}' is reserved!`);
		}
		for (const storage of storedNames) {
			if (!storage.find((e) => e === cfg.name)) continue;
			throw new BroCliError(`Can't define option '${cfg.name}' - name is already in use by option '${storage[0]}'!`);
		}
		for (const alias of cfg.aliases) for (const storage of storedNames) {
			if (!storage.find((e) => e === alias)) continue;
			throw new BroCliError(`Can't define option '${cfg.name}' - alias '${alias}' is already in use by option '${storage[0]}'!`);
		}
		const currentNames = [cfg.name, ...cfg.aliases];
		storedNames.push(currentNames);
		currentNames.forEach((name, idx) => {
			if (currentNames.findIndex((e) => e === name) === idx) return;
			throw new BroCliError(`Can't define option '${cfg.name}' - duplicate alias '${name}'!`);
		});
		entries.push([key, {
			config: cfg,
			$output: void 0
		}]);
	}
	return Object.fromEntries(entries);
};
var assignParent = (parent, subcommands) => subcommands.forEach((e) => {
	e.parent = parent;
	if (e.subcommands) assignParent(e, e.subcommands);
});
var command = (command2) => {
	const allNames = command2.aliases ? [command2.name, ...command2.aliases] : [command2.name];
	const cmd = clone(command2);
	if (command2.subcommands && command2.options && Object.values(command2.options).find((opt) => opt._.config.type === "positional")) throw new BroCliError(`Can't define command '${cmd.name}' - command can't have subcommands and positional args at the same time!`);
	if (!command2.handler && !command2.subcommands) throw new BroCliError(`Can't define command '${cmd.name}' - command without subcommands must have a handler present!`);
	cmd.options = command2.options ? validateOptions(command2.options) : void 0;
	cmd.name = cmd.name ?? cmd.aliases?.shift();
	if (!cmd.name) throw new BroCliError(`Can't define command without name!`);
	cmd.aliases = cmd.aliases?.length ? cmd.aliases : void 0;
	if (cmd.name.startsWith("-")) throw new BroCliError(`Can't define command '${cmd.name}' - command name can't start with '-'!`);
	cmd.aliases?.forEach((a) => {
		if (a.startsWith("-")) throw new BroCliError(`Can't define command '${cmd.name}' - command aliases can't start with '-'!`);
	});
	allNames.forEach((n, i) => {
		if (n === "help") throw new BroCliError(`Can't define command '${cmd.name}' - 'help' is a reserved name. If you want to redefine help message - do so in runCli's config.`);
		const lCaseName = n?.toLowerCase();
		if (lCaseName === "0" || lCaseName === "1" || lCaseName === "true" || lCaseName === "false") throw new BroCliError(`Can't define command '${cmd.name}' - '${n}' is a reserved for boolean values name!`);
		if (allNames.findIndex((an) => an === n) !== i) throw new BroCliError(`Can't define command '${cmd.name}' - duplicate alias '${n}'!`);
	});
	if (cmd.subcommands) assignParent(cmd, cmd.subcommands);
	return cmd;
};
var getCommandInner = (commands, candidates, args, cliName, cliDescription) => {
	const { data: arg, originalIndex: index } = candidates.shift();
	const command2 = commands.find((c) => {
		return (c.aliases ? [c.name, ...c.aliases] : [c.name]).find((name) => name === arg);
	});
	if (!command2) return {
		command: command2,
		args
	};
	const newArgs = removeByIndex(args, index);
	if (!candidates.length || !command2.subcommands) return {
		command: command2,
		args: newArgs
	};
	const newCandidates = candidates.map((c) => ({
		data: c.data,
		originalIndex: c.originalIndex - 1
	}));
	const subcommand = getCommandInner(command2.subcommands, newCandidates, newArgs, cliName, cliDescription);
	if (!subcommand.command) throw new BroCliError(void 0, {
		type: "error",
		violation: "unknown_subcommand_error",
		name: cliName,
		description: cliDescription,
		command: command2,
		offender: candidates[0].data
	});
	return subcommand;
};
var getCommand = (commands, args, cliName, cliDescription) => {
	const candidates = [];
	for (let i = 0; i < args.length; ++i) {
		const arg = args[i];
		if (arg === "--help" || arg === "-h" || arg === "--version" || arg === "-v") {
			const lCaseNext = args[i + 1]?.toLowerCase();
			if (lCaseNext === "0" || lCaseNext === "1" || lCaseNext === "true" || lCaseNext === "false") ++i;
			continue;
		}
		if (arg?.startsWith("-")) {
			if (!arg.includes("=")) ++i;
			continue;
		}
		candidates.push({
			data: arg,
			originalIndex: i
		});
	}
	if (!candidates.length) return {
		command: void 0,
		args
	};
	const firstCandidate = candidates[0];
	if (firstCandidate.data === "help") return {
		command: "help",
		args: removeByIndex(args, firstCandidate.originalIndex)
	};
	const { command: command2, args: argsRes } = getCommandInner(commands, candidates, args, cliName, cliDescription);
	if (!command2) throw new BroCliError(void 0, {
		type: "error",
		violation: "unknown_command_error",
		commands,
		name: cliName,
		description: cliDescription,
		offender: firstCandidate.data
	});
	return {
		command: command2,
		args: argsRes
	};
};
var parseArg = (command2, options, positionals, arg, nextArg, cliName, cliDescription) => {
	let data = void 0;
	const argSplit = arg.split("=");
	const hasEq = arg.includes("=");
	const namePart = argSplit.shift();
	const dataPart = hasEq ? argSplit.join("=") : nextArg;
	let lcaseData = dataPart?.toLowerCase();
	let skipNext = !hasEq;
	if (namePart === "--help" || namePart === "-h") return {
		isHelp: true,
		skipNext: !hasEq && nextArg?.startsWith("-") ? false : skipNext
	};
	if (namePart === "--version" || namePart === "-v") return {
		isVersion: true,
		skipNext: !hasEq && nextArg?.startsWith("-") ? false : skipNext
	};
	if (!arg.startsWith("-")) {
		if (!positionals.length) return {};
		const pos = positionals.shift();
		if (pos[1].enumVals && !pos[1].enumVals.find((val) => val === arg)) throw new BroCliError(void 0, {
			type: "error",
			name: cliName,
			description: cliDescription,
			violation: "enum_violation",
			command: command2,
			option: pos[1],
			offender: { dataPart: arg }
		});
		data = arg;
		return {
			data,
			skipNext: false,
			name: pos[0],
			option: pos[1]
		};
	}
	const option = options.find(([optKey, opt]) => {
		const names = [opt.name, ...opt.aliases];
		if (opt.type === "boolean") {
			if (!names.find((name) => name === namePart)) return false;
			if (!hasEq && nextArg?.startsWith("-")) {
				data = true;
				skipNext = false;
				return true;
			}
			if (lcaseData === void 0 || lcaseData === "" || lcaseData === "true" || lcaseData === "1") {
				data = true;
				return true;
			}
			if (lcaseData === "false" || lcaseData === "0") {
				data = false;
				return true;
			}
			if (!hasEq) {
				data = true;
				skipNext = false;
				return true;
			}
			throw new BroCliError(void 0, {
				type: "error",
				name: cliName,
				description: cliDescription,
				violation: "invalid_boolean_syntax",
				option: opt,
				command: command2,
				offender: {
					namePart,
					dataPart
				}
			});
		} else {
			if (!names.find((name) => name === namePart)) return false;
			if (opt.type === "string") {
				if (!hasEq && nextArg === void 0) throw new BroCliError(void 0, {
					type: "error",
					name: cliName,
					description: cliDescription,
					violation: "invalid_string_syntax",
					option: opt,
					command: command2,
					offender: {
						namePart,
						dataPart
					}
				});
				if (opt.enumVals && !opt.enumVals.find((val) => val === dataPart)) throw new BroCliError(void 0, {
					type: "error",
					name: cliName,
					description: cliDescription,
					violation: "enum_violation",
					option: opt,
					command: command2,
					offender: {
						namePart,
						dataPart
					}
				});
				data = dataPart;
				return true;
			}
			if (!hasEq && nextArg === void 0) throw new BroCliError(void 0, {
				type: "error",
				name: cliName,
				description: cliDescription,
				violation: "invalid_number_syntax",
				option: opt,
				command: command2,
				offender: {
					namePart,
					dataPart
				}
			});
			const numData = Number(dataPart);
			if (isNaN(numData)) throw new BroCliError(void 0, {
				type: "error",
				name: cliName,
				description: cliDescription,
				violation: "invalid_number_value",
				option: opt,
				command: command2,
				offender: {
					namePart,
					dataPart
				}
			});
			if (opt.isInt && !isInt(numData)) throw new BroCliError(void 0, {
				type: "error",
				name: cliName,
				description: cliDescription,
				violation: "expected_int",
				option: opt,
				command: command2,
				offender: {
					namePart,
					dataPart
				}
			});
			if (opt.minVal !== void 0 && numData < opt.minVal) throw new BroCliError(void 0, {
				type: "error",
				name: cliName,
				description: cliDescription,
				violation: "below_min",
				option: opt,
				command: command2,
				offender: {
					namePart,
					dataPart
				}
			});
			if (opt.maxVal !== void 0 && numData > opt.maxVal) throw new BroCliError(void 0, {
				type: "error",
				name: cliName,
				description: cliDescription,
				violation: "above_max",
				option: opt,
				command: command2,
				offender: {
					namePart,
					dataPart
				}
			});
			data = numData;
			return true;
		}
	});
	return {
		data,
		skipNext,
		name: option?.[0],
		option: option?.[1]
	};
};
var parseOptions = (command2, args, cliName, cliDescription, omitKeysOfUndefinedOptions) => {
	const options = command2.options;
	let noOpts = !options;
	const optEntries = Object.entries(options ?? {}).map((opt) => [opt[0], opt[1].config]);
	const nonPositionalEntries = optEntries.filter(([key, opt]) => opt.type !== "positional");
	const positionalEntries = optEntries.filter(([key, opt]) => opt.type === "positional");
	const result = {};
	const missingRequiredArr = [];
	const unrecognizedArgsArr = [];
	for (let i = 0; i < args.length; ++i) {
		const arg = args[i];
		const nextArg = args[i + 1];
		const { data, name, option, skipNext, isHelp, isVersion } = parseArg(command2, nonPositionalEntries, positionalEntries, arg, nextArg, cliName, cliDescription);
		if (!option) unrecognizedArgsArr.push(arg.split("=")[0]);
		if (skipNext) ++i;
		if (isHelp) return "help";
		if (isVersion) return "version";
		result[name] = data;
	}
	for (const [optKey, option] of optEntries) {
		const data = result[optKey] ?? option.default;
		if (!omitKeysOfUndefinedOptions) result[optKey] = data;
		else if (data !== void 0) result[optKey] = data;
		if (option.isRequired && result[optKey] === void 0) missingRequiredArr.push([option.name, ...option.aliases]);
	}
	if (missingRequiredArr.length) throw new BroCliError(void 0, {
		type: "error",
		violation: "missing_args_error",
		name: cliName,
		description: cliDescription,
		command: command2,
		missing: missingRequiredArr
	});
	if (unrecognizedArgsArr.length) throw new BroCliError(void 0, {
		type: "error",
		violation: "unrecognized_args_error",
		name: cliName,
		description: cliDescription,
		command: command2,
		unrecognized: unrecognizedArgsArr
	});
	return noOpts ? void 0 : result;
};
var parseGlobals = (command2, globals, args, cliName, cliDescription, omitKeysOfUndefinedOptions, ignoreSpecialCases) => {
	if (!globals) return void 0;
	const optEntries = Object.entries(globals).map((opt) => [opt[0], opt[1].config]);
	const result = {};
	const missingRequiredArr = [];
	for (let i = 0; i < args.length; ++i) {
		const arg = args[i];
		const nextArg = args[i + 1];
		const { data, name, option, skipNext, isHelp, isVersion } = parseArg(command2, optEntries, [], arg, nextArg, cliName, cliDescription);
		if (skipNext) ++i;
		if (!ignoreSpecialCases) {
			if (isHelp) return "help";
			if (isVersion) return "version";
		}
		if (!option) continue;
		delete args[i];
		if (skipNext) delete args[i - 1];
		result[name] = data;
	}
	for (const [optKey, option] of optEntries) {
		const data = result[optKey] ?? option.default;
		if (!omitKeysOfUndefinedOptions) result[optKey] = data;
		else if (data !== void 0) result[optKey] = data;
		if (option.isRequired && result[optKey] === void 0) missingRequiredArr.push([option.name, ...option.aliases]);
	}
	if (missingRequiredArr.length) throw new BroCliError(void 0, {
		type: "error",
		violation: "missing_args_error",
		name: cliName,
		description: cliDescription,
		command: command2,
		missing: missingRequiredArr
	});
	return Object.keys(result).length ? result : void 0;
};
var getCommandNameWithParents = (command2) => command2.parent ? `${getCommandNameWithParents(command2.parent)} ${command2.name}` : command2.name;
var validateCommands = (commands, parent) => {
	const storedNames = {};
	for (const cmd of commands) {
		const storageVals = Object.values(storedNames);
		for (const storage of storageVals) {
			if (!storage.find((e) => e === cmd.name)) continue;
			throw new BroCliError(`Can't define command '${getCommandNameWithParents(cmd)}': name is already in use by command '${parent ? `${getCommandNameWithParents(parent)} ` : ""}${storage[0]}'!`);
		}
		if (cmd.aliases) for (const alias of cmd.aliases) for (const storage of storageVals) {
			if (!storage.find((e) => e === alias)) continue;
			throw new BroCliError(`Can't define command '${getCommandNameWithParents(cmd)}': alias '${alias}' is already in use by command '${parent ? `${getCommandNameWithParents(parent)} ` : ""}${storage[0]}'!`);
		}
		storedNames[cmd.name] = cmd.aliases ? [cmd.name, ...cmd.aliases] : [cmd.name];
		if (cmd.subcommands) cmd.subcommands = validateCommands(cmd.subcommands, cmd);
	}
	return commands;
};
var validateGlobalsInner = (commands, globals) => {
	for (const c of commands) {
		const { options } = c;
		if (!options) continue;
		for (const { config: opt } of Object.values(options)) {
			if (globals.find(({ config: g }) => g.name === opt.name)) throw new BroCliError(`Global options overlap with option '${opt.name}' of command '${getCommandNameWithParents(c)}' on name`);
			let foundAliasOverlap = opt.aliases.find((a) => globals.find(({ config: g }) => g.name === a)) ?? globals.find(({ config: g }) => opt.aliases.find((a) => a === g.name));
			if (!foundAliasOverlap) for (const { config: g } of globals) {
				foundAliasOverlap = g.aliases.find((gAlias) => opt.name === gAlias);
				if (foundAliasOverlap) break;
			}
			if (!foundAliasOverlap) for (const { config: g } of globals) {
				foundAliasOverlap = g.aliases.find((gAlias) => opt.aliases.find((a) => a === gAlias));
				if (foundAliasOverlap) break;
			}
			if (foundAliasOverlap) throw new BroCliError(`Global options overlap with option '${opt.name}' of command '${getCommandNameWithParents(c)}' on alias '${foundAliasOverlap}'`);
		}
		if (c.subcommands) validateGlobalsInner(c.subcommands, globals);
	}
};
var validateGlobals = (commands, globals) => {
	if (!globals) return;
	validateGlobalsInner(commands, Object.values(globals));
};
var removeByIndex = (arr, idx) => [...arr.slice(0, idx), ...arr.slice(idx + 1, arr.length)];
var run = async (commands, config) => {
	const eventHandler = config?.theme ? eventHandlerWrapper(config.theme) : defaultEventHandler;
	const argSource = config?.argSource ?? process.argv;
	const version = config?.version;
	const help = config?.help;
	const omitKeysOfUndefinedOptions = config?.omitKeysOfUndefinedOptions ?? false;
	const cliName = config?.name;
	const cliDescription = config?.description;
	const globals = config?.globals;
	let prepassError;
	let processedGlobals;
	let processedCmds;
	const args = argSource.slice(2, argSource.length);
	try {
		processedCmds = validateCommands(commands);
		processedGlobals = globals ? validateOptions(globals) : void 0;
		if (processedGlobals) validateGlobals(processedCmds, processedGlobals);
	} catch (e) {
		prepassError = e;
		processedCmds = [];
	}
	let preparseError;
	let _preparsedGlobals;
	const preparsedGlobals = () => {
		if (preparseError) throw preparseError;
		return _preparsedGlobals;
	};
	try {
		_preparsedGlobals = parseGlobals("globals", processedGlobals, [...args], cliName, cliDescription, omitKeysOfUndefinedOptions, true);
	} catch (e) {
		preparseError = e;
	}
	try {
		if (prepassError) throw prepassError;
		if (!args.length) return help !== void 0 ? await executeOrLog(help, preparsedGlobals()) : await eventHandler({
			type: "global_help",
			description: cliDescription,
			name: cliName,
			commands: processedCmds,
			globals: processedGlobals
		}, preparsedGlobals());
		const helpIndex = args.findIndex((arg) => arg === "--help" || arg === "-h");
		if (helpIndex !== -1 && (helpIndex > 0 ? args[helpIndex - 1]?.startsWith("-") && !args[helpIndex - 1].includes("=") ? false : true : true)) {
			const command3 = getCommand(processedCmds, args, cliName, cliDescription).command;
			if (typeof command3 === "object") return command3.help !== void 0 ? await executeOrLog(command3.help) : await eventHandler({
				type: "command_help",
				description: cliDescription,
				name: cliName,
				command: command3,
				globals: processedGlobals
			}, preparsedGlobals());
			else return help !== void 0 ? await executeOrLog(help, preparsedGlobals()) : await eventHandler({
				type: "global_help",
				description: cliDescription,
				name: cliName,
				commands: processedCmds,
				globals: processedGlobals
			}, preparsedGlobals());
		}
		const versionIndex = args.findIndex((arg) => arg === "--version" || arg === "-v");
		if (versionIndex !== -1 && (versionIndex > 0 ? args[versionIndex - 1]?.startsWith("-") ? false : true : true)) return version !== void 0 ? await executeOrLog(version, preparsedGlobals()) : await eventHandler({
			type: "version",
			name: cliName,
			description: cliDescription
		}, preparsedGlobals());
		const { command: command2, args: newArgs } = getCommand(processedCmds, args, cliName, cliDescription);
		if (!command2) return help !== void 0 ? await executeOrLog(help, preparsedGlobals()) : await eventHandler({
			type: "global_help",
			description: cliDescription,
			name: cliName,
			commands: processedCmds,
			globals: processedGlobals
		}, preparsedGlobals());
		if (command2 === "help") {
			let helpCommand;
			let newestArgs = newArgs;
			do {
				const res = getCommand(processedCmds, newestArgs, cliName, cliDescription);
				helpCommand = res.command;
				newestArgs = res.args;
			} while (helpCommand === "help");
			return helpCommand ? helpCommand.help !== void 0 ? await executeOrLog(helpCommand.help) : await eventHandler({
				type: "command_help",
				description: cliDescription,
				name: cliName,
				command: helpCommand,
				globals: processedGlobals
			}, preparsedGlobals()) : help !== void 0 ? await executeOrLog(help, preparsedGlobals()) : await eventHandler({
				type: "global_help",
				description: cliDescription,
				name: cliName,
				commands: processedCmds,
				globals: processedGlobals
			}, preparsedGlobals());
		}
		const gOptionResult = parseGlobals(command2, processedGlobals, newArgs, cliName, cliDescription, omitKeysOfUndefinedOptions);
		const optionResult = gOptionResult && (gOptionResult === "help" || gOptionResult === "version") ? gOptionResult : parseOptions(command2, globals ? newArgs.filter((a) => a !== void 0) : newArgs, cliName, cliDescription, omitKeysOfUndefinedOptions);
		if (optionResult === "help" || gOptionResult === "help") return command2.help !== void 0 ? await executeOrLog(command2.help) : await eventHandler({
			type: "command_help",
			description: cliDescription,
			name: cliName,
			command: command2,
			globals: processedGlobals
		}, preparsedGlobals());
		if (optionResult === "version" || gOptionResult === "version") return version !== void 0 ? await executeOrLog(version, preparsedGlobals()) : await eventHandler({
			type: "version",
			name: cliName,
			description: cliDescription
		}, preparsedGlobals());
		if (command2.handler) {
			if (config?.hook) await config.hook("before", command2, gOptionResult);
			await command2.handler(command2.transform ? await command2.transform(optionResult) : optionResult);
			if (config?.hook) await config.hook("after", command2, gOptionResult);
			return;
		} else return command2.help !== void 0 ? await executeOrLog(command2.help) : await eventHandler({
			type: "command_help",
			description: cliDescription,
			name: cliName,
			command: command2,
			globals: processedGlobals
		}, preparsedGlobals());
	} catch (e) {
		if (e instanceof BroCliError) {
			if (e.event) await eventHandler(e.event, preparsedGlobals());
			else if (!config?.noExit) console.error(e.message);
			else return e.message;
		} else await eventHandler({
			type: "error",
			violation: "unknown_error",
			name: cliName,
			description: cliDescription,
			error: e
		}, preparsedGlobals());
		if (!config?.noExit) process.exit(1);
		return;
	}
};
var OptionBuilderBase = class _OptionBuilderBase {
	_;
	config = () => this._.config;
	constructor(config) {
		this._ = {
			config: config ?? {
				aliases: [],
				type: "string"
			},
			$output: void 0
		};
	}
	string(name) {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			type: "string",
			name
		});
	}
	number(name) {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			type: "number",
			name
		});
	}
	boolean(name) {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			type: "boolean",
			name
		});
	}
	positional(displayName) {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			type: "positional",
			name: displayName
		});
	}
	alias(...aliases) {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			aliases
		});
	}
	desc(description) {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			description
		});
	}
	hidden() {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			isHidden: true
		});
	}
	required() {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			isRequired: true
		});
	}
	default(value) {
		const config = this.config();
		const enums = config.enumVals;
		if (enums && !enums.find((v) => value === v)) throw new Error(`Option enums [ ${enums.join(", ")} ] are incompatible with default value ${value}`);
		return new _OptionBuilderBase({
			...config,
			default: value
		});
	}
	enum(...values) {
		const config = this.config();
		const defaultVal = config.default;
		if (defaultVal !== void 0 && !values.find((v) => defaultVal === v)) throw new Error(`Option enums [ ${values.join(", ")} ] are incompatible with default value ${defaultVal}`);
		return new _OptionBuilderBase({
			...config,
			enumVals: values
		});
	}
	min(value) {
		const config = this.config();
		const maxVal = config.maxVal;
		if (maxVal !== void 0 && maxVal < value) throw new BroCliError("Unable to define option's min value to be higher than max value!");
		return new _OptionBuilderBase({
			...config,
			minVal: value
		});
	}
	max(value) {
		const config = this.config();
		const minVal = config.minVal;
		if (minVal !== void 0 && minVal > value) throw new BroCliError("Unable to define option's max value to be lower than min value!");
		return new _OptionBuilderBase({
			...config,
			maxVal: value
		});
	}
	int() {
		const config = this.config();
		return new _OptionBuilderBase({
			...config,
			isInt: true
		});
	}
};
function string(name) {
	return typeof name === "string" ? new OptionBuilderBase().string(name) : new OptionBuilderBase().string();
}
function number(name) {
	return typeof name === "string" ? new OptionBuilderBase().number(name) : new OptionBuilderBase().number();
}
function boolean(name) {
	return typeof name === "string" ? new OptionBuilderBase().boolean(name) : new OptionBuilderBase().boolean();
}
//#endregion
//#region src/dialects/mysql/commutativity.ts
var import_hanji = require_hanji();
function makeTarget$1(objectName, columnName = "") {
	return {
		objectName,
		columnName
	};
}
/**
* MySQL-specific commutativity rules.
*
* How to read this file:
* - `getStatementDefinitions()` is the main source of truth.
* - Each statement definition answers two questions:
*   1. `conflicts`: which other statement types are incompatible with this one.
*   2. `buildInfo`: which resource footprints this statement occupies.
* - `buildInfo().primary` is the exact resource touched by the statement.
* - `buildInfo().ancestors` are explicit parent resources, usually the owning table.
* - Unlike Postgres, MySQL has no extra schema-level ancestry here, so matching is
*   driven by exact targets plus table ancestors.
*
* Practical guide for fixes:
* - False positive or missed conflict for same-level objects like column->column,
*   index->index, table->table, or view->view:
*   change the `conflicts` array for the relevant statements in
*   `getStatementDefinitions()`.
* - False positive or missed conflict for parent/child relations like
*   table->column or table->index:
*   adjust the child's `ancestors` in `buildInfo()` and/or the parent's
*   `conflicts` array.
* - Wrong human-readable conflict message only:
*   change `describeStatement()` or `schemaLevelActions`. Those affect reporting,
*   not matching semantics.
*
* Rule of thumb:
* - If the problem is "these two statement types should or should not conflict",
*   edit `conflicts`.
* - If the problem is "this statement is matched at the wrong scope",
*   edit `primary` or `ancestors`.
*/
var MysqlCommutativity = class extends ConflictListCommutativity {
	schemaLevelActions = /* @__PURE__ */ new Set([
		"create_table",
		"drop_table",
		"rename_table",
		"create_view",
		"drop_view",
		"alter_view",
		"rename_view"
	]);
	getStatementDefinitions() {
		return {
			create_table: {
				conflicts: [
					"create_table",
					"drop_table",
					"rename_table"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.table.name),
					ancestors: []
				})
			},
			drop_table: {
				conflicts: [
					"create_table",
					"drop_table",
					"rename_table",
					"add_column",
					"drop_column",
					"alter_column",
					"recreate_column",
					"rename_column",
					"create_index"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.table),
					ancestors: []
				})
			},
			rename_table: {
				conflicts: [
					"create_table",
					"drop_table",
					"rename_table",
					"create_index"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.from),
					ancestors: []
				})
			},
			add_column: {
				conflicts: [
					"add_column",
					"alter_column",
					"drop_column",
					"rename_column",
					"recreate_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.column.table, statement.column.name),
					ancestors: [makeTarget$1(statement.column.table)]
				})
			},
			drop_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"alter_column",
					"rename_column",
					"recreate_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.column.table, statement.column.name),
					ancestors: [makeTarget$1(statement.column.table)]
				})
			},
			alter_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"alter_column",
					"rename_column",
					"recreate_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.diff.table, statement.column.name),
					ancestors: [makeTarget$1(statement.diff.table)]
				})
			},
			recreate_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"alter_column",
					"recreate_column",
					"rename_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.column.table, statement.column.name),
					ancestors: [makeTarget$1(statement.column.table)]
				})
			},
			rename_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"alter_column",
					"recreate_column",
					"rename_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.table, statement.from),
					ancestors: [makeTarget$1(statement.table)]
				})
			},
			create_index: {
				conflicts: [
					"create_index",
					"drop_index",
					"drop_table"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.index.table, statement.index.name),
					ancestors: [makeTarget$1(statement.index.table)]
				})
			},
			drop_index: {
				conflicts: ["create_index", "drop_index"],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.index.table, statement.index.name),
					ancestors: [makeTarget$1(statement.index.table)]
				})
			},
			drop_pk: {
				conflicts: ["drop_pk", "create_pk"],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.pk.table),
					ancestors: []
				})
			},
			create_pk: {
				conflicts: ["drop_pk", "create_pk"],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.pk.table),
					ancestors: []
				})
			},
			create_fk: {
				conflicts: ["create_fk", "drop_constraint"],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.fk.table),
					ancestors: []
				})
			},
			drop_constraint: {
				conflicts: [
					"drop_constraint",
					"create_fk",
					"create_check"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.table),
					ancestors: []
				})
			},
			create_check: {
				conflicts: ["create_check", "drop_constraint"],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.check.table),
					ancestors: []
				})
			},
			create_view: {
				conflicts: [
					"create_view",
					"drop_view",
					"rename_view",
					"alter_view"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.view.name),
					ancestors: []
				})
			},
			drop_view: {
				conflicts: [
					"create_view",
					"drop_view",
					"rename_view",
					"alter_view"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.name),
					ancestors: []
				})
			},
			rename_view: {
				conflicts: [
					"create_view",
					"drop_view",
					"rename_view",
					"alter_view"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.from),
					ancestors: []
				})
			},
			alter_view: {
				conflicts: [
					"create_view",
					"drop_view",
					"rename_view",
					"alter_view"
				],
				buildInfo: (statement) => ({
					primary: makeTarget$1(statement.view.name),
					ancestors: []
				})
			}
		};
	}
	formatFootprintTarget(action, target) {
		return `${action};${target.objectName};${target.columnName}`;
	}
	describeStatement(_statement, info) {
		if (this.schemaLevelActions.has(info.action)) return `${info.action}: ${info.primary.objectName} in database`;
		if (info.primary.columnName) return `${info.action}: ${info.primary.columnName} on ${info.primary.objectName} table`;
		return `${info.action} on ${info.primary.objectName} table`;
	}
	viewLevelActions = /* @__PURE__ */ new Set([
		"create_view",
		"drop_view",
		"alter_view",
		"rename_view"
	]);
	describeStatementTarget(_statement, info) {
		if (this.viewLevelActions.has(info.action)) return {
			kind: "view",
			name: info.primary.objectName
		};
		if (info.primary.columnName) return {
			kind: "column",
			name: info.primary.columnName,
			table: info.primary.objectName
		};
		return {
			kind: "table",
			name: info.primary.objectName
		};
	}
	getDrySnapshot() {
		return drySnapshot;
	}
	async diffSnapshots(fromSnapshot, toSnapshot) {
		const fromDDL = createDDL();
		const toDDL = createDDL();
		fromDDL.entities.pushAll(fromSnapshot.ddl);
		toDDL.entities.pushAll(toSnapshot.ddl);
		const { statements } = await ddlDiffDry(fromDDL, toDDL, "default");
		return { statements };
	}
};
const mysqlCommutativity = new MysqlCommutativity();
//#endregion
//#region src/dialects/sqlite/commutativity.ts
function makeTarget(objectName, columnName = "") {
	return {
		objectName,
		columnName
	};
}
/**
* SQLite-specific commutativity rules.
*
* How to read this file:
* - `getStatementDefinitions()` is the main source of truth.
* - Each statement definition answers two questions:
*   1. `conflicts`: which other statement types are incompatible with this one.
*   2. `buildInfo`: which resource footprints this statement occupies.
* - `buildInfo().primary` is the exact resource touched by the statement.
* - `buildInfo().ancestors` are explicit parent resources, usually the owning table.
* - SQLite has no schemas, so matching is driven by exact targets plus table ancestors.
*
* Notes specific to SQLite:
* - `recreate_table` is a compound statement produced by the diff engine when a
*   table needs to be rebuilt (constraint changes, type changes, etc.). It
*   broadly conflicts with anything that touches the table.
* - `recreate_column` is used for column changes that require recreation
*   (e.g. switching to/from a generated expression).
*
* Practical guide for fixes:
* - False positive or missed conflict for same-level objects (column->column,
*   index->index, table->table, view->view): edit the `conflicts` array.
* - False positive or missed conflict for parent/child relations
*   (table->column, table->index): adjust the child's `ancestors` and/or the
*   parent's `conflicts` array.
* - Wrong human-readable message only: change `describeStatement()` or
*   `schemaLevelActions`. Those affect reporting, not matching semantics.
*/
var SqliteCommutativity = class extends ConflictListCommutativity {
	schemaLevelActions = /* @__PURE__ */ new Set([
		"create_table",
		"drop_table",
		"rename_table",
		"recreate_table",
		"create_view",
		"drop_view",
		"rename_view"
	]);
	getStatementDefinitions() {
		return {
			create_table: {
				conflicts: [
					"create_table",
					"drop_table",
					"rename_table",
					"recreate_table"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.table.name),
					ancestors: []
				})
			},
			drop_table: {
				conflicts: [
					"create_table",
					"drop_table",
					"rename_table",
					"recreate_table",
					"add_column",
					"drop_column",
					"recreate_column",
					"rename_column",
					"create_index",
					"drop_index"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.tableName),
					ancestors: []
				})
			},
			rename_table: {
				conflicts: [
					"create_table",
					"drop_table",
					"rename_table",
					"recreate_table",
					"create_index"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.from),
					ancestors: []
				})
			},
			recreate_table: {
				conflicts: [
					"create_table",
					"drop_table",
					"rename_table",
					"recreate_table",
					"add_column",
					"drop_column",
					"recreate_column",
					"rename_column",
					"create_index",
					"drop_index"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.to.name),
					ancestors: []
				})
			},
			add_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"recreate_column",
					"rename_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.column.table, statement.column.name),
					ancestors: [makeTarget(statement.column.table)]
				})
			},
			drop_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"recreate_column",
					"rename_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.column.table, statement.column.name),
					ancestors: [makeTarget(statement.column.table)]
				})
			},
			recreate_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"recreate_column",
					"rename_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.column.table, statement.column.name),
					ancestors: [makeTarget(statement.column.table)]
				})
			},
			rename_column: {
				conflicts: [
					"add_column",
					"drop_column",
					"recreate_column",
					"rename_column"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.table, statement.from),
					ancestors: [makeTarget(statement.table)]
				})
			},
			create_index: {
				conflicts: ["create_index", "drop_index"],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.index.table, statement.index.name),
					ancestors: [makeTarget(statement.index.table)]
				})
			},
			drop_index: {
				conflicts: ["create_index", "drop_index"],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.index.table, statement.index.name),
					ancestors: [makeTarget(statement.index.table)]
				})
			},
			create_view: {
				conflicts: [
					"create_view",
					"drop_view",
					"rename_view"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.view.name),
					ancestors: []
				})
			},
			drop_view: {
				conflicts: [
					"create_view",
					"drop_view",
					"rename_view"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.view.name),
					ancestors: []
				})
			},
			rename_view: {
				conflicts: [
					"create_view",
					"drop_view",
					"rename_view"
				],
				buildInfo: (statement) => ({
					primary: makeTarget(statement.from.name),
					ancestors: []
				})
			}
		};
	}
	formatFootprintTarget(action, target) {
		return `${action};${target.objectName};${target.columnName}`;
	}
	describeStatement(_statement, info) {
		if (this.schemaLevelActions.has(info.action)) return `${info.action}: ${info.primary.objectName} in database`;
		if (info.primary.columnName) return `${info.action}: ${info.primary.columnName} on ${info.primary.objectName} table`;
		return `${info.action} on ${info.primary.objectName} table`;
	}
	viewLevelActions = /* @__PURE__ */ new Set([
		"create_view",
		"drop_view",
		"rename_view"
	]);
	describeStatementTarget(_statement, info) {
		if (this.viewLevelActions.has(info.action)) return {
			kind: "view",
			name: info.primary.objectName
		};
		if (info.primary.columnName) return {
			kind: "column",
			name: info.primary.columnName,
			table: info.primary.objectName
		};
		return {
			kind: "table",
			name: info.primary.objectName
		};
	}
	getDrySnapshot() {
		return drySqliteSnapshot;
	}
	async diffSnapshots(fromSnapshot, toSnapshot) {
		const fromDDL = createDDL$2();
		const toDDL = createDDL$2();
		fromDDL.entities.pushAll(fromSnapshot.ddl);
		toDDL.entities.pushAll(toSnapshot.ddl);
		const { statements } = await ddlDiffDry$1(fromDDL, toDDL, "default");
		return { statements };
	}
};
const sqliteCommutativity = new SqliteCommutativity();
//#endregion
//#region src/commutativity/index.ts
const commutativityDialects = {
	postgresql: postgresCommutativity,
	mysql: mysqlCommutativity,
	sqlite: sqliteCommutativity,
	turso: sqliteCommutativity
};
const getCommutativityDialect = (dialect) => {
	if (dialect === "postgresql" || dialect === "mysql" || dialect === "sqlite" || dialect === "turso") return commutativityDialects[dialect];
};
//#endregion
//#region src/cli/commands/fix-conflicts.ts
const planConflictFix = async (inputs, report) => {
	const children = /* @__PURE__ */ new Map();
	for (const { snapshot } of inputs) for (const parentId of snapshot.prevIds) children.set(parentId, [...children.get(parentId) ?? [], snapshot.id]);
	const removed = /* @__PURE__ */ new Set();
	let { conflicts } = report;
	while (conflicts.length > 0) {
		const stack = conflicts.flatMap((it) => [it.branchA.source.id, it.branchB.source.id]);
		while (stack.length) {
			const id = stack.pop();
			if (removed.has(id)) continue;
			removed.add(id);
			stack.push(...children.get(id) ?? []);
		}
		({conflicts} = await postgresCommutativity.detectNonCommutative(inputs.filter((it) => !removed.has(it.snapshot.id))));
	}
	const deleted = inputs.filter((it) => removed.has(it.snapshot.id));
	return {
		migrations: deleted.map((it) => dirname(it.path)),
		customMigrations: deleted.filter(({ snapshot }) => snapshot.type === "diff" && snapshot.deltas.length === 0).map((it) => dirname(it.path))
	};
};
const folderList = (folders) => folders.map((it) => `  ${it}`);
const migrations = (count) => `${count} migration${count === 1 ? "" : "s"}`;
const describeConflictFix = (fix, hasSchemaChanges = true) => [
	"",
	`To fix the conflicts, drizzle-kit can delete the conflicting migration branches, which is ${migrations(fix.migrations.length)} in total` + (hasSchemaChanges ? ", and generate one new migration from your schema." : ". The remaining migrations already match your schema, so the fix writes no new migration.") + " It deletes these folders:",
	...folderList(fix.migrations),
	...fix.customMigrations.length > 0 ? [chalk.yellow("These migrations are custom migrations. Their SQL does not come from the schema, so the fix loses it. Copy the SQL that you still need before you run the fix:"), ...folderList(fix.customMigrations)] : [],
	"Every database that already ran a deleted migration must be reset.",
	"To apply this fix, run:",
	"  drizzle-kit generate --fix-conflicts"
].join("\n");
const describeAppliedFix = (fix) => [
	`Deleted ${migrations(fix.migrations.length)}:`,
	...folderList(fix.migrations),
	...fix.customMigrations.length > 0 ? [chalk.yellow("These deleted migrations were custom migrations. Add their SQL again by hand if you still need it:"), ...folderList(fix.customMigrations)] : []
].join("\n");
const applyConflictFix = (fix) => {
	for (const folder of fix.migrations) rmSync(folder, {
		recursive: true,
		force: true
	});
};
//#endregion
//#region src/cli/commands/check.ts
const emptyResult = (nonCommutativityMessage) => ({
	statements: [],
	parentSnapshot: null,
	nonCommutativityMessage
});
const selectOpenCommutativeBranch = (report) => {
	const branches = report.commutativeBranches ?? [];
	if (branches.length === 0) return null;
	const leafSet = new Set(report.leafNodes);
	return branches.find((branch) => branch.leafs.length > 1 && branch.leafs.length === leafSet.size && branch.leafs.every((leaf) => leafSet.has(leaf.id))) ?? null;
};
const countLeafs = (conflicts) => {
	const ids = /* @__PURE__ */ new Set();
	for (const c of conflicts) {
		const lastA = c.branchA.chain[c.branchA.chain.length - 1];
		const lastB = c.branchB.chain[c.branchB.chain.length - 1];
		if (lastA) ids.add(lastA.id);
		if (lastB) ids.add(lastB.id);
	}
	return ids.size;
};
const headerBadge = (conflicts) => {
	const leafCount = countLeafs(conflicts);
	return `${chalk.white.bgRed(" Conflicting migrations detected ")} Found ${chalk.bold(String(conflicts.length))} conflict${conflicts.length === 1 ? "" : "s"} across ${chalk.bold(String(leafCount))} migration${leafCount === 1 ? "" : "s"}`;
};
const generateReportDirectory = (report) => {
	const { conflicts } = report;
	const lines = [
		"",
		headerBadge(conflicts),
		""
	];
	const byParent = {};
	for (const c of conflicts) (byParent[c.parentId] ??= []).push(c);
	const parentEntries = Object.entries(byParent);
	for (let p = 0; p < parentEntries.length; p++) {
		const [parentId, parentConflicts] = parentEntries[p];
		const parentLabel = parentConflicts[0].parentPath ?? parentId;
		const branches = [];
		const seenLeafs = {};
		for (const c of parentConflicts) for (const branch of [c.branchA, c.branchB]) {
			const leafId = branch.chain[branch.chain.length - 1]?.id ?? "";
			if (leafId in seenLeafs) {
				const descs = branches[seenLeafs[leafId]].descriptions;
				if (!descs.includes(branch.statementDescription)) descs.push(branch.statementDescription);
			} else {
				seenLeafs[leafId] = branches.length;
				branches.push({
					chain: branch.chain,
					descriptions: [branch.statementDescription]
				});
			}
		}
		lines.push(`  ${chalk.white(parentLabel)}`);
		for (let b = 0; b < branches.length; b++) {
			const { chain, descriptions } = branches[b];
			const isLast = b === branches.length - 1;
			const prefix = isLast ? "    " : "│   ";
			for (let m = 0; m < chain.length; m++) {
				const label = m === chain.length - 1 ? chalk.red.bold(chain[m].path) : chalk.green(chain[m].path);
				lines.push(m === 0 ? `  ${chalk.gray(isLast ? "└──" : "├──")} ${label}` : `  ${chalk.gray(prefix)}${label}`);
			}
			for (let d = 0; d < descriptions.length; d++) {
				const connector = d === descriptions.length - 1 ? "└─" : "├─";
				lines.push(`  ${chalk.gray(prefix)}${chalk.gray(connector)} ${chalk.yellow("⚠")} ${chalk.yellow(descriptions[d])}`);
			}
		}
		if (p < parentEntries.length - 1) lines.push("");
	}
	return lines.join("\n");
};
const assertConflictOptions = (command, dialect, options) => {
	if (dialect === "postgresql" && options.ignoreConflicts) throw new UnsupportedCommandCliError(command, "--ignore-conflicts is not supported for postgresql. To delete the conflicting migrations and generate one new migration, run:\n  drizzle-kit generate --fix-conflicts", {
		dialect,
		option: "ignore-conflicts"
	});
	if (dialect !== "postgresql" && options.fixConflicts) throw new UnsupportedCommandCliError(command, `--fix-conflicts is supported only for postgresql. For ${dialect}, resolve the conflicts by hand, or run generate with --ignore-conflicts to write the merge anyway.`, {
		dialect,
		option: "fix-conflicts"
	});
};
const readSnapshots = (out, dialect) => {
	if (dialect === "postgresql") return readFolder(out).files;
	const { snapshots } = prepareOutFolder(out);
	const validator = validatorForDialect(dialect);
	return snapshots.map((path) => {
		let raw = null;
		try {
			raw = JSON.parse(readFileSync(path).toString());
		} catch {}
		assertSnapshotStatus(path, typeof raw === "object" && raw !== null ? validator(raw).status : "malformed");
		return {
			path,
			snapshot: raw
		};
	});
};
const checkHandler = async (out, dialect, ignoreConflicts, shouldExitOnConflict = true) => {
	const { report, fix } = await checkSnapshots(readSnapshots(out, dialect), dialect);
	if (report.conflicts.length > 0 && !ignoreConflicts) {
		if (shouldExitOnConflict) throw conflictError(report, fix);
		const nonCommutativityMessage = generateReportDirectory(report);
		humanLog(nonCommutativityMessage);
		return emptyResult(nonCommutativityMessage);
	}
	const selectedBranch = selectOpenCommutativeBranch(report);
	if (selectedBranch) return {
		statements: selectedBranch.statements,
		parentSnapshot: selectedBranch.parentSnapshot,
		parentId: selectedBranch.parentId,
		leafIds: selectedBranch.leafs.map((leaf) => leaf.id)
	};
	if (ignoreConflicts && report.leafNodes.length > 1) return {
		statements: [],
		parentSnapshot: null,
		leafIds: [...report.leafNodes].sort((left, right) => left.localeCompare(right))
	};
	return emptyResult();
};
const checkSnapshots = async (inputs, dialect) => {
	const commutativity = getCommutativityDialect(dialect);
	if (!commutativity) return { report: {
		conflicts: [],
		leafNodes: []
	} };
	const report = await commutativity.detectNonCommutative(inputs);
	if (dialect !== "postgresql" || report.conflicts.length === 0) return { report };
	return {
		report,
		fix: await planConflictFix(inputs, report)
	};
};
const conflictError = (report, fix) => {
	const leafOf = (chain) => chain[chain.length - 1];
	const details = report.conflicts.map((conflict) => ({
		parentId: conflict.parentId,
		...conflict.parentPath !== void 0 && { parentPath: conflict.parentPath },
		branches: [conflict.branchA, conflict.branchB].map((branch) => ({
			leafId: leafOf(branch.chain)?.id ?? null,
			leafPath: leafOf(branch.chain)?.path ?? null,
			statementDescription: branch.statementDescription,
			target: branch.target,
			action: branch.action
		}))
	}));
	const message = generateReportDirectory(report) + (fix ? `\n${describeConflictFix(fix)}` : "");
	return new CheckCliError("conflicts", message, {
		conflicts: report.conflicts.length,
		details,
		...fix && { fix }
	});
};
//#endregion
//#region src/cli/commands/up-cockroach.ts
const upCockroachHandler = (_out) => {
	if (outputFormat() === "text") console.log("Everything's fine 🐶🔥");
	return [];
};
//#endregion
//#region src/cli/commands/up-mssql.ts
const upMssqlHandler = (out) => {
	const { snapshots } = prepareOutFolder(out);
	const report = validateWithReport(snapshots, "mssql");
	const upgraded = [];
	report.nonLatest.map((it) => ({
		path: it,
		raw: report.rawMap[it]
	})).forEach((it) => {
		const path = it.path;
		const { snapshot } = upToV2$1(it.raw);
		if (outputFormat() === "text") console.log(`[${chalk.green("✓")}] ${path}`);
		writeFileSync(path, JSON.stringify(snapshot, null, 2));
		upgraded.push(path);
	});
	if (outputFormat() === "text") console.log("Everything's fine 🐶🔥");
	return upgraded;
};
//#endregion
//#region src/dialects/postgres/versions-v9.ts
const nameOf = (row) => [
	row.schema,
	row.table,
	row.name
].filter(Boolean).join(".");
const format8RenameResolver = (renames) => (it) => {
	const deleted = new Set(it.deleted.map(nameOf));
	const created = new Set(it.created.map(nameOf));
	const own = renames.filter((rename) => {
		const [from, to] = rename.split("->");
		return deleted.has(from) && created.has(to);
	});
	return mockResolver(new Set(own))(it);
};
const withStateKeyNames = (rows, state) => rows.map((row) => {
	if (row.entityType !== "pks" || row.nameExplicit || row.name !== defaultNameForPK(row.table)) return row;
	const key = state.pks.one({
		schema: row.schema,
		table: row.table
	});
	return key ? {
		...row,
		name: key.name
	} : row;
});
const resolversOfRenameDeltas = (state, deltas) => {
	const renames = /* @__PURE__ */ new Map();
	for (const it of deltas) {
		if (it.op === "rename") {
			const [type] = parseEntityKey(it.key);
			const row = findRow(state, it.key);
			if (row) renames.set(type, (renames.get(type) ?? /* @__PURE__ */ new Set()).add(`${nameOf(row)}->${nameOf({
				...row,
				...it.set
			})}`));
		}
		applyDeltas(state, [it]);
	}
	return (type) => mockResolver(renames.get(type) ?? /* @__PURE__ */ new Set());
};
const footprintsOfDeltas = async (start, deltas) => {
	const from = start.clone();
	const to = start.clone();
	const resolverOf = resolversOfRenameDeltas(to, deltas);
	const { groupedStatements } = await ddlDiff(from, to, resolverOf("schemas"), resolverOf("enums"), resolverOf("sequences"), resolverOf("policies"), resolverOf("roles"), resolverOf("tables"), resolverOf("columns"), resolverOf("views"), resolverOf("uniques"), resolverOf("indexes"), resolverOf("checks"), resolverOf("pks"), resolverOf("fks"), "default", void 0, false);
	return footprintsOf(groupedStatements);
};
var UnsupportedMergeError = class extends Error {
	folder;
	constructor(folder, cause) {
		super(`the merge in migration ${folder} cannot be reconstructed. ${cause.message}`, { cause });
		this.folder = folder;
	}
};
const upToV9 = async (files) => {
	const folderOf = new Map(files.map((it) => [it.snapshot.id, it.folder]));
	const converted = /* @__PURE__ */ new Map();
	for (const { snapshot } of files) {
		if (snapshot.version !== "8") {
			converted.set(snapshot.id, snapshot);
			continue;
		}
		const header = {
			version: "9",
			dialect: "postgres",
			id: snapshot.id
		};
		const parents = snapshot.prevIds.filter((id) => id && id !== "00000000-0000-0000-0000-000000000000");
		if (parents.length === 0) {
			const state = fromEntities(snapshot.ddl);
			const creates = state.entities.list().map((row) => ({
				op: "create",
				row
			}));
			converted.set(snapshot.id, {
				type: "base",
				...header,
				prevIds: [originUUID],
				footprints: await footprintsOfDeltas(createDDL$1(), creates),
				ddl: state.entities.list()
			});
			continue;
		}
		const prevIds = [...parents].sort((a, b) => folderOf.get(a) > folderOf.get(b) ? -1 : 1);
		let start;
		try {
			start = startingState(converted, prevIds);
		} catch (e) {
			if (e instanceof KeyCollisionError) throw new UnsupportedMergeError(folderOf.get(snapshot.id), e);
			throw e;
		}
		const from = start.clone();
		const to = fromEntities(structuredClone(snapshot.ddl));
		const renameResolver = format8RenameResolver(snapshot.renames ?? []);
		const { deltas } = await ddlDiff(from, to, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, renameResolver, "default");
		deltas.push(...delta(to, fromEntities(withStateKeyNames(snapshot.ddl, to))));
		converted.set(snapshot.id, {
			type: "diff",
			...header,
			prevIds,
			footprints: await footprintsOfDeltas(start, deltas),
			deltas
		});
	}
	return files.map((it) => converted.get(it.snapshot.id));
};
//#endregion
//#region src/cli/commands/up-postgres.ts
const reportIssueHint = "Keep the current snapshot files and report this issue at https://github.com/drizzle-team/drizzle-orm/issues.";
const conversionError = (name, reason, next, meta) => new CommandOutputCliError("up", `Cannot convert migration ${name} to snapshot format 10: ${reason}. No snapshot was converted. ${next}`, meta);
const journalOrderError = (file, parent) => new CheckCliError("order", `After drizzle-kit up moves the migrations into folders, migration ${file.name} sorts before its parent ${parent.name}, so migrate can run it first. drizzle-kit up names each folder after the time in \`when\` of its journal entry. No file was changed. In meta/_journal.json, set \`when\` of ${file.name} to a time at least one second after \`when\` of ${parent.name}, then run drizzle-kit up again.`, {
	snapshot: file.path,
	parentSnapshot: parent.path
});
const historyError = (reason, fix, meta = {}) => new CommandOutputCliError("up", `Cannot convert the migrations folder to snapshot format 10: ${reason} No file was changed. ${fix}`, {
	kind: "history",
	...meta
});
const upPgHandler = async (out) => {
	const moves = planFoldersV3(out);
	const withoutSql = moves?.find((it) => !it.sqlPath);
	if (withoutSql) {
		const sql = join(out, `${withoutSql.tag}.sql`);
		throw historyError(`the journal entry ${withoutSql.tag} has no SQL file. drizzle-kit expects it at ${sql}.`, "Restore this file from git, then run drizzle-kit up again.", {
			entry: withoutSql.tag,
			sql
		});
	}
	const validate = validatorForDialect("postgresql");
	const sources = (moves ? moves.map((it) => ({
		path: it.snapshotPath,
		folder: it.folder,
		name: it.tag
	})) : prepareOutFolder(out).snapshots.map((path) => ({
		path,
		folder: basename(dirname(path)),
		name: basename(dirname(path))
	}))).map((it) => {
		let raw;
		try {
			raw = JSON.parse(readFileSync(it.path, "utf8"));
		} catch {
			assertSnapshotStatus(it.path, "malformed");
		}
		const { status } = validate(raw);
		if (status === "unsupported") throw new UnsupportedSnapshotVersionCliError(it.path);
		return {
			...it,
			raw,
			status
		};
	});
	const converted = [];
	if (sources.some((it) => it.status === "nonLatest")) {
		const files = sources.map(({ raw, ...it }) => {
			const snapshot = Number(raw.version) < 8 ? upToV8(raw).snapshot : raw;
			return {
				...it,
				snapshot
			};
		}).sort((a, b) => a.folder < b.folder ? -1 : 1);
		const malformedFile = files.find(({ status, snapshot }) => status === "malformed" || snapshot.version === "8" && !isSnapshotV8(snapshot) || Number(snapshot.version) >= 9 && !isDeltaSnapshot(snapshot));
		if (malformedFile) throw conversionError(malformedFile.name, "its snapshot.json is malformed", `Restore ${malformedFile.path} from git, then run drizzle-kit up again.`, {
			kind: "malformed",
			snapshot: malformedFile.path
		});
		const fileOf = new Map(files.map((it) => [it.snapshot.id, it]));
		for (const file of files) for (const parentId of file.snapshot.prevIds) {
			if (!parentId || parentId === "00000000-0000-0000-0000-000000000000") continue;
			const parent = fileOf.get(parentId);
			if (!parent) throw historyError(`a migration was deleted in the middle of the history. Migration ${file.name} follows the snapshot ${parentId}, and no migration in the folder has this snapshot.`, `Restore the missing migration from git. If that is not possible, delete ${file.name} and every later migration, run drizzle-kit up, and generate them again.`, {
				snapshot: file.path,
				parentId
			});
			if (!sortsAfter(file.folder, parent.folder)) throw moves ? journalOrderError(file, parent) : folderOrderError(file, parent);
		}
		const [first, second] = files.filter((it) => it.snapshot.prevIds.every((id) => !id || id === "00000000-0000-0000-0000-000000000000"));
		if (second) throw historyError(`the folder has two first migrations, ${first.name} and ${second.name}, and a folder must have one.`, "Delete one of the two migrations together with every migration that follows it, run drizzle-kit up again, and then run drizzle-kit generate.", {
			snapshot: second.path,
			baseSnapshot: first.path
		});
		let v9;
		try {
			v9 = await upToV9(files);
		} catch (e) {
			if (e instanceof DrizzleCliError) throw e;
			if (e instanceof UnsupportedMergeError) {
				const snapshot = files.find((it) => it.folder === e.folder).path;
				throw historyError(e.message, `Snapshot format 9 does not support a merge of such branches. Delete the merge migration ${e.folder}, every later migration, and the migrations of one of its branches after the fork point. After that, run drizzle-kit up again, and then run drizzle-kit generate. A database that ran a deleted migration must be reset.`, { snapshot });
			}
			if (e instanceof DuplicateEntityError) throw historyError(`a snapshot lists two rows of ${e.entityType} with the key ${e.key}.`, "Postgres does not allow two such entities with one name, so the SQL of this folder cannot run. Give them different names in the schema, delete the migrations folder and generate the migrations again.");
			throw historyError(e.message, reportIssueHint);
		}
		let v10;
		try {
			v10 = upToV10(v9);
		} catch (e) {
			throw historyError(e.message, reportIssueHint);
		}
		const snapshotTexts = v10.map((it) => JSON.stringify(it, null, 2));
		const written = snapshotTexts.map((it) => JSON.parse(it));
		const byId = new Map(written.map((it) => [it.id, it]));
		for (const [idx, { path, folder, name, snapshot, status }] of files.entries()) {
			if (status === "valid") continue;
			const { errors } = snapshotValidator.parse(written[idx]);
			if (errors) throw conversionError(name, `the new snapshot is not valid (${errors.join("; ")})`, reportIssueHint, {
				kind: "invalid_snapshot",
				snapshot: path
			});
			if (snapshot.version === "8") {
				const state = reconstruct(byId, snapshot.id);
				const entity = stateDifference(fromEntities(withStateKeyNames(snapshot.ddl, state)), state);
				if (entity !== void 0) throw conversionError(name, `its reconstructed state differs from the format 8 state at ${entity}`, reportIssueHint, {
					kind: "state_mismatch",
					snapshot: path,
					entity
				});
			}
			converted.push({
				path: join(out, folder, "snapshot.json"),
				text: snapshotTexts[idx]
			});
		}
	}
	if (moves) applyFoldersV3(out, moves);
	for (const { path, text } of converted) {
		writeFileSync(path, text);
		if (outputFormat() === "text") console.log(`[${chalk.green("✓")}] ${path}`);
	}
	if (outputFormat() === "text") console.log("Everything's fine 🐶🔥");
	return converted.map((it) => it.path);
};
//#endregion
//#region src/cli/commands/up-singlestore.ts
const upSinglestoreHandler = (out) => {
	migrateToFoldersV3(out);
	const { snapshots } = prepareOutFolder(out);
	const report = validateWithReport(snapshots, "singlestore");
	const upgraded = [];
	report.nonLatest.map((it) => ({
		path: it,
		raw: report.rawMap[it]
	})).forEach((it) => {
		const path = it.path;
		const snapshot = upToV2(it.raw);
		if (outputFormat() === "text") console.log(`[${chalk.green("✓")}] ${path}`);
		writeFileSync(path, JSON.stringify(snapshot, null, 2));
		upgraded.push(path);
	});
	if (outputFormat() === "text") console.log("Everything's fine 🐶🔥");
	return upgraded;
};
const upToV2 = (it) => {
	const json = it;
	const ddl = createDDL();
	for (const table of Object.values(json.tables)) {
		ddl.tables.push({ name: table.name });
		for (const column of Object.values(table.columns)) {
			let def = typeof column.default === "undefined" ? null : String(column.default);
			if (def !== null) {
				if (column.type.startsWith("decimal")) def = `(${trimChar(def, "'")})`;
				if (column.type.startsWith("binary")) {
					const trimmed = trimChar(def, "'");
					if (trimmed !== def) def = Binary.defaultFromDrizzle(trimmed);
				}
				if (column.type.startsWith("varbinary")) {
					const trimmed = trimChar(def, "'");
					if (trimmed !== def) def = Varbinary.defaultFromDrizzle(trimmed);
				}
			}
			ddl.columns.push({
				table: table.name,
				name: column.name,
				type: column.type,
				notNull: column.notNull,
				default: def,
				autoIncrement: column.autoincrement ?? false,
				onUpdateNow: column.onUpdate ?? false,
				generated: column.generated,
				charSet: null,
				collation: null,
				onUpdateNowFsp: null
			});
		}
	}
	for (const table of Object.values(json.tables)) {
		for (const index of Object.values(table.indexes)) {
			const columns = index.columns.map((x) => {
				const nameToCheck = trimChar(x, "`");
				return {
					value: x,
					isExpression: !!!ddl.columns.one({
						table: table.name,
						name: nameToCheck
					})
				};
			});
			ddl.indexes.push({
				table: table.name,
				name: index.name,
				columns,
				algorithm: index.algorithm ?? null,
				isUnique: index.isUnique,
				lock: index.lock ?? null,
				using: index.using ?? null,
				nameExplicit: true
			});
		}
		for (const unique of Object.values(table.uniqueConstraints)) {
			const columns = unique.columns.map((x) => {
				const nameToCheck = trimChar(x, "`");
				return {
					value: x,
					isExpression: !!!ddl.columns.one({
						table: table.name,
						name: nameToCheck
					})
				};
			});
			let nameImplicit = `${table.name}_${unique.columns.join("_")}_unique` === unique.name || `${table.name}_${unique.columns.join("_")}` === unique.name;
			ddl.indexes.push({
				table: table.name,
				name: unique.name,
				columns,
				algorithm: null,
				isUnique: true,
				lock: null,
				using: null,
				nameExplicit: !nameImplicit
			});
		}
		for (const pk of Object.values(table.compositePrimaryKeys)) ddl.pks.push({
			table: table.name,
			name: "PRIMARY",
			columns: pk.columns
		});
	}
	return {
		version: "2",
		id: json.id,
		prevIds: [json.prevId],
		dialect: "singlestore",
		ddl: ddl.entities.list(),
		renames: []
	};
};
//#endregion
//#region src/cli/missing-hints-report.ts
const entityDisplay = (entity) => entity.join(".");
const jsonArray = (segments) => `[${segments.map((s) => JSON.stringify(s)).join(", ")}]`;
const entityToJsonArray = (entity) => jsonArray(entity);
const fromPlaceholder = (entity) => {
	const labels = entity.map((_, idx) => {
		if (entity.length === 1) return "<old_name>";
		if (entity.length === 2) return idx === 0 ? "<schema>" : "<old_name>";
		if (entity.length === 3) {
			if (idx === 0) return "<schema>";
			if (idx === 1) return "<table>";
			return "<old_name>";
		}
		if (idx === entity.length - 1) return "<old_name>";
		return `<segment_${idx + 1}>`;
	});
	return jsonArray(labels);
};
const renderRenameOrCreate = (index, item) => {
	return [
		`${index}. Rename or create  ${chalk.gray("—")}  ${humanizeKind(item.kind)}  ${chalk.bold.cyan(entityDisplay(item.entity))}`,
		"   Add to --hints:",
		`     { "type": "rename", "kind": "${item.kind}", "from": ${fromPlaceholder(item.entity)}, "to": ${entityToJsonArray(item.entity)} }`,
		"     OR",
		`     { "type": "create", "kind": "${item.kind}", "entity": ${entityToJsonArray(item.entity)} }`
	];
};
const confirmReasonProse = (item) => {
	switch (item.reason) {
		case "non_empty": return `non-empty ${humanizeKind(item.kind)}`;
		case "table_recreate": return "confirming wipes all rows and recreates the table";
		case "type_change": return `type change from ${item.reason_details.from} to ${item.reason_details.to}`;
	}
};
const renderConfirmDataLoss = (index, item) => {
	return [
		`${index}. Confirm data loss  ${chalk.gray("—")}  ${humanizeKind(item.kind)}  ${chalk.bold.cyan(entityDisplay(item.entity))}  ${chalk.gray(confirmReasonProse(item))}`,
		"   Add to --hints:",
		`     { "type": "confirm_data_loss", "kind": "${item.kind}", "entity": ${entityToJsonArray(item.entity)} }`
	];
};
const formatMissingHintsText = (env) => {
	const renameOrCreate = env.unresolved.filter((item) => item.type === "rename_or_create");
	const confirmDataLoss = env.unresolved.filter((item) => item.type === "confirm_data_loss");
	const lines = [chalk.yellow.bold(`missing_hints: ${env.unresolved.length} unresolved decisions`)];
	let index = 1;
	const itemBlocks = [];
	for (const item of renameOrCreate) {
		itemBlocks.push(renderRenameOrCreate(index, item));
		index += 1;
	}
	for (const item of confirmDataLoss) {
		itemBlocks.push(renderConfirmDataLoss(index, item));
		index += 1;
	}
	for (const block of itemBlocks) {
		lines.push("");
		lines.push(...block);
	}
	lines.push("");
	lines.push(chalk.gray(`Re-run with --hints '<json-array>'. Exit code 2.`));
	return lines.join("\n") + "\n";
};
//#endregion
//#region src/cli/schema.ts
const isTypedCliError = (e) => e instanceof Error && typeof e.code === "string" && typeof e.humanMessage === "string";
const statusToExitCode = (status) => {
	switch (status) {
		case "ok": return 0;
		case "no_changes": return 0;
		case "missing_hints": return 2;
		case "error": return 1;
		default: assertUnreachable(status);
	}
};
const prepareGenerate = async (opts) => {
	const output = opts.output ?? outputFormat();
	const interactive = output === "text" && !!process.stdin.isTTY;
	setCliContext({
		output,
		interactive
	});
	const from = assertCollisions("generate", opts, [
		"name",
		"custom",
		"ignoreConflicts",
		"fixConflicts",
		"explain",
		"output",
		"hints",
		"hintsFile"
	], [
		"driver",
		"breakpoints",
		"schema",
		"out",
		"dialect"
	]);
	if (opts.explain && opts.custom) throw new UnsupportedCommandCliError("generate", "--explain cannot be used with --custom. --explain prints the planned SQL and writes nothing, and --custom writes an empty migration that has no SQL. Run the command with only one of them.", {
		option: "explain",
		conflictsWith: "custom"
	});
	return prepareGenerateConfig(opts, from);
};
const runGenerate = async (config) => {
	await assertOrmCoreVersion();
	await assertPackages("drizzle-orm");
	assertV3OutFolder(config.out);
	const dialect = config.dialect;
	assertConflictOptions("generate", dialect, config);
	if (dialect === "postgresql") {
		const { handle } = await import("./generate-postgres-DBJxvNqr.js");
		return await handle(config);
	}
	const checkResult = await checkHandler(config.out, dialect, config.ignoreConflicts);
	if (dialect === "mysql") {
		const { handle } = await import("./generate-mysql-DLgwYVi5.js");
		return await handle(config, checkResult);
	} else if (dialect === "sqlite") {
		const { handle } = await import("./generate-sqlite-B_RJzKHb.js");
		return await handle(config, checkResult);
	} else if (dialect === "turso") {
		const { handle } = await import("./generate-libsql-B6ffEVbn.js");
		return await handle(config, checkResult);
	} else if (dialect === "singlestore") {
		const { handle } = await import("./generate-singlestore-k4Oigqg6.js");
		return await handle(config);
	} else if (dialect === "mssql") {
		const { handle } = await import("./generate-mssql-DEh1EzEJ.js");
		return await handle(config);
	} else if (dialect === "cockroach") {
		const { handle } = await import("./generate-cockroach-Cn2Sqto7.js");
		return await handle(config);
	} else if (dialect === "duckdb") throw new UnsupportedCommandCliError("generate", "You can't use 'generate' command with DuckDb dialect", { dialect: "DuckDb" });
	assertUnreachable(dialect);
};
const preparePush = async (opts) => {
	const output = opts.output ?? outputFormat();
	const interactive = output === "text" && !!process.stdin.isTTY;
	setCliContext({
		output,
		interactive
	});
	const from = assertCollisions("push", opts, [
		"force",
		"verbose",
		"strict",
		"explain",
		"output",
		"hints",
		"hintsFile"
	], [
		"schema",
		"dialect",
		"driver",
		"url",
		"host",
		"port",
		"user",
		"password",
		"database",
		"ssl",
		"authToken",
		"schemaFilter",
		"extensionsFilters",
		"tablesFilter",
		"tlsSecurity"
	]);
	if (typeof opts.strict !== "undefined") throw new UnsupportedCommandCliError("push", withStyle.fullWarning("⚠️ Deprecated: Do not use 'strict' flag. Use 'explain' instead"), { option: "strict" });
	return preparePushConfig(opts, from);
};
const runPush = async (config) => {
	await assertPackages("drizzle-orm");
	await assertOrmCoreVersion();
	const { dialect, verbose, credentials, force, filters, explain, migrations, filenames, hints } = config;
	if (dialect === "mysql") {
		const { handle } = await import("./push-mysql-DHtUf-_F.js");
		return await handle(filenames, credentials, verbose, force, filters, explain, migrations, hints);
	} else if (dialect === "postgresql") {
		if ("driver" in credentials) {
			const { driver } = credentials;
			if (driver === "aws-data-api") {
				if (!await ormVersionGt("0.30.10")) throw new OrmDriverVersionCliError("aws-data-api", "0.30.10", "To use 'aws-data-api' driver - please update drizzle-orm to the latest version");
			} else if (driver === "pglite") {
				if (!await ormVersionGt("0.30.6")) throw new OrmDriverVersionCliError("pglite", "0.30.6", "To use 'pglite' driver - please update drizzle-orm to the latest version");
			} else if (driver === "dsql") {
				if (!await ormVersionGt("1.0.0-rc.5")) throw new OrmDriverVersionCliError("dsql", "1.0.0-rc.5", "To use 'dsql' driver - please update drizzle-orm to the >=1.0.0-rc.5 version");
			} else assertUnreachable(driver);
		}
		const { SchemaSource } = await import("./drizzle-CxRKFwo7.js").then((n) => n.t);
		const { handle } = await import("./push-postgres-CC48EDgb.js");
		return await handle(SchemaSource.fromFilenames(filenames), verbose, credentials, filters, force, explain, migrations, hints);
	} else if (dialect === "sqlite" || dialect === "turso") {
		const { connectToSQLite, connectToTursoRemote: connectToLibSQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		const db = dialect === "sqlite" ? await connectToSQLite(credentials) : await connectToLibSQL(credentials);
		const { SchemaSource } = await import("./drizzle-BhvJ-tDD.js").then((n) => n.t);
		const { handle: sqlitePush } = await import("./push-sqlite-xmLzKuOw.js");
		return await sqlitePush(db, SchemaSource.fromFilenames(filenames), verbose, credentials, filters, force, explain, migrations, dialect === "turso" ? "turso" : "sqlite", hints);
	} else if (dialect === "singlestore") {
		const { handle } = await import("./push-singlestore-DwlAKfZu.js");
		return await handle(filenames, credentials, filters, verbose, force, explain, migrations, hints);
	} else if (dialect === "cockroach") {
		const { handle } = await import("./push-cockroach-CkYfI_I7.js");
		return await handle(filenames, verbose, credentials, filters, force, explain, migrations, hints);
	} else if (dialect === "mssql") {
		const { handle } = await import("./push-mssql-D8MSZt9J.js");
		return await handle(filenames, verbose, credentials, filters, force, explain, migrations, hints);
	}
	assertUnreachable(dialect);
};
const optionDialect = string("dialect").enum(...dialects).desc(`Database dialect: 'postgresql', 'mysql', 'sqlite', 'turso', 'singlestore', 'duckdb' or 'mssql'`);
const optionOut = string().desc("Output folder, 'drizzle' by default");
const optionConfig = string().desc("Path to drizzle config file");
const optionBreakpoints = boolean().desc(`Prepare SQL statements with breakpoints`);
const optionDriver = string().enum(...drivers).desc("Database driver");
const optionIgnoreConflicts = boolean("ignore-conflicts").desc("Skip the conflict checks (not for postgresql)");
const optionHints = string().desc("Inline JSON array of hints");
const optionHintsFile = string("hints-file").desc("Path to a JSON file containing a hints array");
const optionOutput = string("output").enum("text", "json").desc("Output format").default("text");
const generate = command({
	name: "generate",
	options: {
		config: optionConfig,
		dialect: optionDialect,
		driver: optionDriver,
		schema: string().desc("Path to a schema file or folder"),
		out: optionOut,
		name: string().desc("Migration file name"),
		breakpoints: optionBreakpoints,
		custom: boolean().desc("Prepare empty migration file for custom SQL").default(false),
		ignoreConflicts: optionIgnoreConflicts,
		fixConflicts: boolean("fix-conflicts").desc("Delete the conflicting migrations and their children, then generate one new migration (postgresql only)"),
		explain: boolean().desc("Print the planned SQL changes (dry run)").default(false),
		output: optionOutput,
		hints: optionHints,
		hintsFile: optionHintsFile
	},
	transform: prepareGenerate,
	handler: async (cfg) => {
		const env = await runGenerate(cfg);
		if (outputFormat() === "json") process.stdout.write(JSON.stringify(env) + "\n");
		else if (env.status === "missing_hints") process.stdout.write(formatMissingHintsText(env));
		process.exit(statusToExitCode(env.status));
	}
});
const migrate = command({
	name: "migrate",
	options: {
		config: optionConfig,
		ignoreConflicts: optionIgnoreConflicts
	},
	transform: async (opts) => {
		return {
			...await prepareMigrateConfig(opts.config),
			...opts.ignoreConflicts !== void 0 && { ignoreConflicts: opts.ignoreConflicts }
		};
	},
	handler: async (opts) => {
		await assertOrmCoreVersion();
		await assertPackages("drizzle-orm");
		assertV3OutFolder(opts.out);
		const { dialect, schema, table, out, credentials, ignoreConflicts } = opts;
		assertConflictOptions("migrate", dialect, { ignoreConflicts });
		await checkHandler(out, dialect, ignoreConflicts);
		if (dialect === "postgresql") {
			if ("driver" in credentials) {
				const { driver } = credentials;
				if (driver === "aws-data-api") {
					if (!await ormVersionGt("0.30.10")) {
						console.log("To use 'aws-data-api' driver - please update drizzle-orm to the latest version");
						process.exit(1);
					}
				} else if (driver === "pglite") {
					if (!await ormVersionGt("0.30.6")) {
						console.log("To use 'pglite' driver - please update drizzle-orm to the latest version");
						process.exit(1);
					}
				} else if (driver === "dsql") {
					if (!await ormVersionGt("1.0.0-rc.5")) {
						console.log("To use 'dsql' driver - please update drizzle-orm to the >=1.0.0-rc.5 version");
						process.exit(1);
					}
				} else assertUnreachable(driver);
			}
			const { preparePostgresDB } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const { migrate } = await preparePostgresDB(credentials);
			await (0, import_hanji.renderWithTask)(new MigrateProgress(), migrate({
				migrationsFolder: out,
				migrationsTable: table,
				migrationsSchema: schema
			}));
		} else if (dialect === "mysql") {
			const { connectToMySQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const { migrate } = await connectToMySQL(credentials);
			await (0, import_hanji.renderWithTask)(new MigrateProgress(), migrate({
				migrationsFolder: out,
				migrationsTable: table,
				migrationsSchema: schema
			}));
		} else if (dialect === "singlestore") {
			const { connectToSingleStore } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const { migrate } = await connectToSingleStore(credentials);
			await (0, import_hanji.renderWithTask)(new MigrateProgress(), migrate({
				migrationsFolder: out,
				migrationsTable: table,
				migrationsSchema: schema
			}));
		} else if (dialect === "sqlite") {
			const { connectToSQLite } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const { migrate } = await connectToSQLite(credentials);
			await (0, import_hanji.renderWithTask)(new MigrateProgress(), migrate({
				migrationsFolder: opts.out,
				migrationsTable: table,
				migrationsSchema: schema
			}));
		} else if (dialect === "turso") {
			const { connectToTursoRemote: connectToLibSQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const { migrate } = await connectToLibSQL(credentials);
			await (0, import_hanji.renderWithTask)(new MigrateProgress(), migrate({
				migrationsFolder: opts.out,
				migrationsTable: table,
				migrationsSchema: schema
			}));
		} else if (dialect === "cockroach") {
			const { prepareCockroach } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const { migrate } = await prepareCockroach(credentials);
			await (0, import_hanji.renderWithTask)(new MigrateProgress(), migrate({
				migrationsFolder: out,
				migrationsTable: table,
				migrationsSchema: schema
			}));
		} else if (dialect === "mssql") {
			const { connectToMsSQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const { migrate } = await connectToMsSQL(credentials);
			await (0, import_hanji.renderWithTask)(new MigrateProgress(), migrate({
				migrationsFolder: out,
				migrationsTable: table,
				migrationsSchema: schema
			}));
		} else assertUnreachable(dialect);
	}
});
const optionsFilters = {
	tablesFilter: string().desc("Table name filters"),
	schemaFilter: string().desc("Schema name filter"),
	extensionsFilters: string().desc("`Database extensions internal database filters")
};
const optionsDatabaseCredentials = {
	url: string().desc("Database connection URL"),
	host: string().desc("Database host"),
	port: string().desc("Database port"),
	user: string().desc("Database user"),
	password: string().desc("Database password"),
	database: string().desc("Database name"),
	ssl: string().desc("ssl mode"),
	authToken: string("auth-token").desc("Database auth token [Turso]"),
	tlsSecurity: string("tlsSecurity").desc("tls security mode"),
	driver: optionDriver
};
const push = command({
	name: "push",
	options: {
		config: optionConfig,
		dialect: optionDialect,
		schema: string().desc("Path to a schema file or folder"),
		...optionsFilters,
		...optionsDatabaseCredentials,
		verbose: boolean().desc("Print all statements for each push").default(false),
		strict: boolean().desc("Always ask for confirmation"),
		force: boolean().desc("Auto-approve all data loss statements. Note: Data loss statements may truncate your tables and data").default(false),
		output: optionOutput,
		explain: boolean().desc("Print the planned SQL changes (dry run)").default(false),
		hints: optionHints,
		hintsFile: optionHintsFile
	},
	transform: preparePush,
	handler: async (cfg) => {
		const env = await runPush(cfg);
		if (outputFormat() === "json") process.stdout.write(JSON.stringify(env) + "\n");
		else if (env.status === "missing_hints") process.stdout.write(formatMissingHintsText(env));
		process.exit(statusToExitCode(env.status));
	}
});
const checkOptions = {
	config: optionConfig,
	dialect: optionDialect,
	out: optionOut,
	schema: string().desc("Path to a schema file or folder"),
	ignoreConflicts: optionIgnoreConflicts,
	output: optionOutput
};
const prepareCheck = async (opts) => {
	const output = opts.output ?? outputFormat();
	const interactive = output === "text" && !!process.stdin.isTTY;
	setCliContext({
		output,
		interactive
	});
	const from = assertCollisions("check", opts, ["ignoreConflicts", "output"], [
		"dialect",
		"out",
		"schema"
	]);
	return {
		...await prepareCheckParams(opts, from),
		ignoreConflicts: opts.ignoreConflicts,
		output
	};
};
const runCheck = async (config) => {
	await assertOrmCoreVersion();
	assertV3OutFolder(config.out);
	const { out, dialect, schema, ignoreConflicts } = config;
	assertConflictOptions("check", dialect, { ignoreConflicts });
	let warnings = [];
	if (dialect === "postgresql") {
		const stored = readFolder(out);
		const { report, fix } = await checkSnapshots(stored.files, dialect);
		if (fix) throw conflictError(report, fix);
		if (schema) {
			const { schemaWarnings } = await import("./check-postgres-DtUsX44E.js");
			const { SchemaSource } = await import("./drizzle-CxRKFwo7.js").then((n) => n.t);
			warnings = await schemaWarnings(stored, { load: async () => SchemaSource.fromFilenames(prepareFilenames(schema)).load() });
		}
	} else await checkHandler(out, dialect, ignoreConflicts);
	return {
		status: "ok",
		dialect,
		...warnings.length > 0 && { warnings }
	};
};
const check = command({
	name: "check",
	options: checkOptions,
	transform: prepareCheck,
	handler: async (cfg) => {
		const env = await runCheck(cfg);
		if (outputFormat() === "json") process.stdout.write(JSON.stringify(env) + "\n");
		else if (env.warnings) console.log(env.warnings.map((it) => withStyle.fullWarning(it.message)).join("\n"));
		else console.log("Everything's fine 🐶🔥");
		process.exit(statusToExitCode(env.status));
	}
});
const upOptions = {
	config: optionConfig,
	dialect: optionDialect,
	out: optionOut,
	output: optionOutput
};
const prepareUp = async (opts) => {
	const output = opts.output ?? outputFormat();
	const interactive = output === "text" && !!process.stdin.isTTY;
	setCliContext({
		output,
		interactive
	});
	const from = assertCollisions("up", opts, ["output"], ["dialect", "out"]);
	const { out, dialect } = await prepareCheckParams(opts, from);
	return {
		out,
		dialect,
		output
	};
};
const runUp = async (config) => {
	await assertOrmCoreVersion();
	await assertPackages("drizzle-orm");
	const { out, dialect } = config;
	let upgraded;
	if (dialect === "postgresql") upgraded = await upPgHandler(out);
	else if (dialect === "mysql") upgraded = upMysqlHandler(out);
	else if (dialect === "sqlite" || dialect === "turso") upgraded = upSqliteHandler(out);
	else if (dialect === "singlestore") upgraded = upSinglestoreHandler(out);
	else if (dialect === "cockroach") upgraded = upCockroachHandler(out);
	else if (dialect === "mssql") upgraded = upMssqlHandler(out);
	else if (dialect === "duckdb") throw new UnsupportedCommandDialectCliError("up", "duckdb");
	else assertUnreachable(dialect);
	return {
		status: "ok",
		dialect,
		upgraded
	};
};
const up = command({
	name: "up",
	options: upOptions,
	transform: prepareUp,
	handler: async (cfg) => {
		const env = await runUp(cfg);
		if (outputFormat() === "json") process.stdout.write(JSON.stringify(env) + "\n");
		process.exit(statusToExitCode(env.status));
	}
});
const pullOptions = {
	config: optionConfig,
	dialect: optionDialect,
	out: optionOut,
	breakpoints: optionBreakpoints,
	casing: string("introspect-casing").enum("camel", "preserve"),
	init: boolean("init").desc("Create migration metadata for pulled schema in database"),
	...optionsFilters,
	...optionsDatabaseCredentials,
	output: optionOutput
};
const preparePull = async (opts) => {
	const output = opts.output ?? outputFormat();
	const interactive = output === "text" && !!process.stdin.isTTY;
	setCliContext({
		output,
		interactive
	});
	const from = assertCollisions("introspect", opts, ["init", "output"], [
		"dialect",
		"driver",
		"out",
		"url",
		"host",
		"port",
		"user",
		"password",
		"database",
		"ssl",
		"authToken",
		"casing",
		"breakpoints",
		"tablesFilter",
		"schemaFilter",
		"extensionsFilters",
		"tlsSecurity"
	]);
	return {
		...await preparePullConfig(opts, from),
		output
	};
};
const runPull = async (config) => {
	await assertPackages("drizzle-orm");
	await assertOrmCoreVersion();
	const { dialect, credentials, out, casing, breakpoints, filters, init, migrations } = config;
	mkdirSync(out, { recursive: true });
	let migrate;
	let driverError;
	let manifest;
	if (dialect === "postgresql") {
		if ("driver" in credentials) {
			const { driver } = credentials;
			if (driver === "aws-data-api") {
				if (!await ormVersionGt("0.30.10")) throw new OrmDriverVersionCliError("aws-data-api", "0.30.10", "To use 'aws-data-api' driver - please update drizzle-orm to the latest version");
			} else if (driver === "pglite") {
				if (!await ormVersionGt("0.30.6")) throw new OrmDriverVersionCliError("pglite", "0.30.6", "To use 'pglite' driver - please update drizzle-orm to the latest version");
			} else if (driver === "dsql") {
				if (!await ormVersionGt("1.0.0-rc.5")) throw new OrmDriverVersionCliError("dsql", "1.0.0-rc.5", "To use 'dsql' driver - please update drizzle-orm to the >=1.0.0-rc.5 version");
			} else assertUnreachable(driver);
		}
		try {
			const { preparePostgresDB } = await import("./connections-DYgYFefG.js").then((n) => n.n);
			const db = await preparePostgresDB(credentials);
			migrate = db.migrate;
			driverError = {
				database: "postgresql",
				packages: [
					"pg",
					"postgres",
					"bun",
					"@neondatabase/serverless",
					"@vercel/postgres",
					"drizzle-orm"
				],
				message: "Failed to connect to or introspect the Postgres database"
			};
			const { handle: introspectPostgres } = await import("./pull-postgres-BtWh79gn.js");
			manifest = await introspectPostgres(casing, out, breakpoints, credentials, filters, migrations, init, db);
		} catch (e) {
			if (isTypedCliError(e)) throw e;
			throw new DatabaseDriverCliError("postgresql", [
				"pg",
				"postgres",
				"bun",
				"@neondatabase/serverless",
				"@vercel/postgres",
				"drizzle-orm"
			], "Failed to connect to or introspect the Postgres database", void 0, { cause: e });
		}
	} else if (dialect === "mysql") try {
		const { connectToMySQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		const db = await connectToMySQL(credentials);
		migrate = db.migrate;
		driverError = {
			database: "mysql",
			packages: [
				"mysql2",
				"bun",
				"@planetscale/database"
			],
			message: "Failed to connect to or introspect the MySQL database"
		};
		const { handle: introspectMysql } = await import("./pull-mysql-D6rm_dFw.js").then((n) => n.n);
		manifest = await introspectMysql(casing, out, breakpoints, credentials, filters, migrations, init, db);
	} catch (e) {
		if (isTypedCliError(e)) throw e;
		throw new DatabaseDriverCliError("mysql", [
			"mysql2",
			"bun",
			"@planetscale/database"
		], "Failed to connect to or introspect the MySQL database", void 0, { cause: e });
	}
	else if (dialect === "sqlite") try {
		const { connectToSQLite } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		const db = await connectToSQLite(credentials);
		migrate = db.migrate;
		driverError = {
			database: "sqlite",
			packages: [
				"better-sqlite3",
				"bun",
				"@libsql/client",
				"@tursodatabase/database",
				"node:sqlite"
			],
			message: "Failed to connect to or introspect the SQLite database"
		};
		const { handle } = await import("./pull-sqlite-DUj97F4-.js");
		manifest = await handle(casing, out, breakpoints, credentials, filters, "sqlite", migrations, init, db);
	} catch (e) {
		if (isTypedCliError(e)) throw e;
		throw new DatabaseDriverCliError("sqlite", [
			"better-sqlite3",
			"bun",
			"@libsql/client",
			"@tursodatabase/database",
			"node:sqlite"
		], "Failed to connect to or introspect the SQLite database", void 0, { cause: e });
	}
	else if (dialect === "turso") try {
		const { connectToTursoRemote: connectToLibSQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		const db = await connectToLibSQL(credentials);
		migrate = db.migrate;
		driverError = {
			database: "turso",
			packages: [
				"@libsql/client",
				"@tursodatabase/database",
				"@tursodatabase/serverless"
			],
			message: "Failed to connect to or introspect the Turso database"
		};
		const { handle } = await import("./pull-libsql-vK4WVfMC.js");
		manifest = await handle(casing, out, breakpoints, credentials, filters, "libsql", migrations, init, db);
	} catch (e) {
		if (isTypedCliError(e)) throw e;
		throw new DatabaseDriverCliError("turso", [
			"@libsql/client",
			"@tursodatabase/database",
			"@tursodatabase/serverless"
		], "Failed to connect to or introspect the Turso database", void 0, { cause: e });
	}
	else if (dialect === "singlestore") try {
		const { connectToSingleStore } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		const db = await connectToSingleStore(credentials);
		migrate = db.migrate;
		driverError = {
			database: "singlestore",
			packages: ["mysql2"],
			message: "Failed to connect to or introspect the SingleStore database"
		};
		const { handle } = await import("./pull-singlestore-D4BXAnHN.js");
		manifest = await handle(casing, out, breakpoints, credentials, filters, migrations, init, db);
	} catch (e) {
		if (isTypedCliError(e)) throw e;
		throw new DatabaseDriverCliError("singlestore", ["mysql2"], "Failed to connect to or introspect the SingleStore database", void 0, { cause: e });
	}
	else if (dialect === "mssql") try {
		const { connectToMsSQL } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		const db = await connectToMsSQL(credentials);
		migrate = db.migrate;
		driverError = {
			database: "mssql",
			packages: ["mssql"],
			message: "Failed to connect to or introspect the MsSQL database"
		};
		const { handle } = await import("./pull-mssql-DXRFa2eD.js");
		manifest = await handle(casing, out, breakpoints, credentials, filters, migrations, init, db);
	} catch (e) {
		if (isTypedCliError(e)) throw e;
		throw new DatabaseDriverCliError("mssql", ["mssql"], "Failed to connect to or introspect the MsSQL database", void 0, { cause: e });
	}
	else if (dialect === "cockroach") try {
		const { prepareCockroach } = await import("./connections-DYgYFefG.js").then((n) => n.n);
		const db = await prepareCockroach(credentials);
		migrate = db.migrate;
		driverError = {
			database: "cockroach",
			packages: ["pg"],
			message: "Failed to connect to or introspect the Cockroach database"
		};
		const { handle } = await import("./pull-cockroach-BT2sX6td.js");
		manifest = await handle(casing, out, breakpoints, credentials, filters, migrations, init, db);
	} catch (e) {
		if (isTypedCliError(e)) throw e;
		throw new DatabaseDriverCliError("cockroach", ["pg"], "Failed to connect to or introspect the Cockroach database", void 0, { cause: e });
	}
	else assertUnreachable(dialect);
	if (init) {
		if (outputFormat() === "text") {
			console.log();
			console.log(grey("Applying migration metadata to the database"));
		}
		const migrateInput = {
			migrationsFolder: out,
			migrationsTable: migrations.table,
			migrationsSchema: migrations.schema,
			init: true
		};
		let error;
		try {
			error = await migrate(migrateInput);
		} catch (e) {
			if (isTypedCliError(e)) throw e;
			throw new DatabaseDriverCliError(driverError.database, driverError.packages, driverError.message, void 0, { cause: e });
		}
		if (error) {
			if (error.exitCode === "localMigrations") throw new CommandOutputCliError("pull", "--init can't be used with existing migrations");
			if (error.exitCode === "databaseMigrations") throw new CommandOutputCliError("pull", "--init can't be used when database already has migrations set");
		}
	}
	return {
		status: "ok",
		dialect,
		...manifest
	};
};
const pull = command({
	name: "pull",
	aliases: ["introspect"],
	options: pullOptions,
	transform: preparePull,
	handler: async (cfg) => {
		const env = await runPull(cfg);
		if (outputFormat() === "json") process.stdout.write(JSON.stringify(env) + "\n");
		process.exit(statusToExitCode(env.status));
	}
});
const studio = command({
	name: "studio",
	options: {
		config: optionConfig,
		port: number().desc("Custom port for drizzle studio [default=4983]"),
		host: string().desc("Custom host for drizzle studio [default=0.0.0.0]"),
		verbose: boolean().default(false).desc("Print all stataments that are executed by Studio")
	},
	transform: async (opts) => {
		return await prepareStudioConfig(opts);
	},
	handler: async (opts) => {
		await assertOrmCoreVersion();
		await assertPackages("drizzle-orm");
		assertStudioNodeVersion();
		const { credentials, dialect, host, port, schema: schemaPath } = opts;
		const { drizzleForPostgres, preparePgSchema, prepareMySqlSchema, drizzleForMySQL, prepareSQLiteSchema, drizzleForSQLite, prepareSingleStoreSchema, drizzleForSingleStore, drizzleForLibSQL, drizzleForDuckDb } = await import("./studio-B96uTH8v.js");
		let setup;
		if (dialect === "postgresql") {
			if ("driver" in credentials) {
				const { driver } = credentials;
				if (driver === "aws-data-api") {
					if (!await ormVersionGt("0.30.10")) {
						console.log("To use 'aws-data-api' driver - please update drizzle-orm to the latest version");
						process.exit(1);
					}
				} else if (driver === "pglite") {
					if (!await ormVersionGt("0.30.6")) {
						console.log("To use 'pglite' driver - please update drizzle-orm to the latest version");
						process.exit(1);
					}
				} else if (driver === "dsql") {
					if (!await ormVersionGt("1.0.0-rc.5")) {
						console.log("To use 'dsql' driver - please update drizzle-orm to the >=1.0.0-rc.5 version");
						process.exit(1);
					}
				} else assertUnreachable(driver);
			}
			const { schema, relations, files } = schemaPath ? await preparePgSchema(schemaPath) : {
				schema: {},
				relations: {},
				files: []
			};
			setup = await drizzleForPostgres(credentials, schema, relations, files);
		} else if (dialect === "mysql") {
			const { schema, relations, files } = schemaPath ? await prepareMySqlSchema(schemaPath) : {
				schema: {},
				relations: {},
				files: []
			};
			setup = await drizzleForMySQL(credentials, schema, relations, files);
		} else if (dialect === "sqlite") {
			const { schema, relations, files } = schemaPath ? await prepareSQLiteSchema(schemaPath) : {
				schema: {},
				relations: {},
				files: []
			};
			setup = await drizzleForSQLite(credentials, schema, relations, files);
		} else if (dialect === "turso") {
			const { schema, relations, files } = schemaPath ? await prepareSQLiteSchema(schemaPath) : {
				schema: {},
				relations: {},
				files: []
			};
			setup = await drizzleForLibSQL(credentials, schema, relations, files);
		} else if (dialect === "singlestore") {
			const { schema, relations, files } = schemaPath ? await prepareSingleStoreSchema(schemaPath) : {
				schema: {},
				relations: {},
				files: []
			};
			setup = await drizzleForSingleStore(credentials, schema, relations, files);
		} else if (dialect === "duckdb") setup = await drizzleForDuckDb(credentials);
		else if (dialect === "cockroach") throw new Error(`You can't use 'studio' command with 'cockroach' dialect`);
		else assertUnreachable(dialect);
		const { prepareServer } = await import("./studio-B96uTH8v.js");
		const server = await prepareServer(setup);
		const { certs } = await import("./certs-D-M-mQVA.js");
		const { key, cert } = await certs() || {};
		server.start({
			host,
			port,
			key,
			cert,
			cb: (err, _address) => {
				if (err) console.error(err);
				else {
					const queryParams = {};
					if (port !== 4983) queryParams.port = port;
					if (host !== "127.0.0.1") queryParams.host = host;
					const queryString = Object.keys(queryParams).map((key) => {
						return `${key}=${queryParams[key]}`;
					}).join("&");
					console.log(`\nDrizzle Studio is up and running on ${chalk.blue(`https://local.drizzle.studio${queryString ? `?${queryString}` : ""}`)}`);
				}
			}
		});
	}
});
const exportOptions = {
	sql: boolean("sql").default(true).desc("Generate as sql"),
	config: optionConfig,
	dialect: optionDialect,
	schema: string().desc("Path to a schema file or folder"),
	output: optionOutput
};
const prepareExport = async (opts) => {
	const output = opts.output ?? outputFormat();
	const interactive = output === "text" && !!process.stdin.isTTY;
	setCliContext({
		output,
		interactive
	});
	const from = assertCollisions("export", opts, ["sql", "output"], ["dialect", "schema"]);
	return {
		...await prepareExportConfig(opts, from),
		output
	};
};
const runExport = async (config) => {
	await assertOrmCoreVersion();
	await assertPackages("drizzle-orm");
	const dialect = config.dialect;
	let statements;
	let warnings;
	if (dialect === "postgresql") {
		const { handleExport } = await import("./generate-postgres-DBJxvNqr.js");
		({statements, warnings} = await handleExport(config));
	} else if (dialect === "mysql") {
		const { handleExport } = await import("./generate-mysql-DLgwYVi5.js");
		({statements, warnings} = await handleExport(config));
	} else if (dialect === "sqlite") {
		const { handleExport } = await import("./generate-sqlite-B_RJzKHb.js");
		({statements, warnings} = await handleExport(config));
	} else if (dialect === "turso") {
		const { handleExport } = await import("./generate-libsql-B6ffEVbn.js");
		({statements, warnings} = await handleExport(config));
	} else if (dialect === "singlestore") {
		const { handleExport } = await import("./generate-singlestore-k4Oigqg6.js");
		({statements, warnings} = await handleExport(config));
	} else if (dialect === "mssql") {
		const { handleExport } = await import("./generate-mssql-DEh1EzEJ.js");
		({statements, warnings} = await handleExport(config));
	} else if (dialect === "cockroach") {
		const { handleExport } = await import("./generate-cockroach-Cn2Sqto7.js");
		({statements, warnings} = await handleExport(config));
	} else if (dialect === "duckdb") throw new UnsupportedCommandDialectCliError("export", "duckdb");
	else assertUnreachable(dialect);
	return {
		status: "ok",
		dialect,
		statements,
		warnings
	};
};
const exportRaw = command({
	name: "export",
	desc: "Generate diff between current state and empty state in specified formats: sql",
	options: exportOptions,
	transform: prepareExport,
	handler: async (cfg) => {
		const env = await runExport(cfg);
		if (outputFormat() === "json") process.stdout.write(JSON.stringify(env) + "\n");
		else {
			if (env.warnings.length > 0) console.log(env.warnings.join("\n\n"));
			console.log(env.statements.join("\n"));
		}
		process.exit(statusToExitCode(env.status));
	}
});
const detectInstaller = () => {
	const [name, version] = ((process.env.npm_config_user_agent ?? "").split(" ")[0] ?? "").split("/");
	if (name === "pnpm") return {
		cmd: "pnpm",
		args: ["dlx"]
	};
	if (name === "bun") return {
		cmd: "bunx",
		args: []
	};
	if (name === "yarn") {
		const major = Number.parseInt(version ?? "", 10);
		if (Number.isFinite(major) && major >= 2) return {
			cmd: "yarn",
			args: ["dlx"]
		};
		return {
			cmd: "npx",
			args: ["-y"]
		};
	}
	return {
		cmd: "npx",
		args: ["-y"]
	};
};
const supersededSkillsRemoveArgs = [
	"skills@latest",
	"remove",
	...[
		"drizzle-generate",
		"drizzle-push",
		"drizzle-pull",
		"drizzle-migrations",
		"drizzle-hints",
		"drizzle-output-modes",
		"drizzle-responses-and-errors"
	],
	"-y"
];
const isNoOpRemoveOutput = (output) => /no matching skills found/i.test(output);
const skillsVersion = command({
	name: "version",
	options: {},
	handler: () => {
		process.stdout.write(`15\n`);
	}
});
const mcp = command({
	name: "mcp",
	options: {},
	handler: async () => {
		const { startMcpServer } = await import("./server-SgS96PlY.js");
		await startMcpServer();
	}
});
const skills = command({
	name: "skills",
	options: {},
	subcommands: [skillsVersion],
	handler: async () => {
		const packageRoot = dirname$1(fileURLToPath(import.meta.resolve("drizzle-kit")));
		const skillsDir = resolve$1(packageRoot, "skills");
		if (!existsSync$1(skillsDir)) {
			process.stderr.write("Could not locate bundled skills directory.\n");
			process.exit(1);
		}
		const { cmd, args } = detectInstaller();
		process.stderr.write(`Installing via ${cmd}…\n`);
		const onWindows = process.platform === "win32";
		const skillsArg = onWindows ? `"${skillsDir}"` : skillsDir;
		const child = spawn(cmd, [
			...args,
			"skills@latest",
			"add",
			skillsArg
		], {
			stdio: "inherit",
			shell: onWindows
		});
		const exitCode = await new Promise((resolve) => {
			child.on("error", () => {
				process.stderr.write(`Failed to spawn ${cmd}. Make sure ${cmd} is installed and on PATH.\n`);
				resolve(1);
			});
			child.on("exit", (code, signal) => {
				resolve(signal ? 1 : code ?? 0);
			});
		});
		if (exitCode !== 0) process.exit(exitCode);
		const removal = spawnSync(cmd, [...args, ...supersededSkillsRemoveArgs], {
			stdio: [
				"ignore",
				"pipe",
				"pipe"
			],
			encoding: "utf8",
			shell: onWindows
		});
		const removeOutput = [removal.stdout, removal.stderr].join("");
		const removeExitCode = removal.status ?? 1;
		if (removeExitCode !== 0 || !isNoOpRemoveOutput(removeOutput)) {
			process.stderr.write("Removing superseded skills…\n");
			process.stderr.write(removeOutput);
		}
		if (removeExitCode !== 0) {
			const manualArgs = supersededSkillsRemoveArgs.slice(1).join(" ");
			process.stderr.write(`Could not automatically remove superseded skills. Run \`npx skills@latest ${manualArgs}\` manually.\n`);
		}
		process.exit(0);
	}
});
//#endregion
export { run as A, checkSnapshots as C, describeConflictFix as D, describeAppliedFix as E, command as O, up as S, applyConflictFix as T, runPull as _, migrate as a, skills as b, prepareGenerate as c, prepareUp as d, pull as f, runGenerate as g, runExport as h, mcp as i, getCommandNameWithParents as k, preparePull as l, runCheck as m, exportRaw as n, prepareCheck as o, push as p, generate as r, prepareExport as s, check as t, preparePush as u, runPush as v, conflictError as w, studio as x, runUp as y };
