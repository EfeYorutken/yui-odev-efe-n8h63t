
//#region src/ext/api-sqlite.ts
const startStudioServer = async (imports, credentials, options) => {
	const { is } = await import("drizzle-orm");
	const { SQLiteTable } = await import("drizzle-orm/sqlite-core");
	const { Relations } = await import("drizzle-orm/_relations");
	const { drizzleForSQLite, prepareServer } = await import("./chunks/studio-B96uTH8v.js");
	const { humanLog } = await import("./chunks/errors-CwHut8V4.js").then((n) => n.W);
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
export { startStudioServer };
