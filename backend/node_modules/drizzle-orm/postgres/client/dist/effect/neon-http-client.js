import { __exportAll } from "../_virtual/_rolldown/runtime.js";
import { NeonHttpClient } from "../neon-http.js";
import { toSqlError } from "./shared.js";
import { DrizzlePostgresHttpClient, TypeId, fromClient as fromClient$1, layerFromClient as layerFromClient$1 } from "./DrizzlePostgresHttpClient.js";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";
//#region src/effect/neon-http-client.ts
var neon_http_client_exports = /* @__PURE__ */ __exportAll({
	DrizzlePostgresHttpClient: () => DrizzlePostgresHttpClient,
	TypeId: () => TypeId,
	fromClient: () => fromClient,
	layer: () => layer,
	layerConfig: () => layerConfig,
	layerFromClient: () => layerFromClient,
	make: () => make
});
const hostOf = (config) => {
	if (config.host) return config.host;
	try {
		return config.url ? new URL(Redacted.value(config.url)).hostname : void 0;
	} catch {
		return;
	}
};
/** The service over a Neon HTTP client that the caller created. */
const fromClient = (client, options) => fromClient$1("neon", client, options);
/** Creates the service with its own Neon HTTP client. HTTP holds no connections, so there is nothing to close. */
const make = (config) => Effect.try({
	try: () => {
		const { url, password, authToken, spanAttributes, ...rest } = config;
		const client = new NeonHttpClient({
			...rest,
			url: url && Redacted.value(url),
			password: password && Redacted.value(password),
			authToken: Redacted.isRedacted(authToken) ? Redacted.value(authToken) : authToken
		});
		return fromClient$1("neon", client, {
			spanAttributes,
			host: hostOf(config)
		});
	},
	catch: (e) => toSqlError(e, "connect")
});
/** A layer with its own Neon HTTP client. */
const layer = (config) => Layer.effect(DrizzlePostgresHttpClient, make(config));
/** Like `layer`, with the settings read from Effect Config. */
const layerConfig = (config) => Layer.effect(DrizzlePostgresHttpClient, Effect.flatMap(Config.unwrap(config), make));
/** A layer over a Neon HTTP client that the caller created. */
const layerFromClient = (client, options) => layerFromClient$1("neon", client, options);
//#endregion
export { DrizzlePostgresHttpClient, TypeId, fromClient, layer, layerConfig, layerFromClient, make, neon_http_client_exports };
