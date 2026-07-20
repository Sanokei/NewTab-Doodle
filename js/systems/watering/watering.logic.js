// Pure watering logic (no KAPLAY / DOM). Tested in watering.logic.test.js.

// Columns watered by one can-swing: the clicked column plus (canSize-1) columns to
// its right, each clamped into [0, bounds.cols-1] and de-duplicated (so clamping at
// the right edge never yields out-of-range indices or repeats).
export function wateredCols(col, canSize, bounds) {
	const size = Math.max(1, Math.floor(canSize) || 1);
	const maxCol = bounds.cols - 1;
	const seen = new Set();
	const cols = [];
	for (let i = 0; i < size; i++) {
		const c = Math.min(maxCol, Math.max(0, col + i));
		if (!seen.has(c)) {
			seen.add(c);
			cols.push(c);
		}
	}
	return cols;
}
