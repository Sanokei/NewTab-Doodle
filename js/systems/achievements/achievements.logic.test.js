import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newlyUnlocked } from './achievements.logic.js';

const CAT = {
	a: { title: 'A', check: (s) => s.coins >= 100 },
	b: { title: 'B', check: (s) => s.day >= 2 },
};

test('none unlocked initially', () => {
	const news = newlyUnlocked({ coins: 0, day: 1 }, CAT, []);
	assert.deepEqual(news, []);
});

test('some unlock as state changes', () => {
	const news = newlyUnlocked({ coins: 150, day: 1 }, CAT, []);
	assert.deepEqual(news, [{ id: 'a', title: 'A' }]);

	const both = newlyUnlocked({ coins: 150, day: 2 }, CAT, []);
	assert.deepEqual(both, [
		{ id: 'a', title: 'A' },
		{ id: 'b', title: 'B' },
	]);
});

test('already-unlocked ids are not returned again', () => {
	const news = newlyUnlocked({ coins: 150, day: 2 }, CAT, ['a']);
	assert.deepEqual(news, [{ id: 'b', title: 'B' }]);

	const none = newlyUnlocked({ coins: 150, day: 2 }, CAT, ['a', 'b']);
	assert.deepEqual(none, []);
});

test('does not mutate inputs', () => {
	const state = { coins: 150, day: 2 };
	const unlocked = ['a'];
	newlyUnlocked(state, CAT, unlocked);
	assert.deepEqual(state, { coins: 150, day: 2 });
	assert.deepEqual(unlocked, ['a']);
});

test('tolerates undefined unlockedArray and empty catalog', () => {
	assert.deepEqual(newlyUnlocked({ coins: 150 }, CAT, undefined), [{ id: 'a', title: 'A' }]);
	assert.deepEqual(newlyUnlocked({ coins: 150 }, {}, []), []);
});
