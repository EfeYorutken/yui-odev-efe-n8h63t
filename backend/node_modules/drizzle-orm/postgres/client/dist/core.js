import { defineType, isCustomMarker } from "./registry.js";
import { Collect, CollectNullable, Json, JsonArray, Jsonb, JsonbArray, Nullable, Transform } from "./json.js";
import { defaultDecoders } from "./decode.js";
import { isRawParams, rawParams } from "./encode.js";
import { PgError } from "./errors.js";
import { parseConnectionString } from "./url.js";
import { Cursor } from "./cursor.js";
import { Connection } from "./connection.js";
import { InvalidReplicationShape, InvalidSlotName, PublicationEmpty, PublicationMissing, ReplicationBusy, ReplicationConnection, ReplicationReceiveTimeout, ReplicationSessionSpent, ReplicationStreamEnded, batchTransactions, lsnFromString, lsnToString, replication } from "./replication.js";
import { Pool, PoolQuery } from "./pool.js";
import { Shape } from "./shape.js";
import "./api.js";
//#region src/core.ts
/** Open and authenticate a single connection. Accepts a config or a `postgres://…` connection string. */
async function connect(config = {}) {
	const conn = new Connection(typeof config === "string" ? { url: config } : config);
	await conn.connect();
	return conn;
}
/** Create a lazy connection pool. Accepts a config or a `postgres://…` connection string. */
function createPool(config = {}) {
	return new Pool(config);
}
//#endregion
export { Collect, CollectNullable, Connection, Cursor, InvalidReplicationShape, InvalidSlotName, Json, JsonArray, Jsonb, JsonbArray, Nullable, PgError, Pool, PoolQuery, PublicationEmpty, PublicationMissing, ReplicationBusy, ReplicationConnection, ReplicationReceiveTimeout, ReplicationSessionSpent, ReplicationStreamEnded, Shape, Transform, batchTransactions, connect, createPool, defaultDecoders, defineType, isCustomMarker, isRawParams, lsnFromString, lsnToString, parseConnectionString, rawParams, replication };
