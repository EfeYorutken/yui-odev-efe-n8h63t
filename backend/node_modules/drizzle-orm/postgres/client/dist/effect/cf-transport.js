import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { cfTransport } from "../cf.js";
import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import * as Layer from "effect/Layer";
//#region src/effect/cf-transport.ts
var cf_transport_exports = /* @__PURE__ */ __exportAll({
	DrizzlePostgresTransport: () => DrizzlePostgresTransport,
	layer: () => layer
});
/** Dials and cancels through cloudflare:sockets. */
const layer = Layer.succeed(DrizzlePostgresTransport, cfTransport);
//#endregion
export { DrizzlePostgresTransport, cf_transport_exports, layer };
