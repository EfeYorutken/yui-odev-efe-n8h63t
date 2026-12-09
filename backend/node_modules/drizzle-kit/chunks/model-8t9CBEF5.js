
//#region src/dialects/postgres/procedures/emit.ts
/**
* IR → PL/pgSQL text. Mechanical by design: all renaming and validation
* happened in the visitor. The one semantic rule that lives here is layout
* of inseparable nodes — a sql statement and its GET DIAGNOSTICS are emitted
* strictly adjacent because they arrive as a single IR node (invariant 1).
*/
const INDENT = "  ";
function emitProcedure(proc) {
	const lines = [];
	const ins = proc.params.map((p) => `${p.emitted} ${p.type}${p.default !== void 0 ? ` DEFAULT ${p.default}` : ""}`);
	const inouts = proc.returns.map((o) => `INOUT ${o.emitted} ${o.type} DEFAULT NULL`);
	const params = [...ins, ...inouts].join(", ");
	const body = [];
	emitStmts(proc.body, 1, body);
	const qualifiedName = proc.schema ? `"${proc.schema.replaceAll("\"", "\"\"")}".${proc.name}` : proc.name;
	lines.push(`CREATE OR REPLACE PROCEDURE ${qualifiedName}(${params})`);
	lines.push("LANGUAGE plpgsql");
	const inner = [];
	if (proc.returns.length > 0) inner.push("#variable_conflict use_column");
	if (proc.decls.length > 0) {
		inner.push("DECLARE");
		for (const d of proc.decls) inner.push(`${INDENT}${d.emitted} ${d.type};`);
	}
	inner.push("BEGIN");
	inner.push(...body);
	inner.push("END;");
	const quote = dollarQuote$1(inner.join("\n"));
	lines.push(`AS ${quote}`);
	lines.push(...inner);
	lines.push(`${quote};`);
	return lines.join("\n");
}
/** $$ unless the body itself contains $$. */
function dollarQuote$1(body) {
	let tag = "$$";
	while (body.includes(tag)) tag = tag === "$$" ? "$tspgc$" : `$tspgc${tag.length}$`;
	return tag;
}
function emitStmts(stmts, level, out) {
	for (const stmt of stmts) emitStmt(stmt, level, out);
}
function emitStmt(stmt, level, out) {
	const ind = INDENT.repeat(level);
	switch (stmt.kind) {
		case "assign":
			out.push(`${ind}${stmt.target} := ${emitExpr(stmt.expr)};`);
			return;
		case "sql":
			out.push(`${ind}${emitSqlText(stmt.sql)};`);
			if (stmt.result) out.push(`${ind}GET DIAGNOSTICS ${stmt.result.countVar} = ROW_COUNT;`);
			return;
		case "sql-one":
			out.push(`${ind}${emitSqlText(stmt.sql)} INTO STRICT ${stmt.into};`);
			return;
		case "sql-maybe-one":
			out.push(`${ind}${emitSqlText(stmt.sql)} INTO ${stmt.into};`);
			out.push(`${ind}GET DIAGNOSTICS ${stmt.countVar} = ROW_COUNT;`);
			return;
		case "for-many":
			out.push(`${ind}FOR ${stmt.recordVar} IN ${emitSqlText(stmt.sql)} LOOP`);
			emitStmts(stmt.body, level + 1, out);
			out.push(`${ind}END LOOP;`);
			return;
		case "lock-rows":
			out.push(`${ind}PERFORM 1 FROM ${stmt.table} WHERE id IN (${stmt.ids.map((id) => id.emitted).join(", ")}) ORDER BY id FOR UPDATE;`);
			return;
		case "if":
			stmt.branches.forEach((branch, i) => {
				out.push(`${ind}${i === 0 ? "IF" : "ELSIF"} ${emitExpr(branch.cond)} THEN`);
				emitStmts(branch.body, level + 1, out);
			});
			if (stmt.elseBody) {
				out.push(`${ind}ELSE`);
				emitStmts(stmt.elseBody, level + 1, out);
			}
			out.push(`${ind}END IF;`);
			return;
		case "while":
			out.push(`${ind}WHILE ${emitExpr(stmt.cond)} LOOP`);
			emitStmts(stmt.body, level + 1, out);
			out.push(`${ind}END LOOP;`);
			return;
		case "raise": {
			const using = [`ERRCODE = '${stmt.errcode}'`];
			if (stmt.detail) using.push(`DETAIL = ${emitFormatValue(stmt.detail)}`);
			if (stmt.hint) using.push(`HINT = ${emitFormatValue(stmt.hint)}`);
			out.push(`${ind}RAISE EXCEPTION ${emitRaiseFormat(stmt.message)} USING ${using.join(", ")};`);
			return;
		}
		case "return":
			out.push(`${ind}RETURN;`);
			return;
		case "exit":
			out.push(`${ind}EXIT;`);
			return;
		case "continue":
			out.push(`${ind}CONTINUE;`);
			return;
		case "commit":
			out.push(`${ind}COMMIT;`);
			return;
		case "try": {
			const inner = INDENT.repeat(level + 1);
			out.push(`${ind}BEGIN`);
			emitStmts(stmt.body, level + 1, out);
			out.push(`${ind}EXCEPTION`);
			for (const cond of stmt.conditions) {
				const when = /^[0-9A-Z]{5}$/.test(cond) ? `SQLSTATE '${cond}'` : cond;
				out.push(`${inner}WHEN ${when} THEN`);
				const h = INDENT.repeat(level + 2);
				if (!stmt.err) {
					out.push(`${h}NULL;`);
					continue;
				}
				out.push(`${h}${stmt.err.codeVar} := '${cond}';`);
				if (stmt.err.items.length > 0) {
					const items = stmt.err.items.map((i) => `${i.variable} = ${i.item}`).join(", ");
					out.push(`${h}GET STACKED DIAGNOSTICS ${items};`);
				}
			}
			out.push(`${ind}END;`);
			return;
		}
		case "rollback":
			out.push(`${ind}ROLLBACK;`);
			return;
		case "notice":
			out.push(`${ind}RAISE ${stmt.level} ${emitRaiseFormat(stmt.message)};`);
			return;
	}
}
/** Interpolations are renamed identifiers or quoted schema names (invariant 3). */
function emitSqlText(sql) {
	let text = sql.parts[0];
	sql.args.forEach((arg, i) => {
		text += (arg.kind === "ident" ? arg.emitted : arg.sql) + sql.parts[i + 1];
	});
	return text;
}
/** RAISE messages are format strings: ' and % both need escaping. */
function escapeRaise(message) {
	return message.replaceAll("'", "''").replaceAll("%", "%%");
}
/**
* `'low on %: %', v_a, v_b` — RAISE's own format string + arguments.
*
* RAISE knows only `%` (placeholder) and `%%` (literal %), scanned left to
* right — so a placeholder directly followed by a literal % (`${x}%`) or by
* another placeholder (`${a}${b}`) is unrepresentable: both produce `%%`,
* which reads as a literal. Those messages go through format() instead
* (`%s` placeholders are unambiguous): RAISE NOTICE '%', format(...).
*/
function emitRaiseFormat(fmt) {
	if (fmt.parts.some((p, i) => i > 0 && (p.startsWith("%") || p === "" && i < fmt.parts.length - 1))) return `'%', ${emitFormatValue(fmt)}`;
	return [`'${fmt.parts.map(escapeRaise).join("%")}'`, ...fmt.args.map((a) => emitExpr(a))].join(", ");
}
/**
* A USING option value is a plain expression: a literal when there are no
* holes, otherwise format() (which uses %s placeholders and %% escapes).
*/
function emitFormatValue(fmt) {
	if (fmt.args.length === 0) return `'${fmt.parts[0].replaceAll("'", "''")}'`;
	return `format(${[`'${fmt.parts.map((p) => p.replaceAll("'", "''").replaceAll("%", "%%")).join("%s")}'`, ...fmt.args.map((a) => emitExpr(a))].join(", ")})`;
}
function precedenceOf(expr) {
	switch (expr.kind) {
		case "binary": switch (expr.op) {
			case "OR": return 1;
			case "AND": return 2;
			case "=":
			case "<>":
			case "<":
			case "<=":
			case ">":
			case ">=": return 4;
			case "||": return 5;
			case "+":
			case "-": return 6;
			case "*":
			case "/":
			case "%": return 7;
		}
		case "not": return 3;
		case "neg": return 8;
		case "is-null": return 4;
		default: return 9;
	}
}
function emitExpr(expr) {
	switch (expr.kind) {
		case "ident": return expr.emitted;
		case "field": return `${expr.record}.${expr.field}`;
		case "literal": return expr.sql;
		case "binary": {
			const prec = precedenceOf(expr);
			const leftMin = prec === 4 ? prec + 1 : prec;
			return `${wrap(expr.left, leftMin)} ${expr.op} ${wrap(expr.right, prec + 1)}`;
		}
		case "not": return `NOT ${wrap(expr.operand, 4)}`;
		case "neg": return `-${wrap(expr.operand, 9)}`;
		case "case-when": return `CASE WHEN ${emitExpr(expr.cond)} THEN ${emitExpr(expr.then)} ELSE ${emitExpr(expr.else)} END`;
		case "is-null": return `${wrap(expr.operand, 5)} IS NULL`;
		case "coalesce": return `coalesce(${expr.args.map(emitExpr).join(", ")})`;
	}
}
function wrap(expr, minPrec) {
	const text = emitExpr(expr);
	return precedenceOf(expr) < minPrec ? `(${text})` : text;
}
//#endregion
//#region src/dialects/postgres/procedures/decompile.ts
/**
* PL/pgSQL → TS DSL decompiler ("pull" for procedures). Scope: the regular
* subset the emitter produces — DECLARE block, p_/v_ naming, quoted INOUT results,
* :=/IF/WHILE/FOR-IN/RAISE/GET DIAGNOSTICS/PERFORM-lock statements. The
* input may be tspgc's own output or pg_get_functiondef() text from a live
* database (header formatting differences are tolerated; the body text is
* preserved verbatim by Postgres).
*
* Anything outside the subset fails LOUDLY with the offending line — the
* DSL is a whitelist, so arbitrary plpgsql is unrepresentable by design.
*
* Verification is structural: the lifted ProcedureIR is re-emitted through
* the ordinary emitter and compared against the (normalized) input, so a
* successful decompile is PROVEN to mean the same SQL.
*/
var DecompileError = class extends Error {
	line;
	constructor(message, line) {
		super(line ? `${message}\n  at: ${line.trim()}` : message);
		this.line = line;
	}
};
/** Decompiles one or more CREATE [OR REPLACE] PROCEDURE statements. */
function decompileSql(sqlInput) {
	const procedures = [];
	for (const block of splitProcedures(sqlInput)) {
		const ir = liftProcedure(block);
		const verified = normalizeSql(emitProcedure(ir)) === normalizeSql(block);
		const printer = new TsPrinter(ir);
		procedures.push({
			ir,
			ts: printer.print(),
			verified
		});
	}
	const needsPgError = procedures.some((p) => p.ir.body.some(containsRaise));
	const typeAliases = /* @__PURE__ */ new Set();
	for (const p of procedures) collectTypeAliases(p.ts, typeAliases);
	const schemaVars = /* @__PURE__ */ new Map();
	for (const p of procedures) if (p.ir.schema && !schemaVars.has(p.ir.schema)) schemaVars.set(p.ir.schema, `${p.ir.schema.replace(/\W/g, "_")}Schema`);
	const header = `import { ${[
		...procedures.some((p) => !p.ir.schema) ? ["procedure"] : [],
		...schemaVars.size > 0 ? ["pgSchema"] : [],
		...needsPgError ? ["PgError"] : [],
		...[...typeAliases].sort()
	].join(", ")} } from 'drizzle-orm/pg-core';\n\n`;
	const schemaDecls = [...schemaVars].map(([schema, v]) => `const ${v} = pgSchema('${schema}');\n\n`).join("");
	const body = procedures.map((p) => {
		const ts = p.ir.schema ? withCallee(p.ts, `${schemaVars.get(p.ir.schema)}.procedure`) : p.ts;
		return `export const ${p.ir.name} = ${ts};`;
	}).join("\n\n");
	return {
		ts: header + schemaDecls + body + "\n",
		procedures
	};
}
/** Printed procedures start with `procedure(`; a schema's procedures are called on its binding instead. */
function withCallee(ts, callee) {
	return ts.replace(/^procedure\(/, `${callee}(`);
}
function containsRaise(stmt) {
	switch (stmt.kind) {
		case "raise": return true;
		case "if": return stmt.branches.some((b) => b.body.some(containsRaise)) || (stmt.elseBody?.some(containsRaise) ?? false);
		case "while":
		case "for-many":
		case "try": return stmt.body.some(containsRaise);
		default: return false;
	}
}
/** The printer emits annotations like `: int` — collect which aliases it used. */
function collectTypeAliases(ts, into) {
	for (const m of ts.matchAll(/(?::| )\b(int|numeric|text|bigint_)\b/g)) into.add(m[1]);
}
function splitProcedures(input) {
	const blocks = [];
	const re = /CREATE\s+(?:OR\s+REPLACE\s+)?PROCEDURE/gi;
	const starts = [];
	for (const m of input.matchAll(re)) starts.push(m.index);
	if (starts.length === 0) throw new DecompileError("no CREATE PROCEDURE statement found in input");
	for (let i = 0; i < starts.length; i++) blocks.push(input.slice(starts[i], starts[i + 1] ?? input.length).trim());
	return blocks;
}
/** Whitespace-insensitive comparison form (per-line trim-right, no blank lines). */
function normalizeSql(sql) {
	return sql.split("\n").map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim() !== "").join("\n").trim().replace(/;$/, "");
}
/**
* Parses a procedure parameter list — the emitter's spelling or Postgres's
* (`pg_get_function_arguments()`: `p_a integer, INOUT "newBalance" numeric
* DEFAULT NULL::numeric` — Postgres quotes names only when it must). Defaults
* are canonicalized to the emitter's form.
*/
function parseParamList(rawParams) {
	const params = [];
	for (const piece of splitTopLevel(rawParams, ",")) {
		const p = piece.trim();
		if (!p) continue;
		const m = p.match(/^(?:(IN|OUT|INOUT)\s+)?([A-Za-z_][A-Za-z0-9_]*|"(?:[^"]|"")+")\s+(.+)$/i);
		if (!m) throw new DecompileError(`unrecognized parameter declaration`, p);
		const mode = (m[1] ?? "IN").toLowerCase();
		if (mode === "out") throw new DecompileError("OUT parameters are not representable in the DSL (results are INOUT ... DEFAULT NULL)", p);
		const [typeText, defaultText] = splitDefault(m[3].trim());
		const name = m[2].startsWith("\"") ? m[2].slice(1, -1).replaceAll("\"\"", "\"") : m[2];
		if (mode === "inout" && (defaultText === void 0 || normalizeDefault(defaultText, p) !== "NULL")) throw new DecompileError("INOUT parameters must be DEFAULT NULL result parameters", p);
		params.push({
			mode,
			name,
			type: typeText.toLowerCase(),
			...defaultText !== void 0 ? { default: normalizeDefault(defaultText, p) } : {}
		});
	}
	return params;
}
function liftProcedure(block) {
	const headerMatch = block.match(/CREATE\s+(?:OR\s+REPLACE\s+)?PROCEDURE\s+(?:"?([A-Za-z_][A-Za-z0-9_]*)"?\.)?"?([A-Za-z_][A-Za-z0-9_]*)"?\s*\(([\s\S]*?)\)\s*LANGUAGE\s+plpgsql/i);
	if (!headerMatch) throw new DecompileError("unrecognized CREATE PROCEDURE header (only LANGUAGE plpgsql is supported)");
	const [, schemaName, name, rawParams] = headerMatch;
	const schema = schemaName && schemaName !== "public" ? schemaName : void 0;
	const params = parseParamList(rawParams);
	const bodyMatch = block.match(/AS\s+(\$[A-Za-z0-9_]*\$)([\s\S]*?)\1/);
	if (!bodyMatch) throw new DecompileError("could not locate the dollar-quoted procedure body");
	const lines = bodyMatch[2].split("\n").map((l) => l.trim()).filter((l) => l !== "");
	const decls = /* @__PURE__ */ new Map();
	let i = 0;
	if (lines[i] === "#variable_conflict use_column") i++;
	if (lines[i] === "DECLARE") {
		i++;
		while (i < lines.length && lines[i] !== "BEGIN") {
			const m = lines[i].match(/^([A-Za-z_][A-Za-z0-9_]*)\s+(.+);$/);
			if (!m) throw new DecompileError("unrecognized DECLARE entry", lines[i]);
			decls.set(m[1], m[2].toLowerCase());
			i++;
		}
	}
	if (lines[i] !== "BEGIN") throw new DecompileError("expected BEGIN", lines[i]);
	i++;
	const endIdx = lines.lastIndexOf("END;");
	if (endIdx === -1) throw new DecompileError("expected END;");
	const knownIdents = /* @__PURE__ */ new Set([...params.filter((p) => p.mode === "in").map((p) => p.name), ...decls.keys()]);
	const stmts = new BodyParser(lines.slice(i, endIdx), knownIdents).parseStatements();
	return {
		name,
		...schema !== void 0 ? { schema } : {},
		dependsOn: [],
		params: params.filter((p) => p.mode === "in").map((p) => ({
			emitted: p.name,
			type: normalizePgType(p.type, p.name),
			...p.default !== void 0 ? { default: p.default } : {}
		})),
		returns: params.filter((p) => p.mode === "inout").map((p) => {
			if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(p.name)) throw new DecompileError(`result parameter "${p.name}" is not a valid TypeScript identifier`);
			return {
				key: p.name,
				emitted: quoteResult(p.name),
				type: normalizePgType(p.type, p.name)
			};
		}),
		decls: [...decls.entries()].map(([emitted, type]) => ({
			emitted,
			type: type === "record" ? "record" : normalizePgType(type, emitted)
		})),
		body: stmts
	};
}
function normalizePgType(type, where) {
	switch (type.trim()) {
		case "integer":
		case "int":
		case "int4": return "integer";
		case "bigint":
		case "int8": return "bigint";
		case "numeric": return "numeric";
		case "text": return "text";
		case "boolean":
		case "bool": return "boolean";
		default: throw new DecompileError(`unsupported SQL type '${type}' (for '${where}') — the DSL supports integer/bigint/numeric/text/boolean`);
	}
}
function stripPrefix(name, prefix) {
	return name.startsWith(prefix) ? name.slice(prefix.length) : name;
}
/** Split on a separator at paren/quote nesting depth zero. */
/** `integer DEFAULT 20` → ['integer', '20']. */
function splitDefault(text) {
	const m = text.match(/^(.*?)\s+DEFAULT\s+(.+)$/i);
	return m ? [m[1], m[2].trim()] : [text, void 0];
}
/** The emitter's spelling of a result parameter: always quoted. */
function quoteResult(name) {
	return `"${name.replaceAll("\"", "\"\"")}"`;
}
function normalizeDefault(text, where) {
	let t = text.replace(/::[a-z ]+$/i, "").trim();
	if (/^NULL$/i.test(t)) return "NULL";
	if (/^true$/i.test(t)) return "TRUE";
	if (/^false$/i.test(t)) return "FALSE";
	const quotedNum = t.match(/^'(-?[0-9]+(?:\.[0-9]+)?)'$/);
	if (quotedNum) t = quotedNum[1];
	if (/^-?[0-9]+(\.[0-9]+)?$/.test(t) || /^'(?:[^']|'')*'$/.test(t)) return t;
	throw new DecompileError("parameter DEFAULT must be a literal", where);
}
/** Index of `token` at paren depth 0 outside '...' strings, or -1. */
function indexOfTopLevel(text, token) {
	let depth = 0;
	let inQuote = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuote) {
			if (c === "'") {
				if (text[i + 1] === "'") i++;
				else inQuote = false;
			}
			continue;
		}
		if (c === "'") inQuote = true;
		else if (c === "(") depth++;
		else if (c === ")") depth--;
		else if (depth === 0 && text.startsWith(token, i)) return i;
	}
	return -1;
}
/** Reads a leading '...' SQL string literal: returns [unescaped-by-'' text, rest]. */
function readQuoted(text, where) {
	if (text[0] !== "'") throw new DecompileError("expected a string literal", where);
	let out = "";
	for (let i = 1; i < text.length; i++) {
		if (text[i] === "'") {
			if (text[i + 1] === "'") {
				out += "'";
				i++;
				continue;
			}
			return [out, text.slice(i + 1)];
		}
		out += text[i];
	}
	throw new DecompileError("unterminated string literal", where);
}
/** Splits a format string on its placeholder (`%` or `%s`); `%%` is a literal %. */
function splitFormat(fmt, placeholder, where) {
	const parts = [];
	let current = "";
	for (let i = 0; i < fmt.length; i++) {
		if (fmt[i] !== "%") {
			current += fmt[i];
			continue;
		}
		if (fmt[i + 1] === "%") {
			current += "%";
			i++;
		} else if (placeholder === "%") {
			parts.push(current);
			current = "";
		} else if (fmt[i + 1] === "s") {
			parts.push(current);
			current = "";
			i++;
		} else throw new DecompileError("unsupported format() placeholder", where);
	}
	parts.push(current);
	return parts;
}
function splitTopLevel(text, sep) {
	const out = [];
	let depth = 0;
	let inQuote = false;
	let current = "";
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (inQuote) {
			current += c;
			if (c === "'") inQuote = text[i + 1] === "'" ? (current += "'", i++, true) : false;
			continue;
		}
		if (c === "'") inQuote = true;
		else if (c === "(") depth++;
		else if (c === ")") depth--;
		if (c === sep && depth === 0 && !inQuote) {
			out.push(current);
			current = "";
			continue;
		}
		current += c;
	}
	out.push(current);
	return out;
}
var BodyParser = class {
	lines;
	knownIdents;
	pos = 0;
	constructor(lines, knownIdents) {
		this.lines = lines;
		this.knownIdents = knownIdents;
	}
	parseStatements(terminators = []) {
		const out = [];
		while (this.pos < this.lines.length) {
			const line = this.lines[this.pos];
			if (terminators.some((t) => line === t || line.startsWith(t))) return out;
			out.push(...this.parseStatement());
		}
		return out;
	}
	next() {
		return this.lines[this.pos++];
	}
	peek() {
		return this.lines[this.pos];
	}
	/**
	* The emitter's ctx.try() block: BEGIN <body> EXCEPTION, then one
	* `WHEN <cond> THEN` handler per condition holding either `NULL;` or
	* `v_<err>__code := '<cond>';` [+ GET STACKED DIAGNOSTICS ...;], END;
	*/
	parseTry() {
		const body = this.parseStatements(["EXCEPTION"]);
		this.expect("EXCEPTION");
		const conditions = [];
		let err;
		let first = true;
		while (this.peek() !== "END;") {
			const when = this.next();
			const wm = when?.match(/^WHEN (?:([a-z_]+)|SQLSTATE '([0-9A-Z]{5})') THEN$/);
			if (!wm) throw new DecompileError("unrecognized exception handler", when ?? "(end of body)");
			const cond = wm[1] ?? wm[2];
			conditions.push(cond);
			const h = this.next();
			if (h === "NULL;") {
				if (!first && err) throw new DecompileError("exception handlers disagree on the error binding", h);
				first = false;
				continue;
			}
			const cm = h?.match(/^([A-Za-z_][A-Za-z0-9_]*) := '([^']*)';$/);
			if (!cm || cm[2] !== cond || !/^v_[A-Za-z0-9_]+__code$/.test(cm[1])) throw new DecompileError("exception handlers must only record the matched condition", h ?? when);
			const items = [];
			if (this.peek()?.startsWith("GET STACKED DIAGNOSTICS ")) {
				const g = this.next();
				const list = g.slice(24, -1);
				for (const piece of list.split(",")) {
					const im = piece.trim().match(/^([A-Za-z_][A-Za-z0-9_]*) = ([A-Z_]+)$/);
					if (!im) throw new DecompileError("unrecognized GET STACKED DIAGNOSTICS item", g);
					items.push({
						variable: im[1],
						item: im[2]
					});
				}
			}
			const name = cm[1].slice(2, -6);
			if (first) err = {
				name,
				codeVar: cm[1],
				items
			};
			else if (!err || err.codeVar !== cm[1] || JSON.stringify(err.items) !== JSON.stringify(items)) throw new DecompileError("exception handlers disagree on the error binding", h);
			first = false;
		}
		this.expect("END;");
		const stmt = {
			kind: "try",
			body,
			conditions
		};
		if (err) stmt.err = err;
		const trailing = [];
		let resName;
		for (let i = body.length - 1; i >= 0; i--) {
			const st = body[i];
			const m = st.kind === "assign" ? st.target.match(/^v_([A-Za-z0-9]+(?:_[A-Za-z0-9]+)*?)__([a-z_][a-z0-9_]*)$/) : null;
			if (!m || resName !== void 0 && m[1] !== resName || err && m[1] === err.name) break;
			resName = m[1];
			trailing.unshift({
				key: m[2],
				emitted: st.target
			});
		}
		if (resName !== void 0) stmt.res = {
			name: resName,
			fields: trailing
		};
		return stmt;
	}
	/** `RAISE <level> '<fmt>'[, args] [USING ERRCODE = '...'[, DETAIL = ...][, HINT = ...]];` */
	parseRaise(line) {
		const lm = line.match(/^RAISE (EXCEPTION|NOTICE|WARNING) /);
		if (!lm || !line.endsWith(";")) throw new DecompileError("unrecognized RAISE", line);
		const [fmt, afterFmt] = readQuoted(line.slice(lm[0].length, -1), line);
		const usingAt = indexOfTopLevel(afterFmt, " USING ");
		const argText = usingAt === -1 ? afterFmt : afterFmt.slice(0, usingAt);
		const usingText = usingAt === -1 ? void 0 : afterFmt.slice(usingAt + 7);
		let argTexts = [];
		if (argText.trim() !== "") {
			if (!argText.startsWith(", ")) throw new DecompileError("unrecognized RAISE arguments", line);
			argTexts = splitTopLevel(argText.slice(2), ",").map((a) => a.trim());
		}
		let message;
		if (fmt === "%" && argTexts.length === 1 && argTexts[0].startsWith("format(")) message = this.parseFormatValue(argTexts[0], line);
		else {
			const args = argTexts.map((a) => parseExpr(a, this.knownIdents));
			message = {
				parts: splitFormat(fmt, "%", line),
				args
			};
			if (message.parts.length !== args.length + 1) throw new DecompileError("RAISE placeholder/argument mismatch", line);
		}
		if (lm[1] !== "EXCEPTION") {
			if (usingText !== void 0) throw new DecompileError("RAISE NOTICE/WARNING options are not representable", line);
			return {
				kind: "notice",
				level: lm[1],
				message
			};
		}
		if (usingText === void 0) throw new DecompileError("RAISE EXCEPTION without USING ERRCODE", line);
		const opts = splitTopLevel(usingText, ",").map((o) => o.trim());
		const code = opts.shift()?.match(/^ERRCODE = '([0-9A-Z]{5})'$/);
		if (!code) throw new DecompileError("RAISE EXCEPTION must start its USING clause with ERRCODE", line);
		const raise = {
			kind: "raise",
			errcode: code[1],
			message
		};
		for (const opt of opts) {
			const om = opt.match(/^(DETAIL|HINT) = (.+)$/);
			if (!om) throw new DecompileError("unsupported RAISE option", line);
			const key = om[1].toLowerCase();
			if (raise[key]) throw new DecompileError(`duplicate RAISE ${om[1]}`, line);
			raise[key] = this.parseFormatValue(om[2], line);
		}
		return raise;
	}
	/** `'text'` or `format('a %s b', x)` — the emitter's USING-value spellings. */
	parseFormatValue(text, line) {
		if (text.startsWith("'")) {
			const [value, rest] = readQuoted(text, line);
			if (rest !== "") throw new DecompileError("unsupported RAISE option value", line);
			return {
				parts: [value],
				args: []
			};
		}
		const fm = text.match(/^format\((.*)\)$/);
		if (!fm) throw new DecompileError("unsupported RAISE option value", line);
		const [fmt, rest] = readQuoted(fm[1], line);
		if (!rest.startsWith(", ")) throw new DecompileError("format() without arguments", line);
		const args = splitTopLevel(rest.slice(2), ",").map((a) => parseExpr(a.trim(), this.knownIdents));
		const parts = splitFormat(fmt, "%s", line);
		if (parts.length !== args.length + 1) throw new DecompileError("format() placeholder/argument mismatch", line);
		return {
			parts,
			args
		};
	}
	parseStatement() {
		const line = this.next();
		if (line === "RETURN;") return [{ kind: "return" }];
		if (line === "EXIT;") return [{ kind: "exit" }];
		if (line === "CONTINUE;") return [{ kind: "continue" }];
		if (line === "COMMIT;") return [{ kind: "commit" }];
		if (line === "ROLLBACK;") return [{ kind: "rollback" }];
		if (line.startsWith("RAISE ")) return [this.parseRaise(line)];
		if (line === "BEGIN") return [this.parseTry()];
		let m;
		m = line.match(/^GET DIAGNOSTICS ([A-Za-z_][A-Za-z0-9_]*) = ROW_COUNT;$/);
		if (m) throw new DecompileError("GET DIAGNOSTICS without a preceding SQL statement", line);
		m = line.match(/^([A-Za-z_][A-Za-z0-9_]*|"(?:[^"]|"")+") := (.+);$/);
		if (m) return [{
			kind: "assign",
			target: m[1],
			expr: parseExpr(m[2], this.knownIdents)
		}];
		if (line.startsWith("IF ")) return this.parseIf(line);
		m = line.match(/^WHILE (.+) LOOP$/);
		if (m) {
			const cond = parseExpr(m[1], this.knownIdents);
			const body = this.parseStatements(["END LOOP;"]);
			this.expect("END LOOP;");
			return [{
				kind: "while",
				cond,
				body
			}];
		}
		m = line.match(/^FOR ([A-Za-z_][A-Za-z0-9_]*) IN (.+) LOOP$/);
		if (m) {
			const sql = liftSqlText(m[2], this.knownIdents);
			const body = this.parseStatements(["END LOOP;"]);
			this.expect("END LOOP;");
			return [{
				kind: "for-many",
				sql,
				recordVar: m[1],
				body
			}];
		}
		m = line.match(/^PERFORM 1 FROM ([A-Za-z_][A-Za-z0-9_.]*) WHERE id IN \(([^)]*)\) ORDER BY id FOR UPDATE;$/);
		if (m) {
			const ids = m[2].split(",").map((s) => {
				const t = s.trim();
				if (!this.knownIdents.has(t)) throw new DecompileError(`lock id '${t}' is not a parameter or local`, line);
				return {
					kind: "ident",
					emitted: t
				};
			});
			return [{
				kind: "lock-rows",
				table: m[1],
				ids
			}];
		}
		if (/^(SELECT|UPDATE|INSERT|DELETE|WITH|VALUES|TABLE)\b/i.test(line)) {
			if (!line.endsWith(";")) throw new DecompileError("multi-line SQL statements are not supported by the decompiler", line);
			let text = line.slice(0, -1);
			let into;
			let strict = false;
			const intoMatch = text.match(/^(.*) INTO (STRICT )?([A-Za-z_][A-Za-z0-9_]*)$/);
			if (intoMatch) {
				text = intoMatch[1];
				strict = intoMatch[2] !== void 0;
				into = intoMatch[3];
			}
			let countVar;
			const follow = this.peek()?.match(/^GET DIAGNOSTICS ([A-Za-z_][A-Za-z0-9_]*) = ROW_COUNT;$/);
			if (follow) {
				countVar = follow[1];
				this.pos++;
			}
			const sql = liftSqlText(text, this.knownIdents);
			if (into && strict) return [{
				kind: "sql-one",
				sql,
				into
			}];
			if (into && countVar) return [{
				kind: "sql-maybe-one",
				sql,
				into,
				countVar
			}];
			if (into) throw new DecompileError("INTO without STRICT or GET DIAGNOSTICS is not a tspgc pattern", line);
			if (countVar) return [{
				kind: "sql",
				sql,
				result: { countVar }
			}];
			return [{
				kind: "sql",
				sql
			}];
		}
		throw new DecompileError("unsupported PL/pgSQL statement — outside the DSL subset", line);
	}
	parseIf(firstLine) {
		const branches = [];
		let elseBody;
		let line = firstLine;
		for (;;) {
			const m = line.match(/^(?:IF|ELSIF) (.+) THEN$/);
			if (!m) throw new DecompileError("unrecognized IF/ELSIF header", line);
			const cond = parseExpr(m[1], this.knownIdents);
			const body = this.parseStatements([
				"ELSIF ",
				"ELSE",
				"END IF;"
			]);
			branches.push({
				cond,
				body
			});
			const nextLine = this.peek();
			if (nextLine === "END IF;") {
				this.pos++;
				break;
			}
			if (nextLine === "ELSE") {
				this.pos++;
				elseBody = this.parseStatements(["END IF;"]);
				this.expect("END IF;");
				break;
			}
			line = this.next();
		}
		return [{
			kind: "if",
			branches,
			elseBody
		}];
	}
	expect(line) {
		const got = this.next();
		if (got !== line) throw new DecompileError(`expected '${line}'`, got);
	}
};
/**
* Splits emitted SQL text back into parts + identifier interpolations: any
* bare identifier outside quotes that names a param/local/out becomes a
* hole (the exact inverse of emitSqlText).
*/
function liftSqlText(text, knownIdents) {
	const parts = [];
	const args = [];
	let current = "";
	let i = 0;
	let inSingle = false;
	let inDouble = false;
	while (i < text.length) {
		const c = text[i];
		if (inSingle) {
			current += c;
			if (c === "'") {
				if (text[i + 1] === "'") {
					current += "'";
					i += 2;
					continue;
				}
				inSingle = false;
			}
			i++;
			continue;
		}
		if (inDouble) {
			current += c;
			if (c === "\"") inDouble = false;
			i++;
			continue;
		}
		if (c === "'") {
			inSingle = true;
			current += c;
			i++;
			continue;
		}
		if (c === "\"") {
			inDouble = true;
			current += c;
			i++;
			continue;
		}
		if (/[A-Za-z_]/.test(c)) {
			let j = i;
			while (j < text.length && /[A-Za-z0-9_]/.test(text[j])) j++;
			const word = text.slice(i, j);
			if (knownIdents.has(word)) {
				parts.push(current);
				current = "";
				args.push({
					kind: "ident",
					emitted: word
				});
			} else current += word;
			i = j;
			continue;
		}
		current += c;
		i++;
	}
	parts.push(current);
	return {
		parts,
		args
	};
}
function tokenizeExpr(text) {
	const tokens = [];
	let i = 0;
	const kw = /* @__PURE__ */ new Set([
		"AND",
		"OR",
		"NOT",
		"IS",
		"NULL",
		"CASE",
		"WHEN",
		"THEN",
		"ELSE",
		"END",
		"TRUE",
		"FALSE"
	]);
	while (i < text.length) {
		const c = text[i];
		if (/\s/.test(c)) {
			i++;
			continue;
		}
		if (/[A-Za-z_]/.test(c)) {
			let j = i;
			while (j < text.length && /[A-Za-z0-9_.]/.test(text[j])) j++;
			const word = text.slice(i, j);
			tokens.push(kw.has(word.toUpperCase()) && !word.includes(".") ? {
				t: "kw",
				v: word.toUpperCase()
			} : {
				t: "ident",
				v: word
			});
			i = j;
			continue;
		}
		if (/[0-9]/.test(c) || c === "." && /[0-9]/.test(text[i + 1] ?? "")) {
			let j = i;
			while (j < text.length && /[0-9.eE+-]/.test(text[j])) {
				if ((text[j] === "+" || text[j] === "-") && !/[eE]/.test(text[j - 1])) break;
				j++;
			}
			tokens.push({
				t: "num",
				v: text.slice(i, j)
			});
			i = j;
			continue;
		}
		if (c === "'") {
			let j = i + 1;
			let v = "";
			while (j < text.length) {
				if (text[j] === "'") {
					if (text[j + 1] === "'") {
						v += "'";
						j += 2;
						continue;
					}
					break;
				}
				v += text[j];
				j++;
			}
			tokens.push({
				t: "str",
				v
			});
			i = j + 1;
			continue;
		}
		const three = text.slice(i, i + 2);
		if (three === "<>" || three === "<=" || three === ">=" || three === "||") {
			tokens.push({
				t: "op",
				v: three
			});
			i += 2;
			continue;
		}
		if ("=<>+-*/%(),".includes(c)) {
			tokens.push({
				t: "op",
				v: c
			});
			i++;
			continue;
		}
		throw new DecompileError(`unrecognized character '${c}' in expression`, text);
	}
	return tokens;
}
function parseExpr(text, knownIdents) {
	const tokens = tokenizeExpr(text);
	let pos = 0;
	const peek = () => tokens[pos];
	const next = () => tokens[pos++];
	const atOp = (v) => peek()?.t === "op" && peek().v === v;
	const atKw = (v) => peek()?.t === "kw" && peek().v === v;
	function parseOr() {
		let left = parseAnd();
		while (atKw("OR")) {
			next();
			left = {
				kind: "binary",
				op: "OR",
				left,
				right: parseAnd()
			};
		}
		return left;
	}
	function parseAnd() {
		let left = parseNot();
		while (atKw("AND")) {
			next();
			left = {
				kind: "binary",
				op: "AND",
				left,
				right: parseNot()
			};
		}
		return left;
	}
	function parseNot() {
		if (atKw("NOT")) {
			next();
			return {
				kind: "not",
				operand: parseNot()
			};
		}
		return parseCmp();
	}
	function parseCmp() {
		const left = parseConcat();
		const t = peek();
		if (t?.t === "op" && [
			"=",
			"<>",
			"<",
			"<=",
			">",
			">="
		].includes(t.v)) {
			next();
			return {
				kind: "binary",
				op: t.v,
				left,
				right: parseConcat()
			};
		}
		if (atKw("IS")) {
			next();
			if (!atKw("NULL")) throw new DecompileError("only IS NULL is supported", text);
			next();
			return {
				kind: "is-null",
				operand: left
			};
		}
		return left;
	}
	function parseConcat() {
		let left = parseAdd();
		while (atOp("||")) {
			next();
			left = {
				kind: "binary",
				op: "||",
				left,
				right: parseAdd()
			};
		}
		return left;
	}
	function parseAdd() {
		let left = parseMul();
		while (atOp("+") || atOp("-")) left = {
			kind: "binary",
			op: next().v,
			left,
			right: parseMul()
		};
		return left;
	}
	function parseMul() {
		let left = parseUnary();
		while (atOp("*") || atOp("/") || atOp("%")) left = {
			kind: "binary",
			op: next().v,
			left,
			right: parseUnary()
		};
		return left;
	}
	function parseUnary() {
		if (atOp("-")) {
			next();
			const operand = parseUnary();
			if (operand.kind === "literal") return {
				kind: "literal",
				sql: `-${operand.sql}`
			};
			return {
				kind: "neg",
				operand
			};
		}
		return parseAtom();
	}
	function parseAtom() {
		const t = peek();
		if (!t) throw new DecompileError("unexpected end of expression", text);
		if (t.t === "op" && t.v === "(") {
			next();
			const inner = parseOr();
			if (!atOp(")")) throw new DecompileError("expected ')'", text);
			next();
			return inner;
		}
		if (t.t === "num") {
			next();
			return {
				kind: "literal",
				sql: t.v
			};
		}
		if (t.t === "str") {
			next();
			return {
				kind: "literal",
				sql: `'${t.v.replaceAll("'", "''")}'`
			};
		}
		if (t.t === "kw" && (t.v === "TRUE" || t.v === "FALSE" || t.v === "NULL")) {
			next();
			return {
				kind: "literal",
				sql: t.v
			};
		}
		if (t.t === "kw" && t.v === "CASE") {
			next();
			if (!atKw("WHEN")) throw new DecompileError("expected WHEN", text);
			next();
			const cond = parseOr();
			if (!atKw("THEN")) throw new DecompileError("expected THEN", text);
			next();
			const then = parseOr();
			if (!atKw("ELSE")) throw new DecompileError("expected ELSE", text);
			next();
			const els = parseOr();
			if (!atKw("END")) throw new DecompileError("expected END", text);
			next();
			return {
				kind: "case-when",
				cond,
				then,
				else: els
			};
		}
		if (t.t === "ident") {
			next();
			if (t.v.toLowerCase() === "coalesce" && atOp("(")) {
				next();
				const args = [parseOr()];
				while (atOp(",")) {
					next();
					args.push(parseOr());
				}
				if (!atOp(")")) throw new DecompileError("expected ')'", text);
				next();
				return {
					kind: "coalesce",
					args
				};
			}
			if (t.v.includes(".")) {
				const [record, field] = t.v.split(".");
				return {
					kind: "field",
					record,
					field
				};
			}
			if (!knownIdents.has(t.v)) throw new DecompileError(`unknown identifier '${t.v}' in expression`, text);
			return {
				kind: "ident",
				emitted: t.v
			};
		}
		throw new DecompileError(`unexpected token '${"v" in t ? t.v : ""}' in expression`, text);
	}
	const result = parseOr();
	if (pos !== tokens.length) throw new DecompileError("trailing tokens in expression", text);
	return result;
}
const PG_TO_ANNOTATION = {
	integer: "int",
	bigint: "bigint_",
	numeric: "numeric",
	text: "text",
	boolean: "boolean"
};
var TsPrinter = class {
	ir;
	lines = [];
	paramNames;
	countOwners = /* @__PURE__ */ new Map();
	recordDecls = /* @__PURE__ */ new Set();
	scalarDecls = /* @__PURE__ */ new Map();
	assignedTwice = /* @__PURE__ */ new Set();
	/** ctx.try() variables → their DSL spelling (`res.id`, `err.message`, `err.code`). */
	tryNames = /* @__PURE__ */ new Map();
	/** ctx.try() error code variables → the err binding name. */
	tryCodeVars = /* @__PURE__ */ new Map();
	/** Locals that are ever assigned NULL — declared `T | null`. */
	nullableLocals = /* @__PURE__ */ new Set();
	declaredLocals = /* @__PURE__ */ new Set();
	usedDsl = /* @__PURE__ */ new Set();
	fieldUsage = /* @__PURE__ */ new Map();
	constructor(ir) {
		this.ir = ir;
		this.paramNames = new Set(ir.params.map((p) => p.emitted));
		for (const d of ir.decls) if (d.emitted.endsWith("__count")) this.countOwners.set(d.emitted, d.emitted.slice(0, -7));
		else if (d.type === "record") this.recordDecls.add(d.emitted);
		else this.scalarDecls.set(d.emitted, d.type);
		this.analyze(ir.body);
	}
	/** Pre-pass: which locals are assigned more than once; record field usage. */
	analyze(stmts, seen = /* @__PURE__ */ new Set()) {
		for (const stmt of stmts) switch (stmt.kind) {
			case "assign": {
				if (seen.has(stmt.target)) this.assignedTwice.add(stmt.target);
				seen.add(stmt.target);
				if (stmt.expr.kind === "literal" && stmt.expr.sql === "NULL") this.nullableLocals.add(stmt.target);
				const targetType = this.ir.returns.find((r) => r.emitted === stmt.target)?.type ?? this.scalarDecls.get(stmt.target);
				this.analyzeExpr(stmt.expr, targetType ? { pg: targetType } : void 0);
				break;
			}
			case "if":
				for (const b of stmt.branches) {
					this.analyzeExpr(b.cond, { pg: "boolean" });
					this.analyze(b.body, seen);
				}
				if (stmt.elseBody) this.analyze(stmt.elseBody, seen);
				break;
			case "while":
				this.analyzeExpr(stmt.cond, { pg: "boolean" });
				this.analyze(stmt.body, seen);
				break;
			case "for-many":
				this.analyze(stmt.body, seen);
				break;
			case "try":
				this.analyze(stmt.body, seen);
				for (const f of stmt.res?.fields ?? []) this.tryNames.set(f.emitted, `${stmt.res.name}.${f.key}`);
				if (stmt.err) {
					this.tryCodeVars.set(stmt.err.codeVar, stmt.err.name);
					this.tryNames.set(stmt.err.codeVar, `${stmt.err.name}.code`);
					for (const it of stmt.err.items) this.tryNames.set(it.variable, `${stmt.err.name}.${it.variable.slice(`v_${stmt.err.name}__`.length)}`);
				}
				break;
			case "notice":
				for (const a of stmt.message.args) this.analyzeExpr(a);
				break;
			case "raise": for (const a of [
				...stmt.message.args,
				...stmt.detail?.args ?? [],
				...stmt.hint?.args ?? []
			]) this.analyzeExpr(a);
		}
	}
	analyzeExpr(expr, context) {
		switch (expr.kind) {
			case "field": {
				let fields = this.fieldUsage.get(expr.record);
				if (!fields) {
					fields = /* @__PURE__ */ new Map();
					this.fieldUsage.set(expr.record, fields);
				}
				const prior = fields.get(expr.field) ?? {
					pg: "text",
					nullable: false
				};
				fields.set(expr.field, {
					pg: context?.pg && context.pg !== "unknown" ? context.pg : prior.pg,
					nullable: prior.nullable || (context?.nullable ?? false)
				});
				return;
			}
			case "binary": {
				if (expr.op === "AND" || expr.op === "OR") {
					this.analyzeExpr(expr.left, { pg: "boolean" });
					this.analyzeExpr(expr.right, { pg: "boolean" });
					return;
				}
				const numeric = [
					"+",
					"-",
					"*",
					"/",
					"%",
					"<",
					"<=",
					">",
					">="
				].includes(expr.op);
				const partner = (side) => {
					if (side.kind === "literal") {
						if (/^-?[0-9]+$/.test(side.sql)) return { pg: "integer" };
						if (/^-?[0-9.]+$/.test(side.sql)) return { pg: "numeric" };
						if (side.sql.startsWith("'")) return { pg: "text" };
					}
					if (side.kind === "ident") {
						const param = this.ir.params.find((p) => p.emitted === side.emitted);
						if (param) return { pg: param.type };
						const local = this.scalarDecls.get(side.emitted);
						if (local) return { pg: local };
					}
				};
				this.analyzeExpr(expr.left, numeric ? partner(expr.right) ?? { pg: "numeric" } : partner(expr.right));
				this.analyzeExpr(expr.right, numeric ? partner(expr.left) ?? { pg: "numeric" } : partner(expr.left));
				return;
			}
			case "is-null":
				this.analyzeExpr(expr.operand, {
					pg: "unknown",
					nullable: true
				});
				return;
			case "coalesce": {
				const sibling = expr.args.map((a) => a.kind === "literal" && /^-?[0-9]/.test(a.sql) ? "numeric" : void 0).find(Boolean);
				for (const a of expr.args) this.analyzeExpr(a, {
					pg: sibling ?? "unknown",
					nullable: true
				});
				return;
			}
			case "not":
				this.analyzeExpr(expr.operand, { pg: "boolean" });
				return;
			case "neg":
				this.analyzeExpr(expr.operand);
				return;
			case "case-when":
				this.analyzeExpr(expr.cond, { pg: "boolean" });
				this.analyzeExpr(expr.then);
				this.analyzeExpr(expr.else);
				return;
			default: return;
		}
	}
	print() {
		const paramList = this.ir.params.map((p) => {
			const typeName = `'${p.type === "integer" ? "int" : p.type}'`;
			const spec = p.default === void 0 ? typeName : `{ type: ${typeName}, default: ${sqlLiteralToTs(p.default)} }`;
			return `${stripPrefix(p.emitted, "p_")}: ${spec}`;
		});
		this.emitBody(this.ir.body);
		const dsl = [...this.usedDsl].sort();
		const destructure = [];
		if (this.usesArgs()) destructure.push("args");
		destructure.push(...dsl);
		return [
			`procedure('${this.ir.name}', { ${paramList.join(", ")} }, (ctx) => {`,
			...destructure.length > 0 ? [`  const { ${destructure.join(", ")} } = ctx`] : [],
			...this.lines,
			"})"
		].join("\n");
	}
	usesArgs() {
		return this.lines.some((l) => /\bargs\./.test(l));
	}
	emitBody(stmts, depth = 1) {
		const ind = "  ".repeat(depth);
		for (let i = 0; i < stmts.length; i++) {
			const stmt = stmts[i];
			switch (stmt.kind) {
				case "assign": {
					if (this.tryCodeVars.has(stmt.target) && stmt.expr.kind === "literal" && stmt.expr.sql === "NULL" && stmts[i + 1]?.kind === "try") break;
					if (this.ir.returns.some((r) => r.emitted === stmt.target)) {
						const fused = [];
						let j = i;
						while (j < stmts.length && stmts[j].kind === "assign") {
							const a = stmts[j];
							const ret = this.ir.returns.find((r) => r.emitted === a.target);
							if (!ret) break;
							fused.push({
								key: ret.key,
								expr: a.expr
							});
							j++;
						}
						if (stmts[j]?.kind === "return" && fused.length === this.ir.returns.length) {
							this.lines.push(`${ind}return { ${fused.map((f) => `${f.key}: ${this.expr(f.expr)}`).join(", ")} }`);
							i = j;
							continue;
						}
					}
					const local = stripPrefix(stmt.target, "v_");
					if (!this.declaredLocals.has(stmt.target) && this.scalarDecls.has(stmt.target)) {
						this.declaredLocals.add(stmt.target);
						const keyword = this.assignedTwice.has(stmt.target) ? "let" : "const";
						const ann = PG_TO_ANNOTATION[this.scalarDecls.get(stmt.target)] + (this.nullableLocals.has(stmt.target) ? " | null" : "");
						this.lines.push(`${ind}${keyword} ${local}: ${ann} = ${this.expr(stmt.expr)}`);
					} else this.lines.push(`${ind}${local} = ${this.expr(stmt.expr)}`);
					break;
				}
				case "sql": {
					this.usedDsl.add("sql");
					const template = this.template(stmt.sql);
					if (stmt.result) {
						const owner = stripPrefix(this.countOwners.get(stmt.result.countVar) ?? stmt.result.countVar, "v_");
						this.lines.push(`${ind}const ${owner} = sql\`${template}\``);
					} else this.lines.push(`${ind}sql\`${template}\``);
					break;
				}
				case "sql-one":
					this.usedDsl.add("sql");
					this.lines.push(`${ind}const ${stripPrefix(stmt.into, "v_")} = sql\`${this.template(stmt.sql)}\`.one<{ ${this.rowType(stmt.into)} }>()`);
					break;
				case "sql-maybe-one":
					this.usedDsl.add("sql");
					this.lines.push(`${ind}const ${stripPrefix(stmt.into, "v_")} = sql\`${this.template(stmt.sql)}\`.maybeOne<{ ${this.rowType(stmt.into)} }>()`);
					break;
				case "for-many": {
					this.usedDsl.add("sql");
					const rec = stripPrefix(stmt.recordVar, "v_");
					const rowType = this.fieldUsage.has(stmt.recordVar) ? `<{ ${this.rowType(stmt.recordVar)} }>` : "";
					this.lines.push(`${ind}for (const ${rec} of sql\`${this.template(stmt.sql)}\`.many${rowType}()) {`);
					this.emitBody(stmt.body, depth + 1);
					this.lines.push(`${ind}}`);
					break;
				}
				case "lock-rows":
					this.usedDsl.add("lockRowsOrdered");
					this.lines.push(`${ind}lockRowsOrdered('${stmt.table}', [${stmt.ids.map((id) => this.name(id.emitted)).join(", ")}])`);
					break;
				case "if":
					stmt.branches.forEach((branch, bi) => {
						const kw = bi === 0 ? "if" : "} else if";
						this.lines.push(`${ind}${kw} (${this.cond(branch.cond)}) {`);
						this.emitBody(branch.body, depth + 1);
					});
					if (stmt.elseBody) {
						this.lines.push(`${ind}} else {`);
						this.emitBody(stmt.elseBody, depth + 1);
					}
					this.lines.push(`${ind}}`);
					break;
				case "while":
					this.lines.push(`${ind}while (${this.cond(stmt.cond)}) {`);
					this.emitBody(stmt.body, depth + 1);
					this.lines.push(`${ind}}`);
					break;
				case "raise": {
					const opts = [];
					if (stmt.detail) opts.push(`detail: ${this.formatText(stmt.detail)}`);
					if (stmt.hint) opts.push(`hint: ${this.formatText(stmt.hint)}`);
					const optText = opts.length > 0 ? `, { ${opts.join(", ")} }` : "";
					this.lines.push(`${ind}throw new PgError('${stmt.errcode}', ${this.formatText(stmt.message)}${optText})`);
					break;
				}
				case "return":
					this.lines.push(`${ind}return`);
					break;
				case "try": {
					const res = stmt.res;
					const body = res ? stmt.body.slice(0, stmt.body.length - res.fields.length) : stmt.body;
					const binding = [];
					if (res) binding.push(res.name === "res" ? "res" : `res: ${res.name}`);
					if (stmt.err) binding.push(stmt.err.name === "err" ? "err" : `err: ${stmt.err.name}`);
					const head = binding.length > 0 ? `const { ${binding.join(", ")} } = ` : "";
					this.lines.push(`${ind}${head}ctx.try(() => {`);
					this.emitBody(body, depth + 1);
					if (res) {
						const fields = res.fields.map((f, k) => {
							const a = stmt.body[body.length + k];
							return `${f.key}: ${this.expr(a.expr)}`;
						});
						this.lines.push(`${ind}  return { ${fields.join(", ")} }`);
					}
					this.lines.push(`${ind}}, [${stmt.conditions.map((c) => `'${c}'`).join(", ")}])`);
					break;
				}
				case "exit":
					this.lines.push(`${ind}break`);
					break;
				case "continue":
					this.lines.push(`${ind}continue`);
					break;
				case "commit":
				case "rollback":
					this.usedDsl.add(stmt.kind);
					this.lines.push(`${ind}${stmt.kind}()`);
					break;
				case "notice": {
					const fn = stmt.level === "NOTICE" ? "notice" : "warning";
					this.usedDsl.add(fn);
					const m = stmt.message;
					const bare = m.args.length === 1 && m.parts[0] === "" && m.parts[1] === "";
					this.lines.push(`${ind}${fn}(${bare ? this.expr(m.args[0]) : this.formatText(m)})`);
				}
			}
		}
	}
	/** A message as a TS string literal, or a template literal when it has holes. */
	formatText(fmt) {
		if (fmt.args.length === 0) return tsString(fmt.parts[0]);
		if (fmt.args.length === 1 && fmt.parts[0] === "" && fmt.parts[1] === "") return this.expr(fmt.args[0]);
		const esc = (p) => p.replaceAll("\\", "\\\\").replaceAll("`", "\\`").replaceAll("${", "\\${");
		let out = esc(fmt.parts[0]);
		fmt.args.forEach((a, i) => {
			out += `\${${this.expr(a)}}` + esc(fmt.parts[i + 1]);
		});
		return `\`${out}\``;
	}
	rowType(recordVar) {
		const fields = this.fieldUsage.get(recordVar);
		if (!fields || fields.size === 0) return "";
		return [...fields.entries()].map(([field, t]) => `${field}: ${PG_TO_ANNOTATION[t.pg] ?? "text"}${t.nullable ? " | null" : ""}`).join("; ");
	}
	template(sql) {
		let out = sql.parts[0];
		sql.args.forEach((arg, i) => {
			const name = arg.kind === "ident" ? `\${${this.name(arg.emitted)}}` : arg.sql;
			out += name + sql.parts[i + 1];
		});
		return out;
	}
	/** De-prefixes an emitted name into its DSL spelling. */
	name(emitted) {
		if (this.paramNames.has(emitted)) return `args.${stripPrefix(emitted, "p_")}`;
		return stripPrefix(emitted, "v_");
	}
	/** Conditions: rewrite `v_x__count > 0` to `x.found`, `= 0` to `x.count === 0`. */
	cond(expr) {
		return this.expr(expr);
	}
	expr(expr, parentPrec = 0) {
		switch (expr.kind) {
			case "ident": {
				const tryName = this.tryNames.get(expr.emitted);
				if (tryName !== void 0) return tryName;
				const owner = this.countOwners.get(expr.emitted);
				if (owner !== void 0) return `${stripPrefix(owner, "v_")}.count`;
				return this.name(expr.emitted);
			}
			case "field": {
				const rec = stripPrefix(expr.record, "v_");
				return this.someStmt((s) => s.kind === "sql-maybe-one" && s.into === expr.record) ? `${rec}.row.${expr.field}` : `${rec}.${expr.field}`;
			}
			case "literal":
				if (expr.sql === "TRUE") return "true";
				if (expr.sql === "FALSE") return "false";
				if (expr.sql === "NULL") return "null";
				if (expr.sql.startsWith("'")) return tsString(expr.sql.slice(1, -1).replaceAll("''", "'"));
				return expr.sql;
			case "binary": {
				if (expr.op === ">" && expr.left.kind === "ident" && this.countOwners.has(expr.left.emitted) && expr.right.kind === "literal" && expr.right.sql === "0") return `${stripPrefix(this.countOwners.get(expr.left.emitted), "v_")}.found`;
				const prec = binaryPrec(expr.op);
				const opTs = expr.op === "=" ? "===" : expr.op === "<>" ? "!==" : expr.op === "AND" ? "&&" : expr.op === "OR" ? "||" : expr.op === "||" ? "+" : expr.op;
				const text = `${this.expr(expr.left, prec)} ${opTs} ${this.expr(expr.right, prec + 1)}`;
				return prec < parentPrec ? `(${text})` : text;
			}
			case "not": {
				const errName = this.tryErrTest(expr.operand);
				if (errName !== void 0) return `${errName} !== null`;
				return `!${this.expr(expr.operand, 9)}`;
			}
			case "neg": return `-${this.expr(expr.operand, 9)}`;
			case "is-null":
				if (this.tryErrTest(expr) !== void 0) return `${this.tryErrTest(expr)} === null`;
				this.usedDsl.add("isNull");
				return `isNull(${this.expr(expr.operand)})`;
			case "coalesce":
				this.usedDsl.add("coalesce");
				return `coalesce(${expr.args.map((a) => this.expr(a)).join(", ")})`;
			case "case-when": return `${this.expr(expr.cond, 3)} ? ${this.expr(expr.then, 3)} : ${this.expr(expr.else, 3)}`;
		}
	}
	/** `v_err__code IS NULL` → the err binding's name. */
	tryErrTest(expr) {
		if (expr.kind !== "is-null" || expr.operand.kind !== "ident") return void 0;
		return this.tryCodeVars.get(expr.operand.emitted);
	}
	someStmt(pred) {
		const walk = (stmts) => stmts.some((s) => {
			if (pred(s)) return true;
			if (s.kind === "if") return s.branches.some((b) => walk(b.body)) || (s.elseBody ? walk(s.elseBody) : false);
			if (s.kind === "while" || s.kind === "for-many" || s.kind === "try") return walk(s.body);
			return false;
		});
		return walk(this.ir.body);
	}
};
function binaryPrec(op) {
	switch (op) {
		case "OR": return 1;
		case "AND": return 2;
		case "=":
		case "<>":
		case "<":
		case "<=":
		case ">":
		case ">=": return 4;
		case "||":
		case "+":
		case "-": return 6;
		default: return 7;
	}
}
/** `TRUE` → true, `NULL` → null, `'it''s'` → 'it\'s', numbers verbatim. */
function sqlLiteralToTs(sql) {
	if (sql === "TRUE") return "true";
	if (sql === "FALSE") return "false";
	if (sql === "NULL") return "null";
	if (sql.startsWith("'")) return tsString(sql.slice(1, -1).replaceAll("''", "'"));
	return sql;
}
function tsString(value) {
	return `'${value.replaceAll("\\", "\\\\").replaceAll("'", "\\'")}'`;
}
//#endregion
//#region src/dialects/postgres/procedures/model.ts
function renderParam(p) {
	if (p.mode === "inout") return `INOUT "${p.name.replaceAll("\"", "\"\"")}" ${p.type} DEFAULT NULL`;
	return `${p.name.toLowerCase()} ${p.type}${p.default !== void 0 ? ` DEFAULT ${p.default}` : ""}`;
}
/** Canonical spelling of a parameter list — the emitter's, or `pg_get_function_arguments()`'s. Throws on lists outside the DSL. */
function canonicalParams(raw) {
	return parseParamList(raw).map(renderParam).join(", ");
}
/** The argument types that identify the procedure for DROP (IN and INOUT; result parameters count). */
function signatureTypes(params) {
	return parseParamList(params).map((p) => p.type);
}
const EMITTED = /^CREATE OR REPLACE PROCEDURE (?:"(?:[^"]|"")+"\.)?([A-Za-z_][A-Za-z0-9_]*)\(([\s\S]*?)\)\nLANGUAGE (\w+)\nAS (\$[A-Za-z0-9_]*\$)([\s\S]*)\4;$/;
/** A compiled procedure, read back from its emitted SQL (single source of truth). */
function procedureFromIR(ir, fallbackSchema = "public") {
	const schema = ir.schema ?? fallbackSchema;
	const m = emitProcedure(ir).match(EMITTED);
	if (!m) throw new Error(`internal: unexpected emitted shape for procedure '${ir.name}'`);
	return {
		schema,
		name: ir.name.toLowerCase(),
		params: canonicalParams(m[2]),
		body: m[5],
		language: m[3]
	};
}
const qualified = (schema, name) => schema !== "public" ? `"${schema}"."${name}"` : `"${name}"`;
function dollarQuote(body) {
	let tag = "$$";
	for (let i = 1; body.includes(tag); i++) tag = `$drizzle${i === 1 ? "" : i}$`;
	return tag;
}
function createProcedureSql(def) {
	const quote = dollarQuote(def.body);
	return `CREATE OR REPLACE PROCEDURE ${qualified(def.schema, def.name)}(${def.params})\nLANGUAGE ${def.language}\nAS ${quote}${def.body}${quote};`;
}
function dropProcedureSql(def) {
	return `DROP PROCEDURE ${qualified(def.schema, def.name)}(${signatureTypes(def.params).join(", ")});`;
}
/** The body the decompiler and the re-emit check see: the procedure as the emitter would print it. */
function emittedForm(def) {
	return `CREATE OR REPLACE PROCEDURE ${def.name}(${def.params})\nLANGUAGE ${def.language}\nAS $$${def.body}$$;`;
}
const IDENT_PART = String.raw`(?:"((?:[^"]|"")+)"|([A-Za-z_][A-Za-z0-9_$]*))`;
const DEFINITION_HEADER = new RegExp(String.raw`^\s*CREATE\s+(?:OR\s+REPLACE\s+)?PROCEDURE\s+(?:${IDENT_PART}\s*\.\s*)?${IDENT_PART}\s*\(`, "i");
/**
* The (schema, name) a `procedure.unsupported(definition)` declares, read from its CREATE PROCEDURE header.
* Unquoted names fold to lowercase; an unqualified name is in public. Undefined when the header is unreadable.
*/
function unsupportedProcedureKey(definition) {
	const m = definition.match(DEFINITION_HEADER);
	if (!m) return void 0;
	const ident = (quoted, bare) => quoted !== void 0 ? quoted.replaceAll("\"\"", "\"") : bare?.toLowerCase();
	return {
		schema: ident(m[1], m[2]) ?? "public",
		name: ident(m[3], m[4])
	};
}
/**
* What pull does with introspected procedures: the ones that decompile exactly become `procedure(...)` source;
* the rest join the already-unsupported ones (overloads, foreign parameter lists) as `procedure.unsupported(...)`.
*/
function splitPulledProcedures(procedures, unsupported = [], definitions = {}) {
	const supported = [];
	const all = [...unsupported];
	for (const it of procedures) {
		const pulled = pullProcedure(it);
		if (pulled.ok) supported.push(it);
		else {
			const definition = definitions[`${it.schema}.${it.name}`] ?? createProcedureSql(it);
			all.push({
				schema: it.schema,
				name: it.name,
				definition,
				reason: pulled.reason
			});
		}
	}
	all.sort((a, b) => a.schema.localeCompare(b.schema) || a.name.localeCompare(b.name));
	return {
		supported,
		unsupported: all
	};
}
/**
* Lifts an introspected procedure back into `procedure(...)` source. Only correct if pushing the pulled
* source would be a no-op: the decompiled IR must re-emit to the same header and a byte-identical body.
*
* TODO: map quoted names in pulled bodies back to schema references (`"accounts"` → `${accounts}`,
* `"balance"` → `${accounts.balance}`). Pulled bodies currently keep the raw quoted SQL text: it compiles to
* identical SQL, but loses rename tracking, autocomplete and the `dependsOn` manifest. Tables map unambiguously;
* columns are emitted unqualified, so attributing them needs name resolution (aliases, CTEs, output aliases),
* and a wrong column link is invisible to the byte-identical check above (`${a.x}` and `${b.x}` both emit
* `"x"`). Revisit on top of the Postgres DSL lexer/grammar instead of an ad-hoc lexical pass.
*/
function pullProcedure(def) {
	if (def.language !== "plpgsql") return {
		ok: false,
		def,
		reason: `LANGUAGE ${def.language} — only plpgsql is supported`
	};
	try {
		const decompiled = decompileSql(emittedForm(def));
		const proc = decompiled.procedures.length === 1 ? decompiled.procedures[0] : void 0;
		const lifted = proc ? procedureFromIR(proc.ir, def.schema) : void 0;
		if (!proc || !lifted || lifted.params !== def.params || lifted.body !== def.body) return {
			ok: false,
			def,
			reason: "the decompiled procedure would not compile back to the database definition"
		};
		const typeAliases = /* @__PURE__ */ new Set();
		collectTypeAliases(proc.ts, typeAliases);
		return {
			ok: true,
			def,
			ts: proc.ts,
			usesPgError: /\bnew PgError\(/.test(proc.ts),
			typeAliases: [...typeAliases]
		};
	} catch (error) {
		if (!(error instanceof DecompileError)) throw error;
		return {
			ok: false,
			def,
			reason: error.message.split("\n")[0]
		};
	}
}
//#endregion
export { pullProcedure as a, withCallee as c, procedureFromIR as i, emitProcedure as l, createProcedureSql as n, splitPulledProcedures as o, dropProcedureSql as r, unsupportedProcedureKey as s, canonicalParams as t };
