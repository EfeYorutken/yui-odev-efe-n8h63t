import { HttpClient, HttpConfig } from "../http.js";
import { DrizzlePostgresHttpClient, FromClientOptions, HttpQuery, HttpStatement, HttpStatementOptions, TypeId } from "./DrizzlePostgresHttpClient.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
declare namespace http_client_d_exports {
  export { DrizzlePostgresHttpClient, DrizzlePostgresHttpClientConfig, FromClientOptions, HttpQuery, HttpStatement, HttpStatementOptions, TypeId, fromClient, layer, layerConfig, layerFromClient, make };
}
/** The gateway client's settings, with the token as Redacted (or a getter), plus span attributes. */
interface DrizzlePostgresHttpClientConfig extends Omit<HttpConfig, 'token'>, FromClientOptions {
  readonly token?: Redacted.Redacted | (() => string | Promise<string>) | undefined;
}
/** The service over a gateway client that the caller created. */
declare const fromClient: (client: HttpClient, options?: FromClientOptions) => DrizzlePostgresHttpClient;
/** Creates the service with its own gateway client. HTTP holds no connections, so there is nothing to close. */
declare const make: (config: DrizzlePostgresHttpClientConfig) => Effect.Effect<DrizzlePostgresHttpClient, import("effect/sql/SqlError").SqlError, never>;
/** A layer with its own gateway client. */
declare const layer: (config: DrizzlePostgresHttpClientConfig) => Layer.Layer<DrizzlePostgresHttpClient, import("effect/sql/SqlError").SqlError, never>;
/** Like `layer`, with the settings read from Effect Config. */
declare const layerConfig: (config: Config.Wrap<DrizzlePostgresHttpClientConfig>) => Layer.Layer<DrizzlePostgresHttpClient, import("effect/sql/SqlError").SqlError | Config.ConfigError, never>;
/** A layer over a gateway client that the caller created. */
declare const layerFromClient: (client: HttpClient, options?: FromClientOptions) => Layer.Layer<DrizzlePostgresHttpClient, never, never>;
//#endregion
export { DrizzlePostgresHttpClient, DrizzlePostgresHttpClientConfig, FromClientOptions, HttpQuery, HttpStatement, HttpStatementOptions, TypeId, fromClient, http_client_d_exports, layer, layerConfig, layerFromClient, make };