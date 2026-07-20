// Pure coin-ledger logic. No KAPLAY / DOM / chrome — unit-tested in economy.logic.test.js.

// Credit `amount` to `balance`. Negative/invalid amounts are ignored (add nothing).
export function applyAdd(balance, amount) {
	return balance + Math.max(0, amount);
}

// Try to debit `amount` from `balance`. Succeeds only when amount is positive and the
// balance covers it; returns { ok, balance } with an unchanged balance on failure.
export function applySpend(balance, amount) {
	if (amount > 0 && balance >= amount) {
		return { ok: true, balance: balance - amount };
	}
	return { ok: false, balance };
}
