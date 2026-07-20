// Builds two single-file distributables from the bundled game:
//   dist/farm.user.js  — Tampermonkey userscript (KAPLAY inlined, GM storage)
//   dist/farm.html     — standalone self-contained page (open / bookmark / set as homepage)
//
// Prereq: bun build js/main.js --outfile dist/farm.bundle.js --format=iife --target=browser
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const R = (...p) => join(root, ...p);
const kaplay = readFileSync(R('js/plugins/kaplay.js'), 'utf8');
const bundle = readFileSync(R('dist/farm.bundle.js'), 'utf8');
const version = JSON.parse(readFileSync(R('package.json'), 'utf8')).version;

// After kaplay.js runs, `window.kaplay` is the callable but the local `var kaplay` is the
// namespace object — rebind the local so the bundle's free `kaplay` reference is the function.
const glue = `\n;kaplay = (typeof window !== 'undefined' && window.kaplay) ? window.kaplay : (kaplay && kaplay.default ? kaplay.default : kaplay);\n`;

const userscript = `// ==UserScript==
// @name         Kino Farm — New Tab
// @namespace    https://github.com/Sanokei/NewTab-Doodle
// @version      ${version}
// @description  A cozy KAPLAY farming game on a page of your choosing.
// @author       Sanokei
// @match        https://YOUR-NEWTAB-URL.example/*
// @include      /[?&]kinofarm(=|&|$)/
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-idle
// @noframes
// ==/UserScript==
//
// HOW TO POINT THIS AT A PAGE (userscripts CANNOT take over chrome://newtab directly):
//  Option 1 (any page on demand): open any blank-ish URL with ?kinofarm in it,
//           e.g.  https://example.com/?kinofarm  — the @include line above matches it.
//  Option 2 (real new tab): install a "New Tab Redirect" extension, point it at a URL
//           (e.g. https://example.com/?kinofarm), and this script runs there.
//  Edit the @match line to your own URL if you prefer an exact match.
(function () {
	'use strict';
	// ---- KAPLAY v3001.0.9 (vendored) ----
	${kaplay}
	${glue}
	// ---- take over the page as a blank full-screen canvas host ----
	try {
		document.documentElement.style.margin = '0';
		document.body.style.margin = '0';
		document.body.style.overflow = 'hidden';
		document.body.innerHTML = '';
		document.title = 'Farm';
	} catch (e) { /* ignore */ }
	// ---- game bundle (all systems) ----
	${bundle}
})();
`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Kino Farm</title>
<style>html,body{margin:0;height:100%;background:#7cae5c;overflow:hidden}canvas{display:block}</style>
</head>
<body>
<!-- KAPLAY v3001.0.9 (vendored) -->
<script>${kaplay}</script>
<!-- game bundle (all systems) -->
<script>${bundle}</script>
</body>
</html>
`;

writeFileSync(R('dist/farm.user.js'), userscript);
writeFileSync(R('dist/farm.html'), html);
console.log('wrote dist/farm.user.js (' + userscript.length + ' bytes) and dist/farm.html (' + html.length + ' bytes)');
