
import { mkdirSync } from "fs";
import { join } from "path";
import process from "node:process";
import os from "node:os";
import { exec } from "node:child_process";
import path$1 from "node:path";
import { access, readFile } from "fs/promises";
import { X509Certificate } from "node:crypto";
//#region ../node_modules/.pnpm/env-paths@3.0.0/node_modules/env-paths/index.js
const homedir = os.homedir();
const tmpdir = os.tmpdir();
const { env } = process;
const macos = (name) => {
	const library = path$1.join(homedir, "Library");
	return {
		data: path$1.join(library, "Application Support", name),
		config: path$1.join(library, "Preferences", name),
		cache: path$1.join(library, "Caches", name),
		log: path$1.join(library, "Logs", name),
		temp: path$1.join(tmpdir, name)
	};
};
const windows = (name) => {
	const appData = env.APPDATA || path$1.join(homedir, "AppData", "Roaming");
	const localAppData = env.LOCALAPPDATA || path$1.join(homedir, "AppData", "Local");
	return {
		data: path$1.join(localAppData, name, "Data"),
		config: path$1.join(appData, name, "Config"),
		cache: path$1.join(localAppData, name, "Cache"),
		log: path$1.join(localAppData, name, "Log"),
		temp: path$1.join(tmpdir, name)
	};
};
const linux = (name) => {
	const username = path$1.basename(homedir);
	return {
		data: path$1.join(env.XDG_DATA_HOME || path$1.join(homedir, ".local", "share"), name),
		config: path$1.join(env.XDG_CONFIG_HOME || path$1.join(homedir, ".config"), name),
		cache: path$1.join(env.XDG_CACHE_HOME || path$1.join(homedir, ".cache"), name),
		log: path$1.join(env.XDG_STATE_HOME || path$1.join(homedir, ".local", "state"), name),
		temp: path$1.join(tmpdir, username, name)
	};
};
function envPaths(name, { suffix = "nodejs" } = {}) {
	if (typeof name !== "string") throw new TypeError(`Expected a string, got ${typeof name}`);
	if (suffix) name += `-${suffix}`;
	if (process.platform === "darwin") return macos(name);
	if (process.platform === "win32") return windows(name);
	return linux(name);
}
//#endregion
//#region src/utils/certs.ts
function runCommand(command, options = {}) {
	return new Promise((resolve) => {
		exec(command, options, (error) => {
			return resolve({ exitCode: error?.code ?? 0 });
		});
	});
}
function isCertValid(certPem) {
	try {
		const cert = new X509Certificate(certPem);
		const now = /* @__PURE__ */ new Date();
		return now >= new Date(cert.validFrom) && now <= new Date(cert.validTo);
	} catch {
		return false;
	}
}
const certs = async () => {
	if ((await runCommand("mkcert --help")).exitCode === 0) {
		const p = envPaths("drizzle-studio", { suffix: "" });
		mkdirSync(p.data, { recursive: true });
		const keyPath = join(p.data, "localhost-key.pem");
		const certPath = join(p.data, "localhost.pem");
		let needsCreate = false;
		try {
			await Promise.all([access(keyPath), access(certPath)]);
			if (!isCertValid(await readFile(certPath, { encoding: "utf-8" }))) needsCreate = true;
		} catch {
			needsCreate = true;
		}
		if (needsCreate) await runCommand(`mkcert localhost`, { cwd: p.data });
		const [key, cert] = await Promise.all([readFile(keyPath, { encoding: "utf-8" }), readFile(certPath, { encoding: "utf-8" })]);
		return key && cert ? {
			key,
			cert
		} : null;
	}
	return null;
};
//#endregion
export { certs };
