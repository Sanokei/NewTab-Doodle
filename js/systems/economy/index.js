// System: economy — the coin ledger. OWNS state.coins and stats.coinsEarned/coinsSpent.
// See js/core/CONTRACTS.md. Pure math lives in economy.logic.js.
import { applyAdd, applySpend } from './economy.logic.js';

export default function init(ctx) {
	const { bus, state } = ctx;

	bus.on('coins:add', ({ amount }) => {
		state.coins = applyAdd(state.coins, amount);
		state.stats.coinsEarned += Math.max(0, amount || 0);
		bus.emit('coins:changed', { coins: state.coins });
		ctx.save.schedule();
	});

	bus.on('coins:spend', ({ amount, cb }) => {
		const r = applySpend(state.coins, amount);
		if (r.ok) {
			state.coins = r.balance;
			state.stats.coinsSpent += amount;
			bus.emit('coins:changed', { coins: state.coins });
			ctx.save.schedule();
		} else {
			bus.emit('toast', { text: 'Not enough coins' });
		}
		if (cb) cb(r.ok);
	});

	// Broadcast the starting balance once so the HUD shows it on boot.
	bus.emit('coins:changed', { coins: state.coins });
}
