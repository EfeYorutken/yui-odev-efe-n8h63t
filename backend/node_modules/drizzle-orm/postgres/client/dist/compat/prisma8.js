import { addBrand } from "../brand.js";
import { resolveUrl } from "../url.js";
import { Pool } from "../pool.js";
//#region src/compat/prisma8.ts
const BEGINS = /^\s*(?:begin|start\s+transaction)\b/i;
const MAX_FREE_LEASES = 1024;
/** A lease, the client Prisma gets from pool.connect(): pg's `PoolClient` surface, as far as Prisma uses it. */
var PrismaPgClient = class {
	#pool;
	#free;
	#held = null;
	#holding = null;
	#leased = true;
	#reusable = true;
	constructor(pool, free = null) {
		this.#pool = pool;
		this.#free = free;
	}
	query(config, values) {
		if (typeof config === "object" && typeof config.submit === "function") return Promise.reject(/* @__PURE__ */ new Error("@drizzle/postgres: compat-prisma8 does not support cursors; Prisma reads the rows in one piece instead"));
		const text = typeof config === "string" ? config : config.text;
		const params = [...(typeof config === "string" ? values : config.values) ?? []];
		const opts = { mode: "object" };
		const name = typeof config === "string" ? void 0 : config.name;
		if (name) opts.name = name;
		const held = this.#held;
		if (held) return held.conn.query(text, params, opts);
		if (BEGINS.test(text)) return this.#hold().then((h) => h.conn.query(text, params, opts));
		return this.#pool.query(text, params, opts);
	}
	/** Return the lease. `destroy` (Prisma passes it for a connection it gave up on) closes a held connection
	*  instead of returning it to the pool, and the lease is not reused. */
	release(destroy) {
		if (!this.#leased) return;
		this.#leased = false;
		const held = this.#held;
		this.#held = null;
		this.#holding = null;
		if (held) {
			if (destroy) held.conn.end().catch(() => {}).finally(held.release);
			else held.release();
		}
		if (destroy) this.#reusable = false;
		if (this.#reusable && this.#free && this.#free.length < MAX_FREE_LEASES) this.#free.push(this);
	}
	/** pg clients are EventEmitters; Prisma subscribes to 'error' and 'end', which a lease never emits (its
	*  failures arrive as rejected queries). */
	on() {
		return this;
	}
	off() {
		return this;
	}
	removeListener() {
		return this;
	}
	/** @internal Hand a reused lease out again. */
	_lease() {
		this.#leased = true;
		return this;
	}
	#hold() {
		return this.#holding ??= this.#pool.connect().then((h) => this.#held = {
			conn: h.client,
			release: h.release
		});
	}
};
/** pg's `Pool` surface, as far as Prisma 8 uses it. */
var PrismaPgPool = class {
	/** The driver pool underneath, for anything Prisma doesn't cover (stats, …). */
	pool;
	#free = [];
	constructor(pool) {
		this.pool = pool;
	}
	get totalCount() {
		return this.pool.size;
	}
	get idleCount() {
		return this.pool.idleCount;
	}
	get waitingCount() {
		return this.pool.waiting;
	}
	get options() {
		return this.pool.options;
	}
	/** A lease: no connection is checked out until the lease sends BEGIN (see the file header). */
	async connect() {
		return this.#free.pop()?._lease() ?? new PrismaPgClient(this.pool, this.#free);
	}
	end() {
		return this.pool.end();
	}
	on() {
		return this;
	}
};
/** Create a pool for Prisma 8's `postgres({ binding: { kind: 'pgPool', pool } })`. Accepts a config or a
*  `postgres://…` connection string. Every value decodes to server text, and every session starts with
*  Prisma's settings (DateStyle=ISO is the driver's default; lc_monetary=C is added to `options`). */
function createPool(config = {}) {
	const c = resolveUrl(typeof config === "string" ? { url: config } : config);
	const options = c.options && /lc_monetary/i.test(c.options) ? c.options : [c.options, "-c lc_monetary=C"].filter(Boolean).join(" ");
	return new PrismaPgPool(new Pool({
		...c,
		textValues: true,
		options
	}));
}
addBrand(PrismaPgClient, "PrismaPgClient");
addBrand(PrismaPgPool, "PrismaPgPool");
//#endregion
export { PrismaPgClient, PrismaPgPool, createPool };
