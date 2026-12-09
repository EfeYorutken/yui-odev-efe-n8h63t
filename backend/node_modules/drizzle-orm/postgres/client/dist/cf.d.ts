import { CustomMarker, CustomType, CustomTypeDef, RawCell, defineType, isCustomMarker } from "./registry.js";
import { Shape, ShapeMapper } from "./shape.js";
import { PgType, ShapeEntries, ShapeSpec, ShapeValue, TypeSpec } from "./spec.js";
import { Collect, CollectMarker, CollectNullable, JsTarget, Json, JsonArray, JsonMarker, JsonSpec, Jsonb, JsonbArray, Nullable, NullableMarker, SpecEntries, Transform, TransformMarker } from "./json.js";
import { QueryMetrics } from "./plugin.js";
import { BatchMetrics, BatchOptions, BatchResult, BatchRunOptions, ConnectConfig, ConnectionTypeConfig, Decoder, Field, PoolConfig, PostgresSocket, QueryOptions, QueryResult, ResultMode, StreamOptions, Transport, TransportTarget, TxOptions } from "./types.js";
import { defaultDecoders } from "./decode.js";
import { RawParams, isRawParams, rawParams } from "./encode.js";
import { Cursor, CursorOptions } from "./cursor.js";
import { Connection, TxFn } from "./connection.js";
import { PgError } from "./errors.js";
import { InvalidReplicationShape, InvalidSlotName, PublicationEmpty, PublicationMissing, ReplicationBusy, ReplicationConfig, ReplicationConnection, ReplicationEvent, ReplicationReceiveTimeout, ReplicationRelation, ReplicationSessionSpent, ReplicationStreamEnded, ReplicationWarning, Row, StartOptions, TableShape, TransactionBatch, batchTransactions, lsnFromString, lsnToString, replication } from "./replication.js";
import { Pool, PoolQuery } from "./pool.js";
import { parseConnectionString } from "./url.js";
import { negotiateSslRequest } from "./webstream.js";
//#region src/cf.d.ts
/** Dials and cancels through cloudflare:sockets. */
declare const cfTransport: {
  connect: (c: TransportTarget) => Promise<import("stream").Duplex>;
  cancel: (c: TransportTarget, key: {
    pid: number;
    secret: number;
  }, isQueryRunning: () => boolean) => Promise<void>;
};
declare function connect(config?: string | ConnectConfig): Promise<Connection<{
  pooled: false;
}>>;
declare function createPool(config?: string | PoolConfig): Pool;
//#endregion
export { type BatchMetrics, type BatchOptions, type BatchResult, type BatchRunOptions, Collect, type CollectMarker, CollectNullable, type ConnectConfig, Connection, type ConnectionTypeConfig, Cursor, type CursorOptions, type CustomMarker, type CustomType, type CustomTypeDef, type Decoder, type Field, InvalidReplicationShape, InvalidSlotName, type JsTarget, Json, JsonArray, type JsonMarker, type JsonSpec, Jsonb, JsonbArray, Nullable, type NullableMarker, PgError, type PgType, Pool, type PoolConfig, PoolQuery, type PostgresSocket, PublicationEmpty, PublicationMissing, type QueryMetrics, type QueryOptions, type QueryResult, type RawCell, type RawParams, ReplicationBusy, type ReplicationConfig, ReplicationConnection, type ReplicationEvent, ReplicationReceiveTimeout, type ReplicationRelation, ReplicationSessionSpent, ReplicationStreamEnded, type ReplicationWarning, type ResultMode, type Row, Shape, type ShapeEntries, type ShapeMapper, type ShapeSpec, type ShapeValue, type SpecEntries, type StartOptions, type StreamOptions, type TableShape, type TransactionBatch, Transform, type TransformMarker, type Transport, type TransportTarget, type TxFn, type TxOptions, type TypeSpec, batchTransactions, cfTransport, connect, createPool, defaultDecoders, defineType, isCustomMarker, isRawParams, lsnFromString, lsnToString, negotiateSslRequest, parseConnectionString, rawParams, replication };