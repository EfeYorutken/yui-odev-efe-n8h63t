import { ShapeMapper } from "./shape.js";
import { ShapeSpec } from "./spec.js";
import { Connection } from "./connection.js";
//#region src/cursor.d.ts
interface CursorOptions {
  sql: string;
  params?: unknown[];
  /** Rows per batch (default 5_000). */
  fetchSize?: number;
  /** Row shape: 'object' (default) or 'array'. */
  mode?: 'array' | 'object';
  /** Decode with a declared column shape (same as query's `shape`). */
  shape?: ShapeSpec | ShapeMapper;
  /** Pin an exported snapshot (from replication createSlot) — implies repeatable read, read only. */
  snapshot?: string;
  /** The cursor will be drained fully: plan for throughput (cursor_tuple_fraction = 1.0)
   *  instead of the fast-startup plans Postgres picks for cursors by default. */
  fullScan?: boolean;
  /** Abandonment guard (default 300_000 = 5 min, 0 = off): if the consumer stops calling
   *  next() for this long, the cursor aborts (transaction rolled back). The same value is set
   *  as the server's idle_in_transaction_session_timeout, which kills the session even if
   *  this process is frozen — the transaction (and its snapshot) can never leak. */
  idleTimeoutMs?: number;
  /** Hard ceiling for the cursor's whole lifetime (default off). */
  maxDurationMs?: number;
}
/** How a Cursor gets (and gives back) its connection. Pool: dedicated checkout; Connection: itself. */
interface CursorLease {
  conn: Connection;
  release: () => void;
}
declare class Cursor<Row = Record<string, unknown>> implements AsyncIterable<Row> {
  constructor(acquire: () => Promise<CursorLease>, opts: CursorOptions);
  /** Acquire + BEGIN + guards + DECLARE. Idempotent; next() calls it lazily. */
  open(): Promise<void>;
  /** The next batch (up to fetchSize rows), or null when exhausted (auto-closed). */
  next(): Promise<Row[] | null>;
  /** Early termination: CLOSE + COMMIT + release. Idempotent; safe after errors. */
  close(): Promise<void>;
  /** Drain the rest of the cursor into ONE array (exact-size, single final copy — batches are
   *  collected by reference, never spread). Called mid-iteration it returns the REMAINING rows;
   *  after exhaustion it returns []. */
  all(): Promise<Row[]>;
  /** Alias for all(). */
  drain(): Promise<Row[]>;
  /** Iterate BATCHES (`for await (const batch of cur.batches())`). Break/throw closes the cursor. */
  batches(): AsyncGenerator<Row[]>;
  /** Iterate ROWS (`for await (const row of cursor)`) — batching stays internal.
   *  Break/throw closes the cursor. Use batches() or next() for batch-wise consumption. */
  [Symbol.asyncIterator](): AsyncGenerator<Row>;
}
//#endregion
export { Cursor, CursorLease, CursorOptions };