import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from './bus.js';

test('on/emit delivers payload', () => {
	const bus = createBus();
	let got = null;
	bus.on('x', (p) => (got = p));
	bus.emit('x', { v: 1 });
	assert.deepEqual(got, { v: 1 });
});

test('unsubscribe stops delivery', () => {
	const bus = createBus();
	let n = 0;
	const un = bus.on('x', () => n++);
	bus.emit('x');
	un();
	bus.emit('x');
	assert.equal(n, 1);
});

test('once fires exactly once', () => {
	const bus = createBus();
	let n = 0;
	bus.once('x', () => n++);
	bus.emit('x');
	bus.emit('x');
	assert.equal(n, 1);
});

test('a throwing handler does not stop others', () => {
	const bus = createBus();
	let reached = false;
	bus.on('x', () => {
		throw new Error('boom');
	});
	bus.on('x', () => (reached = true));
	bus.emit('x');
	assert.equal(reached, true);
});

test('emit with no listeners is a no-op', () => {
	const bus = createBus();
	assert.doesNotThrow(() => bus.emit('nobody', 1));
	assert.equal(bus.listenerCount('nobody'), 0);
});
