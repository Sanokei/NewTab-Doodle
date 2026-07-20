// System: offline — replay days missed while the tab was closed + welcome-back toast.
// Initialized LAST, after every other system has subscribed. See js/core/CONTRACTS.md.
import { missedDays } from './offline.logic.js';

export default function init(ctx) {
	const { k, bus, state, catalog } = ctx;

	const n = missedDays(state.lastSeen, Date.now(), catalog.DAY_SECONDS);

	// Defer a beat so every listener (timecycle, watering, achievements, shop...) is ready,
	// then replay the missed DAY count. timecycle performs each day and emits day:new.
	// Crops grow off their plantedAt timestamps, so they're already further along — we do
	// NOT touch state.day or crops here.
	k.wait(0.05, () => {
		for (let i = 0; i < n; i++) bus.emit('day:advance');
		if (n > 0) bus.emit('toast', { text: `Welcome back! ${n} day${n === 1 ? '' : 's'} passed.` });
	});
}
