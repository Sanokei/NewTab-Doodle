// System: offline — pure logic. No KAPLAY / DOM / chrome. Tested in offline.logic.test.js.

// Count whole in-game days elapsed while the tab was closed.
//   lastSeen  -> epoch ms of the last save (state.lastSeen), may be null/undefined
//   now       -> epoch ms now (Date.now())
//   daySeconds-> real seconds per in-game day (catalog.DAY_SECONDS)
//   cap       -> max days to replay, so a long absence doesn't lock the boot loop
// Returns an integer in [0, cap]; 0 when lastSeen is missing or not a finite number.
export function missedDays(lastSeen, now, daySeconds, cap = 60) {
	if (!Number.isFinite(lastSeen)) return 0;
	return Math.min(cap, Math.max(0, Math.floor((now - lastSeen) / 1000 / daySeconds)));
}
