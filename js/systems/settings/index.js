// System: settings — options panel (mute / theme / reset / export / import).
// Owns state.settings. KAPLAY/DOM wiring lives here; pure logic in settings.logic.js.
// See js/core/CONTRACTS.md (panel:open{id} modal pattern; core handles settings:reset
// and settings:import by wiping/overwriting the save and reloading).
import { validateImport, nextTheme } from './settings.logic.js';

const PANEL_W = 320;
const PANEL_H = 300;

export default function init(ctx) {
	const { k, bus, state, catalog, save } = ctx;
	const z = catalog.LAYERS.PANEL;

	const cx = k.width() / 2;
	const cy = k.height() / 2;

	// Root: everything parents to this so we can show/hide as a unit.
	const root = k.add([k.pos(0, 0), k.fixed(), k.z(z), { hidden: true }]);

	// Backdrop: dims the farm and swallows clicks behind the panel.
	root.add([
		k.rect(k.width(), k.height()),
		k.pos(0, 0),
		k.color(0, 0, 0),
		k.opacity(0.45),
		k.fixed(),
		k.area(),
		k.z(z),
	]);

	// Panel card.
	root.add([
		k.rect(PANEL_W, PANEL_H, { radius: 8 }),
		k.pos(cx, cy),
		k.anchor('center'),
		k.color(244, 240, 228),
		k.outline(2, k.rgb(90, 70, 50)),
		k.fixed(),
		k.area(),
		k.z(z),
	]);

	root.add([
		k.text('Settings', { size: 22 }),
		k.pos(cx, cy - PANEL_H / 2 + 26),
		k.anchor('center'),
		k.color(60, 45, 30),
		k.fixed(),
		k.z(z),
	]);

	const topY = cy - PANEL_H / 2 + 60;
	const rowH = 40;
	const btnW = PANEL_W - 48;

	// One clickable row. Returns the label object so callers can update its text.
	function addRow(index, initialText, onClick) {
		const y = topY + index * rowH;
		const bg = root.add([
			k.rect(btnW, rowH - 8, { radius: 6 }),
			k.pos(cx, y),
			k.anchor('center'),
			k.color(220, 210, 190),
			k.outline(1, k.rgb(150, 130, 105)),
			k.fixed(),
			k.area(),
			k.z(z),
		]);
		const label = root.add([
			k.text(initialText, { size: 16 }),
			k.pos(cx, y),
			k.anchor('center'),
			k.color(50, 38, 26),
			k.fixed(),
			k.z(z),
		]);
		bg.onClick(() => {
			if (root.hidden) return; // ignore clicks while hidden
			onClick();
		});
		return label;
	}

	// --- Mute toggle ---
	const muteLabel = addRow(0, muteText(), () => {
		state.settings.muted = !state.settings.muted;
		bus.emit('settings:changed', { settings: state.settings });
		save.schedule();
		refresh();
	});

	// --- Theme toggle ---
	const themeLabel = addRow(1, themeText(), () => {
		state.settings.theme = nextTheme(state.settings.theme);
		bus.emit('settings:changed', { settings: state.settings });
		save.schedule();
		refresh();
	});

	// --- Reset Farm (two-click confirm) ---
	let resetArmed = false;
	const resetLabel = addRow(2, 'Reset Farm', () => {
		if (!resetArmed) {
			resetArmed = true;
			refresh();
			return;
		}
		bus.emit('settings:reset'); // core wipes save + reloads
	});

	// --- Export Save ---
	addRow(3, 'Export Save', () => {
		exportSave(state);
	});

	// --- Import Save ---
	addRow(4, 'Import Save', () => {
		const text = window.prompt('Paste save JSON');
		if (text) {
			const r = validateImport(text);
			if (r.ok) bus.emit('settings:import', { data: r.data });
			else bus.emit('toast', { text: 'Invalid save' });
		}
	});

	// --- Close ---
	addRow(5, 'Close', () => {
		bus.emit('panel:closeAll');
	});

	function muteText() {
		return `Sound: ${state.settings.muted ? 'Off' : 'On'}`;
	}
	function themeText() {
		return `Theme: ${state.settings.theme === 'dark' ? 'Dark' : 'Day'}`;
	}

	function refresh() {
		muteLabel.text = muteText();
		themeLabel.text = themeText();
		resetLabel.text = resetArmed ? 'Click again to confirm' : 'Reset Farm';
	}

	function setVisible(v) {
		root.hidden = !v;
		if (!v) resetArmed = false; // forget a half-armed reset when closing
		refresh();
	}

	setVisible(false);

	bus.on('panel:open', ({ id } = {}) => setVisible(id === 'settings'));
	bus.on('panel:closeAll', () => setVisible(false));
}

// Trigger a browser download of the current state as JSON.
function exportSave(state) {
	try {
		const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'kino-farm-save.json';
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
	} catch (e) {
		console.warn('export failed', e);
	}
}
