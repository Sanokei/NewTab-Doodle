// Shared read-only game content. PURE. Lives in core so every system agrees on the same
// crops/tools/prices without importing each other. Extend here when adding content.

export const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];
export const DAYS_PER_SEASON = 28;

// A "day" in real seconds (drives watered-reset, shop restock, season progress).
// Kept short so the cycle is observable during manual testing.
export const DAY_SECONDS = 300; // 5 min

// Render z-layers so panels/HUD/toasts stack predictably across systems.
export const LAYERS = {
	GROUND: 0,
	DECOR: 5,
	TILE: 10,
	CROP: 20,
	CURSOR: 50,
	HUD: 100,
	PANEL: 200,
	TOAST: 300,
};

export const TOOLS = {
	hoe: { name: 'Hoe', key: '1', color: [150, 110, 70] },
	seed: { name: 'Seeds', key: '2', color: [110, 170, 90] },
	can: { name: 'Watering Can', key: '3', color: [90, 150, 210] },
	hand: { name: 'Harvest', key: '4', color: [220, 190, 90] },
};

// growSeconds = real seconds from plant to fully grown (grows while the tab is closed).
// seasons = season indices the crop can be grown in. stages = number of growth frames.
export const CROPS = {
	turnip: { name: 'Turnip', seedPrice: 5, sellPrice: 14, growSeconds: 90, yield: 1, stages: 4, seasons: [0, 1], color: [225, 130, 205] },
	carrot: { name: 'Carrot', seedPrice: 6, sellPrice: 16, growSeconds: 150, yield: 1, stages: 4, seasons: [0, 1, 2], color: [235, 140, 60] },
	potato: { name: 'Potato', seedPrice: 8, sellPrice: 22, growSeconds: 240, yield: 2, stages: 4, seasons: [0, 2], color: [190, 150, 110] },
	berry: { name: 'Berry', seedPrice: 10, sellPrice: 20, growSeconds: 300, yield: 3, stages: 4, seasons: [1], color: [205, 65, 95] },
	corn: { name: 'Corn', seedPrice: 12, sellPrice: 30, growSeconds: 420, yield: 2, stages: 5, seasons: [1, 2], color: [240, 210, 85] },
	pumpkin: { name: 'Pumpkin', seedPrice: 15, sellPrice: 55, growSeconds: 600, yield: 1, stages: 5, seasons: [2], color: [230, 130, 45] },
};

// Tool/plot upgrades. `apply` names the state.upgrades.* field it bumps.
export const UPGRADES = {
	can2: { name: 'Steel Watering Can', desc: 'Water a 3-tile row at once', price: 120, field: 'canSize', value: 3 },
	plots2: { name: 'Expand Farm I', desc: 'A bigger field to plant', price: 150, field: 'plots', value: 2 },
	plots3: { name: 'Expand Farm II', desc: 'An even bigger field', price: 400, field: 'plots', value: 3 },
	fert: { name: 'Fertilizer', desc: 'Crops grow 25% faster', price: 300, field: 'growthMul', value: 1.25 },
};

export const DECORATIONS = {
	fence: { name: 'Fence', price: 8, color: [140, 100, 60] },
	path: { name: 'Stone Path', price: 5, color: [170, 170, 175] },
	bush: { name: 'Bush', price: 12, color: [70, 140, 70] },
	scarecrow: { name: 'Scarecrow', price: 40, color: [200, 170, 90] },
	lamp: { name: 'Lamp', price: 25, color: [250, 230, 140] },
};

// Achievements. `check(state)` is a PURE predicate over game state.
export const ACHIEVEMENTS = {
	firstTill: { title: 'Breaking Ground', check: (s) => Object.values(s.tiles).some((t) => t.tilled) },
	firstPlant: { title: 'Green Thumb', check: (s) => s.stats.planted >= 1 },
	firstHarvest: { title: 'First Harvest', check: (s) => s.stats.harvests >= 1 },
	harvest25: { title: 'Bountiful', check: (s) => s.stats.harvests >= 25 },
	rich: { title: 'Cash Crop', check: (s) => s.coins >= 500 },
	allCrops: { title: 'Master Farmer', check: (s) => Object.keys(CROPS).every((c) => (s.stats.grownTypes ?? []).includes(c)) },
	week1: { title: 'One Week In', check: (s) => s.day >= 7 },
};
