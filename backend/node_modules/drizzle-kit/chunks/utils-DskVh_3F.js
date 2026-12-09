
import { Dt as unionType, Et as undefinedType, I as humanLog, K as outputs, Q as d1HttpDriver, St as objectType, Wt as chalk, X as configCommonSchema, Y as awsDataApiDriver, Z as configMigrations, _ as RequiredParamsCliError, _t as coerce, a as ConfigValidationCliError, at as sqliteDriver, bt as literalType, ct as warnOnUrlConflict, d as MigrationSqlFilesConflictCliError, et as dsqlDriver, gt as booleanType, i as ConfigFileNotFoundCliError, it as sqliteCloudDriver, j as error, lt as wrapParam, nt as pullParams, ot as studioCliParams, p as MissingDialectCliError, r as ConfigConnectionCliError, rt as pushParams, st as studioConfig, tt as pgliteDriver, u as MigrationSnapshotNotFoundCliError, ut as dialect, vt as custom, wt as stringType, y as UnsupportedCommandCliError } from "./errors-CwHut8V4.js";
import { D as softAssertUnreachable, p as assertUnreachable } from "./grammar-B3vKKcPp.js";
import { i as loadModule, o as prepareFilenames } from "./utils-node-CmcOj8DH.js";
import { t as HintsHandler } from "./hints-BdMFv1Tb.js";
import { n as prepareSnapshotFolderName } from "./generate-common-VusRIPHn.js";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from "fs";
import { join, resolve } from "path";
//#region src/cli/validations/cockroach.ts
const cockroachCredentials = unionType([objectType({ url: stringType().min(1) }), objectType({
	host: stringType().min(1),
	port: coerce.number().min(1).optional(),
	user: stringType().min(1).optional(),
	password: stringType().min(1).optional(),
	database: stringType().min(1),
	ssl: unionType([
		literalType("require"),
		literalType("allow"),
		literalType("prefer"),
		literalType("verify-full"),
		booleanType(),
		custom((ssl) => typeof ssl === "object" && ssl !== null && !Array.isArray(ssl))
	]).optional()
})]);
const warnOnConflictingCredentials$4 = (options) => warnOnUrlConflict(options, [
	"host",
	"port",
	"user",
	"password",
	"database",
	"ssl"
]);
const printConfigConnectionIssues$7 = (options) => {
	if ("url" in options) throw new ConfigConnectionCliError("cockroach", ["url"], [error(`Please provide required params for Cockroach dialect:\n`), wrapParam("url", options.url, false, "url")].join("\n"));
	if ("host" in options || "database" in options) throw new ConfigConnectionCliError("cockroach", [
		"host",
		"database",
		"user",
		"server"
	], [
		error(`Please provide required params for Cockroach dialect:\n`),
		wrapParam("host", options.host),
		wrapParam("port", options.port, true),
		wrapParam("user", options.user, true),
		wrapParam("password", options.password, true, "secret"),
		wrapParam("database", options.database),
		wrapParam("ssl", options.ssl, true)
	].join("\n"));
	throw new ConfigConnectionCliError("cockroach", [
		"url",
		"host",
		"database",
		"user",
		"server"
	], error(`Either connection "url" or "host", "database", "user", "server" are required for Cockroach connection`));
};
//#endregion
//#region src/cli/validations/duckdb.ts
const duckdbCredentials = objectType({
	driver: undefinedType(),
	url: stringType().min(1)
}).transform((o) => {
	delete o.driver;
	return o;
});
const printConfigConnectionIssues$6 = (options) => {
	throw new ConfigConnectionCliError("duckdb", ["url"], [error(`Please provide required params:\n`), wrapParam("url", options.url)].join("\n"));
};
//#endregion
//#region src/cli/validations/libsql.ts
const libSQLCredentials = objectType({
	url: stringType().min(1),
	authToken: stringType().min(1).optional()
});
const printConfigConnectionIssues$5 = (options, _command) => {
	throw new ConfigConnectionCliError("turso", ["url"], [
		error(`Please provide required params for 'turso' dialect:\n`),
		wrapParam("url", options.url),
		wrapParam("authToken", options.authToken, true, "secret")
	].join("\n"), _command);
};
//#endregion
//#region src/cli/validations/mssql.ts
const mssqlCredentials = unionType([objectType({ url: stringType().min(1) }), objectType({
	port: coerce.number().min(1).optional(),
	user: stringType().min(1),
	password: stringType().min(1),
	database: stringType().min(1).optional(),
	server: stringType().min(1),
	options: objectType({
		encrypt: booleanType().optional(),
		trustServerCertificate: booleanType().optional()
	}).optional()
})]);
const warnOnConflictingCredentials$3 = (options) => warnOnUrlConflict(options, [
	"server",
	"port",
	"user",
	"password",
	"database",
	"options"
]);
const printConfigConnectionIssues$4 = (options, _command) => {
	if ("url" in options) throw new ConfigConnectionCliError("mssql", ["url"], [error(`Please provide required params for MsSQL driver:\n`), wrapParam("url", options.url, false, "url")].join("\n"), _command);
	if ("server" in options || "database" in options || "port" in options || "user" in options || "password" in options || "options" in options) throw new ConfigConnectionCliError("mssql", [
		"server",
		"user",
		"password",
		"database"
	], [
		error(`Please provide required params for MsSQL driver:\n`),
		wrapParam("server", options.server),
		wrapParam("port", options.port, true),
		wrapParam("user", options.user),
		wrapParam("password", options.password, false, "secret"),
		wrapParam("database", options.database, true),
		wrapParam("options", options.options, true)
	].join("\n"), _command);
	throw new ConfigConnectionCliError("mssql", [
		"url",
		"server",
		"database"
	], error(`Either connection "url" or "server", "user", "password" are required for MsSQL database connection`), _command);
};
//#endregion
//#region src/cli/validations/mysql.ts
const mysqlCredentials = unionType([objectType({ url: stringType().min(1) }), objectType({
	host: stringType().min(1),
	port: coerce.number().min(1).optional(),
	user: stringType().min(1).optional(),
	password: stringType().min(1).optional(),
	database: stringType().min(1),
	ssl: unionType([stringType(), objectType({
		pfx: stringType().optional(),
		key: stringType().optional(),
		passphrase: stringType().optional(),
		cert: stringType().optional(),
		ca: unionType([stringType(), stringType().array()]).optional(),
		crl: unionType([stringType(), stringType().array()]).optional(),
		ciphers: stringType().optional(),
		rejectUnauthorized: booleanType().optional()
	})]).optional()
})]);
const warnOnConflictingCredentials$2 = (options) => warnOnUrlConflict(options, [
	"host",
	"port",
	"user",
	"password",
	"database",
	"ssl"
]);
const printConfigConnectionIssues$3 = (options) => {
	if ("url" in options) throw new ConfigConnectionCliError("mysql", ["url"], [error(`Please provide required params for MySQL driver:\n`), wrapParam("url", options.url, false, "url")].join("\n"));
	throw new ConfigConnectionCliError("mysql", ["host", "database"], [
		error(`Please provide required params for MySQL driver:\n`),
		wrapParam("host", options.host),
		wrapParam("port", options.port, true),
		wrapParam("user", options.user, true),
		wrapParam("password", options.password, true, "secret"),
		wrapParam("database", options.database),
		wrapParam("ssl", options.ssl, true)
	].join("\n"));
};
//#endregion
//#region src/cli/validations/postgres.ts
const pgSsl = unionType([
	literalType("require"),
	literalType("allow"),
	literalType("prefer"),
	literalType("verify-full"),
	booleanType(),
	custom((ssl) => typeof ssl === "object" && ssl !== null && !Array.isArray(ssl))
]);
const dsqlCredentials = unionType([objectType({ url: stringType().min(1) }), objectType({
	host: stringType().min(1),
	port: coerce.number().min(1).optional(),
	user: stringType().min(1).optional(),
	database: stringType().min(1),
	ssl: pgSsl.optional()
})]).and(objectType({
	profile: stringType().optional(),
	region: stringType().optional(),
	customCredentialsProvider: objectType({
		accessKeyId: stringType(),
		secretAccessKey: stringType(),
		sessionToken: stringType().optional(),
		credentialScope: stringType().optional(),
		accountId: stringType().optional()
	}).optional()
}));
const pgDefaultCredentials = unionType([objectType({ url: stringType().min(1) }), objectType({
	host: stringType().min(1),
	port: coerce.number().min(1).optional(),
	user: stringType().min(1).optional(),
	password: stringType().min(1).optional(),
	database: stringType().min(1),
	ssl: pgSsl.optional()
})]);
const awsDataApiCredentials = objectType({
	database: stringType().min(1),
	secretArn: stringType().min(1),
	resourceArn: stringType().min(1)
});
const pgLiteCredentials = objectType({ url: stringType().min(1) });
const pgLiteClientCredentials = objectType({ client: custom((client) => typeof client === "object" && client !== null) });
const postgresClientCredentials = objectType({ client: custom((client) => typeof client === "object" && client !== null) });
const connectionFields = [
	"url",
	"host",
	"port",
	"user",
	"password",
	"database",
	"ssl"
];
const postgresCredentials = unionType([
	objectType({
		driver: undefinedType(),
		client: undefinedType()
	}).and(pgDefaultCredentials).transform((o) => {
		delete o.driver;
		delete o.client;
		return o;
	}),
	objectType({
		driver: undefinedType(),
		...Object.fromEntries(connectionFields.map((field) => [field, undefinedType()]))
	}).and(postgresClientCredentials).transform(({ client }) => ({ client })),
	objectType({ driver: awsDataApiDriver }).and(awsDataApiCredentials),
	objectType({ driver: pgliteDriver }).and(unionType([pgLiteCredentials, pgLiteClientCredentials])),
	objectType({ driver: dsqlDriver }).and(dsqlCredentials)
]);
const warnOnConflictingCredentials$1 = (options) => warnOnUrlConflict(options, [
	"host",
	"port",
	"user",
	"password",
	"database",
	"ssl"
]);
const printConfigConnectionIssues$2 = (options) => {
	if (options.driver === "aws-data-api") throw new ConfigConnectionCliError("aws-data-api", [
		"database",
		"secretArn",
		"resourceArn"
	], [
		error(`Please provide required params for AWS Data API driver:\n`),
		wrapParam("database", options.database),
		wrapParam("secretArn", options.secretArn, false, "secret"),
		wrapParam("resourceArn", options.resourceArn, false, "secret")
	].join("\n"));
	if (options.driver === "pglite") throw new ConfigConnectionCliError("pglite", ["url", "client"], error(`Please provide either "url" or "client" for PGlite driver`));
	if (options.driver === void 0 && options.client !== void 0) {
		const conflicting = connectionFields.filter((field) => options[field] !== void 0);
		throw new ConfigConnectionCliError("postgresql", ["client"], error(conflicting.length > 0 ? `dbCredentials.client cannot be combined with ${conflicting.map((field) => `'${field}'`).join(", ")}. Remove dbCredentials.client to let Drizzle Kit connect with these params, or remove these params to use your postgres Pool` : `dbCredentials.client is not a Drizzle Postgres Pool. Pass a Pool from '@drizzle-team/postgres' or 'drizzle-orm/postgres' as 'dbCredentials.client'`));
	}
	if ("url" in options) throw new ConfigConnectionCliError("postgresql", ["url"], [error(`Please provide required params for Postgres driver:\n`), wrapParam("url", options.url, false, "url")].join("\n"));
	if ("host" in options || "database" in options) throw new ConfigConnectionCliError("postgresql", ["host", "database"], [
		error(`Please provide required params for Postgres driver:\n`),
		wrapParam("host", options.host),
		wrapParam("port", options.port, true),
		wrapParam("user", options.user, true),
		wrapParam("password", options.password, true, "secret"),
		wrapParam("database", options.database),
		wrapParam("ssl", options.ssl, true)
	].join("\n"));
	throw new ConfigConnectionCliError("postgresql", [
		"url",
		"host",
		"database"
	], error(`Either connection "url" or "host", "database" are required for PostgreSQL database connection`));
};
//#endregion
//#region src/cli/validations/singlestore.ts
const singlestoreCredentials = unionType([objectType({ url: stringType().min(1) }), objectType({
	host: stringType().min(1),
	port: coerce.number().min(1).optional(),
	user: stringType().min(1).optional(),
	password: stringType().min(1).optional(),
	database: stringType().min(1),
	ssl: unionType([stringType(), objectType({
		pfx: stringType().optional(),
		key: stringType().optional(),
		passphrase: stringType().optional(),
		cert: stringType().optional(),
		ca: unionType([stringType(), stringType().array()]).optional(),
		crl: unionType([stringType(), stringType().array()]).optional(),
		ciphers: stringType().optional(),
		rejectUnauthorized: booleanType().optional()
	})]).optional()
})]);
const warnOnConflictingCredentials = (options) => warnOnUrlConflict(options, [
	"host",
	"port",
	"user",
	"password",
	"database",
	"ssl"
]);
const printConfigConnectionIssues$1 = (options) => {
	if ("url" in options) throw new ConfigConnectionCliError("singlestore", ["url"], [error(`Please provide required params for SingleStore driver:\n`), wrapParam("url", options.url, false, "url")].join("\n"));
	throw new ConfigConnectionCliError("singlestore", ["host", "database"], [
		error(`Please provide required params for SingleStore driver:\n`),
		wrapParam("host", options.host),
		wrapParam("port", options.port, true),
		wrapParam("user", options.user, true),
		wrapParam("password", options.password, true, "secret"),
		wrapParam("database", options.database),
		wrapParam("ssl", options.ssl, true)
	].join("\n"));
};
//#endregion
//#region src/cli/validations/sqlite.ts
const sqliteDefaultCredentials = objectType({ url: stringType().min(1) });
const d1HttpCredentials = objectType({
	accountId: stringType().min(1),
	databaseId: stringType().min(1),
	token: stringType().min(1)
});
const sqliteCloudCredentials = objectType({ url: stringType().min(1) });
const sqliteCredentials = unionType([
	objectType({ driver: d1HttpDriver }).and(d1HttpCredentials),
	objectType({ driver: sqliteCloudDriver }).and(sqliteCloudCredentials),
	objectType({ driver: undefinedType() }).and(sqliteDefaultCredentials).transform((o) => {
		delete o.driver;
		return o;
	})
]);
const printConfigConnectionIssues = (options, command) => {
	const parsedDriver = sqliteDriver.safeParse(options.driver);
	const driver = parsedDriver.success ? parsedDriver.data : "";
	if (driver === "expo") {
		if (command === "migrate") throw new UnsupportedCommandCliError("migrate", error(`You can't use 'migrate' command with Expo SQLite, please follow migration instructions in our docs - https://orm.drizzle.team/docs/get-started-sqlite#expo-sqlite`), { dialect: "Expo SQLite" });
		else if (command === "studio") throw new UnsupportedCommandCliError("studio", error(`You can't use 'studio' command with Expo SQLite, please use Expo Plugin https://www.npmjs.com/package/expo-drizzle-studio-plugin`), { dialect: "Expo SQLite" });
		else if (command === "pull") throw new UnsupportedCommandCliError("pull", error("You can't use 'pull' command with Expo SQLite"), { dialect: "Expo SQLite" });
		else if (command === "push") throw new UnsupportedCommandCliError("push", error("You can't use 'push' command with Expo SQLite"), { dialect: "Expo SQLite" });
		else throw new ConfigConnectionCliError("expo", ["driver"], error("Unexpected error with expo driver 🤔"), command);
	} else if (driver === "d1-http") throw new ConfigConnectionCliError("d1-http", [
		"accountId",
		"databaseId",
		"token"
	], [
		error(`Please provide required params for D1 HTTP driver:\n`),
		wrapParam("accountId", options.accountId),
		wrapParam("databaseId", options.databaseId),
		wrapParam("token", options.token, false, "secret")
	].join("\n"), command);
	else if (driver === "durable-sqlite") {
		if (command === "migrate") throw new UnsupportedCommandCliError("migrate", error(`You can't use 'migrate' command with SQLite Durable Objects`), { dialect: "SQLite Durable Objects" });
		else if (command === "studio") throw new UnsupportedCommandCliError("studio", error(`You can't use 'studio' command with SQLite Durable Objects`), { dialect: "SQLite Durable Objects" });
		else if (command === "pull") throw new UnsupportedCommandCliError("pull", error("You can't use 'pull' command with SQLite Durable Objects"), { dialect: "SQLite Durable Objects" });
		else if (command === "push") throw new UnsupportedCommandCliError("push", error("You can't use 'push' command with SQLite Durable Objects"), { dialect: "SQLite Durable Objects" });
		else throw new ConfigConnectionCliError("durable-sqlite", ["driver"], error("Unexpected error with SQLite Durable Object driver 🤔"), command);
	} else if (driver === "sqlite-cloud") throw new ConfigConnectionCliError("sqlite-cloud", ["url"], [error(`Please provide required params for SQLite Cloud driver:\n`), wrapParam("url", options.url)].join("\n"), command);
	else softAssertUnreachable(driver);
	throw new ConfigConnectionCliError("sqlite", ["url"], [error(`Please provide required params:\n`), wrapParam("url", options.url)].join("\n"), command);
};
//#endregion
//#region src/cli/commands/utils.ts
const prepareCheckParams = async (options, from) => {
	const config = from === "config" ? await drizzleConfigFromFile(options.config) : options;
	if (!config.dialect) throw new MissingDialectCliError([error("Please provide required params:"), wrapParam("dialect", config.dialect)].join("\n"));
	return {
		out: config.out || "drizzle",
		dialect: config.dialect,
		...config.schema && { schema: config.schema }
	};
};
const prepareGenerateConfig = async (options, from) => {
	const config = from === "config" ? await drizzleConfigFromFile(options.config) : options;
	const hints = await HintsHandler.fromCli(options);
	const { schema, out, breakpoints, dialect, driver } = config;
	if (!schema || !dialect) throw new RequiredParamsCliError(["dialect", "schema"], [
		error("Please provide required params:"),
		wrapParam("dialect", dialect),
		wrapParam("schema", schema)
	].join("\n"));
	const fileNames = prepareFilenames(schema);
	const { SchemaSource } = dialect === "sqlite" || dialect === "turso" ? await import("./drizzle-BhvJ-tDD.js").then((n) => n.t) : await import("./drizzle-CxRKFwo7.js").then((n) => n.t);
	return {
		dialect,
		name: options.name,
		custom: options.custom || false,
		breakpoints: breakpoints ?? true,
		filenames: fileNames,
		schemaSource: SchemaSource.fromFilenames(fileNames),
		out: out || "drizzle",
		bundle: driver === "expo" || driver === "durable-sqlite",
		driver,
		ignoreConflicts: options.ignoreConflicts !== void 0 && options.ignoreConflicts,
		fixConflicts: options.fixConflicts !== void 0 && options.fixConflicts,
		explain: options.explain ?? false,
		hints
	};
};
const prepareExportConfig = async (options, from) => {
	const config = from === "config" ? await drizzleConfigFromFile(options.config, true) : options;
	const { schema, dialect } = config;
	const sql = options.sql ?? config.sql ?? true;
	if (!schema || !dialect) throw new RequiredParamsCliError(["dialect", "schema"], [
		error("Please provide required params:"),
		wrapParam("dialect", dialect),
		wrapParam("schema", schema)
	].join("\n"));
	return {
		dialect,
		sql,
		filenames: prepareFilenames(schema)
	};
};
const flattenDatabaseCredentials = (config) => {
	if ("dbCredentials" in config) {
		const { dbCredentials, ...rest } = config;
		return {
			...rest,
			...dbCredentials
		};
	}
	return config;
};
const flattenPull = (config) => {
	if ("dbCredentials" in config) {
		const { dbCredentials, introspect, ...rest } = config;
		return {
			...rest,
			...dbCredentials,
			casing: introspect?.casing
		};
	}
	return config;
};
const preparePushConfig = async (options, from) => {
	const hints = await HintsHandler.fromCli({
		hints: options.hints,
		hintsFile: options.hintsFile
	});
	const raw = flattenDatabaseCredentials(from === "config" ? await drizzleConfigFromFile(options.config) : options);
	raw.verbose ||= options.verbose;
	const parsed = pushParams.safeParse(raw);
	if (parsed.error) throw new RequiredParamsCliError(["dialect", "schema"], [
		error("Please provide required params:"),
		wrapParam("dialect", raw.dialect),
		wrapParam("schema", raw.schema)
	].join("\n"));
	const config = parsed.data;
	const schemaFiles = prepareFilenames(config.schema);
	humanLog(chalk.gray(`Reading schema files:\n${schemaFiles.join("\n")}\n`));
	const filters = {
		tables: config.tablesFilter,
		schemas: config.schemaFilter,
		entities: config.entities,
		extensions: config.extensionsFilters
	};
	if (config.dialect === "postgresql") {
		warnOnConflictingCredentials$1(config);
		const parsed = postgresCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "postgresql",
			explain: options.explain ?? false,
			hints,
			verbose: config.verbose ?? false,
			force: options.force ?? false,
			credentials: parsed.data,
			filters,
			migrations: config.migrations,
			filenames: schemaFiles
		};
		printConfigConnectionIssues$2(config);
	}
	if (config.dialect === "mysql") {
		warnOnConflictingCredentials$2(config);
		const parsed = mysqlCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "mysql",
			verbose: config.verbose ?? false,
			force: options.force ?? false,
			credentials: parsed.data,
			filters,
			explain: options.explain ?? false,
			hints,
			migrations: config.migrations,
			filenames: schemaFiles
		};
		printConfigConnectionIssues$3(config);
	}
	if (config.dialect === "singlestore") {
		warnOnConflictingCredentials(config);
		const parsed = singlestoreCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "singlestore",
			verbose: config.verbose ?? false,
			force: options.force ?? false,
			credentials: parsed.data,
			filters,
			explain: options.explain ?? false,
			hints,
			migrations: config.migrations,
			filenames: schemaFiles
		};
		printConfigConnectionIssues$1(config);
	}
	if (config.dialect === "sqlite") {
		const parsed = sqliteCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "sqlite",
			verbose: config.verbose ?? false,
			force: options.force ?? false,
			credentials: parsed.data,
			filters,
			explain: options.explain ?? false,
			hints,
			migrations: config.migrations,
			filenames: schemaFiles
		};
		printConfigConnectionIssues(config, "push");
	}
	if (config.dialect === "turso") {
		const parsed = libSQLCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "turso",
			verbose: config.verbose ?? false,
			force: options.force ?? false,
			credentials: parsed.data,
			filters,
			explain: options.explain ?? false,
			hints,
			migrations: config.migrations,
			filenames: schemaFiles
		};
		printConfigConnectionIssues$5(config, "push");
	}
	if (config.dialect === "mssql") {
		warnOnConflictingCredentials$3(config);
		const parsed = mssqlCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "mssql",
			verbose: config.verbose ?? false,
			force: options.force ?? false,
			credentials: parsed.data,
			filters,
			explain: options.explain ?? false,
			hints,
			migrations: config.migrations,
			filenames: schemaFiles
		};
		printConfigConnectionIssues$4(config);
	}
	if (config.dialect === "cockroach") {
		warnOnConflictingCredentials$4(config);
		const parsed = cockroachCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "cockroach",
			verbose: config.verbose ?? false,
			force: options.force ?? false,
			credentials: parsed.data,
			filters,
			explain: options.explain ?? false,
			hints,
			migrations: config.migrations,
			filenames: schemaFiles
		};
		printConfigConnectionIssues$7(config);
	}
	if (config.dialect === "duckdb") throw new UnsupportedCommandCliError("push", error(`You can't use 'push' command with DuckDb dialect`), { dialect: "DuckDb" });
	throw new Error(`Unexpected dialect: ${config.dialect}`);
};
const preparePullConfig = async (options, from) => {
	const raw = flattenPull(from === "config" ? await drizzleConfigFromFile(options.config) : options);
	const parsed = pullParams.safeParse(raw);
	if (parsed.error) throw new RequiredParamsCliError(["dialect"], [error("Please provide required params:"), wrapParam("dialect", raw.dialect)].join("\n"));
	const config = parsed.data;
	const dialect = config.dialect;
	const migrations = config.migrations;
	const filters = {
		tables: config.tablesFilter,
		schemas: config.schemaFilter,
		entities: config.entities,
		extensions: config.extensionsFilters
	};
	if (dialect === "postgresql") {
		warnOnConflictingCredentials$1(config);
		const parsed = postgresCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "postgresql",
			out: config.out,
			breakpoints: config.breakpoints,
			casing: config.casing,
			credentials: parsed.data,
			filters,
			init: !!options.init,
			migrations
		};
		printConfigConnectionIssues$2(config);
	}
	if (dialect === "mysql") {
		warnOnConflictingCredentials$2(config);
		const parsed = mysqlCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "mysql",
			out: config.out,
			breakpoints: config.breakpoints,
			casing: config.casing,
			credentials: parsed.data,
			filters,
			init: !!options.init,
			migrations
		};
		printConfigConnectionIssues$3(config);
	}
	if (dialect === "singlestore") {
		warnOnConflictingCredentials(config);
		const parsed = singlestoreCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "singlestore",
			out: config.out,
			breakpoints: config.breakpoints,
			casing: config.casing,
			credentials: parsed.data,
			filters,
			init: !!options.init,
			migrations
		};
		printConfigConnectionIssues$1(config);
	}
	if (dialect === "sqlite") {
		const parsed = sqliteCredentials.safeParse(config);
		if (parsed.success) return {
			dialect: "sqlite",
			out: config.out,
			breakpoints: config.breakpoints,
			casing: config.casing,
			credentials: parsed.data,
			filters,
			init: !!options.init,
			migrations
		};
		printConfigConnectionIssues(config, "pull");
	}
	if (dialect === "turso") {
		const parsed = libSQLCredentials.safeParse(config);
		if (parsed.success) return {
			dialect,
			out: config.out,
			breakpoints: config.breakpoints,
			casing: config.casing,
			credentials: parsed.data,
			filters,
			init: !!options.init,
			migrations
		};
		printConfigConnectionIssues$5(config, "pull");
	}
	if (dialect === "mssql") {
		warnOnConflictingCredentials$3(config);
		const parsed = mssqlCredentials.safeParse(config);
		if (parsed.success) return {
			dialect,
			out: config.out,
			breakpoints: config.breakpoints,
			casing: config.casing,
			credentials: parsed.data,
			filters,
			init: !!options.init,
			migrations
		};
		printConfigConnectionIssues$4(config);
	}
	if (dialect === "cockroach") {
		warnOnConflictingCredentials$4(config);
		const parsed = cockroachCredentials.safeParse(config);
		if (parsed.success) return {
			dialect,
			out: config.out,
			breakpoints: config.breakpoints,
			casing: config.casing,
			credentials: parsed.data,
			filters,
			init: !!options.init,
			migrations
		};
		printConfigConnectionIssues$7(config);
	}
	if (dialect === "duckdb") throw new UnsupportedCommandCliError("pull", error(`You can't use 'pull' command with DuckDb dialect`), { dialect: "DuckDb" });
	throw new Error(`Unexpected dialect: ${dialect}`);
};
const prepareStudioConfig = async (options) => {
	const params = studioCliParams.parse(options);
	const config = await drizzleConfigFromFile(params.config);
	const result = studioConfig.safeParse(config);
	if (!result.success) {
		if (!("dialect" in config)) humanLog(outputs.studio.noDialect());
		process.exit(1);
	}
	if (config.driver === "pglite") {
		if (!("dbCredentials" in config) && !("client" in config)) {
			humanLog(outputs.studio.noClientAndCredentials());
			process.exit(1);
		}
	} else if (!("dbCredentials" in config)) {
		humanLog(outputs.studio.noCredentials());
		process.exit(1);
	}
	const { host, port } = params;
	const { dialect, schema } = result.data;
	const flattened = flattenDatabaseCredentials(config);
	if (dialect === "postgresql") {
		warnOnConflictingCredentials$1(flattened);
		const parsed = postgresCredentials.safeParse(flattened);
		if (!parsed.success) {
			printConfigConnectionIssues$2(flattened);
			process.exit(1);
		}
		return {
			dialect,
			schema,
			host,
			port,
			credentials: parsed.data
		};
	}
	if (dialect === "mysql") {
		warnOnConflictingCredentials$2(flattened);
		const parsed = mysqlCredentials.safeParse(flattened);
		if (!parsed.success) {
			printConfigConnectionIssues$3(flattened);
			process.exit(1);
		}
		return {
			dialect,
			schema,
			host,
			port,
			credentials: parsed.data
		};
	}
	if (dialect === "singlestore") {
		warnOnConflictingCredentials(flattened);
		const parsed = singlestoreCredentials.safeParse(flattened);
		if (!parsed.success) {
			printConfigConnectionIssues$1(flattened);
			process.exit(1);
		}
		return {
			dialect,
			schema,
			host,
			port,
			credentials: parsed.data
		};
	}
	if (dialect === "sqlite") {
		const parsed = sqliteCredentials.safeParse(flattened);
		if (!parsed.success) {
			printConfigConnectionIssues(flattened, "studio");
			process.exit(1);
		}
		return {
			dialect,
			schema,
			host,
			port,
			credentials: parsed.data
		};
	}
	if (dialect === "turso") {
		const parsed = libSQLCredentials.safeParse(flattened);
		if (!parsed.success) {
			printConfigConnectionIssues$5(flattened, "studio");
			process.exit(1);
		}
		return {
			dialect,
			schema,
			host,
			port,
			credentials: parsed.data
		};
	}
	if (dialect === "cockroach") {
		warnOnConflictingCredentials$4(flattened);
		const parsed = cockroachCredentials.safeParse(flattened);
		if (!parsed.success) {
			printConfigConnectionIssues$7(flattened);
			process.exit(1);
		}
		return {
			dialect,
			schema,
			host,
			port,
			credentials: parsed.data
		};
	}
	if (dialect === "mssql") throw new Error(`You can't use 'studio' command with MsSql dialect yet`);
	if (dialect === "duckdb") {
		const parsed = duckdbCredentials.safeParse(flattened);
		if (!parsed.success) {
			printConfigConnectionIssues$6(flattened);
			process.exit(1);
		}
		return {
			dialect,
			schema,
			host,
			port,
			credentials: parsed.data
		};
	}
	assertUnreachable(dialect);
};
const migrateConfig = objectType({
	dialect,
	out: stringType().optional().default("drizzle"),
	migrations: configMigrations
});
const prepareMigrateConfig = async (configPath) => {
	const config = await drizzleConfigFromFile(configPath);
	const parsed = migrateConfig.safeParse(config);
	if (parsed.error) throw new RequiredParamsCliError(["dialect"], [error("Please provide required params:"), wrapParam("dialect", config.dialect)].join("\n"));
	const { dialect, out } = parsed.data;
	const { schema, table } = parsed.data.migrations || {};
	const flattened = flattenDatabaseCredentials(config);
	if (dialect === "postgresql") {
		warnOnConflictingCredentials$1(flattened);
		const parsed = postgresCredentials.safeParse(flattened);
		if (!parsed.success) return printConfigConnectionIssues$2(flattened);
		return {
			dialect,
			out,
			credentials: parsed.data,
			schema,
			table
		};
	}
	if (dialect === "mysql") {
		warnOnConflictingCredentials$2(flattened);
		const parsed = mysqlCredentials.safeParse(flattened);
		if (!parsed.success) return printConfigConnectionIssues$3(flattened);
		return {
			dialect,
			out,
			credentials: parsed.data,
			schema,
			table
		};
	}
	if (dialect === "singlestore") {
		warnOnConflictingCredentials(flattened);
		const parsed = singlestoreCredentials.safeParse(flattened);
		if (!parsed.success) return printConfigConnectionIssues$1(flattened);
		return {
			dialect,
			out,
			credentials: parsed.data,
			schema,
			table
		};
	}
	if (dialect === "sqlite") {
		const parsed = sqliteCredentials.safeParse(flattened);
		if (!parsed.success) return printConfigConnectionIssues(flattened, "migrate");
		return {
			dialect,
			out,
			credentials: parsed.data,
			schema,
			table
		};
	}
	if (dialect === "turso") {
		const parsed = libSQLCredentials.safeParse(flattened);
		if (!parsed.success) return printConfigConnectionIssues$5(flattened, "migrate");
		return {
			dialect,
			out,
			credentials: parsed.data,
			schema,
			table
		};
	}
	if (dialect === "mssql") {
		warnOnConflictingCredentials$3(flattened);
		const parsed = mssqlCredentials.safeParse(flattened);
		if (!parsed.success) return printConfigConnectionIssues$4(flattened);
		return {
			dialect,
			out,
			credentials: parsed.data,
			schema,
			table
		};
	}
	if (dialect === "cockroach") {
		warnOnConflictingCredentials$4(flattened);
		const parsed = cockroachCredentials.safeParse(flattened);
		if (!parsed.success) return printConfigConnectionIssues$7(flattened);
		return {
			dialect,
			out,
			credentials: parsed.data,
			schema,
			table
		};
	}
	if (dialect === "duckdb") throw new UnsupportedCommandCliError("migrate", error(`You can't use 'migrate' command with DuckDb dialect`), { dialect: "DuckDb" });
	assertUnreachable(dialect);
};
const drizzleConfigFromFile = async (configPath, isExport) => {
	const prefix = process.env.TEST_CONFIG_PATH_PREFIX || "";
	const defaultTsConfigExists = existsSync(resolve(join(prefix, "drizzle.config.ts")));
	const defaultJsConfigExists = existsSync(resolve(join(prefix, "drizzle.config.js")));
	const defaultConfigPath = defaultTsConfigExists ? "drizzle.config.ts" : defaultJsConfigExists ? "drizzle.config.js" : "drizzle.config.json";
	if (!configPath && !isExport) humanLog(chalk.gray(`No config path provided, using default '${defaultConfigPath}'`));
	const path = resolve(join(prefix, configPath ?? defaultConfigPath));
	if (!existsSync(path)) throw new ConfigFileNotFoundCliError(path);
	if (!isExport) humanLog(`Reading config file '${path}'`);
	const content = await loadModule(path, { defaultExport: true });
	const res = configCommonSchema.safeParse(content);
	if (!res.success) throw new ConfigValidationCliError(res.error.message, res.error.issues, { cause: res.error });
	return res.data;
};
const planFoldersV3 = (out) => {
	const metaPath = join(out, "meta");
	const journalPath = join(metaPath, "_journal.json");
	if (!existsSync(metaPath) || !existsSync(journalPath)) return null;
	const journal = JSON.parse(readFileSync(journalPath).toString());
	const sqlFiles = readdirSync(out);
	return journal.entries.map((entry) => {
		const [snapshotPrefix, ...rest] = entry.tag.split("_");
		const folder = `${prepareSnapshotFolderName(entry.when)}_${rest.join("_")}`;
		const snapshotPath = join(metaPath, `${snapshotPrefix}_snapshot.json`);
		if (!existsSync(snapshotPath)) throw new MigrationSnapshotNotFoundCliError(snapshotPath);
		const sqlPath = join(out, `${entry.tag}.sql`);
		if (existsSync(sqlPath)) return {
			tag: entry.tag,
			folder,
			snapshotPath,
			sqlPath
		};
		const sqlFileNames = sqlFiles.filter((file) => file.startsWith(`${snapshotPrefix}_`) && file.endsWith(".sql"));
		if (sqlFileNames.length > 1) throw new MigrationSqlFilesConflictCliError(snapshotPrefix);
		return {
			tag: entry.tag,
			folder,
			snapshotPath,
			...sqlFileNames[0] && { sqlPath: join(out, sqlFileNames[0]) }
		};
	});
};
const applyFoldersV3 = (out, moves) => {
	for (const { folder, snapshotPath, sqlPath } of moves) {
		if (!sqlPath) continue;
		mkdirSync(join(out, folder));
		writeFileSync(join(out, folder, "snapshot.json"), readFileSync(snapshotPath));
		writeFileSync(join(out, folder, "migration.sql"), readFileSync(sqlPath));
		unlinkSync(sqlPath);
	}
	rmSync(join(out, "meta"), {
		recursive: true,
		force: true
	});
};
const migrateToFoldersV3 = (out) => {
	const moves = planFoldersV3(out);
	if (!moves) return false;
	applyFoldersV3(out, moves);
	return true;
};
//#endregion
export { prepareExportConfig as a, preparePullConfig as c, prepareCheckParams as i, preparePushConfig as l, migrateToFoldersV3 as n, prepareGenerateConfig as o, planFoldersV3 as r, prepareMigrateConfig as s, applyFoldersV3 as t, prepareStudioConfig as u };
