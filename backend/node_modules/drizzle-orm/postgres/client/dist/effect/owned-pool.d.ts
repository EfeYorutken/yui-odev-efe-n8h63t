import { Decoder } from "../types.js";
import { Pool } from "../pool.js";
import { DrizzlePostgresClient, DrizzlePostgresClientConfig } from "./DrizzlePostgresClient.js";
import * as Effect from "effect/Effect";
//#region src/effect/owned-pool.d.ts
/** The pool settings for `config`, without a transport. */
declare const toPoolConfig: (config: DrizzlePostgresClientConfig) => {
  url: string | undefined;
  host: string | undefined;
  port: number | undefined;
  path: string | undefined;
  ssl: boolean | "require" | "verify-ca" | "verify-full" | "disable" | import("tls").ConnectionOptions | undefined;
  database: string | undefined;
  user: string | undefined;
  password: string | undefined;
  connectTimeout: number | undefined;
  idleTimeoutMillis: number | undefined;
  max: number | undefined;
  applicationName: string | undefined;
  decode: "auto" | "jit" | "interpreted" | undefined;
  temporal: "string" | "date" | undefined;
  prepare: boolean | undefined;
  pooler: boolean | undefined;
  pipeline: boolean | {
    depth?: number | "auto";
    flush?: "sync" | "microtask";
  } | undefined;
  types: Record<number, Decoder> | undefined;
};
/** A client over the pool that `create` returns. The pool opens now and ends when the scope closes. */
declare const makeWithOwnPool: (config: DrizzlePostgresClientConfig, create: () => Pool) => Effect.Effect<DrizzlePostgresClient & import("effect/sql/SqlClient").SqlClient, import("effect/sql/SqlError").SqlError, import("effect/Scope").Scope | import("effect/reactivity/Reactivity").Reactivity>;
//#endregion
export { makeWithOwnPool, toPoolConfig };