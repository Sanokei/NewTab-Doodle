// Loads each system's optional asset manifest (js/systems/<name>/assets.json).
// Systems that draw procedurally can leave their manifest empty ({}).
import { k } from './engine.js';
import { SYSTEM_NAMES } from './registry.js';

// Sprite/sound filenames in a manifest are resolved from the extension root.
k.loadRoot('');

function applyManifest(data) {
	if (!data || typeof data !== 'object') return;
	(data.sprites ?? []).forEach((s) => {
		try {
			k.loadSprite(s.name, s.filename, s.kwargs ?? {});
		} catch (e) {
			console.warn('loadSprite failed', s, e);
		}
	});
	(data.sounds ?? []).forEach((s) => {
		try {
			k.loadSound(s.name, s.filename);
		} catch (e) {
			console.warn('loadSound failed', s, e);
		}
	});
}

export async function loadAllAssets() {
	for (const name of SYSTEM_NAMES) {
		try {
			const res = await fetch(`js/systems/${name}/assets.json`);
			if (!res.ok) continue;
			const data = await res.json();
			applyManifest(data);
		} catch {
			// missing/empty manifest is fine
		}
	}
}
