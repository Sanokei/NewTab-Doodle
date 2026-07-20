// Pure inventory math. No KAPLAY / DOM. Tested in inventory.logic.test.js.
// The inventory is { seeds:{id:qty}, crops:{id:qty}, items:{id:qty} }.
// Both operations return a fresh copy and never mutate the input.

const CATEGORIES = ['seeds', 'crops', 'items'];

// Shallow-clone the inventory so callers can swap it in atomically without
// aliasing the previous object (input is never mutated).
function cloneInv(inv) {
	return {
		seeds: { ...(inv?.seeds ?? {}) },
		crops: { ...(inv?.crops ?? {}) },
		items: { ...(inv?.items ?? {}) },
	};
}

// Add `qty` of `id` to `category`. Always ok; creates the key or sums onto it.
// A non-positive/invalid qty or unknown category leaves the inventory unchanged.
export function addItem(inv, category, id, qty) {
	const next = cloneInv(inv);
	if (!CATEGORIES.includes(category) || !id || !Number.isFinite(qty) || qty <= 0) {
		return { ok: true, inv: next };
	}
	next[category][id] = (next[category][id] || 0) + qty;
	return { ok: true, inv: next };
}

// Remove `qty` of `id` from `category`. ok only if the current count >= qty.
// On ok, subtract (and delete the key when it hits 0). Never goes negative.
export function removeItem(inv, category, id, qty) {
	const next = cloneInv(inv);
	if (!CATEGORIES.includes(category) || !id || !Number.isFinite(qty) || qty <= 0) {
		return { ok: false, inv: next };
	}
	const have = next[category][id] || 0;
	if (have < qty) return { ok: false, inv: next };
	const left = have - qty;
	if (left === 0) delete next[category][id];
	else next[category][id] = left;
	return { ok: true, inv: next };
}
