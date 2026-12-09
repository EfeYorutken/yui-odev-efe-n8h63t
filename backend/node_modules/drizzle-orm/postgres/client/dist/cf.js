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
import { connect as connect$2, createPool as createPool$1 } from "./core.js";
import { duplexFromWeb, negotiateSslRequest, sendCancelRequest } from "./webstream.js";
import { connect as connect$1 } from "cloudflare:sockets";
//#region src/cf.ts
async function openSocket(c) {
	const tls = !!c.ssl;
	const socket = connect$1({
		hostname: c.host,
		port: c.port
	}, {
		secureTransport: tls ? "starttls" : "off",
		allowHalfOpen: false
	});
	await socket.opened;
	if (!tls) return socket;
	await negotiateSslRequest(socket.readable, socket.writable);
	const secure = socket.startTls();
	const handshakeFailed = (e) => {
		throw new Error(`@drizzle-team/postgres/cf: TLS handshake failed during startTls — ${e?.message ?? e}`, { cause: e });
	};
	await Promise.race([secure.opened.catch(handshakeFailed), secure.closed.then(() => {
		throw new Error("@drizzle-team/postgres/cf: TLS handshake failed — connection closed during startTls (untrusted certificate?)");
	}, handshakeFailed)]);
	return secure;
}
/** Dials and cancels through cloudflare:sockets. */
const cfTransport = {
	connect: async (c) => {
		const socket = await openSocket(c);
		return duplexFromWeb(socket.readable, socket.writable);
	},
	cancel: async (c, key, isQueryRunning) => {
		const socket = await openSocket(c);
		try {
			await sendCancelRequest(socket.readable, socket.writable, key, isQueryRunning);
		} finally {
			socket.close().catch(() => {});
		}
	}
};
registerDefaultTransport(cfTransport.connect, cfTransport.cancel);
const NO_BINDING = "the cloudflare:sockets Socket in workerd exposes no certificate API (only close/closed/opened/readable/startTls/writable)";
async function connect(config = {}) {
	return connect$2({
		...refuseChannelBinding(typeof config === "string" ? { url: config } : config, "cf", NO_BINDING),
		transport: cfTransport
	});
}
function createPool(config = {}) {
	return createPool$1({
		...refuseChannelBinding(typeof config === "string" ? { url: config } : config, "cf", NO_BINDING),
		transport: cfTransport
	});
}
//#endregion
export { Collect, CollectNullable, Connection, Cursor, InvalidReplicationShape, InvalidSlotName, Json, JsonArray, Jsonb, JsonbArray, Nullable, PgError, Pool, PoolQuery, PublicationEmpty, PublicationMissing, ReplicationBusy, ReplicationConnection, ReplicationReceiveTimeout, ReplicationSessionSpent, ReplicationStreamEnded, Shape, Transform, batchTransactions, cfTransport, connect, createPool, defaultDecoders, defineType, isCustomMarker, isRawParams, lsnFromString, lsnToString, negotiateSslRequest, parseConnectionString, rawParams, replication };
