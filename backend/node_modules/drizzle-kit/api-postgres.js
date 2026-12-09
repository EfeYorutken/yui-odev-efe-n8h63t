
import { C as originUUID } from "./chunks/grammar-B3vKKcPp.js";
import { c as interimToDDL, i as upToV8, n as isSnapshotV8, r as upToV10, s as fromEntities } from "./chunks/versions-jZYzyZXN.js";
//#region src/ext/api-postgres.ts
const schemaState = (id, prevIds, ddl) => {
	const parents = prevIds.filter((it) => it && it !== "00000000-0000-0000-0000-000000000000");
	return {
		version: "10",
		dialect: "postgres",
		id,
		prevIds: parents.length === 0 ? [originUUID] : parents,
		ddl
	};
};
const generateDrizzleJson = async (imports, prevId, schemaFilters) => {
	const { randomUUID } = await import("crypto");
	const { prepareEntityFilter } = await import("./chunks/pull-utils-NZsXNPi9.js").then((n) => n.n);
	const { humanLog, postgresSchemaError, postgresSchemaWarning } = await import("./chunks/errors-CwHut8V4.js").then((n) => n.W);
	const { fromDrizzleSchema, fromExports } = await import("./chunks/drizzle-CxRKFwo7.js").then((n) => n.t);
	const { extractPostgresExisting } = await import("./chunks/drizzle-enzEGjSW.js").then((n) => n.t);
	const prepared = fromExports(imports);
	const existing = extractPostgresExisting(prepared.schemas, prepared.views, prepared.matViews);
	const { schema: interim, errors, warnings } = fromDrizzleSchema(prepared, prepareEntityFilter("postgresql", {
		schemas: schemaFilters ?? [],
		tables: [],
		entities: void 0,
		extensions: []
	}, existing));
	const { ddl, errors: err2 } = interimToDDL(interim);
	if (warnings.length > 0) humanLog(warnings.map((it) => postgresSchemaWarning(it)).join("\n\n"));
	if (errors.length > 0) {
		humanLog(errors.map((it) => postgresSchemaError(it)).join("\n"));
		process.exit(1);
	}
	if (err2.length > 0) {
		humanLog(err2.map((it) => postgresSchemaError(it)).join("\n"));
		process.exit(1);
	}
	return schemaState(randomUUID(), prevId ? [prevId] : [], ddl.entities.list());
};
const generateMigration = async (prev, cur, options) => {
	const { resolver } = await import("./chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { ddlDiff } = await import("./chunks/diff-XqHGTscN.js").then((n) => n.r);
	const { runWithApiHints } = await import("./chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	return runWithApiHints(options?.hints ?? [], async (hints) => {
		const { sqlStatements } = await ddlDiff(fromEntities(up(prev).snapshot.ddl), fromEntities(up(cur).snapshot.ddl), resolver("schema", hints), resolver("enum", hints), resolver("sequence", hints), resolver("policy", hints), resolver("role", hints), resolver("table", hints), resolver("column", hints), resolver("view", hints), resolver("unique", hints), resolver("index", hints), resolver("check", hints), resolver("primary_key", hints), resolver("foreign key", hints), "default");
		hints.throwIfMissingHints();
		return sqlStatements;
	});
};
const pushSchema = async (imports, drizzleInstance, entitiesConfig, migrationsConfig, options) => {
	const { prepareEntityFilter } = await import("./chunks/pull-utils-NZsXNPi9.js").then((n) => n.n);
	const { resolver } = await import("./chunks/prompts-BEsaBfRX.js").then((n) => n.t);
	const { runWithApiHints } = await import("./chunks/hints-BdMFv1Tb.js").then((n) => n.n);
	const { fromDatabaseForDrizzle } = await import("./chunks/introspect-BU6p02rH.js");
	const { fromDrizzleSchema, fromExports } = await import("./chunks/drizzle-CxRKFwo7.js").then((n) => n.t);
	const { suggestions } = await import("./chunks/push-postgres-CC48EDgb.js");
	const { extractPostgresExisting } = await import("./chunks/drizzle-enzEGjSW.js").then((n) => n.t);
	const { ddlDiff } = await import("./chunks/diff-XqHGTscN.js").then((n) => n.r);
	const { sql } = await import("drizzle-orm");
	const migrations = {
		schema: migrationsConfig?.schema || "drizzle",
		table: migrationsConfig?.table || "__drizzle_migrations"
	};
	const db = { query: async (query, _params) => {
		return (await drizzleInstance.execute(sql.raw(query))).rows;
	} };
	const prepared = fromExports(imports);
	const filter = prepareEntityFilter("postgresql", entitiesConfig ?? {
		tables: [],
		schemas: [],
		extensions: [],
		entities: void 0
	}, extractPostgresExisting(prepared.schemas, prepared.views, prepared.matViews));
	const prev = await fromDatabaseForDrizzle(db, filter, () => {}, migrations);
	const { schema: cur } = fromDrizzleSchema(prepared, filter);
	const { ddl: from, errors: _err1 } = interimToDDL(prev);
	const { ddl: to, errors: _err2 } = interimToDDL(cur);
	const { sqlStatements, hints } = await runWithApiHints(options?.hints ?? [], async (userHints) => {
		const { sqlStatements, statements } = await ddlDiff(from, to, resolver("schema", userHints), resolver("enum", userHints), resolver("sequence", userHints), resolver("policy", userHints), resolver("role", userHints), resolver("table", userHints), resolver("column", userHints), resolver("view", userHints), resolver("unique", userHints), resolver("index", userHints), resolver("check", userHints), resolver("primary_key", userHints), resolver("foreign key", userHints), "push");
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
			for (const st of losses) await db.query(st);
			for (const st of sqlStatements) await db.query(st);
		}
	};
};
const startStudioServer = async (imports, credentials, options) => {
	const { is } = await import("drizzle-orm");
	const { PgTable, getTableConfig } = await import("drizzle-orm/pg-core");
	const { Relations } = await import("drizzle-orm/_relations");
	const { drizzleForPostgres, prepareServer } = await import("./chunks/studio-B96uTH8v.js");
	const { humanLog: studioLog } = await import("./chunks/errors-CwHut8V4.js").then((n) => n.W);
	const pgSchema = {};
	const relations = {};
	Object.entries(imports).forEach(([k, t]) => {
		if (is(t, PgTable)) {
			const schema = getTableConfig(t).schema || "public";
			pgSchema[schema] = pgSchema[schema] || {};
			pgSchema[schema][k] = t;
		}
		if (is(t, Relations)) relations[k] = t;
	});
	const server = await prepareServer(await drizzleForPostgres(credentials, pgSchema, relations, []));
	const host = options?.host || "127.0.0.1";
	const port = options?.port || 4983;
	server.start({
		host,
		port,
		key: options?.key,
		cert: options?.cert,
		cb: (err) => {
			if (err) console.error(err);
			else studioLog(`Studio is running at ${options?.key ? "https" : "http"}://${host}:${port}`);
		}
	});
};
const up = (it) => {
	if (it.type === "diff") throw new Error(`Snapshot ${it.id} is a diff snapshot, so it holds only the changes of one migration. Call reconstruct first to get the state of ${it.id}, and pass that state.`);
	const { snapshot, hints } = Number(it.version) >= 8 ? {
		snapshot: it,
		hints: []
	} : upToV8(it);
	if (!isSnapshotV8(snapshot)) throw new Error(`State ${it.id} has no \`ddl\` or no \`prevIds\` array. Pass the result of generateDrizzleJson, or a full state of an older format.`);
	const base = {
		type: "base",
		version: snapshot.version === "8" ? "9" : String(snapshot.version),
		dialect: "postgres",
		id: snapshot.id,
		prevIds: snapshot.prevIds,
		ddl: snapshot.ddl,
		footprints: []
	};
	const [latest] = upToV10([base]);
	return {
		snapshot: schemaState(latest.id, latest.prevIds, latest.ddl),
		hints
	};
};
const reconstruct = async (files, id) => {
	const { assertHistory, leafFolders, loadFolder, stateOf, validFiles } = await import("./chunks/folder-BIxrKJiF.js").then((n) => n.i);
	const entries = Object.keys(files).sort().map((folder) => ({
		folder,
		path: folder,
		raw: files[folder]
	}));
	assertHistory(entries);
	const migrations = loadFolder(validFiles(entries));
	if (id === void 0) {
		const leaves = leafFolders(migrations);
		if (leaves.length === 0) throw new Error("The migrations folder has no snapshots. Pass the snapshot files of at least one migration.");
		if (leaves.length > 1) throw new Error(`The migrations folder has ${leaves.length} leaf snapshots: ${leaves.join(", ")}. Pass the id of the snapshot to reconstruct, or run generate to merge the leaves.`);
		[id] = migrations.leafIds;
	}
	const state = stateOf(migrations, id);
	return schemaState(id, migrations.snapshots.get(id).prevIds, state.entities.list());
};
//#endregion
export { generateDrizzleJson, generateMigration, pushSchema, reconstruct, startStudioServer, up };
