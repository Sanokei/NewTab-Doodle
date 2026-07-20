// Pure audio logic. No WebAudio / KAPLAY / DOM here — see index.js for those.
// Maps named sound effects to oscillator frequencies and derives gain from mute state.

const FREQS = {
	plant: 440,
	harvest: 660,
	buy: 550,
	till: 330,
	water: 500,
	achieve: 880,
	error: 200,
};

// Frequency (Hz) for a named sfx; unknown names fall back to 440.
export function freqFor(sfx) {
	return FREQS[sfx] ?? 440;
}

// Oscillator gain: silent when muted, otherwise a small positive level.
export function gainFor(muted) {
	return muted ? 0 : 0.05;
}
