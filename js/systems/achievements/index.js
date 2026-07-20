// System: achievements — tracks milestones and toasts on unlock. OWNS state.achievements.
// See js/core/CONTRACTS.md. Pure logic lives in achievements.logic.js.
import { newlyUnlocked } from './achievements.logic.js';

export default function init(ctx) {
	const { bus, state, catalog } = ctx;

	function evaluate() {
		const news = newlyUnlocked(state, catalog.ACHIEVEMENTS, state.achievements);
		for (const a of news) {
			state.achievements.push(a.id);
			bus.emit('achievement:unlocked', { id: a.id, title: a.title });
			bus.emit('toast', { text: `🏆 ${a.title}` });
		}
		if (news.length) ctx.save.schedule();
	}

	// Re-check whenever milestone-relevant state may have changed.
	const events = ['crop:harvested', 'crop:planted', 'tile:tilled', 'coins:changed', 'day:new', 'inventory:changed'];
	for (const evt of events) bus.on(evt, evaluate);

	// Catch conditions already satisfied by a loaded save.
	bus.on('scene:ready', evaluate);
}
