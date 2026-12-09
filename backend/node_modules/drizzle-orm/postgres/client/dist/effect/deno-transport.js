import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { denoTransport } from "../deno.js";
import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import * as Layer from "effect/Layer";
//#region src/effect/deno-transport.ts
var deno_transport_exports = /* @__PURE__ */ __exportAll({
	DrizzlePostgresTransport: () => DrizzlePostgresTransport,
	layer: () => layer
});
/** Dials and cancels through Deno.connect. */
const layer = Layer.succeed(DrizzlePostgresTransport, denoTransport);
//#endregion
export { DrizzlePostgresTransport, deno_transport_exports, layer };
