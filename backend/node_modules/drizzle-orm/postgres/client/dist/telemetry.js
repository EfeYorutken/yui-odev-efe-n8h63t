import { metricAttributes } from "./plugin.js";
import { createRequire } from "node:module";
//#region src/telemetry.ts
function optionalRequire(name) {
	try {
		return createRequire(import.meta.url)(name);
	} catch {
		return;
	}
}
const operationOf = (sql) => (sql.trimStart().split(/\s+/, 1)[0] || "").toUpperCase();
const ERROR_STATUS = 2;
/** OpenTelemetry plugin — one span per query with DB semantic-convention attributes + Drizzle Postgres's timings.
*  Uses the global tracer unless you pass one. Works with any OTel exporter (Jaeger, Honeycomb, Datadog,
*  and Sentry, whose Node SDK consumes OTel spans). */
function otel(opts = {}) {
	const api = opts.tracer ? void 0 : optionalRequire("@opentelemetry/api");
	const tracer = opts.tracer ?? api?.trace?.getTracer?.("@drizzle/postgres");
	if (!tracer) throw new Error("@drizzle-team/postgres/telemetry: otel() needs @opentelemetry/api installed (or pass { tracer })");
	const withText = opts.captureText ?? true;
	return {
		name: "otel",
		onQueryStart(info) {
			return tracer.startSpan("pg.query", { attributes: {
				"db.system.name": "postgresql",
				"db.namespace": info.database,
				"db.operation.name": operationOf(info.sql),
				...info.host ? { "server.address": info.host } : {},
				...withText ? { "db.query.text": info.sql } : {}
			} });
		},
		onQueryEnd(span, _info, m) {
			const s = span;
			s.setAttributes?.(metricAttributes(m));
			s.end?.();
		},
		onQueryError(span, _info, err) {
			const s = span;
			s.recordException?.(err);
			s.setStatus?.({
				code: ERROR_STATUS,
				message: err.message
			});
			s.end?.();
		}
	};
}
/** Sentry plugin — a `db` span per query on the active trace, exception captured on failure. Uses the
*  ambient Sentry SDK unless you pass a client. (If you already run Sentry's OTel pipeline, `otel()`
*  covers Postgres too and you don't need this.) */
function sentry(opts = {}) {
	const S = opts.client ?? optionalRequire("@sentry/node");
	if (!S) throw new Error("@drizzle-team/postgres/telemetry: sentry() needs @sentry/node installed (or pass { client })");
	const withText = opts.captureText ?? true;
	return {
		name: "sentry",
		onQueryStart(info) {
			return S.startInactiveSpan?.({
				op: "db",
				name: withText ? info.sql : info.statementName ?? operationOf(info.sql),
				attributes: {
					"db.system": "postgresql",
					"db.name": info.database,
					...info.host ? { "server.address": info.host } : {}
				}
			});
		},
		onQueryEnd(span, _info, m) {
			const s = span;
			if (!s) return;
			s.setAttributes?.({
				"db.rows": m.rowCount ?? 0,
				"db.bytes": m.bytesReceived,
				"db.queue_wait_ms": m.queueWait,
				"db.ttfb_ms": m.ttfb,
				"db.decode_ms": m.decode,
				"db.total_ms": m.total
			});
			s.end?.();
		},
		onQueryError(span, _info, err) {
			S.captureException?.(err);
			const s = span;
			if (s) {
				s.setStatus?.({
					code: ERROR_STATUS,
					message: err.message
				});
				s.end?.();
			}
		}
	};
}
/** Dependency-free sink plugin — forwards every completed/failed query's info + metrics to your
*  callback (aggregate, log, ship to a custom backend). */
function collector(sink) {
	return {
		name: "collector",
		onQueryEnd(_s, info, metrics) {
			sink({
				info,
				metrics
			});
		},
		onQueryError(_s, info, error, metrics) {
			sink({
				info,
				metrics,
				error
			});
		}
	};
}
//#endregion
export { collector, otel, sentry };
