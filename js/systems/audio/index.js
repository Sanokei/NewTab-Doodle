// System: audio — procedural sound effects (WebAudio) + celebratory particles.
// See js/core/CONTRACTS.md. Pure mapping lives in audio.logic.js.
import { freqFor, gainFor } from './audio.logic.js';

export default function init(ctx) {
	const { k, bus, state, grid, catalog, juice } = ctx;

	let audioCtx = null;

	function ensureCtx() {
		if (audioCtx) return audioCtx;
		const Ctor = window.AudioContext || window.webkitAudioContext;
		if (!Ctor) return null;
		audioCtx = new Ctor();
		return audioCtx;
	}

	function playSfx(name) {
		if (state.settings.muted) return;
		try {
			if (!ensureCtx()) return;
			const o = audioCtx.createOscillator();
			const g = audioCtx.createGain();
			o.frequency.value = freqFor(name);
			g.gain.value = gainFor(false);
			o.connect(g);
			g.connect(audioCtx.destination);
			o.start();
			o.stop(audioCtx.currentTime + 0.09);
		} catch {
			// audio is best-effort; never let a failed beep break the game
		}
	}

	// Browsers start AudioContexts suspended until a user gesture; resume on first press.
	k.onMousePress(() => {
		if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
	});

	bus.on('crop:planted', () => playSfx('plant'));
	bus.on('tile:tilled', () => playSfx('till'));
	bus.on('tile:watered', () => playSfx('water'));

	bus.on('crop:harvested', ({ col, row, type, yield: y }) => {
		playSfx('harvest');
		juice.addConfetti({ pos: grid.gridToWorld(col, row), count: 20, color: catalog.CROPS[type]?.color });
		juice.popText(grid.gridToWorld(col, row), `+${y ?? 1}`, catalog.CROPS[type]?.color);
	});

	bus.on('achievement:unlocked', () => {
		playSfx('achieve');
		juice.addConfetti({ count: 60 });
	});

	bus.on('audio:play', ({ sfx }) => playSfx(sfx));
}
