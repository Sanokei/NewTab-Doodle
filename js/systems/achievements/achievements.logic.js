// Pure milestone logic — no KAPLAY / DOM / bus. Tested in achievements.logic.test.js.

// Returns the catalog achievements whose check(state) is now true but whose id is not
// already in unlockedArray. Inputs are never mutated. `unlockedArray` may be undefined.
export function newlyUnlocked(state, catalogAchievements, unlockedArray) {
	const already = new Set(unlockedArray ?? []);
	const out = [];
	for (const [id, def] of Object.entries(catalogAchievements ?? {})) {
		if (already.has(id)) continue;
		if (def && typeof def.check === 'function' && def.check(state)) {
			out.push({ id, title: def.title });
		}
	}
	return out;
}
