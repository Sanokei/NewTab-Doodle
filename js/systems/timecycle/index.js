// System: timecycle — owns state.day / state.season / state.seasonDay and the
// day/night darkness tint. See js/core/CONTRACTS.md.
import { advance, tintAlpha } from './timecycle.logic.js';

export default function init(ctx) {
	const { k, bus, state, catalog } = ctx;

	// One place for all day math. The live loop, the day:advance event (offline
	// replay), all route through here so day/season stays consistent.
	function doAdvance() {
		const res = advance(
			{ day: state.day, season: state.season, seasonDay: state.seasonDay },
			catalog.DAYS_PER_SEASON
		);
		state.day = res.day;
		state.season = res.season;
		state.seasonDay = res.seasonDay;
		if (res.seasonChanged) bus.emit('season:changed', { season: state.season });
		bus.emit('day:new', { day: state.day, season: state.season, seasonDay: state.seasonDay });
		ctx.save.schedule();
	}

	// Live day ticking.
	k.loop(catalog.DAY_SECONDS, doAdvance);

	// offline replays missed days by emitting day:advance N times on boot.
	bus.on('day:advance', doAdvance);

	// Day/night tint: a fixed full-canvas overlay whose opacity follows the
	// darkness curve. Sits just below the HUD so gameplay stays readable.
	const tint = k.add([
		k.rect(k.width(), k.height()),
		k.pos(0, 0),
		k.color(20, 25, 60),
		k.opacity(0),
		k.fixed(),
		k.z(catalog.LAYERS.CURSOR),
	]);
	tint.onUpdate(() => {
		const frac = (k.time() % catalog.DAY_SECONDS) / catalog.DAY_SECONDS;
		tint.opacity = tintAlpha(frac);
	});
}
