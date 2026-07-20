// Pure placement logic for decorations. No KAPLAY / DOM — unit-tested in decorations.logic.test.js.
// Owns the rules for what a decoration costs and whether a cell is free to place on.

// Price of a decoration type from the catalog's DECORATIONS map.
export function cost(catalogDecor, type) {
	return catalogDecor[type].price;
}

// Is there already a decoration sitting on this cell?
export function occupied(decorations, col, row) {
	return decorations.some((d) => d.col === col && d.row === row);
}

// A decoration can go on a cell only if nothing else is already there.
export function canPlace(decorations, col, row) {
	return !occupied(decorations, col, row);
}
