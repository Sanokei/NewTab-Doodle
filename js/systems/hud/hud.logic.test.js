import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seasonLabel, formatCoins, formatDay } from './hud.logic.js';

const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];

test('seasonLabel returns the season name in range', () => {
	assert.equal(seasonLabel(0, SEASONS), 'Spring');
	assert.equal(seasonLabel(3, SEASONS), 'Winter');
});

test('seasonLabel falls back safely out of range', () => {
	assert.equal(seasonLabel(4, SEASONS), '???');
	assert.equal(seasonLabel(-1, SEASONS), '???');
	assert.equal(seasonLabel(1.5, SEASONS), '???');
	assert.equal(seasonLabel(undefined, SEASONS), '???');
	assert.equal(seasonLabel(0, null), '???');
	assert.equal(seasonLabel(0, []), '???');
});

test('formatCoins renders a coin label', () => {
	assert.equal(formatCoins(0), '0c');
	assert.equal(formatCoins(42), '42c');
	assert.equal(formatCoins(-5), '-5c');
});

test('formatCoins coerces bad input to 0', () => {
	assert.equal(formatCoins(undefined), '0c');
	assert.equal(formatCoins(NaN), '0c');
	assert.equal(formatCoins('lots'), '0c');
});

test('formatDay combines day and season', () => {
	assert.equal(formatDay({ day: 3, season: 0 }, SEASONS), 'Day 3 · Spring');
	assert.equal(formatDay({ day: 30, season: 3 }, SEASONS), 'Day 30 · Winter');
});

test('formatDay is defensive about bad state', () => {
	assert.equal(formatDay({}, SEASONS), 'Day 1 · ???');
	assert.equal(formatDay(null, SEASONS), 'Day 1 · ???');
	assert.equal(formatDay({ day: 5, season: 9 }, SEASONS), 'Day 5 · ???');
});
