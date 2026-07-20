import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateImport, nextTheme } from './settings.logic.js';

test('validateImport accepts a valid save JSON (coins)', () => {
	const r = validateImport(JSON.stringify({ coins: 120, day: 3 }));
	assert.equal(r.ok, true);
	assert.equal(r.data.coins, 120);
	assert.equal(r.data.day, 3);
});

test('validateImport accepts a save JSON identified by version', () => {
	const r = validateImport(JSON.stringify({ version: 1, tiles: {} }));
	assert.equal(r.ok, true);
	assert.equal(r.data.version, 1);
});

test('validateImport rejects malformed JSON', () => {
	const r = validateImport('{ not json ]');
	assert.equal(r.ok, false);
	assert.ok(r.error);
});

test('validateImport rejects a JSON array', () => {
	const r = validateImport('[1,2,3]');
	assert.equal(r.ok, false);
	assert.ok(r.error);
});

test('validateImport rejects a bare JSON number', () => {
	const r = validateImport('42');
	assert.equal(r.ok, false);
	assert.ok(r.error);
});

test('validateImport rejects null', () => {
	const r = validateImport('null');
	assert.equal(r.ok, false);
});

test('validateImport rejects an object without coins or version', () => {
	const r = validateImport(JSON.stringify({ hello: 'world' }));
	assert.equal(r.ok, false);
});

test('nextTheme cycles day <-> dark', () => {
	assert.equal(nextTheme('day'), 'dark');
	assert.equal(nextTheme('dark'), 'day');
	assert.equal(nextTheme('anything-else'), 'dark');
});
