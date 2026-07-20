// System: crops — planting, real-time growth, harvest. See js/core/CONTRACTS.md.
// Pure growth math lives in crops.logic.js; this file is the KAPLAY view + bus wiring.
import { growthFraction, stageOf, isMature } from './crops.logic.js';

export default function init(ctx) {
	const { k, bus, state, grid, catalog, stateMod, save } = ctx;
	const CROPS = catalog.CROPS;

	// tileKey -> crop game object
	const objs = new Map();

	// crops owns stats.planted/harvests/grownTypes — a loaded/corrupt save can carry
	// these as null or the wrong type (migrate() spreads raw.stats over defaults, so a
	// null field survives). Normalize once so the increments/pushes below never throw
	// mid-harvest and leave state half-committed.
	if (!state.stats || typeof state.stats !== 'object') state.stats = {};
	if (!Number.isFinite(state.stats.planted)) state.stats.planted = 0;
	if (!Number.isFinite(state.stats.harvests)) state.stats.harvests = 0;
	if (!Array.isArray(state.stats.grownTypes)) state.stats.grownTypes = [];

	function growOpts(tile) {
		return {
			growthMul: state.upgrades?.growthMul ?? 1,
			watered: !!tile?.watered,
		};
	}

	function createCropObj(col, row) {
		const key = stateMod.tileKey(col, row);
		if (objs.has(key)) return objs.get(key);
		const tile = stateMod.getTile(state, col, row);
		const crop = tile?.crop;
		if (!crop) return null;
		const def = CROPS[crop.type];
		if (!def) return null;

		const pos = grid.gridToWorld(col, row);
		// crop.type never changes for a live object — resolve per-type constants once.
		const baseColor = def.color ?? [120, 200, 120];
		const GOLD = [245, 205, 80];
		const stages = Math.max(1, def.stages);
		const obj = k.add([
			k.pos(pos.x, pos.y),
			k.circle(grid.TILE ? grid.TILE * 0.28 : 12),
			k.color(baseColor[0], baseColor[1], baseColor[2]),
			k.anchor('center'),
			k.scale(0.3),
			k.z(catalog.LAYERS.CROP),
			k.opacity(1),
			'crop',
		]);

		// Small "ready!" marker that appears when the crop is mature.
		let marker = null;
		let wasMature = null; // null = tint not yet applied; forces first write

		obj.onUpdate(() => {
			const t = stateMod.getTile(state, col, row);
			const c = t?.crop;
			if (!c || c.type !== crop.type) {
				// Crop harvested or replaced out from under this object.
				removeCropObj(col, row);
				return;
			}
			const frac = growthFraction(c, Date.now(), growOpts(t));
			// frac drives smooth sprout→full scale; stage drives a discrete pale→full
			// opacity ramp so each growth step reads even before the golden mature tint.
			const sScale = 0.3 + frac * 0.9;
			obj.scale.x = sScale;
			obj.scale.y = sScale;
			const stage = stageOf(frac, stages);
			obj.opacity = stages > 1 ? 0.55 + (stage / (stages - 1)) * 0.45 : 1;

			const mature = frac >= 1;
			if (mature === wasMature) return;
			wasMature = mature;
			if (mature) {
				// Tint toward golden so harvestable crops read at a glance.
				obj.color.r = GOLD[0];
				obj.color.g = GOLD[1];
				obj.color.b = GOLD[2];
				marker = k.add([
					k.pos(pos.x, pos.y - (grid.TILE ? grid.TILE * 0.42 : 20)),
					k.text('!', { size: 16 }),
					k.color(255, 240, 150),
					k.anchor('center'),
					k.z(catalog.LAYERS.CROP + 1),
				]);
			} else {
				obj.color.r = baseColor[0];
				obj.color.g = baseColor[1];
				obj.color.b = baseColor[2];
				if (marker) {
					marker.destroy();
					marker = null;
				}
			}
		});

		obj.onDestroy(() => {
			if (marker) {
				marker.destroy();
				marker = null;
			}
		});

		objs.set(key, obj);
		return obj;
	}

	function removeCropObj(col, row) {
		const key = stateMod.tileKey(col, row);
		const obj = objs.get(key);
		if (obj) {
			obj.destroy();
			objs.delete(key);
		}
	}

	// Rebuild crop objects for any tiles already planted in a loaded save.
	for (const [key, tile] of Object.entries(state.tiles || {})) {
		if (!tile || !tile.crop) continue;
		const [col, row] = key.split(',').map(Number);
		if (Number.isInteger(col) && Number.isInteger(row)) {
			createCropObj(col, row);
		}
	}

	bus.on('crop:planted', ({ col, row } = {}) => {
		if (!Number.isInteger(col) || !Number.isInteger(row)) return;
		createCropObj(col, row);
	});

	bus.on('tile:acted', ({ col, row, tool } = {}) => {
		if (!Number.isInteger(col) || !Number.isInteger(row)) return;

		if (tool === 'seed') {
			const type = state.selectedSeed;
			const def = CROPS[type];
			if (!def) {
				bus.emit('toast', { text: 'No seed selected' });
				return;
			}
			const t = stateMod.ensureTile(state, col, row);
			if (!t.tilled) {
				bus.emit('toast', { text: 'Till the soil first' });
				return;
			}
			if (t.crop) return;
			if (!def.seasons.includes(state.season)) {
				bus.emit('toast', { text: `Can't grow ${def.name} now` });
				return;
			}
			bus.emit('inventory:remove', {
				category: 'seeds',
				id: type,
				qty: 1,
				cb: (ok) => {
					if (!ok) {
						bus.emit('toast', { text: `No ${def.name} seeds` });
						return;
					}
					t.crop = { type, plantedAt: Date.now(), stage: 0 };
					state.stats.planted++;
					bus.emit('crop:planted', { col, row, type });
					save.schedule();
				},
			});
			return;
		}

		if (tool === 'hand') {
			const t = stateMod.getTile(state, col, row);
			if (!t || !t.crop) return;
			if (!isMature(t.crop, Date.now(), growOpts(t))) {
				bus.emit('toast', { text: 'Not ready yet' });
				return;
			}
			const type = t.crop.type;
			const def = CROPS[type];
			const y = def?.yield ?? 1;
			bus.emit('crop:harvested', { col, row, type, yield: y });
			bus.emit('inventory:add', { category: 'crops', id: type, qty: y });
			state.stats.harvests++;
			if (!state.stats.grownTypes.includes(type)) state.stats.grownTypes.push(type);
			t.crop = null;
			removeCropObj(col, row);
			const pos = grid.gridToWorld(col, row);
			ctx.juice.popText(pos, `+${y}`, def?.color ?? [255, 255, 255]);
			save.schedule();
		}
	});
}
