# Core

Shared foundation for the KAPLAY new-tab farming game. Systems in `js/systems/<name>/` build
on this and communicate only through `bus` + `state`.

- `engine.js` — the KAPLAY instance (`k`), canvas size.
- `bus.js` — pub/sub event bus (pure, tested).
- `state.js` — `GameState` shape + accessors + migration (pure, tested).
- `grid.js` — grid ↔ world geometry (pure, tested).
- `catalog.js` — all game content: crops, tools, upgrades, decorations, achievements, layers, timing.
- `save.js` — chrome.storage.local → localStorage → memory persistence + autosave.
- `assets.js` — loads each system's `assets.json` manifest.
- `juice.js` — confetti + floating text.
- `registry.js` — the fixed list of systems and their init order.
- `main.js` — bootstrap (entry is `js/main.js`, which imports this).
- `CONTRACTS.md` — **the interface spec every system codes against. Read this first.**

Run `npm test` (Node's built-in test runner) for the pure-logic tests.
