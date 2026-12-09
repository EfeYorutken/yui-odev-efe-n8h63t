import { ReplicationConfig, ReplicationWarning, TableShape, TransactionBatch } from "./replication.js";
//#region src/cdc.d.ts
interface ReplicateOptions {
  /** Connection target, forwarded verbatim to {@link replication} on every (re)connect — a string,
   *  or the same config object `replication()` accepts. */
  url: string | ReplicationConfig;
  /** - `'temporary'`: fresh random-suffixed slot each session, exported-snapshot backfill —
   *    disconnects LOSE queued changes (PG 10-17).
   *  - `{ name }`: durable slot, health-checked via `command()` each connect (needs PG13+, else
   *    {@link UnsupportedServerVersionError}); malformed names throw {@link InvalidSlotName}
   *    synchronously, and a later absence raises {@link SlotInvalidatedError} instead of
   *    recreating it. Retains WAL so a disconnected consumer resumes where it left off.
   *  - `{ temporary: true, prefix }`: same as `'temporary'`, but the slot is named
   *    `<prefix>_<8 hex>` instead of `postgres_cdc_<8 hex>`, so the row in `pg_replication_slots`
   *    identifies the process that owns it. Validated like a durable name, with room held back
   *    for the suffix; malformed prefixes throw {@link InvalidSlotName} synchronously. */
  slot: 'temporary' | {
    name: string;
  } | {
    temporary: true;
    prefix: string;
  };
  /** Publications to subscribe — forwarded to `start()`, whose {@link PublicationMissing} probe
   *  applies unchanged. An empty array throws {@link PublicationEmpty} synchronously, before any
   *  session starts. */
  publications: string[];
  /** Per-table decode shapes, forwarded to `start()` unchanged. */
  shapes?: TableShape[];
  /** Aborting stops the session the same way `stop()` does: settle in-flight work, ack what
   *  completed, close, resolve — never fires {@link ReplicateOptions.onFatalError}. */
  signal?: AbortSignal;
  /** Runs once per session that just created a slot, strictly between `CREATE_REPLICATION_SLOT`
   *  and `START_REPLICATION` — the snapshot dies on the connection's next command (SQLSTATE
   *  `22023`). Adopt it on your OWN connection inside `REPEATABLE READ` or `SERIALIZABLE` (else
   *  `0A000`). A throw retries IN PLACE on the same slot/snapshot; a
   *  {@link ReplicateOptions.backfillTimeoutMs} timeout instead goes straight to `onFatalError`,
   *  no retry. `isReconnect` is false only on the handle's first connect ever — true on every
   *  later connect and on any recreate. */
  backfill?: (info: {
    snapshot: string;
    streamStartLsn: string;
    isReconnect: boolean;
    signal: AbortSignal;
  }) => void | Promise<void>;
  /** Abandon the session if `backfill` hasn't resolved within this many ms (omitted = unbounded).
   *  Fires {@link BackfillTimeoutError} straight to `onFatalError`, skipping the retry budget —
   *  retrying would rebuild the slot and let the next session's health check silently resume past
   *  an unread baseline. Must be positive when set; `replicate()` throws `RangeError` otherwise. */
  backfillTimeoutMs?: number;
  /** Forwarded to {@link batchTransactions} as `maxEvents` — omitted or non-positive means
   *  unbounded, matching that helper's own default. */
  maxTransactionEvents?: number;
  /** Called with each assembled transaction; acked only once this resolves, and only for the
   *  `done:true` chunk (a `done:false` chunk carries no `commitLsn`/`endLsn`, so acking it is a
   *  compile error). A throw retries the SAME batch in place, bounded by
   *  {@link ReplicateOptions.retryDelayMs}. */
  onTransaction: (batch: TransactionBatch) => void | Promise<void>;
  /** Governs every retry: connection failures, backfill/handler throws, timeouts. Returning
   *  `null` gives up (fires `onFatalError`). `attempt` resets to 0 only on ACKED progress, never
   *  on connect or delivery. Omitted default gives up after ~10 attempts (~5 min): 1000ms base,
   *  ×2 per attempt, 0-1000ms jitter, capped at 30s. */
  retryDelayMs?: (attempt: number, err: Error) => number | null;
  /** The managed layer's only diagnostic channel — see {@link CdcWarning}. Raw warnings forward
   *  through untouched; a throw from this callback is caught and reported to stderr. */
  onWarning?: (w: CdcWarning) => void;
  /** Called exactly once, after the layer has fully stopped. Never called from `stop()` or from
   *  the consumer's own `signal` aborting — those resolve cleanly instead. */
  onFatalError?: (err: Error) => void;
  /** What to do when a durable slot is already held by another backend. `'error'` (default)
   *  raises {@link SlotBusyError}. `'evict'` terminates the holder with `pg_terminate_backend`
   *  and polls until it clears; needs the `pg_signal_backend` grant and fails permanently with
   *  `42501` without it. */
  onSlotBusy?: 'error' | 'evict';
  /** What to do when a durable slot's health check finds it invalidated. `'error'` (default)
   *  raises {@link SlotInvalidatedError} straight to `onFatalError`. `'recreate'` drops a slot
   *  found absent after having been seen, `wal-lost`, or with a null `confirmed_flush_lsn`,
   *  recreates it with an exported snapshot, and fires `backfill` with `isReconnect: true`.
   *  Recreate discards everything between the old confirmed position and the new start, so it's
   *  only for consumers that rebuild their derived state from the snapshot. `system-changed`
   *  stays terminal under both settings — a promoted
   *  standby voids every prior LSN assumption and never recreates. A `stop()` racing a recreate
   *  can leave the durable slot deleted; the next start then finds it absent and creates and
   *  backfills from scratch. On a temporary slot this option is inert, same as `onSlotBusy`. */
  onSlotInvalidated?: 'error' | 'recreate';
  /** Fires instead of `backfill` when a durable slot already existed and passed its health check
   *  — nothing to backfill. Returning `'recreate'` drops the slot and recreates it with an
   *  exported snapshot, firing `backfill` instead of resuming — for when the consumer's own
   *  durability check finds that resuming from `confirmedFlush` would skip commits it never
   *  recorded. Returning nothing resumes as normal. A throw still routes through `retryDelayMs`
   *  like a backfill throw. `isReconnect` is false only on the handle's first connect ever, from
   *  the same source `backfill`'s own `isReconnect` reads — the two always agree on which connect
   *  this is. */
  onResume?: (info: {
    confirmedFlush: string;
    restartLsn: string;
    isReconnect: boolean;
  }) => void | 'recreate' | Promise<void | 'recreate'>;
  /** Forwarded to `start()` unchanged; see `StartOptions.messages`. */
  messages?: boolean;
  /** Forwarded to `start()` when set. Omitted defaults to `max(10_000, wal_sender_timeout * 0.75)`,
   *  read once per connect and kept above half the server's ping interval so its keepalive clock
   *  actually expires. A value set here always wins over the derived one. */
  statusIntervalMs?: number;
  /** Forwarded to `start()` when set. Omitted defaults to `max(60_000, wal_sender_timeout * 2)`,
   *  read once per connect — a fixed 60s alone false-fires against `statusIntervalMs`'s own
   *  cadence. When `wal_sender_timeout` is 0 (disabled), this is left off and `keepAlive` is
   *  turned on instead, with a `'wal-sender-timeout-disabled'` warning. A value set here always
   *  wins. */
  receiveTimeoutMs?: number;
  /** Forwarded to `start()` unchanged; see `StartOptions.maxQueueBytes`. */
  maxQueueBytes?: number;
  /** Forwarded to `start()` unchanged; see `StartOptions.binary`. */
  binary?: boolean | 'auto';
  /** Forwarded to `start()` unchanged; see `StartOptions.hydrateToast`. */
  hydrateToast?: boolean;
  /** Forwarded to `start()` unchanged; see `StartOptions.idleAck`. */
  idleAck?: boolean;
}
interface ReplicateHandle {
  /** Idempotent: the second call returns the first call's promise. Settles in-flight work, acks
   *  what completed, closes the session, and resolves — never fires `onFatalError`. */
  stop(): Promise<void>;
  /** Settles once the first connect attempt settles: resolves when the server accepts
   *  `START_REPLICATION`, rejects with that attempt's error (or with a stop-before-connect error
   *  if `stop()` lands first). Later reconnects never re-settle it — a settled promise ignores
   *  further resolve/reject calls. Ignoring it is safe; nothing needs to await it. */
  ready: Promise<void>;
}
/** A durable-slot health check failed on connect — see {@link ReplicateOptions.slot}'s `{ name }`
 *  form. Fires straight to `onFatalError`, skipping retries: the slot row went missing, its
 *  `wal_status` read `'lost'`, `confirmed_flush_lsn` was null, or the server's systemId/timeline
 *  changed — none heal with time. Drop the slot and call `replicate()` again, or investigate. */
declare class SlotInvalidatedError extends Error {
  readonly slot: string;
  readonly cause: 'absent' | 'wal-lost' | 'no-confirmed-flush' | 'system-changed';
  readonly reason: "slot-invalidated";
  constructor(slot: string, cause: 'absent' | 'wal-lost' | 'no-confirmed-flush' | 'system-changed');
}
/** `backfillTimeoutMs` elapsed before backfill resolved — no partial backfill is usable, so the
 *  session is abandoned straight to `onFatalError`, skipping the retry budget: retrying would
 *  rebuild the slot and let the next session's health check silently resume past an unread
 *  baseline. */
declare class BackfillTimeoutError extends Error {
  readonly ms: number;
  readonly reason: "backfill-timeout";
  constructor(ms: number);
}
/** A durable slot is already held by another connection and `onSlotBusy` is `'error'` (default),
 *  or eviction was denied. Names the slot and holding PID, never the URL. */
declare class SlotBusyError extends Error {
  readonly slot: string;
  readonly pid: number;
  readonly reason: "slot-busy";
  constructor(slot: string, pid: number);
}
/** A durable slot's health check reads `pg_replication_slots.wal_status`, added in PostgreSQL
 *  13 — this server lacks it (`42703`). Never heals with time, so it skips the retry loop rather
 *  than burning the budget on a bare column-does-not-exist error. `slot: 'temporary'` has no
 *  such floor. */
declare class UnsupportedServerVersionError extends Error {
  readonly reason: "unsupported-server-version";
  constructor();
}
/** Lifecycle warnings the managed layer itself emits, on the same `onWarning` channel raw
 *  {@link ReplicationWarning} uses — raw warnings forward through untouched.
 *  - `reconnect-attempt`: a session failure or an `onTransaction` throw consumed a retry attempt,
 *    sleeping `delayMs` before attempt `attempt` (fired for both a full reconnect and an
 *    in-place handler retry).
 *  - `backfill-timeout`: `backfillTimeoutMs` elapsed, session abandoned.
 *  - `slot-evicted`: `onSlotBusy: 'evict'` terminated another backend.
 *  - `wal-sender-timeout-disabled`: `wal_sender_timeout` reads 0, so `receiveTimeoutMs` is left
 *    off and `keepAlive` is turned on instead. A throw from `onWarning` is caught and reported
 *    to stderr. */
type CdcWarning = ReplicationWarning | {
  kind: 'reconnect-attempt';
  attempt: number;
  delayMs: number;
  message: string;
} | {
  kind: 'backfill-timeout';
  ms: number;
  message: string;
} | {
  kind: 'slot-evicted';
  slot: string;
  pid: number;
  message: string;
} | {
  kind: 'wal-sender-timeout-disabled';
  message: string;
};
/** Start a managed CDC session: connect, administer the slot, backfill inside the exported-
 *  snapshot window, then stream with ack tied to `onTransaction`'s resolution. Returns the handle
 *  SYNCHRONOUSLY — a `stop()` called immediately after `replicate()` wins before the first connect. */
declare function replicate(opts: ReplicateOptions): ReplicateHandle;
//#endregion
export { BackfillTimeoutError, CdcWarning, ReplicateHandle, ReplicateOptions, SlotBusyError, SlotInvalidatedError, UnsupportedServerVersionError, replicate };