// System: interaction — pure logic (no KAPLAY / DOM). Tested in interaction.logic.test.js.
// Importing the pure core grid module is allowed.

// Map a world-space mouse position to the farm cell under it.
// Returns { col, row } when the point is inside the playable farm bounds, else null.
export function pickCell(mousePos, gridMod, plots) {
	const { col, row } = gridMod.worldToGrid(mousePos.x, mousePos.y);
	if (!gridMod.inBounds(col, row, plots)) return null;
	return { col, row };
}
