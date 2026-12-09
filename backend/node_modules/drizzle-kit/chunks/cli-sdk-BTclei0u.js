
import { _ as runPull, c as prepareGenerate, d as prepareUp, g as runGenerate, h as runExport, l as preparePull, m as runCheck, o as prepareCheck, s as prepareExport, u as preparePush, v as runPush, y as runUp } from "./schema-DGFbUu6b.js";
import { C as errorToEnvelope, Ht as runWithCliContext } from "./errors-CwHut8V4.js";
//#region src/cli-sdk/check.ts
const check = (opts) => runWithCliContext({
	output: "json",
	interactive: false
}, async () => {
	try {
		const cfg = await prepareCheck(opts);
		return await runCheck(cfg);
	} catch (e) {
		return errorToEnvelope(e);
	}
});
//#endregion
//#region src/cli-sdk/export.ts
const exportSql = (opts) => runWithCliContext({
	output: "json",
	interactive: false
}, async () => {
	try {
		const cfg = await prepareExport(opts);
		return await runExport(cfg);
	} catch (e) {
		return errorToEnvelope(e);
	}
});
//#endregion
//#region src/cli-sdk/generate.ts
const generate = (opts) => runWithCliContext({
	output: "json",
	interactive: false
}, async () => {
	try {
		const cfg = await prepareGenerate(opts);
		return await runGenerate(cfg);
	} catch (e) {
		return errorToEnvelope(e);
	}
});
//#endregion
//#region src/cli-sdk/pull.ts
const pull = (opts) => runWithCliContext({
	output: "json",
	interactive: false
}, async () => {
	try {
		const cfg = await preparePull(opts);
		return await runPull(cfg);
	} catch (e) {
		return errorToEnvelope(e);
	}
});
//#endregion
//#region src/cli-sdk/push.ts
const push = (opts) => runWithCliContext({
	output: "json",
	interactive: false
}, async () => {
	try {
		const cfg = await preparePush(opts);
		return await runPush(cfg);
	} catch (e) {
		return errorToEnvelope(e);
	}
});
//#endregion
//#region src/cli-sdk/up.ts
const up = (opts) => runWithCliContext({
	output: "json",
	interactive: false
}, async () => {
	try {
		const cfg = await prepareUp(opts);
		return await runUp(cfg);
	} catch (e) {
		return errorToEnvelope(e);
	}
});
//#endregion
export { exportSql as a, generate as i, push as n, check as o, pull as r, up as t };
