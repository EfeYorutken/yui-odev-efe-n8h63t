import { addBrand } from "../brand.js";
import { Pool } from "../pool.js";
//#region src/compat/kysely.ts
const NEEDS_SESSION = /^\s*(?:begin|start\s+transaction)\b|\bpg_backend_pid\s*\(/i;
var StatementNames = class {
	#byText = /* @__PURE__ */ new Map();
	#next = 0;
	opts(sql) {
		let o = this.#byText.get(sql);
		if (o === void 0) {
			o = {
				mode: "object",
				name: `_k${(this.#next++).toString(36)}`
			};
			this.#byText.set(sql, o);
		}
		return o;
	}
};
const UNNAMED = { mode: "object" };
/** The client a lease hands to Kysely: pg's `PoolClient` surface, as far as PostgresDialect uses it. */
var KyselyClient = class {
	/** Read by PostgresDialect for its abort strategies; absent, so it asks the server (and the lease pins). */
	processID = void 0;
	#pool;
	#names;
	#held = null;
	#pinning = null;
	constructor(pool, names = null) {
		this.#pool = pool;
		this.#names = names;
	}
	query(q, params = []) {
		if (q instanceof KyselyCursor) return q._attach(this);
		const opts = this.#names ? this.#names.opts(q) : UNNAMED;
		const held = this.#held;
		if (held) return held.conn.query(q, params, opts);
		if (NEEDS_SESSION.test(q)) return this._hold().then((h) => h.conn.query(q, params, opts));
		return this.#pool.query(q, params, opts);
	}
	/** Return the lease. `destroy` (Kysely passes it after a failed ROLLBACK) closes a held connection
	*  instead of returning it to the pool. */
	release(destroy) {
		const held = this.#held;
		this.#held = null;
		this.#pinning = null;
		if (!held) return;
		if (destroy) held.conn.end().catch(() => {}).finally(held.release);
		else held.release();
	}
	/** @internal The held connection, if the lease has one. */
	get _conn() {
		return this.#held?.conn ?? null;
	}
	/** @internal Check a connection out for the rest of the lease. */
	_hold() {
		return this.#pinning ??= this.#pool.connect().then((h) => {
			this.#held = {
				conn: h.client,
				release: h.release
			};
			return this.#held;
		});
	}
	/** @internal */
	get _pool() {
		return this.#pool;
	}
};
/** pg-cursor's surface for PostgresDialect's `cursor` option, which `.stream()` needs. Rows arrive in the
*  chunk size Kysely asks for on the first read. */
var KyselyCursor = class {
	#sql;
	#params;
	#client = null;
	#cursor = null;
	constructor(sql, params = []) {
		this.#sql = sql;
		this.#params = [...params];
	}
	/** @internal Called by KyselyClient.query(cursor). */
	_attach(client) {
		this.#client = client;
		return this;
	}
	async read(rowCount) {
		const client = this.#client;
		if (!client) throw new Error("@drizzle/postgres: pass the Cursor to client.query() before reading it");
		const opts = {
			sql: this.#sql,
			params: this.#params,
			fetchSize: rowCount,
			mode: "object"
		};
		this.#cursor ??= client._conn ? client._conn.cursor(opts) : client._pool.cursor(opts);
		return await this.#cursor.next() ?? [];
	}
	async close() {
		await this.#cursor?.close();
	}
};
/** pg's `Pool` surface, as far as PostgresDialect uses it. */
var KyselyPool = class {
	/** The driver pool underneath, for anything Kysely doesn't cover (pool.query, stats, …). */
	pool;
	#names;
	constructor(pool, options = {}) {
		this.pool = pool;
		this.#names = options.autoName ?? pool.prepare ? new StatementNames() : null;
	}
	/** Read by PostgresDialect only to build a control client, which this pool doesn't offer. */
	get options() {
		return this.pool.options;
	}
	/** A lease: no connection is checked out until the lease needs one session (see the file header). */
	async connect() {
		return new KyselyClient(this.pool, this.#names);
	}
	end() {
		return this.pool.end();
	}
};
/** Create a pool for Kysely's PostgresDialect. Accepts a config or a `postgres://…` connection string;
*  `int8` defaults to 'string', as Kysely's types expect. */
function createPool(config = {}, options) {
	return new KyselyPool(new Pool({
		int8: "string",
		...typeof config === "string" ? { url: config } : config
	}), options);
}
addBrand(StatementNames, "StatementNames");
addBrand(KyselyClient, "KyselyClient");
addBrand(KyselyCursor, "KyselyCursor");
addBrand(KyselyPool, "KyselyPool");
//#endregion
export { KyselyCursor as Cursor, KyselyCursor, KyselyClient, KyselyPool, createPool };
