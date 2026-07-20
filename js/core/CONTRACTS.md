# Core contracts — the interface every system codes against

Systems live in `js/systems/<name>/` and export a **default `init(ctx)`**. They **never import
each other** — all cross-system communication goes through `ctx.bus` (events) and `ctx.state`
(shared object). Shared read-only content (crops, tools, prices, layers) lives in
`js/core/catalog.js`. This file is the source of truth; keep it in sync if you add events.

## ctx (the only argument to init)

```js
init(ctx) // ctx = {
//   k        -> KAPLAY instance (ctx.k.add, ctx.k.onClick, ctx.k.onUpdate, ...)
//   bus      -> { on(evt,fn)->unsub, once, off, emit(evt,payload) }
//   state    -> the live GameState singleton (read/write your own fields)
//   grid     -> js/core/grid.js  (TILE, gridToWorld, worldToGrid, farmBounds, inBounds, forEachCell)
//   catalog  -> js/core/catalog.js (CROPS, TOOLS, UPGRADES, DECORATIONS, ACHIEVEMENTS,
//                                   SEASONS, DAYS_PER_SEASON, DAY_SECONDS, LAYERS)
//   juice    -> { addConfetti(opt), popText(pos,text,color) }
//   stateMod -> js/core/state.js (tileKey, getTile, ensureTile, newTile, ...)
//   save     -> { schedule(), now() }  // request a debounced or immediate save
// }
```

The farm scene is already active when `init` runs, so `ctx.k.add([...])` places objects in it.
After you change persistent state, call `ctx.save.schedule()` (or `ctx.bus.emit('state:dirty')`).

## GameState shape (js/core/state.js `defaultState()`)

```
coins:number  day:number  season:number(0-3)  seasonDay:number
lastSeen:number|null   selectedTool:'hoe'|'seed'|'can'|'hand'   selectedSeed:cropId
tiles: { "col,row": { tilled:bool, watered:bool, crop: null | { type, plantedAt(ms), stage } } }
inventory: { seeds:{id:qty}, crops:{id:qty}, items:{id:qty} }
upgrades: { canSize:number, plots:number, growthMul:number }
achievements: string[]   decorations: [{type,col,row}]   settings:{muted:bool, theme}
stats: { harvests, planted, coinsEarned, coinsSpent, grownTypes:string[] }
```

### Field ownership (who WRITES it — everyone may read)
- `coins`, `stats.coinsEarned/coinsSpent` — **economy**
- `day`, `season`, `seasonDay` — **timecycle** / **offline**
- `selectedTool` — **hud** (toolbar); `selectedSeed` — **inventory** (seed picker)
- `tiles[k].tilled` — **soil**; `.watered` — **watering**; `.crop`, `stats.harvests/planted/grownTypes` — **crops**
- `inventory.*` — **inventory**; `upgrades.*` — **upgrades**; `achievements` — **achievements**
- `decorations` — **decorations**; `settings` — **settings**

## Event catalog (ctx.bus)

Coins / economy (owned by **economy**):
- `coins:add` `{ amount, reason? }` — credit coins.
- `coins:spend` `{ amount, reason?, cb(ok:boolean) }` — try to debit; `cb` receives success.
- `coins:changed` `{ coins }` — broadcast after any balance change.

Tiles / farming:
- `tile:acted` `{ col, row, tool }` — **interaction** fires when a tile is clicked with a tool.
  soil/crops/watering listen and act if `tool` matches theirs.
- `tile:tilled` `{ col, row }` — **soil** after tilling.
- `tile:watered` `{ col, row }` — **watering** after watering.
- `crop:planted` `{ col, row, type }` — **crops** after a seed is planted.
- `crop:harvested` `{ col, row, type, yield }` — **crops** after harvest (economy/achievements/juice listen).

Inventory (owned by **inventory**):
- `inventory:add` `{ category:'seeds'|'crops'|'items', id, qty }`
- `inventory:remove` `{ category, id, qty, cb(ok:boolean) }`
- `inventory:changed` `{ inventory }`
- `inventory:selectSeed` `{ type }` — request selecting a seed (inventory sets state.selectedSeed).

Tools (owned by **hud**):
- `tool:select` `{ tool }` — request; hud sets state.selectedTool.
- `tool:changed` `{ tool }` — broadcast.

Time (owned by **timecycle** / **offline**):
- `day:advance` — request to advance ONE day. **timecycle** performs it (its live loop and this event
  both call the same day math), then emits `day:new`. **offline** emits this N times on boot to
  replay days missed while the tab was closed. Nobody else mutates `state.day`.
- `day:new` `{ day, season, seasonDay }` — a new day began (watering resets, shop restocks, crops sweep).
- `season:changed` `{ season }`.

Panels — shop / upgrades / settings / decorations (canonical modal pattern):
- `panel:open` `{ id }` — open the panel with this `id` ('shop'|'upgrades'|'settings'|'decorations').
  Every panel system listens: if `id` is mine → show; otherwise → hide myself. The **hud** renders the
  buttons that emit this. Also hide on `panel:closeAll` or the Escape key.
- `panel:closeAll` — close every panel (e.g. clicking the farm, pressing Escape).
- `shop:buy` `{ kind:'seed'|'upgrade'|'decoration', id, cb(ok) }` — shop coordinates a purchase.
- `upgrade:bought` `{ id }` — **upgrades** after applying an upgrade (soil listens to grow the field).
- `decoration:place` `{ type, col, row, cb(ok) }` — request to place a decoration (decorations listens).

Feedback:
- `toast` `{ text, kind? }` — **hud** shows a transient message (any system may emit).
- `achievement:unlocked` `{ id, title }` — **achievements** on unlock.
- `audio:play` `{ sfx }` — **audio** plays a named sound (respects settings.muted).
- `settings:changed` `{ settings }`; `settings:reset` — wipe save & reload (handled by core).
- `settings:import` `{ data }` — overwrite save with imported state object & reload (handled by core).
- `panel:blocked?` — while any panel is open, **interaction** must not act on tiles. Track open/closed
  by listening to `panel:open` (block) and `panel:closeAll` (unblock).
- `state:dirty` — request a debounced autosave (core handles).
- `scene:ready` `ctx` — emitted once after all systems init.

## Conventions
- Use `catalog.LAYERS` for `k.z(...)` so panels/HUD/toasts stack right (GROUND<TILE<CROP<CURSOR<HUD<PANEL<TOAST).
- Prefer procedural sprites (`k.rect`, `k.circle`, `k.color`, `k.text`). If you need images, add them
  under your own folder and list them in `js/systems/<name>/assets.json` (`{ "sprites":[{ "name","filename" }] }`).
- Keep pure, testable logic in `js/systems/<name>/<name>.logic.js`; put KAPLAY/DOM wiring in `index.js`
  (or `<name>.view.js`). Tests import ONLY the `.logic.js`.
- Crops grow off real timestamps (`plantedAt`), so offline growth is automatic — read `Date.now()` at render.
