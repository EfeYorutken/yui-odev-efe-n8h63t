import { defineType, isCustomMarker } from "./registry.js";
import { Collect, CollectNullable, Json, JsonArray, Jsonb, JsonbArray, Nullable, Transform } from "./json.js";
import { defaultDecoders } from "./decode.js";
import { isRawParams, rawParams } from "./encode.js";
import { PgError } from "./errors.js";
import { parseConnectionString, refuseChannelBinding } from "./url.js";
import { Cursor } from "./cursor.js";
import { Connection, registerDefaultTransport } from "./connection.js";
import { InvalidReplicationShape, InvalidSlotName, PublicationEmpty, PublicationMissing, ReplicationBusy, ReplicationConnection, ReplicationReceiveTimeout, ReplicationSessionSpent, ReplicationStreamEnded, batchTransactions, lsnFromString, lsnToString, replication } from "./replication.js";
import { Pool, PoolQuery } from "./pool.js";
import { Shape } from "./shape.js";
import "./api.js";
import { connect as connect$1, createPool as createPool$1 } from "./core.js";
import { duplexFromWeb, negotiateSslRequest, sendCancelRequest } from "./webstream.js";
//#region src/deno.ts
async function openConnection(c) {
	if (typeof Deno === "undefined" || !Deno) throw new Error("@drizzle-team/postgres/deno: the Deno global is not available (run under Deno, or use @drizzle-team/postgres/node)");
	if (c.path) return Deno.connect({
		transport: "unix",
		path: c.path
	});
	const conn = await Deno.connect({
		hostname: c.address ?? c.host,
		port: c.port
	});
	if (!c.ssl) return conn;
	const sslObj = typeof c.ssl === "object" ? c.ssl : void 0;
	const caCerts = certList(sslObj?.ca);
	const tlsHost = sslObj?.servername ?? c.host;
	await negotiateSslRequest(conn.readable, conn.writable);
	return Deno.startTls(conn, caCerts ? {
		hostname: tlsHost,
		caCerts
	} : { hostname: tlsHost });
}
/** Dials and cancels through Deno.connect. */
const denoTransport = {
	connect: async (c) => {
		const conn = await openConnection(c);
		return Object.assign(duplexFromWeb(conn.readable, conn.writable), { remoteAddress: conn.remoteAddr.hostname });
	},
	cancel: async (c, key, isQueryRunning) => {
		const conn = await openConnection(c);
		try {
			await sendCancelRequest(conn.readable, conn.writable, key, isQueryRunning);
		} finally {
			try {
				conn.close();
			} catch {}
		}
	}
};
registerDefaultTransport(denoTransport.connect, denoTransport.cancel);
function certList(ca) {
	if (ca == null) return void 0;
	const one = (v) => typeof v === "string" ? v : new TextDecoder().decode(v);
	return (Array.isArray(ca) ? ca : [ca]).map(one);
}
const NO_BINDING = "Deno.TlsConn exposes only handshake(), and node:tls under Deno returns a certificate with no raw DER";
async function connect(config = {}) {
	return connect$1({
		...refuseChannelBinding(typeof config === "string" ? { url: config } : config, "deno", NO_BINDING),
		transport: denoTransport
	});
}
function createPool(config = {}) {
	return createPool$1({
		...refuseChannelBinding(typeof config === "string" ? { url: config } : config, "deno", NO_BINDING),
		transport: denoTransport
	});
}
//#endregion
export { Collect, CollectNullable, Connection, Cursor, InvalidReplicationShape, InvalidSlotName, Json, JsonArray, Jsonb, JsonbArray, Nullable, PgError, Pool, PoolQuery, PublicationEmpty, PublicationMissing, ReplicationBusy, ReplicationConnection, ReplicationReceiveTimeout, ReplicationSessionSpent, ReplicationStreamEnded, Shape, Transform, batchTransactions, connect, createPool, defaultDecoders, defineType, denoTransport, isCustomMarker, isRawParams, lsnFromString, lsnToString, parseConnectionString, rawParams, replication };
