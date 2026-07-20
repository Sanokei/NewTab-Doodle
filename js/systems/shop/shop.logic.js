// Pure shop economy math. No KAPLAY / DOM / bus — see js/core/CONTRACTS.md.

// Cost to buy one seed of `id`.
export function buyCost(catalogCrops, id) {
	return catalogCrops[id].seedPrice;
}

// Total coin value of selling every crop in `inventoryCrops` (an { id: qty } map),
// priced by catalogCrops[id].sellPrice. Unknown ids and empty inventory contribute 0.
export function sellValue(inventoryCrops, catalogCrops) {
	let total = 0;
	for (const id of Object.keys(inventoryCrops || {})) {
		const qty = inventoryCrops[id];
		const crop = catalogCrops[id];
		if (!crop || !Number.isFinite(qty)) continue;
		total += qty * crop.sellPrice;
	}
	return total;
}
