// System: soil — pure logic. No KAPLAY / DOM. Tested in soil.logic.test.js.
// Owns the visual state of a tile: grass -> tilled soil -> tilled + watered.

// Color for a tile given its tilled/watered flags. Returns [r, g, b] (0-255).
// A missing/null tile reads as untilled grass.
export function tileColor(tileState) {
	const tilled = !!(tileState && tileState.tilled);
	const watered = !!(tileState && tileState.watered);
	if (!tilled) return [96, 150, 70]; // untilled grass
	if (watered) return [86, 58, 40]; // tilled + watered: darker, wetter soil
	return [120, 84, 58]; // tilled dry soil
}

// Whether a hoe may till this tile: only if it isn't already tilled and holds no crop.
// A null tileState means an untouched, plantable cell -> can till.
export function canTill(tileState) {
	if (!tileState) return true;
	if (tileState.tilled) return false;
	if (tileState.crop) return false;
	return true;
}
