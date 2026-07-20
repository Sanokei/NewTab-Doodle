// System: watering — watering-can action + overnight dry-out. Owns tiles[k].watered.
// See js/core/CONTRACTS.md. Pure logic lives in watering.logic.js.
import { wateredCols } from './watering.logic.js';

export default function init(ctx) {
	const { k, bus, state, grid, catalog, stateMod, save } = ctx;

	bus.on('tile:acted', ({ col, row, tool }) => {
		if (tool !== 'can') return;
		const bounds = grid.farmBounds(state.upgrades.plots);
		const cols = wateredCols(col, state.upgrades.canSize || 1, bounds);
		let any = false;
		for (const c of cols) {
			const t = stateMod.ensureTile(state, c, row);
			if (!t.tilled) continue;
			t.watered = true;
			bus.emit('tile:watered', { col: c, row });
			splash(c, row);
			any = true;
		}
		if (any) save.schedule();
	});

	// Crops dry out overnight.
	bus.on('day:new', () => {
		for (const key of Object.keys(state.tiles)) {
			state.tiles[key].watered = false;
		}
		save.schedule();
	});

	// Short-lived droplet feedback at a watered tile.
	function splash(col, row) {
		const { x, y } = grid.gridToWorld(col, row);
		const drop = k.add([
			k.rect(grid.TILE * 0.35, grid.TILE * 0.35, { radius: 4 }),
			k.pos(x, y),
			k.anchor('center'),
			k.color(90, 150, 210),
			k.opacity(0.7),
			k.z(catalog.LAYERS.CROP),
		]);
		drop.onUpdate(() => {
			drop.opacity -= 1.6 * k.dt();
			if (drop.opacity <= 0) drop.destroy();
		});
	}
}
