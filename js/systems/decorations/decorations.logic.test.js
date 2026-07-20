import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cost, occupied, canPlace } from './decorations.logic.js';

const DECOR = {
	fence: { name: 'Fence', price: 8, color: [140, 100, 60] },
	lamp: { name: 'Lamp', price: 25, color: [250, 230, 140] },
};

test('cost reads price from the catalog', () => {
	assert.equal(cost(DECOR, 'fence'), 8);
	assert.equal(cost(DECOR, 'lamp'), 25);
});

test('occupied is true only where a decoration already sits', () => {
	const decorations = [{ type: 'fence', col: 1, row: 2 }];
	assert.equal(occupied(decorations, 1, 2), true);
	assert.equal(occupied(decorations, 1, 3), false);
	assert.equal(occupied(decorations, 0, 2), false);
	assert.equal(occupied([], 1, 2), false);
});

test('canPlace is the inverse of occupied', () => {
	const decorations = [{ type: 'lamp', col: 3, row: 3 }];
	assert.equal(canPlace(decorations, 3, 3), false);
	assert.equal(canPlace(decorations, 3, 4), true);
	assert.equal(canPlace([], 0, 0), true);
});
