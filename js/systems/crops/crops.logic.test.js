import { test } from 'node:test';
import assert from 'node:assert/strict';
import { growthFraction, stageOf, isMature } from './crops.logic.js';
import { CROPS } from '../../core/catalog.js';

const TURNIP = 'turnip'; // growSeconds 90, stages 4
const t0 = 1_000_000;

test('growthFraction is 0 at plant time', () => {
	const crop = { type: TURNIP, plantedAt: t0 };
	assert.equal(growthFraction(crop, t0, {}), 0);
});

test('growthFraction is 1 at and after full time', () => {
	const crop = { type: TURNIP, plantedAt: t0 };
	const full = t0 + CROPS[TURNIP].growSeconds * 1000;
	assert.equal(growthFraction(crop, full, {}), 1);
	// clamped, never exceeds 1
	assert.equal(growthFraction(crop, full + 999_999, {}), 1);
});

test('growthFraction is ~0.5 at half time', () => {
	const crop = { type: TURNIP, plantedAt: t0 };
	const half = t0 + (CROPS[TURNIP].growSeconds / 2) * 1000;
	assert.ok(Math.abs(growthFraction(crop, half, {}) - 0.5) < 1e-9);
});

test('watered crop grows faster than unwatered at same time', () => {
	const crop = { type: TURNIP, plantedAt: t0 };
	const now = t0 + 20 * 1000;
	const dry = growthFraction(crop, now, { watered: false });
	const wet = growthFraction(crop, now, { watered: true });
	assert.ok(wet > dry);
	// 1.4x faster
	assert.ok(Math.abs(wet - dry * 1.4) < 1e-9);
});

test('growthMul (fertilizer) grows faster', () => {
	const crop = { type: TURNIP, plantedAt: t0 };
	const now = t0 + 20 * 1000;
	const base = growthFraction(crop, now, { growthMul: 1 });
	const fert = growthFraction(crop, now, { growthMul: 1.25 });
	assert.ok(Math.abs(fert - base * 1.25) < 1e-9);
});

test('growthFraction defensive on bad input', () => {
	assert.equal(growthFraction(null, t0, {}), 0);
	assert.equal(growthFraction({ type: 'nope', plantedAt: t0 }, t0, {}), 0);
	assert.equal(growthFraction({ type: TURNIP }, t0, {}), 0);
});

test('stageOf boundaries', () => {
	const stages = 4; // growing crop spread over stages 0..2, final stage 3 reserved
	assert.equal(stageOf(0, stages), 0);
	assert.equal(stageOf(0.32, stages), 0);
	assert.equal(stageOf(0.34, stages), 1);
	assert.equal(stageOf(0.99, stages), 2); // not final until frac >= 1
	assert.equal(stageOf(1, stages), stages - 1);
	assert.equal(stageOf(1.5, stages), stages - 1); // clamped
	assert.equal(stageOf(1, 1), 0); // single-stage crop
});

test('stageOf never returns final stage below full growth', () => {
	for (const stages of [3, 4, 5]) {
		for (let f = 0; f < 1; f += 0.05) {
			assert.ok(stageOf(f, stages) < stages - 1, `f=${f} stages=${stages}`);
		}
		assert.equal(stageOf(1, stages), stages - 1);
	}
});

test('isMature true only at/after full time', () => {
	const crop = { type: TURNIP, plantedAt: t0 };
	const full = t0 + CROPS[TURNIP].growSeconds * 1000;
	assert.equal(isMature(crop, t0, {}), false);
	assert.equal(isMature(crop, full - 1, {}), false);
	assert.equal(isMature(crop, full, {}), true);
	assert.equal(isMature(crop, full + 100000, {}), true);
});
