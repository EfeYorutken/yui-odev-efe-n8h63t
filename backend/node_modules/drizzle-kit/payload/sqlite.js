
import { C as originUUID } from "../chunks/grammar-B3vKKcPp.js";
import { r as interimToDDL, t as createDDL } from "../chunks/ddl-crPXGVny.js";
import { n as updateToV7 } from "../chunks/up-sqlite-CKVuDPHY.js";
//#region src/payload/sqlite.ts
const generateDrizzleJson = async (imports, prevId) => {
	const { randomUUID } = await import("crypto");
	const { humanLog, sqliteSchemaError } = await import("../chunks/errors-CwHut8V4.js").then((n) => n.W);
	const { toJsonSnapshot } = await import("../chunks/utils-node-CmcOj8DH.js").then((n) => n.f);
	const { fromDrizzleSchema, fromExports } = await import("../chunks/drizzle-BhvJ-tDD.js").then((n) => n.t);
	const prepared = fromExports(imports);
	const { schema: interim } = fromDrizzleSchema(prepared.tables, prepared.views);
	const { ddl, errors } = interimToDDL(interim);
	if (errors.length > 0) {
		humanLog(errors.map((it) => sqliteSchemaError(it)).join("\n"));
		process.exit(1);
	}
	return toJsonSnapshot(ddl, randomUUID(), prevId ? [prevId] : [originUUID], []);
};
const generateMigration = async (prev, cur, options) => {
	const { resolver } = await import("../chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { ddlDiff } = await import("../chunks/diff-DfXzWDmZ.js").then((n) => n.r);
	const { runWithApiHints } = await import("../chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	const from = createDDL();
	const to = createDDL();
	for (const it of prev.ddl) from.entities.push(it);
	for (const it of cur.ddl) to.entities.push(it);
	return runWithApiHints(options?.hints ?? [], async (hints) => {
		const { sqlStatements } = await ddlDiff(from, to, resolver("table", hints), resolver("column", hints), "default");
		hints.throwIfMissingHints();
		return sqlStatements;
	});
};
const pushSchema = async (imports, db, migrationsConfig, options) => {
	const { resolver } = await import("../chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { fromDatabaseForDrizzle } = await import("../chunks/introspect-Cwh1K0c7.js").then((n) => n.n);
	const { fromDrizzleSchema, fromExports } = await import("../chunks/drizzle-BhvJ-tDD.js").then((n) => n.t);
	const { suggestions } = await import("../chunks/push-sqlite-xmLzKuOw.js");
	const { ddlDiff } = await import("../chunks/diff-DfXzWDmZ.js").then((n) => n.r);
	const { runWithApiHints } = await import("../chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	const migrations = {
		schema: migrationsConfig?.schema || "",
		table: migrationsConfig?.table || "__drizzle_migrations"
	};
	const prepared = fromExports(imports);
	const prev = await fromDatabaseForDrizzle(db, () => true, () => {}, migrations);
	const { schema: cur, metadata } = fromDrizzleSchema(prepared.tables, prepared.views);
	const { ddl: from } = interimToDDL(prev);
	const { ddl: to } = interimToDDL(cur);
	const { sqlStatements, hints } = await runWithApiHints(options?.hints ?? [], async (userHints) => {
		const { sqlStatements, statements } = await ddlDiff(from, to, resolver("table", userHints), resolver("column", userHints), "push", metadata);
		userHints.throwIfMissingHints();
		const hints = await suggestions(db, statements, userHints);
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
			await db.batch([...losses, ...sqlStatements]);
		}
	};
};
const startStudioServer = async (imports, credentials, options) => {
	const { is } = await import("drizzle-orm");
	const { SQLiteTable } = await import("drizzle-orm/sqlite-core");
	const { Relations } = await import("drizzle-orm/_relations");
	const { drizzleForSQLite, prepareServer } = await import("../chunks/studio-B96uTH8v.js");
	const { humanLog } = await import("../chunks/errors-CwHut8V4.js").then((n) => n.W);
	const sqliteSchema = {};
	const relations = {};
	Object.entries(imports).forEach(([k, t]) => {
		if (is(t, SQLiteTable)) {
			const schema = "public";
			sqliteSchema[schema] = sqliteSchema[schema] || {};
			sqliteSchema[schema][k] = t;
		}
		if (is(t, Relations)) relations[k] = t;
	});
	const server = await prepareServer(await drizzleForSQLite(credentials, sqliteSchema, relations, []));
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
export { generateDrizzleJson, generateMigration, pushSchema, startStudioServer, updateToV7 as up };
