import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buyCost, sellValue } from './shop.logic.js';

const CROPS = {
	turnip: { name: 'Turnip', seedPrice: 5, sellPrice: 14 },
	carrot: { name: 'Carrot', seedPrice: 6, sellPrice: 16 },
	potato: { name: 'Potato', seedPrice: 8, sellPrice: 22 },
};

test('buyCost returns the crop seedPrice', () => {
	assert.equal(buyCost(CROPS, 'turnip'), 5);
	assert.equal(buyCost(CROPS, 'carrot'), 6);
	assert.equal(buyCost(CROPS, 'potato'), 8);
});

test('sellValue sums qty * sellPrice over all crop ids', () => {
	assert.equal(sellValue({ turnip: 2, carrot: 1 }, CROPS), 2 * 14 + 1 * 16);
	assert.equal(sellValue({ potato: 3 }, CROPS), 3 * 22);
});

test('sellValue of empty inventory is 0', () => {
	assert.equal(sellValue({}, CROPS), 0);
	assert.equal(sellValue(undefined, CROPS), 0);
});

test('sellValue ignores unknown ids and non-finite qty', () => {
	assert.equal(sellValue({ ghost: 5, turnip: 1 }, CROPS), 14);
	assert.equal(sellValue({ turnip: NaN }, CROPS), 0);
});
