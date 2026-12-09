import { Plugin, QueryInfo, QueryMetrics } from "./plugin.js";
//#region src/telemetry.d.ts
interface SpanLike {
  setAttribute?(k: string, v: unknown): void;
  setAttributes?(a: Record<string, unknown>): void;
  setStatus?(s: {
    code: number;
    message?: string;
  }): void;
  recordException?(e: unknown): void;
  end?(): void;
}
interface TracerLike {
  startSpan(name: string, opts?: {
    attributes?: Record<string, unknown>;
  }): SpanLike;
}
interface SentryLike {
  startInactiveSpan?(o: {
    op?: string;
    name?: string;
    attributes?: Record<string, unknown>;
  }): SpanLike | undefined;
  captureException?(e: unknown): void;
}
/** OpenTelemetry plugin — one span per query with DB semantic-convention attributes + Drizzle Postgres's timings.
 *  Uses the global tracer unless you pass one. Works with any OTel exporter (Jaeger, Honeycomb, Datadog,
 *  and Sentry, whose Node SDK consumes OTel spans). */
declare function otel(opts?: {
  tracer?: TracerLike;
  captureText?: boolean;
}): Plugin;
/** Sentry plugin — a `db` span per query on the active trace, exception captured on failure. Uses the
 *  ambient Sentry SDK unless you pass a client. (If you already run Sentry's OTel pipeline, `otel()`
 *  covers Postgres too and you don't need this.) */
declare function sentry(opts?: {
  client?: SentryLike;
  captureText?: boolean;
}): Plugin;
/** Dependency-free sink plugin — forwards every completed/failed query's info + metrics to your
 *  callback (aggregate, log, ship to a custom backend). */
declare function collector(sink: (e: {
  info: QueryInfo;
  metrics: QueryMetrics;
  error?: Error;
}) => void): Plugin;
//#endregion
export { collector, otel, sentry };