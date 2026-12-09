import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import * as Layer from "effect/Layer";
declare namespace node_transport_d_exports {
  export { DrizzlePostgresTransport, layer };
}
/** Dials with node:net and node:tls, and cancels with an out-of-band CancelRequest. */
declare const layer: Layer.Layer<DrizzlePostgresTransport, never, never>;
//#endregion
export { DrizzlePostgresTransport, layer, node_transport_d_exports };