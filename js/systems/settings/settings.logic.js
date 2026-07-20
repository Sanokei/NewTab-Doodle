// Pure logic for the settings system. No KAPLAY / DOM / chrome — unit tested in
// settings.logic.test.js. See js/core/CONTRACTS.md.

// Validate a pasted save blob. Accepts only JSON that parses to a non-null object
// that looks like a save: it must carry a numeric `coins` OR a `version` field.
// Returns { ok:true, data } on success or { ok:false, error } otherwise.
export function validateImport(text) {
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		return { ok: false, error: 'not valid JSON' };
	}
	if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
		return { ok: false, error: 'not a save object' };
	}
	const looksLikeSave = Number.isFinite(parsed.coins) || 'version' in parsed;
	if (!looksLikeSave) {
		return { ok: false, error: 'missing coins/version' };
	}
	return { ok: true, data: parsed };
}

// Cycle the theme between the two supported values.
export function nextTheme(theme) {
	return theme === 'dark' ? 'day' : 'dark';
}
