import { DrizzlePostgresClient, DrizzlePostgresClientConfig } from "./DrizzlePostgresClient.js";
import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import "./core-client.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
//#region src/effect/provide-transport.d.ts
declare const provideTransport: (transport: Layer.Layer<DrizzlePostgresTransport>) => {
  /** Creates a client with its own pool. The pool opens now and ends when the scope closes. */
  make: (config: DrizzlePostgresClientConfig) => Effect.Effect<DrizzlePostgresClient & import("effect/sql/SqlClient").SqlClient, import("effect/sql/SqlError").SqlError, import("effect/Scope").Scope | import("effect/reactivity/Reactivity").Reactivity>;
  /** A layer with its own pool, opened when the layer is built and ended when its scope closes. */
  layer: (config: DrizzlePostgresClientConfig) => Layer.Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError, never>;
  /** Like `layer`, with the settings read from Effect Config. */
  layerConfig: (config: Config.Wrap<DrizzlePostgresClientConfig>) => Layer.Layer<import("effect/sql/SqlClient").SqlClient | DrizzlePostgresClient, import("effect/sql/SqlError").SqlError | Config.ConfigError, never>;
};
//#endregion
export { provideTransport };