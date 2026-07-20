import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wateredCols } from './watering.logic.js';

test('canSize 1 waters only the clicked column', () => {
	assert.deepEqual(wateredCols(3, 1, { cols: 6 }), [3]);
});

test('canSize 3 mid-field waters the clicked column plus two to the right', () => {
	assert.deepEqual(wateredCols(2, 3, { cols: 6 }), [2, 3, 4]);
});

test('canSize 3 clamped at the right edge — no out-of-range, no duplicates', () => {
	assert.deepEqual(wateredCols(5, 3, { cols: 6 }), [5]);
	assert.deepEqual(wateredCols(4, 3, { cols: 6 }), [4, 5]);
});

test('missing / bad canSize falls back to a single column', () => {
	assert.deepEqual(wateredCols(1, 0, { cols: 6 }), [1]);
	assert.deepEqual(wateredCols(1, undefined, { cols: 6 }), [1]);
});
