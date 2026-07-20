import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isPurchased, applyUpgrade } from './upgrades.logic.js';

const canDef = { name: 'Steel Watering Can', desc: 'Water a 3-tile row', price: 120, field: 'canSize', value: 3 };
const fertDef = { name: 'Fertilizer', desc: 'Faster growth', price: 300, field: 'growthMul', value: 1.25 };

test('isPurchased is false before apply, true after', () => {
	const before = { canSize: 1, plots: 1, growthMul: 1 };
	assert.equal(isPurchased(before, canDef), false);
	const after = applyUpgrade(before, canDef);
	assert.equal(isPurchased(after, canDef), true);
});

test('isPurchased detects already-owned (field already at target)', () => {
	assert.equal(isPurchased({ canSize: 3 }, canDef), true);
	assert.equal(isPurchased({ canSize: 5 }, canDef), true); // past target still owned
	assert.equal(isPurchased({ growthMul: 1.25 }, fertDef), true);
});

test('isPurchased tolerates missing field / missing upgrades', () => {
	assert.equal(isPurchased({}, canDef), false);
	assert.equal(isPurchased(undefined, canDef), false);
	assert.equal(isPurchased(null, canDef), false);
});

test('applyUpgrade returns a new object and does not mutate input', () => {
	const before = { canSize: 1, plots: 1, growthMul: 1 };
	const after = applyUpgrade(before, fertDef);
	assert.notEqual(after, before); // new reference
	assert.equal(before.growthMul, 1); // input untouched
	assert.equal(after.growthMul, 1.25);
	assert.equal(after.canSize, 1); // other fields preserved
	assert.equal(after.plots, 1);
});
