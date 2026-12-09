import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import * as Layer from "effect/Layer";
declare namespace cf_transport_d_exports {
  export { DrizzlePostgresTransport, layer };
}
/** Dials and cancels through cloudflare:sockets. */
declare const layer: Layer.Layer<DrizzlePostgresTransport, never, never>;
//#endregion
export { DrizzlePostgresTransport, cf_transport_d_exports, layer };