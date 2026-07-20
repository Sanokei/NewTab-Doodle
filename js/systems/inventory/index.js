// System: inventory — owns state.inventory and renders the seed-selection bar.
// See js/core/CONTRACTS.md. Pure math lives in inventory.logic.js.
import { addItem, removeItem } from './inventory.logic.js';

const SLOT = 40; // slot square size (px)
const GAP = 8; // gap between slots
const MARGIN_BOTTOM = 44; // distance of slot center from the canvas bottom

export default function init(ctx) {
	const { k, bus, state, catalog } = ctx;
	const cropIds = Object.keys(catalog.CROPS);

	// --- state mutations (bus-driven) ------------------------------------
	bus.on('inventory:add', ({ category, id, qty } = {}) => {
		const r = addItem(state.inventory, category, id, qty);
		state.inventory = r.inv;
		bus.emit('inventory:changed', { inventory: state.inventory });
		ctx.save.schedule();
	});

	bus.on('inventory:remove', ({ category, id, qty, cb } = {}) => {
		const r = removeItem(state.inventory, category, id, qty);
		if (r.ok) {
			state.inventory = r.inv;
			bus.emit('inventory:changed', { inventory: state.inventory });
			ctx.save.schedule();
		}
		if (cb) cb(r.ok);
	});

	bus.on('inventory:selectSeed', ({ type } = {}) => {
		if (!catalog.CROPS[type]) return;
		state.selectedSeed = type;
		bus.emit('inventory:changed', { inventory: state.inventory });
	});

	// --- seed bar view ---------------------------------------------------
	// One slot per crop, laid out as a centered row near the canvas bottom.
	const rowWidth = cropIds.length * SLOT + (cropIds.length - 1) * GAP;
	const startX = Math.round((k.width() - rowWidth) / 2);
	const y = k.height() - MARGIN_BOTTOM;

	const slots = cropIds.map((id, i) => {
		const cx = startX + i * (SLOT + GAP) + SLOT / 2;
		return buildSlot(k, catalog, bus, id, cx, y);
	});

	function refresh() {
		for (const slot of slots) slot.refresh(state);
	}

	bus.on('inventory:changed', refresh);
	bus.on('scene:ready', refresh);
	refresh();
}

// Build one clickable seed slot. Returns { refresh(state) } to re-sync count/highlight.
function buildSlot(k, catalog, bus, id, cx, cy) {
	const crop = catalog.CROPS[id];
	const half = SLOT / 2;

	// Highlight outline behind the square (shown only for the selected seed).
	const highlight = k.add([
		k.rect(SLOT + 6, SLOT + 6, { radius: 5 }),
		k.pos(cx, cy),
		k.anchor('center'),
		k.color(255, 244, 170),
		k.z(catalog.LAYERS.HUD),
		k.opacity(0),
	]);

	// The colored crop square — also the click target.
	const square = k.add([
		k.rect(SLOT, SLOT, { radius: 4 }),
		k.pos(cx, cy),
		k.anchor('center'),
		k.color(crop.color[0], crop.color[1], crop.color[2]),
		k.area(),
		k.z(catalog.LAYERS.HUD + 1),
	]);

	square.onClick(() => {
		bus.emit('inventory:selectSeed', { type: id });
		bus.emit('tool:select', { tool: 'seed' });
	});

	// Owned-seed count, bottom-right of the square.
	const countLabel = k.add([
		k.text('0', { size: 13 }),
		k.pos(cx + half - 3, cy + half - 3),
		k.anchor('botright'),
		k.color(20, 20, 20),
		k.z(catalog.LAYERS.HUD + 2),
	]);

	return {
		refresh(state) {
			const owned = state.inventory?.seeds?.[id] || 0;
			countLabel.text = String(owned);
			highlight.opacity = state.selectedSeed === id ? 1 : 0;
		},
	};
}
