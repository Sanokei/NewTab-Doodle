// Persistence adapter (view/runtime layer — do not import in node tests).
// Uses chrome.storage.local in the extension, falls back to localStorage, then in-memory.
import { defaultState, migrate } from './state.js';

const KEY = 'kino.farm.save.v1';
const memStore = {};

function hasChrome() {
	return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
}
function hasLocalStorage() {
	try {
		return typeof localStorage !== 'undefined';
	} catch {
		return false;
	}
}

export function nowMs() {
	return Date.now();
}

function loadRaw() {
	return new Promise((resolve) => {
		if (hasChrome()) {
			chrome.storage.local.get(KEY, (res) => {
				if (chrome.runtime && chrome.runtime.lastError) return resolve(null);
				resolve(res ? res[KEY] ?? null : null);
			});
		} else if (hasLocalStorage()) {
			try {
				const raw = localStorage.getItem(KEY);
				resolve(raw ? JSON.parse(raw) : null);
			} catch {
				resolve(null);
			}
		} else {
			resolve(memStore[KEY] ?? null);
		}
	});
}

function saveRaw(data) {
	return new Promise((resolve) => {
		if (hasChrome()) {
			chrome.storage.local.set({ [KEY]: data }, () => resolve());
		} else if (hasLocalStorage()) {
			try {
				localStorage.setItem(KEY, JSON.stringify(data));
			} catch {
				/* quota / private mode — ignore */
			}
			resolve();
		} else {
			memStore[KEY] = JSON.parse(JSON.stringify(data));
			resolve();
		}
	});
}

export async function loadState() {
	const raw = await loadRaw();
	return raw ? migrate(raw) : defaultState();
}

let saveTimer = null;
export function scheduleSave(state, delay = 600) {
	state.lastSeen = nowMs();
	if (saveTimer) clearTimeout(saveTimer);
	saveTimer = setTimeout(() => {
		saveTimer = null;
		saveRaw(state);
	}, delay);
}

export async function saveNow(state) {
	state.lastSeen = nowMs();
	if (saveTimer) {
		clearTimeout(saveTimer);
		saveTimer = null;
	}
	await saveRaw(state);
}

export function resetSave() {
	return saveRaw(defaultState());
}

// Overwrite the save with imported data (migrated defensively). Used by settings import.
export function overwriteSave(data) {
	return saveRaw(migrate(data));
}
