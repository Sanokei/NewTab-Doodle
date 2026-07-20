// Tiny pub/sub event bus. PURE (no KAPLAY / DOM / chrome) so it is unit-testable.
// Systems never import each other; they communicate only through this bus + shared state.
// Event names are the contract — see js/core/CONTRACTS.md.

export function createBus() {
	const handlers = new Map(); // event -> Set<fn>

	function on(event, fn) {
		if (!handlers.has(event)) handlers.set(event, new Set());
		handlers.get(event).add(fn);
		return () => off(event, fn);
	}

	function off(event, fn) {
		const set = handlers.get(event);
		if (set) set.delete(fn);
	}

	function once(event, fn) {
		const un = on(event, (payload) => {
			un();
			fn(payload);
		});
		return un;
	}

	function emit(event, payload) {
		const set = handlers.get(event);
		if (!set) return;
		// copy so handlers may unsubscribe during dispatch
		for (const fn of [...set]) {
			try {
				fn(payload);
			} catch (err) {
				console.error(`bus: handler for "${event}" threw`, err);
			}
		}
	}

	function clear() {
		handlers.clear();
	}

	function listenerCount(event) {
		return handlers.get(event)?.size ?? 0;
	}

	return { on, off, once, emit, clear, listenerCount };
}

// Shared singleton used by the game at runtime.
export const bus = createBus();
