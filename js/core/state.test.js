import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, migrate, tileKey, getTile, ensureTile, SCHEMA_VERSION } from './state.js';

test('defaultState is well-formed', () => {
	const s = defaultState();
	assert.equal(s.version, SCHEMA_VERSION);
	assert.equal(s.coins, 50);
	assert.equal(s.day, 1);
	assert.ok(Array.isArray(s.stats.grownTypes));
});

test('tileKey / ensureTile / getTile', () => {
	const s = defaultState();
	assert.equal(tileKey(2, 3), '2,3');
	assert.equal(getTile(s, 2, 3), null);
	const t = ensureTile(s, 2, 3);
	assert.deepEqual(t, { tilled: false, watered: false, crop: null });
	assert.equal(getTile(s, 2, 3), t);
});

test('migrate returns default for garbage', () => {
	assert.equal(migrate(null).coins, 50);
	assert.equal(migrate('nope').coins, 50);
	assert.equal(migrate(42).day, 1);
});

test('migrate preserves known fields and fills gaps', () => {
	const raw = { coins: 999, day: 5, inventory: { seeds: { corn: 2 } } };
	const s = migrate(raw);
	assert.equal(s.coins, 999);
	assert.equal(s.day, 5);
	assert.equal(s.inventory.seeds.corn, 2);
	assert.deepEqual(s.inventory.crops, {});
	assert.equal(s.upgrades.plots, 1); // filled from default
	assert.equal(s.version, SCHEMA_VERSION);
});

test('migrate coerces bad primitives', () => {
	const s = migrate({ coins: 'lots', season: 1.5, tiles: 'bad' });
	assert.equal(s.coins, 50);
	assert.equal(s.season, 0);
	assert.deepEqual(s.tiles, {});
});
