// Pure crop-growth math. NO KAPLAY / DOM — importable under node for tests.
// Growth runs off real timestamps (crop.plantedAt in ms), so a crop keeps growing
// while the tab is closed: every read passes the current Date.now() as `now`.
import { CROPS } from '../../core/catalog.js';

function clamp(v, lo, hi) {
	return v < lo ? lo : v > hi ? hi : v;
}

// Fraction 0..1 of the way from planted to fully grown.
// crop = { type, plantedAt }. growthMul (fertilizer) and watered both speed growth.
export function growthFraction(crop, now, { growthMul = 1, watered = false } = {}) {
	if (!crop || typeof crop.plantedAt !== 'number') return 0;
	const def = CROPS[crop.type];
	if (!def) return 0;
	const mul = Number.isFinite(growthMul) && growthMul > 0 ? growthMul : 1;
	const effectiveSeconds = def.growSeconds / (mul * (watered ? 1.4 : 1));
	if (!(effectiveSeconds > 0)) return 1;
	return clamp((now - crop.plantedAt) / 1000 / effectiveSeconds, 0, 1);
}

// Integer growth stage 0..stages-1, proportional to `fraction`. The final stage
// (stages-1) is reserved for a fully grown crop: it is only returned at fraction >= 1,
// so a crop never LOOKS ready before isMature agrees it is harvestable.
export function stageOf(fraction, stages) {
	const n = Math.max(1, Math.floor(stages || 1));
	const f = clamp(Number.isFinite(fraction) ? fraction : 0, 0, 1);
	if (f >= 1) return n - 1;
	if (n === 1) return 0;
	// Spread the growing crop across the non-final stages 0..n-2.
	return Math.min(n - 2, Math.floor(f * (n - 1)));
}

export function isMature(crop, now, opts) {
	return growthFraction(crop, now, opts) >= 1;
}
