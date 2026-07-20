import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, tintAlpha } from './timecycle.logic.js';

test('advance mid-season increments day and seasonDay, no season change', () => {
	const r = advance({ day: 3, season: 0, seasonDay: 3 }, 28);
	assert.deepEqual(r, { day: 4, season: 0, seasonDay: 4, seasonChanged: false });
});

test('advance at the season boundary wraps seasonDay and steps season', () => {
	const r = advance({ day: 28, season: 0, seasonDay: 28 }, 28);
	assert.equal(r.day, 29);
	assert.equal(r.season, 1);
	assert.equal(r.seasonDay, 1);
	assert.equal(r.seasonChanged, true);
});

test('advance wraps season 3 -> 0 (Winter -> Spring)', () => {
	const r = advance({ day: 112, season: 3, seasonDay: 28 }, 28);
	assert.equal(r.season, 0);
	assert.equal(r.seasonDay, 1);
	assert.equal(r.seasonChanged, true);
});

test('tintAlpha is darkest at the day boundaries and brightest at midday', () => {
	const start = tintAlpha(0);
	const mid = tintAlpha(0.5);
	const end = tintAlpha(1);
	assert.ok(Math.abs(start - 0.35) < 1e-9, 'start ~ 0.35');
	assert.ok(Math.abs(end - 0.35) < 1e-9, 'end ~ 0.35');
	assert.ok(mid < 1e-9, 'midday ~ 0');
	assert.ok(start > mid && end > mid, 'boundaries darker than midday');
});

test('tintAlpha clamps out-of-range input into a subtle range', () => {
	assert.ok(tintAlpha(-1) <= 0.35 && tintAlpha(-1) >= 0);
	assert.ok(tintAlpha(2) <= 0.35 && tintAlpha(2) >= 0);
	// quarter-day is between midday and night
	const quarter = tintAlpha(0.25);
	assert.ok(quarter > tintAlpha(0.5) && quarter < tintAlpha(0));
});
