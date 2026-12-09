//#region src/plugin.d.ts
/** Static facts about a query, known when it starts. */
interface QueryInfo {
  sql: string;
  statementName?: string | undefined;
  paramCount: number;
  database: string;
  host?: string | undefined;
  backendPid?: number | undefined;
  prepared: boolean;
}
/** Per-query measurements. Durations are in `unit`: 'ms' (default — `metrics:true` keeps sub-ms floating
 *  point; `metrics:'ms'` rounds to whole ms) or 'us' (microseconds, integer — `metrics:'us'`). ttfb ≈
 *  network RTT + server exec; download is first byte → ReadyForQuery (decode is the CPU subset of it). */
interface QueryMetrics {
  unit: 'ms' | 'us';
  queueWait: number;
  write: number;
  ttfb: number;
  download: number;
  decode: number;
  total: number;
  bytesSent: number;
  bytesReceived: number;
  rowCount: number | null;
  columnCount: number;
  command: string | null;
  statementName?: string | undefined;
  prepared: boolean;
  error?: Error;
}
interface Plugin {
  readonly name: string;
  /** Query about to execute. Return any per-query state (e.g. a span) — threaded to end/error. */
  onQueryStart?(info: QueryInfo): unknown;
  onQueryEnd?(state: unknown, info: QueryInfo, metrics: QueryMetrics): void;
  onQueryError?(state: unknown, info: QueryInfo, error: Error, metrics: QueryMetrics): void;
  /** Connection reached ReadyForQuery (initial connect). */
  onConnect?(info: {
    database: string;
    host?: string | undefined;
    backendPid?: number | undefined;
  }): void;
  onReconnect?(info: {
    attempt: number;
    error: Error;
  }): void;
  onDisconnect?(info: {
    error?: Error | undefined;
  }): void;
}
/** The span attributes for a query's metrics, under the OTel database names where one exists. */
declare const metricAttributes: (m: QueryMetrics) => {
  'db.response.returned_rows': number;
  'db.client.response.body.size': number;
  'postgres.bytes_sent': number;
  'postgres.queue_wait_ms': number;
  'postgres.ttfb_ms': number;
  'postgres.download_ms': number;
  'postgres.decode_ms': number;
  'postgres.total_ms': number;
  'postgres.prepared': boolean;
};
//#endregion
export { Plugin, QueryInfo, QueryMetrics, metricAttributes };