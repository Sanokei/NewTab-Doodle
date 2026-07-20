// System: hud — top bar, tool selection owner, panel buttons, toast host.
// See js/core/CONTRACTS.md. hud OWNS state.selectedTool; renders the panel-open buttons
// and the toast host. Pure formatting lives in hud.logic.js.
import { seasonLabel, formatCoins, formatDay } from './hud.logic.js';

const BAR_H = 34; // top status bar height
const TOOLBAR_Y = BAR_H + 6; // toolbar sits just below the top bar
const BTN_H = 30; // tool / panel button height
const TOAST_LIFE = 2.5; // seconds a toast lives
const TOAST_FADE = 0.5; // seconds of fade-out at the end of life
const MAX_TOASTS = 4;

export default function init(ctx) {
	const { k, bus, state, catalog } = ctx;
	const { TOOLS, SEASONS, LAYERS } = catalog;
	const W = k.width();

	// --- top status bar -----------------------------------------------------
	k.add([k.rect(W, BAR_H), k.pos(0, 0), k.color(30, 34, 40), k.opacity(0.85), k.fixed(), k.z(LAYERS.HUD)]);

	const coinsLabel = k.add([
		k.text(formatCoins(state.coins), { size: 16 }),
		k.pos(12, BAR_H / 2),
		k.anchor('left'),
		k.color(245, 220, 90),
		k.fixed(),
		k.z(LAYERS.HUD + 1),
	]);

	const dayLabel = k.add([
		k.text(formatDay(state, SEASONS), { size: 16 }),
		k.pos(W / 2, BAR_H / 2),
		k.anchor('center'),
		k.color(235, 235, 240),
		k.fixed(),
		k.z(LAYERS.HUD + 1),
	]);

	const toolLabel = k.add([
		k.text('', { size: 16 }),
		k.pos(W - 12, BAR_H / 2),
		k.anchor('right'),
		k.color(200, 230, 255),
		k.fixed(),
		k.z(LAYERS.HUD + 1),
	]);

	function currentToolName() {
		const def = TOOLS[state.selectedTool];
		return def ? def.name : '';
	}

	// --- clickable button helper -------------------------------------------
	// Returns { root, label, outline, setOutline(on) }. Uses k.area()+onClick.
	function makeButton(x, y, w, label, tint, onClick) {
		const root = k.add([
			k.rect(w, BTN_H, { radius: 4 }),
			k.pos(x, y),
			k.color(tint[0], tint[1], tint[2]),
			k.area(),
			k.fixed(),
			k.z(LAYERS.HUD + 1),
		]);
		// Selection outline (hidden until toggled on).
		const outline = k.add([
			k.rect(w + 4, BTN_H + 4, { radius: 5, fill: false }),
			k.pos(x - 2, y - 2),
			k.outline(3, k.rgb(255, 255, 255)),
			k.opacity(0),
			k.fixed(),
			k.z(LAYERS.HUD + 2),
		]);
		k.add([
			k.text(label, { size: 13 }),
			k.pos(x + w / 2, y + BTN_H / 2),
			k.anchor('center'),
			k.color(20, 20, 24),
			k.fixed(),
			k.z(LAYERS.HUD + 3),
		]);
		root.onClick(onClick);
		return { root, outline, setOutline: (on) => (outline.opacity = on ? 1 : 0) };
	}

	// --- toolbar (left, under the top bar) ---------------------------------
	const toolIds = Object.keys(TOOLS);
	const toolBtns = {};
	const TOOL_W = 76;
	toolIds.forEach((id, i) => {
		const def = TOOLS[id];
		const x = 12 + i * (TOOL_W + 6);
		toolBtns[id] = makeButton(x, TOOLBAR_Y, TOOL_W, def.name, def.color, () => bus.emit('tool:select', { tool: id }));
	});

	function refreshToolbar() {
		for (const id of toolIds) toolBtns[id].setOutline(id === state.selectedTool);
		toolLabel.text = currentToolName();
	}

	// --- panel buttons (top-right, under the top bar) ----------------------
	const panels = [
		['Shop', 'shop'],
		['Upgrades', 'upgrades'],
		['Settings', 'settings'],
	];
	const PANEL_W = 82;
	const panelTint = [70, 78, 92];
	// Right-align the row so it never overlaps the toolbar on the left.
	let px = W - 12 - panels.length * (PANEL_W + 6) + 6;
	for (const [label, id] of panels) {
		makeButton(px, TOOLBAR_Y, PANEL_W, label, panelTint, () => bus.emit('panel:open', { id }));
		px += PANEL_W + 6;
	}

	// --- tool ownership -----------------------------------------------------
	bus.on('tool:select', ({ tool } = {}) => {
		if (TOOLS[tool]) {
			state.selectedTool = tool;
			bus.emit('tool:changed', { tool });
			refreshToolbar();
			ctx.save.schedule();
		}
	});
	bus.on('tool:changed', () => refreshToolbar());

	// --- top-bar live updates ----------------------------------------------
	bus.on('coins:changed', ({ coins } = {}) => {
		coinsLabel.text = formatCoins(coins);
	});
	bus.on('day:new', ({ day, season, seasonDay } = {}) => {
		dayLabel.text = formatDay({ day, season, seasonDay }, SEASONS);
	});
	bus.on('season:changed', () => {
		dayLabel.text = formatDay(state, SEASONS);
	});

	// --- toast host (top-center stack, transient) --------------------------
	const toasts = [];
	const TOAST_TOP = BAR_H + BTN_H + 20;
	const TOAST_GAP = 30;

	function relayoutToasts() {
		toasts.forEach((t, i) => (t.pos.y = TOAST_TOP + i * TOAST_GAP));
	}

	function pushToast(text) {
		if (toasts.length >= MAX_TOASTS) {
			const oldest = toasts.shift();
			if (oldest.exists()) oldest.destroy();
		}
		const t = k.add([
			k.text(String(text ?? ''), { size: 15 }),
			k.pos(W / 2, TOAST_TOP),
			k.anchor('center'),
			k.color(255, 255, 255),
			k.opacity(1),
			k.fixed(),
			k.z(LAYERS.TOAST),
		]);
		let age = 0;
		t.onUpdate(() => {
			age += k.dt();
			const remaining = TOAST_LIFE - age;
			if (remaining <= 0) {
				const idx = toasts.indexOf(t);
				if (idx >= 0) toasts.splice(idx, 1);
				t.destroy();
				relayoutToasts();
				return;
			}
			t.opacity = remaining < TOAST_FADE ? remaining / TOAST_FADE : 1;
		});
		toasts.push(t);
		relayoutToasts();
	}

	bus.on('toast', ({ text } = {}) => pushToast(text));

	// --- initial paint ------------------------------------------------------
	refreshToolbar();
	bus.emit('tool:changed', { tool: state.selectedTool });
}
