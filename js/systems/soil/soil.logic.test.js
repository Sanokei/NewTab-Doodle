import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tileColor, canTill } from './soil.logic.js';

test('tileColor: untilled grass', () => {
	assert.deepEqual(tileColor({ tilled: false, watered: false }), [96, 150, 70]);
	assert.deepEqual(tileColor({ tilled: false, watered: true }), [96, 150, 70]); // watering an untilled tile still reads as grass
});

test('tileColor: tilled dry soil', () => {
	assert.deepEqual(tileColor({ tilled: true, watered: false }), [120, 84, 58]);
});

test('tileColor: tilled + watered soil', () => {
	assert.deepEqual(tileColor({ tilled: true, watered: true }), [86, 58, 40]);
});

test('tileColor: null / missing tile reads as grass', () => {
	assert.deepEqual(tileColor(null), [96, 150, 70]);
	assert.deepEqual(tileColor(undefined), [96, 150, 70]);
});

test('canTill: untouched / null tile is tillable', () => {
	assert.equal(canTill(null), true);
	assert.equal(canTill(undefined), true);
	assert.equal(canTill({ tilled: false, watered: false, crop: null }), true);
});

test('canTill: already tilled tile is not tillable', () => {
	assert.equal(canTill({ tilled: true, watered: false, crop: null }), false);
	assert.equal(canTill({ tilled: true, watered: true, crop: null }), false);
});

test('canTill: tile with a crop is not tillable', () => {
	assert.equal(canTill({ tilled: true, watered: false, crop: { type: 'turnip', plantedAt: 0, stage: 0 } }), false);
	// defensive: a crop on an untilled tile shouldn't happen, but must still block tilling
	assert.equal(canTill({ tilled: false, watered: false, crop: { type: 'turnip', plantedAt: 0, stage: 0 } }), false);
});
