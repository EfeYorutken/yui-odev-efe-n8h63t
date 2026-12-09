import { toSqlError } from "./shared.js";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
//#region src/effect/DrizzlePostgresHttpClient.ts
const TypeId = "~@drizzle/postgres/DrizzlePostgresHttpClient";
const DrizzlePostgresHttpClient = Context.Service("@drizzle/postgres/DrizzlePostgresHttpClient");
const backendOf = (kind, client) => {
	const query = client.query.bind(client);
	if (kind === "gateway") {
		const gateway = client;
		return {
			query,
			batch: gateway.batch.bind(gateway),
			pipeline: gateway.pipeline.bind(gateway)
		};
	}
	const neon = client;
	return {
		query,
		batch: neon.transaction.bind(neon),
		pipeline: neon.parallel.bind(neon)
	};
};
const READY = { state: "ready" };
/** Creates the service over a client. `kind` says which one it is. */
const fromClient = (kind, client, options = {}) => {
	const backend = backendOf(kind, client);
	const driver = kind === "gateway" ? "drizzle-postgres-http" : "drizzle-postgres-neon-http";
	const attributes = {
		...options.spanAttributes,
		"db.system.name": "postgresql",
		"server.address": options.host,
		driver
	};
	const traced = (operation, text, f) => Effect.withSpan(Effect.tryPromise({
		try: f,
		catch: (e) => toSqlError(e, operation, READY)
	}), `sql.${operation}`, {
		kind: "client",
		attributes: {
			...attributes,
			"db.operation.name": operation,
			"db.query.text": text
		}
	});
	const texts = (queries) => queries.map((q) => q.sql).join(";\n");
	const query = ((sql, params = [], options = {}) => traced("query", sql, (signal) => backend.query(sql, params, {
		...options,
		signal
	})));
	const batch = (queries, options = {}) => traced("batch", texts(queries), (signal) => backend.batch([...queries], {
		...options,
		signal
	}));
	const pipeline = (queries) => Effect.map(traced("pipeline", texts(queries), (signal) => backend.pipeline([...queries], { signal })), (outcomes) => outcomes.map((o) => o.status === "fulfilled" ? Result.succeed(o.value) : Result.fail(toSqlError(o.reason, "pipeline", READY))));
	return {
		[TypeId]: TypeId,
		kind,
		client,
		query,
		batch,
		pipeline
	};
};
/** A layer over a client that the caller created. */
const layerFromClient = (kind, client, options) => Layer.succeed(DrizzlePostgresHttpClient, fromClient(kind, client, options));
//#endregion
export { DrizzlePostgresHttpClient, TypeId, fromClient, layerFromClient };
