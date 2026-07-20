(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, {
        get: all[name],
        enumerable: true,
        configurable: true,
        set: (newValue) => all[name] = () => newValue
      });
  };

  // js/core/grid.js
  var exports_grid = {};
  __export(exports_grid, {
    worldToGrid: () => worldToGrid,
    inBounds: () => inBounds,
    gridToWorld: () => gridToWorld,
    forEachCell: () => forEachCell,
    farmBounds: () => farmBounds,
    TILE: () => TILE,
    ROWS: () => ROWS,
    ORIGIN_Y: () => ORIGIN_Y,
    ORIGIN_X: () => ORIGIN_X,
    COLS: () => COLS
  });
  var TILE = 48;
  var ORIGIN_X = 72;
  var ORIGIN_Y = 132;
  var COLS = 12;
  var ROWS = 8;
  function farmBounds(plots = 1) {
    return {
      cols: Math.min(COLS, 5 + (Math.max(1, plots) - 1) * 2),
      rows: Math.min(ROWS, 4 + (Math.max(1, plots) - 1))
    };
  }
  function gridToWorld(col, row) {
    return { x: ORIGIN_X + col * TILE + TILE / 2, y: ORIGIN_Y + row * TILE + TILE / 2 };
  }
  function worldToGrid(x, y) {
    return {
      col: Math.floor((x - ORIGIN_X) / TILE),
      row: Math.floor((y - ORIGIN_Y) / TILE)
    };
  }
  function inBounds(col, row, plots = 1) {
    const b = farmBounds(plots);
    return col >= 0 && row >= 0 && col < b.cols && row < b.rows;
  }
  function forEachCell(plots, fn) {
    const b = farmBounds(plots);
    for (let row = 0;row < b.rows; row++) {
      for (let col = 0;col < b.cols; col++) {
        fn(col, row);
      }
    }
  }

  // js/core/engine.js
  var WIDTH = ORIGIN_X * 2 + COLS * TILE;
  var HEIGHT = ORIGIN_Y + ROWS * TILE + 96;
  var k = kaplay({
    global: false,
    loadingScreen: false,
    background: [126, 176, 94],
    width: WIDTH,
    height: HEIGHT,
    letterbox: true,
    crisp: true
  });

  // js/core/bus.js
  function createBus() {
    const handlers = new Map;
    function on(event, fn) {
      if (!handlers.has(event))
        handlers.set(event, new Set);
      handlers.get(event).add(fn);
      return () => off(event, fn);
    }
    function off(event, fn) {
      const set = handlers.get(event);
      if (set)
        set.delete(fn);
    }
    function once(event, fn) {
      const un = on(event, (payload) => {
        un();
        fn(payload);
      });
      return un;
    }
    function emit(event, payload) {
      const set = handlers.get(event);
      if (!set)
        return;
      for (const fn of [...set]) {
        try {
          fn(payload);
        } catch (err) {
          console.error(`bus: handler for "${event}" threw`, err);
        }
      }
    }
    function clear() {
      handlers.clear();
    }
    function listenerCount(event) {
      return handlers.get(event)?.size ?? 0;
    }
    return { on, off, once, emit, clear, listenerCount };
  }
  var bus = createBus();

  // js/core/state.js
  var exports_state = {};
  __export(exports_state, {
    tileKey: () => tileKey,
    newTile: () => newTile,
    migrate: () => migrate,
    getTile: () => getTile,
    ensureTile: () => ensureTile,
    defaultState: () => defaultState,
    SCHEMA_VERSION: () => SCHEMA_VERSION
  });
  var SCHEMA_VERSION = 1;
  function defaultState() {
    return {
      version: SCHEMA_VERSION,
      coins: 50,
      day: 1,
      season: 0,
      seasonDay: 1,
      lastSeen: null,
      selectedTool: "hoe",
      selectedSeed: "turnip",
      tiles: {},
      inventory: {
        seeds: { turnip: 3 },
        crops: {},
        items: {}
      },
      upgrades: { canSize: 1, plots: 1, growthMul: 1 },
      achievements: [],
      decorations: [],
      settings: { muted: false, theme: "day" },
      stats: { harvests: 0, planted: 0, coinsEarned: 0, coinsSpent: 0, grownTypes: [] }
    };
  }
  function newTile() {
    return { tilled: false, watered: false, crop: null };
  }
  function tileKey(col, row) {
    return `${col},${row}`;
  }
  function getTile(state, col, row) {
    return state.tiles[tileKey(col, row)] || null;
  }
  function ensureTile(state, col, row) {
    const key = tileKey(col, row);
    if (!state.tiles[key])
      state.tiles[key] = newTile();
    return state.tiles[key];
  }
  function migrate(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== "object")
      return base;
    const s = { ...base, ...raw };
    s.version = SCHEMA_VERSION;
    s.coins = Number.isFinite(raw.coins) ? raw.coins : base.coins;
    s.day = Number.isFinite(raw.day) ? raw.day : base.day;
    s.season = Number.isInteger(raw.season) ? raw.season : base.season;
    s.seasonDay = Number.isFinite(raw.seasonDay) ? raw.seasonDay : base.seasonDay;
    s.inventory = {
      seeds: { ...raw.inventory?.seeds ?? base.inventory.seeds },
      crops: { ...raw.inventory?.crops ?? {} },
      items: { ...raw.inventory?.items ?? {} }
    };
    s.upgrades = { ...base.upgrades, ...raw.upgrades ?? {} };
    s.settings = { ...base.settings, ...raw.settings ?? {} };
    s.stats = { ...base.stats, ...raw.stats ?? {} };
    s.tiles = raw.tiles && typeof raw.tiles === "object" ? raw.tiles : {};
    s.achievements = Array.isArray(raw.achievements) ? raw.achievements : [];
    s.decorations = Array.isArray(raw.decorations) ? raw.decorations : [];
    return s;
  }

  // js/core/save.js
  var KEY = "kino.farm.save.v1";
  var memStore = {};
  function hasGM() {
    return typeof GM_setValue === "function" && typeof GM_getValue === "function";
  }
  function hasChrome() {
    return typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  }
  function hasLocalStorage() {
    try {
      return typeof localStorage !== "undefined";
    } catch {
      return false;
    }
  }
  function nowMs() {
    return Date.now();
  }
  function loadRaw() {
    return new Promise((resolve) => {
      if (hasGM()) {
        try {
          resolve(GM_getValue(KEY, null));
        } catch {
          resolve(null);
        }
      } else if (hasChrome()) {
        chrome.storage.local.get(KEY, (res) => {
          if (chrome.runtime && chrome.runtime.lastError)
            return resolve(null);
          resolve(res ? res[KEY] ?? null : null);
        });
      } else if (hasLocalStorage()) {
        try {
          const raw = localStorage.getItem(KEY);
          resolve(raw ? JSON.parse(raw) : null);
        } catch {
          resolve(null);
        }
      } else {
        resolve(memStore[KEY] ?? null);
      }
    });
  }
  function saveRaw(data) {
    return new Promise((resolve) => {
      if (hasGM()) {
        try {
          GM_setValue(KEY, data);
        } catch {}
        resolve();
      } else if (hasChrome()) {
        chrome.storage.local.set({ [KEY]: data }, () => resolve());
      } else if (hasLocalStorage()) {
        try {
          localStorage.setItem(KEY, JSON.stringify(data));
        } catch {}
        resolve();
      } else {
        memStore[KEY] = JSON.parse(JSON.stringify(data));
        resolve();
      }
    });
  }
  async function loadState() {
    const raw = await loadRaw();
    return raw ? migrate(raw) : defaultState();
  }
  var saveTimer = null;
  function scheduleSave(state, delay = 600) {
    state.lastSeen = nowMs();
    if (saveTimer)
      clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      saveRaw(state);
    }, delay);
  }
  async function saveNow(state) {
    state.lastSeen = nowMs();
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    await saveRaw(state);
  }
  function resetSave() {
    return saveRaw(defaultState());
  }
  function overwriteSave(data) {
    return saveRaw(migrate(data));
  }

  // js/core/catalog.js
  var exports_catalog = {};
  __export(exports_catalog, {
    UPGRADES: () => UPGRADES,
    TOOLS: () => TOOLS,
    SEASONS: () => SEASONS,
    LAYERS: () => LAYERS,
    DECORATIONS: () => DECORATIONS,
    DAY_SECONDS: () => DAY_SECONDS,
    DAYS_PER_SEASON: () => DAYS_PER_SEASON,
    CROPS: () => CROPS,
    ACHIEVEMENTS: () => ACHIEVEMENTS
  });
  var SEASONS = ["Spring", "Summer", "Fall", "Winter"];
  var DAYS_PER_SEASON = 28;
  var DAY_SECONDS = 300;
  var LAYERS = {
    GROUND: 0,
    DECOR: 5,
    TILE: 10,
    CROP: 20,
    CURSOR: 50,
    HUD: 100,
    PANEL: 200,
    TOAST: 300
  };
  var TOOLS = {
    hoe: { name: "Hoe", key: "1", color: [150, 110, 70] },
    seed: { name: "Seeds", key: "2", color: [110, 170, 90] },
    can: { name: "Watering Can", key: "3", color: [90, 150, 210] },
    hand: { name: "Harvest", key: "4", color: [220, 190, 90] }
  };
  var CROPS = {
    turnip: { name: "Turnip", seedPrice: 5, sellPrice: 14, growSeconds: 90, yield: 1, stages: 4, seasons: [0, 1], color: [225, 130, 205] },
    carrot: { name: "Carrot", seedPrice: 6, sellPrice: 16, growSeconds: 150, yield: 1, stages: 4, seasons: [0, 1, 2], color: [235, 140, 60] },
    potato: { name: "Potato", seedPrice: 8, sellPrice: 22, growSeconds: 240, yield: 2, stages: 4, seasons: [0, 2], color: [190, 150, 110] },
    berry: { name: "Berry", seedPrice: 10, sellPrice: 20, growSeconds: 300, yield: 3, stages: 4, seasons: [1], color: [205, 65, 95] },
    corn: { name: "Corn", seedPrice: 12, sellPrice: 30, growSeconds: 420, yield: 2, stages: 5, seasons: [1, 2], color: [240, 210, 85] },
    pumpkin: { name: "Pumpkin", seedPrice: 15, sellPrice: 55, growSeconds: 600, yield: 1, stages: 5, seasons: [2], color: [230, 130, 45] }
  };
  var UPGRADES = {
    can2: { name: "Steel Watering Can", desc: "Water a 3-tile row at once", price: 120, field: "canSize", value: 3 },
    plots2: { name: "Expand Farm I", desc: "A bigger field to plant", price: 150, field: "plots", value: 2 },
    plots3: { name: "Expand Farm II", desc: "An even bigger field", price: 400, field: "plots", value: 3 },
    fert: { name: "Fertilizer", desc: "Crops grow 25% faster", price: 300, field: "growthMul", value: 1.25 }
  };
  var DECORATIONS = {
    fence: { name: "Fence", price: 8, color: [140, 100, 60] },
    path: { name: "Stone Path", price: 5, color: [170, 170, 175] },
    bush: { name: "Bush", price: 12, color: [70, 140, 70] },
    scarecrow: { name: "Scarecrow", price: 40, color: [200, 170, 90] },
    lamp: { name: "Lamp", price: 25, color: [250, 230, 140] }
  };
  var ACHIEVEMENTS = {
    firstTill: { title: "Breaking Ground", check: (s) => Object.values(s.tiles).some((t) => t.tilled) },
    firstPlant: { title: "Green Thumb", check: (s) => s.stats.planted >= 1 },
    firstHarvest: { title: "First Harvest", check: (s) => s.stats.harvests >= 1 },
    harvest25: { title: "Bountiful", check: (s) => s.stats.harvests >= 25 },
    rich: { title: "Cash Crop", check: (s) => s.coins >= 500 },
    allCrops: { title: "Master Farmer", check: (s) => Object.keys(CROPS).every((c) => (s.stats.grownTypes ?? []).includes(c)) },
    week1: { title: "One Week In", check: (s) => s.day >= 7 }
  };

  // js/core/juice.js
  var exports_juice = {};
  __export(exports_juice, {
    popText: () => popText,
    addConfetti: () => addConfetti
  });
  var DEF_COUNT = 40;
  var DEF_GRAVITY = 800;
  var DEF_AIR_DRAG = 0.9;
  var DEF_VELOCITY = [400, 1600];
  var DEF_ANGULAR_VELOCITY = [-200, 200];
  var DEF_FADE = 0.4;
  var DEF_SPREAD = 60;
  var DEF_SPIN = [2, 8];
  function addConfetti(opt = {}) {
    const sample = (s) => typeof s === "function" ? s() : s;
    const origin = sample(opt.pos ?? k.center());
    for (let i = 0;i < (opt.count ?? DEF_COUNT); i++) {
      const p = k.add([
        k.pos(origin),
        k.choose([k.rect(k.rand(4, 12), k.rand(4, 12)), k.circle(k.rand(3, 7))]),
        k.color(sample(opt.color ?? k.hsl2rgb(k.rand(0, 1), 0.7, 0.6))),
        k.opacity(1),
        k.lifespan(3),
        k.scale(1),
        k.anchor("center"),
        k.rotate(k.rand(0, 360)),
        k.z(LAYERS.TOAST)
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
  function popText(pos, text, color = [255, 255, 255]) {
    const t = k.add([
      k.text(String(text), { size: 20 }),
      k.pos(pos),
      k.anchor("center"),
      k.color(...color),
      k.opacity(1),
      k.z(LAYERS.TOAST)
    ]);
    t.onUpdate(() => {
      t.pos.y -= 40 * k.dt();
      t.opacity -= 1.1 * k.dt();
      if (t.opacity <= 0)
        t.destroy();
    });
    return t;
  }

  // js/systems/economy/economy.logic.js
  function applyAdd(balance, amount) {
    return balance + Math.max(0, amount);
  }
  function applySpend(balance, amount) {
    if (amount > 0 && balance >= amount) {
      return { ok: true, balance: balance - amount };
    }
    return { ok: false, balance };
  }

  // js/systems/economy/index.js
  function init(ctx) {
    const { bus: bus2, state } = ctx;
    bus2.on("coins:add", ({ amount }) => {
      state.coins = applyAdd(state.coins, amount);
      state.stats.coinsEarned += Math.max(0, amount || 0);
      bus2.emit("coins:changed", { coins: state.coins });
      ctx.save.schedule();
    });
    bus2.on("coins:spend", ({ amount, cb }) => {
      const r = applySpend(state.coins, amount);
      if (r.ok) {
        state.coins = r.balance;
        state.stats.coinsSpent += amount;
        bus2.emit("coins:changed", { coins: state.coins });
        ctx.save.schedule();
      } else {
        bus2.emit("toast", { text: "Not enough coins" });
      }
      if (cb)
        cb(r.ok);
    });
    bus2.emit("coins:changed", { coins: state.coins });
  }

  // js/systems/inventory/inventory.logic.js
  var CATEGORIES = ["seeds", "crops", "items"];
  function cloneInv(inv) {
    return {
      seeds: { ...inv?.seeds ?? {} },
      crops: { ...inv?.crops ?? {} },
      items: { ...inv?.items ?? {} }
    };
  }
  function addItem(inv, category, id, qty) {
    const next = cloneInv(inv);
    if (!CATEGORIES.includes(category) || !id || !Number.isFinite(qty) || qty <= 0) {
      return { ok: true, inv: next };
    }
    next[category][id] = (next[category][id] || 0) + qty;
    return { ok: true, inv: next };
  }
  function removeItem(inv, category, id, qty) {
    const next = cloneInv(inv);
    if (!CATEGORIES.includes(category) || !id || !Number.isFinite(qty) || qty <= 0) {
      return { ok: false, inv: next };
    }
    const have = next[category][id] || 0;
    if (have < qty)
      return { ok: false, inv: next };
    const left = have - qty;
    if (left === 0)
      delete next[category][id];
    else
      next[category][id] = left;
    return { ok: true, inv: next };
  }

  // js/systems/inventory/index.js
  var SLOT = 40;
  var GAP = 8;
  var MARGIN_BOTTOM = 44;
  function init2(ctx) {
    const { k: k2, bus: bus2, state, catalog } = ctx;
    const cropIds = Object.keys(catalog.CROPS);
    bus2.on("inventory:add", ({ category, id, qty } = {}) => {
      const r = addItem(state.inventory, category, id, qty);
      state.inventory = r.inv;
      bus2.emit("inventory:changed", { inventory: state.inventory });
      ctx.save.schedule();
    });
    bus2.on("inventory:remove", ({ category, id, qty, cb } = {}) => {
      const r = removeItem(state.inventory, category, id, qty);
      if (r.ok) {
        state.inventory = r.inv;
        bus2.emit("inventory:changed", { inventory: state.inventory });
        ctx.save.schedule();
      }
      if (cb)
        cb(r.ok);
    });
    bus2.on("inventory:selectSeed", ({ type } = {}) => {
      if (!catalog.CROPS[type])
        return;
      state.selectedSeed = type;
      bus2.emit("inventory:changed", { inventory: state.inventory });
    });
    const rowWidth = cropIds.length * SLOT + (cropIds.length - 1) * GAP;
    const startX = Math.round((k2.width() - rowWidth) / 2);
    const y = k2.height() - MARGIN_BOTTOM;
    const slots = cropIds.map((id, i) => {
      const cx = startX + i * (SLOT + GAP) + SLOT / 2;
      return buildSlot(k2, catalog, bus2, id, cx, y);
    });
    function refresh() {
      for (const slot of slots)
        slot.refresh(state);
    }
    bus2.on("inventory:changed", refresh);
    bus2.on("scene:ready", refresh);
    refresh();
  }
  function buildSlot(k2, catalog, bus2, id, cx, cy) {
    const crop = catalog.CROPS[id];
    const half = SLOT / 2;
    const highlight = k2.add([
      k2.rect(SLOT + 6, SLOT + 6, { radius: 5 }),
      k2.pos(cx, cy),
      k2.anchor("center"),
      k2.color(255, 244, 170),
      k2.z(catalog.LAYERS.HUD),
      k2.opacity(0)
    ]);
    const square = k2.add([
      k2.rect(SLOT, SLOT, { radius: 4 }),
      k2.pos(cx, cy),
      k2.anchor("center"),
      k2.color(crop.color[0], crop.color[1], crop.color[2]),
      k2.area(),
      k2.z(catalog.LAYERS.HUD + 1)
    ]);
    square.onClick(() => {
      bus2.emit("inventory:selectSeed", { type: id });
      bus2.emit("tool:select", { tool: "seed" });
    });
    const countLabel = k2.add([
      k2.text("0", { size: 13 }),
      k2.pos(cx + half - 3, cy + half - 3),
      k2.anchor("botright"),
      k2.color(20, 20, 20),
      k2.z(catalog.LAYERS.HUD + 2)
    ]);
    return {
      refresh(state) {
        const owned = state.inventory?.seeds?.[id] || 0;
        countLabel.text = String(owned);
        highlight.opacity = state.selectedSeed === id ? 1 : 0;
      }
    };
  }

  // js/systems/timecycle/timecycle.logic.js
  function advance({ day, season, seasonDay }, daysPerSeason) {
    const nextDay = day + 1;
    let nextSeasonDay = seasonDay + 1;
    let nextSeason = season;
    let seasonChanged = false;
    if (nextSeasonDay > daysPerSeason) {
      nextSeasonDay = 1;
      nextSeason = (season + 1) % 4;
      seasonChanged = true;
    }
    return { day: nextDay, season: nextSeason, seasonDay: nextSeasonDay, seasonChanged };
  }
  var MAX_TINT = 0.35;
  function tintAlpha(frac) {
    const f = Math.min(1, Math.max(0, frac));
    return MAX_TINT * (Math.cos(2 * Math.PI * f) + 1) / 2;
  }

  // js/systems/timecycle/index.js
  function init3(ctx) {
    const { k: k2, bus: bus2, state, catalog } = ctx;
    function doAdvance() {
      const res = advance({ day: state.day, season: state.season, seasonDay: state.seasonDay }, catalog.DAYS_PER_SEASON);
      state.day = res.day;
      state.season = res.season;
      state.seasonDay = res.seasonDay;
      if (res.seasonChanged)
        bus2.emit("season:changed", { season: state.season });
      bus2.emit("day:new", { day: state.day, season: state.season, seasonDay: state.seasonDay });
      ctx.save.schedule();
    }
    k2.loop(catalog.DAY_SECONDS, doAdvance);
    bus2.on("day:advance", doAdvance);
    const tint = k2.add([
      k2.rect(k2.width(), k2.height()),
      k2.pos(0, 0),
      k2.color(20, 25, 60),
      k2.opacity(0),
      k2.fixed(),
      k2.z(catalog.LAYERS.CURSOR)
    ]);
    tint.onUpdate(() => {
      const frac = k2.time() % catalog.DAY_SECONDS / catalog.DAY_SECONDS;
      tint.opacity = tintAlpha(frac);
    });
  }

  // js/systems/soil/soil.logic.js
  function tileColor(tileState) {
    const tilled = !!(tileState && tileState.tilled);
    const watered = !!(tileState && tileState.watered);
    if (!tilled)
      return [96, 150, 70];
    if (watered)
      return [86, 58, 40];
    return [120, 84, 58];
  }
  function canTill(tileState) {
    if (!tileState)
      return true;
    if (tileState.tilled)
      return false;
    if (tileState.crop)
      return false;
    return true;
  }

  // js/systems/soil/index.js
  function init4(ctx) {
    const { k: k2, bus: bus2, state, grid, catalog, stateMod, save } = ctx;
    const map = new Map;
    function colorFor(col, row) {
      return tileColor(stateMod.getTile(state, col, row));
    }
    function createTile(col, row) {
      const key = stateMod.tileKey(col, row);
      if (map.has(key))
        return;
      const world = grid.gridToWorld(col, row);
      const obj = k2.add([
        k2.rect(grid.TILE - 2, grid.TILE - 2),
        k2.pos(world.x, world.y),
        k2.anchor("center"),
        k2.color(...colorFor(col, row)),
        k2.z(catalog.LAYERS.TILE),
        "tile"
      ]);
      map.set(key, obj);
    }
    function refreshTile(col, row) {
      const obj = map.get(stateMod.tileKey(col, row));
      if (!obj)
        return;
      obj.color = k2.rgb(...colorFor(col, row));
    }
    grid.forEachCell(state.upgrades.plots, createTile);
    bus2.on("tile:acted", ({ col, row, tool }) => {
      if (tool !== "hoe")
        return;
      const t = stateMod.ensureTile(state, col, row);
      if (!canTill(t))
        return;
      t.tilled = true;
      bus2.emit("tile:tilled", { col, row });
      refreshTile(col, row);
      save.schedule();
    });
    bus2.on("tile:tilled", ({ col, row }) => refreshTile(col, row));
    bus2.on("tile:watered", ({ col, row }) => refreshTile(col, row));
    bus2.on("upgrade:bought", () => {
      grid.forEachCell(state.upgrades.plots, createTile);
    });
  }

  // js/systems/crops/crops.logic.js
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }
  function growthFraction(crop, now, { growthMul = 1, watered = false } = {}) {
    if (!crop || typeof crop.plantedAt !== "number")
      return 0;
    const def = CROPS[crop.type];
    if (!def)
      return 0;
    const mul = Number.isFinite(growthMul) && growthMul > 0 ? growthMul : 1;
    const effectiveSeconds = def.growSeconds / (mul * (watered ? 1.4 : 1));
    if (!(effectiveSeconds > 0))
      return 1;
    return clamp((now - crop.plantedAt) / 1000 / effectiveSeconds, 0, 1);
  }
  function stageOf(fraction, stages) {
    const n = Math.max(1, Math.floor(stages || 1));
    const f = clamp(Number.isFinite(fraction) ? fraction : 0, 0, 1);
    if (f >= 1)
      return n - 1;
    if (n === 1)
      return 0;
    return Math.min(n - 2, Math.floor(f * (n - 1)));
  }
  function isMature(crop, now, opts) {
    return growthFraction(crop, now, opts) >= 1;
  }

  // js/systems/crops/index.js
  function init5(ctx) {
    const { k: k2, bus: bus2, state, grid, catalog, stateMod, save } = ctx;
    const CROPS2 = catalog.CROPS;
    const objs = new Map;
    if (!state.stats || typeof state.stats !== "object")
      state.stats = {};
    if (!Number.isFinite(state.stats.planted))
      state.stats.planted = 0;
    if (!Number.isFinite(state.stats.harvests))
      state.stats.harvests = 0;
    if (!Array.isArray(state.stats.grownTypes))
      state.stats.grownTypes = [];
    function growOpts(tile) {
      return {
        growthMul: state.upgrades?.growthMul ?? 1,
        watered: !!tile?.watered
      };
    }
    function createCropObj(col, row) {
      const key = stateMod.tileKey(col, row);
      if (objs.has(key))
        return objs.get(key);
      const tile = stateMod.getTile(state, col, row);
      const crop = tile?.crop;
      if (!crop)
        return null;
      const def = CROPS2[crop.type];
      if (!def)
        return null;
      const pos = grid.gridToWorld(col, row);
      const baseColor = def.color ?? [120, 200, 120];
      const GOLD = [245, 205, 80];
      const stages = Math.max(1, def.stages);
      const obj = k2.add([
        k2.pos(pos.x, pos.y),
        k2.circle(grid.TILE ? grid.TILE * 0.28 : 12),
        k2.color(baseColor[0], baseColor[1], baseColor[2]),
        k2.anchor("center"),
        k2.scale(0.3),
        k2.z(catalog.LAYERS.CROP),
        k2.opacity(1),
        "crop"
      ]);
      let marker = null;
      let wasMature = null;
      obj.onUpdate(() => {
        const t = stateMod.getTile(state, col, row);
        const c = t?.crop;
        if (!c || c.type !== crop.type) {
          removeCropObj(col, row);
          return;
        }
        const frac = growthFraction(c, Date.now(), growOpts(t));
        const sScale = 0.3 + frac * 0.9;
        obj.scale.x = sScale;
        obj.scale.y = sScale;
        const stage = stageOf(frac, stages);
        obj.opacity = stages > 1 ? 0.55 + stage / (stages - 1) * 0.45 : 1;
        const mature = frac >= 1;
        if (mature === wasMature)
          return;
        wasMature = mature;
        if (mature) {
          obj.color.r = GOLD[0];
          obj.color.g = GOLD[1];
          obj.color.b = GOLD[2];
          marker = k2.add([
            k2.pos(pos.x, pos.y - (grid.TILE ? grid.TILE * 0.42 : 20)),
            k2.text("!", { size: 16 }),
            k2.color(255, 240, 150),
            k2.anchor("center"),
            k2.z(catalog.LAYERS.CROP + 1)
          ]);
        } else {
          obj.color.r = baseColor[0];
          obj.color.g = baseColor[1];
          obj.color.b = baseColor[2];
          if (marker) {
            marker.destroy();
            marker = null;
          }
        }
      });
      obj.onDestroy(() => {
        if (marker) {
          marker.destroy();
          marker = null;
        }
      });
      objs.set(key, obj);
      return obj;
    }
    function removeCropObj(col, row) {
      const key = stateMod.tileKey(col, row);
      const obj = objs.get(key);
      if (obj) {
        obj.destroy();
        objs.delete(key);
      }
    }
    for (const [key, tile] of Object.entries(state.tiles || {})) {
      if (!tile || !tile.crop)
        continue;
      const [col, row] = key.split(",").map(Number);
      if (Number.isInteger(col) && Number.isInteger(row)) {
        createCropObj(col, row);
      }
    }
    bus2.on("crop:planted", ({ col, row } = {}) => {
      if (!Number.isInteger(col) || !Number.isInteger(row))
        return;
      createCropObj(col, row);
    });
    bus2.on("tile:acted", ({ col, row, tool } = {}) => {
      if (!Number.isInteger(col) || !Number.isInteger(row))
        return;
      if (tool === "seed") {
        const type = state.selectedSeed;
        const def = CROPS2[type];
        if (!def) {
          bus2.emit("toast", { text: "No seed selected" });
          return;
        }
        const t = stateMod.ensureTile(state, col, row);
        if (!t.tilled) {
          bus2.emit("toast", { text: "Till the soil first" });
          return;
        }
        if (t.crop)
          return;
        if (!def.seasons.includes(state.season)) {
          bus2.emit("toast", { text: `Can't grow ${def.name} now` });
          return;
        }
        bus2.emit("inventory:remove", {
          category: "seeds",
          id: type,
          qty: 1,
          cb: (ok) => {
            if (!ok) {
              bus2.emit("toast", { text: `No ${def.name} seeds` });
              return;
            }
            t.crop = { type, plantedAt: Date.now(), stage: 0 };
            state.stats.planted++;
            bus2.emit("crop:planted", { col, row, type });
            save.schedule();
          }
        });
        return;
      }
      if (tool === "hand") {
        const t = stateMod.getTile(state, col, row);
        if (!t || !t.crop)
          return;
        if (!isMature(t.crop, Date.now(), growOpts(t))) {
          bus2.emit("toast", { text: "Not ready yet" });
          return;
        }
        const type = t.crop.type;
        const def = CROPS2[type];
        const y = def?.yield ?? 1;
        bus2.emit("crop:harvested", { col, row, type, yield: y });
        bus2.emit("inventory:add", { category: "crops", id: type, qty: y });
        state.stats.harvests++;
        if (!state.stats.grownTypes.includes(type))
          state.stats.grownTypes.push(type);
        t.crop = null;
        removeCropObj(col, row);
        const pos = grid.gridToWorld(col, row);
        ctx.juice.popText(pos, `+${y}`, def?.color ?? [255, 255, 255]);
        save.schedule();
      }
    });
  }

  // js/systems/watering/watering.logic.js
  function wateredCols(col, canSize, bounds) {
    const size = Math.max(1, Math.floor(canSize) || 1);
    const maxCol = bounds.cols - 1;
    const seen = new Set;
    const cols = [];
    for (let i = 0;i < size; i++) {
      const c = Math.min(maxCol, Math.max(0, col + i));
      if (!seen.has(c)) {
        seen.add(c);
        cols.push(c);
      }
    }
    return cols;
  }

  // js/systems/watering/index.js
  function init6(ctx) {
    const { k: k2, bus: bus2, state, grid, catalog, stateMod, save } = ctx;
    bus2.on("tile:acted", ({ col, row, tool }) => {
      if (tool !== "can")
        return;
      const bounds = grid.farmBounds(state.upgrades.plots);
      const cols = wateredCols(col, state.upgrades.canSize || 1, bounds);
      let any = false;
      for (const c of cols) {
        const t = stateMod.ensureTile(state, c, row);
        if (!t.tilled)
          continue;
        t.watered = true;
        bus2.emit("tile:watered", { col: c, row });
        splash(c, row);
        any = true;
      }
      if (any)
        save.schedule();
    });
    bus2.on("day:new", () => {
      for (const key of Object.keys(state.tiles)) {
        state.tiles[key].watered = false;
      }
      save.schedule();
    });
    function splash(col, row) {
      const { x, y } = grid.gridToWorld(col, row);
      const drop = k2.add([
        k2.rect(grid.TILE * 0.35, grid.TILE * 0.35, { radius: 4 }),
        k2.pos(x, y),
        k2.anchor("center"),
        k2.color(90, 150, 210),
        k2.opacity(0.7),
        k2.z(catalog.LAYERS.CROP)
      ]);
      drop.onUpdate(() => {
        drop.opacity -= 1.6 * k2.dt();
        if (drop.opacity <= 0)
          drop.destroy();
      });
    }
  }

  // js/systems/interaction/interaction.logic.js
  function pickCell(mousePos, gridMod, plots) {
    const { col, row } = gridMod.worldToGrid(mousePos.x, mousePos.y);
    if (!gridMod.inBounds(col, row, plots))
      return null;
    return { col, row };
  }

  // js/systems/interaction/index.js
  function init7(ctx) {
    const { k: k2, bus: bus2, state, grid, catalog } = ctx;
    let blocked = false;
    bus2.on("panel:open", () => {
      blocked = true;
    });
    bus2.on("panel:closeAll", () => {
      blocked = false;
    });
    k2.onMousePress("left", () => {
      if (blocked)
        return;
      const cell = pickCell(k2.mousePos(), grid, state.upgrades.plots);
      if (cell)
        bus2.emit("tile:acted", { col: cell.col, row: cell.row, tool: state.selectedTool });
    });
    const cursor = k2.add([
      k2.rect(grid.TILE, grid.TILE),
      k2.pos(0, 0),
      k2.anchor("center"),
      k2.color(255, 255, 255),
      k2.opacity(0),
      k2.outline(2, k2.rgb(255, 255, 255)),
      k2.z(catalog.LAYERS.CURSOR)
    ]);
    cursor.onUpdate(() => {
      if (blocked) {
        cursor.opacity = 0;
        return;
      }
      const cell = pickCell(k2.mousePos(), grid, state.upgrades.plots);
      if (cell) {
        const w = grid.gridToWorld(cell.col, cell.row);
        cursor.pos = k2.vec2(w.x, w.y);
        cursor.opacity = 0.15;
      } else {
        cursor.opacity = 0;
      }
    });
    for (const [tool, def] of Object.entries(catalog.TOOLS)) {
      k2.onKeyPress(def.key, () => bus2.emit("tool:select", { tool }));
    }
    k2.onKeyPress("escape", () => bus2.emit("panel:closeAll"));
  }

  // js/systems/shop/shop.logic.js
  function buyCost(catalogCrops, id) {
    return catalogCrops[id].seedPrice;
  }
  function sellValue(inventoryCrops, catalogCrops) {
    let total = 0;
    for (const id of Object.keys(inventoryCrops || {})) {
      const qty = inventoryCrops[id];
      const crop = catalogCrops[id];
      if (!crop || !Number.isFinite(qty))
        continue;
      total += qty * crop.sellPrice;
    }
    return total;
  }

  // js/systems/shop/index.js
  function init8(ctx) {
    const { k: k2, bus: bus2, state, catalog } = ctx;
    const CROPS2 = catalog.CROPS;
    const Z = catalog.LAYERS.PANEL;
    const W = k2.width();
    const H = k2.height();
    const PANEL_W = 340;
    const PANEL_X = (W - PANEL_W) / 2;
    const PANEL_TOP = 60;
    const ROW_H = 30;
    let visible = false;
    let objects = [];
    let sellLabel = null;
    function destroyPanel() {
      for (const o of objects) {
        if (o.exists())
          k2.destroy(o);
      }
      objects = [];
      sellLabel = null;
    }
    function add(comps) {
      const o = k2.add(comps);
      objects.push(o);
      return o;
    }
    function currentSellTotal() {
      return sellValue(state.inventory.crops, CROPS2);
    }
    function refreshSellTotal() {
      if (sellLabel && sellLabel.exists()) {
        sellLabel.text = `Sell all crops (+${currentSellTotal()}c)`;
      }
    }
    function addButton(x, y, w, h, label, onClick) {
      const btn = add([
        k2.rect(w, h, { radius: 4 }),
        k2.pos(x, y),
        k2.color(70, 120, 80),
        k2.area(),
        k2.fixed(),
        k2.z(Z + 1)
      ]);
      const text = add([
        k2.text(label, { size: 14 }),
        k2.pos(x + w / 2, y + h / 2),
        k2.anchor("center"),
        k2.color(255, 255, 255),
        k2.fixed(),
        k2.z(Z + 2)
      ]);
      btn.onClick(onClick);
      return text;
    }
    function buildPanel() {
      destroyPanel();
      add([
        k2.rect(W, H),
        k2.pos(0, 0),
        k2.color(0, 0, 0),
        k2.opacity(0.55),
        k2.fixed(),
        k2.z(Z)
      ]);
      const panelH = PANEL_TOP + 60 + Object.keys(CROPS2).length * ROW_H + 90;
      add([
        k2.rect(PANEL_W, panelH, { radius: 8 }),
        k2.pos(PANEL_X, PANEL_TOP - 20),
        k2.color(40, 44, 52),
        k2.fixed(),
        k2.z(Z)
      ]);
      let y = PANEL_TOP;
      add([
        k2.text("Shop", { size: 22 }),
        k2.pos(W / 2, y),
        k2.anchor("center"),
        k2.color(240, 230, 180),
        k2.fixed(),
        k2.z(Z + 1)
      ]);
      y += 40;
      add([
        k2.text("Buy seeds", { size: 16 }),
        k2.pos(PANEL_X + 16, y),
        k2.color(200, 200, 200),
        k2.fixed(),
        k2.z(Z + 1)
      ]);
      y += 26;
      for (const id of Object.keys(CROPS2)) {
        const crop = CROPS2[id];
        add([
          k2.text(`${crop.name} — ${crop.seedPrice}c`, { size: 14 }),
          k2.pos(PANEL_X + 16, y + 6),
          k2.color(230, 230, 230),
          k2.fixed(),
          k2.z(Z + 1)
        ]);
        addButton(PANEL_X + PANEL_W - 70, y, 54, 22, "Buy", () => buySeed(id));
        y += ROW_H;
      }
      y += 20;
      add([
        k2.text("Sell", { size: 16 }),
        k2.pos(PANEL_X + 16, y),
        k2.color(200, 200, 200),
        k2.fixed(),
        k2.z(Z + 1)
      ]);
      y += 26;
      sellLabel = addButton(PANEL_X + 16, y, PANEL_W - 32, 26, `Sell all crops (+${currentSellTotal()}c)`, sellAll);
    }
    function buySeed(id) {
      bus2.emit("coins:spend", {
        amount: buyCost(CROPS2, id),
        reason: "seed",
        cb: (ok) => {
          if (ok) {
            bus2.emit("inventory:add", { category: "seeds", id, qty: 1 });
            bus2.emit("toast", { text: `Bought ${CROPS2[id].name} seed` });
          }
        }
      });
    }
    function sellAll() {
      const crops = state.inventory.crops || {};
      let sold = false;
      for (const id of Object.keys(crops)) {
        const qty = crops[id];
        if (!CROPS2[id] || !qty || qty <= 0)
          continue;
        bus2.emit("coins:add", { amount: qty * CROPS2[id].sellPrice, reason: "sell" });
        bus2.emit("inventory:remove", { category: "crops", id, qty });
        sold = true;
      }
      if (sold)
        bus2.emit("toast", { text: "Sold crops" });
      refreshSellTotal();
    }
    function setVisible(v) {
      if (v === visible)
        return;
      visible = v;
      if (v)
        buildPanel();
      else
        destroyPanel();
    }
    bus2.on("panel:open", ({ id }) => setVisible(id === "shop"));
    bus2.on("panel:closeAll", () => setVisible(false));
    bus2.on("inventory:changed", () => {
      if (visible)
        refreshSellTotal();
    });
  }

  // js/systems/upgrades/upgrades.logic.js
  function isPurchased(stateUpgrades, def) {
    return (stateUpgrades && stateUpgrades[def.field] || 0) >= def.value;
  }
  function applyUpgrade(stateUpgrades, def) {
    return { ...stateUpgrades, [def.field]: def.value };
  }

  // js/systems/upgrades/index.js
  function init9(ctx) {
    const { k: k2, bus: bus2, state, catalog, save } = ctx;
    const { LAYERS: LAYERS2, UPGRADES: UPGRADES2 } = catalog;
    const entries = Object.entries(UPGRADES2);
    const PANEL_W = 460;
    const ROW_H = 64;
    const HEADER = 88;
    const FOOTER = 24;
    const PANEL_H = HEADER + entries.length * ROW_H + FOOTER;
    const panelX = (k2.width() - PANEL_W) / 2;
    const panelY = (k2.height() - PANEL_H) / 2;
    let visible = false;
    const rowObjs = [];
    const backdrop = k2.add([
      k2.rect(k2.width(), k2.height()),
      k2.pos(0, 0),
      k2.color(0, 0, 0),
      k2.opacity(0.55),
      k2.area(),
      k2.z(LAYERS2.PANEL),
      k2.fixed(),
      "upgrades-ui"
    ]);
    const card = k2.add([
      k2.rect(PANEL_W, PANEL_H, { radius: 12 }),
      k2.pos(panelX, panelY),
      k2.color(244, 238, 222),
      k2.outline(4, k2.rgb(60, 48, 32)),
      k2.area(),
      k2.z(LAYERS2.PANEL + 1),
      k2.fixed(),
      "upgrades-ui"
    ]);
    backdrop.onClick(() => {
      if (visible && !card.isHovering())
        bus2.emit("panel:closeAll");
    });
    k2.add([
      k2.text("Upgrades", { size: 28 }),
      k2.pos(panelX + PANEL_W / 2, panelY + 34),
      k2.anchor("center"),
      k2.color(60, 48, 32),
      k2.z(LAYERS2.PANEL + 2),
      k2.fixed(),
      "upgrades-ui"
    ]);
    k2.add([
      k2.text("Coins buy permanent upgrades", { size: 14 }),
      k2.pos(panelX + PANEL_W / 2, panelY + 62),
      k2.anchor("center"),
      k2.color(120, 105, 85),
      k2.z(LAYERS2.PANEL + 2),
      k2.fixed(),
      "upgrades-ui"
    ]);
    function clearRows() {
      for (const o of rowObjs)
        o.destroy();
      rowObjs.length = 0;
    }
    function buy(id, def) {
      bus2.emit("coins:spend", {
        amount: def.price,
        reason: "upgrade",
        cb: (ok) => {
          if (!ok)
            return;
          state.upgrades = applyUpgrade(state.upgrades, def);
          bus2.emit("upgrade:bought", { id });
          bus2.emit("toast", { text: `Bought ${def.name}` });
          save.schedule();
          refresh();
        }
      });
    }
    function refresh() {
      clearRows();
      entries.forEach(([id, def], i) => {
        const rowY = panelY + HEADER + i * ROW_H;
        const owned = isPurchased(state.upgrades, def);
        rowObjs.push(k2.add([
          k2.text(def.name, { size: 18 }),
          k2.pos(panelX + 24, rowY),
          k2.color(50, 40, 28),
          k2.z(LAYERS2.PANEL + 2),
          k2.fixed(),
          "upgrades-ui"
        ]));
        rowObjs.push(k2.add([
          k2.text(`${def.desc}  ·  ${def.price}c`, { size: 13, width: PANEL_W - 160 }),
          k2.pos(panelX + 24, rowY + 24),
          k2.color(120, 105, 85),
          k2.z(LAYERS2.PANEL + 2),
          k2.fixed(),
          "upgrades-ui"
        ]));
        if (owned) {
          rowObjs.push(k2.add([
            k2.text("Owned", { size: 16 }),
            k2.pos(panelX + PANEL_W - 30, rowY + 14),
            k2.anchor("right"),
            k2.color(90, 150, 90),
            k2.z(LAYERS2.PANEL + 2),
            k2.fixed(),
            "upgrades-ui"
          ]));
        } else {
          const btnW = 88;
          const btnH = 34;
          const btnX = panelX + PANEL_W - 30 - btnW;
          const btnY = rowY + 4;
          const btn = k2.add([
            k2.rect(btnW, btnH, { radius: 8 }),
            k2.pos(btnX, btnY),
            k2.color(110, 170, 90),
            k2.outline(2, k2.rgb(70, 120, 55)),
            k2.area(),
            k2.z(LAYERS2.PANEL + 2),
            k2.fixed(),
            "upgrades-ui"
          ]);
          btn.onClick(() => buy(id, def));
          rowObjs.push(btn);
          rowObjs.push(k2.add([
            k2.text("Buy", { size: 16 }),
            k2.pos(btnX + btnW / 2, btnY + btnH / 2),
            k2.anchor("center"),
            k2.color(255, 255, 255),
            k2.z(LAYERS2.PANEL + 3),
            k2.fixed(),
            "upgrades-ui"
          ]));
        }
      });
    }
    function applyVisibility() {
      for (const o of k2.get("upgrades-ui"))
        o.hidden = !visible;
    }
    function setVisible(v) {
      if (v === visible) {
        if (v)
          refresh();
        return;
      }
      visible = v;
      if (v) {
        refresh();
        applyVisibility();
      } else {
        clearRows();
        applyVisibility();
      }
    }
    applyVisibility();
    bus2.on("panel:open", ({ id } = {}) => setVisible(id === "upgrades"));
    bus2.on("panel:closeAll", () => setVisible(false));
  }

  // js/systems/decorations/decorations.logic.js
  function cost(catalogDecor, type) {
    return catalogDecor[type].price;
  }
  function occupied(decorations, col, row) {
    return decorations.some((d) => d.col === col && d.row === row);
  }
  function canPlace(decorations, col, row) {
    return !occupied(decorations, col, row);
  }

  // js/systems/decorations/index.js
  function init10(ctx) {
    const { k: k2, bus: bus2, state, grid, catalog, stateMod, save } = ctx;
    const DECOR = catalog.DECORATIONS;
    const { TILE: TILE2 } = grid;
    function renderOne({ type, col, row }) {
      const def = DECOR[type];
      if (!def)
        return;
      const { x, y } = grid.gridToWorld(col, row);
      k2.add([
        k2.rect(TILE2 * 0.7, TILE2 * 0.7, { radius: 4 }),
        k2.pos(x, y),
        k2.anchor("center"),
        k2.color(...def.color),
        k2.outline(2, k2.rgb(30, 30, 30)),
        k2.z(catalog.LAYERS.DECOR),
        "decoration"
      ]);
    }
    for (const d of state.decorations)
      renderOne(d);
    const W = k2.width();
    const H = k2.height();
    const BTN_W = 78;
    const BTN_H = 30;
    const BTN_X = W - BTN_W - 12;
    const BTN_Y = H - BTN_H - 12;
    const PANEL_W = 190;
    const ROW_H = 30;
    const PANEL_PAD = 10;
    const entries = Object.keys(DECOR);
    const PANEL_H = PANEL_PAD * 2 + entries.length * ROW_H;
    const PANEL_X = W - PANEL_W - 12;
    const PANEL_Y = BTN_Y - 10 - PANEL_H;
    let open = false;
    let selected = null;
    let panelObjs = [];
    function uiRects() {
      const rects = [{ x: BTN_X, y: BTN_Y, w: BTN_W, h: BTN_H }];
      if (open)
        rects.push({ x: PANEL_X, y: PANEL_Y, w: PANEL_W, h: PANEL_H });
      return rects;
    }
    function pointInUi(x, y) {
      return uiRects().some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    }
    function clearPanel() {
      for (const o of panelObjs)
        o.destroy();
      panelObjs = [];
    }
    function drawPanel() {
      clearPanel();
      panelObjs.push(k2.add([
        k2.rect(PANEL_W, PANEL_H, { radius: 6 }),
        k2.pos(PANEL_X, PANEL_Y),
        k2.color(28, 32, 26),
        k2.outline(2, k2.rgb(90, 110, 80)),
        k2.opacity(0.96),
        k2.z(catalog.LAYERS.PANEL),
        k2.fixed()
      ]));
      entries.forEach((type, i) => {
        const def = DECOR[type];
        const ry = PANEL_Y + PANEL_PAD + i * ROW_H;
        const isSel = selected === type;
        panelObjs.push(k2.add([
          k2.rect(PANEL_W - PANEL_PAD * 2, ROW_H - 4, { radius: 4 }),
          k2.pos(PANEL_X + PANEL_PAD, ry),
          k2.color(isSel ? 70 : 44, isSel ? 90 : 50, isSel ? 60 : 42),
          k2.z(catalog.LAYERS.PANEL),
          k2.fixed()
        ]));
        panelObjs.push(k2.add([
          k2.rect(14, 14, { radius: 3 }),
          k2.pos(PANEL_X + PANEL_PAD + 6, ry + (ROW_H - 4) / 2),
          k2.anchor("left"),
          k2.color(...def.color),
          k2.z(catalog.LAYERS.PANEL),
          k2.fixed()
        ]));
        panelObjs.push(k2.add([
          k2.text(`${def.name} ${def.price}c`, { size: 13 }),
          k2.pos(PANEL_X + PANEL_PAD + 28, ry + (ROW_H - 4) / 2),
          k2.anchor("left"),
          k2.color(235, 235, 225),
          k2.z(catalog.LAYERS.PANEL),
          k2.fixed()
        ]));
      });
    }
    function openPanel() {
      open = true;
      bus2.emit("panel:open", { id: "decorations" });
      btnLabel.text = "Close";
      drawPanel();
    }
    function closePanel() {
      open = false;
      selected = null;
      clearPanel();
      btnLabel.text = "Decor";
      bus2.emit("panel:closeAll");
    }
    k2.add([
      k2.rect(BTN_W, BTN_H, { radius: 6 }),
      k2.pos(BTN_X, BTN_Y),
      k2.color(58, 78, 52),
      k2.outline(2, k2.rgb(120, 150, 100)),
      k2.z(catalog.LAYERS.HUD),
      k2.fixed()
    ]);
    const btnLabel = k2.add([
      k2.text("Decor", { size: 15 }),
      k2.pos(BTN_X + BTN_W / 2, BTN_Y + BTN_H / 2),
      k2.anchor("center"),
      k2.color(235, 235, 225),
      k2.z(catalog.LAYERS.HUD),
      k2.fixed()
    ]);
    bus2.on("panel:open", ({ id } = {}) => {
      if (id !== "decorations" && open) {
        open = false;
        selected = null;
        clearPanel();
        btnLabel.text = "Decor";
      }
    });
    bus2.on("panel:closeAll", () => {
      if (open) {
        open = false;
        selected = null;
        clearPanel();
        btnLabel.text = "Decor";
      }
    });
    k2.onKeyPress("escape", () => {
      if (open)
        closePanel();
    });
    k2.onClick(() => {
      const m = k2.mousePos();
      if (m.x >= BTN_X && m.x <= BTN_X + BTN_W && m.y >= BTN_Y && m.y <= BTN_Y + BTN_H) {
        if (open)
          closePanel();
        else
          openPanel();
        return;
      }
      if (!open)
        return;
      if (m.x >= PANEL_X && m.x <= PANEL_X + PANEL_W && m.y >= PANEL_Y && m.y <= PANEL_Y + PANEL_H) {
        entries.forEach((type2, i) => {
          const rowTop = PANEL_Y + PANEL_PAD + i * ROW_H;
          if (m.y >= rowTop && m.y <= rowTop + ROW_H) {
            selected = type2;
            drawPanel();
          }
        });
        return;
      }
      if (pointInUi(m.x, m.y))
        return;
      if (!selected)
        return;
      const type = selected;
      const { col, row } = grid.worldToGrid(m.x, m.y);
      if (!grid.inBounds(col, row, state.upgrades.plots))
        return;
      if (!canPlace(state.decorations, col, row))
        return;
      if (stateMod.getTile(state, col, row)?.crop)
        return;
      bus2.emit("coins:spend", {
        amount: cost(DECOR, type),
        reason: "decor",
        cb: (ok) => {
          if (!ok)
            return;
          const placed = { type, col, row };
          state.decorations.push(placed);
          renderOne(placed);
          save.schedule();
        }
      });
    });
  }

  // js/systems/achievements/achievements.logic.js
  function newlyUnlocked(state, catalogAchievements, unlockedArray) {
    const already = new Set(unlockedArray ?? []);
    const out = [];
    for (const [id, def] of Object.entries(catalogAchievements ?? {})) {
      if (already.has(id))
        continue;
      if (def && typeof def.check === "function" && def.check(state)) {
        out.push({ id, title: def.title });
      }
    }
    return out;
  }

  // js/systems/achievements/index.js
  function init11(ctx) {
    const { bus: bus2, state, catalog } = ctx;
    function evaluate() {
      const news = newlyUnlocked(state, catalog.ACHIEVEMENTS, state.achievements);
      for (const a of news) {
        state.achievements.push(a.id);
        bus2.emit("achievement:unlocked", { id: a.id, title: a.title });
        bus2.emit("toast", { text: `\uD83C\uDFC6 ${a.title}` });
      }
      if (news.length)
        ctx.save.schedule();
    }
    const events = ["crop:harvested", "crop:planted", "tile:tilled", "coins:changed", "day:new", "inventory:changed"];
    for (const evt of events)
      bus2.on(evt, evaluate);
    bus2.on("scene:ready", evaluate);
  }

  // js/systems/audio/audio.logic.js
  var FREQS = {
    plant: 440,
    harvest: 660,
    buy: 550,
    till: 330,
    water: 500,
    achieve: 880,
    error: 200
  };
  function freqFor(sfx) {
    return FREQS[sfx] ?? 440;
  }
  function gainFor(muted) {
    return muted ? 0 : 0.05;
  }

  // js/systems/audio/index.js
  function init12(ctx) {
    const { k: k2, bus: bus2, state, grid, catalog, juice } = ctx;
    let audioCtx = null;
    function ensureCtx() {
      if (audioCtx)
        return audioCtx;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor)
        return null;
      audioCtx = new Ctor;
      return audioCtx;
    }
    function playSfx(name) {
      if (state.settings.muted)
        return;
      try {
        if (!ensureCtx())
          return;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.frequency.value = freqFor(name);
        g.gain.value = gainFor(false);
        o.connect(g);
        g.connect(audioCtx.destination);
        o.start();
        o.stop(audioCtx.currentTime + 0.09);
      } catch {}
    }
    k2.onMousePress(() => {
      if (audioCtx && audioCtx.state === "suspended")
        audioCtx.resume();
    });
    bus2.on("crop:planted", () => playSfx("plant"));
    bus2.on("tile:tilled", () => playSfx("till"));
    bus2.on("tile:watered", () => playSfx("water"));
    bus2.on("crop:harvested", ({ col, row, type, yield: y }) => {
      playSfx("harvest");
      juice.addConfetti({ pos: grid.gridToWorld(col, row), count: 20, color: catalog.CROPS[type]?.color });
      juice.popText(grid.gridToWorld(col, row), `+${y ?? 1}`, catalog.CROPS[type]?.color);
    });
    bus2.on("achievement:unlocked", () => {
      playSfx("achieve");
      juice.addConfetti({ count: 60 });
    });
    bus2.on("audio:play", ({ sfx }) => playSfx(sfx));
  }

  // js/systems/hud/hud.logic.js
  function seasonLabel(season, seasons) {
    if (Array.isArray(seasons) && Number.isInteger(season) && season >= 0 && season < seasons.length) {
      return seasons[season];
    }
    return "???";
  }
  function formatCoins(n) {
    const v = Number.isFinite(n) ? n : 0;
    return `${v}c`;
  }
  function formatDay(state, seasons) {
    const day = state && Number.isFinite(state.day) ? state.day : 1;
    const season = state ? state.season : undefined;
    return `Day ${day} · ${seasonLabel(season, seasons)}`;
  }

  // js/systems/hud/index.js
  var BAR_H = 34;
  var TOOLBAR_Y = BAR_H + 6;
  var BTN_H = 30;
  var TOAST_LIFE = 2.5;
  var TOAST_FADE = 0.5;
  var MAX_TOASTS = 4;
  function init13(ctx) {
    const { k: k2, bus: bus2, state, catalog } = ctx;
    const { TOOLS: TOOLS2, SEASONS: SEASONS2, LAYERS: LAYERS2 } = catalog;
    const W = k2.width();
    k2.add([k2.rect(W, BAR_H), k2.pos(0, 0), k2.color(30, 34, 40), k2.opacity(0.85), k2.fixed(), k2.z(LAYERS2.HUD)]);
    const coinsLabel = k2.add([
      k2.text(formatCoins(state.coins), { size: 16 }),
      k2.pos(12, BAR_H / 2),
      k2.anchor("left"),
      k2.color(245, 220, 90),
      k2.fixed(),
      k2.z(LAYERS2.HUD + 1)
    ]);
    const dayLabel = k2.add([
      k2.text(formatDay(state, SEASONS2), { size: 16 }),
      k2.pos(W / 2, BAR_H / 2),
      k2.anchor("center"),
      k2.color(235, 235, 240),
      k2.fixed(),
      k2.z(LAYERS2.HUD + 1)
    ]);
    const toolLabel = k2.add([
      k2.text("", { size: 16 }),
      k2.pos(W - 12, BAR_H / 2),
      k2.anchor("right"),
      k2.color(200, 230, 255),
      k2.fixed(),
      k2.z(LAYERS2.HUD + 1)
    ]);
    function currentToolName() {
      const def = TOOLS2[state.selectedTool];
      return def ? def.name : "";
    }
    function makeButton(x, y, w, label, tint, onClick) {
      const root = k2.add([
        k2.rect(w, BTN_H, { radius: 4 }),
        k2.pos(x, y),
        k2.color(tint[0], tint[1], tint[2]),
        k2.area(),
        k2.fixed(),
        k2.z(LAYERS2.HUD + 1)
      ]);
      const outline = k2.add([
        k2.rect(w + 4, BTN_H + 4, { radius: 5, fill: false }),
        k2.pos(x - 2, y - 2),
        k2.outline(3, k2.rgb(255, 255, 255)),
        k2.opacity(0),
        k2.fixed(),
        k2.z(LAYERS2.HUD + 2)
      ]);
      k2.add([
        k2.text(label, { size: 13 }),
        k2.pos(x + w / 2, y + BTN_H / 2),
        k2.anchor("center"),
        k2.color(20, 20, 24),
        k2.fixed(),
        k2.z(LAYERS2.HUD + 3)
      ]);
      root.onClick(onClick);
      return { root, outline, setOutline: (on) => outline.opacity = on ? 1 : 0 };
    }
    const toolIds = Object.keys(TOOLS2);
    const toolBtns = {};
    const TOOL_W = 76;
    toolIds.forEach((id, i) => {
      const def = TOOLS2[id];
      const x = 12 + i * (TOOL_W + 6);
      toolBtns[id] = makeButton(x, TOOLBAR_Y, TOOL_W, def.name, def.color, () => bus2.emit("tool:select", { tool: id }));
    });
    function refreshToolbar() {
      for (const id of toolIds)
        toolBtns[id].setOutline(id === state.selectedTool);
      toolLabel.text = currentToolName();
    }
    const panels = [
      ["Shop", "shop"],
      ["Upgrades", "upgrades"],
      ["Settings", "settings"]
    ];
    const PANEL_W = 82;
    const panelTint = [70, 78, 92];
    let px = W - 12 - panels.length * (PANEL_W + 6) + 6;
    for (const [label, id] of panels) {
      makeButton(px, TOOLBAR_Y, PANEL_W, label, panelTint, () => bus2.emit("panel:open", { id }));
      px += PANEL_W + 6;
    }
    bus2.on("tool:select", ({ tool } = {}) => {
      if (TOOLS2[tool]) {
        state.selectedTool = tool;
        bus2.emit("tool:changed", { tool });
        refreshToolbar();
        ctx.save.schedule();
      }
    });
    bus2.on("tool:changed", () => refreshToolbar());
    bus2.on("coins:changed", ({ coins } = {}) => {
      coinsLabel.text = formatCoins(coins);
    });
    bus2.on("day:new", ({ day, season, seasonDay } = {}) => {
      dayLabel.text = formatDay({ day, season, seasonDay }, SEASONS2);
    });
    bus2.on("season:changed", () => {
      dayLabel.text = formatDay(state, SEASONS2);
    });
    const toasts = [];
    const TOAST_TOP = BAR_H + BTN_H + 20;
    const TOAST_GAP = 30;
    function relayoutToasts() {
      toasts.forEach((t, i) => t.pos.y = TOAST_TOP + i * TOAST_GAP);
    }
    function pushToast(text) {
      if (toasts.length >= MAX_TOASTS) {
        const oldest = toasts.shift();
        if (oldest.exists())
          oldest.destroy();
      }
      const t = k2.add([
        k2.text(String(text ?? ""), { size: 15 }),
        k2.pos(W / 2, TOAST_TOP),
        k2.anchor("center"),
        k2.color(255, 255, 255),
        k2.opacity(1),
        k2.fixed(),
        k2.z(LAYERS2.TOAST)
      ]);
      let age = 0;
      t.onUpdate(() => {
        age += k2.dt();
        const remaining = TOAST_LIFE - age;
        if (remaining <= 0) {
          const idx = toasts.indexOf(t);
          if (idx >= 0)
            toasts.splice(idx, 1);
          t.destroy();
          relayoutToasts();
          return;
        }
        t.opacity = remaining < TOAST_FADE ? remaining / TOAST_FADE : 1;
      });
      toasts.push(t);
      relayoutToasts();
    }
    bus2.on("toast", ({ text } = {}) => pushToast(text));
    refreshToolbar();
    bus2.emit("tool:changed", { tool: state.selectedTool });
  }

  // js/systems/settings/settings.logic.js
  function validateImport(text) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, error: "not valid JSON" };
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "not a save object" };
    }
    const looksLikeSave = Number.isFinite(parsed.coins) || "version" in parsed;
    if (!looksLikeSave) {
      return { ok: false, error: "missing coins/version" };
    }
    return { ok: true, data: parsed };
  }
  function nextTheme(theme) {
    return theme === "dark" ? "day" : "dark";
  }

  // js/systems/settings/index.js
  var PANEL_W = 320;
  var PANEL_H = 300;
  function init14(ctx) {
    const { k: k2, bus: bus2, state, catalog, save } = ctx;
    const z = catalog.LAYERS.PANEL;
    const cx = k2.width() / 2;
    const cy = k2.height() / 2;
    const root = k2.add([k2.pos(0, 0), k2.fixed(), k2.z(z), { hidden: true }]);
    root.add([
      k2.rect(k2.width(), k2.height()),
      k2.pos(0, 0),
      k2.color(0, 0, 0),
      k2.opacity(0.45),
      k2.fixed(),
      k2.area(),
      k2.z(z)
    ]);
    root.add([
      k2.rect(PANEL_W, PANEL_H, { radius: 8 }),
      k2.pos(cx, cy),
      k2.anchor("center"),
      k2.color(244, 240, 228),
      k2.outline(2, k2.rgb(90, 70, 50)),
      k2.fixed(),
      k2.area(),
      k2.z(z)
    ]);
    root.add([
      k2.text("Settings", { size: 22 }),
      k2.pos(cx, cy - PANEL_H / 2 + 26),
      k2.anchor("center"),
      k2.color(60, 45, 30),
      k2.fixed(),
      k2.z(z)
    ]);
    const topY = cy - PANEL_H / 2 + 60;
    const rowH = 40;
    const btnW = PANEL_W - 48;
    function addRow(index, initialText, onClick) {
      const y = topY + index * rowH;
      const bg = root.add([
        k2.rect(btnW, rowH - 8, { radius: 6 }),
        k2.pos(cx, y),
        k2.anchor("center"),
        k2.color(220, 210, 190),
        k2.outline(1, k2.rgb(150, 130, 105)),
        k2.fixed(),
        k2.area(),
        k2.z(z)
      ]);
      const label = root.add([
        k2.text(initialText, { size: 16 }),
        k2.pos(cx, y),
        k2.anchor("center"),
        k2.color(50, 38, 26),
        k2.fixed(),
        k2.z(z)
      ]);
      bg.onClick(() => {
        if (root.hidden)
          return;
        onClick();
      });
      return label;
    }
    const muteLabel = addRow(0, muteText(), () => {
      state.settings.muted = !state.settings.muted;
      bus2.emit("settings:changed", { settings: state.settings });
      save.schedule();
      refresh();
    });
    const themeLabel = addRow(1, themeText(), () => {
      state.settings.theme = nextTheme(state.settings.theme);
      bus2.emit("settings:changed", { settings: state.settings });
      save.schedule();
      refresh();
    });
    let resetArmed = false;
    const resetLabel = addRow(2, "Reset Farm", () => {
      if (!resetArmed) {
        resetArmed = true;
        refresh();
        return;
      }
      bus2.emit("settings:reset");
    });
    addRow(3, "Export Save", () => {
      exportSave(state);
    });
    addRow(4, "Import Save", () => {
      const text = window.prompt("Paste save JSON");
      if (text) {
        const r = validateImport(text);
        if (r.ok)
          bus2.emit("settings:import", { data: r.data });
        else
          bus2.emit("toast", { text: "Invalid save" });
      }
    });
    addRow(5, "Close", () => {
      bus2.emit("panel:closeAll");
    });
    function muteText() {
      return `Sound: ${state.settings.muted ? "Off" : "On"}`;
    }
    function themeText() {
      return `Theme: ${state.settings.theme === "dark" ? "Dark" : "Day"}`;
    }
    function refresh() {
      muteLabel.text = muteText();
      themeLabel.text = themeText();
      resetLabel.text = resetArmed ? "Click again to confirm" : "Reset Farm";
    }
    function setVisible(v) {
      root.hidden = !v;
      if (!v)
        resetArmed = false;
      refresh();
    }
    setVisible(false);
    bus2.on("panel:open", ({ id } = {}) => setVisible(id === "settings"));
    bus2.on("panel:closeAll", () => setVisible(false));
  }
  function exportSave(state) {
    try {
      const blob = new Blob([JSON.stringify(state)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "kino-farm-save.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.warn("export failed", e);
    }
  }

  // js/systems/offline/offline.logic.js
  function missedDays(lastSeen, now, daySeconds, cap = 60) {
    if (!Number.isFinite(lastSeen))
      return 0;
    return Math.min(cap, Math.max(0, Math.floor((now - lastSeen) / 1000 / daySeconds)));
  }

  // js/systems/offline/index.js
  function init15(ctx) {
    const { k: k2, bus: bus2, state, catalog } = ctx;
    const n = missedDays(state.lastSeen, Date.now(), catalog.DAY_SECONDS);
    k2.wait(0.05, () => {
      for (let i = 0;i < n; i++)
        bus2.emit("day:advance");
      if (n > 0)
        bus2.emit("toast", { text: `Welcome back! ${n} day${n === 1 ? "" : "s"} passed.` });
    });
  }

  // js/core/registry.js
  var SYSTEMS = [
    ["economy", init],
    ["inventory", init2],
    ["timecycle", init3],
    ["soil", init4],
    ["crops", init5],
    ["watering", init6],
    ["interaction", init7],
    ["shop", init8],
    ["upgrades", init9],
    ["decorations", init10],
    ["achievements", init11],
    ["audio", init12],
    ["hud", init13],
    ["settings", init14],
    ["offline", init15]
  ];
  var SYSTEM_NAMES = SYSTEMS.map(([name]) => name);

  // js/core/assets.js
  k.loadRoot("");
  function applyManifest(data) {
    if (!data || typeof data !== "object")
      return;
    (data.sprites ?? []).forEach((s) => {
      try {
        k.loadSprite(s.name, s.filename, s.kwargs ?? {});
      } catch (e) {
        console.warn("loadSprite failed", s, e);
      }
    });
    (data.sounds ?? []).forEach((s) => {
      try {
        k.loadSound(s.name, s.filename);
      } catch (e) {
        console.warn("loadSound failed", s, e);
      }
    });
  }
  async function loadAllAssets() {
    for (const name of SYSTEM_NAMES) {
      try {
        const res = await fetch(`js/systems/${name}/assets.json`);
        if (!res.ok)
          continue;
        const data = await res.json();
        applyManifest(data);
      } catch {}
    }
  }

  // js/core/main.js
  async function boot() {
    let state = await loadState();
    await loadAllAssets().catch((e) => console.warn("asset load failed", e));
    const ctx = {
      k,
      bus,
      state,
      grid: exports_grid,
      catalog: exports_catalog,
      juice: exports_juice,
      stateMod: exports_state,
      save: {
        schedule: () => scheduleSave(state),
        now: () => saveNow(state)
      }
    };
    bus.on("state:dirty", () => scheduleSave(state));
    bus.on("settings:reset", async () => {
      await resetSave();
      location.reload();
    });
    bus.on("settings:import", async ({ data } = {}) => {
      if (!data)
        return;
      await overwriteSave(data);
      location.reload();
    });
    k.scene("farm", () => {
      for (const [name, init16] of SYSTEMS) {
        try {
          init16(ctx);
        } catch (e) {
          console.error(`system "${name}" init failed`, e);
        }
      }
      bus.emit("scene:ready", ctx);
    });
    k.go("farm");
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden")
        saveNow(state);
    });
    window.addEventListener("beforeunload", () => saveNow(state));
    window.__farm = ctx;
  }
  boot();
})();
