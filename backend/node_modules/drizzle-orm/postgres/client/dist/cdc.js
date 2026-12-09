import { addBrand } from "./brand.js";
import { PgError } from "./errors.js";
import { InvalidReplicationShape, InvalidSlotName, PublicationEmpty, PublicationMissing, batchTransactions, replication } from "./replication.js";
import { randomBytes } from "node:crypto";
//#region src/cdc.ts
/** A durable-slot health check failed on connect — see {@link ReplicateOptions.slot}'s `{ name }`
*  form. Fires straight to `onFatalError`, skipping retries: the slot row went missing, its
*  `wal_status` read `'lost'`, `confirmed_flush_lsn` was null, or the server's systemId/timeline
*  changed — none heal with time. Drop the slot and call `replicate()` again, or investigate. */
var SlotInvalidatedError = class extends Error {
	slot;
	cause;
	reason = "slot-invalidated";
	constructor(slot, cause) {
		super(`@drizzle/postgres: replication slot ${JSON.stringify(slot)} is invalidated (${cause}) — drop it and call replicate() again to start over`);
		this.slot = slot;
		this.cause = cause;
	}
};
addBrand(SlotInvalidatedError, "SlotInvalidatedError");
/** `backfillTimeoutMs` elapsed before backfill resolved — no partial backfill is usable, so the
*  session is abandoned straight to `onFatalError`, skipping the retry budget: retrying would
*  rebuild the slot and let the next session's health check silently resume past an unread
*  baseline. */
var BackfillTimeoutError = class extends Error {
	ms;
	reason = "backfill-timeout";
	constructor(ms) {
		super(`@drizzle/postgres: backfill did not resolve within ${ms}ms (backfillTimeoutMs) — the session is abandoned`);
		this.ms = ms;
	}
};
addBrand(BackfillTimeoutError, "BackfillTimeoutError");
/** A durable slot is already held by another connection and `onSlotBusy` is `'error'` (default),
*  or eviction was denied. Names the slot and holding PID, never the URL. */
var SlotBusyError = class extends Error {
	slot;
	pid;
	reason = "slot-busy";
	constructor(slot, pid) {
		super(`@drizzle/postgres: replication slot ${JSON.stringify(slot)} is active for PID ${pid} — pass onSlotBusy: 'evict' to terminate it, or wait for the other consumer to release it`);
		this.slot = slot;
		this.pid = pid;
	}
};
addBrand(SlotBusyError, "SlotBusyError");
/** A durable slot's health check reads `pg_replication_slots.wal_status`, added in PostgreSQL
*  13 — this server lacks it (`42703`). Never heals with time, so it skips the retry loop rather
*  than burning the budget on a bare column-does-not-exist error. `slot: 'temporary'` has no
*  such floor. */
var UnsupportedServerVersionError = class extends Error {
	reason = "unsupported-server-version";
	constructor() {
		super("@drizzle/postgres: durable slots need PostgreSQL 13+ (pg_replication_slots.wal_status is not available on this server) — use slot: 'temporary' instead, or upgrade the server");
	}
};
addBrand(UnsupportedServerVersionError, "UnsupportedServerVersionError");
const deliverWarning = (cb, w) => {
	if (!cb) return;
	try {
		cb(w);
	} catch (e) {
		console.error("@drizzle/postgres: onWarning callback threw", e);
	}
};
const tempSlotName = (prefix) => `${prefix}_${randomBytes(4).toString("hex")}`;
const DURABLE_SLOT_NAME = /^[a-z0-9_]{1,63}$/;
const validateDurableSlotName = (name) => {
	if (!DURABLE_SLOT_NAME.test(name)) throw new InvalidSlotName(name);
};
const TEMP_SLOT_PREFIX = /^[a-z0-9_]{1,54}$/;
function defaultRetryDelayMs(attempt, _err) {
	return attempt >= 10 ? null : Math.min(1e3 * 2 ** (attempt - 1) + Math.random() * 1e3, 3e4);
}
const STOP = /* @__PURE__ */ new Error("@drizzle/postgres: stop requested");
const sleep = (ms, signal) => new Promise((resolve) => {
	if (signal.aborted) {
		resolve();
		return;
	}
	const t = setTimeout(done, ms);
	function done() {
		clearTimeout(t);
		signal.removeEventListener("abort", done);
		resolve();
	}
	signal.addEventListener("abort", done, { once: true });
});
const PERMANENT_SQLSTATES = /* @__PURE__ */ new Set([
	"28P01",
	"28000",
	"3D000",
	"42501"
]);
const PERMANENT_ERRORS = [
	PublicationMissing,
	PublicationEmpty,
	InvalidSlotName,
	InvalidReplicationShape,
	SlotInvalidatedError,
	SlotBusyError,
	UnsupportedServerVersionError,
	BackfillTimeoutError
];
function isPermanentFailure(err) {
	const code = err?.code;
	return code !== void 0 && PERMANENT_SQLSTATES.has(code) || PERMANENT_ERRORS.some((E) => err instanceof E);
}
async function readSlotHealth(conn, name) {
	let r;
	try {
		r = await conn.command(`select active, active_pid, wal_status, confirmed_flush_lsn, restart_lsn from pg_replication_slots where slot_name = '${name}' and slot_type = 'logical'`);
	} catch (e) {
		if (e instanceof PgError && e.code === "42703") throw new UnsupportedServerVersionError();
		throw e;
	}
	if (r.rows.length === 0) return null;
	return Object.fromEntries(r.columns.map((c, i) => [c, r.rows[0][i]]));
}
async function evictAndAwaitClear(conn, name, pid, onWarning, signal) {
	if (!Number.isInteger(pid)) throw new SlotBusyError(name, pid);
	await conn.command(`select pg_terminate_backend(${pid})`);
	const deadline = Date.now() + 3e3;
	while (true) {
		const poll = await conn.command(`select active from pg_replication_slots where slot_name = '${name}'`);
		if (poll.rows.length === 0) throw new SlotInvalidatedError(name, "absent");
		if (poll.rows[0][0] === "f") {
			deliverWarning(onWarning, {
				kind: "slot-evicted",
				slot: name,
				pid,
				message: `@drizzle/postgres: evicted PID ${pid} holding replication slot ${JSON.stringify(name)}`
			});
			return;
		}
		if (Date.now() >= deadline) throw new SlotBusyError(name, pid);
		await sleep(100, signal);
	}
}
async function dropForRecreate(conn, name, signal) {
	const deadline = Date.now() + 3e3;
	while (true) try {
		await conn.dropSlot(name);
		return;
	} catch (e) {
		if (e instanceof PgError && e.code === "42704") return;
		if (!(e instanceof PgError && e.code === "55006")) throw e;
		if (Date.now() >= deadline) throw e;
		await sleep(100, signal);
	}
}
function withDerivedKeepAlive(url, forceKeepAlive) {
	if (!forceKeepAlive) return url;
	return typeof url === "string" ? {
		url,
		keepAlive: true
	} : {
		...url,
		keepAlive: true
	};
}
/** Start a managed CDC session: connect, administer the slot, backfill inside the exported-
*  snapshot window, then stream with ack tied to `onTransaction`'s resolution. Returns the handle
*  SYNCHRONOUSLY — a `stop()` called immediately after `replicate()` wins before the first connect. */
function replicate(opts) {
	if (typeof opts.slot !== "string") {
		if ("name" in opts.slot) validateDurableSlotName(opts.slot.name);
		else if (!TEMP_SLOT_PREFIX.test(opts.slot.prefix)) throw new InvalidSlotName(opts.slot.prefix);
	}
	if (opts.publications.length === 0) throw new PublicationEmpty();
	if (opts.backfillTimeoutMs !== void 0 && !(opts.backfillTimeoutMs > 0)) throw new RangeError(`@drizzle/postgres: backfillTimeoutMs must be a positive number when set (omit it entirely for unbounded) — got ${opts.backfillTimeoutMs}`);
	let stopping = false;
	let handling = false;
	let fatalFired = false;
	let sessions = 0;
	let attempt = 0;
	let repl = null;
	let current = null;
	let pendingAckLsn = null;
	let stopPromise = null;
	let sawSlot = false;
	let lastSystemId = null;
	let lastTimeline = null;
	let derivedKeepAlive = false;
	const { promise: ready, resolve: resolveReady, reject: rejectReady } = Promise.withResolvers();
	ready.catch(() => {});
	const durableName = typeof opts.slot === "string" || !("name" in opts.slot) ? null : opts.slot.name;
	const tempPrefix = typeof opts.slot !== "string" && !("name" in opts.slot) ? opts.slot.prefix : "postgres_cdc";
	const consumerSetKeepAlive = typeof opts.url !== "string" && opts.url.keepAlive !== void 0;
	const controller = new AbortController();
	const effectiveRetryDelayMs = opts.retryDelayMs ?? defaultRetryDelayMs;
	const isRecreatable = (e) => e instanceof SlotInvalidatedError && e.cause !== "system-changed" && opts.onSlotInvalidated === "recreate";
	const onConsumerAbort = () => {
		stop();
	};
	opts.signal?.addEventListener("abort", onConsumerAbort, { once: true });
	if (opts.signal?.aborted) stop();
	function fireFatal(err) {
		if (fatalFired) return;
		fatalFired = true;
		rejectReady(err);
		repl?.end();
		opts.signal?.removeEventListener("abort", onConsumerAbort);
		if (!opts.onFatalError) {
			console.error("@drizzle/postgres: replicate() session ended fatally with no onFatalError callback wired up —", err);
			return;
		}
		try {
			opts.onFatalError(err);
		} catch (e) {
			console.error("@drizzle/postgres: onFatalError callback threw", e);
		}
	}
	async function track(p) {
		current = p;
		try {
			return await p;
		} finally {
			current = null;
		}
	}
	async function run() {
		if (stopping) return;
		while (true) {
			sessions++;
			try {
				repl = await replication(withDerivedKeepAlive(opts.url, derivedKeepAlive));
				if (stopping) throw STOP;
				const raw = (await repl.command("select setting::int from pg_settings where name = 'wal_sender_timeout'")).rows[0]?.[0];
				const walSenderTimeoutMs = raw == null ? null : Number(raw);
				if (stopping) throw STOP;
				if (walSenderTimeoutMs === 0 && !consumerSetKeepAlive && !derivedKeepAlive) {
					repl.end();
					repl = await replication(withDerivedKeepAlive(opts.url, true));
					if (stopping) throw STOP;
				}
				const derivedStatusIntervalMs = walSenderTimeoutMs == null ? void 0 : Math.max(1e4, walSenderTimeoutMs * .75);
				const derivedReceiveTimeoutMs = walSenderTimeoutMs == null || walSenderTimeoutMs === 0 ? void 0 : Math.max(6e4, walSenderTimeoutMs * 2);
				derivedKeepAlive = walSenderTimeoutMs === 0 && !consumerSetKeepAlive;
				if (walSenderTimeoutMs === 0) {
					const message = !consumerSetKeepAlive ? "@drizzle/postgres: the server's wal_sender_timeout is 0 (disabled) — it will never ping this connection, so receiveTimeoutMs is left off and keepAlive is enabled instead" : typeof opts.url !== "string" && opts.url.keepAlive ? "@drizzle/postgres: the server's wal_sender_timeout is 0 (disabled) — it will never ping this connection, so receiveTimeoutMs is left off; keepAlive is already enabled on this connection" : "@drizzle/postgres: the server's wal_sender_timeout is 0 (disabled) — it will never ping this connection, receiveTimeoutMs is left off, and keepAlive is explicitly disabled on this connection: there is no liveness detection at all";
					deliverWarning(opts.onWarning, {
						kind: "wal-sender-timeout-disabled",
						message
					});
				}
				const isDurable = durableName !== null;
				const name = durableName ?? tempSlotName(tempPrefix);
				let resumed = null;
				let recreate = null;
				if (isDurable) try {
					const identity = await repl.identify();
					if (lastSystemId !== null && (identity.systemId !== lastSystemId || identity.timeline !== lastTimeline)) throw new SlotInvalidatedError(name, "system-changed");
					lastSystemId = identity.systemId;
					lastTimeline = identity.timeline;
					if (stopping) throw STOP;
					let evictions = 0;
					while (true) {
						const row = await readSlotHealth(repl, name);
						if (stopping) throw STOP;
						if (!row) {
							if (!sawSlot) break;
							throw new SlotInvalidatedError(name, "absent");
						}
						sawSlot = true;
						if (row.wal_status === "lost") throw new SlotInvalidatedError(name, "wal-lost");
						if (row.confirmed_flush_lsn == null) throw new SlotInvalidatedError(name, "no-confirmed-flush");
						if (row.active === "t" && row.active_pid != null) {
							if (opts.onSlotBusy !== "evict" || ++evictions > 3) throw new SlotBusyError(name, Number(row.active_pid));
							await evictAndAwaitClear(repl, name, Number(row.active_pid), opts.onWarning, controller.signal);
							if (stopping) throw STOP;
							continue;
						}
						resumed = {
							confirmedFlush: row.confirmed_flush_lsn,
							restartLsn: row.restart_lsn
						};
						break;
					}
				} catch (e) {
					if (!isRecreatable(e)) throw e;
					recreate = e;
				}
				if (stopping) throw STOP;
				if (resumed && opts.onResume) {
					if (await track(Promise.resolve(opts.onResume({
						...resumed,
						isReconnect: sessions > 1
					}))) === "recreate") {
						recreate = /* @__PURE__ */ new Error("@drizzle/postgres: onResume returned 'recreate' — dropping the slot and rebuilding from a fresh snapshot");
						resumed = null;
					}
				}
				if (recreate !== null) {
					attempt++;
					const delay = effectiveRetryDelayMs(attempt, recreate);
					if (delay == null) {
						fireFatal(recreate);
						return;
					}
					await sleep(delay, controller.signal);
					if (stopping) throw STOP;
					await dropForRecreate(repl, name, controller.signal);
					if (stopping) throw STOP;
				}
				let slotForStream;
				if (resumed) slotForStream = name;
				else {
					const created = await repl.createSlot(name, {
						temporary: !isDurable,
						snapshot: "export"
					});
					if (isDurable) sawSlot = true;
					slotForStream = created.slot;
					if (stopping) throw STOP;
					const window = new AbortController();
					const onWindowAbort = () => window.abort();
					controller.signal.addEventListener("abort", onWindowAbort, { once: true });
					const deadline = opts.backfillTimeoutMs ? setTimeout(() => {
						const err = new BackfillTimeoutError(opts.backfillTimeoutMs);
						window.abort(err);
						deliverWarning(opts.onWarning, {
							kind: "backfill-timeout",
							ms: err.ms,
							message: err.message
						});
					}, opts.backfillTimeoutMs) : void 0;
					const isReconnect = sessions > 1 || recreate !== null;
					try {
						while (true) try {
							await track(Promise.resolve(opts.backfill?.({
								snapshot: created.snapshot,
								streamStartLsn: created.consistentPoint,
								isReconnect,
								signal: window.signal
							})));
							window.signal.throwIfAborted();
							break;
						} catch (backfillErr) {
							if (window.signal.reason instanceof BackfillTimeoutError) throw window.signal.reason;
							if (stopping) throw STOP;
							attempt++;
							const delay = effectiveRetryDelayMs(attempt, backfillErr);
							if (delay == null) {
								fireFatal(backfillErr);
								return;
							}
							deliverWarning(opts.onWarning, {
								kind: "reconnect-attempt",
								attempt,
								delayMs: delay,
								message: `@drizzle/postgres: backfill threw (${backfillErr.message}) — retrying the same snapshot in place in ${delay}ms (attempt ${attempt})`
							});
							await sleep(delay, controller.signal);
							if (stopping) throw STOP;
						}
					} finally {
						clearTimeout(deadline);
						controller.signal.removeEventListener("abort", onWindowAbort);
					}
				}
				const stream = repl.start({
					slot: slotForStream,
					publications: opts.publications,
					shapes: opts.shapes,
					signal: controller.signal,
					messages: opts.messages,
					statusIntervalMs: opts.statusIntervalMs ?? derivedStatusIntervalMs,
					receiveTimeoutMs: opts.receiveTimeoutMs ?? derivedReceiveTimeoutMs,
					maxQueueBytes: opts.maxQueueBytes,
					binary: opts.binary,
					hydrateToast: opts.hydrateToast,
					idleAck: opts.idleAck,
					onWarning: (w) => deliverWarning(opts.onWarning, w),
					onReady: resolveReady
				});
				for await (const batch of batchTransactions(stream, { maxEvents: opts.maxTransactionEvents })) {
					if (stopping) throw STOP;
					handling = true;
					pendingAckLsn = batch.done ? batch.endLsn : null;
					while (true) try {
						await track(Promise.resolve(opts.onTransaction(batch)));
						break;
					} catch (handlerErr) {
						if (stopping) throw STOP;
						attempt++;
						const delay = effectiveRetryDelayMs(attempt, handlerErr);
						if (delay == null) {
							fireFatal(handlerErr);
							return;
						}
						deliverWarning(opts.onWarning, {
							kind: "reconnect-attempt",
							attempt,
							delayMs: delay,
							message: `@drizzle/postgres: onTransaction threw (${handlerErr.message}) — retrying the same batch in place in ${delay}ms (attempt ${attempt})`
						});
						await sleep(delay, controller.signal);
						if (stopping) throw STOP;
					}
					if (pendingAckLsn) {
						repl.ack(pendingAckLsn);
						pendingAckLsn = null;
						attempt = 0;
					}
					handling = false;
				}
				repl.end();
				return;
			} catch (rawErr) {
				repl?.end();
				if (stopping) return;
				const err = durableName !== null && rawErr instanceof PgError && rawErr.code === "42704" ? new SlotInvalidatedError(durableName, "absent") : rawErr;
				rejectReady(err);
				if (isPermanentFailure(err) && !isRecreatable(err)) {
					fireFatal(err);
					return;
				}
				attempt++;
				const delay = effectiveRetryDelayMs(attempt, err);
				if (delay == null) {
					fireFatal(err);
					return;
				}
				deliverWarning(opts.onWarning, {
					kind: "reconnect-attempt",
					attempt,
					delayMs: delay,
					message: `@drizzle/postgres: session failed (${err.message}) — reconnecting in ${delay}ms (attempt ${attempt})`
				});
				await sleep(delay, controller.signal);
				if (stopping) return;
			}
		}
	}
	function stop() {
		if (!stopPromise) stopPromise = doStop();
		return stopPromise;
	}
	async function doStop() {
		stopping = true;
		rejectReady(/* @__PURE__ */ new Error("@drizzle/postgres: replicate() stopped before the first connect opened a stream"));
		opts.signal?.removeEventListener("abort", onConsumerAbort);
		if (handling) {
			if (current) try {
				await current;
				if (pendingAckLsn) {
					repl?.ack(pendingAckLsn);
					pendingAckLsn = null;
				}
			} catch {}
			controller.abort();
		} else {
			controller.abort();
			if (current) try {
				await current;
			} catch {}
		}
		repl?.end();
	}
	Promise.resolve().then(run).catch((e) => fireFatal(e));
	return {
		stop,
		ready
	};
}
//#endregion
export { BackfillTimeoutError, SlotBusyError, SlotInvalidatedError, UnsupportedServerVersionError, replicate };
