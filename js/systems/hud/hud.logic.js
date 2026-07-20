// Pure HUD formatting helpers. No KAPLAY / DOM — safe to unit-test under node.

// Season name for an index, with a safe fallback for out-of-range / bad input.
export function seasonLabel(season, seasons) {
	if (Array.isArray(seasons) && Number.isInteger(season) && season >= 0 && season < seasons.length) {
		return seasons[season];
	}
	return '???';
}

// Coin count -> short label, e.g. 42 -> "42c".
export function formatCoins(n) {
	const v = Number.isFinite(n) ? n : 0;
	return `${v}c`;
}

// Day + season line, e.g. "Day 3 · Spring".
export function formatDay(state, seasons) {
	const day = state && Number.isFinite(state.day) ? state.day : 1;
	const season = state ? state.season : undefined;
	return `Day ${day} · ${seasonLabel(season, seasons)}`;
}
