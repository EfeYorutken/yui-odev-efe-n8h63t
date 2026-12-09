
import { r as __exportAll } from "./rolldown-runtime-JzxLWLgU.js";
import { D as trimDefaultValueSuffix, E as stringFromIdentityProperty, O as typeFor, b as maxRangeForIdentityBasedOn, l as defaultNameForPK, m as indexName, n as Line, o as defaultNameForFK, r as Point, t as GeometryPoint, w as splitSqlType, x as minRangeForIdentityBasedOn } from "./grammar-Qq_I-P_H.js";
import { p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import { i as loadModule } from "./utils-node-CmcOj8DH.js";
import { i as getOrNull, n as entityKey } from "./utils-DtR2nTSx.js";
import { i as procedureFromIR, l as emitProcedure, s as unsupportedProcedureKey } from "./model-8t9CBEF5.js";
import { s as findViewDependencies } from "./drizzle-enzEGjSW.js";
import { createRequire } from "node:module";
import * as fs from "node:fs";
import * as path$1 from "node:path";
import { pathToFileURL } from "node:url";
import { SQL, entityKind, getTableName, is } from "drizzle-orm";
import { Relations } from "drizzle-orm/_relations";
import { IndexedColumn, PgDialect, PgEnumColumn, PgEnumObjectColumn, PgGeometry, PgGeometryObject, PgLineABC, PgLineTuple, PgPointObject, PgPointTuple, PgPolicy, PgRole, PgSchema, PgTable, PgView, getMaterializedViewConfig, getTableConfig, getViewConfig, isPgEnum, isPgMaterializedView, isPgSequence, isPgView, uniqueKeyName } from "drizzle-orm/pg-core";
//#region src/dialects/postgres/procedures/diagnostics.ts
/** Stable error codes — error-fixture tests assert on these exactly. */
const Codes = {
	/** The parser's own syntax errors, surfaced before the whitelist runs. */
	ParseError: "TSPG000",
	UnsupportedSyntax: "TSPG001",
	ConsoleNotSupported: "TSPG002",
	BareNumber: "TSPG003",
	ManyOutsideForOf: "TSPG004",
	BadInterpolation: "TSPG005",
	NonBooleanCondition: "TSPG006",
	NullableComparison: "TSPG007",
	UnguardedRowAccess: "TSPG008",
	ReservedName: "TSPG009",
	UnsupportedCall: "TSPG010",
	Redeclaration: "TSPG011",
	UnknownIdentifier: "TSPG012",
	NameCollision: "TSPG013",
	BadProcedureShape: "TSPG014",
	BadPgError: "TSPG015",
	BadLockRows: "TSPG016",
	AssignToImmutable: "TSPG017",
	BadSqlUse: "TSPG018",
	LooseEquality: "TSPG019",
	TypeMismatch: "TSPG020",
	MissingInitializer: "TSPG021",
	BadRowType: "TSPG022",
	InvalidName: "TSPG023",
	/** The compiler hit an internal limit (e.g. recursion depth) — never a crash. */
	InternalError: "TSPG024"
};
var Diagnostics = class {
	all = [];
	/** A reporter bound to one source file — what the visitor talks to. */
	forFile(script) {
		return new FileReporter(this, script);
	}
	push(diagnostic) {
		this.all.push(diagnostic);
	}
	/** A diagnostic anchored to a file rather than a node (internal limits). */
	fileError(file, code, message, hint) {
		this.all.push({
			code,
			message,
			hint,
			file,
			line: 1,
			column: 1,
			width: 1,
			sourceLine: ""
		});
	}
	get hasErrors() {
		return this.all.length > 0;
	}
};
var FileReporter = class {
	sink;
	script;
	constructor(sink, script) {
		this.sink = sink;
		this.script = script;
	}
	error(node, code, message, hint) {
		const { line, column } = this.script.lineCol(node.start);
		const sourceLine = this.script.lineText(line);
		const width = Math.max(1, Math.min(node.end - node.start, sourceLine.length - column + 1));
		this.sink.push({
			code,
			message,
			hint,
			file: this.script.filePath,
			line,
			column,
			width,
			sourceLine
		});
	}
	/** An error about the file as a whole (no source span). */
	fileError(code, message, hint) {
		this.sink.fileError(this.script.filePath, code, message, hint);
	}
	/** Surfaces the parser's syntax errors (malformed source never reaches the visitor). */
	parseError(span, message) {
		this.error(span, Codes.ParseError, `invalid TypeScript: ${message}`);
	}
	get hasErrors() {
		return this.sink.hasErrors;
	}
};
function formatDiagnostic(d, opts = {}) {
	const lines = [
		`${opts.relativeTo ? path$1.relative(opts.relativeTo, d.file) : d.file}:${d.line}:${d.column} error ${d.code}: ${d.message}`,
		`  ${d.sourceLine}`,
		`  ${" ".repeat(d.column - 1)}${"^".repeat(d.width)}`
	];
	if (d.hint) lines.push(`  hint: ${d.hint}`);
	return lines.join("\n");
}
function formatDiagnostics(diagnostics, opts = {}) {
	return diagnostics.map((d) => formatDiagnostic(d, opts)).join("\n\n");
}
//#endregion
//#region src/dialects/postgres/procedures/imports.ts
/**
* The DSL lives in drizzle-orm: `import { procedure, PgError, type numeric } from 'drizzle-orm/pg-core'`.
* Every specifier of the DSL module resolves to this sentinel path, so DSL primitives are recognized by
* the module they come from, never by identifier text alone.
*/
const RUNTIME_PATH = "<drizzle-orm/pg-core>";
const RUNTIME_SPECIFIER = /^drizzle-orm\/pg-core(?:\/(?:index|procedure)(?:\.js|\.ts)?)?$/;
function isRuntimeSpecifier(specifier) {
	return RUNTIME_SPECIFIER.test(specifier);
}
/** drizzle-orm export name → DSL name. Other pg-core exports (pgTable, columns, ...) are not DSL. */
const DSL_EXPORTS = {
	procedure: "procedure",
	PgError: "PgError",
	int: "int",
	numeric: "numeric",
	bigint_: "bigint_",
	bigint64: "bigint64",
	text: "text"
};
var ImportTable = class {
	byLocal = /* @__PURE__ */ new Map();
	declarations = [];
	/** Resolved absolute path per import declaration (null = unresolvable). */
	resolvedByDecl = /* @__PURE__ */ new Map();
	constructor(program, entryPath) {
		for (const stmt of program.body) {
			if (stmt.type !== "ImportDeclaration") continue;
			this.declarations.push(stmt);
			const specifier = stmt.source.value;
			const resolvedPath = resolveSpecifier(specifier, entryPath);
			this.resolvedByDecl.set(stmt, resolvedPath);
			for (const spec of stmt.specifiers ?? []) {
				if (spec.type !== "ImportSpecifier") continue;
				const imported = spec.imported.type === "Identifier" ? spec.imported.name : String(spec.imported.value);
				this.byLocal.set(spec.local.name, {
					local: spec.local.name,
					imported,
					specifier,
					resolvedPath,
					node: stmt
				});
			}
		}
	}
	lookup(local) {
		return this.byLocal.get(local);
	}
	/** True when `local` is an import of `exportName` from the drizzle-orm DSL module (alias-aware). */
	isRuntimeExport(local, exportName) {
		const binding = this.byLocal.get(local);
		return !!binding && binding.resolvedPath === "<drizzle-orm/pg-core>" && binding.imported === exportName;
	}
	/** Resolves a local name to a DSL export of drizzle-orm/pg-core (alias-aware). */
	resolveRuntime(local) {
		const binding = this.byLocal.get(local);
		if (!binding || binding.resolvedPath !== "<drizzle-orm/pg-core>") return void 0;
		return Object.hasOwn(DSL_EXPORTS, binding.imported) ? DSL_EXPORTS[binding.imported] : void 0;
	}
};
/**
* Specifier → absolute path. The drizzle-orm DSL module is pinned; relative
* specifiers probe TS-style extensions; bare specifiers go through node
* resolution relative to the entry file.
*/
function resolveSpecifier(specifier, entryPath) {
	if (isRuntimeSpecifier(specifier)) return RUNTIME_PATH;
	if (specifier.startsWith(".")) {
		const base = path$1.resolve(path$1.dirname(entryPath), specifier);
		const candidates = [
			base,
			`${base}.ts`,
			`${base}.mts`,
			`${base}.tsx`,
			`${base}.js`,
			path$1.join(base, "index.ts"),
			base.replace(/\.js$/, ".ts")
		];
		for (const candidate of candidates) if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
		return null;
	}
	try {
		return createRequire(entryPath).resolve(specifier);
	} catch {
		return null;
	}
}
//#endregion
//#region src/dialects/postgres/procedures/schema-registry.ts
function quoteIdent(name) {
	return `"${name.replaceAll("\"", "\"\"")}"`;
}
var SchemaRegistry = class {
	entryPath;
	tables = /* @__PURE__ */ new Map();
	/** `pgSchema(...)` exports: path → export name → schema name. */
	schemas = /* @__PURE__ */ new Map();
	/** The compiled file itself: its exported tables resolve by name without an import. */
	constructor(entryPath) {
		this.entryPath = entryPath;
	}
	/** True when this file contributed at least one table. */
	hasFile(filePath) {
		return this.tables.has(filePath);
	}
	register(filePath, exportName, meta) {
		let byExport = this.tables.get(filePath);
		if (!byExport) {
			byExport = /* @__PURE__ */ new Map();
			this.tables.set(filePath, byExport);
		}
		byExport.set(exportName, meta);
	}
	registerSchema(filePath, exportName, schemaName) {
		let byExport = this.schemas.get(filePath);
		if (!byExport) {
			byExport = /* @__PURE__ */ new Map();
			this.schemas.set(filePath, byExport);
		}
		byExport.set(exportName, schemaName);
	}
	/** Resolves a local name to an imported (or this file's exported) `pgSchema(...)`, by its schema name. */
	resolveSchema(imports, localName) {
		const binding = imports.lookup(localName);
		if (!binding) return this.entryPath ? this.schemas.get(this.entryPath)?.get(localName) : void 0;
		if (!binding.resolvedPath) return void 0;
		return this.schemas.get(binding.resolvedPath)?.get(binding.imported);
	}
	/**
	* Resolves a local identifier NAME to a schema table via the import
	* table (alias-aware). The caller must have established the name is not
	* shadowed by an in-scope binding.
	*/
	resolveTable(imports, localName) {
		const binding = imports.lookup(localName);
		if (!binding) return this.entryPath ? this.tables.get(this.entryPath)?.get(localName) : void 0;
		if (!binding.resolvedPath) return void 0;
		return this.tables.get(binding.resolvedPath)?.get(binding.imported);
	}
};
/** Duck-check for a drizzle column object without importing drizzle here. */
function isColumnLike(value) {
	return typeof value === "object" && value !== null && "columnType" in value && typeof value.name === "string";
}
/** The module executes only if it statically imports from drizzle-orm. */
function looksLikeDrizzleModule(filePath, parse) {
	let text;
	try {
		text = fs.readFileSync(filePath, "utf8");
	} catch {
		return false;
	}
	return parse(filePath, text).program.body.some((stmt) => stmt.type === "ImportDeclaration" && /^drizzle-orm(\/|$)/.test(stmt.source.value));
}
const defaultLoader = async (filePath) => await import(pathToFileURL(filePath).href);
/**
* Loads the entry file and every non-runtime module it imports, and registers
* their drizzle tables. Import failures become diagnostics on the import
* declaration; non-drizzle modules are skipped without executing (the
* visitor reports their use).
*/
async function loadSchemaRegistry(imports, reporter, options) {
	const { entryPath, parse, loadModule = defaultLoader, entryExports } = options;
	const registry = new SchemaRegistry(entryPath);
	const seen = /* @__PURE__ */ new Set([entryPath]);
	const { getTableConfig } = await import("drizzle-orm/pg-core");
	if (entryExports) registerTables(registry, entryPath, entryExports, getTableConfig);
	else if (looksLikeDrizzleModule(entryPath, parse)) try {
		registerTables(registry, entryPath, await loadModule(entryPath), getTableConfig);
	} catch {}
	const candidates = [];
	for (const decl of imports.declarations) {
		const resolvedPath = imports.resolvedByDecl.get(decl) ?? null;
		if (resolvedPath && resolvedPath !== "<drizzle-orm/pg-core>") candidates.push({
			path: resolvedPath,
			decl
		});
	}
	for (const { path: resolvedPath, decl } of candidates) {
		if (seen.has(resolvedPath)) continue;
		seen.add(resolvedPath);
		if (!looksLikeDrizzleModule(resolvedPath, parse)) continue;
		let mod;
		try {
			mod = await loadModule(resolvedPath);
		} catch (error) {
			const message = `failed to load schema module: ${error instanceof Error ? error.message : String(error)}`;
			reporter.error(decl, Codes.UnsupportedSyntax, message, "the schema module is imported at compile time (like drizzle-kit does) — it must be side-effect-free and importable");
			continue;
		}
		registerTables(registry, resolvedPath, mod, getTableConfig);
	}
	return registry;
}
function registerTables(registry, resolvedPath, mod, getTableConfig) {
	for (const [exportName, value] of Object.entries(mod)) {
		if (typeof value !== "object" || value === null) continue;
		if (value.constructor?.[Symbol.for("drizzle:entityKind")] === "PgSchema" && typeof value.schemaName === "string") {
			registry.registerSchema(resolvedPath, exportName, value.schemaName);
			continue;
		}
		if (!(Symbol.for("drizzle:Name") in value)) continue;
		let config;
		try {
			config = getTableConfig(value);
		} catch {
			continue;
		}
		const columns = /* @__PURE__ */ new Map();
		for (const [key, col] of Object.entries(value)) {
			if (!isColumnLike(col)) continue;
			columns.set(key, {
				key,
				sqlName: col.name,
				notNull: col.notNull,
				columnType: col.columnType
			});
		}
		const qualified = config.schema ? `${quoteIdent(config.schema)}.${quoteIdent(config.name)}` : quoteIdent(config.name);
		registry.register(resolvedPath, exportName, {
			exportName,
			sqlName: config.name,
			schemaName: config.schema,
			columns,
			qualified
		});
	}
}
//#endregion
//#region src/dialects/postgres/procedures/source.ts
var SourceScript = class {
	filePath;
	text;
	/** Offsets of each line start (0-based offsets, index = line - 1). */
	lineStarts;
	lines;
	constructor(filePath, text) {
		this.filePath = filePath;
		this.text = text;
		this.lines = text.split(/\r?\n/);
		this.lineStarts = [0];
		for (let i = 0; i < text.length; i++) if (text[i] === "\n") this.lineStarts.push(i + 1);
	}
	/** 1-based line/column for a UTF-16 offset. */
	lineCol(offset) {
		let lo = 0;
		let hi = this.lineStarts.length - 1;
		while (lo < hi) {
			const mid = lo + hi + 1 >> 1;
			if (this.lineStarts[mid] <= offset) lo = mid;
			else hi = mid - 1;
		}
		return {
			line: lo + 1,
			column: offset - this.lineStarts[lo] + 1
		};
	}
	/** The full source line (1-based, no trailing newline). */
	lineText(line) {
		return this.lines[line - 1] ?? "";
	}
	getText(node) {
		return this.text.slice(node.start, node.end);
	}
};
//#endregion
//#region src/dialects/postgres/procedures/errcodes.ts
/**
* PL/pgSQL exception condition names → SQLSTATE codes. GENERATED from
* PostgreSQL REL_18_STABLE src/backend/utils/errcodes.txt (error-class
* entries that carry a PL/pgSQL condition name). A few names cover more
* than one SQLSTATE; Postgres matches any of them.
*/
const PG_CONDITIONS = /* @__PURE__ */ new Map([
	["active_sql_transaction", ["25001"]],
	["admin_shutdown", ["57P01"]],
	["ambiguous_alias", ["42P09"]],
	["ambiguous_column", ["42702"]],
	["ambiguous_function", ["42725"]],
	["ambiguous_parameter", ["42P08"]],
	["array_subscript_error", ["2202E"]],
	["assert_failure", ["P0004"]],
	["bad_copy_file_format", ["22P04"]],
	["branch_transaction_already_active", ["25002"]],
	["cannot_coerce", ["42846"]],
	["cannot_connect_now", ["57P03"]],
	["cant_change_runtime_param", ["55P02"]],
	["cardinality_violation", ["21000"]],
	["case_not_found", ["20000"]],
	["character_not_in_repertoire", ["22021"]],
	["check_violation", ["23514"]],
	["collation_mismatch", ["42P21"]],
	["config_file_error", ["F0000"]],
	["configuration_limit_exceeded", ["53400"]],
	["connection_does_not_exist", ["08003"]],
	["connection_exception", ["08000"]],
	["connection_failure", ["08006"]],
	["containing_sql_not_permitted", ["38001"]],
	["crash_shutdown", ["57P02"]],
	["data_corrupted", ["XX001"]],
	["data_exception", ["22000"]],
	["database_dropped", ["57P04"]],
	["datatype_mismatch", ["42804"]],
	["datetime_field_overflow", ["22008"]],
	["deadlock_detected", ["40P01"]],
	["dependent_objects_still_exist", ["2BP01"]],
	["dependent_privilege_descriptors_still_exist", ["2B000"]],
	["diagnostics_exception", ["0Z000"]],
	["disk_full", ["53100"]],
	["division_by_zero", ["22012"]],
	["duplicate_alias", ["42712"]],
	["duplicate_column", ["42701"]],
	["duplicate_cursor", ["42P03"]],
	["duplicate_database", ["42P04"]],
	["duplicate_file", ["58P02"]],
	["duplicate_function", ["42723"]],
	["duplicate_json_object_key_value", ["22030"]],
	["duplicate_object", ["42710"]],
	["duplicate_prepared_statement", ["42P05"]],
	["duplicate_schema", ["42P06"]],
	["duplicate_table", ["42P07"]],
	["error_in_assignment", ["22005"]],
	["escape_character_conflict", ["2200B"]],
	["event_trigger_protocol_violated", ["39P03"]],
	["exclusion_violation", ["23P01"]],
	["external_routine_exception", ["38000"]],
	["external_routine_invocation_exception", ["39000"]],
	["fdw_column_name_not_found", ["HV005"]],
	["fdw_dynamic_parameter_value_needed", ["HV002"]],
	["fdw_error", ["HV000"]],
	["fdw_function_sequence_error", ["HV010"]],
	["fdw_inconsistent_descriptor_information", ["HV021"]],
	["fdw_invalid_attribute_value", ["HV024"]],
	["fdw_invalid_column_name", ["HV007"]],
	["fdw_invalid_column_number", ["HV008"]],
	["fdw_invalid_data_type", ["HV004"]],
	["fdw_invalid_data_type_descriptors", ["HV006"]],
	["fdw_invalid_descriptor_field_identifier", ["HV091"]],
	["fdw_invalid_handle", ["HV00B"]],
	["fdw_invalid_option_index", ["HV00C"]],
	["fdw_invalid_option_name", ["HV00D"]],
	["fdw_invalid_string_format", ["HV00A"]],
	["fdw_invalid_string_length_or_buffer_length", ["HV090"]],
	["fdw_invalid_use_of_null_pointer", ["HV009"]],
	["fdw_no_schemas", ["HV00P"]],
	["fdw_option_name_not_found", ["HV00J"]],
	["fdw_out_of_memory", ["HV001"]],
	["fdw_reply_handle", ["HV00K"]],
	["fdw_schema_not_found", ["HV00Q"]],
	["fdw_table_not_found", ["HV00R"]],
	["fdw_too_many_handles", ["HV014"]],
	["fdw_unable_to_create_execution", ["HV00L"]],
	["fdw_unable_to_create_reply", ["HV00M"]],
	["fdw_unable_to_establish_connection", ["HV00N"]],
	["feature_not_supported", ["0A000"]],
	["file_name_too_long", ["58P03"]],
	["floating_point_exception", ["22P01"]],
	["foreign_key_violation", ["23503"]],
	["function_executed_no_return_statement", ["2F005"]],
	["generated_always", ["428C9"]],
	["grouping_error", ["42803"]],
	["held_cursor_requires_same_isolation_level", ["25008"]],
	["idle_in_transaction_session_timeout", ["25P03"]],
	["idle_session_timeout", ["57P05"]],
	["in_failed_sql_transaction", ["25P02"]],
	["inappropriate_access_mode_for_branch_transaction", ["25003"]],
	["inappropriate_isolation_level_for_branch_transaction", ["25004"]],
	["indeterminate_collation", ["42P22"]],
	["indeterminate_datatype", ["42P18"]],
	["index_corrupted", ["XX002"]],
	["indicator_overflow", ["22022"]],
	["insufficient_privilege", ["42501"]],
	["insufficient_resources", ["53000"]],
	["integrity_constraint_violation", ["23000"]],
	["internal_error", ["XX000"]],
	["interval_field_overflow", ["22015"]],
	["invalid_argument_for_logarithm", ["2201E"]],
	["invalid_argument_for_nth_value_function", ["22016"]],
	["invalid_argument_for_ntile_function", ["22014"]],
	["invalid_argument_for_power_function", ["2201F"]],
	["invalid_argument_for_sql_json_datetime_function", ["22031"]],
	["invalid_argument_for_width_bucket_function", ["2201G"]],
	["invalid_argument_for_xquery", ["10608"]],
	["invalid_authorization_specification", ["28000"]],
	["invalid_binary_representation", ["22P03"]],
	["invalid_catalog_name", ["3D000"]],
	["invalid_character_value_for_cast", ["22018"]],
	["invalid_column_definition", ["42611"]],
	["invalid_column_reference", ["42P10"]],
	["invalid_cursor_definition", ["42P11"]],
	["invalid_cursor_name", ["34000"]],
	["invalid_cursor_state", ["24000"]],
	["invalid_database_definition", ["42P12"]],
	["invalid_datetime_format", ["22007"]],
	["invalid_escape_character", ["22019"]],
	["invalid_escape_octet", ["2200D"]],
	["invalid_escape_sequence", ["22025"]],
	["invalid_foreign_key", ["42830"]],
	["invalid_function_definition", ["42P13"]],
	["invalid_grant_operation", ["0LP01"]],
	["invalid_grantor", ["0L000"]],
	["invalid_indicator_parameter_value", ["22010"]],
	["invalid_json_text", ["22032"]],
	["invalid_locator_specification", ["0F001"]],
	["invalid_name", ["42602"]],
	["invalid_object_definition", ["42P17"]],
	["invalid_parameter_value", ["22023"]],
	["invalid_password", ["28P01"]],
	["invalid_preceding_or_following_size", ["22013"]],
	["invalid_prepared_statement_definition", ["42P14"]],
	["invalid_recursion", ["42P19"]],
	["invalid_regular_expression", ["2201B"]],
	["invalid_role_specification", ["0P000"]],
	["invalid_row_count_in_limit_clause", ["2201W"]],
	["invalid_row_count_in_result_offset_clause", ["2201X"]],
	["invalid_savepoint_specification", ["3B001"]],
	["invalid_schema_definition", ["42P15"]],
	["invalid_schema_name", ["3F000"]],
	["invalid_sql_json_subscript", ["22033"]],
	["invalid_sql_statement_name", ["26000"]],
	["invalid_sqlstate_returned", ["39001"]],
	["invalid_table_definition", ["42P16"]],
	["invalid_tablesample_argument", ["2202H"]],
	["invalid_tablesample_repeat", ["2202G"]],
	["invalid_text_representation", ["22P02"]],
	["invalid_time_zone_displacement_value", ["22009"]],
	["invalid_transaction_initiation", ["0B000"]],
	["invalid_transaction_state", ["25000"]],
	["invalid_transaction_termination", ["2D000"]],
	["invalid_use_of_escape_character", ["2200C"]],
	["invalid_xml_comment", ["2200S"]],
	["invalid_xml_content", ["2200N"]],
	["invalid_xml_document", ["2200M"]],
	["invalid_xml_processing_instruction", ["2200T"]],
	["io_error", ["58030"]],
	["locator_exception", ["0F000"]],
	["lock_file_exists", ["F0001"]],
	["lock_not_available", ["55P03"]],
	["modifying_sql_data_not_permitted", ["2F002", "38002"]],
	["more_than_one_sql_json_item", ["22034"]],
	["most_specific_type_mismatch", ["2200G"]],
	["name_too_long", ["42622"]],
	["no_active_sql_transaction", ["25P01"]],
	["no_active_sql_transaction_for_branch_transaction", ["25005"]],
	["no_data_found", ["P0002"]],
	["no_sql_json_item", ["22035"]],
	["non_numeric_sql_json_item", ["22036"]],
	["non_unique_keys_in_a_json_object", ["22037"]],
	["nonstandard_use_of_escape_character", ["22P06"]],
	["not_an_xml_document", ["2200L"]],
	["not_null_violation", ["23502"]],
	["null_value_no_indicator_parameter", ["22002"]],
	["null_value_not_allowed", ["22004", "39004"]],
	["numeric_value_out_of_range", ["22003"]],
	["object_in_use", ["55006"]],
	["object_not_in_prerequisite_state", ["55000"]],
	["operator_intervention", ["57000"]],
	["out_of_memory", ["53200"]],
	["plpgsql_error", ["P0000"]],
	["program_limit_exceeded", ["54000"]],
	["prohibited_sql_statement_attempted", ["2F003", "38003"]],
	["protocol_violation", ["08P01"]],
	["query_canceled", ["57014"]],
	["raise_exception", ["P0001"]],
	["read_only_sql_transaction", ["25006"]],
	["reading_sql_data_not_permitted", ["2F004", "38004"]],
	["reserved_name", ["42939"]],
	["restrict_violation", ["23001"]],
	["savepoint_exception", ["3B000"]],
	["schema_and_data_statement_mixing_not_supported", ["25007"]],
	["sequence_generator_limit_exceeded", ["2200H"]],
	["serialization_failure", ["40001"]],
	["singleton_sql_json_item_required", ["22038"]],
	["sql_json_array_not_found", ["22039"]],
	["sql_json_item_cannot_be_cast_to_target_type", ["2203G"]],
	["sql_json_member_not_found", ["2203A"]],
	["sql_json_number_not_found", ["2203B"]],
	["sql_json_object_not_found", ["2203C"]],
	["sql_json_scalar_required", ["2203F"]],
	["sql_routine_exception", ["2F000"]],
	["sql_statement_not_yet_complete", ["03000"]],
	["sqlclient_unable_to_establish_sqlconnection", ["08001"]],
	["sqlserver_rejected_establishment_of_sqlconnection", ["08004"]],
	["srf_protocol_violated", ["39P02"]],
	["stacked_diagnostics_accessed_without_active_handler", ["0Z002"]],
	["statement_completion_unknown", ["40003"]],
	["statement_too_complex", ["54001"]],
	["string_data_length_mismatch", ["22026"]],
	["string_data_right_truncation", ["22001"]],
	["substring_error", ["22011"]],
	["syntax_error", ["42601"]],
	["syntax_error_or_access_rule_violation", ["42000"]],
	["system_error", ["58000"]],
	["too_many_arguments", ["54023"]],
	["too_many_columns", ["54011"]],
	["too_many_connections", ["53300"]],
	["too_many_json_array_elements", ["2203D"]],
	["too_many_json_object_members", ["2203E"]],
	["too_many_rows", ["P0003"]],
	["transaction_integrity_constraint_violation", ["40002"]],
	["transaction_resolution_unknown", ["08007"]],
	["transaction_rollback", ["40000"]],
	["transaction_timeout", ["25P04"]],
	["trigger_protocol_violated", ["39P01"]],
	["triggered_action_exception", ["09000"]],
	["triggered_data_change_violation", ["27000"]],
	["trim_error", ["22027"]],
	["undefined_column", ["42703"]],
	["undefined_file", ["58P01"]],
	["undefined_function", ["42883"]],
	["undefined_object", ["42704"]],
	["undefined_parameter", ["42P02"]],
	["undefined_table", ["42P01"]],
	["unique_violation", ["23505"]],
	["unsafe_new_enum_value_usage", ["55P04"]],
	["unterminated_c_string", ["22024"]],
	["untranslatable_character", ["22P05"]],
	["windowing_error", ["42P20"]],
	["with_check_option_violation", ["44000"]],
	["wrong_object_type", ["42809"]],
	["zero_length_character_string", ["2200F"]]
]);
//#endregion
//#region src/dialects/postgres/procedures/keywords.ts
/**
* PostgreSQL keyword sets from pg_get_keywords() (PostgreSQL 16, plus the
* json_... and merge_action additions from 17 as a conservative superset).
* Params and locals never collide — they are emitted with p_/v_ prefixes —
* but procedure names, table names and record field names are emitted
* verbatim, and each position rejects a DIFFERENT keyword category
* (spec invariant 2):
*
*   routine names — bare func_name is IDENT | unreserved | type_func_name(T),
*                   so R and C keywords are invalid (T is fine: PG itself
*                   ships functions named left/right/like);
*   table names   — ColId is IDENT | unreserved | col_name(C),
*                   so R and T keywords are invalid.
*
* Regenerate with:
*   SELECT word, catcode FROM pg_get_keywords() WHERE catcode IN ('R','T','C') ORDER BY word;
*/
/** catcode R — fully reserved. */
const RESERVED = [
	"all",
	"analyse",
	"analyze",
	"and",
	"any",
	"array",
	"as",
	"asc",
	"asymmetric",
	"both",
	"case",
	"cast",
	"check",
	"collate",
	"column",
	"constraint",
	"create",
	"current_catalog",
	"current_date",
	"current_role",
	"current_time",
	"current_timestamp",
	"current_user",
	"default",
	"deferrable",
	"desc",
	"distinct",
	"do",
	"else",
	"end",
	"except",
	"false",
	"fetch",
	"for",
	"foreign",
	"from",
	"grant",
	"group",
	"having",
	"in",
	"initially",
	"intersect",
	"into",
	"lateral",
	"leading",
	"limit",
	"localtime",
	"localtimestamp",
	"not",
	"null",
	"offset",
	"on",
	"only",
	"or",
	"order",
	"placing",
	"primary",
	"references",
	"returning",
	"select",
	"session_user",
	"some",
	"symmetric",
	"system_user",
	"table",
	"then",
	"to",
	"trailing",
	"true",
	"union",
	"unique",
	"user",
	"using",
	"variadic",
	"when",
	"where",
	"window",
	"with"
];
/** catcode T — reserved, but CAN be a function or type name. */
const TYPE_FUNC_NAME = [
	"authorization",
	"binary",
	"collation",
	"concurrently",
	"cross",
	"current_schema",
	"freeze",
	"full",
	"ilike",
	"inner",
	"is",
	"isnull",
	"join",
	"left",
	"like",
	"natural",
	"notnull",
	"outer",
	"overlaps",
	"right",
	"similar",
	"tablesample",
	"verbose"
];
/** catcode C — col_name keywords: legal column/table names, ILLEGAL bare routine names. */
const COL_NAME = [
	"between",
	"bigint",
	"bit",
	"boolean",
	"char",
	"character",
	"coalesce",
	"dec",
	"decimal",
	"exists",
	"extract",
	"float",
	"greatest",
	"grouping",
	"inout",
	"int",
	"integer",
	"interval",
	"json",
	"json_array",
	"json_arrayagg",
	"json_exists",
	"json_object",
	"json_objectagg",
	"json_query",
	"json_scalar",
	"json_serialize",
	"json_table",
	"json_value",
	"least",
	"merge_action",
	"national",
	"nchar",
	"none",
	"normalize",
	"nullif",
	"numeric",
	"out",
	"overlay",
	"position",
	"precision",
	"real",
	"row",
	"setof",
	"smallint",
	"substring",
	"time",
	"timestamp",
	"treat",
	"trim",
	"values",
	"varchar",
	"xmlattributes",
	"xmlconcat",
	"xmlelement",
	"xmlexists",
	"xmlforest",
	"xmlnamespaces",
	"xmlparse",
	"xmlpi",
	"xmlroot",
	"xmlserialize",
	"xmltable"
];
/** Words that cannot be a bare CREATE PROCEDURE name (R ∪ C). */
const INVALID_ROUTINE_NAME_KEYWORDS = /* @__PURE__ */ new Set([...RESERVED, ...COL_NAME]);
/** Words that cannot be a bare table name in FROM position (R ∪ T). */
const INVALID_TABLE_NAME_KEYWORDS = /* @__PURE__ */ new Set([...RESERVED, ...TYPE_FUNC_NAME]);
/** Every keyword — used where any keyword would misbind (record field names). */
const ALL_KEYWORDS = /* @__PURE__ */ new Set([
	...RESERVED,
	...TYPE_FUNC_NAME,
	...COL_NAME
]);
//#endregion
//#region src/dialects/postgres/procedures/visitor.ts
/** err.<field> → GET STACKED DIAGNOSTICS item. `code` is the matched condition. */
const ERR_FIELDS = /* @__PURE__ */ new Map([
	["code", "code"],
	["sqlstate", "RETURNED_SQLSTATE"],
	["message", "MESSAGE_TEXT"],
	["detail", "PG_EXCEPTION_DETAIL"],
	["hint", "PG_EXCEPTION_HINT"],
	["constraint", "CONSTRAINT_NAME"],
	["table", "TABLE_NAME"],
	["column", "COLUMN_NAME"]
]);
/** Per-procedure state: the single hoisted DECLARE block and name registries. */
var ProcContext = class {
	decls = [];
	/** Source-level names → declaring node. One namespace per procedure (invariant 5). */
	declared = /* @__PURE__ */ new Map();
	/** Lowercase-folded emitted name → original spelling (unquoted PG identifiers fold to lowercase). */
	emittedLower = /* @__PURE__ */ new Map();
	/** maybe-one vars currently guarded by an enclosing `if (x.found)`. */
	guarded = /* @__PURE__ */ new Set();
	/** Bound cursors not yet consumed by a for..of (must be empty at the end). */
	pendingCursors = /* @__PURE__ */ new Set();
	/** Qualified names of drizzle tables referenced in this procedure. */
	dependsOn = /* @__PURE__ */ new Set();
	/** Inferred return shape — defined by the first `return { ... }` site. */
	returnShape = void 0;
	/** First bare `return;` seen — valued and bare returns cannot mix. */
	firstBareReturn = void 0;
	/** Number of enclosing loops (while / for..of) — gates break/continue. */
	loopDepth = 0;
	/** Enclosing ctx.try() bodies, innermost last. */
	tryFrames = [];
	/** Counter for unbound try statements' synthesized names. */
	tryCount = 0;
	/** The procedure's body AST — used for use-before-declare detection. */
	bodyNode = void 0;
};
var Scope = class Scope {
	ctx;
	parent;
	vars = /* @__PURE__ */ new Map();
	constructor(ctx, parent) {
		this.ctx = ctx;
		this.parent = parent;
	}
	lookup(name) {
		return this.vars.get(name) ?? this.parent?.lookup(name);
	}
	set(info) {
		this.vars.set(info.name, info);
	}
	child() {
		return new Scope(this.ctx, this);
	}
};
const DSL_HINT = "the DSL lives on the ctx parameter: ctx.sql`...`, ctx.lockRowsOrdered(), ctx.notice(), ctx.warning(), ctx.commit(), ctx.rollback(), ctx.try(), ctx.isNull(), ctx.coalesce() (destructure it: const { sql } = ctx); plus throw new PgError()";
const CTX_DSL_MEMBERS = /* @__PURE__ */ new Set([
	"sql",
	"lockRowsOrdered",
	"notice",
	"warning",
	"commit",
	"rollback",
	"try",
	"isNull",
	"coalesce"
]);
const CTX_MEMBER_HINT = "ctx members: args, sql, lockRowsOrdered, notice, warning, commit, rollback, try, isNull, coalesce";
function family(t) {
	switch (t.pg) {
		case "integer":
		case "bigint":
		case "numeric": return "num";
		case "text": return "text";
		case "boolean": return "boolean";
		case "null": return "null";
	}
}
function compatible(a, b) {
	const fa = family(a);
	const fb = family(b);
	return fa === fb || fa === "null" || fb === "null";
}
/** numeric ⊃ bigint ⊃ integer — pick the wider side. */
function unifyNum(a, b) {
	const rank = {
		integer: 0,
		bigint: 1,
		numeric: 2
	};
	const pa = a.pg === "null" ? "integer" : a.pg;
	const pb = b.pg === "null" ? "integer" : b.pg;
	return (rank[pa] ?? 0) >= (rank[pb] ?? 0) ? pa : pb;
}
function escapeSqlString(value) {
	return `'${value.replaceAll("'", "''")}'`;
}
const MARKER_TO_PG = {
	int: "integer",
	numeric: "numeric",
	bigint_: "bigint",
	bigint64: "bigint",
	text: "text"
};
const PARAM_TYPE_NAMES = {
	int: "integer",
	bigint: "bigint",
	bigint64: "bigint",
	numeric: "numeric",
	text: "text",
	boolean: "boolean"
};
const PARAM_TYPE_HINT = "one of 'int' | 'bigint' | 'bigint64' | 'numeric' | 'text' | 'boolean'";
function isIdent(n) {
	return !!n && n.type === "Identifier";
}
/**
* An Identifier's span includes its type annotation in oxc (`x: int`);
* diagnostics should put the caret on the bare name only.
*/
function bareName(id) {
	return {
		type: "Identifier",
		start: id.start,
		end: id.start + id.name.length,
		name: id.name
	};
}
function isLiteralOfType(n, kind) {
	return !!n && n.type === "Literal" && typeof n.value === kind;
}
function isNullLiteral(n) {
	return n.type === "Literal" && n.value === null && n.raw === "null";
}
function isBigIntLiteral(n) {
	return n.type === "Literal" && typeof n.value === "bigint";
}
/** Non-computed member name, or undefined for computed/private members. */
function memberName(n) {
	if (n.computed || !isIdent(n.property)) return void 0;
	return n.property.name;
}
var WhitelistVisitor = class {
	imports;
	diags;
	schema;
	script;
	constructor(imports, diags, schema, script) {
		this.imports = imports;
		this.diags = diags;
		this.schema = schema;
		this.script = script;
	}
	getText(node) {
		return this.script.getText(node);
	}
	/** A local name resolves to a runtime import only when nothing shadows it. */
	resolveRuntimeImport(name, scope) {
		if (scope?.lookup(name)) return void 0;
		return this.imports.resolveRuntime(name);
	}
	/**
	* EXTRACTION, not whitelisting, at the file level: the compiler owns
	* procedure(...) scopes and leaves the rest of the file alone — procedure
	* definitions live alongside ordinary application code (which may import
	* and call them via the typed client). The strict whitelist applies
	* INSIDE procedure bodies only.
	*/
	visitSourceFile(program) {
		const procs = [];
		const seenNames = /* @__PURE__ */ new Map();
		const procedureLocals = /* @__PURE__ */ new Set();
		for (const stmt of program.body) {
			if (stmt.type !== "ImportDeclaration") continue;
			for (const spec of stmt.specifiers ?? []) if (spec.type === "ImportSpecifier" && this.imports.resolveRuntime(spec.local.name) === "procedure") procedureLocals.add(spec.local.name);
		}
		const schemaOfCall = (node) => {
			if (node.type !== "CallExpression" || !isIdent(node.callee)) return void 0;
			if (!this.imports.isRuntimeExport(node.callee.name, "pgSchema")) return void 0;
			const [arg] = node.arguments ?? [];
			return arg && isLiteralOfType(arg, "string") ? arg.value : void 0;
		};
		const localSchemas = /* @__PURE__ */ new Map();
		for (const stmt of program.body) {
			const decl = stmt.type === "ExportNamedDeclaration" ? stmt.declaration : stmt;
			if (decl?.type !== "VariableDeclaration") continue;
			for (const d of decl.declarations) {
				const schema = isIdent(d.id) && d.init ? schemaOfCall(d.init) : void 0;
				if (schema !== void 0) localSchemas.set(d.id.name, schema);
			}
		}
		const schemaOf = (object, shadowed) => {
			if (!isIdent(object)) return schemaOfCall(object);
			if (shadowed.has(object.name)) return void 0;
			return localSchemas.get(object.name) ?? this.schema.resolveSchema(this.imports, object.name);
		};
		const collectBindings = (node, into) => {
			if (node.type === "VariableDeclaration") for (const d of node.declarations) collectPatternNames(d.id, into);
			else if (node.type === "FunctionDeclaration" || node.type === "ClassDeclaration") {
				if (isIdent(node.id)) into.add(node.id.name);
			}
		};
		const walk = (node, shadowed) => {
			if (node.type === "CallExpression" && isIdent(node.callee) && procedureLocals.has(node.callee.name) && !shadowed.has(node.callee.name)) {
				const ir = this.visitProcedure(node, seenNames, void 0);
				if (ir) procs.push(ir);
				return;
			}
			if (node.type === "CallExpression" && node.callee.type === "MemberExpression" && memberName(node.callee) === "procedure") {
				const schema = schemaOf(node.callee.object, shadowed);
				if (schema !== void 0) {
					const ir = this.visitProcedure(node, seenNames, schema);
					if (ir) procs.push(ir);
					return;
				}
			}
			let inner = shadowed;
			if (node.type === "FunctionDeclaration" || node.type === "FunctionExpression" || node.type === "ArrowFunctionExpression") {
				const next = new Set(shadowed);
				for (const p of node.params ?? []) collectPatternNames(p, next);
				forEachChildNode(node, (c) => collectBindings(c, next));
				inner = next;
			}
			forEachChildNode(node, (c) => walk(c, inner));
		};
		const topShadowed = /* @__PURE__ */ new Set();
		for (const stmt of program.body) collectBindings(stmt, topShadowed);
		for (const name of procedureLocals) topShadowed.delete(name);
		for (const name of localSchemas.keys()) topShadowed.delete(name);
		for (const stmt of program.body) walk(stmt, topShadowed);
		return procs;
	}
	visitProcedure(call, seenNames, schema) {
		const callArgs = call.arguments ?? [];
		if (callArgs.length !== 3) {
			this.diags.error(call, Codes.BadProcedureShape, "procedure() takes exactly three arguments: (name, params, body)");
			return;
		}
		const [nameArg, paramsArg, bodyArg] = callArgs;
		if (!isLiteralOfType(nameArg, "string")) {
			this.diags.error(nameArg, Codes.BadProcedureShape, "the procedure name must be a string literal", "e.g. procedure('transfer', { ... }, (ctx) => { ... })");
			return;
		}
		const nameNode = nameArg;
		const name = nameArg.value;
		if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) this.diags.error(nameNode, Codes.InvalidName, `procedure name '${name}' is not a valid unquoted PostgreSQL identifier`, "PostgreSQL identifiers start with a letter or underscore and contain only letters, digits and underscores");
		else if (INVALID_ROUTINE_NAME_KEYWORDS.has(name.toLowerCase())) this.diags.error(nameNode, Codes.ReservedName, `procedure name '${name}' is a reserved SQL keyword`, "rename the procedure — PostgreSQL rejects it as a bare routine name");
		else {
			const folded = `${schema ?? ""}.${name.toLowerCase()}`;
			const prior = seenNames.get(folded);
			if (prior !== void 0) this.diags.error(nameNode, Codes.NameCollision, `procedure name '${name}' collides with '${prior}' — unquoted PostgreSQL identifiers fold to lowercase`, "the later CREATE OR REPLACE would silently replace the earlier procedure; rename one of them");
			else seenNames.set(folded, name);
		}
		const ctx = new ProcContext();
		const scope = new Scope(ctx);
		const params = [];
		const paramInfos = /* @__PURE__ */ new Map();
		if (paramsArg.type !== "ObjectExpression") this.diags.error(paramsArg, Codes.BadProcedureShape, "the params argument must be an inline object literal", "e.g. { from: 'bigint', to: 'bigint', amount: 'numeric' }");
		else {
			let sawDefault = false;
			for (const prop of paramsArg.properties) {
				if (prop.type !== "Property" || prop.shorthand || prop.method || prop.kind !== "init") {
					this.diags.error(prop, Codes.BadProcedureShape, "params must be `name: '<sql type>'` pairs", "shorthand, spread and methods are not supported");
					continue;
				}
				const pNameNode = prop.key;
				const pName = isIdent(pNameNode) ? pNameNode.name : void 0;
				if (prop.computed || !pName || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(pName)) {
					this.diags.error(pNameNode, Codes.BadProcedureShape, "parameter names must be plain identifiers");
					continue;
				}
				let typeNode = prop.value;
				let defaultNode;
				if (typeNode.type === "ObjectExpression") {
					const spec = this.parseParamSpec(typeNode);
					if (!spec) continue;
					typeNode = spec.type;
					defaultNode = spec.default;
				}
				if (!isLiteralOfType(typeNode, "string")) {
					this.diags.error(typeNode, Codes.BadProcedureShape, "parameter types are string literals", `e.g. { from: 'bigint', amount: 'numeric' } — ${PARAM_TYPE_HINT}`);
					continue;
				}
				const pg = PARAM_TYPE_NAMES[typeNode.value];
				if (!pg) {
					this.diags.error(typeNode, Codes.BadProcedureShape, `'${typeNode.value}' is not a SQL type name`, PARAM_TYPE_HINT);
					continue;
				}
				if (paramInfos.has(pName)) {
					this.diags.error(pNameNode, Codes.Redeclaration, `duplicate parameter '${pName}'`);
					continue;
				}
				let defaultSql;
				if (defaultNode) {
					defaultSql = this.renderParamDefault(defaultNode, typeNode.value);
					if (defaultSql === void 0) continue;
				} else if (sawDefault) {
					this.diags.error(prop, Codes.BadProcedureShape, `parameter '${pName}' needs a default: it follows a parameter that has one`, "move parameters with defaults to the end of the params object");
					continue;
				}
				if (defaultSql !== void 0) sawDefault = true;
				const info = {
					kind: "param",
					name: pName,
					emitted: `p_${pName}`,
					type: {
						pg,
						nullable: defaultSql === "NULL"
					}
				};
				if (this.reserveEmitted(ctx, pNameNode, pName, [info.emitted])) {
					paramInfos.set(pName, info);
					params.push({
						emitted: info.emitted,
						type: pg,
						...defaultSql !== void 0 ? { default: defaultSql } : {}
					});
				}
			}
		}
		if (bodyArg.type !== "ArrowFunctionExpression") {
			this.diags.error(bodyArg, Codes.BadProcedureShape, "the body must be an inline arrow function");
			return;
		}
		this.bindBodyParams(bodyArg, scope, paramInfos);
		const bodyNode = bodyArg.body;
		if (bodyNode.type !== "BlockStatement" && bodyNode.type !== "FunctionBody") {
			this.diags.error(bodyNode, Codes.BadProcedureShape, "the body must be a block", "write (args) => { ... }");
			return;
		}
		ctx.bodyNode = bodyNode;
		const body = this.visitStatements(bodyNode.body ?? bodyNode.statements, scope);
		for (const cursor of ctx.pendingCursors) this.diags.error(cursor.declNode, Codes.BadSqlUse, `cursor '${cursor.name}' is never iterated — its query would never run`, `iterate it: for (const row of ${cursor.name}) { ... }`);
		const returns = [];
		if (ctx.returnShape) {
			for (const [key, slot] of ctx.returnShape) returns.push({
				key,
				emitted: slot.emitted,
				type: slot.type.pg
			});
			if (!this.stmtsTerminate(body)) this.diags.error(nameNode, Codes.BadProcedureShape, `not every code path in '${name}' returns a value`, "end every branch with return { ... } or throw new PgError(...)");
		}
		return {
			name,
			...schema !== void 0 ? { schema } : {},
			dependsOn: [...ctx.dependsOn].sort(),
			params,
			returns,
			decls: ctx.decls,
			body
		};
	}
	/** `(ctx) => ...` or `({ args, sql, notice }) => ...`. */
	bindBodyParams(arrow, scope, paramInfos) {
		if (arrow.async) this.diags.error(arrow, Codes.UnsupportedSyntax, "async procedures are not supported", "PL/pgSQL is synchronous");
		const parameters = arrow.params ?? [];
		if (parameters.length === 0) return;
		if (parameters.length > 1) {
			this.diags.error(parameters[1], Codes.BadProcedureShape, "the body takes a single ctx parameter");
			return;
		}
		let binding = parameters[0];
		if (binding.type === "AssignmentPattern") {
			this.diags.error(binding.right, Codes.BadProcedureShape, "destructure without renaming, defaults or rest", "the ctx is always supplied by the compiler — parameter defaults are not supported");
			return;
		}
		if (binding.optional) {
			this.diags.error(binding, Codes.BadProcedureShape, "the ctx parameter cannot be optional");
			return;
		}
		if (isIdent(binding)) {
			this.declareName(scope, binding, {
				kind: "ctx",
				name: binding.name,
				emitted: "",
				params: paramInfos
			}, []);
			return;
		}
		if (binding.type !== "ObjectPattern") {
			this.diags.error(binding, Codes.BadProcedureShape, "the ctx parameter must be a plain identifier or a destructuring pattern", "write (ctx) => { ... ctx.sql`...` ... } or ({ args, sql }) => { ... }");
			return;
		}
		this.bindCtxPattern(binding, paramInfos, scope);
	}
	/** `{ args, sql, notice }` — plain shorthand elements naming ctx members. */
	bindCtxPattern(pattern, paramInfos, scope) {
		for (const element of pattern.properties) {
			const eName = element.type === "Property" ? element.value : void 0;
			if (element.type !== "Property" || !element.shorthand || !isIdent(eName)) {
				this.diags.error(element, Codes.BadProcedureShape, "destructure without renaming, defaults or rest");
				continue;
			}
			const memberNameText = eName.name;
			if (memberNameText === "args") {
				this.declareName(scope, eName, {
					kind: "args",
					name: "args",
					emitted: "",
					params: paramInfos
				}, []);
				continue;
			}
			if (CTX_DSL_MEMBERS.has(memberNameText)) {
				this.declareName(scope, eName, {
					kind: "dsl",
					name: memberNameText,
					emitted: "",
					fn: memberNameText
				}, []);
				continue;
			}
			this.diags.error(eName, Codes.BadProcedureShape, `'${memberNameText}' is not a ctx member`, CTX_MEMBER_HINT);
		}
	}
	/** `{ from, to }` — plain shorthand elements naming declared params. */
	bindArgsPattern(pattern, paramInfos, scope) {
		for (const element of pattern.properties) {
			const eName = element.type === "Property" ? element.value : void 0;
			if (element.type !== "Property" || !element.shorthand || !isIdent(eName)) {
				this.diags.error(element, Codes.BadProcedureShape, "destructure without renaming, defaults or rest");
				continue;
			}
			const info = paramInfos.get(eName.name);
			if (!info) {
				this.diags.error(eName, Codes.BadProcedureShape, `'${eName.name}' is not a declared parameter`);
				continue;
			}
			this.declareName(scope, eName, info, []);
		}
	}
	/** `{ type: 'int', default: 20 }` — exactly these two plain keys. */
	parseParamSpec(obj) {
		const found = /* @__PURE__ */ new Map();
		for (const prop of obj.properties) {
			const key = prop.type === "Property" && !prop.computed && !prop.shorthand && isIdent(prop.key) ? prop.key.name : void 0;
			if (!key || key !== "type" && key !== "default" || found.has(key)) {
				this.diags.error(prop, Codes.BadProcedureShape, "a parameter spec is { type: '<sql type>', default: <literal> }", "e.g. { limit: { type: 'int', default: 20 } }");
				return;
			}
			found.set(key, prop.value);
		}
		const type = found.get("type");
		const dflt = found.get("default");
		if (!type || !dflt) {
			this.diags.error(obj, Codes.BadProcedureShape, "a parameter spec needs both `type` and `default`", "parameters without a default are written as plain strings: { amount: 'numeric' }");
			return;
		}
		return {
			type,
			default: dflt
		};
	}
	/**
	* Default values are literals of the parameter's type (or null, which
	* makes the parameter nullable). Rendered to SQL text here.
	*/
	renderParamDefault(node, typeName) {
		let neg = "";
		let lit = node;
		if (node.type === "UnaryExpression" && node.operator === "-") {
			neg = "-";
			lit = node.argument;
		}
		const bad = () => {
			this.diags.error(node, Codes.TypeMismatch, `the default must be ${/^[aeiou]/.test(typeName) ? "an" : "a"} ${typeName} literal or null`, "defaults are emitted into the procedure signature — expressions are not supported");
		};
		if (lit.type !== "Literal") return bad();
		if (isNullLiteral(lit)) return neg ? bad() : "NULL";
		const raw = String(lit.raw ?? "").replaceAll("_", "");
		switch (typeName) {
			case "int":
			case "bigint": return typeof lit.value === "number" && /^[0-9]+$/.test(raw) ? neg + raw : bad();
			case "bigint64": return isBigIntLiteral(lit) && /^[0-9]+n$/.test(raw) ? neg + raw.slice(0, -1) : bad();
			case "numeric": return typeof lit.value === "number" && /^[0-9]+(\.[0-9]+)?$/.test(raw) ? neg + raw : bad();
			case "text": return !neg && typeof lit.value === "string" ? escapeSqlString(lit.value) : bad();
			case "boolean": return !neg && typeof lit.value === "boolean" ? lit.value ? "TRUE" : "FALSE" : bad();
			default: return bad();
		}
	}
	visitStatements(stmts, scope) {
		const out = [];
		const added = [];
		try {
			for (const stmt of stmts) {
				if (stmt.type === "IfStatement") {
					const after = [];
					out.push(...this.visitIf(stmt, scope, after));
					for (const g of after) if (!scope.ctx.guarded.has(g)) {
						scope.ctx.guarded.add(g);
						added.push(g);
					}
					continue;
				}
				out.push(...this.visitStatement(stmt, scope));
			}
		} finally {
			for (const g of added) scope.ctx.guarded.delete(g);
		}
		return out;
	}
	/** Does control never fall off the end of these statements? (return/throw/break/continue) */
	leavesBlock(stmts) {
		const last = stmts[stmts.length - 1];
		if (!last) return false;
		if (last.kind === "return" || last.kind === "raise" || last.kind === "exit" || last.kind === "continue") return true;
		if (last.kind === "if") return last.branches.every((b) => this.leavesBlock(b.body)) && last.elseBody !== void 0 && this.leavesBlock(last.elseBody);
		return false;
	}
	visitBlockOrStatement(stmt, scope) {
		if (stmt.type === "BlockStatement") return this.visitStatements(stmt.body, scope);
		return this.visitStatement(stmt, scope);
	}
	visitStatement(stmt, scope) {
		switch (stmt.type) {
			case "VariableDeclaration": return this.visitVariableStatement(stmt, scope);
			case "ExpressionStatement": return this.visitExpressionStatement(stmt, scope);
			case "IfStatement": return this.visitIf(stmt, scope);
			case "WhileStatement": {
				const cond = this.visitCondition(stmt.test, scope);
				scope.ctx.loopDepth++;
				const body = this.visitBlockOrStatement(stmt.body, scope.child());
				scope.ctx.loopDepth--;
				return cond ? [{
					kind: "while",
					cond: cond.expr,
					body
				}] : [];
			}
			case "BreakStatement":
			case "ContinueStatement": return this.visitLoopControl(stmt, scope);
			case "ForOfStatement": return this.visitForOf(stmt, scope);
			case "ThrowStatement": return this.visitThrow(stmt, scope);
			case "ReturnStatement": return this.visitReturn(stmt, scope);
		}
		this.diags.error(stmt, Codes.UnsupportedSyntax, `unsupported statement: ${stmt.type}`, this.statementHint(stmt));
		return [];
	}
	/**
	* `return { key: expr }` — the return type is INFERRED: the first valued
	* return defines the shape; every other site must unify with it (same
	* keys, compatible types — numeric family widens, nullability ORs). The
	* record compiles to OUT parameters assigned just before RETURN, and
	* visitProcedure enforces that every path terminates once any site
	* returns a value.
	*/
	visitReturn(stmt, scope) {
		const ctx = scope.ctx;
		const expr = stmt.argument;
		if (ctx.tryFrames.length > 0) {
			this.diags.error(stmt, Codes.BadProcedureShape, "inside ctx.try(), `return` may only be the last statement of the body", "restructure with if/else so the body ends in a single return { ... }");
			return [];
		}
		if (!expr) {
			if (ctx.returnShape) {
				this.diags.error(stmt, Codes.BadProcedureShape, "bare `return` cannot mix with valued returns", `this procedure returns { ${[...ctx.returnShape.keys()].join(", ")} }`);
				return [];
			}
			ctx.firstBareReturn ??= stmt;
			return [{ kind: "return" }];
		}
		if (ctx.firstBareReturn) {
			this.diags.error(stmt, Codes.BadProcedureShape, "valued returns cannot mix with bare `return`");
			return [];
		}
		if (expr.type !== "ObjectExpression") {
			this.diags.error(expr, Codes.BadProcedureShape, "procedures return a flat object of scalars", "wrap the value: return { newBalance: row.balance } — it compiles to INOUT parameters");
			return [];
		}
		const site = /* @__PURE__ */ new Map();
		let failed = false;
		for (const prop of expr.properties) {
			let keyNode;
			let valueExpr;
			if (prop.type === "Property" && !prop.computed && prop.kind === "init" && !prop.method) {
				keyNode = prop.key;
				valueExpr = prop.value;
			}
			if (!keyNode || !valueExpr || !isIdent(keyNode) || valueExpr.type === "AssignmentPattern") {
				this.diags.error(prop, Codes.BadProcedureShape, "return fields must be plain `key: expression` pairs");
				failed = true;
				continue;
			}
			const key = keyNode.name;
			if (site.has(key)) {
				this.diags.error(keyNode, Codes.BadProcedureShape, `duplicate return field '${key}'`);
				failed = true;
				continue;
			}
			const res = this.visitExpr(valueExpr, scope);
			if (!res) {
				failed = true;
				continue;
			}
			if (res.type.pg === "null") {
				this.diags.error(valueExpr, Codes.TypeMismatch, `cannot infer a SQL type for return field '${key}'`, "a bare null has no type — wrap it with coalesce(...) or return a typed expression");
				failed = true;
				continue;
			}
			site.set(key, {
				node: valueExpr,
				res
			});
		}
		if (failed) return [];
		if (site.size === 0) {
			this.diags.error(expr, Codes.BadProcedureShape, "return an empty object? use a bare `return;` instead");
			return [];
		}
		if (!ctx.returnShape) {
			const shape = /* @__PURE__ */ new Map();
			for (const [key, { node, res }] of site) {
				const emitted = quoteIdent(key);
				if (!this.reserveEmitted(ctx, node, key, [emitted])) return [];
				shape.set(key, {
					emitted,
					type: { ...res.type }
				});
			}
			ctx.returnShape = shape;
		} else {
			const expected = ctx.returnShape;
			if ([...expected.keys()].sort().join(",") !== [...site.keys()].sort().join(",")) {
				this.diags.error(expr, Codes.BadProcedureShape, `return shape mismatch: expected { ${[...expected.keys()].join(", ")} }, got { ${[...site.keys()].join(", ")} }`, "every return site must produce the same fields");
				return [];
			}
			for (const [key, slot] of expected) {
				const { node, res } = site.get(key);
				if (!compatible(slot.type, res.type)) {
					this.diags.error(node, Codes.TypeMismatch, `return field '${key}' has a different type at this return site`);
					return [];
				}
				slot.type = {
					pg: family(slot.type) === "num" && family(res.type) === "num" ? unifyNum(slot.type, res.type) : slot.type.pg,
					nullable: slot.type.nullable || res.type.nullable
				};
			}
		}
		const out = [];
		for (const [key, slot] of ctx.returnShape) out.push({
			kind: "assign",
			target: slot.emitted,
			expr: site.get(key).res.expr
		});
		out.push({ kind: "return" });
		return out;
	}
	/**
	* `break` → EXIT, `continue` → CONTINUE. Both target the innermost loop in
	* JS and PL/pgSQL alike, so unlabeled forms map 1:1. Labels are rejected
	* (LabeledStatement is not whitelisted). Neither counts as a terminator
	* for return-path analysis: control continues after/at the loop.
	*/
	visitLoopControl(stmt, scope) {
		const word = stmt.type === "BreakStatement" ? "break" : "continue";
		if (stmt.label) {
			this.diags.error(stmt, Codes.UnsupportedSyntax, `labeled ${word} is not supported`, `use an unlabeled ${word} (it targets the innermost loop)`);
			return [];
		}
		if (scope.ctx.loopDepth === 0) {
			if (scope.ctx.tryFrames.length > 0) this.diags.error(stmt, Codes.UnsupportedSyntax, `${word} cannot leave a ctx.try() body`, `test err after the try instead: if (err !== null) { ${word} }`);
			else this.diags.error(stmt, Codes.UnsupportedSyntax, `${word} outside a loop`);
			return [];
		}
		return [{ kind: stmt.type === "BreakStatement" ? "exit" : "continue" }];
	}
	/** Conservative terminator analysis over lowered statements. */
	stmtsTerminate(stmts) {
		const last = stmts[stmts.length - 1];
		if (!last) return false;
		if (last.kind === "return" || last.kind === "raise") return true;
		if (last.kind === "if") return last.branches.every((b) => this.stmtsTerminate(b.body)) && last.elseBody !== void 0 && this.stmtsTerminate(last.elseBody);
		return false;
	}
	statementHint(stmt) {
		switch (stmt.type) {
			case "ForStatement":
			case "ForInStatement": return "use while, or for..of over sql`...`.many<T>()";
			case "SwitchStatement": return "use if / else if";
			case "DoWhileStatement": return "use while";
			case "TryStatement": return "exception handling is not supported; throw new PgError(code, message) to abort";
			case "FunctionDeclaration":
			case "ClassDeclaration": return "nested declarations are not supported";
			case "BlockStatement": return "bare blocks have no PL/pgSQL equivalent (there is a single hoisted DECLARE block)";
			default: return;
		}
	}
	visitVariableStatement(stmt, scope) {
		const kind = stmt.kind;
		if (kind !== "const" && kind !== "let") {
			this.diags.error(stmt, Codes.UnsupportedSyntax, `'${kind}' declarations are not supported`, "use const or let");
			return [];
		}
		const out = [];
		for (const decl of stmt.declarations) {
			const init = decl.init;
			if (init?.type === "CallExpression" && this.resolveDslFn(init.callee, scope) === "try") {
				out.push(...this.visitTryDeclarator(decl, kind === "let", scope));
				continue;
			}
			const s = this.visitDeclarator(decl, kind === "let", scope);
			if (s) out.push(s);
		}
		return out;
	}
	/** `const { res, err } = ctx.try(...)` — renames allowed: `{ res: booking, err: e }`. */
	visitTryDeclarator(decl, mutable, scope) {
		const pattern = decl.id;
		const usage = "const { res, err } = ctx.try(() => { ... }, [...conditions])";
		if (mutable || pattern.type !== "ObjectPattern" || pattern.typeAnnotation) {
			this.diags.error(decl, Codes.UnsupportedSyntax, "destructure the ctx.try() result with const", usage);
			return [];
		}
		const names = {};
		for (const prop of pattern.properties) {
			const key = prop.type === "Property" && !prop.computed && isIdent(prop.key) ? prop.key.name : void 0;
			const value = prop.value;
			if (key !== "res" && key !== "err" || !isIdent(value) || names[key]) {
				this.diags.error(prop, Codes.UnsupportedSyntax, "the ctx.try() result has exactly two members: res and err", usage);
				return [];
			}
			names[key] = value;
		}
		return this.visitTry(decl.init, scope, names);
	}
	/**
	* ctx.try(() => { ... }, ['unique_violation', 'P0409']) — see TryStmt.
	* The body runs in its own frame: loops do not continue through it,
	* commit()/rollback() and outer assignments are rejected, and its only
	* `return` is the trailing one (lowered to res assignments).
	*/
	visitTry(call, scope, names) {
		const ctx = scope.ctx;
		const usage = "ctx.try(() => { ... }, [...conditions])";
		const args = call.arguments ?? [];
		if (args.length !== 2) {
			this.diags.error(call, Codes.UnsupportedCall, "ctx.try() takes (body, conditions)", usage);
			return [];
		}
		const [fn, list] = args;
		if (fn.type !== "ArrowFunctionExpression" || fn.async || (fn.params ?? []).length > 0 || fn.body?.type !== "BlockStatement" && fn.body?.type !== "FunctionBody") {
			this.diags.error(fn, Codes.UnsupportedCall, "the ctx.try() body must be an inline `() => { ... }` arrow function", usage);
			return [];
		}
		const conditions = [];
		if (list.type !== "ArrayExpression" || list.elements.length === 0) {
			this.diags.error(list, Codes.UnsupportedCall, "ctx.try() needs a non-empty inline list of conditions to catch", "e.g. ['unique_violation', 'P0409'] — a catch-all would also swallow deadlocks and bugs");
			return [];
		}
		let failed = false;
		for (const el of list.elements) {
			if (!el || !isLiteralOfType(el, "string")) {
				this.diags.error(el ?? list, Codes.UnsupportedCall, "conditions are string literals", "a condition name ('unique_violation') or a SQLSTATE ('23505')");
				failed = true;
				continue;
			}
			const c = el.value;
			if (c === "others") {
				this.diags.error(el, Codes.UnsupportedCall, "'others' cannot be caught", "list the conditions you handle — a catch-all would also swallow deadlocks and bugs");
				failed = true;
			} else if (!PG_CONDITIONS.has(c) && !/^[0-9A-Z]{5}$/.test(c)) {
				this.diags.error(el, Codes.UnsupportedCall, `unknown condition '${c}'`, "use a PL/pgSQL condition name (unique_violation, foreign_key_violation, ...) or a 5-character SQLSTATE");
				failed = true;
			} else if (/^[0-9A-Z]{5}$/.test(c) && /^0[0-2]/.test(c)) {
				this.diags.error(el, Codes.UnsupportedCall, `SQLSTATE '${c}' is not an error (classes 00–02 are success/warning/no-data)`);
				failed = true;
			} else if (conditions.includes(c)) {
				this.diags.error(el, Codes.UnsupportedCall, `duplicate condition '${c}'`);
				failed = true;
			} else conditions.push(c);
		}
		if (failed) return [];
		const bodyNodes = (fn.body.body ?? fn.body.statements).slice();
		const trailingReturn = bodyNodes[bodyNodes.length - 1]?.type === "ReturnStatement" ? bodyNodes.pop() : void 0;
		const frame = {
			declared: /* @__PURE__ */ new Set(),
			trailingReturn
		};
		const savedLoopDepth = ctx.loopDepth;
		ctx.loopDepth = 0;
		ctx.tryFrames.push(frame);
		const inner = scope.child();
		let body;
		let returned;
		try {
			body = this.visitStatements(bodyNodes, inner);
			if (trailingReturn?.argument) returned = this.visitTryReturn(trailingReturn, inner);
		} finally {
			ctx.tryFrames.pop();
			ctx.loopDepth = savedLoopDepth;
		}
		if (trailingReturn?.argument && !returned) return [];
		const stmt = {
			kind: "try",
			body,
			conditions
		};
		const out = [];
		let resVar;
		if (names?.res) {
			const resName = names.res.name;
			const fields = returned ? /* @__PURE__ */ new Map() : void 0;
			if (returned && fields) for (const [key, r] of returned) fields.set(key, {
				emitted: `v_${resName}__${key}`,
				type: { ...r.type }
			});
			resVar = {
				kind: "try-res",
				name: resName,
				emitted: "",
				fields
			};
			if (!this.declareName(scope, names.res, resVar, [...fields?.values() ?? []].map((f) => f.emitted))) return [];
			if (fields) {
				for (const f of fields.values()) ctx.decls.push({
					emitted: f.emitted,
					type: f.type.pg
				});
				stmt.res = {
					name: resName,
					fields: [...fields].map(([key, f]) => ({
						key,
						emitted: f.emitted
					}))
				};
				for (const [key, f] of fields) body.push({
					kind: "assign",
					target: f.emitted,
					expr: returned.get(key).expr
				});
			}
		}
		if (names?.err) {
			const errName = names.err.name;
			const codeVar = `v_${errName}__code`;
			const errVar = {
				kind: "try-err",
				name: errName,
				emitted: "",
				stmt,
				res: resVar
			};
			const reserved = [...ERR_FIELDS.keys()].map((f) => `v_${errName}__${f}`);
			if (!this.declareName(scope, names.err, errVar, reserved)) return [];
			ctx.decls.push({
				emitted: codeVar,
				type: "text"
			});
			stmt.err = {
				name: errName,
				codeVar,
				items: []
			};
			out.push({
				kind: "assign",
				target: codeVar,
				expr: {
					kind: "literal",
					sql: "NULL"
				}
			});
		}
		out.push(stmt);
		return out;
	}
	/** The trailing `return { ... }` of a ctx.try() body: flat scalar fields. */
	visitTryReturn(ret, scope) {
		const expr = ret.argument;
		if (expr.type !== "ObjectExpression") {
			this.diags.error(expr, Codes.BadProcedureShape, "ctx.try() bodies return a flat object of scalars", "return { id: row.id }");
			return;
		}
		const out = /* @__PURE__ */ new Map();
		for (const prop of expr.properties) {
			if (!(prop.type === "Property" && !prop.computed && prop.kind === "init" && !prop.method && isIdent(prop.key))) {
				this.diags.error(prop, Codes.BadProcedureShape, "return fields must be plain `key: expression` pairs");
				return;
			}
			const key = prop.key.name;
			if (!/^[a-z_][a-z0-9_]*$/.test(key) || out.has(key)) {
				this.diags.error(prop.key, Codes.BadProcedureShape, `return field '${key}' must be a unique lowercase identifier`);
				return;
			}
			const res = this.visitExpr(prop.value, scope);
			if (!res) return void 0;
			if (res.type.pg === "null") {
				this.diags.error(prop.value, Codes.TypeMismatch, `cannot infer a SQL type for return field '${key}'`);
				return;
			}
			out.set(key, res);
		}
		return out;
	}
	visitDeclarator(decl, mutable, scope) {
		const nameNode = decl.id;
		const typeAnnotationNode = nameNode.typeAnnotation?.typeAnnotation;
		if (nameNode.type === "ObjectPattern") {
			const init = decl.init;
			let source;
			if (init && isIdent(init)) {
				const info = scope.lookup(init.name);
				if (info?.kind === "ctx" || info?.kind === "args") source = {
					kind: info.kind,
					params: info.params
				};
			} else if (init && init.type === "MemberExpression" && isIdent(init.object)) {
				const info = scope.lookup(init.object.name);
				if (info?.kind === "ctx" && memberName(init) === "args" && !this.rejectOptionalChain(init)) source = {
					kind: "args",
					params: info.params
				};
			}
			if (source) {
				if (mutable) this.diags.error(decl, Codes.UnsupportedSyntax, `destructure the ${source.kind} object with const`);
				else if (typeAnnotationNode) this.diags.error(typeAnnotationNode, Codes.UnsupportedSyntax, `omit the type annotation when destructuring the ${source.kind} object`);
				else if (source.kind === "ctx") this.bindCtxPattern(nameNode, source.params, scope);
				else this.bindArgsPattern(nameNode, source.params, scope);
				return;
			}
		}
		if (!isIdent(nameNode)) {
			this.diags.error(nameNode, Codes.UnsupportedSyntax, "destructuring declarations are not supported", "only `const { ... } = <args>` is supported — read row fields individually: const balance = row.balance");
			return;
		}
		const name = nameNode.name;
		const init = decl.init;
		if (!init) {
			this.diags.error(decl, Codes.MissingInitializer, `'${name}' must be initialized`, "locals are declared in the hoisted DECLARE block and assigned here; an unassigned local would be NULL");
			return;
		}
		if (init.type === "TaggedTemplateExpression" && this.isSqlTag(init.tag, scope)) return this.bindSqlResult(decl, nameNode, init, mutable, scope, typeAnnotationNode);
		const chained = this.asSqlChain(init, scope);
		if (chained) return this.bindSqlChain(decl, nameNode, chained.method, chained.call, chained.template, mutable, scope, typeAnnotationNode);
		const exprRes = this.visitExpr(init, scope);
		const annotated = typeAnnotationNode ? this.resolveTypeAnnotation(typeAnnotationNode) : void 0;
		if (!exprRes) return void 0;
		let type;
		if (annotated) {
			if (!compatible(annotated, exprRes.type)) this.diags.error(init, Codes.TypeMismatch, `initializer type does not match the declared type of '${name}'`);
			if (exprRes.type.nullable && !annotated.nullable) {
				this.diags.error(init, Codes.TypeMismatch, `initializer of '${name}' may be NULL but its declared type is not nullable`, "declare it as `T | null`, or wrap the initializer with coalesce(...)");
				return;
			}
			type = annotated;
		} else if (typeAnnotationNode) return;
		else {
			if (isNumericLiteralish(init)) {
				this.diags.error(init, Codes.BareNumber, "a bare numeric literal is ambiguous — is it int or numeric?", `annotate the declaration: const ${name}: int = ${this.getText(init)} (or numeric)`);
				return;
			}
			if (exprRes.type.pg === "null") {
				this.diags.error(init, Codes.UnsupportedSyntax, "null literals are only supported inside coalesce(...)");
				return;
			}
			type = exprRes.type;
		}
		const info = {
			kind: "local",
			name,
			emitted: `v_${name}`,
			type,
			mutable
		};
		if (!this.declareName(scope, bareName(nameNode), info, [info.emitted])) return void 0;
		scope.ctx.decls.push({
			emitted: info.emitted,
			type: type.pg
		});
		return {
			kind: "assign",
			target: info.emitted,
			expr: exprRes.expr
		};
	}
	/** const debit = sql`...` → statement + GET DIAGNOSTICS, ONE node (invariant 1). */
	bindSqlResult(decl, nameNode, tagged, mutable, scope, typeAnnotationNode) {
		if (mutable) {
			this.diags.error(decl, Codes.BadSqlUse, "bind sql results with const", "the bound row count is captured once");
			return;
		}
		if (typeAnnotationNode) this.diags.error(typeAnnotationNode, Codes.BadSqlUse, "omit the type annotation on sql bindings");
		const sql = this.visitSqlTemplate(tagged, scope);
		if (!sql) return void 0;
		const name = nameNode.name;
		const info = {
			kind: "sql-result",
			name,
			emitted: `v_${name}`,
			countVar: `v_${name}__count`
		};
		if (!this.declareName(scope, nameNode, info, [info.emitted, info.countVar])) return void 0;
		scope.ctx.decls.push({
			emitted: info.countVar,
			type: "bigint"
		});
		return {
			kind: "sql",
			sql,
			result: { countVar: info.countVar }
		};
	}
	/** Recognizes sql`...`.one/.maybeOne/.many — chained DIRECTLY on the template. */
	asSqlChain(node, scope) {
		if (node.type !== "CallExpression") return void 0;
		const callee = node.callee;
		if (callee.type !== "MemberExpression") return void 0;
		const object = callee.object;
		if (object.type !== "TaggedTemplateExpression" || !this.isSqlTag(object.tag, scope)) return void 0;
		const method = memberName(callee);
		if (method !== "one" && method !== "maybeOne" && method !== "many") return void 0;
		return {
			method,
			call: node,
			template: object
		};
	}
	bindSqlChain(decl, nameNode, method, call, template, mutable, scope, typeAnnotationNode) {
		if (this.rejectOptionalChain(call) || this.rejectOptionalChain(call.callee)) return void 0;
		if (method === "many") {
			if (mutable) {
				this.diags.error(decl, Codes.BadSqlUse, "bind cursors with const");
				return;
			}
			if (typeAnnotationNode) {
				this.diags.error(typeAnnotationNode, Codes.BadSqlUse, "omit the type annotation on cursor bindings");
				return;
			}
			const cursorFields = this.parseOptionalRowType(call);
			if (cursorFields === null) return void 0;
			const cursorSql = this.visitSqlTemplate(template, scope);
			if (!cursorSql || !this.requireRowReturning(template, cursorSql)) return void 0;
			const cursorName = nameNode.name;
			const cursor = {
				kind: "cursor",
				name: cursorName,
				emitted: `v_${cursorName}`,
				sql: cursorSql,
				fields: cursorFields,
				consumed: false,
				declNode: nameNode
			};
			if (!this.declareName(scope, nameNode, cursor, [])) return void 0;
			scope.ctx.pendingCursors.add(cursor);
			return;
		}
		if (mutable) {
			this.diags.error(decl, Codes.BadSqlUse, "bind sql results with const");
			return;
		}
		const fields = this.parseRowTypeArgument(call);
		const sql = this.visitSqlTemplate(template, scope);
		if (!fields || !sql) return void 0;
		const name = nameNode.name;
		if (method === "one") {
			const info = {
				kind: "record",
				name,
				emitted: `v_${name}`,
				fields
			};
			if (!this.declareName(scope, nameNode, info, [info.emitted])) return void 0;
			scope.ctx.decls.push({
				emitted: info.emitted,
				type: "record"
			});
			return {
				kind: "sql-one",
				sql,
				into: info.emitted
			};
		}
		const info = {
			kind: "maybe-one",
			name,
			emitted: `v_${name}`,
			countVar: `v_${name}__count`,
			fields
		};
		if (!this.declareName(scope, nameNode, info, [info.emitted, info.countVar])) return void 0;
		scope.ctx.decls.push({
			emitted: info.emitted,
			type: "record"
		});
		scope.ctx.decls.push({
			emitted: info.countVar,
			type: "bigint"
		});
		return {
			kind: "sql-maybe-one",
			sql,
			into: info.emitted,
			countVar: info.countVar
		};
	}
	visitExpressionStatement(stmt, scope) {
		const expr = stmt.expression;
		if (expr.type === "TaggedTemplateExpression") {
			if (!this.isSqlTag(expr.tag, scope)) {
				this.diags.error(expr.tag, Codes.UnsupportedCall, "unsupported template tag", DSL_HINT);
				return [];
			}
			const sql = this.visitSqlTemplate(expr, scope);
			return sql ? [{
				kind: "sql",
				sql
			}] : [];
		}
		if (expr.type === "CallExpression") return this.visitCallStatement(expr, scope);
		if (expr.type === "ChainExpression") {
			this.rejectOptionalChain(expr);
			return [];
		}
		if (expr.type === "AssignmentExpression") {
			const compound = {
				"+=": "+",
				"-=": "-",
				"*=": "*",
				"/=": "/"
			};
			if (expr.operator === "=" || compound[expr.operator]) return this.visitAssignment(expr, compound[expr.operator], scope);
		}
		if (expr.type === "UpdateExpression") {
			this.diags.error(expr, Codes.UnsupportedSyntax, "increment/decrement is not supported", "use x = x + 1");
			return [];
		}
		this.diags.error(stmt, Codes.UnsupportedSyntax, `unsupported statement: ${expr.type}`);
		return [];
	}
	visitCallStatement(call, scope) {
		const callee = call.callee;
		if (this.rejectOptionalChain(call) || this.rejectOptionalChain(callee)) return [];
		const dsl = this.resolveDslFn(callee, scope);
		if (dsl === "lockRowsOrdered") return this.visitLockRows(call, scope);
		if (dsl === "notice" || dsl === "warning") return this.visitNotice(call, scope, dsl);
		if (dsl === "try") return this.visitTry(call, scope, void 0);
		if (dsl === "commit" || dsl === "rollback") {
			if (scope.ctx.tryFrames.length > 0) {
				this.diags.error(call, Codes.UnsupportedCall, `${dsl}() is not allowed inside ctx.try()`, "Postgres cannot end a transaction inside an exception block (it runs as a subtransaction) — commit after the try");
				return [];
			}
			if ((call.arguments ?? []).length !== 0) {
				this.diags.error(call, Codes.UnsupportedCall, `${dsl}() takes no arguments`);
				return [];
			}
			return [{ kind: dsl }];
		}
		if (dsl === "sql") {
			this.diags.error(call, Codes.BadSqlUse, "sql is a template tag", "write sql`...`, not sql(...)");
			return [];
		}
		if (dsl === "isNull" || dsl === "coalesce") {
			this.diags.error(call, Codes.UnsupportedSyntax, `${dsl}() is an expression and has no effect as a statement`);
			return [];
		}
		if (isIdent(callee) && this.resolveRuntimeImport(callee.name, scope) === "procedure") {
			this.diags.error(call, Codes.BadProcedureShape, "procedures cannot be nested");
			return [];
		}
		if (callee.type === "MemberExpression") {
			const objText = this.getText(callee.object);
			const method = memberName(callee) ?? this.getText(callee.property);
			if (objText === "console") {
				this.diags.error(callee, Codes.ConsoleNotSupported, `console.${method} is not supported`, "use notice() → RAISE NOTICE");
				return [];
			}
			if (method === "many" && this.chainsOnSql(callee.object, scope)) {
				this.diags.error(call, Codes.ManyOutsideForOf, ".many() is only legal as a for..of target");
				return [];
			}
			if ((method === "one" || method === "maybeOne") && this.chainsOnSql(callee.object, scope)) {
				this.diags.error(call, Codes.BadSqlUse, `bind the result: const row = sql\`...\`.${method}<{...}>()`);
				return [];
			}
		}
		this.diags.error(call, Codes.UnsupportedCall, `'${this.getText(callee)}' does not resolve to a DSL primitive — arbitrary calls are not supported`, DSL_HINT);
		return [];
	}
	/**
	* Resolves a callable DSL member for BOTH spellings — `sql` (a binding
	* destructured from ctx, tracked in scope) and `ctx.sql` (member access
	* on the tracked ctx object). Either way the name is anchored: ctx is the
	* parameter of an import-resolved procedure() call, so member matching by
	* text is sound (same footing as .one/.maybeOne).
	*/
	resolveDslFn(node, scope) {
		if (isIdent(node)) {
			const info = scope.lookup(node.name);
			return info?.kind === "dsl" ? info.fn : void 0;
		}
		if (node.type === "MemberExpression" && !node.optional) {
			const object = node.object;
			if (isIdent(object)) {
				const info = scope.lookup(object.name);
				const member = memberName(node);
				if (info?.kind === "ctx" && member && CTX_DSL_MEMBERS.has(member)) return member;
			}
		}
	}
	isSqlTag(tag, scope) {
		return this.resolveDslFn(tag, scope) === "sql";
	}
	chainsOnSql(node, scope) {
		return node.type === "TaggedTemplateExpression" && this.isSqlTag(node.tag, scope);
	}
	/** ?. parses into ChainExpression/optional-flagged nodes — reject it explicitly. */
	rejectOptionalChain(node) {
		if (node.type === "ChainExpression" || node.optional === true) {
			this.diags.error(node, Codes.UnsupportedSyntax, "optional chaining (?.) is not supported", "DSL values are never nullish — use plain `.`; use isNull()/coalesce() for NULL handling");
			return true;
		}
		return false;
	}
	visitLockRows(call, scope) {
		const args = call.arguments ?? [];
		if (args.length !== 2) {
			this.diags.error(call, Codes.BadLockRows, "lockRowsOrdered() takes exactly (table, ids)");
			return [];
		}
		const [tableArg, idsArg] = args;
		if (!isLiteralOfType(tableArg, "string") || !/^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$/.test(tableArg.value)) {
			this.diags.error(tableArg, Codes.BadLockRows, "the table must be a plain string literal identifier", "e.g. lockRowsOrdered('accounts', [from, to])");
			return [];
		}
		const keywordSegment = tableArg.value.split(".").find((segment) => INVALID_TABLE_NAME_KEYWORDS.has(segment.toLowerCase()));
		if (keywordSegment) {
			this.diags.error(tableArg, Codes.BadLockRows, `'${keywordSegment}' is a reserved SQL keyword and cannot be used as a table name`, "rename the table, or add a quoting-aware schema qualification to the DSL first");
			return [];
		}
		if (idsArg.type !== "ArrayExpression") {
			this.diags.error(idsArg, Codes.BadLockRows, "the ids must be an inline array literal of identifiers");
			return [];
		}
		const elements = idsArg.elements ?? [];
		if (elements.length === 0) {
			this.diags.error(idsArg, Codes.BadLockRows, "the ids array must contain at least one identifier — IN () is not valid SQL", "e.g. lockRowsOrdered('accounts', [from, to])");
			return [];
		}
		const ids = [];
		for (const element of elements) {
			if (!element) continue;
			const res = this.visitExpr(element, scope);
			if (!res) continue;
			if (res.expr.kind !== "ident" || res.type.pg !== "integer" && res.type.pg !== "bigint") {
				this.diags.error(element, Codes.BadLockRows, "lock ids must be in-scope int or bigint identifiers", "numeric/text values cannot address integer row ids");
				continue;
			}
			ids.push(res.expr);
		}
		return [{
			kind: "lock-rows",
			table: tableArg.value,
			ids
		}];
	}
	/** notice(x) / warning(x): a string/template message, or any single scalar expression. */
	visitNotice(call, scope, fn) {
		const level = fn === "notice" ? "NOTICE" : "WARNING";
		const args = call.arguments ?? [];
		if (args.length !== 1) {
			this.diags.error(call, Codes.UnsupportedCall, `${fn}() takes exactly one argument`);
			return [];
		}
		const arg = args[0];
		if (isLiteralOfType(arg, "string") || arg.type === "TemplateLiteral") {
			const message = this.visitFormatText(arg, scope, "the message");
			return message ? [{
				kind: "notice",
				level,
				message
			}] : [];
		}
		const res = this.visitExpr(arg, scope);
		if (!res) return [];
		return [{
			kind: "notice",
			level,
			message: {
				parts: ["", ""],
				args: [res.expr]
			}
		}];
	}
	visitAssignment(expr, compoundOp, scope) {
		const left = expr.left;
		if (left.type === "MemberExpression") {
			const obj = left.object;
			const objInfo = isIdent(obj) ? scope.lookup(obj.name) : void 0;
			if (objInfo?.kind === "args") {
				this.diags.error(left, Codes.AssignToImmutable, "parameters are read-only", "copy into a local: let x = ...");
				return [];
			}
			if (objInfo?.kind === "ctx") {
				this.diags.error(left, Codes.AssignToImmutable, "ctx members are read-only", "copy into a local: let x = ...");
				return [];
			}
			if (obj.type === "MemberExpression") {
				const inner = obj.object;
				if ((isIdent(inner) ? scope.lookup(inner.name) : void 0)?.kind === "ctx" && memberName(obj) === "args") {
					this.diags.error(left, Codes.AssignToImmutable, "parameters are read-only", "copy into a local: let x = ...");
					return [];
				}
			}
		}
		if (!isIdent(left)) {
			this.diags.error(left, Codes.UnsupportedSyntax, "only plain locals can be assigned");
			return [];
		}
		const info = scope.lookup(left.name);
		if (!info) {
			this.diags.error(left, Codes.UnknownIdentifier, `unknown identifier '${left.name}'`);
			return [];
		}
		if (info.kind === "param") {
			this.diags.error(left, Codes.AssignToImmutable, "parameters are read-only", "copy into a local: let x = ...");
			return [];
		}
		if (info.kind !== "local" || !info.mutable) {
			this.diags.error(left, Codes.AssignToImmutable, `'${info.name}' is not assignable`, "declare it with let");
			return [];
		}
		const frame = scope.ctx.tryFrames[scope.ctx.tryFrames.length - 1];
		if (frame && !frame.declared.has(info)) {
			this.diags.error(left, Codes.AssignToImmutable, `'${info.name}' is declared outside this ctx.try() and cannot be assigned inside it`, "on a caught error the database changes roll back but variables keep their values — return the value instead: return { x }");
			return [];
		}
		for (const cursor of scope.ctx.pendingCursors) if (cursor.sql.args.some((a) => a.kind === "ident" && a.emitted === info.emitted)) {
			this.diags.error(left, Codes.BadSqlUse, `cannot reassign '${info.name}' — it is interpolated into the pending cursor '${cursor.name}'`, "the query reads the value when the loop runs; iterate the cursor first, or reorder the assignment");
			return [];
		}
		const right = this.visitExpr(expr.right, scope);
		if (!right) return [];
		if (!compatible(info.type, right.type)) {
			this.diags.error(expr.right, Codes.TypeMismatch, `type mismatch assigning to '${info.name}'`);
			return [];
		}
		if (right.type.nullable && !info.type.nullable) {
			this.diags.error(expr.right, Codes.TypeMismatch, `'${info.name}' is not nullable and cannot be assigned a possibly-NULL value`, "wrap the value with coalesce(...), or declare the local as `T | null`");
			return [];
		}
		const target = {
			kind: "ident",
			emitted: info.emitted
		};
		let value = right.expr;
		if (compoundOp) {
			let op = compoundOp;
			if (compoundOp === "+" && family(info.type) === "text" && family(right.type) === "text") op = "||";
			else if (family(info.type) !== "num" || family(right.type) !== "num") {
				this.diags.error(expr, Codes.TypeMismatch, `operands of '${compoundOp}=' must both be numeric (or both text for +=)`);
				return [];
			}
			value = {
				kind: "binary",
				op,
				left: target,
				right: right.expr
			};
		}
		return [{
			kind: "assign",
			target: info.emitted,
			expr: value
		}];
	}
	/**
	* Guard tracking: a branch sees the guards its own condition establishes
	* (foundOf), and every later branch / the else sees the guards of the
	* preceding conditions being FALSE (elseOf). With no else and a single
	* branch that always leaves the block, the elseOf guards are reported in
	* `fallthrough` for the rest of the enclosing block.
	*/
	visitIf(stmt, scope, fallthrough) {
		const branches = [];
		let elseBody;
		let node = stmt;
		const negated = [];
		let firstElseOf = [];
		const withGuards = (gs, f) => {
			const fresh = gs.filter((g) => !scope.ctx.guarded.has(g));
			fresh.forEach((g) => scope.ctx.guarded.add(g));
			try {
				return f();
			} finally {
				fresh.forEach((g) => scope.ctx.guarded.delete(g));
			}
		};
		while (node) {
			const current = node;
			const cond = withGuards(negated, () => this.visitCondition(current.test, scope));
			if (branches.length === 0) firstElseOf = cond?.elseOf ?? [];
			const body = withGuards([...negated, ...cond?.foundOf ?? []], () => this.visitBlockOrStatement(current.consequent, scope.child()));
			if (cond) branches.push({
				cond: cond.expr,
				body
			});
			negated.push(...cond?.elseOf ?? []);
			const els = current.alternate;
			if (!els) break;
			if (els.type === "IfStatement") {
				node = els;
				continue;
			}
			elseBody = withGuards(negated, () => this.visitBlockOrStatement(els, scope.child()));
			break;
		}
		if (branches.length === 0) return [];
		if (fallthrough && branches.length === 1 && !elseBody && this.leavesBlock(branches[0].body)) fallthrough.push(...firstElseOf);
		return [{
			kind: "if",
			branches,
			elseBody
		}];
	}
	visitForOf(stmt, scope) {
		if (stmt.await) {
			this.diags.error(stmt, Codes.UnsupportedSyntax, "for await is not supported", "PL/pgSQL is synchronous — drop the await");
			return [];
		}
		const iterated = stmt.right;
		if (isIdent(iterated)) {
			const info = scope.lookup(iterated.name);
			if (info?.kind === "cursor") {
				if (info.consumed) {
					this.diags.error(iterated, Codes.ManyOutsideForOf, `cursor '${info.name}' has already been iterated`, "a cursor is single-pass — bind a second sql`...`.many() if you need to scan again");
					return [];
				}
				info.consumed = true;
				scope.ctx.pendingCursors.delete(info);
				return this.emitForMany(stmt, info.sql, info.fields, scope);
			}
		}
		const chain = this.asSqlChain(iterated, scope);
		if (chain && this.rejectOptionalChain(chain.call)) return [];
		if (!chain || chain.method !== "many") {
			this.diags.error(iterated, Codes.UnsupportedSyntax, "for..of is only supported over sql`...`.many<T>() (inline or bound to a const)", "it compiles to FOR rec IN <query> LOOP — a cursor, not an array");
			return [];
		}
		const fields = this.parseOptionalRowType(chain.call);
		const sql = this.visitSqlTemplate(chain.template, scope);
		if (fields === null || !sql || !this.requireRowReturning(chain.template, sql)) return [];
		return this.emitForMany(stmt, sql, fields, scope);
	}
	/** Shared tail of both for..of forms: loop variable + body → ForManyStmt. */
	emitForMany(stmt, sql, fields, scope) {
		const initializer = stmt.left;
		if (initializer.type !== "VariableDeclaration" || initializer.kind !== "const") {
			this.diags.error(initializer, Codes.UnsupportedSyntax, "the loop variable must be declared with const");
			return [];
		}
		const decls = initializer.declarations;
		const nameNode = decls.length === 1 ? decls[0].id : void 0;
		if (!nameNode || !isIdent(nameNode)) {
			this.diags.error(initializer, Codes.UnsupportedSyntax, "the loop variable must be a plain identifier", "read fields off the record: for (const row of ...) { ... row.balance ... }");
			return [];
		}
		const name = nameNode.name;
		const info = {
			kind: "record",
			name,
			emitted: `v_${name}`,
			fields
		};
		const inner = scope.child();
		if (!this.declareName(inner, nameNode, info, [info.emitted])) return [];
		scope.ctx.decls.push({
			emitted: info.emitted,
			type: "record"
		});
		scope.ctx.loopDepth++;
		const body = this.visitBlockOrStatement(stmt.body, inner);
		scope.ctx.loopDepth--;
		return [{
			kind: "for-many",
			sql,
			recordVar: info.emitted,
			body
		}];
	}
	/**
	* PL/pgSQL query FOR loops open the query as a cursor, and Postgres
	* refuses DML (even with RETURNING) in cursor position — reject it at
	* compile time instead of emitting DDL that fails at CREATE.
	*/
	requireRowReturning(tagged, sql) {
		if (!/^(select|with|values|table)\b/i.test(sql.parts[0].trimStart())) {
			this.diags.error(tagged, Codes.BadSqlUse, "only row-returning queries can be iterated with .many()", "PL/pgSQL cannot open UPDATE/INSERT/DELETE (even with RETURNING) as a cursor — use SELECT/WITH/VALUES, or .one()/.maybeOne() for DML RETURNING");
			return false;
		}
		return true;
	}
	/**
	* `${accounts}` → the table's quoted qualified name; `${accounts.balance}`
	* → the column's quoted SQL name (unqualified — correct in SET/INSERT
	* lists and single-table WHERE; qualify compositionally when needed:
	* `${accounts}.${accounts.id}`). Resolution is scope-first (a local
	* shadowing the import wins, mirroring TS) and then via the import table
	* against the schema registry, so aliased imports work. Returns undefined
	* when the expression is not schema-related, 'error' when it is but is
	* invalid.
	*/
	resolveSchemaInterpolation(expr, scope) {
		if (isIdent(expr)) {
			if (scope.lookup(expr.name)) return void 0;
			const table = this.schema.resolveTable(this.imports, expr.name);
			return table ? {
				sql: table.qualified,
				table
			} : void 0;
		}
		if (expr.type === "MemberExpression") {
			const object = expr.object;
			if (!isIdent(object) || scope.lookup(object.name)) return void 0;
			const table = this.schema.resolveTable(this.imports, object.name);
			if (!table) return void 0;
			if (this.rejectOptionalChain(expr)) return "error";
			const member = memberName(expr) ?? this.getText(expr.property);
			const column = table.columns.get(member);
			if (!column) {
				this.diags.error(expr, Codes.UnknownIdentifier, `table '${table.exportName}' has no column '${member}'`, `columns: ${[...table.columns.keys()].join(", ") || "(none)"}`);
				return "error";
			}
			return {
				sql: quoteIdent(column.sqlName),
				table
			};
		}
	}
	/** Row type for .many(): optional. Returns null on a hard error. */
	parseOptionalRowType(call) {
		if (!(call.typeArguments?.params?.length > 0)) return void 0;
		return this.parseRowTypeArgument(call) ?? null;
	}
	visitThrow(stmt, scope) {
		const expr = stmt.argument;
		if (!(expr.type === "NewExpression" && isIdent(expr.callee) && this.resolveRuntimeImport(expr.callee.name, scope) === "PgError")) {
			this.diags.error(stmt, Codes.UnsupportedSyntax, "only `throw new PgError(code, message)` is supported", "it compiles to RAISE EXCEPTION ... USING ERRCODE; e.g. throw new PgError('P0001', 'insufficient funds')");
			return [];
		}
		const args = expr.arguments ?? [];
		if (args.length !== 2 && args.length !== 3) {
			this.diags.error(expr, Codes.BadPgError, "PgError takes (code, message) or (code, message, { detail, hint })");
			return [];
		}
		const [codeArg, messageArg, optionsArg] = args;
		if (!isLiteralOfType(codeArg, "string") || !/^[0-9A-Z]{5}$/.test(codeArg.value)) {
			this.diags.error(codeArg, Codes.BadPgError, "the code must be a 5-character SQLSTATE string literal", "e.g. 'P0001'");
			return [];
		}
		const message = this.visitFormatText(messageArg, scope, "the message");
		if (!message) return [];
		const raise = {
			kind: "raise",
			errcode: codeArg.value,
			message
		};
		if (optionsArg) {
			if (optionsArg.type !== "ObjectExpression") {
				this.diags.error(optionsArg, Codes.BadPgError, "PgError options must be an inline { detail, hint } object");
				return [];
			}
			for (const prop of optionsArg.properties) {
				const key = prop.type === "Property" && !prop.computed && !prop.shorthand && isIdent(prop.key) ? prop.key.name : void 0;
				if (key !== "detail" && key !== "hint" || raise[key]) {
					this.diags.error(prop, Codes.BadPgError, "PgError options are { detail?, hint? }", "e.g. { hint: 'top up the account' }");
					return [];
				}
				const text = this.visitFormatText(prop.value, scope, key);
				if (!text) return [];
				raise[key] = text;
			}
		}
		return [raise];
	}
	/**
	* A message: a string literal, or an untagged template literal whose
	* holes are arbitrary scalar expressions (they become RAISE `%` /
	* format() arguments — real parameters, never string-spliced). Single
	* line only.
	*/
	visitFormatText(node, scope, what) {
		let parts;
		let holes = [];
		if (isLiteralOfType(node, "string")) parts = [node.value];
		else if (node.type === "TemplateLiteral") {
			parts = node.quasis.map((q) => q.value.cooked);
			holes = node.expressions;
		} else {
			const res = this.visitExpr(node, scope);
			if (!res) return void 0;
			if (res.type.pg === "null") {
				this.diags.error(node, Codes.BadPgError, `${what} cannot be null`);
				return;
			}
			return {
				parts: ["", ""],
				args: [res.expr]
			};
		}
		if (parts.some((p) => /[\n\r]/.test(p))) {
			this.diags.error(node, Codes.BadPgError, `${what} must be a single line`);
			return;
		}
		const args = [];
		for (const hole of holes) {
			const res = this.visitExpr(hole, scope);
			if (!res) return void 0;
			args.push(res.expr);
		}
		return {
			parts,
			args
		};
	}
	visitCondition(node, scope) {
		const res = this.visitExpr(node, scope);
		if (!res) return void 0;
		if (res.type.pg !== "boolean") {
			this.diags.error(node, Codes.NonBooleanCondition, "conditions must be boolean expressions", "PL/pgSQL has no truthiness — compare explicitly (x !== 0, isNull(x), res.found, ...)");
			return;
		}
		if (res.type.nullable) {
			this.diags.error(node, Codes.NullableComparison, "this condition may be NULL (which is neither true nor false)", "wrap it with coalesce(cond, false)");
			return;
		}
		return res;
	}
	visitExpr(node, scope) {
		if (node.type === "ParenthesizedExpression") return this.visitExpr(node.expression, scope);
		if (isIdent(node)) return this.visitIdentifier(node, scope);
		if (node.type === "MemberExpression") return this.visitPropertyAccess(node, scope);
		if (node.type === "ChainExpression") {
			this.rejectOptionalChain(node);
			return;
		}
		if (node.type === "Literal") {
			if (typeof node.value === "number") {
				const text = node.raw.replaceAll("_", "");
				if (!/^[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?$/.test(text)) {
					this.diags.error(node, Codes.UnsupportedSyntax, "only decimal numeric literals are supported");
					return;
				}
				const isIntegral = /^[0-9]+$/.test(text);
				return {
					expr: {
						kind: "literal",
						sql: text
					},
					type: {
						pg: isIntegral ? "integer" : "numeric",
						nullable: false
					}
				};
			}
			if (isBigIntLiteral(node)) {
				const text = node.raw.replaceAll("_", "").replace(/n$/, "");
				if (!/^[0-9]+$/.test(text)) {
					this.diags.error(node, Codes.UnsupportedSyntax, "only decimal bigint literals are supported");
					return;
				}
				return {
					expr: {
						kind: "literal",
						sql: text
					},
					type: {
						pg: "bigint",
						nullable: false
					}
				};
			}
			if (typeof node.value === "string") return {
				expr: {
					kind: "literal",
					sql: escapeSqlString(node.value)
				},
				type: {
					pg: "text",
					nullable: false
				}
			};
			if (node.value === true) return {
				expr: {
					kind: "literal",
					sql: "TRUE"
				},
				type: {
					pg: "boolean",
					nullable: false
				}
			};
			if (node.value === false) return {
				expr: {
					kind: "literal",
					sql: "FALSE"
				},
				type: {
					pg: "boolean",
					nullable: false
				}
			};
			if (isNullLiteral(node)) return {
				expr: {
					kind: "literal",
					sql: "NULL"
				},
				type: {
					pg: "null",
					nullable: true
				}
			};
		}
		if (node.type === "TemplateLiteral" && (node.expressions ?? []).length === 0) {
			const cooked = node.quasis?.[0]?.value?.cooked;
			if (typeof cooked === "string") return {
				expr: {
					kind: "literal",
					sql: escapeSqlString(cooked)
				},
				type: {
					pg: "text",
					nullable: false
				}
			};
		}
		if (node.type === "UnaryExpression") return this.visitPrefixUnary(node, scope);
		if (node.type === "BinaryExpression" || node.type === "LogicalExpression") return this.visitBinary(node, scope);
		if (node.type === "AssignmentExpression") {
			this.diags.error(node, Codes.UnsupportedSyntax, "assignments are statements, not expressions");
			return;
		}
		if (node.type === "ConditionalExpression") {
			const cond = this.visitCondition(node.test, scope);
			const whenTrue = this.visitExpr(node.consequent, scope);
			const whenFalse = this.visitExpr(node.alternate, scope);
			if (!cond || !whenTrue || !whenFalse) return void 0;
			if (!compatible(whenTrue.type, whenFalse.type)) {
				this.diags.error(node, Codes.TypeMismatch, "both branches of ?: must have the same SQL type");
				return;
			}
			const tNull = whenTrue.type.pg === "null";
			const fNull = whenFalse.type.pg === "null";
			if (tNull && fNull) {
				this.diags.error(node, Codes.TypeMismatch, "both branches of ?: cannot be null");
				return;
			}
			const pg = tNull ? whenFalse.type.pg : fNull ? whenTrue.type.pg : family(whenTrue.type) === "num" ? unifyNum(whenTrue.type, whenFalse.type) : whenTrue.type.pg;
			return {
				expr: {
					kind: "case-when",
					cond: cond.expr,
					then: whenTrue.expr,
					else: whenFalse.expr
				},
				type: {
					pg,
					nullable: tNull || fNull || whenTrue.type.nullable || whenFalse.type.nullable
				}
			};
		}
		if (node.type === "CallExpression") return this.visitCallExpr(node, scope);
		if (node.type === "TaggedTemplateExpression" && this.isSqlTag(node.tag, scope)) {
			this.diags.error(node, Codes.BadSqlUse, "a sql`...` statement cannot appear inside an expression", "bind it first: const res = sql`...`, then use res.count / res.found");
			return;
		}
		this.diags.error(node, Codes.UnsupportedSyntax, `unsupported expression: ${node.type}`, this.exprHint(node));
	}
	exprHint(node) {
		switch (node.type) {
			case "TemplateLiteral": return "untagged templates are not supported; use sql`...` for queries or + for text concatenation";
			case "ArrayExpression": return "arrays are only supported as the ids argument of lockRowsOrdered()";
			case "ArrowFunctionExpression":
			case "FunctionExpression": return "closures are not supported";
			case "AwaitExpression": return "PL/pgSQL is synchronous — drop the await";
			default: return;
		}
	}
	visitIdentifier(node, scope) {
		const name = node.name;
		if (name === "undefined") {
			this.diags.error(node, Codes.UnsupportedSyntax, "undefined does not exist in SQL", "use isNull()/coalesce() for NULL handling");
			return;
		}
		const info = scope.lookup(name);
		if (!info) {
			if (this.schema.resolveTable(this.imports, name)) {
				this.diags.error(node, Codes.BadSqlUse, `'${name}' is a drizzle table — it can only be referenced inside sql\`...\` templates`, "interpolate it: sql`SELECT ... FROM ${" + name + "} ...`");
				return;
			}
			if (this.declaredLaterInBody(name, node, scope)) {
				this.diags.error(node, Codes.UnknownIdentifier, `'${name}' is used before its declaration`, "declarations hoist into the DECLARE block, but tspgc keeps TypeScript order — move the declaration above this use");
				return;
			}
			this.diags.error(node, Codes.UnknownIdentifier, `unknown identifier '${name}'`, "only parameters and locals declared inside this procedure are in scope");
			return;
		}
		switch (info.kind) {
			case "param":
			case "local": return {
				expr: {
					kind: "ident",
					emitted: info.emitted
				},
				type: info.type
			};
			case "sql-result":
				this.diags.error(node, Codes.BadSqlUse, `'${name}' is a sql result — read .count or .found`);
				return;
			case "maybe-one":
				this.diags.error(node, Codes.BadSqlUse, `'${name}' is a maybeOne result — read .found, .count or .row.<field>`);
				return;
			case "try-res":
				this.diags.error(node, Codes.BadSqlUse, `'${name}' is a ctx.try() result — read one of its fields`);
				return;
			case "try-err":
				this.diags.error(node, Codes.BadSqlUse, `'${name}' can only be tested with ${name} === null / ${name} !== null, or read via its fields`);
				return;
			case "record":
				this.diags.error(node, Codes.BadSqlUse, `'${name}' is a record — read one of its fields`);
				return;
			case "cursor":
				this.diags.error(node, Codes.BadSqlUse, `'${name}' is a cursor — it can only be iterated`, `for (const row of ${name}) { ... }`);
				return;
			case "args":
				this.diags.error(node, Codes.BadProcedureShape, `'${name}' is the args object — read a parameter instead`, `use ${name}.<param>, or destructure: const { ... } = ${name}`);
				return;
			case "ctx":
				this.diags.error(node, Codes.BadProcedureShape, `'${name}' is the procedure context — read one of its members instead`, `use ${name}.sql\`...\` / ${name}.args.<param>, or destructure: const { args, sql } = ${name}`);
				return;
			case "dsl":
				this.diags.error(node, Codes.BadProcedureShape, `'${name}' is a DSL primitive — call it, it is not a value`, info.fn === "sql" ? "use it as a template tag: sql`...`" : `call it: ${name}(...)`);
				return;
		}
	}
	/** Does the current procedure body declare `name` after `use`? */
	declaredLaterInBody(name, use, scope) {
		const body = scope.ctx.bodyNode;
		if (!body) return false;
		let found = false;
		const walk = (n) => {
			if (found) return;
			if (n.type === "VariableDeclarator" && isIdent(n.id) && n.id.name === name && n.start > use.start) {
				found = true;
				return;
			}
			forEachChildNode(n, walk);
		};
		walk(body);
		return found;
	}
	visitPropertyAccess(node, scope) {
		if (this.rejectOptionalChain(node)) return void 0;
		const object = node.object;
		const member = memberName(node) ?? this.getText(node.property);
		if (isIdent(object) && object.name === "console") {
			this.diags.error(node, Codes.ConsoleNotSupported, `console.${member} is not supported`, "use notice() → RAISE NOTICE");
			return;
		}
		if (object.type === "MemberExpression") {
			const inner = object.object;
			const innerInfo = isIdent(inner) ? scope.lookup(inner.name) : void 0;
			if (innerInfo?.kind === "maybe-one" && memberName(object) === "row") {
				if (!scope.ctx.guarded.has(innerInfo)) {
					this.diags.error(node, Codes.UnguardedRowAccess, `'${inner.name}.row' is only readable inside if (${inner.name}.found)`, "when no row matched, the record is NULL — guard the access");
					return;
				}
				const type = innerInfo.fields.get(member);
				if (!type) {
					this.diags.error(node, Codes.UnknownIdentifier, `row type of '${inner.name}' has no field '${member}'`);
					return;
				}
				return {
					expr: {
						kind: "field",
						record: innerInfo.emitted,
						field: member
					},
					type
				};
			}
			if (innerInfo?.kind === "ctx" && memberName(object) === "args" && !this.rejectOptionalChain(object)) {
				const param = innerInfo.params.get(member);
				if (!param) {
					this.diags.error(node, Codes.UnknownIdentifier, `'${inner.name}.args' has no parameter '${member}'`, `declared parameters: ${[...innerInfo.params.keys()].join(", ") || "(none)"}`);
					return;
				}
				return {
					expr: {
						kind: "ident",
						emitted: param.emitted
					},
					type: param.type
				};
			}
			this.diags.error(node, Codes.UnsupportedSyntax, "unsupported property access");
			return;
		}
		if (!isIdent(object)) {
			this.diags.error(node, Codes.UnsupportedSyntax, "unsupported property access");
			return;
		}
		const info = scope.lookup(object.name);
		if (!info) {
			if (this.schema.resolveTable(this.imports, object.name)) {
				this.diags.error(node, Codes.BadSqlUse, `'${object.name}.${member}' is a drizzle column reference — it can only appear inside sql\`...\` templates`, "interpolate it: sql`... WHERE ${" + object.name + "." + member + "} = ...`");
				return;
			}
			this.diags.error(object, Codes.UnknownIdentifier, `unknown identifier '${object.name}'`);
			return;
		}
		if (info.kind === "try-res") return this.visitTryResField(node, info, member, scope);
		if (info.kind === "try-err") return this.visitTryErrField(node, info, member, scope);
		switch (info.kind) {
			case "args": {
				const param = info.params.get(member);
				if (!param) {
					this.diags.error(node, Codes.UnknownIdentifier, `'${object.name}' has no parameter '${member}'`, `declared parameters: ${[...info.params.keys()].join(", ") || "(none)"}`);
					return;
				}
				return {
					expr: {
						kind: "ident",
						emitted: param.emitted
					},
					type: param.type
				};
			}
			case "ctx":
				if (member === "args") {
					this.diags.error(node, Codes.BadProcedureShape, `read a parameter: ${object.name}.args.<name>`);
					return;
				}
				if (CTX_DSL_MEMBERS.has(member)) {
					this.diags.error(node, Codes.BadProcedureShape, `'${object.name}.${member}' is a DSL primitive — call it, it is not a value`, member === "sql" ? `use it as a template tag: ${object.name}.sql\`...\`` : void 0);
					return;
				}
				this.diags.error(node, Codes.UnknownIdentifier, `the procedure context has no member '${member}'`, CTX_MEMBER_HINT);
				return;
			case "dsl":
				this.diags.error(node, Codes.BadProcedureShape, `'${object.name}' is a DSL primitive — it has no members`);
				return;
			case "sql-result":
			case "maybe-one":
				if (member === "count") return {
					expr: {
						kind: "ident",
						emitted: info.countVar
					},
					type: {
						pg: "bigint",
						nullable: false
					}
				};
				if (member === "found") {
					const res = {
						expr: {
							kind: "binary",
							op: ">",
							left: {
								kind: "ident",
								emitted: info.countVar
							},
							right: {
								kind: "literal",
								sql: "0"
							}
						},
						type: {
							pg: "boolean",
							nullable: false
						}
					};
					if (info.kind === "maybe-one") res.foundOf = [info];
					return res;
				}
				if (info.kind === "maybe-one" && member === "row") {
					this.diags.error(node, Codes.BadSqlUse, `read a field: ${object.name}.row.<field>`);
					return;
				}
				if (member === "one" || member === "maybeOne" || member === "many") {
					this.diags.error(node, Codes.BadSqlUse, `.${member}() must be chained directly on the sql\`...\` template`);
					return;
				}
				this.diags.error(node, Codes.UnknownIdentifier, `'${object.name}' has no member '${member}'`);
				return;
			case "record": {
				if (!info.fields) {
					this.diags.error(node, Codes.BadRowType, `the row type of '${object.name}' is not declared`, "declare it on the cursor: .many<{ " + member + ": ... }>()");
					return;
				}
				const type = info.fields.get(member);
				if (!type) {
					this.diags.error(node, Codes.UnknownIdentifier, `record '${object.name}' has no field '${member}'`);
					return;
				}
				return {
					expr: {
						kind: "field",
						record: info.emitted,
						field: member
					},
					type
				};
			}
			case "cursor":
				this.diags.error(node, Codes.BadSqlUse, `'${object.name}' is a cursor — it has no members, it can only be iterated`, "cursor semantics: no .length, no indexing, no .count — use a bound sql`...` result for counts");
				return;
			case "param":
			case "local":
				this.diags.error(node, Codes.UnsupportedSyntax, "property access on scalar values is not supported");
				return;
		}
	}
	visitPrefixUnary(node, scope) {
		const op = node.operator;
		if (op === "!") {
			const operand = this.visitExpr(node.argument, scope);
			if (!operand) return void 0;
			if (operand.type.pg !== "boolean") {
				this.diags.error(node.argument, Codes.NonBooleanCondition, "operand of ! must be a boolean expression");
				return;
			}
			return {
				expr: {
					kind: "not",
					operand: operand.expr
				},
				type: operand.type,
				...operand.elseOf ? { foundOf: operand.elseOf } : {},
				...operand.foundOf ? { elseOf: operand.foundOf } : {}
			};
		}
		if (op === "-") {
			const operandNode = node.argument;
			if (isLiteralOfType(operandNode, "number") || isBigIntLiteral(operandNode)) {
				const inner = this.visitExpr(operandNode, scope);
				if (!inner || inner.expr.kind !== "literal") return void 0;
				return {
					expr: {
						kind: "literal",
						sql: `-${inner.expr.sql}`
					},
					type: inner.type
				};
			}
			const operand = this.visitExpr(operandNode, scope);
			if (!operand) return void 0;
			if (family(operand.type) !== "num") {
				this.diags.error(operandNode, Codes.TypeMismatch, "operand of unary - must be numeric");
				return;
			}
			return {
				expr: {
					kind: "neg",
					operand: operand.expr
				},
				type: operand.type
			};
		}
		this.diags.error(node, Codes.UnsupportedSyntax, "unsupported unary operator");
	}
	/** The span of the operator token between the operands (estree has no token nodes). */
	operatorSpan(node) {
		const op = node.operator;
		const idx = this.script.text.indexOf(op, node.left.end);
		if (idx === -1 || idx >= node.right.start) return node;
		return {
			type: "OperatorToken",
			start: idx,
			end: idx + op.length
		};
	}
	visitTryResField(node, info, member, scope) {
		if (!info.fields) {
			this.diags.error(node, Codes.BadSqlUse, `the ctx.try() body returns nothing — '${info.name}' has no fields`);
			return;
		}
		const field = info.fields.get(member);
		if (!field) {
			this.diags.error(node, Codes.UnknownIdentifier, `'${info.name}' has no field '${member}'`, `fields: ${[...info.fields.keys()].join(", ")}`);
			return;
		}
		if (!scope.ctx.guarded.has(info)) {
			this.diags.error(node, Codes.UnguardedRowAccess, `'${info.name}.${member}' is only readable where the try is known to have succeeded`, "test the error first: if (err === null) { ... } — or exit early: if (err !== null) { throw ... }");
			return;
		}
		return {
			expr: {
				kind: "ident",
				emitted: field.emitted
			},
			type: field.type
		};
	}
	visitTryErrField(node, info, member, scope) {
		const item = ERR_FIELDS.get(member);
		if (!item) {
			this.diags.error(node, Codes.UnknownIdentifier, `'${info.name}' has no field '${member}'`, `fields: ${[...ERR_FIELDS.keys()].join(", ")}`);
			return;
		}
		if (!scope.ctx.guarded.has(info)) {
			this.diags.error(node, Codes.UnguardedRowAccess, `'${info.name}.${member}' is only readable where an error is known to have been caught`, `test it first: if (${info.name} !== null) { ... }`);
			return;
		}
		const err = info.stmt.err;
		if (item === "code") return {
			expr: {
				kind: "ident",
				emitted: err.codeVar
			},
			type: {
				pg: "text",
				nullable: false
			}
		};
		const variable = `v_${info.name}__${member}`;
		if (!err.items.some((i) => i.variable === variable)) {
			err.items.push({
				variable,
				item
			});
			const order = [...ERR_FIELDS.values()];
			err.items.sort((a, b) => order.indexOf(a.item) - order.indexOf(b.item));
			scope.ctx.decls.push({
				emitted: variable,
				type: "text"
			});
		}
		return {
			expr: {
				kind: "ident",
				emitted: variable
			},
			type: {
				pg: "text",
				nullable: false
			}
		};
	}
	/**
	* `err === null` / `err !== null` on a ctx.try() error binding →
	* `v_err__code IS NULL` (negated for !==). The TRUE side of `=== null`
	* makes res readable; the FALSE side makes err's fields readable.
	*/
	visitTryErrTest(node, scope) {
		const op = node.operator;
		if (op !== "===" && op !== "!==") return false;
		const l = node.left;
		const r = node.right;
		const errNode = isIdent(l) && isNullLiteral(r) ? l : isIdent(r) && isNullLiteral(l) ? r : void 0;
		if (!errNode) return false;
		const info = scope.lookup(errNode.name);
		if (info?.kind !== "try-err") return false;
		const isNullExpr = {
			kind: "is-null",
			operand: {
				kind: "ident",
				emitted: info.stmt.err.codeVar
			}
		};
		const ok = info.res ? [info.res] : [];
		const failed = [info];
		if (op === "===") return {
			expr: isNullExpr,
			type: {
				pg: "boolean",
				nullable: false
			},
			foundOf: ok,
			elseOf: failed
		};
		return {
			expr: {
				kind: "not",
				operand: isNullExpr
			},
			type: {
				pg: "boolean",
				nullable: false
			},
			foundOf: failed,
			elseOf: ok
		};
	}
	visitBinary(node, scope) {
		const op = node.operator;
		const tryTest = this.visitTryErrTest(node, scope);
		if (tryTest !== false) return tryTest;
		if (op === "==" || op === "!=") {
			this.diags.error(this.operatorSpan(node), Codes.LooseEquality, "loose equality (==, !=) is not supported", "use === / !==");
			return;
		}
		if (op === "??") {
			this.diags.error(this.operatorSpan(node), Codes.UnsupportedSyntax, "?? is not supported", "use coalesce(a, b)");
			return;
		}
		const left = this.visitExpr(node.left, scope);
		const right = this.visitExpr(node.right, scope);
		if (!left || !right) return void 0;
		const comparison = {
			"===": "=",
			"!==": "<>",
			"<": "<",
			"<=": "<=",
			">": ">",
			">=": ">="
		}[op];
		if (comparison) {
			for (const [side, sideNode] of [[left, node.left], [right, node.right]]) {
				if (side.type.pg === "null") {
					this.diags.error(sideNode, Codes.NullableComparison, "comparing against a null literal is not supported", "use isNull(x)");
					return;
				}
				if (side.type.nullable) {
					this.diags.error(sideNode, Codes.NullableComparison, "cannot compare a nullable value", "NULL comparisons yield NULL, not false — wrap with coalesce(...) or branch on isNull(...) first");
					return;
				}
			}
			if (!compatible(left.type, right.type)) {
				this.diags.error(node, Codes.TypeMismatch, `'${comparison}' requires operands of the same SQL type family`);
				return;
			}
			return {
				expr: {
					kind: "binary",
					op: comparison,
					left: left.expr,
					right: right.expr
				},
				type: {
					pg: "boolean",
					nullable: false
				}
			};
		}
		if (op === "&&" || op === "||") {
			const sqlOp = op === "&&" ? "AND" : "OR";
			for (const [side, sideNode] of [[left, node.left], [right, node.right]]) if (side.type.pg !== "boolean") {
				this.diags.error(sideNode, Codes.NonBooleanCondition, `operands of ${op} must be boolean expressions`, "PL/pgSQL has no truthiness — compare explicitly");
				return;
			}
			const res = {
				expr: {
					kind: "binary",
					op: sqlOp,
					left: left.expr,
					right: right.expr
				},
				type: {
					pg: "boolean",
					nullable: left.type.nullable || right.type.nullable
				}
			};
			if (sqlOp === "AND") res.foundOf = [...left.foundOf ?? [], ...right.foundOf ?? []];
			if (sqlOp === "OR") res.elseOf = [...left.elseOf ?? [], ...right.elseOf ?? []];
			return res;
		}
		const arith = {
			"+": "+",
			"-": "-",
			"*": "*",
			"/": "/",
			"%": "%"
		}[op];
		if (arith) {
			if (arith === "+" && family(left.type) === "text" && family(right.type) === "text") return {
				expr: {
					kind: "binary",
					op: "||",
					left: left.expr,
					right: right.expr
				},
				type: {
					pg: "text",
					nullable: left.type.nullable || right.type.nullable
				}
			};
			if (family(left.type) !== "num" || family(right.type) !== "num") {
				this.diags.error(node, Codes.TypeMismatch, `operands of '${arith}' must both be numeric (or both text for +)`);
				return;
			}
			return {
				expr: {
					kind: "binary",
					op: arith,
					left: left.expr,
					right: right.expr
				},
				type: {
					pg: unifyNum(left.type, right.type),
					nullable: left.type.nullable || right.type.nullable
				}
			};
		}
		this.diags.error(this.operatorSpan(node), Codes.UnsupportedSyntax, `unsupported operator '${op}'`);
	}
	visitCallExpr(call, scope) {
		const callee = call.callee;
		if (this.rejectOptionalChain(call) || this.rejectOptionalChain(callee)) return void 0;
		const dsl = this.resolveDslFn(callee, scope);
		if (dsl === "isNull") {
			const args = call.arguments ?? [];
			if (args.length !== 1) {
				this.diags.error(call, Codes.UnsupportedCall, "isNull() takes exactly one argument");
				return;
			}
			const operand = this.visitExpr(args[0], scope);
			if (!operand) return void 0;
			return {
				expr: {
					kind: "is-null",
					operand: operand.expr
				},
				type: {
					pg: "boolean",
					nullable: false
				}
			};
		}
		if (dsl === "coalesce") {
			const args = call.arguments ?? [];
			if (args.length < 2) {
				this.diags.error(call, Codes.UnsupportedCall, "coalesce() takes at least two arguments");
				return;
			}
			const results = args.map((a) => this.visitExpr(a, scope));
			if (results.some((r) => !r)) return void 0;
			const exprs = results;
			let pg = "null";
			for (const r of exprs) {
				if (r.type.pg === "null") continue;
				if (pg === "null") pg = r.type.pg;
				else if (!compatible({
					pg,
					nullable: false
				}, r.type)) {
					this.diags.error(call, Codes.TypeMismatch, "coalesce() arguments must share one SQL type family");
					return;
				} else if (family(r.type) === "num") pg = unifyNum({
					pg,
					nullable: false
				}, r.type);
			}
			if (pg === "null") {
				this.diags.error(call, Codes.TypeMismatch, "coalesce() needs at least one non-null argument");
				return;
			}
			return {
				expr: {
					kind: "coalesce",
					args: exprs.map((r) => r.expr)
				},
				type: {
					pg,
					nullable: exprs.every((r) => r.type.nullable)
				}
			};
		}
		if (dsl === "sql") {
			this.diags.error(call, Codes.BadSqlUse, "sql is a template tag", "write sql`...`, not sql(...)");
			return;
		}
		if (dsl === "try") {
			this.diags.error(call, Codes.UnsupportedCall, "bind the ctx.try() result by destructuring", "const { res, err } = ctx.try(() => { ... }, [...conditions])");
			return;
		}
		if (dsl === "notice" || dsl === "warning" || dsl === "lockRowsOrdered" || dsl === "commit" || dsl === "rollback") {
			this.diags.error(call, Codes.UnsupportedCall, `${dsl}() is a statement, not an expression`);
			return;
		}
		if (callee.type === "MemberExpression") {
			const method = memberName(callee) ?? this.getText(callee.property);
			if (this.chainsOnSql(callee.object, scope)) {
				if (method === "many") {
					this.diags.error(call, Codes.ManyOutsideForOf, ".many() is only legal as a for..of target");
					return;
				}
				if (method === "one" || method === "maybeOne") {
					this.diags.error(call, Codes.BadSqlUse, `bind the result first: const row = sql\`...\`.${method}<{...}>()`);
					return;
				}
			}
			if (this.getText(callee.object) === "console") {
				this.diags.error(callee, Codes.ConsoleNotSupported, `console.${method} is not supported`, "use notice() → RAISE NOTICE");
				return;
			}
		}
		this.diags.error(call, Codes.UnsupportedCall, `'${this.getText(callee)}' does not resolve to a DSL primitive — arbitrary calls are not supported`, DSL_HINT);
	}
	/**
	* Lowers sql`...` to parts + interpolated identifiers. Invariant 3: an
	* interpolation must be an in-scope scalar identifier — it becomes a bare
	* renamed identifier in the emitted statement, never string concatenation.
	*/
	visitSqlTemplate(tagged, scope) {
		const template = tagged.quasi;
		const parts = [];
		const args = [];
		let failed = false;
		const quasis = template.quasis;
		const expressions = template.expressions ?? [];
		parts.push(quasis[0].value.cooked ?? quasis[0].value.raw);
		for (let i = 0; i < expressions.length; i++) {
			const expr = expressions[i];
			const schemaRef = this.resolveSchemaInterpolation(expr, scope);
			const tail = quasis[i + 1].value.cooked ?? quasis[i + 1].value.raw;
			if (schemaRef === "error") {
				failed = true;
				parts.push(tail);
				continue;
			}
			if (schemaRef) {
				args.push({
					kind: "sql-name",
					sql: schemaRef.sql
				});
				scope.ctx.dependsOn.add(schemaRef.table.qualified);
				parts.push(tail);
				continue;
			}
			let res;
			let candidate = true;
			if (isIdent(expr)) res = this.visitIdentifier(expr, scope);
			else if (expr.type === "MemberExpression") res = this.visitPropertyAccess(expr, scope);
			else {
				candidate = false;
				this.diags.error(expr, Codes.BadInterpolation, "only in-scope identifiers may be interpolated into sql`...`", "bind the expression to a const first — interpolations lower to bare identifiers, never string concatenation");
				failed = true;
			}
			if (candidate) {
				if (!res) failed = true;
				else if (res.expr.kind !== "ident") {
					this.diags.error(expr, Codes.BadInterpolation, "only scalar parameters and locals may be interpolated", "bind the expression to a const first");
					failed = true;
				} else args.push(res.expr);
			}
			parts.push(tail);
		}
		parts[0] = parts[0].trimStart();
		parts[parts.length - 1] = parts[parts.length - 1].trimEnd();
		if (this.getText(tagged).includes("\\")) {
			this.diags.error(tagged, Codes.BadSqlUse, "backslash escape sequences are not supported in sql`...`", "template text is emitted verbatim — write the character directly");
			failed = true;
		}
		if (parts.every((p) => p.trim() === "")) {
			this.diags.error(tagged, Codes.BadSqlUse, "empty sql`...` template", "interpolations lower to bare identifiers and cannot form a statement alone");
			failed = true;
		}
		if (this.scanSqlParts(tagged, parts)) failed = true;
		if (!failed && this.rejectTransactionCommand(tagged, parts[0])) failed = true;
		return failed ? void 0 : {
			parts,
			args
		};
	}
	/**
	* Transaction commands inside sql`...`: COMMIT/ROLLBACK have dedicated ctx
	* members (so they are visible to the compiler as statements, not opaque
	* text); the rest (BEGIN/START/END/ABORT/SAVEPOINT/RELEASE/PREPARE
	* TRANSACTION/ROLLBACK TO) are unsupported in PL/pgSQL — they compile but
	* fail at run time ("unsupported transaction command in PL/pgSQL") or
	* break the block structure (BEGIN/END). Reject all of them here.
	*/
	rejectTransactionCommand(tagged, head) {
		const m = /^([A-Za-z]+)(?:\s+([A-Za-z]+))?/.exec(head);
		if (!m) return false;
		const word = m[1].toLowerCase();
		const next = m[2]?.toLowerCase();
		let hint;
		if ((word === "commit" || word === "rollback") && next !== "prepared" && !(word === "rollback" && next === "to")) hint = `use ctx.${word}()`;
		else if (word === "savepoint" || word === "release" || word === "rollback" && next === "to") hint = "savepoints are not available in PL/pgSQL (subtransactions come from EXCEPTION blocks)";
		else if (word === "begin" || word === "start" || word === "end" || word === "abort") hint = "a procedure already runs inside a transaction; use ctx.commit() / ctx.rollback() to end it — the next one starts automatically";
		else if (word === "prepare" && next === "transaction" || (word === "commit" || word === "rollback") && next === "prepared") hint = "two-phase commit is not available in PL/pgSQL";
		else return false;
		this.diags.error(tagged, Codes.BadSqlUse, `transaction command ${word.toUpperCase()} is not allowed in sql\`...\``, hint);
		return true;
	}
	/**
	* Lexical scan over the template's literal parts, carrying string state
	* across interpolation holes. Rejects everything that would break the
	* emitted statement's structure:
	*   - SQL comments (a trailing `--` would swallow the `;`/INTO/LOOP the
	*     emitter appends — destroying invariant 1's statement+GET DIAGNOSTICS
	*     unit at the textual level);
	*   - top-level `;` (multiple statements) — `;` inside '...'/"..." is fine;
	*   - `$` outside strings (dollar-quoting / positional params);
	*   - interpolation holes inside string literals ('${x}' would emit the
	*     TEXT p_x, silently ignoring the value — invariant 3);
	*   - holes touching identifier characters (`${a}b` would glue into the
	*     unrelated identifier p_ab; `${a}${b}` would fuse into p_ap_b);
	*   - unterminated strings (would swallow the appended terminator).
	* Returns true if anything was rejected.
	*/
	scanSqlParts(tagged, parts) {
		let inSingle = false;
		let inDouble = false;
		let errored = false;
		const err = (message, hint) => {
			this.diags.error(tagged, Codes.BadSqlUse, message, hint);
			errored = true;
			return true;
		};
		for (let pi = 0; pi < parts.length; pi++) {
			const part = parts[pi];
			for (let i = 0; i < part.length; i++) {
				const c = part[i];
				const n = part[i + 1];
				if (inSingle) {
					if (c === "'") {
						if (n === "'") i++;
						else inSingle = false;
					}
					continue;
				}
				if (inDouble) {
					if (c === "\"") {
						if (n === "\"") i++;
						else inDouble = false;
					}
					continue;
				}
				if (c === "'") inSingle = true;
				else if (c === "\"") inDouble = true;
				else if (c === "-" && n === "-") return err("SQL comments are not supported in sql`...`", "a comment would swallow the statement terminator the compiler appends");
				else if (c === "/" && n === "*") return err("SQL comments are not supported in sql`...`", "a comment would swallow the statement terminator the compiler appends");
				else if (c === ";") return err("sql`...` must contain a single statement without a trailing ;");
				else if (c === "$") return err("dollar-quoting and positional parameters ($) are not supported in sql`...`", "use ${x} interpolation instead");
			}
			if (pi < parts.length - 1) {
				if (inSingle || inDouble) return err("interpolations inside SQL string literals are not supported", "'${x}' would emit the text p_x, not the value — interpolations lower to bare identifiers (invariant 3)");
				if (parts[pi + 1] === "" && pi + 1 < parts.length - 1) return err("adjacent interpolations would fuse into a single identifier", "separate them with SQL text");
				const before = part[part.length - 1];
				const after = parts[pi + 1][0];
				if (before !== void 0 && /[A-Za-z0-9_$]/.test(before) || after !== void 0 && /[A-Za-z0-9_$]/.test(after)) return err("an interpolation must not touch identifier characters", "the renamed identifier would glue onto the surrounding SQL — add whitespace or punctuation around ${...}");
			}
		}
		if (inSingle || inDouble) return err("unterminated string literal in sql`...`");
		return errored;
	}
	/** .one<{ id: bigint_, balance: numeric | null }>() — inline literal only. */
	parseRowTypeArgument(call) {
		const typeArgs = call.typeArguments?.params ?? [];
		if (typeArgs.length !== 1) {
			this.diags.error(call, Codes.BadRowType, "provide the row type explicitly", "e.g. .one<{ id: bigint_, balance: numeric }>()");
			return;
		}
		const literal = typeArgs[0];
		if (literal.type !== "TSTypeLiteral") {
			this.diags.error(literal, Codes.BadRowType, "the row type must be an inline object type literal");
			return;
		}
		const fields = /* @__PURE__ */ new Map();
		let failed = false;
		for (const member of literal.members) {
			if (member.type !== "TSPropertySignature" || member.computed || !isIdent(member.key)) {
				this.diags.error(member, Codes.BadRowType, "row types may only contain plain properties");
				failed = true;
				continue;
			}
			if (member.optional) {
				this.diags.error(member, Codes.BadRowType, "optional fields are not supported", "use `field: T | null`");
				failed = true;
				continue;
			}
			const fieldName = member.key.name;
			if (!/^[a-z_][a-z0-9_]*$/.test(fieldName)) {
				this.diags.error(member, Codes.BadRowType, `row field '${fieldName}' must be a lowercase identifier`, "unquoted PostgreSQL identifiers fold to lowercase — alias the column in the query if needed");
				failed = true;
				continue;
			}
			if (ALL_KEYWORDS.has(fieldName)) {
				this.diags.error(member, Codes.BadRowType, `row field '${fieldName}' is a SQL keyword`, "alias the column in the query (SELECT x AS x_value) and rename the field");
				failed = true;
				continue;
			}
			const typeNode = member.typeAnnotation?.typeAnnotation;
			const type = typeNode ? this.resolveTypeAnnotation(typeNode) : void 0;
			if (!type) {
				if (!typeNode) this.diags.error(member, Codes.BadRowType, "row fields need explicit types");
				failed = true;
				continue;
			}
			fields.set(fieldName, type);
		}
		return failed ? void 0 : fields;
	}
	/** int / numeric / bigint_ / text / boolean / string / bigint, optionally `| null`. */
	resolveTypeAnnotation(typeNode) {
		if (typeNode.type === "TSParenthesizedType") return this.resolveTypeAnnotation(typeNode.typeAnnotation);
		if (typeNode.type === "TSUnionType") {
			const members = typeNode.types;
			const nullMembers = members.filter((m) => m.type === "TSNullKeyword");
			const rest = members.filter((m) => m.type !== "TSNullKeyword");
			if (nullMembers.length !== 1 || rest.length !== 1) {
				this.diags.error(typeNode, Codes.UnsupportedSyntax, "only `T | null` unions are supported");
				return;
			}
			const inner = this.resolveTypeAnnotation(rest[0]);
			return inner ? {
				...inner,
				nullable: true
			} : void 0;
		}
		switch (typeNode.type) {
			case "TSNumberKeyword":
				this.diags.error(typeNode, Codes.BareNumber, "bare `number` is not supported", "use a SQL type from drizzle-orm/pg-core: int, bigint_ or numeric");
				return;
			case "TSStringKeyword": return {
				pg: "text",
				nullable: false
			};
			case "TSBooleanKeyword": return {
				pg: "boolean",
				nullable: false
			};
			case "TSBigIntKeyword": return {
				pg: "bigint",
				nullable: false
			};
		}
		if (typeNode.type === "TSTypeReference" && isIdent(typeNode.typeName)) {
			const dsl = this.imports.resolveRuntime(typeNode.typeName.name);
			const pg = dsl ? MARKER_TO_PG[dsl] : void 0;
			if (pg) return {
				pg,
				nullable: false
			};
		}
		this.diags.error(typeNode, Codes.UnsupportedSyntax, `unsupported type: ${this.getText(typeNode)}`, "supported: int, bigint_, bigint64, numeric, text (from drizzle-orm/pg-core), boolean, and `T | null`");
	}
	/**
	* Registers a variable. One flat namespace per procedure — PL/pgSQL gets a
	* single hoisted DECLARE block (invariant 5), so shadowing/redeclaration is
	* rejected rather than renamed. Emitted names are checked lowercase-folded,
	* because unquoted PostgreSQL identifiers fold to lowercase.
	*/
	declareName(scope, nameNode, info, emittedNames) {
		if (scope.ctx.declared.get(info.name)) {
			this.diags.error(nameNode, Codes.Redeclaration, `'${info.name}' is already declared in this procedure`, "PL/pgSQL has a single hoisted DECLARE block — shadowing and redeclaration are not supported; rename one of them");
			return false;
		}
		if (!this.reserveEmitted(scope.ctx, nameNode, info.name, emittedNames)) return false;
		scope.ctx.declared.set(info.name, nameNode);
		scope.set(info);
		scope.ctx.tryFrames[scope.ctx.tryFrames.length - 1]?.declared.add(info);
		return true;
	}
	/** Reserves lowercase-folded emitted names without introducing a source name. */
	reserveEmitted(ctx, nameNode, displayName, emittedNames) {
		for (const emitted of emittedNames) {
			const folded = identityOf(emitted);
			const prior = ctx.emittedLower.get(folded);
			if (prior !== void 0) {
				if (folded.endsWith("__count")) this.diags.error(nameNode, Codes.NameCollision, `'${displayName}' collides with the compiler-generated variable '${prior}'`, "the compiler reserves `<name>__count` for `const <name> = sql`...`` bindings — rename one of them");
				else this.diags.error(nameNode, Codes.NameCollision, `'${displayName}' collides with '${prior}' once lowercased`, "unquoted PostgreSQL identifiers fold to lowercase — rename one of them");
				return false;
			}
		}
		for (const emitted of emittedNames) ctx.emittedLower.set(identityOf(emitted), emitted);
		return true;
	}
};
/** Visit every child node (arrays and single nodes) of an oxc AST node. */
function forEachChildNode(node, visit) {
	for (const key in node) {
		if (key === "type" || key === "start" || key === "end") continue;
		const value = node[key];
		if (Array.isArray(value)) {
			for (const item of value) if (item && typeof item === "object" && typeof item.type === "string") visit(item);
		} else if (value && typeof value === "object" && typeof value.type === "string") visit(value);
	}
}
/** Collects the names bound by a binding pattern (params, declarators, ...). */
function collectPatternNames(pattern, into) {
	if (!pattern || typeof pattern !== "object") return;
	switch (pattern.type) {
		case "Identifier":
			into.add(pattern.name);
			return;
		case "ObjectPattern":
			for (const p of pattern.properties ?? []) if (p.type === "Property") collectPatternNames(p.value, into);
			else if (p.type === "RestElement") collectPatternNames(p.argument, into);
			return;
		case "ArrayPattern":
			for (const e of pattern.elements ?? []) collectPatternNames(e, into);
			return;
		case "AssignmentPattern":
			collectPatternNames(pattern.left, into);
			return;
		case "RestElement":
			collectPatternNames(pattern.argument, into);
			return;
	}
}
function isNumericLiteralish(node) {
	if (isLiteralOfType(node, "number")) return true;
	if (node.type === "UnaryExpression" && node.operator === "-") return isLiteralOfType(node.argument, "number");
	return false;
}
/**
* The identifier PostgreSQL actually sees: quoted names keep their case,
* unquoted ones fold to lowercase. Collisions are checked on this.
*/
function identityOf(emitted) {
	return emitted.startsWith("\"") ? emitted.slice(1, -1).replaceAll("\"\"", "\"") : emitted.toLowerCase();
}
//#endregion
//#region src/dialects/postgres/procedures/compile.ts
/**
* oxc-parser is a native module: drizzle-kit loads it only when a schema
* actually declares procedures, and asks the user to install it otherwise.
*/
let parser;
async function loadParser() {
	if (parser) return parser;
	try {
		parser = (await import("oxc-parser")).parseSync;
	} catch (error) {
		throw new Error("Compiling procedure() declarations requires the 'oxc-parser' package — install it as a dev dependency: npm i -D oxc-parser", { cause: error });
	}
	return parser;
}
var PhaseTimer = class {
	timings = [];
	run(phase, fn) {
		const t0 = performance.now();
		const result = fn();
		this.timings.push({
			phase,
			ms: performance.now() - t0
		});
		return result;
	}
};
/**
* parse (oxc) → import table → schema registry (drizzle introspection) →
* whitelist visitor → IR → emitter. Async because drizzle schema modules
* are dynamically imported at compile time (like drizzle-kit does).
*/
async function compileFile(entryPath, options = {}) {
	const resolved = path$1.resolve(entryPath);
	const parse = await loadParser();
	const timer = new PhaseTimer();
	return guarded(resolved, timer, async () => {
		const text = timer.run("read entry", () => fs.readFileSync(resolved, "utf8"));
		return compile(new SourceScript(resolved, text), timer, parse, options);
	});
}
/**
* The compiler must NEVER throw — every failure is a diagnostic. This
* backstop catches what no visitor check can (e.g. the parser itself
* hitting a limit on pathological input).
*/
async function guarded(file, timer, run) {
	try {
		return await run();
	} catch (error) {
		const diagnostics = new Diagnostics();
		diagnostics.fileError(file, Codes.InternalError, `the compiler hit an internal limit: ${error instanceof Error ? error.message : String(error)}`, "simplify the input — e.g. flatten deeply nested or extremely long expressions");
		return {
			sql: null,
			procedures: [],
			diagnostics: diagnostics.all,
			timings: timer.timings
		};
	}
}
async function compile(script, timer, parseSync, options) {
	const diagnostics = new Diagnostics();
	const reporter = diagnostics.forFile(script);
	const parsed = timer.run("parse (oxc)", () => parseSync(script.filePath, script.text));
	if (parsed.errors.length > 0) {
		for (const parseError of parsed.errors) {
			const label = parseError.labels?.[0];
			reporter.parseError(label ?? {
				start: 0,
				end: 1
			}, parseError.message);
		}
		return {
			sql: null,
			procedures: [],
			diagnostics: diagnostics.all,
			timings: timer.timings
		};
	}
	const imports = timer.run("resolve imports", () => new ImportTable(parsed.program, script.filePath));
	const t0Schema = performance.now();
	const schema = await loadSchemaRegistry(imports, reporter, {
		entryPath: script.filePath,
		parse: parseSync,
		loadModule: options.loadModule,
		entryExports: options.entryExports
	});
	timer.timings.push({
		phase: "schema registry (drizzle import + introspection)",
		ms: performance.now() - t0Schema
	});
	if (diagnostics.hasErrors) return {
		sql: null,
		procedures: [],
		diagnostics: diagnostics.all,
		timings: timer.timings
	};
	const procedures = timer.run("whitelist visitor", () => {
		return new WhitelistVisitor(imports, reporter, schema, script).visitSourceFile(parsed.program);
	});
	if (diagnostics.hasErrors) return {
		sql: null,
		procedures,
		diagnostics: diagnostics.all,
		timings: timer.timings
	};
	return {
		sql: timer.run("emit", () => procedures.map(emitProcedure).join("\n\n")),
		procedures,
		diagnostics: [],
		timings: timer.timings
	};
}
//#endregion
//#region src/dialects/postgres/procedures/compile-schema.ts
/** Compiles every schema file that exports procedures. Names must be unique across files (after folding). */
async function compileProcedureFiles(files, loadModule) {
	const result = {
		procedures: [],
		errors: []
	};
	const diagnostics = [];
	const seen = /* @__PURE__ */ new Map();
	for (const file of files) {
		const compiled = await compileFile(file.path, {
			loadModule,
			entryExports: file.exports
		});
		diagnostics.push(...compiled.diagnostics);
		if (compiled.diagnostics.length > 0) continue;
		const exported = new Set(file.exported.map((it) => procedureKey(it.schema, it.name)));
		for (const ir of compiled.procedures) {
			const def = procedureFromIR(ir);
			const key = procedureKey(def.schema, def.name);
			if (!exported.has(key)) continue;
			const prior = seen.get(key);
			if (prior) {
				result.errors.push(`procedure '${key}' is declared in both ${prior} and ${file.path}`);
				continue;
			}
			seen.set(key, file.path);
			result.procedures.push(def);
		}
	}
	if (diagnostics.length > 0) result.errors.unshift(formatDiagnostics(diagnostics, { relativeTo: process.cwd() }));
	result.procedures.sort((a, b) => a.name.localeCompare(b.name));
	return result;
}
/** Unquoted procedure names fold to lowercase, so the declared name matches the compiled one folded. */
const procedureKey = (schema, name) => `${schema ?? "public"}.${name.toLowerCase()}`;
//#endregion
//#region src/dialects/postgres/drizzle.ts
var drizzle_exports = /* @__PURE__ */ __exportAll({
	SchemaSource: () => SchemaSource,
	defaultFromColumn: () => defaultFromColumn,
	fromDrizzleSchema: () => fromDrizzleSchema,
	fromExports: () => fromExports,
	policyFrom: () => policyFrom,
	prepareFromSchemaFiles: () => prepareFromSchemaFiles,
	transformOnUpdateDelete: () => transformOnUpdateDelete,
	unwrapColumn: () => unwrapColumn
});
const policyFrom = (policy, dialect) => {
	const mappedTo = !policy.to ? ["public"] : typeof policy.to === "string" ? [policy.to] : is(policy.to, PgRole) ? [policy.to.name] : Array.isArray(policy.to) ? policy.to.map((it) => {
		if (typeof it === "string") return it;
		else if (is(it, PgRole)) return it.name;
		return "";
	}) : "";
	const policyAs = policy.as?.toUpperCase() ?? "PERMISSIVE";
	const policyFor = policy.for?.toUpperCase() ?? "ALL";
	const policyTo = mappedTo.sort();
	const policyUsing = is(policy.using, SQL) ? dialect.sqlToQuery(policy.using).sql : null;
	const withCheck = is(policy.withCheck, SQL) ? dialect.sqlToQuery(policy.withCheck).sql : null;
	return {
		name: policy.name,
		as: policyAs,
		for: policyFor,
		roles: policyTo,
		using: policyUsing,
		withCheck
	};
};
const unwrapColumn = (column) => {
	const dimensions = column.dimensions ?? 0;
	const baseColumn = column;
	const isEnum = is(baseColumn, PgEnumColumn) || is(baseColumn, PgEnumObjectColumn);
	const typeSchema = isEnum ? baseColumn.enum.schema || "public" : null;
	let sqlBaseType = baseColumn.getSQLType();
	sqlBaseType = sqlBaseType.replace(", ", ",");
	sqlBaseType = sqlBaseType.startsWith("timestamp (") ? sqlBaseType.replace("timestamp (", "timestamp(") : sqlBaseType;
	const { type, options } = splitSqlType(sqlBaseType);
	return {
		baseColumn,
		dimensions,
		isEnum,
		typeSchema,
		sqlType: dimensions > 0 ? `${sqlBaseType}${"[]".repeat(dimensions)}` : sqlBaseType,
		baseType: type,
		options
	};
};
const transformOnUpdateDelete = (on) => {
	if (on === "no action") return "NO ACTION";
	if (on === "cascade") return "CASCADE";
	if (on === "restrict") return "RESTRICT";
	if (on === "set default") return "SET DEFAULT";
	if (on === "set null") return "SET NULL";
	assertUnreachable(on);
};
const defaultFromColumn = (base, def, dimensions, dialect) => {
	if (typeof def === "undefined") return null;
	if (is(def, SQL)) {
		let sql = dialect.sqlToQuery(def).sql;
		sql = trimDefaultValueSuffix(sql);
		return sql;
	}
	const { baseColumn, isEnum } = unwrapColumn(base);
	const grammarType = typeFor(base.getSQLType(), isEnum);
	if (is(baseColumn, PgPointTuple) || is(baseColumn, PgPointObject)) return dimensions > 0 && Array.isArray(def) ? def.flat(5).length === 0 ? "'{}'" : Point.defaultArrayFromDrizzle(def, dimensions, baseColumn.mode) : Point.defaultFromDrizzle(def, baseColumn.mode);
	if (is(baseColumn, PgLineABC) || is(baseColumn, PgLineTuple)) return dimensions > 0 && Array.isArray(def) ? def.flat(5).length === 0 ? "'{}'" : Line.defaultArrayFromDrizzle(def, dimensions, baseColumn.mode) : Line.defaultFromDrizzle(def, baseColumn.mode);
	if (is(baseColumn, PgGeometry) || is(baseColumn, PgGeometryObject)) return dimensions > 0 && Array.isArray(def) ? def.flat(5).length === 0 ? "'{}'" : GeometryPoint.defaultArrayFromDrizzle(def, dimensions, baseColumn.mode, baseColumn.srid) : GeometryPoint.defaultFromDrizzle(def, baseColumn.mode, baseColumn.srid);
	if (dimensions > 0 && Array.isArray(def)) {
		if (def.flat(5).length === 0) return "'{}'";
		return grammarType.defaultArrayFromDrizzle(def, dimensions);
	}
	return grammarType.defaultFromDrizzle(def);
};
const viewKey = (chunk) => {
	const config = isPgView(chunk) ? getViewConfig(chunk) : isPgMaterializedView(chunk) ? getMaterializedViewConfig(chunk) : null;
	return config ? entityKey(config.schema ?? "public", config.originalName) : null;
};
const fromDrizzleSchema = (schema, filter) => {
	const dialect = new PgDialect();
	const errors = [];
	const warnings = [];
	const metadata = { viewDependencies: /* @__PURE__ */ new Map() };
	const res = {
		indexes: [],
		pks: [],
		fks: [],
		uniques: [],
		checks: [],
		columns: [],
		policies: [],
		enums: [],
		roles: [],
		privileges: [],
		schemas: [],
		sequences: [],
		tables: [],
		viewColumns: [],
		views: [],
		procedures: []
	};
	res.schemas = schema.schemas.filter((it) => {
		return !it.isExisting && it.schemaName !== "public" && filter({
			type: "schema",
			name: it.schemaName
		});
	}).map((it) => ({
		entityType: "schemas",
		name: it.schemaName
	}));
	const tableConfigPairs = schema.tables.map((it) => {
		return {
			config: getTableConfig(it),
			table: it
		};
	}).filter((x) => {
		return filter({
			type: "table",
			schema: x.config.schema ?? "public",
			name: x.config.name
		});
	});
	for (const policy of schema.policies) {
		if (!("_linkedTable" in policy) || typeof policy._linkedTable === "undefined") {
			warnings.push({
				type: "policy_not_linked",
				policy: policy.name
			});
			continue;
		}
		const { schema: configSchema, name: tableName } = getTableConfig(policy._linkedTable);
		if (!filter({
			type: "table",
			schema: configSchema ?? "public",
			name: tableName
		})) continue;
		const p = policyFrom(policy, dialect);
		res.policies.push({
			entityType: "policies",
			schema: configSchema ?? "public",
			table: tableName,
			name: p.name,
			as: p.as,
			for: p.for,
			roles: p.roles,
			using: p.using,
			withCheck: p.withCheck
		});
	}
	res.tables = tableConfigPairs.map((it) => {
		const config = it.config;
		const schema = config.schema ?? "public";
		const isRlsEnabled = config.enableRLS || config.policies.length > 0 || res.policies.some((x) => x.schema === schema && x.table === config.name);
		return {
			entityType: "tables",
			schema,
			name: config.name,
			isRlsEnabled
		};
	});
	for (const { table, config } of tableConfigPairs) {
		const { name: tableName, columns: drizzleColumns, indexes: drizzleIndexes, foreignKeys: drizzleFKs, checks: drizzleChecks, schema: drizzleSchema, primaryKeys: drizzlePKs, uniqueConstraints: drizzleUniques, policies: drizzlePolicies } = config;
		const schema = drizzleSchema || "public";
		res.columns.push(...drizzleColumns.map((column) => {
			const { name } = column;
			const isPk = column.primary || config.primaryKeys.find((pk) => pk.columns.some((col) => col.name ? col.name === column.name : col.keyAsName === column.keyAsName)) !== void 0;
			const notNull = column.notNull || isPk;
			const generated = column.generated;
			const identity = column.generatedIdentity;
			const increment = stringFromIdentityProperty(identity?.sequenceOptions?.increment) ?? "1";
			const minValue = stringFromIdentityProperty(identity?.sequenceOptions?.minValue) ?? (parseFloat(increment) < 0 ? minRangeForIdentityBasedOn(column.columnType) : "1");
			const maxValue = stringFromIdentityProperty(identity?.sequenceOptions?.maxValue) ?? (parseFloat(increment) < 0 ? "-1" : maxRangeForIdentityBasedOn(column.getSQLType()));
			const startWith = stringFromIdentityProperty(identity?.sequenceOptions?.startWith) ?? (parseFloat(increment) < 0 ? maxValue : minValue);
			const cache = Number(stringFromIdentityProperty(identity?.sequenceOptions?.cache) ?? 1);
			const generatedValue = generated ? {
				as: is(generated.as, SQL) ? dialect.sqlToQuery(generated.as).sql : typeof generated.as === "function" ? dialect.sqlToQuery(generated.as()).sql : String(generated.as),
				type: "stored"
			} : null;
			const identityValue = identity ? {
				type: identity.type,
				name: identity.sequenceName ?? `${tableName}_${name}_seq`,
				increment,
				startWith,
				minValue,
				maxValue,
				cache,
				cycle: identity?.sequenceOptions?.cycle ?? false
			} : null;
			const { baseColumn, typeSchema, sqlType } = unwrapColumn(column);
			const dimensions = sqlType.match(/\[\d*\]/g)?.length ?? 0;
			const columnDefault = defaultFromColumn(baseColumn, column.default, dimensions, dialect);
			return {
				entityType: "columns",
				schema,
				table: tableName,
				name,
				type: sqlType.replace(/\[\d*\]/g, ""),
				typeSchema: typeSchema ?? null,
				dimensions,
				pk: column.primary,
				pkName: null,
				notNull,
				default: columnDefault,
				generated: generatedValue,
				unique: column.isUnique,
				uniqueName: column.uniqueName ?? null,
				uniqueNullsNotDistinct: column.uniqueType === "not distinct",
				identity: identityValue
			};
		}));
		res.pks.push(...drizzlePKs.map((pk) => {
			const columnNames = pk.columns.map((c) => c.name);
			const name = pk.name || defaultNameForPK(tableName);
			return {
				entityType: "pks",
				schema,
				table: tableName,
				name,
				columns: columnNames,
				nameExplicit: pk.isNameExplicit
			};
		}));
		res.uniques.push(...drizzleUniques.map((unq) => {
			const columnNames = unq.columns.map((c) => c.name);
			const name = unq.isNameExplicit ? unq.name : uniqueKeyName(table, columnNames);
			return {
				entityType: "uniques",
				schema,
				table: tableName,
				name,
				nameExplicit: unq.isNameExplicit,
				nullsNotDistinct: unq.nullsNotDistinct,
				columns: columnNames
			};
		}));
		res.fks.push(...drizzleFKs.map((fk) => {
			const onDelete = fk.onDelete;
			const onUpdate = fk.onUpdate;
			const reference = fk.reference();
			const tableTo = getTableName(reference.foreignTable);
			const schemaTo = getTableConfig(reference.foreignTable).schema || "public";
			const columnsFrom = reference.columns.map((it) => it.name);
			const columnsTo = reference.foreignColumns.map((it) => it.name);
			const name = fk.isNameExplicit() ? fk.getName() : defaultNameForFK(tableName, columnsFrom, tableTo, columnsTo);
			return {
				entityType: "fks",
				schema,
				table: tableName,
				name,
				nameExplicit: fk.isNameExplicit(),
				tableTo,
				schemaTo,
				columns: columnsFrom,
				columnsTo,
				onDelete: onDelete ? transformOnUpdateDelete(onDelete) : null,
				onUpdate: onUpdate ? transformOnUpdateDelete(onUpdate) : null
			};
		}));
		for (const index of drizzleIndexes) {
			const columns = index.config.columns;
			for (const column of columns) {
				if (is(column, IndexedColumn) && column.type !== "PgVector") continue;
				if (is(column, SQL) && !index.config.name) {
					errors.push({
						type: "index_no_name",
						schema,
						table: getTableName(index.config.table),
						sql: dialect.sqlToQuery(column).sql
					});
					continue;
				}
				if (is(column, IndexedColumn) && column.type === "PgVector" && !column.indexConfig.opClass) {
					const columnName = column.name;
					errors.push({
						type: "pgvector_index_noop",
						table: tableName,
						column: columnName,
						indexName: index.config.name,
						method: index.config.method
					});
				}
			}
		}
		res.indexes.push(...drizzleIndexes.map((value) => {
			const columns = value.config.columns;
			let indexColumnNames = columns.map((it) => {
				return it.name;
			});
			const name = value.config.name ?? indexName(tableName, indexColumnNames);
			let indexColumns = columns.map((it) => {
				if (is(it, SQL)) return {
					value: dialect.sqlToQuery(it, "indexes").sql,
					isExpression: true,
					asc: true,
					nullsFirst: false,
					opclass: null
				};
				else {
					it = it;
					let nullsFirst = false;
					let asc = it.indexConfig?.order ? it.indexConfig.order === "asc" : true;
					if (!asc && !it.indexConfig?.nulls) nullsFirst = true;
					else nullsFirst = it.indexConfig?.nulls ? it.indexConfig.nulls === "first" : nullsFirst;
					return {
						value: it.name,
						isExpression: false,
						asc,
						nullsFirst,
						opclass: it.indexConfig?.opClass ? {
							name: it.indexConfig.opClass,
							default: false
						} : null
					};
				}
			});
			const withOpt = Object.entries(value.config.with || {}).map((it) => `${it[0]}=${it[1]}`).join(", ");
			let where = value.config.where ? dialect.sqlToQuery(value.config.where.inlineParams(), "indexes").sql : "";
			where = where === "true" ? "" : where;
			return {
				entityType: "indexes",
				schema,
				table: tableName,
				name,
				nameExplicit: value.isNameExplicit,
				columns: indexColumns,
				isUnique: value.config.unique,
				where: where ? where : null,
				method: value.config.method ?? "btree",
				with: withOpt,
				forPK: false,
				forUnique: false
			};
		}));
		res.policies.push(...drizzlePolicies.map((policy) => {
			const p = policyFrom(policy, dialect);
			return {
				entityType: "policies",
				schema,
				table: tableName,
				name: p.name,
				as: p.as,
				for: p.for,
				roles: p.roles,
				using: p.using,
				withCheck: p.withCheck
			};
		}));
		res.checks.push(...drizzleChecks.map((check) => {
			const value = dialect.sqlToQuery(check.value.inlineParams(), "indexes").sql;
			const checkName = check.name;
			return {
				entityType: "checks",
				schema,
				table: tableName,
				name: checkName,
				value
			};
		}));
	}
	for (const sequence of schema.sequences) {
		const name = sequence.seqName;
		const increment = stringFromIdentityProperty(sequence.seqOptions?.increment) ?? "1";
		const minValue = stringFromIdentityProperty(sequence.seqOptions?.minValue) ?? (parseFloat(increment) < 0 ? "-9223372036854775808" : "1");
		const maxValue = stringFromIdentityProperty(sequence.seqOptions?.maxValue) ?? (parseFloat(increment) < 0 ? "-1" : "9223372036854775807");
		const startWith = stringFromIdentityProperty(sequence.seqOptions?.startWith) ?? (parseFloat(increment) < 0 ? maxValue : minValue);
		const cache = Number(stringFromIdentityProperty(sequence.seqOptions?.cache) ?? 1);
		res.sequences.push({
			entityType: "sequences",
			name,
			schema: sequence.schema ?? "public",
			incrementBy: increment,
			startWith,
			minValue,
			maxValue,
			cacheSize: cache,
			cycle: sequence.seqOptions?.cycle ?? false
		});
	}
	for (const _role of schema.roles) {
		const role = _role;
		if (role._existing) continue;
		res.roles.push({
			entityType: "roles",
			name: role.name,
			superuser: role.superuser ?? false,
			inherit: role.inherit ?? true,
			createRole: role.createRole ?? false,
			createDb: role.createDb ?? false,
			canLogin: role.canLogin ?? false,
			replication: role.replication ?? false,
			bypassRls: role.bypassRls ?? false,
			connLimit: role.connLimit ?? -1,
			password: role.password ?? null,
			validUntil: role.validUntil ?? null
		});
	}
	const combinedViews = [...schema.views, ...schema.matViews].map((it) => {
		if (is(it, PgView)) return {
			...getViewConfig(it),
			materialized: false,
			tablespace: void 0,
			using: void 0,
			withNoData: void 0
		};
		else return {
			...getMaterializedViewConfig(it),
			materialized: true
		};
	});
	for (const message of schema.procedureErrors ?? []) errors.push({
		type: "procedure_compile_error",
		message
	});
	if (schema.compiledProcedures) for (const it of schema.compiledProcedures) {
		if (!filter({
			type: "schema",
			name: it.schema
		})) continue;
		res.procedures.push({
			entityType: "procedures",
			...it
		});
	}
	else if (schema.procedures && schema.procedures.length > 0) errors.push({
		type: "procedure_source_unavailable",
		names: schema.procedures.map((it) => it.name)
	});
	for (const it of schema.unsupportedProcedures ?? []) {
		const key = unsupportedProcedureKey(it.definition);
		if (!key) errors.push({
			type: "procedure_unsupported_invalid",
			definition: it.definition.slice(0, 80)
		});
		else if (res.procedures.some((p) => p.schema === key.schema && p.name === key.name)) errors.push({
			type: "procedure_name_duplicate",
			schema: key.schema,
			name: key.name
		});
	}
	for (const view of combinedViews) {
		if (view.isExisting || !filter({
			type: "table",
			schema: view.schema ?? "public",
			name: view.name
		})) continue;
		const { name: viewName, schema, query, tablespace, using, withNoData, materialized } = view;
		const viewSchema = schema ?? "public";
		const opt = view.with;
		const withOpt = opt ? {
			checkOption: getOrNull(opt, "checkOption"),
			securityBarrier: getOrNull(opt, "securityBarrier"),
			securityInvoker: getOrNull(opt, "securityInvoker"),
			autovacuumEnabled: getOrNull(opt, "autovacuumEnabled"),
			autovacuumFreezeMaxAge: getOrNull(opt, "autovacuumFreezeMaxAge"),
			autovacuumFreezeMinAge: getOrNull(opt, "autovacuumFreezeMinAge"),
			autovacuumFreezeTableAge: getOrNull(opt, "autovacuumFreezeTableAge"),
			autovacuumMultixactFreezeMaxAge: getOrNull(opt, "autovacuumMultixactFreezeMaxAge"),
			autovacuumMultixactFreezeMinAge: getOrNull(opt, "autovacuumMultixactFreezeMinAge"),
			autovacuumMultixactFreezeTableAge: getOrNull(opt, "autovacuumMultixactFreezeTableAge"),
			autovacuumVacuumCostDelay: getOrNull(opt, "autovacuumVacuumCostDelay"),
			autovacuumVacuumCostLimit: getOrNull(opt, "autovacuumVacuumCostLimit"),
			autovacuumVacuumScaleFactor: getOrNull(opt, "autovacuumVacuumScaleFactor"),
			autovacuumVacuumThreshold: getOrNull(opt, "autovacuumVacuumThreshold"),
			fillfactor: getOrNull(opt, "fillfactor"),
			logAutovacuumMinDuration: getOrNull(opt, "logAutovacuumMinDuration"),
			parallelWorkers: getOrNull(opt, "parallelWorkers"),
			toastTupleTarget: getOrNull(opt, "toastTupleTarget"),
			userCatalogTable: getOrNull(opt, "userCatalogTable"),
			vacuumIndexCleanup: getOrNull(opt, "vacuumIndexCleanup"),
			vacuumTruncate: getOrNull(opt, "vacuumTruncate")
		} : null;
		const hasNonNullOpts = Object.values(withOpt ?? {}).filter((x) => x !== null).length > 0;
		res.views.push({
			entityType: "views",
			definition: dialect.sqlToQuery(query).sql,
			name: viewName,
			schema: viewSchema,
			with: hasNonNullOpts ? withOpt : null,
			withNoData: withNoData ?? null,
			materialized,
			tablespace: tablespace ?? null,
			using: using ?? null
		});
		metadata.viewDependencies.set(entityKey(viewSchema, viewName), findViewDependencies(query, viewKey));
	}
	res.enums = schema.enums.map((e) => {
		return {
			entityType: "enums",
			name: e.enumName,
			schema: e.schema || "public",
			values: e.enumValues
		};
	});
	return {
		schema: res,
		metadata,
		errors,
		warnings
	};
};
const fromExports = (exports) => {
	const tables = [];
	const enums = [];
	const schemas = [];
	const sequences = [];
	const roles = [];
	const policies = [];
	const views = [];
	const matViews = [];
	const relations = [];
	const procedures = [];
	const unsupportedProcedures = [];
	Object.values(exports).forEach((t) => {
		if (isProcedureEntity(t)) return;
		if (entityKindOf(t) === "PgUnsupportedProcedure") return;
		if (isPgEnum(t)) {
			enums.push(t);
			return;
		}
		if (is(t, PgTable)) tables.push(t);
		if (is(t, PgSchema)) schemas.push(t);
		if (isPgView(t)) views.push(t);
		if (isPgMaterializedView(t)) matViews.push(t);
		if (isPgSequence(t)) sequences.push(t);
		if (is(t, PgRole)) roles.push(t);
		if (is(t, PgPolicy)) policies.push(t);
		if (is(t, Relations)) relations.push(t);
	});
	return {
		tables,
		enums,
		schemas,
		sequences,
		views,
		matViews,
		roles,
		policies,
		relations,
		procedures,
		unsupportedProcedures
	};
};
const entityKindOf = (value) => typeof value === "object" && value !== null ? value.constructor?.[entityKind] : void 0;
const isProcedureEntity = (value) => entityKindOf(value) === "PgProcedure";
const prepareFromSchemaFiles = async (imports) => {
	const tables = [];
	const enums = [];
	const schemas = [];
	const sequences = [];
	const views = [];
	const roles = [];
	const policies = [];
	const matViews = [];
	const relations = [];
	const procedures = [];
	const unsupportedProcedures = [];
	const procedureFiles = [];
	for (let i = 0; i < imports.length; i++) {
		const it = imports[i];
		const i0 = await loadModule(it);
		const prepared = fromExports(i0);
		procedures.push(...prepared.procedures);
		unsupportedProcedures.push(...prepared.unsupportedProcedures);
		if (prepared.procedures.length > 0) procedureFiles.push({
			path: it,
			exports: i0,
			exported: prepared.procedures
		});
		tables.push(...prepared.tables);
		enums.push(...prepared.enums);
		schemas.push(...prepared.schemas);
		sequences.push(...prepared.sequences);
		views.push(...prepared.views);
		matViews.push(...prepared.matViews);
		roles.push(...prepared.roles);
		policies.push(...prepared.policies);
		relations.push(...prepared.relations);
	}
	return {
		tables,
		enums,
		schemas,
		sequences,
		views,
		matViews,
		roles,
		policies,
		relations,
		procedures,
		unsupportedProcedures,
		...procedureFiles.length > 0 ? await compileProcedureFiles(procedureFiles, (path) => loadModule(path)).then((it) => ({
			compiledProcedures: it.procedures,
			procedureErrors: it.errors
		})) : {
			compiledProcedures: [],
			procedureErrors: []
		}
	};
};
const SchemaSource = {
	fromFilenames(filenames) {
		return { load: () => prepareFromSchemaFiles(filenames) };
	},
	fromSchema(schema) {
		return { load: async () => schema };
	}
};
//#endregion
export { fromDrizzleSchema as n, prepareFromSchemaFiles as r, drizzle_exports as t };
