// Pure logic for the upgrades system. No KAPLAY / DOM — imported by tests.
// An upgrade def is a catalog.UPGRADES entry: { name, desc, price, field, value }.

// Owned when the state field has already reached (or passed) the upgrade's target value.
export function isPurchased(stateUpgrades, def) {
	return ((stateUpgrades && stateUpgrades[def.field]) || 0) >= def.value;
}

// Return a NEW upgrades object with the def's field set to its value. Never mutates the input.
export function applyUpgrade(stateUpgrades, def) {
	return { ...stateUpgrades, [def.field]: def.value };
}
