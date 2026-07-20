// System: soil — renders the farm grid and handles tilling. Owns tiles[k].tilled.
// See js/core/CONTRACTS.md. KAPLAY/DOM wiring only; pure logic in soil.logic.js.
import { tileColor, canTill } from './soil.logic.js';

export default function init(ctx) {
	const { k, bus, state, grid, catalog, stateMod, save } = ctx;

	// One tile game object per playable cell, keyed by "col,row".
	const map = new Map();

	function colorFor(col, row) {
		return tileColor(stateMod.getTile(state, col, row));
	}

	function createTile(col, row) {
		const key = stateMod.tileKey(col, row);
		if (map.has(key)) return;
		const world = grid.gridToWorld(col, row);
		const obj = k.add([
			k.rect(grid.TILE - 2, grid.TILE - 2),
			k.pos(world.x, world.y),
			k.anchor('center'),
			k.color(...colorFor(col, row)),
			k.z(catalog.LAYERS.TILE),
			'tile',
		]);
		map.set(key, obj);
	}

	function refreshTile(col, row) {
		const obj = map.get(stateMod.tileKey(col, row));
		if (!obj) return;
		obj.color = k.rgb(...colorFor(col, row));
	}

	// Initial render of the current field.
	grid.forEachCell(state.upgrades.plots, createTile);

	bus.on('tile:acted', ({ col, row, tool }) => {
		if (tool !== 'hoe') return;
		const t = stateMod.ensureTile(state, col, row);
		if (!canTill(t)) return;
		t.tilled = true;
		bus.emit('tile:tilled', { col, row });
		refreshTile(col, row);
		save.schedule();
	});

	// tile:tilled is emitted above (and could come from replays); watering recolors tiles too.
	bus.on('tile:tilled', ({ col, row }) => refreshTile(col, row));
	bus.on('tile:watered', ({ col, row }) => refreshTile(col, row));

	// A plots upgrade may have grown the field — add objects for any newly playable cells.
	bus.on('upgrade:bought', () => {
		grid.forEachCell(state.upgrades.plots, createTile);
	});
}
