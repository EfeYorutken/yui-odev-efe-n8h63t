
import { C as originUUID } from "../chunks/grammar-B3vKKcPp.js";
import { r as interimToDDL, t as createDDL } from "../chunks/ddl-m6qC1LhM.js";
import { n as upToV6 } from "../chunks/up-mysql-p2sFplBv.js";
//#region src/payload/mysql.ts
const generateDrizzleJson = async (imports, prevId) => {
	const { humanLog, mysqlSchemaError } = await import("../chunks/errors-CwHut8V4.js").then((n) => n.W);
	const { toJsonSnapshot } = await import("../chunks/utils-node-CmcOj8DH.js").then((n) => n.w);
	const { fromDrizzleSchema, prepareFromExports } = await import("../chunks/drizzle-Caca4opl.js");
	const prepared = prepareFromExports(imports);
	const { schema: interim } = fromDrizzleSchema(prepared.tables, prepared.views);
	const { ddl, errors } = interimToDDL(interim);
	if (errors.length > 0) {
		humanLog(errors.map((it) => mysqlSchemaError(it)).join("\n"));
		process.exit(1);
	}
	return toJsonSnapshot(ddl, prevId ? [prevId] : [originUUID], []);
};
const generateMigration = async (prev, cur, options) => {
	const { resolver } = await import("../chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { ddlDiff } = await import("../chunks/diff-BZT4zAcI.js").then((n) => n.r);
	const { runWithApiHints } = await import("../chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	const from = createDDL();
	const to = createDDL();
	for (const it of prev.ddl) from.entities.push(it);
	for (const it of cur.ddl) to.entities.push(it);
	return runWithApiHints(options?.hints ?? [], async (hints) => {
		const { sqlStatements } = await ddlDiff(from, to, resolver("table", hints), resolver("column", hints), resolver("view", hints), "default");
		hints.throwIfMissingHints();
		return sqlStatements;
	});
};
const pushSchema = async (imports, db, database, migrationsConfig, options) => {
	const { resolver } = await import("../chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { fromDatabaseForDrizzle } = await import("../chunks/introspect-BEkXtkYl.js").then((n) => n.n);
	const { fromDrizzleSchema, prepareFromExports } = await import("../chunks/drizzle-Caca4opl.js");
	const { suggestions } = await import("../chunks/push-mysql-DHtUf-_F.js");
	const { ddlDiff } = await import("../chunks/diff-BZT4zAcI.js").then((n) => n.r);
	const { runWithApiHints } = await import("../chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	const migrations = {
		schema: migrationsConfig?.schema || "",
		table: migrationsConfig?.table || "__drizzle_migrations"
	};
	const prepared = prepareFromExports(imports);
	const prev = await fromDatabaseForDrizzle(db, database, () => true, () => {}, migrations);
	const { schema: cur, metadata } = fromDrizzleSchema(prepared.tables, prepared.views);
	const { ddl: from } = interimToDDL(prev);
	const { ddl: to } = interimToDDL(cur);
	const { sqlStatements, hints } = await runWithApiHints(options?.hints ?? [], async (userHints) => {
		const { sqlStatements, statements } = await ddlDiff(from, to, resolver("table", userHints), resolver("column", userHints), resolver("view", userHints), "push", metadata);
		userHints.throwIfMissingHints();
		const hints = await suggestions(db, statements, to, userHints);
		userHints.throwIfMissingHints();
		return {
			sqlStatements,
			hints
		};
	});
	return {
		sqlStatements,
		hints,
		apply: async () => {
			const losses = hints.map((x) => x.statement).filter((x) => typeof x !== "undefined");
			for (const st of losses) await db.query(st);
			for (const st of sqlStatements) await db.query(st);
		}
	};
};
const startStudioServer = async (imports, credentials, options) => {
	const { is } = await import("drizzle-orm");
	const { MySqlTable, getTableConfig } = await import("drizzle-orm/mysql-core");
	const { Relations } = await import("drizzle-orm/_relations");
	const { drizzleForMySQL, prepareServer } = await import("../chunks/studio-B96uTH8v.js");
	const { humanLog } = await import("../chunks/errors-CwHut8V4.js").then((n) => n.W);
	const mysqlSchema = {};
	const relations = {};
	Object.entries(imports).forEach(([k, t]) => {
		if (is(t, MySqlTable)) {
			const schema = getTableConfig(t).schema || "public";
			mysqlSchema[schema] = mysqlSchema[schema] || {};
			mysqlSchema[schema][k] = t;
		}
		if (is(t, Relations)) relations[k] = t;
	});
	const server = await prepareServer(await drizzleForMySQL(credentials, mysqlSchema, relations, []));
	const host = options?.host || "127.0.0.1";
	const port = options?.port || 4983;
	server.start({
		host,
		port,
		key: options?.key,
		cert: options?.cert,
		cb: (err) => {
			if (err) console.error(err);
			else humanLog(`Studio is running at ${options?.key ? "https" : "http"}://${host}:${port}`);
		}
	});
};
//#endregion
export { generateDrizzleJson, generateMigration, pushSchema, startStudioServer, upToV6 as up };
