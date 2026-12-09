import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { nodeCancel, nodeTransport } from "../transport-node.js";
import { DrizzlePostgresTransport } from "./DrizzlePostgresTransport.js";
import * as Layer from "effect/Layer";
//#region src/effect/node-transport.ts
var node_transport_exports = /* @__PURE__ */ __exportAll({
	DrizzlePostgresTransport: () => DrizzlePostgresTransport,
	layer: () => layer
});
/** Dials with node:net and node:tls, and cancels with an out-of-band CancelRequest. */
const layer = Layer.succeed(DrizzlePostgresTransport, {
	connect: nodeTransport,
	cancel: nodeCancel
});
//#endregion
export { DrizzlePostgresTransport, layer, node_transport_exports };
