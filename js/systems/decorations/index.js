// System: decorations — buy & place decorative props. Owns state.decorations.
// Self-contained placement: draws its own "Decor" button + palette panel and does NOT
// rely on the interaction system. See js/core/CONTRACTS.md.
import { cost, canPlace } from './decorations.logic.js';

export default function init(ctx) {
	const { k, bus, state, grid, catalog, stateMod, save } = ctx;
	const DECOR = catalog.DECORATIONS;
	const { TILE } = grid;

	// --- render existing + newly placed decorations on the DECOR layer ---
	function renderOne({ type, col, row }) {
		const def = DECOR[type];
		if (!def) return;
		const { x, y } = grid.gridToWorld(col, row);
		k.add([
			k.rect(TILE * 0.7, TILE * 0.7, { radius: 4 }),
			k.pos(x, y),
			k.anchor('center'),
			k.color(...def.color),
			k.outline(2, k.rgb(30, 30, 30)),
			k.z(catalog.LAYERS.DECOR),
			'decoration',
		]);
	}

	for (const d of state.decorations) renderOne(d);

	// --- self-contained palette UI ---
	const W = k.width();
	const H = k.height();
	const BTN_W = 78;
	const BTN_H = 30;
	const BTN_X = W - BTN_W - 12;
	const BTN_Y = H - BTN_H - 12;

	const PANEL_W = 190;
	const ROW_H = 30;
	const PANEL_PAD = 10;
	const entries = Object.keys(DECOR);
	const PANEL_H = PANEL_PAD * 2 + entries.length * ROW_H;
	const PANEL_X = W - PANEL_W - 12;
	const PANEL_Y = BTN_Y - 10 - PANEL_H;

	let open = false;
	let selected = null; // active decoration type to place
	let panelObjs = [];

	// The screen-space rectangles the palette occupies, so clicks on the UI never place.
	function uiRects() {
		const rects = [{ x: BTN_X, y: BTN_Y, w: BTN_W, h: BTN_H }];
		if (open) rects.push({ x: PANEL_X, y: PANEL_Y, w: PANEL_W, h: PANEL_H });
		return rects;
	}

	function pointInUi(x, y) {
		return uiRects().some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
	}

	function clearPanel() {
		for (const o of panelObjs) o.destroy();
		panelObjs = [];
	}

	function drawPanel() {
		clearPanel();
		panelObjs.push(
			k.add([
				k.rect(PANEL_W, PANEL_H, { radius: 6 }),
				k.pos(PANEL_X, PANEL_Y),
				k.color(28, 32, 26),
				k.outline(2, k.rgb(90, 110, 80)),
				k.opacity(0.96),
				k.z(catalog.LAYERS.PANEL),
				k.fixed(),
			]),
		);
		entries.forEach((type, i) => {
			const def = DECOR[type];
			const ry = PANEL_Y + PANEL_PAD + i * ROW_H;
			const isSel = selected === type;
			panelObjs.push(
				k.add([
					k.rect(PANEL_W - PANEL_PAD * 2, ROW_H - 4, { radius: 4 }),
					k.pos(PANEL_X + PANEL_PAD, ry),
					k.color(isSel ? 70 : 44, isSel ? 90 : 50, isSel ? 60 : 42),
					k.z(catalog.LAYERS.PANEL),
					k.fixed(),
				]),
			);
			panelObjs.push(
				k.add([
					k.rect(14, 14, { radius: 3 }),
					k.pos(PANEL_X + PANEL_PAD + 6, ry + (ROW_H - 4) / 2),
					k.anchor('left'),
					k.color(...def.color),
					k.z(catalog.LAYERS.PANEL),
					k.fixed(),
				]),
			);
			panelObjs.push(
				k.add([
					k.text(`${def.name} ${def.price}c`, { size: 13 }),
					k.pos(PANEL_X + PANEL_PAD + 28, ry + (ROW_H - 4) / 2),
					k.anchor('left'),
					k.color(235, 235, 225),
					k.z(catalog.LAYERS.PANEL),
					k.fixed(),
				]),
			);
		});
	}

	function openPanel() {
		open = true;
		bus.emit('panel:open', { id: 'decorations' });
		btnLabel.text = 'Close';
		drawPanel();
	}

	function closePanel() {
		open = false;
		selected = null;
		clearPanel();
		btnLabel.text = 'Decor';
		bus.emit('panel:closeAll');
	}

	// The "Decor" toggle button (bottom-right, HUD layer).
	k.add([
		k.rect(BTN_W, BTN_H, { radius: 6 }),
		k.pos(BTN_X, BTN_Y),
		k.color(58, 78, 52),
		k.outline(2, k.rgb(120, 150, 100)),
		k.z(catalog.LAYERS.HUD),
		k.fixed(),
	]);
	const btnLabel = k.add([
		k.text('Decor', { size: 15 }),
		k.pos(BTN_X + BTN_W / 2, BTN_Y + BTN_H / 2),
		k.anchor('center'),
		k.color(235, 235, 225),
		k.z(catalog.LAYERS.HUD),
		k.fixed(),
	]);

	// Another panel opening (shop/upgrades/settings) closes ours.
	bus.on('panel:open', ({ id } = {}) => {
		if (id !== 'decorations' && open) {
			open = false;
			selected = null;
			clearPanel();
			btnLabel.text = 'Decor';
		}
	});
	bus.on('panel:closeAll', () => {
		if (open) {
			open = false;
			selected = null;
			clearPanel();
			btnLabel.text = 'Decor';
		}
	});
	k.onKeyPress('escape', () => {
		if (open) closePanel();
	});

	// Single click handler: toggle button, select entry, or place on the farm.
	k.onClick(() => {
		const m = k.mousePos();

		// Toggle button.
		if (m.x >= BTN_X && m.x <= BTN_X + BTN_W && m.y >= BTN_Y && m.y <= BTN_Y + BTN_H) {
			if (open) closePanel();
			else openPanel();
			return;
		}

		if (!open) return;

		// Click inside the palette: maybe select an entry (never place).
		if (m.x >= PANEL_X && m.x <= PANEL_X + PANEL_W && m.y >= PANEL_Y && m.y <= PANEL_Y + PANEL_H) {
			entries.forEach((type, i) => {
				const rowTop = PANEL_Y + PANEL_PAD + i * ROW_H;
				if (m.y >= rowTop && m.y <= rowTop + ROW_H) {
					selected = type;
					drawPanel();
				}
			});
			return;
		}

		// Any other UI region: ignore.
		if (pointInUi(m.x, m.y)) return;

		// Placement on the farm requires an active selection.
		if (!selected) return;
		const type = selected;
		const { col, row } = grid.worldToGrid(m.x, m.y);
		if (!grid.inBounds(col, row, state.upgrades.plots)) return;
		if (!canPlace(state.decorations, col, row)) return;
		if (stateMod.getTile(state, col, row)?.crop) return;

		bus.emit('coins:spend', {
			amount: cost(DECOR, type),
			reason: 'decor',
			cb: (ok) => {
				if (!ok) return;
				const placed = { type, col, row };
				state.decorations.push(placed);
				renderOne(placed);
				save.schedule();
			},
		});
	});
}
