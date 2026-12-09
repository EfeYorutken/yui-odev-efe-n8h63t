import { addBrand } from "./brand.js";
import { resolveUrl } from "./url.js";
import { Cursor } from "./cursor.js";
import { behindPoolerOf, createDecodeState, createPooledConnection, isUntrustedCertificate, pipelineDepthOf, prepareOf } from "./connection.js";
import { replicate } from "./cdc.js";
import { installVercelCompat } from "./compat/vercel.js";
import { AsyncLocalStorage } from "node:async_hooks";
//#region src/pool.ts
const abortReason = (signal) => signal.reason ?? Object.assign(/* @__PURE__ */ new Error("query aborted"), { name: "AbortError" });
const FATAL_CODES = /* @__PURE__ */ new Set([
	"28P01",
	"28000",
	"3D000",
	"08004"
]);
const DISABLED_ENDPOINT = /endpoint (?:is|has been) disabled|disabled endpoint|quota (?:exceeded|exhausted)|exceeded .*quota/i;
function classify(err) {
	const e = err;
	const code = e?.code;
	if (code !== void 0 && FATAL_CODES.has(code)) return "fatal";
	if (err?.fatal === true) return "fatal";
	if (isUntrustedCertificate(err)) return "fatal";
	if (typeof e?.message === "string" && DISABLED_ENDPOINT.test(e.message)) return "fatal";
	return "unavailable";
}
const TX_GUARD_MSG = "@drizzle/postgres: this pool was used INSIDE its own transaction() callback. That checks out a second connection, so the query would run outside the transaction — blind to its uncommitted rows, and untouched by its rollback — and deadlocks the pool once every connection is held. Use the handle the callback is given: pool.transaction(async (tx) => { await tx.query(...) }). Naming that parameter `pool` shadows the outer one and makes the mistake unwriteable. If you really do want a separate connection here, wrap it in pool.outsideTransaction(() => ...). Disable this check with { txGuard: false }.";
var Pool = class {
	cfg;
	decode;
	max;
	idle = [];
	all = /* @__PURE__ */ new Set();
	out = /* @__PURE__ */ new Set();
	waiters = [];
	shareQueries;
	opening = 0;
	sharedWaiters = [];
	closed = false;
	idleMs;
	idleTimers = /* @__PURE__ */ new Map();
	notifyRelease;
	rcEnabled;
	base;
	maxBackoff;
	acquireTimeout;
	down = false;
	broken = null;
	recovered = [];
	probeTimer;
	probeWake;
	lastDownError = null;
	lastProbeError = null;
	probeConnectMs;
	acquireMs;
	guardTx;
	als;
	constructor(config = {}) {
		const cfg = resolveUrl(typeof config === "string" ? { url: config } : config);
		this.cfg = cfg;
		this.max = cfg.max ?? 10;
		const rc = cfg.reconnect;
		this.rcEnabled = rc !== false;
		const o = rc && typeof rc === "object" ? rc : {};
		this.base = o.baseMs ?? 50;
		this.maxBackoff = o.maxMs ?? 2e3;
		this.acquireTimeout = o.acquireTimeoutMs ?? 3e4;
		const halfWindow = this.acquireTimeout > 0 ? Math.floor(this.acquireTimeout / 2) : 5e3;
		this.probeConnectMs = Math.max(1, Math.min(cfg.connectTimeout ?? 3e4, o.probeConnectTimeoutMs ?? Math.min(5e3, halfWindow)));
		this.acquireMs = cfg.acquireTimeoutMillis ?? 3e4;
		this.guardTx = cfg.txGuard !== false;
		this.idleMs = cfg.idleTimeoutMillis ?? 0;
		this.notifyRelease = installVercelCompat(this, this.idleMs);
		this.shareQueries = pipelineDepthOf(cfg) > 1;
		this.behindPooler = behindPoolerOf(cfg);
		this.prepare = prepareOf(cfg);
	}
	/** Whether this pool's connections go through a transaction-mode pooler (PgBouncer, Supavisor, a Neon
	*  `-pooler` host): detected from the host and port, or stated by the `pooler` option or a `?pooler=` /
	*  `?pgbouncer=` URL flag (ADR 0019). Not to be confused with a pooled connection, which is any
	*  connection this pool opened. */
	behindPooler;
	/** Whether queries may use server-side named statements: the `prepare` option, else off behind a pooler.
	*  A `{ name }` on a query is dropped when this is false. */
	prepare;
	get size() {
		return this.all.size;
	}
	get idleCount() {
		return this.idle.length;
	}
	get waiting() {
		return this.waiters.length + this.sharedWaiters.length;
	}
	get isDown() {
		return this.down;
	}
	/** Why the pool is currently `down` (or last was): the newest probe failure, else the error that
	*  tripped the breaker. `null` when healthy. The same error rides as `cause` on a recovery timeout. */
	get lastError() {
		return this.broken ?? this.lastProbeError ?? this.lastDownError;
	}
	armIdleTimer(conn) {
		if (this.idleMs <= 0) return;
		this.clearIdleTimer(conn);
		this.idleTimers.set(conn, setTimeout(() => {
			this.idleTimers.delete(conn);
			const i = this.idle.indexOf(conn);
			if (i < 0) return;
			this.idle.splice(i, 1);
			this.all.delete(conn);
			conn.end();
		}, this.idleMs));
	}
	clearIdleTimer(conn) {
		const t = this.idleTimers.get(conn);
		if (t) {
			clearTimeout(t);
			this.idleTimers.delete(conn);
		}
	}
	/** Run `fn` with the txGuard lifted — for the rare deliberate "I want a SEPARATE connection here, one
	*  that outlives this transaction's rollback" (an audit row that must survive). Uses run(), never
	*  enterWith()/disable(), which Workers' AsyncLocalStorage omits. */
	outsideTransaction(fn) {
		if (!this.als) return Promise.resolve(fn());
		return this.als.run({ active: false }, async () => await fn());
	}
	/** Start a managed CDC session, the same as {@link replicate}. The replication connection uses the
	*  connection settings of this pool, so `options` has no `url`. The session does not use a pool
	*  connection, and `end()` does not stop it. */
	replicate(options) {
		return replicate({
			...options,
			url: this.cfg
		});
	}
	async acquire() {
		if (this.closed) throw new Error("pool is closed");
		if (this.als?.getStore()?.active) throw new Error(TX_GUARD_MSG);
		if (this.broken) throw this.broken;
		if (this.down && this.rcEnabled) await this.waitForRecovery();
		while (this.idle.length) {
			const i = this.shareQueries ? this.checkoutIndex() : this.idle.length - 1;
			if (i < 0) break;
			const c = this.idle[i];
			this.idle.splice(i, 1);
			this.clearIdleTimer(c);
			if (c.state === "closed") {
				this.all.delete(c);
				continue;
			}
			this.out.add(c);
			return c;
		}
		if (this.all.size < this.max) try {
			const c = await this.open();
			this.out.add(c);
			return c;
		} catch (e) {
			if (!this.rcEnabled) throw e;
			this.trip(e);
			if (this.broken) throw this.broken;
			return this.acquire();
		}
		return this.waitForFree();
	}
	checkoutIndex() {
		let best = -1, load = Infinity;
		for (let i = this.idle.length - 1; i >= 0; i--) {
			const c = this.idle[i];
			if (c.state === "closed") return i;
			const l = c._load;
			if (l === 0) return i;
			if (l < load) {
				best = i;
				load = l;
			}
		}
		return this.all.size < this.max ? -1 : best;
	}
	waitForFree() {
		return new Promise((resolve, reject) => {
			if (this.acquireMs <= 0) {
				this.waiters.push({
					resolve,
					reject
				});
				return;
			}
			const w = {
				resolve: (c) => {
					clearTimeout(to);
					resolve(c);
				},
				reject: (e) => {
					clearTimeout(to);
					reject(e);
				}
			};
			const to = setTimeout(() => {
				const i = this.waiters.indexOf(w);
				if (i >= 0) this.waiters.splice(i, 1);
				reject(/* @__PURE__ */ new Error(`@drizzle/postgres: pool acquire timed out after ${this.acquireMs}ms — all ${this.max} connection(s) are checked out.${this.stuckHint()}`));
			}, this.acquireMs);
			to.unref?.();
			this.waiters.push(w);
		});
	}
	stuckHint() {
		if (!this.out.size) return "";
		for (const c of this.out) {
			if (!c.inTransaction) return "";
			const s = c.stats;
			if (s.inflight || s.queued) return "";
		}
		return " Every one of them is sitting IDLE inside an open transaction, so none will be released: a common cause is using the pool inside a transaction() callback (which needs a second connection while the first is still held) — use the `tx` handle passed to the callback instead.";
	}
	async open(connectTimeout) {
		let conn;
		try {
			this.decode ??= createDecodeState(this.cfg);
			conn = createPooledConnection({
				...this.cfg,
				reconnect: false,
				...connectTimeout === void 0 ? {} : { connectTimeout }
			}, this.decode);
		} catch (e) {
			throw Object.assign(e, { fatal: true });
		}
		this.all.add(conn);
		try {
			await conn.connect();
		} catch (e) {
			this.all.delete(conn);
			throw e;
		}
		return conn;
	}
	trip(err) {
		if (classify(err) === "fatal") {
			this.broken = err;
			this.settleBreaker();
			return;
		}
		if (this.down || this.closed) return;
		this.lastDownError = err;
		this.lastProbeError = null;
		this.down = true;
		this.startProbe();
		for (const w of this.sharedWaiters.splice(0)) w.retry();
	}
	startProbe() {
		(async () => {
			for (let attempt = 0; this.down && !this.closed; attempt++) {
				const backoff = Math.min(this.maxBackoff, this.base * 2 ** attempt);
				await this.probeNap(backoff * (.5 + Math.random() * .5));
				if (!this.down || this.closed) return;
				try {
					const c = await this.open(this.probeConnectMs);
					this.idle.push(c);
					this.armIdleTimer(c);
					this.lastProbeError = null;
					this.settleBreaker();
					return;
				} catch (e) {
					this.lastProbeError = e;
					if (classify(e) === "fatal") {
						this.broken = e;
						this.settleBreaker();
						return;
					}
				}
			}
		})();
	}
	probeNap(ms) {
		return new Promise((r) => {
			const wake = () => {
				this.probeTimer = void 0;
				this.probeWake = void 0;
				r();
			};
			this.probeWake = wake;
			this.probeTimer = setTimeout(wake, ms);
		});
	}
	cancelProbeNap() {
		if (this.probeTimer !== void 0) clearTimeout(this.probeTimer);
		this.probeWake?.();
	}
	settleBreaker() {
		this.down = false;
		this.cancelProbeNap();
		for (const w of this.recovered.splice(0)) w();
		if (this.sharedWaiters.length) this.flushShared();
	}
	waitForRecovery() {
		const timedOut = /* @__PURE__ */ new Error(`pool acquire timed out after ${this.acquireTimeout}ms waiting for the database to recover`);
		return new Promise((resolve, reject) => {
			let done = false;
			const to = setTimeout(() => {
				if (done) return;
				done = true;
				const i = this.recovered.indexOf(onRecover);
				if (i >= 0) this.recovered.splice(i, 1);
				const cause = this.lastProbeError ?? this.lastDownError;
				if (cause) {
					timedOut.cause = cause;
					timedOut.message += ` (last error: ${cause.message})`;
				}
				reject(timedOut);
			}, this.acquireTimeout);
			const onRecover = () => {
				if (done) return;
				done = true;
				clearTimeout(to);
				if (this.closed) reject(/* @__PURE__ */ new Error("pool is closed"));
				else if (this.broken) reject(this.broken);
				else resolve();
			};
			this.recovered.push(onRecover);
		});
	}
	release(conn) {
		if (!this.out.has(conn)) return;
		this.out.delete(conn);
		this.notifyRelease();
		const settled = conn.cancelSettled;
		if (settled) {
			settled.then(() => this.reclaim(conn));
			return;
		}
		this.reclaim(conn);
	}
	reclaim(conn) {
		if (conn.state === "closed") {
			this.all.delete(conn);
			this.refill();
			return;
		}
		if (this.closed) {
			this.all.delete(conn);
			conn.end();
			return;
		}
		if (conn.inTransaction) {
			conn.query("ROLLBACK").then(() => this.checkin(conn)).catch(() => {
				this.all.delete(conn);
				conn.end();
				this.refill();
			});
			return;
		}
		this.checkin(conn);
	}
	checkin(conn) {
		if (this.down) {
			this.idle.push(conn);
			this.armIdleTimer(conn);
			this.settleBreaker();
			return;
		}
		const w = this.waiters.shift();
		if (w) {
			this.out.add(conn);
			w.resolve(conn);
		} else {
			this.idle.push(conn);
			this.armIdleTimer(conn);
			if (this.sharedWaiters.length) this.flushShared();
		}
	}
	refill() {
		if (this.down || this.closed) return;
		if (this.sharedWaiters.length) this.flushShared();
		while (this.waiters.length && this.all.size < this.max) {
			const w = this.waiters.shift();
			this.open().then((c) => {
				this.out.add(c);
				w.resolve(c);
			}).catch((e) => {
				if (!this.rcEnabled) return w.reject(e);
				this.waiters.unshift(w);
				this.trip(e);
				if (this.broken) this.failWaiters(this.broken);
			});
		}
	}
	failWaiters(err) {
		for (const w of this.waiters.splice(0)) w.reject(err);
		for (const w of this.sharedWaiters.splice(0)) w.reject(err);
	}
	/** @internal Run one standalone query: shared with other queries when the pool pipelines, else on
	*  a connection checked out for it alone. */
	_run(sql, params, opts, onConnection) {
		if (!this.shareQueries || opts.cancel !== false && (opts.timeout != null || opts.signal !== void 0) || opts.snapshot !== void 0) {
			if (opts.cancel === false) {
				const { cancel: _, ...rest } = opts;
				opts = rest;
			}
			return this.runExclusive(sql, params, opts, onConnection);
		}
		const signal = opts.signal;
		if (signal?.aborted) return Promise.reject(abortReason(signal));
		if (this.closed) return Promise.reject(/* @__PURE__ */ new Error("pool is closed"));
		if (this.als?.getStore()?.active) return Promise.reject(/* @__PURE__ */ new Error(TX_GUARD_MSG));
		if (this.broken) return Promise.reject(this.broken);
		if (this.down && this.rcEnabled) return this.waitForRecovery().then(() => this._run(sql, params, opts, onConnection));
		const c = this.pickShared();
		if (c) return this.runShared(c, sql, params, opts, onConnection);
		return new Promise((resolve, reject) => {
			this.waitShared((conn) => this.runShared(conn, sql, params, opts, onConnection).then(resolve, reject), reject, () => this._run(sql, params, opts, onConnection).then(resolve, reject), signal);
		});
	}
	async runExclusive(sql, params, opts, onConnection) {
		const conn = await this.acquire();
		try {
			onConnection?.(conn);
			return await conn.query(sql, params, opts);
		} finally {
			this.release(conn);
		}
	}
	pickShared() {
		let best = null, load = Infinity;
		for (let i = this.idle.length - 1; i >= 0; i--) {
			const c = this.idle[i];
			if (c.state === "closed") {
				this.idle.splice(i, 1);
				this.clearIdleTimer(c);
				this.all.delete(c);
				continue;
			}
			const l = c._load;
			if (l < load) {
				best = c;
				load = l;
				if (l === 0) break;
			}
		}
		if (load > 0 && this.all.size < this.max && !this.down) this.grow();
		return load > 0 && this.opening > 0 ? null : best;
	}
	grow() {
		this.opening++;
		this.open().then((c) => {
			this.opening--;
			if (this.closed) {
				this.all.delete(c);
				c.end();
				return;
			}
			this.checkin(c);
		}, (e) => {
			this.opening--;
			if (this.closed) return;
			if (this.rcEnabled) {
				this.trip(e);
				if (this.broken) this.failWaiters(this.broken);
			} else if (this.idle.length === 0 && this.opening === 0) for (const w of this.sharedWaiters.splice(0)) w.reject(e);
			else if (this.sharedWaiters.length) this.flushShared();
		});
	}
	runShared(c, sql, params, opts, onConnection) {
		if (this.idleMs > 0) this.clearIdleTimer(c);
		onConnection?.(c);
		const p = c.query(sql, params, opts);
		const after = () => this.afterShared(c);
		p.then(after, after);
		return p;
	}
	afterShared(c) {
		const i = this.idle.indexOf(c);
		if (i < 0) return;
		if (c.state === "closed") {
			this.idle.splice(i, 1);
			this.clearIdleTimer(c);
			this.all.delete(c);
			this.refill();
			return;
		}
		if (c.inTransaction) {
			this.idle.splice(i, 1);
			this.clearIdleTimer(c);
			this.out.add(c);
			this.release(c);
			return;
		}
		if (this.sharedWaiters.length) this.flushShared();
		else if (c._load === 0) {
			this.notifyRelease();
			this.armIdleTimer(c);
		}
	}
	waitShared(run, reject, retry, signal) {
		if (this.acquireMs <= 0 && signal === void 0) {
			this.sharedWaiters.push({
				run,
				reject,
				retry
			});
			return;
		}
		let to;
		const done = () => {
			if (to !== void 0) clearTimeout(to);
			signal?.removeEventListener("abort", onAbort);
		};
		const w = {
			run: (c) => {
				done();
				run(c);
			},
			reject: (e) => {
				done();
				reject(e);
			},
			retry: () => {
				done();
				retry();
			}
		};
		const leave = (e) => {
			const i = this.sharedWaiters.indexOf(w);
			if (i >= 0) this.sharedWaiters.splice(i, 1);
			w.reject(e);
		};
		const onAbort = () => leave(abortReason(signal));
		if (this.acquireMs > 0) {
			to = setTimeout(() => leave(/* @__PURE__ */ new Error(`@drizzle/postgres: pool acquire timed out after ${this.acquireMs}ms — all ${this.max} connection(s) are checked out.${this.stuckHint()}`)), this.acquireMs);
			to.unref?.();
		}
		signal?.addEventListener("abort", onAbort, { once: true });
		this.sharedWaiters.push(w);
	}
	flushShared() {
		if (this.closed) return this.failWaiters(/* @__PURE__ */ new Error("pool is closed"));
		if (this.broken) return this.failWaiters(this.broken);
		if (this.down) return;
		while (this.sharedWaiters.length) {
			const c = this.pickShared();
			if (!c) return;
			this.sharedWaiters.shift().run(c);
		}
	}
	/** Build a LAZY query. It does NOT run until awaited, `.execute()`d, or passed to `pool.batch(...)`.
	*  Awaiting it (or `.execute()`) runs it as a one-shot autocommit query, pipelined with other callers'
	*  queries on the least-loaded connection (see the pipelining note at the top of this file). Its value
	*  is composition: hand un-run queries to `pool.batch`. */
	query(sql, params = [], opts = {}) {
		return new PoolQuery(this, sql, params, opts);
	}
	/** Run a query NOW and return a Promise. The eager sibling of `query()` —
	*  use it for fire-and-forget or when you don't want lazy semantics. `pool.execute(x)` ≡ `pool.query(x).execute()`. */
	execute(sql, params = [], opts = {}) {
		return new PoolQuery(this, sql, params, opts).execute();
	}
	async batch(queries, options) {
		const metrics = options?.metrics;
		const t0 = metrics ? performance.now() : 0;
		const conn = await this.acquire();
		try {
			if (!metrics) return await conn.pipelinedTransaction(options, (c) => queries.map((q, i) => runIndexed(q, c, i)));
			const acquired = performance.now();
			const before = conn._wireCounters;
			const results = await conn.pipelinedTransaction(options, (c) => queries.map((q, i) => runIndexed(q, c, i, metrics)));
			const after = conn._wireCounters;
			results.metrics = batchMetrics(metrics, t0, acquired, performance.now(), results, {
				statements: queries.length + (options.snapshot == null ? 2 : 3),
				writes: after.writes - before.writes,
				roundTrips: after.roundTrips - before.roundTrips,
				backendPid: conn.backendKey?.pid
			});
			return results;
		} finally {
			this.release(conn);
		}
	}
	/** Pipeline a set of queries on ONE connection with NO transaction: sent back-to-back (~1 round trip),
	*  each its OWN autocommit — a failure does NOT roll back the others. Use batch() when you need
	*  all-or-nothing atomicity. Never rejects for a query error: waits for every query and resolves with one
	*  `Promise.allSettled`-style entry per query, in input order — the same shape as `parallel()`.
	*  Pipelines even with `pipeline: false`, which only covers independent queries. Behind a transaction
	*  pooler it sends one query per round trip, since each is its own transaction. */
	async pipeline(queries) {
		const conn = await this.acquire();
		try {
			return await Promise.allSettled(conn._pipelined(() => queries.map((q) => q.runOn(conn))));
		} finally {
			this.release(conn);
		}
	}
	/** Run a set of queries concurrently, FANNED OUT across connections (parallel backends): each takes a
	*  free connection, or opens one while the pool is below max; once every connection is busy they
	*  pipeline on the least-loaded ones. No atomicity, and it NEVER rejects: it waits for every query to settle and
	*  resolves with one `Promise.allSettled`-style entry per query, in input order — `{ status: 'fulfilled',
	*  value }` for a result or `{ status: 'rejected', reason }` for that query's error. */
	parallel(queries) {
		return Promise.allSettled(queries);
	}
	/** Batch-insert via unnest on one checked-out connection — see Connection.bulkInsert. */
	async bulkInsert(...args) {
		const { client, release } = await this.connect();
		try {
			return await client.bulkInsert(...args);
		} finally {
			release();
		}
	}
	/** Bulk-UPDATE by key on one checked-out connection — see Connection.bulkUpdate. */
	async bulkUpdate(...args) {
		const { client, release } = await this.connect();
		try {
			return await client.bulkUpdate(...args);
		} finally {
			release();
		}
	}
	/** COPY FROM STDIN on one checked-out connection — see Connection.copyFrom. */
	async copyFrom(...args) {
		const { client, release } = await this.connect();
		try {
			return await client.copyFrom(...args);
		} finally {
			release();
		}
	}
	/** Bulk-load rows with COPY on one checked-out connection — see Connection.copyMany. */
	async copyMany(...args) {
		const { client, release } = await this.connect();
		try {
			return await client.copyMany(...args);
		} finally {
			release();
		}
	}
	/** Server-side cursor on a DEDICATED pooled connection — created synchronously; the
	*  connection is checked out on the first next() and released when the cursor is drained,
	*  closed, or aborted by its guards. */
	cursor(opts) {
		return new Cursor(async () => {
			const { client, release } = await this.connect();
			return {
				conn: client,
				release
			};
		}, opts);
	}
	/** Check out a dedicated connection (e.g. for a transaction). `release()` is idempotent. */
	async connect() {
		const client = await this.acquire();
		return {
			client,
			release: () => this.release(client)
		};
	}
	begin(a, b) {
		return this.withTx(a, b);
	}
	transaction(a, b) {
		return this.withTx(a, b);
	}
	async withTx(a, b) {
		const conn = await this.acquire();
		const run = () => typeof a === "function" ? conn.begin(a) : conn.begin(a, b);
		if (!this.guardTx) try {
			return await run();
		} finally {
			this.release(conn);
		}
		this.als ??= new AsyncLocalStorage();
		const mark = { active: true };
		try {
			return await this.als.run(mark, run);
		} finally {
			mark.active = false;
			this.release(conn);
		}
	}
	async end() {
		this.closed = true;
		this.cancelProbeNap();
		const err = /* @__PURE__ */ new Error("pool ended");
		this.failWaiters(err);
		for (const w of this.recovered.splice(0)) w();
		for (const t of this.idleTimers.values()) clearTimeout(t);
		this.idleTimers.clear();
		const conns = [...this.all];
		this.all.clear();
		this.idle = [];
		this.out.clear();
		await Promise.all(conns.map((c) => c.end()));
	}
};
addBrand(Pool, "Pool");
function batchMetrics(unit, t0, acquired, end, results, wire) {
	const c = unit === "us" ? (x) => Math.round(x * 1e3) : unit === "ms" ? Math.round : (x) => x;
	const queries = new Array(results.length);
	let parsed = 0, reused = 0, unnamed = 0;
	for (let i = 0; i < results.length; i++) {
		const m = results[i].metrics;
		queries[i] = m;
		if (m.statementName === void 0) unnamed++;
		else if (m.prepared) reused++;
		else parsed++;
	}
	return {
		unit: unit === "us" ? "us" : "ms",
		acquire: c(acquired - t0),
		total: c(end - t0),
		...wire,
		parsed,
		reused,
		unnamed,
		queries
	};
}
function runIndexed(query, conn, index, metrics) {
	return query.runOn(conn, metrics).catch((e) => {
		if (typeof e === "object" && e !== null && e.failedQueryIndex === void 0) e.failedQueryIndex = index;
		throw e;
	});
}
/** A lazy, awaitable query returned by `pool.query(...)`. Nothing runs until you `await` it, call
*  `.execute()`, or pass it to `pool.batch(...)`. Execution is memoized — awaiting more than once runs
*  it once. Standalone (`await` / `.execute()`) it runs on a shared, pipelined connection; `pool.batch(...)` runs
*  it on a shared connection via `runOn` so a set pipelines on one connection, BEGIN and COMMIT included. */
var PoolQuery = class {
	pool;
	sql;
	params;
	opts;
	promise;
	constructor(pool, sql, params, opts) {
		this.pool = pool;
		this.sql = sql;
		this.params = params;
		this.opts = opts;
	}
	/** Inspect WITHOUT executing: the statement exactly as it will be sent (side-effect-free — the
	*  query stays lazy). Preview a set with `queries.map(q => q.toSQL())`; note pool.batch()
	*  additionally wraps the set in BEGIN … COMMIT on one connection. */
	toSQL() {
		return {
			sql: this.sql,
			params: this.params,
			options: this.opts
		};
	}
	/** Run now, returning the Promise. Idempotent — the same Promise every call. */
	execute() {
		return this.promise ??= this.pool._run(this.sql, this.params, this.opts);
	}
	/** Run on an ALREADY checked-out connection (pool.batch uses this to pipeline a set on one connection).
	*  Enqueues synchronously — pool.batch relies on that to keep the set contiguous between BEGIN and COMMIT. */
	runOn(conn, metrics) {
		const opts = metrics && !this.opts.metrics ? {
			...this.opts,
			metrics
		} : this.opts;
		return this.promise ??= conn.query(this.sql, this.params, opts);
	}
	then(onF, onR) {
		return this.execute().then(onF, onR);
	}
	catch(onR) {
		return this.execute().catch(onR);
	}
	finally(fn) {
		return this.execute().finally(fn);
	}
};
addBrand(PoolQuery, "PoolQuery");
//#endregion
export { Pool, PoolQuery };
