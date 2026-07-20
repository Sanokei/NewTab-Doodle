// Canonical game state shape + pure accessors. PURE (no KAPLAY / DOM / chrome).
// Every system reads/writes this single object (passed as ctx.state). Ownership of each
// field is documented in js/core/CONTRACTS.md.

export const SCHEMA_VERSION = 1;

export function defaultState() {
	return {
		version: SCHEMA_VERSION,
		coins: 50,
		day: 1,
		season: 0, // index into catalog SEASONS
		seasonDay: 1, // 1..DAYS_PER_SEASON
		lastSeen: null, // epoch ms of last save; set by save.js
		selectedTool: 'hoe', // hoe | seed | can | hand
		selectedSeed: 'turnip', // crop id from catalog.CROPS
		tiles: {}, // `${col},${row}` -> Tile
		inventory: {
			seeds: { turnip: 3 },
			crops: {},
			items: {},
		},
		upgrades: { canSize: 1, plots: 1, growthMul: 1 },
		achievements: [], // unlocked achievement ids
		decorations: [], // { type, col, row }
		settings: { muted: false, theme: 'day' },
		stats: { harvests: 0, planted: 0, coinsEarned: 0, coinsSpent: 0, grownTypes: [] },
	};
}

// Tile: { tilled:boolean, watered:boolean, crop: null | { type, plantedAt, stage } }
export function newTile() {
	return { tilled: false, watered: false, crop: null };
}

export function tileKey(col, row) {
	return `${col},${row}`;
}

export function getTile(state, col, row) {
	return state.tiles[tileKey(col, row)] || null;
}

export function ensureTile(state, col, row) {
	const key = tileKey(col, row);
	if (!state.tiles[key]) state.tiles[key] = newTile();
	return state.tiles[key];
}

// Defensive migration: never throw, always return a valid state.
export function migrate(raw) {
	const base = defaultState();
	if (!raw || typeof raw !== 'object') return base;
	const s = { ...base, ...raw };
	s.version = SCHEMA_VERSION;
	s.coins = Number.isFinite(raw.coins) ? raw.coins : base.coins;
	s.day = Number.isFinite(raw.day) ? raw.day : base.day;
	s.season = Number.isInteger(raw.season) ? raw.season : base.season;
	s.seasonDay = Number.isFinite(raw.seasonDay) ? raw.seasonDay : base.seasonDay;
	s.inventory = {
		seeds: { ...(raw.inventory?.seeds ?? base.inventory.seeds) },
		crops: { ...(raw.inventory?.crops ?? {}) },
		items: { ...(raw.inventory?.items ?? {}) },
	};
	s.upgrades = { ...base.upgrades, ...(raw.upgrades ?? {}) };
	s.settings = { ...base.settings, ...(raw.settings ?? {}) };
	s.stats = { ...base.stats, ...(raw.stats ?? {}) };
	s.tiles = raw.tiles && typeof raw.tiles === 'object' ? raw.tiles : {};
	s.achievements = Array.isArray(raw.achievements) ? raw.achievements : [];
	s.decorations = Array.isArray(raw.decorations) ? raw.decorations : [];
	return s;
}
