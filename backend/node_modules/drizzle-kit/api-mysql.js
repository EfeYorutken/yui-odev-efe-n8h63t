
//#region src/ext/api-mysql.ts
const startStudioServer = async (imports, credentials, options) => {
	const { is } = await import("drizzle-orm");
	const { MySqlTable, getTableConfig } = await import("drizzle-orm/mysql-core");
	const { Relations } = await import("drizzle-orm/_relations");
	const { drizzleForMySQL, prepareServer } = await import("./chunks/studio-B96uTH8v.js");
	const { humanLog } = await import("./chunks/errors-CwHut8V4.js").then((n) => n.W);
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
export { startStudioServer };
