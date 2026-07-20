// System: shop — buy seeds + sell all crops in a modal panel. See js/core/CONTRACTS.md.
import { buyCost, sellValue } from './shop.logic.js';

export default function init(ctx) {
	const { k, bus, state, catalog } = ctx;
	const CROPS = catalog.CROPS;
	const Z = catalog.LAYERS.PANEL;

	const W = k.width();
	const H = k.height();
	const PANEL_W = 340;
	const PANEL_X = (W - PANEL_W) / 2;
	const PANEL_TOP = 60;
	const ROW_H = 30;

	let visible = false;
	let objects = []; // all panel objects, destroyed together on hide
	let sellLabel = null; // the [Sell all crops] button's text object, updated live

	function destroyPanel() {
		for (const o of objects) {
			if (o.exists()) k.destroy(o);
		}
		objects = [];
		sellLabel = null;
	}

	function add(comps) {
		const o = k.add(comps);
		objects.push(o);
		return o;
	}

	function currentSellTotal() {
		return sellValue(state.inventory.crops, CROPS);
	}

	function refreshSellTotal() {
		if (sellLabel && sellLabel.exists()) {
			sellLabel.text = `Sell all crops (+${currentSellTotal()}c)`;
		}
	}

	// A small clickable button: rect background + centered label. Returns the rect.
	function addButton(x, y, w, h, label, onClick) {
		const btn = add([
			k.rect(w, h, { radius: 4 }),
			k.pos(x, y),
			k.color(70, 120, 80),
			k.area(),
			k.fixed(),
			k.z(Z + 1),
		]);
		const text = add([
			k.text(label, { size: 14 }),
			k.pos(x + w / 2, y + h / 2),
			k.anchor('center'),
			k.color(255, 255, 255),
			k.fixed(),
			k.z(Z + 2),
		]);
		btn.onClick(onClick);
		return text;
	}

	function buildPanel() {
		destroyPanel();

		// Dim backdrop covering the whole canvas. Not clickable: KAPLAY fires onClick on
		// ALL overlapping areas (no topMostOnlyActivate in engine config), so a clickable
		// full-screen backdrop would also fire when the user clicks a Buy/Sell button on top
		// of it and close the panel mid-purchase. Closing is handled by the HUD toggle,
		// panel:closeAll, and Escape (core-owned).
		add([
			k.rect(W, H),
			k.pos(0, 0),
			k.color(0, 0, 0),
			k.opacity(0.55),
			k.fixed(),
			k.z(Z),
		]);

		// Panel card.
		const panelH = PANEL_TOP + 60 + Object.keys(CROPS).length * ROW_H + 90;
		add([
			k.rect(PANEL_W, panelH, { radius: 8 }),
			k.pos(PANEL_X, PANEL_TOP - 20),
			k.color(40, 44, 52),
			k.fixed(),
			k.z(Z),
		]);

		let y = PANEL_TOP;
		add([
			k.text('Shop', { size: 22 }),
			k.pos(W / 2, y),
			k.anchor('center'),
			k.color(240, 230, 180),
			k.fixed(),
			k.z(Z + 1),
		]);
		y += 40;

		// Buy section.
		add([
			k.text('Buy seeds', { size: 16 }),
			k.pos(PANEL_X + 16, y),
			k.color(200, 200, 200),
			k.fixed(),
			k.z(Z + 1),
		]);
		y += 26;

		for (const id of Object.keys(CROPS)) {
			const crop = CROPS[id];
			add([
				k.text(`${crop.name} — ${crop.seedPrice}c`, { size: 14 }),
				k.pos(PANEL_X + 16, y + 6),
				k.color(230, 230, 230),
				k.fixed(),
				k.z(Z + 1),
			]);
			addButton(PANEL_X + PANEL_W - 70, y, 54, 22, 'Buy', () => buySeed(id));
			y += ROW_H;
		}

		y += 20;

		// Sell section.
		add([
			k.text('Sell', { size: 16 }),
			k.pos(PANEL_X + 16, y),
			k.color(200, 200, 200),
			k.fixed(),
			k.z(Z + 1),
		]);
		y += 26;

		sellLabel = addButton(
			PANEL_X + 16,
			y,
			PANEL_W - 32,
			26,
			`Sell all crops (+${currentSellTotal()}c)`,
			sellAll,
		);
	}

	function buySeed(id) {
		bus.emit('coins:spend', {
			amount: buyCost(CROPS, id),
			reason: 'seed',
			cb: (ok) => {
				if (ok) {
					bus.emit('inventory:add', { category: 'seeds', id, qty: 1 });
					bus.emit('toast', { text: `Bought ${CROPS[id].name} seed` });
				}
			},
		});
	}

	function sellAll() {
		const crops = state.inventory.crops || {};
		let sold = false;
		for (const id of Object.keys(crops)) {
			const qty = crops[id];
			if (!CROPS[id] || !qty || qty <= 0) continue;
			bus.emit('coins:add', { amount: qty * CROPS[id].sellPrice, reason: 'sell' });
			bus.emit('inventory:remove', { category: 'crops', id, qty });
			sold = true;
		}
		if (sold) bus.emit('toast', { text: 'Sold crops' });
		refreshSellTotal();
	}

	function setVisible(v) {
		if (v === visible) return;
		visible = v;
		if (v) buildPanel();
		else destroyPanel();
	}

	bus.on('panel:open', ({ id }) => setVisible(id === 'shop'));
	bus.on('panel:closeAll', () => setVisible(false));
	bus.on('inventory:changed', () => {
		if (visible) refreshSellTotal();
	});
}
