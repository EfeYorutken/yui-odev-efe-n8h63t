//#region src/compat/vercel.ts
/** Graft the surface onto a pool instance. Returns the notifier the pool calls on every
*  release() — listener errors never break the pool. */
function installVercelCompat(pool, idleTimeoutMillis) {
	const listeners = /* @__PURE__ */ new Map();
	const surface = pool;
	surface.options = { idleTimeoutMillis };
	surface.on = (event, listener) => {
		const arr = listeners.get(event) ?? [];
		arr.push(listener);
		listeners.set(event, arr);
		return pool;
	};
	return () => {
		const arr = listeners.get("release");
		if (arr) for (const l of arr) try {
			l();
		} catch {}
	};
}
//#endregion
export { installVercelCompat };
