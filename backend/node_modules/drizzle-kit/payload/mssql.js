
import { C as originUUID } from "../chunks/grammar-B3vKKcPp.js";
import { i as interimToDDL, t as createDDL } from "../chunks/ddl-Bt9weAUG.js";
import { t as upToV2 } from "../chunks/versions-LQAZmhYe.js";
//#region src/payload/mssql.ts
const generateDrizzleJson = async (imports, prevId, schemaFilters) => {
	const { prepareEntityFilter } = await import("../chunks/pull-utils-NZsXNPi9.js").then((n) => n.n);
	const { humanLog, mssqlSchemaError } = await import("../chunks/errors-CwHut8V4.js").then((n) => n.W);
	const { toJsonSnapshot } = await import("../chunks/snapshot-BRqQd68b.js").then((n) => n.r);
	const { fromDrizzleSchema, fromExports } = await import("../chunks/drizzle-D7Nir57O.js");
	const { extractMssqlExisting } = await import("../chunks/drizzle-enzEGjSW.js").then((n) => n.t);
	const prepared = fromExports(imports);
	const existing = extractMssqlExisting(prepared.schemas, prepared.views);
	const { schema: interim, errors } = fromDrizzleSchema(prepared, prepareEntityFilter("mssql", {
		schemas: schemaFilters ?? [],
		tables: [],
		entities: void 0,
		extensions: []
	}, existing));
	const { ddl, errors: err2 } = interimToDDL(interim);
	if (errors.length > 0) {
		humanLog(errors.map((it) => mssqlSchemaError(it)).join("\n"));
		process.exit(1);
	}
	if (err2.length > 0) {
		humanLog(err2.map((it) => mssqlSchemaError(it)).join("\n"));
		process.exit(1);
	}
	return toJsonSnapshot(ddl, prevId ? [prevId] : [originUUID], []);
};
const generateMigration = async (prev, cur, options) => {
	const { resolver } = await import("../chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { ddlDiff } = await import("../chunks/diff-7OuH-KnC.js");
	const { runWithApiHints } = await import("../chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	const from = createDDL();
	const to = createDDL();
	for (const it of prev.ddl) from.entities.push(it);
	for (const it of cur.ddl) to.entities.push(it);
	return runWithApiHints(options?.hints ?? [], async (hints) => {
		const { sqlStatements } = await ddlDiff(from, to, resolver("schema", hints, "dbo"), resolver("table", hints, "dbo"), resolver("column", hints, "dbo"), resolver("view", hints, "dbo"), resolver("unique", hints, "dbo"), resolver("index", hints, "dbo"), resolver("check", hints, "dbo"), resolver("primary_key", hints, "dbo"), resolver("foreign key", hints, "dbo"), resolver("default", hints, "dbo"), "default");
		hints.throwIfMissingHints();
		return sqlStatements;
	});
};
const pushSchema = async (imports, drizzleInstance, entitiesConfig, migrationsConfig, options) => {
	const { prepareEntityFilter } = await import("../chunks/pull-utils-NZsXNPi9.js").then((n) => n.n);
	const { resolver } = await import("../chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { fromDatabaseForDrizzle } = await import("../chunks/introspect-DJmE6Wew.js");
	const { fromDrizzleSchema, fromExports } = await import("../chunks/drizzle-D7Nir57O.js");
	const { suggestions } = await import("../chunks/push-mssql-D8MSZt9J.js");
	const { extractMssqlExisting } = await import("../chunks/drizzle-enzEGjSW.js").then((n) => n.t);
	const { ddlDiff } = await import("../chunks/diff-7OuH-KnC.js");
	const { runWithApiHints } = await import("../chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	const { sql } = await import("drizzle-orm");
	const migrations = {
		schema: migrationsConfig?.schema || "dbo",
		table: migrationsConfig?.table || "__drizzle_migrations"
	};
	const db = { query: async (query, _params) => {
		const res = await drizzleInstance.execute(sql.raw(query));
		return res.recordset ?? res;
	} };
	const prepared = fromExports(imports);
	const filter = prepareEntityFilter("mssql", entitiesConfig ?? {
		tables: [],
		schemas: [],
		extensions: [],
		entities: void 0
	}, extractMssqlExisting(prepared.schemas, prepared.views));
	const prev = await fromDatabaseForDrizzle(db, filter, () => {}, migrations);
	const { schema: cur, metadata } = fromDrizzleSchema(prepared, filter);
	const { ddl: from } = interimToDDL(prev);
	const { ddl: to } = interimToDDL(cur);
	const { sqlStatements, hints } = await runWithApiHints(options?.hints ?? [], async (userHints) => {
		const { sqlStatements, statements } = await ddlDiff(from, to, resolver("schema", userHints, "dbo"), resolver("table", userHints, "dbo"), resolver("column", userHints, "dbo"), resolver("view", userHints, "dbo"), resolver("unique", userHints, "dbo"), resolver("index", userHints, "dbo"), resolver("check", userHints, "dbo"), resolver("primary_key", userHints, "dbo"), resolver("foreign key", userHints, "dbo"), resolver("default", userHints, "dbo"), "push", metadata);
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
const startStudioServer = async (_imports, _credentials, _options) => {
	throw new Error("Studio for MSSQL is not yet supported");
};
//#endregion
export { generateDrizzleJson, generateMigration, pushSchema, startStudioServer, upToV2 as up };
