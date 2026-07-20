import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addItem, removeItem } from './inventory.logic.js';

test('addItem creates a new key', () => {
	const inv = { seeds: {}, crops: {}, items: {} };
	const r = addItem(inv, 'seeds', 'turnip', 3);
	assert.equal(r.ok, true);
	assert.equal(r.inv.seeds.turnip, 3);
	assert.deepEqual(inv.seeds, {}); // input untouched
});

test('addItem sums onto an existing key', () => {
	const inv = { seeds: { turnip: 2 }, crops: {}, items: {} };
	const r = addItem(inv, 'seeds', 'turnip', 5);
	assert.equal(r.ok, true);
	assert.equal(r.inv.seeds.turnip, 7);
	assert.equal(inv.seeds.turnip, 2); // input untouched
});

test('removeItem succeeds when enough is held', () => {
	const inv = { seeds: { turnip: 5 }, crops: {}, items: {} };
	const r = removeItem(inv, 'seeds', 'turnip', 2);
	assert.equal(r.ok, true);
	assert.equal(r.inv.seeds.turnip, 3);
	assert.equal(inv.seeds.turnip, 5); // input untouched
});

test('removeItem deletes the key when it hits zero', () => {
	const inv = { crops: { carrot: 4 }, seeds: {}, items: {} };
	const r = removeItem(inv, 'crops', 'carrot', 4);
	assert.equal(r.ok, true);
	assert.equal('carrot' in r.inv.crops, false);
});

test('removeItem fails on insufficient quantity, leaving it unchanged', () => {
	const inv = { seeds: { turnip: 1 }, crops: {}, items: {} };
	const r = removeItem(inv, 'seeds', 'turnip', 2);
	assert.equal(r.ok, false);
	assert.equal(r.inv.seeds.turnip, 1); // never negative, unchanged
	assert.equal(inv.seeds.turnip, 1);
});

test('removeItem fails on a missing key', () => {
	const inv = { seeds: {}, crops: {}, items: {} };
	const r = removeItem(inv, 'seeds', 'corn', 1);
	assert.equal(r.ok, false);
	assert.deepEqual(r.inv.seeds, {});
});

test('bad category / qty are guarded', () => {
	const inv = { seeds: { turnip: 1 }, crops: {}, items: {} };
	assert.equal(addItem(inv, 'bogus', 'turnip', 1).ok, true); // no-op add stays ok
	assert.deepEqual(addItem(inv, 'seeds', 'turnip', 0).inv.seeds, { turnip: 1 });
	assert.equal(removeItem(inv, 'seeds', 'turnip', 0).ok, false);
	assert.equal(removeItem(inv, 'bogus', 'turnip', 1).ok, false);
});
