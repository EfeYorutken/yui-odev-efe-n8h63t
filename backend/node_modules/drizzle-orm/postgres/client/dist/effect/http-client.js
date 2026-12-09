import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { HttpClient } from "../http.js";
import { toSqlError } from "./shared.js";
import { DrizzlePostgresHttpClient, TypeId, fromClient as fromClient$1, layerFromClient as layerFromClient$1 } from "./DrizzlePostgresHttpClient.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
//#region src/effect/http-client.ts
var http_client_exports = /* @__PURE__ */ __exportAll({
	DrizzlePostgresHttpClient: () => DrizzlePostgresHttpClient,
	TypeId: () => TypeId,
	fromClient: () => fromClient,
	layer: () => layer,
	layerConfig: () => layerConfig,
	layerFromClient: () => layerFromClient,
	make: () => make
});
const hostOf = (url) => {
	try {
		return new URL(url).host;
	} catch {
		return;
	}
};
/** The service over a gateway client that the caller created. */
const fromClient = (client, options) => fromClient$1("gateway", client, options);
/** Creates the service with its own gateway client. HTTP holds no connections, so there is nothing to close. */
const make = (config) => Effect.try({
	try: () => {
		const { token, spanAttributes, ...rest } = config;
		const client = new HttpClient({
			...rest,
			token: Redacted.isRedacted(token) ? Redacted.value(token) : token
		});
		return fromClient$1("gateway", client, {
			spanAttributes,
			host: hostOf(config.url)
		});
	},
	catch: (e) => toSqlError(e, "connect")
});
/** A layer with its own gateway client. */
const layer = (config) => Layer.effect(DrizzlePostgresHttpClient, make(config));
/** Like `layer`, with the settings read from Effect Config. */
const layerConfig = (config) => Layer.effect(DrizzlePostgresHttpClient, Effect.flatMap(Config.unwrap(config), make));
/** A layer over a gateway client that the caller created. */
const layerFromClient = (client, options) => layerFromClient$1("gateway", client, options);
//#endregion
export { DrizzlePostgresHttpClient, TypeId, fromClient, http_client_exports, layer, layerConfig, layerFromClient, make };
