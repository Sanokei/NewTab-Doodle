// Visual/particle helpers (view layer). Ported from the original doodle's addConfetti.
import { k } from './engine.js';
import { LAYERS } from './catalog.js';

const DEF_COUNT = 40;
const DEF_GRAVITY = 800;
const DEF_AIR_DRAG = 0.9;
const DEF_VELOCITY = [400, 1600];
const DEF_ANGULAR_VELOCITY = [-200, 200];
const DEF_FADE = 0.4;
const DEF_SPREAD = 60;
const DEF_SPIN = [2, 8];

// Burst of confetti at a position (e.g. on harvest / purchase).
export function addConfetti(opt = {}) {
	const sample = (s) => (typeof s === 'function' ? s() : s);
	const origin = sample(opt.pos ?? k.center());
	for (let i = 0; i < (opt.count ?? DEF_COUNT); i++) {
		const p = k.add([
			k.pos(origin),
			k.choose([k.rect(k.rand(4, 12), k.rand(4, 12)), k.circle(k.rand(3, 7))]),
			k.color(sample(opt.color ?? k.hsl2rgb(k.rand(0, 1), 0.7, 0.6))),
			k.opacity(1),
			k.lifespan(3),
			k.scale(1),
			k.anchor('center'),
			k.rotate(k.rand(0, 360)),
			k.z(LAYERS.TOAST),
		]);
		const spin = k.rand(DEF_SPIN[0], DEF_SPIN[1]);
		const heading = sample(opt.heading ?? 0) - 90;
		const head = heading + k.rand(-DEF_SPREAD / 2, DEF_SPREAD / 2);
		const vel = sample(opt.velocity ?? k.rand(DEF_VELOCITY[0], DEF_VELOCITY[1]));
		let velX = Math.cos(k.deg2rad(head)) * vel;
		let velY = Math.sin(k.deg2rad(head)) * vel;
		const velA = k.rand(DEF_ANGULAR_VELOCITY[0], DEF_ANGULAR_VELOCITY[1]);
		p.onUpdate(() => {
			velY += DEF_GRAVITY * k.dt();
			p.pos.x += velX * k.dt();
			p.pos.y += velY * k.dt();
			p.angle += velA * k.dt();
			p.opacity -= DEF_FADE * k.dt();
			velX *= DEF_AIR_DRAG;
			velY *= DEF_AIR_DRAG;
			p.scale.x = k.wave(-1, 1, k.time() * spin);
		});
	}
}

// Floating "+N" style text that drifts up and fades. Great for coins / harvest counts.
export function popText(pos, text, color = [255, 255, 255]) {
	const t = k.add([
		k.text(String(text), { size: 20 }),
		k.pos(pos),
		k.anchor('center'),
		k.color(...color),
		k.opacity(1),
		k.z(LAYERS.TOAST),
	]);
	t.onUpdate(() => {
		t.pos.y -= 40 * k.dt();
		t.opacity -= 1.1 * k.dt();
		if (t.opacity <= 0) t.destroy();
	});
	return t;
}
