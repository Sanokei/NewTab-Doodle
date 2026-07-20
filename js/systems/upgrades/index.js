// System: upgrades — buy tool/plot upgrades in a modal panel. Owns state.upgrades.*.
// KAPLAY/DOM wiring lives here; pure logic is in upgrades.logic.js. See js/core/CONTRACTS.md.
import { isPurchased, applyUpgrade } from './upgrades.logic.js';

export default function init(ctx) {
	const { k, bus, state, catalog, save } = ctx;
	const { LAYERS, UPGRADES } = catalog;

	const entries = Object.entries(UPGRADES); // [id, def]

	// Layout. Canvas is 720x612 (see engine.js). Panel is centred.
	const PANEL_W = 460;
	const ROW_H = 64;
	const HEADER = 88;
	const FOOTER = 24;
	const PANEL_H = HEADER + entries.length * ROW_H + FOOTER;
	const panelX = (k.width() - PANEL_W) / 2;
	const panelY = (k.height() - PANEL_H) / 2;

	let visible = false;
	const rowObjs = []; // per-row dynamic objects (button/label) rebuilt on each refresh

	// Backdrop dims the whole screen and swallows clicks (closes on click).
	const backdrop = k.add([
		k.rect(k.width(), k.height()),
		k.pos(0, 0),
		k.color(0, 0, 0),
		k.opacity(0.55),
		k.area(),
		k.z(LAYERS.PANEL),
		k.fixed(),
		'upgrades-ui',
	]);
	const card = k.add([
		k.rect(PANEL_W, PANEL_H, { radius: 12 }),
		k.pos(panelX, panelY),
		k.color(244, 238, 222),
		k.outline(4, k.rgb(60, 48, 32)),
		k.area(),
		k.z(LAYERS.PANEL + 1),
		k.fixed(),
		'upgrades-ui',
	]);

	// Clicking outside the card closes the panel. Two gotchas drive this shape:
	// (1) hidden objects still receive clicks in KAPLAY (hidden only skips draw), so gate on `visible`.
	// (2) the backdrop spans the whole screen, so a click on the card also hits it — ignore those.
	backdrop.onClick(() => {
		if (visible && !card.isHovering()) bus.emit('panel:closeAll');
	});

	k.add([
		k.text('Upgrades', { size: 28 }),
		k.pos(panelX + PANEL_W / 2, panelY + 34),
		k.anchor('center'),
		k.color(60, 48, 32),
		k.z(LAYERS.PANEL + 2),
		k.fixed(),
		'upgrades-ui',
	]);

	k.add([
		k.text('Coins buy permanent upgrades', { size: 14 }),
		k.pos(panelX + PANEL_W / 2, panelY + 62),
		k.anchor('center'),
		k.color(120, 105, 85),
		k.z(LAYERS.PANEL + 2),
		k.fixed(),
		'upgrades-ui',
	]);

	function clearRows() {
		for (const o of rowObjs) o.destroy();
		rowObjs.length = 0;
	}

	function buy(id, def) {
		bus.emit('coins:spend', {
			amount: def.price,
			reason: 'upgrade',
			cb: (ok) => {
				if (!ok) return;
				state.upgrades = applyUpgrade(state.upgrades, def);
				bus.emit('upgrade:bought', { id });
				bus.emit('toast', { text: `Bought ${def.name}` });
				save.schedule();
				refresh();
			},
		});
	}

	function refresh() {
		clearRows();
		entries.forEach(([id, def], i) => {
			const rowY = panelY + HEADER + i * ROW_H;
			const owned = isPurchased(state.upgrades, def);

			rowObjs.push(
				k.add([
					k.text(def.name, { size: 18 }),
					k.pos(panelX + 24, rowY),
					k.color(50, 40, 28),
					k.z(LAYERS.PANEL + 2),
					k.fixed(),
					'upgrades-ui',
				]),
			);
			rowObjs.push(
				k.add([
					k.text(`${def.desc}  ·  ${def.price}c`, { size: 13, width: PANEL_W - 160 }),
					k.pos(panelX + 24, rowY + 24),
					k.color(120, 105, 85),
					k.z(LAYERS.PANEL + 2),
					k.fixed(),
					'upgrades-ui',
				]),
			);

			if (owned) {
				rowObjs.push(
					k.add([
						k.text('Owned', { size: 16 }),
						k.pos(panelX + PANEL_W - 30, rowY + 14),
						k.anchor('right'),
						k.color(90, 150, 90),
						k.z(LAYERS.PANEL + 2),
						k.fixed(),
						'upgrades-ui',
					]),
				);
			} else {
				const btnW = 88;
				const btnH = 34;
				const btnX = panelX + PANEL_W - 30 - btnW;
				const btnY = rowY + 4;
				const btn = k.add([
					k.rect(btnW, btnH, { radius: 8 }),
					k.pos(btnX, btnY),
					k.color(110, 170, 90),
					k.outline(2, k.rgb(70, 120, 55)),
					k.area(),
					k.z(LAYERS.PANEL + 2),
					k.fixed(),
					'upgrades-ui',
				]);
				btn.onClick(() => buy(id, def));
				rowObjs.push(btn);
				rowObjs.push(
					k.add([
						k.text('Buy', { size: 16 }),
						k.pos(btnX + btnW / 2, btnY + btnH / 2),
						k.anchor('center'),
						k.color(255, 255, 255),
						k.z(LAYERS.PANEL + 3),
						k.fixed(),
						'upgrades-ui',
					]),
				);
			}
		});
	}

	function applyVisibility() {
		for (const o of k.get('upgrades-ui')) o.hidden = !visible;
	}

	function setVisible(v) {
		if (v === visible) {
			if (v) refresh(); // reopening the same panel still rebuilds its rows
			return;
		}
		visible = v;
		if (v) {
			refresh();
			applyVisibility();
		} else {
			clearRows();
			applyVisibility();
		}
	}

	// Start hidden.
	applyVisibility();

	bus.on('panel:open', ({ id } = {}) => setVisible(id === 'upgrades'));
	bus.on('panel:closeAll', () => setVisible(false));
}
