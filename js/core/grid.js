// Grid geometry. PURE (no KAPLAY / DOM). Systems convert between grid cells and world px here.

export const TILE = 48; // px per tile
export const ORIGIN_X = 72; // px offset of grid top-left
export const ORIGIN_Y = 132;
export const COLS = 12; // absolute max columns the canvas supports
export const ROWS = 8; // absolute max rows

// Playable farm size grows with the `plots` upgrade (1..N).
export function farmBounds(plots = 1) {
	return {
		cols: Math.min(COLS, 5 + (Math.max(1, plots) - 1) * 2),
		rows: Math.min(ROWS, 4 + (Math.max(1, plots) - 1)),
	};
}

export function gridToWorld(col, row) {
	return { x: ORIGIN_X + col * TILE + TILE / 2, y: ORIGIN_Y + row * TILE + TILE / 2 };
}

export function worldToGrid(x, y) {
	return {
		col: Math.floor((x - ORIGIN_X) / TILE),
		row: Math.floor((y - ORIGIN_Y) / TILE),
	};
}

export function inBounds(col, row, plots = 1) {
	const b = farmBounds(plots);
	return col >= 0 && row >= 0 && col < b.cols && row < b.rows;
}

// Iterate every playable cell (for rendering / day-tick sweeps).
export function forEachCell(plots, fn) {
	const b = farmBounds(plots);
	for (let row = 0; row < b.rows; row++) {
		for (let col = 0; col < b.cols; col++) {
			fn(col, row);
		}
	}
}
