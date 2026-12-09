import { Transport } from "../types.js";
import * as Context from "effect/Context";
declare namespace DrizzlePostgresTransport_d_exports {
  export { DrizzlePostgresTransport };
}
/** How the pools of DrizzlePostgresClient dial the server and cancel a running query. */
interface DrizzlePostgresTransport extends Transport {}
declare const DrizzlePostgresTransport: Context.Service<DrizzlePostgresTransport, DrizzlePostgresTransport>;
//#endregion
export { DrizzlePostgresTransport, DrizzlePostgresTransport_d_exports };