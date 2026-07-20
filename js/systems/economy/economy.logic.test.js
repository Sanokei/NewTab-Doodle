import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAdd, applySpend } from './economy.logic.js';

test('applyAdd credits a positive amount', () => {
	assert.equal(applyAdd(50, 20), 70);
});

test('applyAdd ignores negative amounts', () => {
	assert.equal(applyAdd(50, -20), 50);
	assert.equal(applyAdd(0, -1), 0);
});

test('applySpend succeeds when balance covers the amount', () => {
	assert.deepEqual(applySpend(50, 20), { ok: true, balance: 30 });
	assert.deepEqual(applySpend(20, 20), { ok: true, balance: 0 });
});

test('applySpend fails on insufficient balance and leaves it unchanged', () => {
	assert.deepEqual(applySpend(10, 20), { ok: false, balance: 10 });
});

test('applySpend rejects non-positive amounts', () => {
	assert.deepEqual(applySpend(50, 0), { ok: false, balance: 50 });
	assert.deepEqual(applySpend(50, -5), { ok: false, balance: 50 });
});
