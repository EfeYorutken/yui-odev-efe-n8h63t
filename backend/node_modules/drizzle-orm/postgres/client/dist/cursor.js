import { addBrand } from "./brand.js";
//#region src/cursor.ts
let cursorSeq = 0;
var Cursor = class {
	acquire;
	opts;
	state = "idle";
	err = null;
	lease = null;
	name = `_postgres_c${cursorSeq++}`;
	idleTimer = null;
	deadline = null;
	opening = null;
	fetching = false;
	constructor(acquire, opts) {
		this.acquire = acquire;
		this.opts = opts;
	}
	get idleMs() {
		return this.opts.idleTimeoutMs ?? 3e5;
	}
	/** Acquire + BEGIN + guards + DECLARE. Idempotent; next() calls it lazily. */
	open() {
		if (this.err) return Promise.reject(this.err);
		if (this.state !== "idle") return this.opening ?? Promise.resolve();
		this.state = "open";
		this.opening = (async () => {
			const lease = await this.acquire();
			this.lease = lease;
			try {
				const { conn } = lease;
				await conn.query(this.opts.snapshot ? "begin isolation level repeatable read read only" : "begin");
				if (this.idleMs > 0) await conn.query(`set local idle_in_transaction_session_timeout = ${Math.floor(this.idleMs)}`);
				if (this.opts.fullScan) await conn.query("set local cursor_tuple_fraction = 1.0");
				if (this.opts.snapshot) await conn.query(`set transaction snapshot '${this.opts.snapshot.replace(/'/g, "''")}'`);
				await conn.query(`declare ${this.name} no scroll cursor for ${this.opts.sql}`, this.opts.params ?? []);
				if (this.opts.maxDurationMs) this.deadline = setTimeout(() => {
					this.abort(`cursor exceeded maxDurationMs (${this.opts.maxDurationMs}ms)`);
				}, this.opts.maxDurationMs);
			} catch (e) {
				await this.cleanup(e);
				throw e;
			}
		})();
		return this.opening;
	}
	/** The next batch (up to fetchSize rows), or null when exhausted (auto-closed). */
	async next() {
		if (this.err) throw this.err;
		if (this.state === "done") return null;
		if (this.state === "idle") await this.open();
		else if (this.opening) await this.opening;
		if (this.err) throw this.err;
		if (this.idleTimer) {
			clearTimeout(this.idleTimer);
			this.idleTimer = null;
		}
		this.fetching = true;
		let rows;
		try {
			rows = (await this.lease.conn.query(`fetch ${Math.max(1, this.opts.fetchSize ?? 5e3)} from ${this.name}`, [], {
				mode: this.opts.mode ?? "object",
				...this.opts.shape ? { shape: this.opts.shape } : {}
			})).rows;
		} catch (e) {
			await this.cleanup(this.err ?? e);
			throw this.err;
		} finally {
			this.fetching = false;
		}
		if (rows.length < Math.max(1, this.opts.fetchSize ?? 5e3)) {
			if (rows.length === 0) {
				await this.close();
				return null;
			}
			await this.close();
			return rows;
		}
		if (this.idleMs > 0) this.idleTimer = setTimeout(() => {
			this.abort(`cursor idle for ${this.idleMs}ms — consumer stopped calling next()`);
		}, this.idleMs);
		return rows;
	}
	/** Early termination: CLOSE + COMMIT + release. Idempotent; safe after errors. */
	async close() {
		if (this.state === "done") return;
		const wasOpen = this.state === "open" && !!this.lease;
		this.state = "done";
		this.clearTimers();
		if (wasOpen && !this.err) {
			const { conn } = this.lease;
			try {
				await conn.query(`close ${this.name}`);
				await conn.query("commit");
			} catch {
				try {
					await conn.query("rollback");
				} catch {}
			}
		}
		this.lease?.release();
		this.lease = null;
	}
	async abort(why) {
		if (this.state === "done" || this.err) return;
		await this.cleanup(new Error(why));
	}
	async cleanup(e) {
		this.err = e;
		this.state = "done";
		this.clearTimers();
		if (this.lease) {
			const { conn } = this.lease;
			if (!this.fetching) try {
				await conn.query("rollback");
			} catch {}
			else try {
				await conn.end();
			} catch {}
			this.lease.release();
			this.lease = null;
		}
	}
	clearTimers() {
		if (this.idleTimer) {
			clearTimeout(this.idleTimer);
			this.idleTimer = null;
		}
		if (this.deadline) {
			clearTimeout(this.deadline);
			this.deadline = null;
		}
	}
	/** Drain the rest of the cursor into ONE array (exact-size, single final copy — batches are
	*  collected by reference, never spread). Called mid-iteration it returns the REMAINING rows;
	*  after exhaustion it returns []. */
	async all() {
		const batches = [];
		let total = 0;
		for (;;) {
			const b = await this.next();
			if (b === null) break;
			batches.push(b);
			total += b.length;
		}
		const rows = new Array(total);
		let i = 0;
		for (const b of batches) for (const r of b) rows[i++] = r;
		return rows;
	}
	/** Alias for all(). */
	drain() {
		return this.all();
	}
	/** Iterate BATCHES (`for await (const batch of cur.batches())`). Break/throw closes the cursor. */
	async *batches() {
		try {
			for (;;) {
				const b = await this.next();
				if (b === null) return;
				yield b;
			}
		} finally {
			await this.close();
		}
	}
	/** Iterate ROWS (`for await (const row of cursor)`) — batching stays internal.
	*  Break/throw closes the cursor. Use batches() or next() for batch-wise consumption. */
	async *[Symbol.asyncIterator]() {
		try {
			for (;;) {
				const b = await this.next();
				if (b === null) return;
				yield* b;
			}
		} finally {
			await this.close();
		}
	}
};
addBrand(Cursor, "Cursor");
//#endregion
export { Cursor };
