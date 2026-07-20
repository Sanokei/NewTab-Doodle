import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as grid from '../../core/grid.js';
import { pickCell } from './interaction.logic.js';

test('pickCell returns the cell for an in-bounds point', () => {
	// Center of cell (2,1) computed via the real grid module.
	const center = grid.gridToWorld(2, 1);
	const cell = pickCell({ x: center.x, y: center.y }, grid, 1);
	assert.deepEqual(cell, { col: 2, row: 1 });
});

test('pickCell returns null for an out-of-bounds point', () => {
	// Negative offset lands above/left of the grid origin -> outside bounds.
	assert.equal(pickCell({ x: -100, y: -100 }, grid, 1), null);

	// A point past the playable columns at plots=1 (farmBounds -> 5 cols, 4 rows).
	const past = grid.gridToWorld(10, 6);
	assert.equal(pickCell({ x: past.x, y: past.y }, grid, 1), null);
});

test('pickCell respects the plots upgrade widening bounds', () => {
	// Cell (6,4) is outside at plots=1 but inside at plots=3 (9 cols, 6 rows).
	const p = grid.gridToWorld(6, 4);
	assert.equal(pickCell({ x: p.x, y: p.y }, grid, 1), null);
	assert.deepEqual(pickCell({ x: p.x, y: p.y }, grid, 3), { col: 6, row: 4 });
});
