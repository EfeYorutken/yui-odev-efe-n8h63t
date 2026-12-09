import { NeonHttpClient, NeonHttpConfig } from "../neon-http.js";
import { DrizzlePostgresHttpClient, FromClientOptions, HttpQuery, HttpStatement, HttpStatementOptions, TypeId } from "./DrizzlePostgresHttpClient.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
declare namespace neon_http_client_d_exports {
  export { DrizzlePostgresHttpClient, FromClientOptions, HttpQuery, HttpStatement, HttpStatementOptions, NeonHttpClientConfig, TypeId, fromClient, layer, layerConfig, layerFromClient, make };
}
/** The Neon HTTP client's settings, with the connection string, password and auth token as Redacted, plus span
 *  attributes. */
interface NeonHttpClientConfig extends Omit<NeonHttpConfig, 'url' | 'password' | 'authToken'>, FromClientOptions {
  readonly url?: Redacted.Redacted | undefined;
  readonly password?: Redacted.Redacted | undefined;
  /** A bearer token (or a getter) for Neon Authorize / RLS. */
  readonly authToken?: Redacted.Redacted | (() => string | Promise<string>) | undefined;
}
/** The service over a Neon HTTP client that the caller created. */
declare const fromClient: (client: NeonHttpClient, options?: FromClientOptions) => DrizzlePostgresHttpClient;
/** Creates the service with its own Neon HTTP client. HTTP holds no connections, so there is nothing to close. */
declare const make: (config: NeonHttpClientConfig) => Effect.Effect<DrizzlePostgresHttpClient, import("effect/sql/SqlError").SqlError, never>;
/** A layer with its own Neon HTTP client. */
declare const layer: (config: NeonHttpClientConfig) => Layer.Layer<DrizzlePostgresHttpClient, import("effect/sql/SqlError").SqlError, never>;
/** Like `layer`, with the settings read from Effect Config. */
declare const layerConfig: (config: Config.Wrap<NeonHttpClientConfig>) => Layer.Layer<DrizzlePostgresHttpClient, import("effect/sql/SqlError").SqlError | Config.ConfigError, never>;
/** A layer over a Neon HTTP client that the caller created. */
declare const layerFromClient: (client: NeonHttpClient, options?: FromClientOptions) => Layer.Layer<DrizzlePostgresHttpClient, never, never>;
//#endregion
export { DrizzlePostgresHttpClient, FromClientOptions, HttpQuery, HttpStatement, HttpStatementOptions, NeonHttpClientConfig, TypeId, fromClient, layer, layerConfig, layerFromClient, make, neon_http_client_d_exports };