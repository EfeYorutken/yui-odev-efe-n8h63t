//#region src/plugin.ts
/** The span attributes for a query's metrics, under the OTel database names where one exists. */
const metricAttributes = (m) => ({
	"db.response.returned_rows": m.rowCount ?? 0,
	"db.client.response.body.size": m.bytesReceived,
	"postgres.bytes_sent": m.bytesSent,
	"postgres.queue_wait_ms": m.queueWait,
	"postgres.ttfb_ms": m.ttfb,
	"postgres.download_ms": m.download,
	"postgres.decode_ms": m.decode,
	"postgres.total_ms": m.total,
	"postgres.prepared": m.prepared
});
//#endregion
export { metricAttributes };
