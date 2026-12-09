import { addBrand, isBrand } from "../brand.js";
import { PgError } from "../errors.js";
import { bulkIsChunked, inTransactionLevel, transactionLevel } from "../connection.js";
import { metricAttributes } from "../plugin.js";
import { PostgresJson, makeCompiler, toSqlError } from "./shared.js";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Reactivity from "effect/reactivity/Reactivity";
import * as Client from "effect/sql/SqlClient";
import * as Statement from "effect/sql/Statement";
import * as Stream from "effect/Stream";
import { SqlError } from "effect/sql/SqlError";
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Queue from "effect/Queue";
//#region src/effect/DrizzlePostgresClient.ts
const TypeId = "~@drizzle/postgres/DrizzlePostgresClient";
/** `true` while an Effect runs inside `batch` or `pipeline`. The statements there share one connection and
*  reach it in the order that they are sent. Code that runs before a statement must not wait for async work,
*  or the statement can reach the connection after a statement that started later. */
const Pipelined = Context.Reference("@drizzle/postgres/DrizzlePostgresClient/Pipelined", { defaultValue: () => false });
/** Input that a bulk call rejects before the server sees it: empty columns, a `by` column that is not in
*  `columns`, a value that can't be encoded as its column's type, or `atomic: false` inside a transaction. */
var BulkInputError = class extends Data.TaggedError("BulkInputError") {};
/** A failed chunk of a bulk call with `atomic: false` whose rows went out in more than one chunk. The chunks
*  before it committed on their own: `committedRows` of the input rows stay written. */
var BulkPartialError = class extends Data.TaggedError("BulkPartialError") {};
addBrand(BulkInputError, "BulkInputError");
addBrand(BulkPartialError, "BulkPartialError");
const DrizzlePostgresClient = Context.Service("@drizzle/postgres/DrizzlePostgresClient");
let clientIdCounter = 0;
/** Creates a client over the pool that `acquire` yields, as `PgClient.fromPool` does. `acquire` runs in
*  the client's scope, so `Effect.acquireRelease` ties the pool's lifetime to it, and `Effect.succeed`
*  passes a pool that the caller owns and keeps open. */
const fromPool = Effect.fnUntraced(function* (options) {
	const { acquire: acquirePool, ...config } = options;
	const pool = yield* acquirePool;
	const target = yield* Effect.tryPromise({
		try: () => pool.acquire().then((conn) => {
			pool.release(conn);
			return {
				host: conn.cfg.path ?? conn.cfg.host,
				port: conn.cfg.port,
				database: conn.cfg.database
			};
		}),
		catch: (e) => toSqlError(e, "connect")
	});
	const compiler = makeCompiler(config.transformQueryNames, config.transformJson);
	const transformRows = config.transformResultNames ? Statement.defaultTransforms(config.transformResultNames, config.transformJson).array : void 0;
	const poolConnection = Effect.uninterruptibleMask((restore) => {
		let acquired;
		return restore(acquire(pool, (conn) => {
			acquired = conn;
		})).pipe(Effect.onInterrupt(() => Effect.sync(() => {
			if (acquired) pool.release(acquired);
		})), Effect.tap((conn) => Effect.addFinalizer(() => Effect.sync(() => pool.release(conn)))));
	});
	const pipelineConnection = Context.Service(`@drizzle/postgres/DrizzlePostgresClient/Pipeline/${clientIdCounter++}`);
	const transactionLevelService = Context.Service(`@drizzle/postgres/DrizzlePostgresClient/TransactionLevel/${clientIdCounter++}`);
	const metrics = config.metrics === true;
	const toTarget = (conn) => new TargetConnection(conn, metrics);
	const poolTarget = new TargetConnection(pool, metrics);
	const acquirer = Effect.flatMap(Effect.serviceOption(pipelineConnection), (pinned) => Effect.map(Option.isSome(pinned) ? Effect.succeed(pinned.value) : poolConnection, toTarget));
	const borrower = (f) => Effect.withFiber((fiber) => {
		const pinned = Context.getOrUndefined(fiber.context, pipelineConnection);
		return f(pinned === void 0 ? poolTarget : toTarget(pinned));
	});
	const spanAttributes = [
		...config.spanAttributes ? Object.entries(config.spanAttributes) : [],
		["db.system.name", "postgresql"],
		["db.namespace", target.database],
		["server.address", target.host],
		["server.port", target.port],
		["driver", "drizzle-postgres"]
	];
	const client = yield* Client.make({
		acquirer,
		borrower,
		transactionAcquirer: Effect.map(poolConnection, toTarget),
		compiler,
		spanAttributes,
		transformRows,
		driver: "drizzle-postgres"
	});
	const transactionService = client.transactionService;
	const targetOf = (context) => {
		const tx = Context.getOrUndefined(context, transactionService);
		if (tx !== void 0) return tx[0].target;
		return Context.getOrUndefined(context, pipelineConnection) ?? pool;
	};
	const scopedConnection = Effect.flatMap(Effect.serviceOption(transactionService), (tx) => Effect.map(Option.isSome(tx) ? Effect.succeed(tx.value[0]) : acquirer, (sqlConnection) => sqlConnection.target));
	const spanName = Statement.spanName(spanAttributes);
	const baseAttributes = Object.fromEntries(spanAttributes);
	const spanOptions = (operation, text) => ({
		kind: "client",
		captureStackTrace: false,
		attributes: {
			...baseAttributes,
			"db.operation.name": operation,
			"db.query.text": text
		}
	});
	const traced = (operation, text, effect) => Effect.withFiber((fiber) => fiber.cache.tracerEnabled && fiber.cache.tracer !== void 0 ? Effect.withSpan(effect, spanName, spanOptions(operation, text)) : effect);
	const query = ((sql, params = [], options = {}) => traced("query", sql, Effect.withFiber((fiber) => {
		const target = targetOf(fiber.context);
		return run(target, "query", metrics, () => queryOn(target, sql, params, withMetrics(options, metrics)));
	})));
	const withTransaction = (self, options) => Effect.withFiber((fiber) => {
		const outer = Context.getOrUndefined(fiber.context, transactionService);
		const outerConnection = outer === void 0 ? void 0 : outer[0].target;
		const depth = outer === void 0 ? 0 : outer[1] + 1;
		const outerLevel = Context.getOrUndefined(fiber.context, transactionLevelService);
		const context = fiber.context;
		return Effect.callback((resume, signal) => {
			let exit;
			const body = (conn) => {
				const level = transactionLevel();
				const inner = Context.add(context, transactionService, [toTarget(conn), depth]);
				return pool.outsideTransaction(() => Effect.runPromiseExitWith(level === void 0 ? inner : Context.add(inner, transactionLevelService, level))(self, { signal })).then((result) => {
					exit = result;
					if (Exit.isFailure(result)) throw ROLLBACK;
				});
			};
			const nested = (conn) => options === void 0 ? conn.transaction(body) : conn.transaction(options, body);
			const settled = (outerConnection !== void 0 ? outerLevel === void 0 ? nested(outerConnection) : inTransactionLevel(outerLevel, () => nested(outerConnection)) : options === void 0 ? pool.transaction(body) : pool.transaction(options, body)).then(() => resume(exit), (e) => resume(e === ROLLBACK && exit !== void 0 ? exit : Effect.fail(toSqlError(e, "transaction", outerConnection ?? POOLED))));
			return Effect.promise(() => settled);
		});
	});
	const bulk = (operation, table, columns, rows, options, send) => {
		const { onProgress, ...driverOptions } = options;
		const atomic = driverOptions.atomic !== false;
		const chunked = bulkIsChunked(operation, Object.keys(columns), rows, driverOptions.chunk);
		const call = withProgress(onProgress, (report) => Effect.withFiber((fiber) => {
			const target = targetOf(fiber.context);
			const options = withMetrics(report === void 0 ? driverOptions : {
				...driverOptions,
				onProgress: report
			}, metrics);
			const effect = Effect.tryPromise({
				try: () => send(target, options),
				catch: (e) => toBulkError(e, operation, stateOf(target), !atomic && chunked)
			});
			return metrics ? annotateMetrics(effect) : effect;
		}));
		return traced(operation, table, Effect.flatMap(Effect.serviceOption(transactionService), (tx) => {
			if (Option.isNone(tx) || atomic || !chunked) return call;
			return Effect.fail(new BulkInputError({
				operation,
				message: `${operation}: atomic: false inside a transaction has no effect, because its chunks can't commit on their own. Leave atomic on, or run the call outside the transaction.`
			}));
		}));
	};
	const bulkInsert = (table, columns, rows, options = {}) => bulk("bulkInsert", table, columns, rows, options, (conn, o) => conn.bulkInsert(table, columns, rows, o));
	const bulkUpdate = (table, columns, rows, options) => bulk("bulkUpdate", table, columns, rows, options, (conn, o) => conn.bulkUpdate(table, columns, rows, o));
	const copyMany = (table, columns, rows, options = {}) => bulk("copyMany", table, columns, rows, options, (conn, o) => conn.copyMany(table, columns, rows, o));
	const copyFrom = (sql, source) => traced("copyFrom", sql, Effect.flatMap(Effect.context(), (context) => {
		let sourceFailure;
		const inner = Stream.toAsyncIterableWith(Stream.mapError(source, (e) => new SourceFailure(e)), context);
		const payload = (signal) => ({ [Symbol.asyncIterator]: () => {
			const it = inner[Symbol.asyncIterator]();
			return {
				next: () => new Promise((resolve, reject) => {
					if (signal.aborted) return reject(signal.reason);
					const onAbort = () => reject(signal.reason);
					signal.addEventListener("abort", onAbort, { once: true });
					it.next().then((result) => {
						signal.removeEventListener("abort", onAbort);
						resolve(result);
					}, (e) => {
						signal.removeEventListener("abort", onAbort);
						sourceFailure = { error: e };
						reject(e);
					});
				}),
				return: () => it.return()
			};
		} });
		return Effect.withFiber((fiber) => {
			const target = targetOf(fiber.context);
			const effect = Effect.tryPromise({
				try: (signal) => target.copyFrom(sql, payload(signal), withMetrics({}, metrics)),
				catch: (e) => sourceFailure ? sourceFailure.error : toSqlError(e, "copyFrom", stateOf(target))
			});
			return (metrics ? annotateMetrics(effect) : effect).pipe(Effect.catch((e) => e instanceof SourceFailure ? Effect.fail(e.error) : e instanceof SqlError ? Effect.fail(e) : Effect.die(e)));
		});
	}));
	const copyTo = (sql, options = {}) => Stream.unwrap(Effect.map(scopedConnection, (conn) => Stream.fromAsyncIterable({ [Symbol.asyncIterator]: () => conn.copyTo(sql, options) }, (e) => toSqlError(e, "copyTo", conn)))).pipe(Stream.withSpan(spanName, spanOptions("copyTo", sql)));
	const cursor = (options) => Stream.unwrap(Effect.sync(() => {
		const serverCursor = pool.cursor(options);
		const batches = { [Symbol.asyncIterator]: () => ({
			next: async () => {
				const rows = await serverCursor.next();
				return rows === null ? {
					done: true,
					value: void 0
				} : {
					done: false,
					value: rows
				};
			},
			return: async () => {
				await serverCursor.close();
				return {
					done: true,
					value: void 0
				};
			}
		}) };
		return Stream.fromAsyncIterable(batches, (e) => toSqlError(e, "cursor", POOLED));
	})).pipe(Stream.withSpan(spanName, spanOptions("cursor", options.sql)));
	const all = (effects) => Effect.provideService(Effect.all(effects, { concurrency: "unbounded" }), Pipelined, true);
	const batch = (effects) => withTransaction(all(effects));
	const allSettled = (effects) => Effect.flatMap(Effect.provideService(Effect.all(Array.from(effects, (effect) => Effect.exit(effect)), { concurrency: "unbounded" }), Pipelined, true), (exits) => Effect.all(exits));
	const pipeline = (effects) => Effect.flatMap(Effect.serviceOption(client.transactionService), (tx) => Option.isSome(tx) ? allSettled(effects) : Effect.scoped(Effect.flatMap(poolConnection, (conn) => Effect.provideService(allSettled(effects), pipelineConnection, conn))));
	return Object.assign(client, {
		[TypeId]: TypeId,
		config,
		pool,
		json: (value) => Statement.fragment([PostgresJson(value)]),
		withTransaction,
		query,
		batch,
		pipeline,
		bulkInsert,
		bulkUpdate,
		copyMany,
		copyFrom,
		copyTo,
		cursor
	});
});
const acquire = (pool, onAcquired) => Effect.callback((resume, signal) => {
	pool.acquire().then((conn) => {
		if (signal.aborted) return pool.release(conn);
		onAcquired(conn);
		resume(Effect.succeed(conn));
	}, (e) => {
		if (!signal.aborted) resume(Effect.fail(toSqlError(e, "acquire")));
	});
});
/** What a pool query's error is checked against: whether the pool's connection was lost shows in the error itself,
*  which the driver marks. */
const POOLED = { state: "ready" };
const isPool = (target) => isBrand(target, "Pool");
const stateOf = (target) => isPool(target) ? POOLED : target;
/** Thrown out of a transaction's callback when its Effect failed, so the driver rolls the transaction back. */
const ROLLBACK = Symbol("rollback");
/** `options` with `metrics` on when the client collects them, else as they are. */
const withMetrics = (options, metrics) => metrics ? {
	metrics: true,
	...options
} : options;
/** `query` on the pool or a connection, the call drizzle-orm's async session makes. */
const queryOn = (target, sql, params, options) => target.query(sql, params, options);
/** One driver call as an Effect. It takes no AbortSignal: an interrupt doesn't cancel the call, which runs to the
*  end, and its result is dropped. */
const run = (target, operation, metrics, f) => {
	const effect = Effect.tryPromise({
		try: () => f(),
		catch: (e) => toSqlError(e, operation, stateOf(target))
	});
	return metrics ? annotateMetrics(effect) : effect;
};
/** Effect's SqlConnection over the pool or one of its connections: every statement is the `query` call that
*  drizzle-orm's async session makes on it. */
var TargetConnection = class {
	target;
	metrics;
	constructor(target, metrics = false) {
		this.target = target;
		this.metrics = metrics;
	}
	result(operation, sql, params, mode) {
		return run(this.target, operation, this.metrics, () => queryOn(this.target, sql, params, withMetrics({ mode }, this.metrics)));
	}
	execute(sql, params, transformRows) {
		const rows = Effect.map(this.result("execute", sql, params, "object"), (r) => r.rows);
		return transformRows ? Effect.map(rows, transformRows) : rows;
	}
	executeUnprepared(sql, params, transformRows) {
		return this.execute(sql, params, transformRows);
	}
	executeValues(sql, params) {
		return Effect.map(this.result("execute", sql, params, "array"), (r) => r.rows);
	}
	executeValuesUnprepared(sql, params) {
		return this.executeValues(sql, params);
	}
	executeRaw(sql, params) {
		return this.result("executeRaw", sql, params, "object");
	}
	executeStream(sql, params, transformRows) {
		const target = this.target;
		const streamOn = (conn) => Stream.fromAsyncIterable({ [Symbol.asyncIterator]: () => conn.stream(sql, params, { mode: "object" }) }, (e) => toSqlError(e, "executeStream", conn));
		const rows = isPool(target) ? Stream.unwrap(Effect.map(Effect.acquireRelease(acquire(target, () => {}), (conn) => Effect.sync(() => target.release(conn))), streamOn)) : streamOn(target);
		return transformRows ? Stream.mapArray(rows, (chunk) => {
			const renamed = transformRows(chunk);
			return Arr.isReadonlyArrayNonEmpty(renamed) ? renamed : chunk;
		}) : rows;
	}
};
addBrand(TargetConnection, "TargetConnection");
const annotateMetrics = (effect) => Effect.tap(effect, (result) => "metrics" in result && result.metrics ? Effect.annotateCurrentSpan(metricAttributes(result.metrics)) : Effect.void);
/** Runs `run` with a progress callback that queues each report for `onProgress`. The reports run one at a time, in
*  order, in this fiber's context, and the result waits for the last one, also when the call fails. */
const withProgress = (onProgress, run) => onProgress === void 0 ? run(void 0) : Effect.gen(function* () {
	const reports = yield* Queue.unbounded();
	const consumer = yield* Effect.forkChild(Stream.runForEach(Stream.fromQueue(reports), onProgress));
	const exit = yield* Effect.exit(run((progress) => void Queue.offerUnsafe(reports, progress)));
	yield* Queue.end(reports);
	yield* Fiber.join(consumer);
	return yield* exit;
});
/** A driver error that is no PgError and leaves the connection usable came from the input. With `atomic: false` and
*  more than one chunk, the driver reports how many rows the chunks before the failed one committed. */
const toBulkError = (cause, operation, conn, partial) => {
	const sqlError = toSqlError(cause, operation, conn);
	const error = !(cause instanceof PgError) && sqlError.reason._tag === "UnknownError" ? new BulkInputError({
		operation,
		message: sqlError.reason.message,
		cause
	}) : sqlError;
	if (!partial) return error;
	const counted = cause;
	const committedRows = counted.insertedRows ?? counted.updatedRows ?? 0;
	return new BulkPartialError({
		operation,
		message: `${operation}: ${committedRows} rows committed before a chunk failed: ${error.message}`,
		committedRows,
		error
	});
};
var SourceFailure = class {
	error;
	constructor(error) {
		this.error = error;
	}
};
addBrand(SourceFailure, "SourceFailure");
/** Maps a Drizzle Postgres failure to a SqlError. A failure that leaves the connection closed, or that the driver
*  marks as one that lost its connection, is a ConnectionError. */
const layerFrom = (build) => Layer.effectContext(Effect.map(build, (client) => {
	const context = Context.make(DrizzlePostgresClient, client).pipe(Context.add(Client.SqlClient, client));
	return client.config.metrics ? Context.add(context, Statement.SpanPropagationEnabled, true) : context;
})).pipe(Layer.provide(Reactivity.layer));
/** A layer over a pool that the caller owns. Closing the layer's scope leaves the pool open. */
const layerFromPool = (pool, options) => layerFrom(fromPool({
	...options,
	acquire: Effect.succeed(pool)
}));
//#endregion
export { BulkInputError, BulkPartialError, DrizzlePostgresClient, Pipelined, TypeId, fromPool, layerFrom, layerFromPool, makeCompiler, toSqlError };
