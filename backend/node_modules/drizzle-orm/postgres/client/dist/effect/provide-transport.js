import { layer, layerConfig, make } from "./core-client.js";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
//#region src/effect/provide-transport.ts
const provideTransport = (transport) => ({
	/** Creates a client with its own pool. The pool opens now and ends when the scope closes. */
	make: (config) => Effect.provide(make(config), transport),
	/** A layer with its own pool, opened when the layer is built and ended when its scope closes. */
	layer: (config) => layer(config).pipe(Layer.provide(transport)),
	/** Like `layer`, with the settings read from Effect Config. */
	layerConfig: (config) => layerConfig(config).pipe(Layer.provide(transport))
});
//#endregion
export { provideTransport };
