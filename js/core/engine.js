// KAPLAY instance (view layer — NOT importable under node; it calls kaplay() at import time).
// `kaplay` is the global set by the vendored js/plugins/kaplay.js (v3001.0.9).
import { TILE, ORIGIN_X, ORIGIN_Y, COLS, ROWS } from './grid.js';

export const WIDTH = ORIGIN_X * 2 + COLS * TILE;
export const HEIGHT = ORIGIN_Y + ROWS * TILE + 96;

/* global kaplay */
export const k = kaplay({
	global: false,
	loadingScreen: false,
	background: [126, 176, 94],
	width: WIDTH,
	height: HEIGHT,
	letterbox: true,
	crisp: true,
});
