import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freqFor, gainFor } from './audio.logic.js';

test('freqFor maps known sfx to distinct frequencies', () => {
	assert.equal(freqFor('plant'), 440);
	assert.equal(freqFor('harvest'), 660);
	assert.equal(freqFor('achieve'), 880);
	assert.equal(freqFor('error'), 200);
});

test('freqFor falls back to 440 for unknown sfx', () => {
	assert.equal(freqFor('nope'), 440);
	assert.equal(freqFor(undefined), 440);
});

test('gainFor is 0 when muted, positive otherwise', () => {
	assert.equal(gainFor(true), 0);
	assert.ok(gainFor(false) > 0);
});
