import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gridToWorld, worldToGrid, inBounds, farmBounds, forEachCell, TILE } from './grid.js';

test('gridToWorld / worldToGrid round-trip to the same cell', () => {
	for (const [c, r] of [[0, 0], [3, 2], [4, 3]]) {
		const w = gridToWorld(c, r);
		const g = worldToGrid(w.x, w.y);
		assert.deepEqual(g, { col: c, row: r });
	}
});

test('worldToGrid floors within a tile', () => {
	const w = gridToWorld(2, 2);
	const g = worldToGrid(w.x + TILE * 0.4, w.y - TILE * 0.4);
	assert.deepEqual(g, { col: 2, row: 2 });
});

test('farmBounds grows with plots', () => {
	const b1 = farmBounds(1);
	const b2 = farmBounds(2);
	assert.ok(b2.cols > b1.cols);
	assert.ok(b2.rows >= b1.rows);
});

test('inBounds respects plot size', () => {
	assert.equal(inBounds(0, 0, 1), true);
	assert.equal(inBounds(-1, 0, 1), false);
	const b1 = farmBounds(1);
	assert.equal(inBounds(b1.cols, 0, 1), false);
	assert.equal(inBounds(b1.cols, 0, 3), true); // bigger farm includes it
});

test('forEachCell visits cols*rows cells', () => {
	let n = 0;
	forEachCell(1, () => n++);
	const b = farmBounds(1);
	assert.equal(n, b.cols * b.rows);
});
