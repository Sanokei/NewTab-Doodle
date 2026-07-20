// timecycle pure logic — no KAPLAY / DOM. Tested in timecycle.logic.test.js.
// Owns the day/season/seasonDay math and the day-night darkness curve.

// Advance one day. seasonDay counts 1..daysPerSeason; when it would exceed
// daysPerSeason it wraps to 1 and the season steps forward (0..3, wrapping 3->0).
export function advance({ day, season, seasonDay }, daysPerSeason) {
	const nextDay = day + 1;
	let nextSeasonDay = seasonDay + 1;
	let nextSeason = season;
	let seasonChanged = false;
	if (nextSeasonDay > daysPerSeason) {
		nextSeasonDay = 1;
		nextSeason = (season + 1) % 4;
		seasonChanged = true;
	}
	return { day: nextDay, season: nextSeason, seasonDay: nextSeasonDay, seasonChanged };
}

// Darkness alpha for a fraction (0..1) through the current day. Darkest at the
// day boundaries (frac 0 and 1 = night) and brightest at midday (frac ~0.5).
// Uses a raised-cosine so the curve is smooth: 0.35 at the ends, ~0 at midday.
const MAX_TINT = 0.35;

export function tintAlpha(frac) {
	const f = Math.min(1, Math.max(0, frac));
	// cos(0)=cos(2pi)=1 at the boundaries, cos(pi)=-1 at f=0.5.
	// (cos(2*pi*f) + 1) / 2 -> 1 at ends, 0 at midday.
	return MAX_TINT * (Math.cos(2 * Math.PI * f) + 1) / 2;
}
