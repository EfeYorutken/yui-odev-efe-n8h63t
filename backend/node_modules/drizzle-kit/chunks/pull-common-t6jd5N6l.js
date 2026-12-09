
import { i as __require, o as __toESM, t as __commonJSMin } from "./rolldown-runtime-JzxLWLgU.js";
import { O as typeFor, f as defaults, l as defaultNameForPK, o as defaultNameForFK, s as defaultNameForIdentitySequence } from "./grammar-Qq_I-P_H.js";
import { N as trimChar, n as escapeForSqlTemplate, p as assertUnreachable, r as escapeForTsLiteral } from "./grammar-B3vKKcPp.js";
import "./utils-zlQ0EB9t.js";
import { d as tableFromDDL } from "./versions-jZYzyZXN.js";
import { o as inspect } from "./utils-DtR2nTSx.js";
import { a as pullProcedure, c as withCallee } from "./model-8t9CBEF5.js";
import { r as withCasing } from "./pull-utils-NZsXNPi9.js";
import "drizzle-orm";
import "drizzle-orm/_relations";
import { toCamelCase } from "drizzle-orm/casing";
//#endregion
//#region src/dialects/postgres/typescript.ts
var import_pluralize = /* @__PURE__ */ __toESM((/* @__PURE__ */ __commonJSMin(((exports, module) => {
	(function(root, pluralize) {
		/* istanbul ignore else */
		if (typeof __require === "function" && typeof exports === "object" && typeof module === "object") module.exports = pluralize();
		else if (typeof define === "function" && define.amd) define(function() {
			return pluralize();
		});
		else root.pluralize = pluralize();
	})(exports, function() {
		var pluralRules = [];
		var singularRules = [];
		var uncountables = {};
		var irregularPlurals = {};
		var irregularSingles = {};
		/**
		* Sanitize a pluralization rule to a usable regular expression.
		*
		* @param  {(RegExp|string)} rule
		* @return {RegExp}
		*/
		function sanitizeRule(rule) {
			if (typeof rule === "string") return new RegExp("^" + rule + "$", "i");
			return rule;
		}
		/**
		* Pass in a word token to produce a function that can replicate the case on
		* another word.
		*
		* @param  {string}   word
		* @param  {string}   token
		* @return {Function}
		*/
		function restoreCase(word, token) {
			if (word === token) return token;
			if (word === word.toLowerCase()) return token.toLowerCase();
			if (word === word.toUpperCase()) return token.toUpperCase();
			if (word[0] === word[0].toUpperCase()) return token.charAt(0).toUpperCase() + token.substr(1).toLowerCase();
			return token.toLowerCase();
		}
		/**
		* Interpolate a regexp string.
		*
		* @param  {string} str
		* @param  {Array}  args
		* @return {string}
		*/
		function interpolate(str, args) {
			return str.replace(/\$(\d{1,2})/g, function(match, index) {
				return args[index] || "";
			});
		}
		/**
		* Replace a word using a rule.
		*
		* @param  {string} word
		* @param  {Array}  rule
		* @return {string}
		*/
		function replace(word, rule) {
			return word.replace(rule[0], function(match, index) {
				var result = interpolate(rule[1], arguments);
				if (match === "") return restoreCase(word[index - 1], result);
				return restoreCase(match, result);
			});
		}
		/**
		* Sanitize a word by passing in the word and sanitization rules.
		*
		* @param  {string}   token
		* @param  {string}   word
		* @param  {Array}    rules
		* @return {string}
		*/
		function sanitizeWord(token, word, rules) {
			if (!token.length || uncountables.hasOwnProperty(token)) return word;
			var len = rules.length;
			while (len--) {
				var rule = rules[len];
				if (rule[0].test(word)) return replace(word, rule);
			}
			return word;
		}
		/**
		* Replace a word with the updated word.
		*
		* @param  {Object}   replaceMap
		* @param  {Object}   keepMap
		* @param  {Array}    rules
		* @return {Function}
		*/
		function replaceWord(replaceMap, keepMap, rules) {
			return function(word) {
				var token = word.toLowerCase();
				if (keepMap.hasOwnProperty(token)) return restoreCase(word, token);
				if (replaceMap.hasOwnProperty(token)) return restoreCase(word, replaceMap[token]);
				return sanitizeWord(token, word, rules);
			};
		}
		/**
		* Check if a word is part of the map.
		*/
		function checkWord(replaceMap, keepMap, rules, bool) {
			return function(word) {
				var token = word.toLowerCase();
				if (keepMap.hasOwnProperty(token)) return true;
				if (replaceMap.hasOwnProperty(token)) return false;
				return sanitizeWord(token, token, rules) === token;
			};
		}
		/**
		* Pluralize or singularize a word based on the passed in count.
		*
		* @param  {string}  word      The word to pluralize
		* @param  {number}  count     How many of the word exist
		* @param  {boolean} inclusive Whether to prefix with the number (e.g. 3 ducks)
		* @return {string}
		*/
		function pluralize(word, count, inclusive) {
			var pluralized = count === 1 ? pluralize.singular(word) : pluralize.plural(word);
			return (inclusive ? count + " " : "") + pluralized;
		}
		/**
		* Pluralize a word.
		*
		* @type {Function}
		*/
		pluralize.plural = replaceWord(irregularSingles, irregularPlurals, pluralRules);
		/**
		* Check if a word is plural.
		*
		* @type {Function}
		*/
		pluralize.isPlural = checkWord(irregularSingles, irregularPlurals, pluralRules);
		/**
		* Singularize a word.
		*
		* @type {Function}
		*/
		pluralize.singular = replaceWord(irregularPlurals, irregularSingles, singularRules);
		/**
		* Check if a word is singular.
		*
		* @type {Function}
		*/
		pluralize.isSingular = checkWord(irregularPlurals, irregularSingles, singularRules);
		/**
		* Add a pluralization rule to the collection.
		*
		* @param {(string|RegExp)} rule
		* @param {string}          replacement
		*/
		pluralize.addPluralRule = function(rule, replacement) {
			pluralRules.push([sanitizeRule(rule), replacement]);
		};
		/**
		* Add a singularization rule to the collection.
		*
		* @param {(string|RegExp)} rule
		* @param {string}          replacement
		*/
		pluralize.addSingularRule = function(rule, replacement) {
			singularRules.push([sanitizeRule(rule), replacement]);
		};
		/**
		* Add an uncountable word rule.
		*
		* @param {(string|RegExp)} word
		*/
		pluralize.addUncountableRule = function(word) {
			if (typeof word === "string") {
				uncountables[word.toLowerCase()] = true;
				return;
			}
			pluralize.addPluralRule(word, "$0");
			pluralize.addSingularRule(word, "$0");
		};
		/**
		* Add an irregular word definition.
		*
		* @param {string} single
		* @param {string} plural
		*/
		pluralize.addIrregularRule = function(single, plural) {
			plural = plural.toLowerCase();
			single = single.toLowerCase();
			irregularSingles[single] = plural;
			irregularPlurals[plural] = single;
		};
		/**
		* Irregular rules.
		*/
		[
			["I", "we"],
			["me", "us"],
			["he", "they"],
			["she", "they"],
			["them", "them"],
			["myself", "ourselves"],
			["yourself", "yourselves"],
			["itself", "themselves"],
			["herself", "themselves"],
			["himself", "themselves"],
			["themself", "themselves"],
			["is", "are"],
			["was", "were"],
			["has", "have"],
			["this", "these"],
			["that", "those"],
			["echo", "echoes"],
			["dingo", "dingoes"],
			["volcano", "volcanoes"],
			["tornado", "tornadoes"],
			["torpedo", "torpedoes"],
			["genus", "genera"],
			["viscus", "viscera"],
			["stigma", "stigmata"],
			["stoma", "stomata"],
			["dogma", "dogmata"],
			["lemma", "lemmata"],
			["schema", "schemata"],
			["anathema", "anathemata"],
			["ox", "oxen"],
			["axe", "axes"],
			["die", "dice"],
			["yes", "yeses"],
			["foot", "feet"],
			["eave", "eaves"],
			["goose", "geese"],
			["tooth", "teeth"],
			["quiz", "quizzes"],
			["human", "humans"],
			["proof", "proofs"],
			["carve", "carves"],
			["valve", "valves"],
			["looey", "looies"],
			["thief", "thieves"],
			["groove", "grooves"],
			["pickaxe", "pickaxes"],
			["passerby", "passersby"]
		].forEach(function(rule) {
			return pluralize.addIrregularRule(rule[0], rule[1]);
		});
		/**
		* Pluralization rules.
		*/
		[
			[/s?$/i, "s"],
			[/[^\u0000-\u007F]$/i, "$0"],
			[/([^aeiou]ese)$/i, "$1"],
			[/(ax|test)is$/i, "$1es"],
			[/(alias|[^aou]us|t[lm]as|gas|ris)$/i, "$1es"],
			[/(e[mn]u)s?$/i, "$1s"],
			[/([^l]ias|[aeiou]las|[ejzr]as|[iu]am)$/i, "$1"],
			[/(alumn|syllab|vir|radi|nucle|fung|cact|stimul|termin|bacill|foc|uter|loc|strat)(?:us|i)$/i, "$1i"],
			[/(alumn|alg|vertebr)(?:a|ae)$/i, "$1ae"],
			[/(seraph|cherub)(?:im)?$/i, "$1im"],
			[/(her|at|gr)o$/i, "$1oes"],
			[/(agend|addend|millenni|dat|extrem|bacteri|desiderat|strat|candelabr|errat|ov|symposi|curricul|automat|quor)(?:a|um)$/i, "$1a"],
			[/(apheli|hyperbat|periheli|asyndet|noumen|phenomen|criteri|organ|prolegomen|hedr|automat)(?:a|on)$/i, "$1a"],
			[/sis$/i, "ses"],
			[/(?:(kni|wi|li)fe|(ar|l|ea|eo|oa|hoo)f)$/i, "$1$2ves"],
			[/([^aeiouy]|qu)y$/i, "$1ies"],
			[/([^ch][ieo][ln])ey$/i, "$1ies"],
			[/(x|ch|ss|sh|zz)$/i, "$1es"],
			[/(matr|cod|mur|sil|vert|ind|append)(?:ix|ex)$/i, "$1ices"],
			[/\b((?:tit)?m|l)(?:ice|ouse)$/i, "$1ice"],
			[/(pe)(?:rson|ople)$/i, "$1ople"],
			[/(child)(?:ren)?$/i, "$1ren"],
			[/eaux$/i, "$0"],
			[/m[ae]n$/i, "men"],
			["thou", "you"]
		].forEach(function(rule) {
			return pluralize.addPluralRule(rule[0], rule[1]);
		});
		/**
		* Singularization rules.
		*/
		[
			[/s$/i, ""],
			[/(ss)$/i, "$1"],
			[/(wi|kni|(?:after|half|high|low|mid|non|night|[^\w]|^)li)ves$/i, "$1fe"],
			[/(ar|(?:wo|[ae])l|[eo][ao])ves$/i, "$1f"],
			[/ies$/i, "y"],
			[/\b([pl]|zomb|(?:neck|cross)?t|coll|faer|food|gen|goon|group|lass|talk|goal|cut)ies$/i, "$1ie"],
			[/\b(mon|smil)ies$/i, "$1ey"],
			[/\b((?:tit)?m|l)ice$/i, "$1ouse"],
			[/(seraph|cherub)im$/i, "$1"],
			[/(x|ch|ss|sh|zz|tto|go|cho|alias|[^aou]us|t[lm]as|gas|(?:her|at|gr)o|[aeiou]ris)(?:es)?$/i, "$1"],
			[/(analy|diagno|parenthe|progno|synop|the|empha|cri|ne)(?:sis|ses)$/i, "$1sis"],
			[/(movie|twelve|abuse|e[mn]u)s$/i, "$1"],
			[/(test)(?:is|es)$/i, "$1is"],
			[/(alumn|syllab|vir|radi|nucle|fung|cact|stimul|termin|bacill|foc|uter|loc|strat)(?:us|i)$/i, "$1us"],
			[/(agend|addend|millenni|dat|extrem|bacteri|desiderat|strat|candelabr|errat|ov|symposi|curricul|quor)a$/i, "$1um"],
			[/(apheli|hyperbat|periheli|asyndet|noumen|phenomen|criteri|organ|prolegomen|hedr|automat)a$/i, "$1on"],
			[/(alumn|alg|vertebr)ae$/i, "$1a"],
			[/(cod|mur|sil|vert|ind)ices$/i, "$1ex"],
			[/(matr|append)ices$/i, "$1ix"],
			[/(pe)(rson|ople)$/i, "$1rson"],
			[/(child)ren$/i, "$1"],
			[/(eau)x?$/i, "$1"],
			[/men$/i, "man"]
		].forEach(function(rule) {
			return pluralize.addSingularRule(rule[0], rule[1]);
		});
		/**
		* Uncountable rules.
		*/
		[
			"adulthood",
			"advice",
			"agenda",
			"aid",
			"aircraft",
			"alcohol",
			"ammo",
			"analytics",
			"anime",
			"athletics",
			"audio",
			"bison",
			"blood",
			"bream",
			"buffalo",
			"butter",
			"carp",
			"cash",
			"chassis",
			"chess",
			"clothing",
			"cod",
			"commerce",
			"cooperation",
			"corps",
			"debris",
			"diabetes",
			"digestion",
			"elk",
			"energy",
			"equipment",
			"excretion",
			"expertise",
			"firmware",
			"flounder",
			"fun",
			"gallows",
			"garbage",
			"graffiti",
			"hardware",
			"headquarters",
			"health",
			"herpes",
			"highjinks",
			"homework",
			"housework",
			"information",
			"jeans",
			"justice",
			"kudos",
			"labour",
			"literature",
			"machinery",
			"mackerel",
			"mail",
			"media",
			"mews",
			"moose",
			"music",
			"mud",
			"manga",
			"news",
			"only",
			"personnel",
			"pike",
			"plankton",
			"pliers",
			"police",
			"pollution",
			"premises",
			"rain",
			"research",
			"rice",
			"salmon",
			"scissors",
			"series",
			"sewage",
			"shambles",
			"shrimp",
			"software",
			"species",
			"staff",
			"swine",
			"tennis",
			"traffic",
			"transportation",
			"trout",
			"tuna",
			"wealth",
			"welfare",
			"whiting",
			"wildebeest",
			"wildlife",
			"you",
			/pok[eé]mon$/i,
			/[^aeiou]ese$/i,
			/deer$/i,
			/fish$/i,
			/measles$/i,
			/o[iu]s$/i,
			/pox$/i,
			/sheep$/i
		].forEach(pluralize.addUncountableRule);
		return pluralize;
	});
})))(), 1);
const pgImportsList = /* @__PURE__ */ new Set(["pgTable", ...[
	"smallint",
	"integer",
	"bigint",
	"numeric",
	"decimal",
	"real",
	"doublePrecision",
	"boolean",
	"char",
	"varchar",
	"text",
	"json",
	"jsonb",
	"serial",
	"smallserial",
	"bigserial",
	"time",
	"timestamp",
	"date",
	"interval",
	"cidr",
	"inet",
	"macaddr",
	"macaddr8",
	"bigint",
	"uuid",
	"vector",
	"halfvec",
	"sparsevec",
	"point",
	"line",
	"geometry",
	"bit",
	"pgEnum",
	"customType"
]]);
const objToStatement2 = (json) => {
	json = Object.fromEntries(Object.entries(json).filter((it) => it[1]));
	const keys = Object.keys(json);
	if (keys.length === 0) return;
	let statement = "{ ";
	statement += keys.map((it) => `${it}: "${json[it]}"`).join(", ");
	statement += " }";
	return statement;
};
const relations = /* @__PURE__ */ new Set();
const dbColumnName = ({ name, casing, withMode = false }) => {
	if (casing === "preserve") return "";
	if (casing === "camel") return toCamelCase(name) === name ? "" : withMode ? `"${name}", ` : `"${name}"`;
	assertUnreachable(casing);
};
function generateIdentityParams(column) {
	if (column.identity === null) return "";
	const identity = column.identity;
	const tuples = [];
	if (identity.name !== defaultNameForIdentitySequence(column.table, column.name)) tuples.push(["name", `"${identity.name}"`]);
	if (identity.startWith && defaults.identity.startWith !== identity.startWith) tuples.push(["startWith", identity.startWith]);
	if (identity.increment && defaults.identity.increment !== identity.increment) tuples.push(["increment", identity.increment]);
	if (identity.minValue && defaults.identity.min !== identity.minValue) tuples.push(["minValue", identity.minValue]);
	if (identity.maxValue && defaults.identity.maxFor(column.type) !== identity.maxValue) tuples.push(["maxValue", identity.maxValue]);
	if (identity.cache && defaults.identity.cache !== identity.cache) tuples.push(["cache", identity.cache]);
	if (identity.cycle) tuples.push(["cycle", identity.cycle]);
	const params = tuples.length > 0 ? `{ ${tuples.map((x) => `${x[0]}: ${x[1]}`).join(" ,")} }` : "";
	if (identity?.type === "always") return `.generatedAlwaysAsIdentity(${params})`;
	return `.generatedByDefaultAsIdentity(${params})`;
}
const paramNameFor = (name, schema) => {
	return `${name}${schema && schema !== "public" ? `In${schema.capitalise()}` : ""}`;
};
const ddlToTypeScript = (ddl, columnsForViews, casing, unsupportedProcedures = []) => {
	const tableFn = `pgTable`;
	for (const fk of ddl.fks.list()) relations.add(`${fk.table}-${fk.tableTo}`);
	const schemas = Object.fromEntries(ddl.schemas.list().filter((it) => it.name !== "public").map((it) => {
		return [it.name, withCasing(it.name, casing)];
	}));
	const enumTypes = new Set(ddl.enums.list().map((x) => `${x.schema}.${x.name}`));
	const imports = /* @__PURE__ */ new Set();
	const vcs = columnsForViews.map((it) => ({
		entityType: "viewColumns",
		...it
	}));
	const entities = [...ddl.entities.list(), ...vcs];
	for (const x of entities) {
		if (x.entityType === "schemas" && x.name !== "public") imports.add("pgSchema");
		if (x.entityType === "enums" && x.schema === "public") imports.add("pgEnum");
		if (x.entityType === "tables") imports.add(tableFn);
		if (x.entityType === "indexes") {
			if (x.isUnique) imports.add("uniqueIndex");
			else imports.add("index");
		}
		if (x.entityType === "fks") imports.add("foreignKey");
		if (x.entityType === "pks") imports.add("primaryKey");
		if (x.entityType === "uniques") imports.add("unique");
		if (x.entityType === "checks") imports.add("check");
		if (x.entityType === "views" && x.schema === "public") {
			if (x.materialized) imports.add("pgMaterializedView");
			else imports.add("pgView");
		}
		if (x.entityType === "columns" || x.entityType === "viewColumns") {
			let patched = x.type.replace("[]", "");
			const isEnum = Boolean(x.typeSchema);
			const grammarType = typeFor(patched, isEnum);
			imports.add(grammarType.drizzleImport());
			if (pgImportsList.has(patched)) imports.add(patched);
		}
		if (x.entityType === "sequences" && x.schema === "public") imports.add("pgSequence");
		if (x.entityType === "enums" && x.schema === "public") imports.add("pgEnum");
		if (x.entityType === "policies") imports.add("pgPolicy");
		if (x.entityType === "roles") imports.add("pgRole");
	}
	const enumStatements = ddl.enums.list().map((it) => {
		const enumSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, enumSchema);
		const func = enumSchema ? `${enumSchema}.enum` : "pgEnum";
		const values = Object.values(it.values).map((it) => escapeForTsLiteral(it)).join(", ");
		return `export const ${withCasing(paramName, casing)} = ${func}("${it.name}", [${values}])\n`;
	}).join("").concat("\n");
	const sequencesStatements = ddl.sequences.list().map((it) => {
		const seqSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, seqSchema);
		const func = seqSchema ? `${seqSchema}.sequence` : "pgSequence";
		let params = "";
		if (it.startWith) params += `startWith: "${it.startWith}", `;
		if (it.incrementBy) params += `increment: "${it.incrementBy}", `;
		if (it.minValue) params += `minValue: "${it.minValue}", `;
		if (it.maxValue) params += `maxValue: "${it.maxValue}", `;
		if (it.cacheSize) params += `cache: "${it.cacheSize}", `;
		if (it.cycle) params += `cycle: true, `;
		else params += `cycle: false, `;
		params = params ? `, { ${trimChar(params.trim(), ",")} }` : "";
		return `export const ${withCasing(paramName, casing)} = ${func}("${it.name}"${params})\n`;
	}).join("").concat("");
	const schemaStatements = Object.entries(schemas).map((it) => {
		return `export const ${it[1]} = pgSchema("${it[0]}");\n`;
	}).join("");
	const rolesNameToTsKey = {};
	const rolesStatements = ddl.roles.list().map((it) => {
		const identifier = withCasing(it.name, casing);
		rolesNameToTsKey[it.name] = identifier;
		const params = {
			...it.createDb ? { createDb: true } : {},
			...it.createRole ? { createRole: true } : {},
			...it.inherit ? {} : { inherit: false }
		};
		const paramsString = inspect(params);
		const comma = paramsString ? ", " : "";
		return `export const ${identifier} = pgRole("${it.name}"${comma}${paramsString});\n`;
	}).join("");
	const tableStatements = ddl.tables.list().map((it) => {
		const tableSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, tableSchema);
		const table = tableFromDDL(it, ddl);
		const columns = ddl.columns.list({
			schema: table.schema,
			table: table.name
		});
		const fks = ddl.fks.list({
			schema: table.schema,
			table: table.name
		});
		let func = tableSchema ? `${tableSchema}.table` : tableFn;
		func += table.isRlsEnabled ? ".withRLS" : "";
		let statement = `export const ${withCasing(paramName, casing)} = ${func}("${table.name}", {\n`;
		const callbackFks = [];
		const inlineFks = [];
		for (let index = 0; index < fks.length; index++) {
			const fk = fks[index];
			if (!isSelf(fk) && fk.columns.length === 1 && fk.name === defaultNameForFK(fk.table, fk.columns, fk.tableTo, fk.columnsTo)) inlineFks.push(fk);
			else callbackFks.push(fk);
		}
		if (inlineFks.some((fk) => isCyclic(fk))) imports.add("type AnyPgColumn");
		const hasCyclicCallbackFk = callbackFks.some((fk) => isCyclic(fk) && !isSelf(fk));
		if (hasCyclicCallbackFk) imports.add("type PgTableExtraConfigValue");
		const primaryKeyType = table.pk && (table.pk.columns.length > 1 || table.pk.columns.length === 1 && table.pk.name !== defaultNameForPK(table.name)) ? "callback" : "inline";
		statement += createTableColumns(columns, primaryKeyType === "inline" ? table.pk : null, inlineFks, schemas, casing);
		statement += "}";
		if (table.indexes.length > 0 || callbackFks.length > 0 || table.policies.length > 0 || primaryKeyType === "callback" || table.uniques.length > 0 || table.checks.length > 0) {
			statement += ", ";
			statement += hasCyclicCallbackFk ? "(table): PgTableExtraConfigValue[] => [\n" : "(table) => [\n";
			statement += primaryKeyType === "callback" ? createTablePK(table.pk, casing) : "";
			statement += createTableFKs(callbackFks, schemas, casing);
			statement += createTableIndexes(table.name, table.indexes, casing);
			statement += createTableUniques(table.uniques, casing);
			statement += createTablePolicies(table.policies, casing, rolesNameToTsKey);
			statement += createTableChecks(table.checks, casing);
			statement += "]";
		}
		statement += ");";
		return statement;
	});
	const viewsStatements = Object.values(ddl.views.list()).map((it) => {
		const viewSchema = schemas[it.schema];
		const paramName = paramNameFor(it.name, viewSchema);
		const func = it.schema !== "public" ? it.materialized ? `${viewSchema}.materializedView` : `${viewSchema}.view` : it.materialized ? "pgMaterializedView" : "pgView";
		const withOption = Object.fromEntries(Object.entries(it.with ?? {}).filter((x) => x[1] !== null));
		const as = `sql\`${it.definition ? escapeForSqlTemplate(it.definition) : it.definition}\``;
		const tablespace = it.tablespace ?? "";
		const viewColumns = columnsForViews.filter((x) => x.schema === it.schema && x.view === it.name);
		const columns = createViewColumns(viewColumns, enumTypes, casing);
		let statement = `export const ${withCasing(paramName, casing)} = ${func}("${it.name}", {${columns}})`;
		statement += tablespace ? `.tablespace("${tablespace}")` : "";
		statement += Object.keys(withOption).length > 0 ? `.with(${JSON.stringify(withOption)})` : "";
		statement += `.as(${as});`;
		return statement;
	}).join("\n\n");
	const procedureNames = /* @__PURE__ */ new Set();
	const procedureVar = (schema, name) => {
		const base = withCasing(paramNameFor(name, schemas[schema]), casing);
		let candidate = base;
		for (let i = 2; procedureNames.has(candidate); i++) candidate = `${base}${i}`;
		procedureNames.add(candidate);
		return candidate;
	};
	const procedureStatements = [...ddl.procedures.list().map((it) => pullProcedure(it)).map((it) => {
		if (!it.ok) return `// procedure "${it.def.schema}"."${it.def.name}" was not pulled: ${it.reason}`;
		const schemaVar = schemas[it.def.schema];
		if (!schemaVar) imports.add("procedure");
		if (it.usesPgError) imports.add("PgError");
		for (const alias of it.typeAliases) imports.add(alias);
		const ts = schemaVar ? withCallee(it.ts, `${schemaVar}.procedure`) : it.ts;
		return `export const ${procedureVar(it.def.schema, it.def.name)} = ${ts};`;
	}), ...unsupportedProcedures.map((it) => {
		imports.add("procedure");
		const definition = it.definition.replaceAll("\\", "\\\\").replaceAll("`", "\\`").replaceAll("${", "\\${");
		return `// procedure "${it.schema}"."${it.name}" is not supported: ${it.reason}\nexport const ${procedureVar(it.schema, it.name)} = procedure.unsupported(\`${definition}\`);`;
	})].join("\n\n");
	const importsTs = `import { ${[...imports].join(", ")} } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"\n\n`;
	let decalrations = schemaStatements;
	decalrations += rolesStatements;
	decalrations += enumStatements;
	decalrations += sequencesStatements;
	decalrations += "\n";
	decalrations += tableStatements.join("\n\n");
	decalrations += "\n";
	decalrations += viewsStatements;
	if (procedureStatements) decalrations += `\n\n${procedureStatements}\n`;
	const file = importsTs + decalrations;
	const schemaEntry = `
    {
      ${Object.values(ddl.tables).map((it) => withCasing(it.name, casing)).join(",\n")}
    }
  `;
	return {
		file,
		imports: importsTs,
		decalrations,
		schemaEntry
	};
};
const isCyclic = (fk) => {
	const key = `${fk.table}-${fk.tableTo}`;
	const reverse = `${fk.tableTo}-${fk.table}`;
	return relations.has(key) && relations.has(reverse);
};
const isSelf = (fk) => {
	return fk.table === fk.tableTo;
};
const column = (type, dimensions, name, enumTypes, typeSchema, casing, def) => {
	const isEnum = Boolean(typeSchema);
	const grammarType = typeFor(type, isEnum);
	const { options, default: defaultValue, customType } = dimensions > 0 ? grammarType.toArrayTs(type, def ?? null) : grammarType.toTs(type, def ?? null);
	const dbName = dbColumnName({
		name,
		casing
	});
	const opts = inspect(options);
	const comma = dbName && opts ? ", " : "";
	let columnStatement = `${withCasing(name, casing)}: ${isEnum ? withCasing(paramNameFor(type, typeSchema), casing) : grammarType.drizzleImport()}${customType ? `({ dataType: () => '${customType}' })` : ""}(${dbName}${comma}${opts})`;
	if (dimensions > 0) {
		const suffix = "[]".repeat(dimensions);
		columnStatement += dimensions === 1 ? ".array()" : `.array("${suffix}")`;
	}
	if (defaultValue) columnStatement += `.default(${defaultValue})`;
	return columnStatement;
};
const createViewColumns = (columns, enumTypes, casing) => {
	let statement = "";
	columns.forEach((it) => {
		const columnStatement = column(it.type, it.dimensions, it.name, enumTypes, it.typeSchema, casing, null);
		statement += "	";
		statement += columnStatement;
		if (it.dimensions > 0 || it.typeDimensions > 0) {
			const c = it.dimensions + it.typeDimensions;
			const suffix = "[]".repeat(it.dimensions + it.typeDimensions);
			statement += c === 1 ? ".array()" : `.array("${suffix}")`;
		}
		statement += it.notNull ? ".notNull()" : "";
		statement += ",\n";
	});
	return statement;
};
const createTableColumns = (columns, primaryKey, inlineFks, schemas, casing) => {
	let statement = "";
	const fkByColumnName = inlineFks.reduce((res, it) => {
		const arr = res[it.columns[0]] || [];
		arr.push(it);
		res[it.columns[0]] = arr;
		return res;
	}, {});
	for (const it of columns) {
		const { name, type, dimensions, default: def, identity, generated, typeSchema } = it;
		const stripped = type.replaceAll("[]", "");
		const isEnum = Boolean(typeSchema);
		const grammarType = typeFor(stripped, isEnum);
		const { options, default: defaultValue, customType } = dimensions > 0 ? grammarType.toArrayTs(type, def ?? null) : grammarType.toTs(type, def ?? null);
		const dbName = dbColumnName({
			name,
			casing
		});
		const opts = inspect(options);
		const comma = dbName && opts ? ", " : "";
		const pk = primaryKey && primaryKey.columns.length === 1 && primaryKey.columns[0] === it.name && primaryKey.name === defaultNameForPK(it.table) ? primaryKey : null;
		let columnStatement = `${withCasing(name, casing)}: ${isEnum ? withCasing(paramNameFor(type, typeSchema), casing) : grammarType.drizzleImport()}${customType ? `({ dataType: () => '${customType}' })` : ""}(${dbName}${comma}${opts})`;
		if (it.dimensions > 0) {
			const suffix = "[]".repeat(it.dimensions);
			columnStatement += it.dimensions === 1 ? ".array()" : `.array("${suffix}")`;
		}
		if (defaultValue) columnStatement += defaultValue.startsWith(".") ? defaultValue : `.default(${defaultValue})`;
		if (pk) columnStatement += ".primaryKey()";
		if (it.notNull && !it.identity && !pk) columnStatement += ".notNull()";
		if (identity) columnStatement += generateIdentityParams(it);
		if (generated) columnStatement += `.generatedAlwaysAs(sql\`${escapeForSqlTemplate(generated.as)}\`)`;
		statement += "	";
		statement += columnStatement;
		const fks = fkByColumnName[it.name];
		if (fks) {
			const fksStatement = fks.map((it) => {
				const params = {
					onDelete: it.onDelete && it.onDelete !== "NO ACTION" ? it.onDelete.toLowerCase() : null,
					onUpdate: it.onUpdate && it.onUpdate !== "NO ACTION" ? it.onUpdate.toLowerCase() : null
				};
				const typeSuffix = isCyclic(it) ? ": AnyPgColumn" : "";
				const paramsStr = objToStatement2(params);
				const tableSchema = schemas[it.schemaTo || ""];
				const paramName = paramNameFor(it.tableTo, tableSchema);
				if (paramsStr) return `.references(()${typeSuffix} => ${withCasing(paramName, casing)}.${withCasing(it.columnsTo[0], casing)}, ${paramsStr} )`;
				return `.references(()${typeSuffix} => ${withCasing(paramName, casing)}.${withCasing(it.columnsTo[0], casing)})`;
			}).join("");
			statement += fksStatement;
		}
		statement += ",\n";
	}
	return statement;
};
const createTableIndexes = (tableName, idxs, casing) => {
	let statement = "";
	idxs.forEach((it) => {
		const name = it.nameExplicit ? it.name : "";
		statement += it.isUnique ? "	uniqueIndex(" : "	index(";
		statement += name ? `"${name}")` : ")";
		statement += `.using("${it.method}", ${it.columns.map((it) => {
			if (it.isExpression) return `sql\`${escapeForSqlTemplate(it.value)}\``;
			else return `table.${withCasing(it.value, casing)}${it.asc ? ".asc()" : ".desc()"}${it.nullsFirst ? ".nullsFirst()" : ".nullsLast()"}${it.opclass && !it.opclass.default ? `.op("${it.opclass.name}")` : ""}`;
		}).join(", ")})`;
		statement += it.where ? `.where(sql\`${escapeForSqlTemplate(it.where)}\`)` : "";
		statement += it.with ? `.with({ ${it.with.split(",").map((it) => {
			const [key, value] = it.split("=");
			return `"${key.trim()}": ${value.trim()}`;
		}).join(", ")} })` : "";
		statement += `,\n`;
	});
	return statement;
};
const createTablePK = (it, casing) => {
	let statement = "	primaryKey({ columns: [";
	statement += `${it.columns.map((c) => {
		return `table.${withCasing(c, casing)}`;
	}).join(", ")}`;
	statement += `]${it.nameExplicit ? `, name: "${it.name}"` : ""}}),\n`;
	return statement;
};
const createTablePolicies = (policies, casing, rolesNameToTsKey = {}) => {
	let statement = "";
	policies.forEach((it) => {
		const mappedItTo = it.roles.map((v) => {
			return rolesNameToTsKey[v] ? withCasing(rolesNameToTsKey[v], casing) : `"${v}"`;
		});
		const tuples = [];
		if (it.as === "RESTRICTIVE") tuples.push(["as", `"${it.as.toLowerCase()}"`]);
		if (it.for !== "ALL") tuples.push(["for", `"${it.for.toLowerCase()}"`]);
		if (!(mappedItTo.length === 1 && mappedItTo[0] === "\"public\"")) tuples.push(["to", `[${mappedItTo.map((x) => `${x}`).join(", ")}]`]);
		if (it.using !== null) tuples.push(["using", `sql\`${escapeForSqlTemplate(it.using)}\``]);
		if (it.withCheck !== null) tuples.push(["withCheck", `sql\`${escapeForSqlTemplate(it.withCheck)}\``]);
		const opts = tuples.length > 0 ? `, { ${tuples.map((x) => `${x[0]}: ${x[1]}`).join(", ")} }` : "";
		statement += `\n\tpgPolicy("${it.name}"${opts}),\n`;
	});
	return statement;
};
const createTableUniques = (unqs, casing) => {
	let statement = "";
	unqs.forEach((it) => {
		statement += "	unique(";
		statement += it.nameExplicit ? `"${it.name}")` : ")";
		statement += `.on(${it.columns.map((it) => `table.${withCasing(it, casing)}`).join(", ")})`;
		statement += it.nullsNotDistinct ? `.nullsNotDistinct()` : "";
		statement += `,`;
	});
	return statement;
};
const createTableChecks = (checkConstraints, _casing) => {
	let statement = "";
	checkConstraints.forEach((it) => {
		statement += "check(";
		statement += `"${it.name}", `;
		statement += `sql\`${escapeForSqlTemplate(it.value)}\`)`;
		statement += `,`;
	});
	return statement;
};
const createTableFKs = (fks, schemas, casing) => {
	let statement = "";
	fks.forEach((it) => {
		const tableSchema = it.schemaTo === "public" ? "" : schemas[it.schemaTo];
		const paramName = paramNameFor(it.tableTo, tableSchema);
		const tableTo = it.tableTo === it.table ? "table" : `${withCasing(paramName, casing)}`;
		statement += `\tforeignKey({\n`;
		statement += `\t\tcolumns: [${it.columns.map((i) => `table.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += `\t\tforeignColumns: [${it.columnsTo.map((i) => `${tableTo}.${withCasing(i, casing)}`).join(", ")}],\n`;
		statement += it.nameExplicit ? `\t\tname: "${it.name}"\n` : "";
		statement += `\t})`;
		statement += it.onUpdate && it.onUpdate !== "NO ACTION" ? `.onUpdate("${it.onUpdate.toLowerCase()}")` : "";
		statement += it.onDelete && it.onDelete !== "NO ACTION" ? `.onDelete("${it.onDelete.toLowerCase()}")` : "";
		statement += `,\n`;
	});
	return statement;
};
//#endregion
//#region src/cli/commands/pull-common.ts
const summarizeSchemaMappingErrors = (errors, limit = 5) => {
	const describe = (e) => {
		const target = [
			e.schema,
			e.table,
			e.column ?? e.name
		].filter(Boolean).join(".");
		return target ? `${e.type} (${target})` : e.type;
	};
	return `${errors.slice(0, limit).map(describe).join("; ")}${errors.length > limit ? ` (+${errors.length - limit} more)` : ""}`;
};
function prepareNameFor(name, tableColumns) {
	return tableColumns.includes(name) ? `${name}Relation` : name;
}
const relationsToTypeScript = (schema, casing, schemaPath) => {
	const imports = [];
	const tableRelations = Object.create(null);
	schema.forEach((table) => {
		const fks = Object.values(table.foreignKeys);
		const tableColumns = table.columns?.map((it) => withCasing(it.name, casing)) ?? [];
		if (fks.length === 2) {
			const [fk1, fk2] = fks;
			const toTable1 = withCasing(paramNameFor(fk1.tableTo, fk1.schemaTo), casing);
			const columnsTo1 = fk1.columnsTo.map((it) => withCasing(it, casing));
			const toTable2 = withCasing(paramNameFor(fk2.tableTo, fk2.schemaTo), casing);
			const columnsTo2 = fk2.columnsTo.map((it) => withCasing(it, casing));
			const tableThrough = withCasing(paramNameFor(fk1.table, table.schema), casing);
			const columnsThroughFrom = fk1.columns.map((it) => withCasing(it, casing));
			const columnsThroughTo = fk2.columns.map((it) => withCasing(it, casing));
			if (toTable1 !== toTable2 && toTable1 !== tableThrough && toTable2 !== tableThrough) {
				if (!tableRelations[toTable1]) tableRelations[toTable1] = [];
				tableRelations[toTable1].push({
					name: prepareNameFor(import_pluralize.default.plural(toTable2), tableColumns),
					type: "through",
					tableFrom: toTable1,
					columnsFrom: columnsTo1,
					tableTo: toTable2,
					columnsTo: columnsTo2,
					tableThrough,
					columnsThroughFrom,
					columnsThroughTo
				});
				if (!tableRelations[toTable2]) tableRelations[toTable2] = [];
				tableRelations[toTable2].push({
					name: prepareNameFor(import_pluralize.default.plural(toTable1), tableColumns),
					type: "many-through",
					tableFrom: toTable2,
					columnsFrom: columnsTo2,
					tableTo: toTable1,
					columnsTo: columnsTo1,
					tableThrough,
					columnsThroughFrom,
					columnsThroughTo
				});
			}
		}
		fks.forEach((fk) => {
			const tableNameFrom = paramNameFor(fk.table, table.schema);
			const tableNameTo = paramNameFor(fk.tableTo, fk.schemaTo);
			const tableFrom = withCasing(tableNameFrom.replace(/:+/g, ""), casing);
			const tableTo = withCasing(tableNameTo.replace(/:+/g, ""), casing);
			const columnsFrom = fk.columns.map((it) => withCasing(it, casing));
			const columnsTo = fk.columnsTo.map((it) => withCasing(it, casing));
			imports.push(tableTo, tableFrom);
			const keyFrom = tableFrom;
			if (!tableRelations[keyFrom]) tableRelations[keyFrom] = [];
			tableRelations[keyFrom].push({
				name: prepareNameFor(import_pluralize.default.singular(tableTo), tableColumns),
				type: "one",
				tableFrom,
				columnsFrom,
				tableTo,
				columnsTo
			});
			const keyTo = tableTo;
			if (!tableRelations[keyTo]) tableRelations[keyTo] = [];
			if (table.uniques.find((constraint) => constraint.columns.length === fk.columns.length && constraint.columns.every((col, i) => col === fk.columns[i]))) tableRelations[keyTo].push({
				name: prepareNameFor(import_pluralize.default.plural(tableFrom), tableColumns),
				type: "one-one",
				tableFrom: tableTo,
				columnsFrom: columnsTo,
				tableTo: tableFrom,
				columnsTo: columnsFrom
			});
			else tableRelations[keyTo].push({
				name: prepareNameFor(import_pluralize.default.plural(tableFrom), tableColumns),
				type: "many",
				tableFrom: tableTo,
				columnsFrom: columnsTo,
				tableTo: tableFrom,
				columnsTo: columnsFrom
			});
		});
	});
	const importsTs = `import { defineRelations } from "drizzle-orm";\nimport * as schema from "${schemaPath ?? "./schema"}";\n\n`;
	let relationString = `export const relations = defineRelations(schema, (r) => ({`;
	Object.entries(tableRelations).forEach(([table, relations]) => {
		const preparedRelations = relations.map((relation, relationIndex, originArray) => {
			let name = relation.name;
			let relationName;
			if (originArray.some((it, originIndex) => relationIndex !== originIndex && it.tableTo === relation.tableTo)) {
				if (relation.type === "one") relationName = `${relation.tableFrom}_${relation.columnsFrom.join("_")}_${relation.tableTo}_${relation.columnsTo.join("_")}`;
				else if (relation.type === "many" || relation.type === "one-one") relationName = `${relation.tableTo}_${relation.columnsTo.join("_")}_${relation.tableFrom}_${relation.columnsFrom.join("_")}`;
				else if (relation.type === "through") relationName = `${relation.tableFrom}_${relation.columnsFrom.join("_")}_${relation.tableTo}_${relation.columnsTo.join("_")}_via_${relation.tableThrough}`;
				else relationName = `${relation.tableTo}_${relation.columnsTo.join("_")}_${relation.tableFrom}_${relation.columnsFrom.join("_")}_via_${relation.tableThrough}`;
			}
			if (originArray.some((it, originIndex) => relationIndex !== originIndex && it.name === relation.name)) name = `${relation.name}_${relation.type === "through" ? `via_${relation.tableThrough}` : relation.type === "many-through" ? `via_${relation.tableThrough}` : relation.type === "one" ? relation.columnsFrom.join("_") : relation.columnsTo.join("_")}`;
			return {
				...relation,
				name: withCasing(name, casing),
				relationName
			};
		});
		relationString += `\n\t${table}: {`;
		preparedRelations.forEach((relation) => {
			if (relation.type === "one") {
				const from = relation.columnsFrom.length === 1 ? `r.${relation.tableFrom}.${relation.columnsFrom[0]}` : `[${relation.columnsFrom.map((it) => `r.${relation.tableFrom}.${it}`).join(", ")}]`;
				const to = relation.columnsTo.length === 1 ? `r.${relation.tableTo}.${relation.columnsTo[0]}` : `[${relation.columnsTo.map((it) => `r.${relation.tableTo}.${it}`).join(", ")}]`;
				relationString += `\n\t\t${relation.name}: r.one.${relation.tableTo}({\n\t\t\tfrom: ${from},\n\t\t\tto: ${to}` + (relation.relationName ? `,\n\t\t\talias: "${relation.relationName}"` : "") + `\n\t\t}),`;
			} else if (relation.type === "many" || relation.type === "many-through") relationString += `\n\t\t${relation.name}: r.many.${relation.tableTo}(` + (relation.relationName ? `{\n\t\t\talias: "${relation.relationName}"\n\t\t}` : "") + `),`;
			else if (relation.type === "one-one") relationString += `\n\t\t${relation.name}: r.one.${relation.tableTo}(` + (relation.relationName ? `{\n\t\t\talias: "${relation.relationName}"\n\t\t}` : "") + `),`;
			else {
				const from = relation.columnsThroughFrom.length === 1 ? `r.${relation.tableFrom}.${relation.columnsFrom[0]}.through(r.${relation.tableThrough}.${relation.columnsThroughFrom[0]})` : `[${relation.columnsThroughFrom.map((it, index) => `r.${relation.tableFrom}.${relation.columnsFrom[index]}.through(r.${relation.tableThrough}.${it})`).join(", ")}]`;
				const to = relation.columnsThroughTo.length === 1 ? `r.${relation.tableTo}.${relation.columnsTo[0]}.through(r.${relation.tableThrough}.${relation.columnsThroughTo[0]})` : `[${relation.columnsThroughTo.map((it, index) => `r.${relation.tableTo}.${relation.columnsTo[index]}.through(r.${relation.tableThrough}.${it})`).join(", ")}]`;
				relationString += `\n\t\t${relation.name}: r.many.${relation.tableTo}({\n\t\t\tfrom: ${from},\n\t\t\tto: ${to}` + (relation.relationName ? `,\n\t\t\talias: "${relation.relationName}"` : "") + `\n\t\t}),`;
			}
		});
		relationString += `\n\t},`;
	});
	relationString += `\n}))`;
	return {
		file: importsTs + relationString,
		tableRelations
	};
};
//#endregion
export { summarizeSchemaMappingErrors as n, ddlToTypeScript as r, relationsToTypeScript as t };
