import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import * as Layer from "effect/Layer";
declare namespace deno_transport_d_exports {
  export { DrizzlePostgresTransport, layer };
}
/** Dials and cancels through Deno.connect. */
declare const layer: Layer.Layer<DrizzlePostgresTransport, never, never>;
//#endregion
export { DrizzlePostgresTransport, deno_transport_d_exports, layer };