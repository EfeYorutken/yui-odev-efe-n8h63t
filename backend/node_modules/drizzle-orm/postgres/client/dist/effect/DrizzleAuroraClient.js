import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { addBrand } from "../brand.js";
import { AuroraClient } from "../aurora.js";
import { makeCompiler, setTransaction, toSqlError } from "./shared.js";
import * as Config from "effect/Config";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Reactivity from "effect/reactivity/Reactivity";
import * as Redacted from "effect/Redacted";
import * as Client from "effect/sql/SqlClient";
import * as Statement from "effect/sql/Statement";
import * as Stream from "effect/Stream";
//#region src/effect/DrizzleAuroraClient.ts
var DrizzleAuroraClient_exports = /* @__PURE__ */ __exportAll({
	DrizzleAuroraClient: () => DrizzleAuroraClient,
	TypeId: () => TypeId,
	fromClient: () => fromClient,
	layer: () => layer,
	layerConfig: () => layerConfig,
	layerFromClient: () => layerFromClient,
	make: () => make
});
const TypeId = "~@drizzle/postgres/DrizzleAuroraClient";
const DrizzleAuroraClient = Context.Service("@drizzle/postgres/DrizzleAuroraClient");
const BEGIN_SQL = /^\s*(?:begin|start\s+transaction)(?:\s+(?:transaction|work)\b)?\s*(.*?)\s*;?\s*$/is;
const ROLLBACK_SQL = /^\s*(?:rollback|abort)(?:\s+(?:transaction|work))?\s*;?\s*$/i;
/** One SqlClient connection: the base client, or a transaction once BEGIN has run on it. */
var AuroraConnection = class {
	base;
	tx;
	constructor(base) {
		this.base = base;
	}
	get current() {
		return this.tx ?? this.base;
	}
	run(operation, f) {
		const client = this.current;
		return Effect.tryPromise({
			try: (signal) => f(client, signal),
			catch: (e) => toSqlError(e, operation, client)
		});
	}
	begin(settings) {
		return this.run("begin", async (client) => {
			const tx = await client.openTransaction();
			this.tx = tx;
			if (settings) await tx.query(`set transaction ${settings}`);
			return [];
		});
	}
	/** CommitTransaction or RollbackTransaction. The transaction is over either way, so the connection is too. */
	end(operation) {
		return this.run(operation, async (tx) => {
			this.tx = void 0;
			await (operation === "commit" ? tx.commitTransaction() : tx.rollbackTransaction());
		});
	}
	execute(sql, params, transformRows) {
		const rows = Effect.map(this.run("execute", (client, signal) => client.query(sql, [...params], {
			mode: "object",
			signal
		})), (r) => r.rows);
		return transformRows ? Effect.map(rows, transformRows) : rows;
	}
	executeUnprepared(sql, params, transformRows) {
		if (params.length === 0 && this.tx === void 0) {
			const begin = BEGIN_SQL.exec(sql);
			if (begin) return this.begin(begin[1]);
		}
		if (params.length === 0 && this.tx !== void 0 && ROLLBACK_SQL.test(sql)) return Effect.as(this.end("rollback"), []);
		return this.execute(sql, params, transformRows);
	}
	executeValues(sql, params) {
		return Effect.map(this.run("execute", (client, signal) => client.query(sql, [...params], {
			mode: "array",
			signal
		})), (r) => r.rows);
	}
	executeValuesUnprepared(sql, params) {
		return this.executeValues(sql, params);
	}
	executeRaw(sql, params) {
		return this.run("executeRaw", (client, signal) => client.query(sql, [...params], {
			mode: "object",
			signal
		}));
	}
	/** The Data API returns a statement's rows in one response, so the Stream emits them from it. */
	executeStream(sql, params, transformRows) {
		return Stream.fromIterableEffect(this.execute(sql, params, transformRows));
	}
};
addBrand(AuroraConnection, "AuroraConnection");
const spanHost = (client) => {
	try {
		return new URL(client.endpoint).host;
	} catch {
		return;
	}
};
/** Creates a client over an AuroraClient. */
const fromClient = Effect.fnUntraced(function* (base, options = {}) {
	const config = options;
	const compiler = makeCompiler(config.transformQueryNames, config.transformJson);
	const transformRows = config.transformResultNames ? Statement.defaultTransforms(config.transformResultNames, config.transformJson).array : void 0;
	const spanAttributes = [
		...config.spanAttributes ? Object.entries(config.spanAttributes) : [],
		["db.system.name", "postgresql"],
		["db.namespace", config.database],
		["server.address", spanHost(base)],
		["driver", "drizzle-postgres-aurora"]
	];
	const shared = new AuroraConnection(base);
	const client = yield* Client.make({
		acquirer: Effect.succeed(shared),
		transactionAcquirer: Effect.sync(() => new AuroraConnection(base)),
		compiler,
		commit: (conn) => conn.end("commit"),
		isTransaction: (conn) => conn.tx !== void 0,
		releaseSavepoint: (name) => `RELEASE SAVEPOINT ${name}`,
		spanAttributes,
		transformRows,
		driver: "drizzle-postgres-aurora"
	});
	const current = Effect.map(Effect.serviceOption(client.transactionService), (tx) => Option.isSome(tx) ? tx.value[0].current : base);
	const spanName = Statement.spanName(spanAttributes);
	const traced = (operation, text, effect) => Effect.withSpan(effect, spanName, {
		kind: "client",
		attributes: {
			...Object.fromEntries(spanAttributes),
			"db.operation.name": operation,
			"db.query.text": text
		}
	});
	const run = (operation, text, f) => traced(operation, text, Effect.flatMap(current, (aurora) => Effect.tryPromise({
		try: (signal) => f(aurora, signal),
		catch: (e) => toSqlError(e, operation, aurora)
	})));
	const query = ((sql, params = [], options = {}) => run("query", sql, (aurora, signal) => aurora.query(sql, params, {
		...options,
		signal
	})));
	const plainWithTransaction = client.withTransaction;
	const withTransaction = (self, options) => Effect.suspend(() => {
		const set = options && setTransaction(options);
		if (!set) return plainWithTransaction(self);
		return Effect.flatMap(Effect.serviceOption(client.transactionService), (outer) => Option.isSome(outer) ? plainWithTransaction(self) : plainWithTransaction(Effect.andThen(client.unsafe(set), self)));
	});
	const batch = (effects) => withTransaction(Effect.all(effects));
	const pipeline = (effects) => Effect.flatMap(Effect.serviceOption(client.transactionService), (tx) => Effect.flatMap(Effect.all(Array.from(effects, (effect) => Effect.exit(effect)), { concurrency: Option.isSome(tx) ? 1 : "unbounded" }), (exits) => Effect.all(exits)));
	const batchExecute = (sql, paramSets) => run("batchExecute", sql, (aurora, signal) => aurora.batch(sql, paramSets, { signal }));
	return Object.assign(client, {
		[TypeId]: TypeId,
		config,
		client: base,
		withTransaction,
		query,
		batch,
		pipeline,
		batchExecute
	});
});
const toAuroraConfig = (config) => ({
	...config,
	credentials: config.credentials && {
		accessKeyId: config.credentials.accessKeyId,
		secretAccessKey: Redacted.value(config.credentials.secretAccessKey),
		sessionToken: config.credentials.sessionToken && Redacted.value(config.credentials.sessionToken)
	}
});
/** Creates a client with its own AuroraClient. The Data API holds no connections, so there is nothing to close. */
const make = (config) => Effect.flatMap(Effect.try({
	try: () => new AuroraClient(toAuroraConfig(config)),
	catch: (e) => toSqlError(e, "connect")
}), (base) => fromClient(base, config));
const layerFrom = (build) => Layer.effectContext(Effect.map(build, (client) => Context.make(DrizzleAuroraClient, client).pipe(Context.add(Client.SqlClient, client)))).pipe(Layer.provide(Reactivity.layer));
/** A layer with its own AuroraClient. */
const layer = (config) => layerFrom(make(config));
/** Like `layer`, with the settings read from Effect Config. */
const layerConfig = (config) => layerFrom(Effect.flatMap(Config.unwrap(config), make));
/** A layer over an AuroraClient that the caller created. */
const layerFromClient = (client, options) => layerFrom(fromClient(client, options));
//#endregion
export { DrizzleAuroraClient, DrizzleAuroraClient_exports, TypeId, fromClient, layer, layerConfig, layerFromClient, make };
