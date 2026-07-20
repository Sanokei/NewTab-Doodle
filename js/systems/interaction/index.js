// System: interaction — see js/core/CONTRACTS.md.
// Turns mouse clicks + hotkeys into tile actions, draws the cursor highlight,
// and suppresses tile actions while a panel is open.
import { pickCell } from './interaction.logic.js';

export default function init(ctx) {
	const { k, bus, state, grid, catalog } = ctx;

	let blocked = false;
	bus.on('panel:open', () => {
		blocked = true;
	});
	bus.on('panel:closeAll', () => {
		blocked = false;
	});

	// Left click dispatches a tile action with the currently selected tool.
	k.onMousePress('left', () => {
		if (blocked) return;
		const cell = pickCell(k.mousePos(), grid, state.upgrades.plots);
		if (cell) bus.emit('tile:acted', { col: cell.col, row: cell.row, tool: state.selectedTool });
	});

	// Cursor highlight: an outlined tile that snaps to the hovered cell.
	const cursor = k.add([
		k.rect(grid.TILE, grid.TILE),
		k.pos(0, 0),
		k.anchor('center'),
		k.color(255, 255, 255),
		k.opacity(0),
		k.outline(2, k.rgb(255, 255, 255)),
		k.z(catalog.LAYERS.CURSOR),
	]);
	cursor.onUpdate(() => {
		if (blocked) {
			cursor.opacity = 0;
			return;
		}
		const cell = pickCell(k.mousePos(), grid, state.upgrades.plots);
		if (cell) {
			const w = grid.gridToWorld(cell.col, cell.row);
			cursor.pos = k.vec2(w.x, w.y);
			cursor.opacity = 0.15;
		} else {
			cursor.opacity = 0;
		}
	});

	// Number keys select tools (catalog.TOOLS[*].key is '1'..'4').
	for (const [tool, def] of Object.entries(catalog.TOOLS)) {
		k.onKeyPress(def.key, () => bus.emit('tool:select', { tool }));
	}

	// Escape closes any open panel.
	k.onKeyPress('escape', () => bus.emit('panel:closeAll'));
}
