import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missedDays } from './offline.logic.js';

const DAY = 300; // seconds

test('null / undefined / non-finite lastSeen -> 0', () => {
	const now = 1_000_000_000;
	assert.equal(missedDays(null, now, DAY), 0);
	assert.equal(missedDays(undefined, now, DAY), 0);
	assert.equal(missedDays(NaN, now, DAY), 0);
	assert.equal(missedDays(Infinity, now, DAY), 0);
	assert.equal(missedDays('123', now, DAY), 0);
});

test('elapsed less than one day -> 0', () => {
	const now = 1_000_000_000;
	const lastSeen = now - (DAY * 1000 - 1); // just under one day
	assert.equal(missedDays(lastSeen, now, DAY), 0);
});

test('exactly one day -> 1', () => {
	const now = 1_000_000_000;
	const lastSeen = now - DAY * 1000;
	assert.equal(missedDays(lastSeen, now, DAY), 1);
});

test('several whole days floors correctly', () => {
	const now = 1_000_000_000;
	const lastSeen = now - Math.round(3.7 * DAY * 1000);
	assert.equal(missedDays(lastSeen, now, DAY), 3);
});

test('huge elapsed clamps to cap', () => {
	const now = 1_000_000_000;
	const lastSeen = now - 10_000 * DAY * 1000;
	assert.equal(missedDays(lastSeen, now, DAY), 60); // default cap
	assert.equal(missedDays(lastSeen, now, DAY, 7), 7); // custom cap
});

test('future lastSeen (clock skew) -> 0, never negative', () => {
	const now = 1_000_000_000;
	assert.equal(missedDays(now + DAY * 1000, now, DAY), 0);
});
