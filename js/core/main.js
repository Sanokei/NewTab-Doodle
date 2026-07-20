// Game bootstrap. Loads save, loads assets, builds the farm scene, inits every system.
import { k } from './engine.js';
import { bus } from './bus.js';
import { loadState, scheduleSave, saveNow, resetSave, overwriteSave } from './save.js';
import * as stateMod from './state.js';
import * as grid from './grid.js';
import * as catalog from './catalog.js';
import * as juice from './juice.js';
import { loadAllAssets } from './assets.js';
import { SYSTEMS } from './registry.js';

async function boot() {
	let state = await loadState();
	await loadAllAssets().catch((e) => console.warn('asset load failed', e));

	// ctx is the ONLY thing passed to systems. See js/core/CONTRACTS.md.
	const ctx = {
		k,
		bus,
		state,
		grid,
		catalog,
		juice,
		stateMod,
		save: {
			schedule: () => scheduleSave(state),
			now: () => saveNow(state),
		},
	};

	// Any system can request a debounced autosave.
	bus.on('state:dirty', () => scheduleSave(state));

	// Reset flow: wipe save and reload the tab for a clean state.
	bus.on('settings:reset', async () => {
		await resetSave();
		location.reload();
	});

	// Import flow: overwrite save with provided data and reload.
	bus.on('settings:import', async ({ data } = {}) => {
		if (!data) return;
		await overwriteSave(data);
		location.reload();
	});

	k.scene('farm', () => {
		for (const [name, init] of SYSTEMS) {
			try {
				init(ctx);
			} catch (e) {
				console.error(`system "${name}" init failed`, e);
			}
		}
		bus.emit('scene:ready', ctx);
	});

	k.go('farm');

	// Persist when the tab is hidden or closed.
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'hidden') saveNow(state);
	});
	window.addEventListener('beforeunload', () => saveNow(state));

	// Expose for debugging in the console.
	window.__farm = ctx;
}

boot();
