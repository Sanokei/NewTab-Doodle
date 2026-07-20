// Fixed system registry. Each system is a folder js/systems/<name>/ exporting a default
// init(ctx) function. This list ships in the core commit so fan-out workers only ever edit
// their own folder — never this file — avoiding merge conflicts.
//
// Init order matters for render layering and for emit-on-boot systems (offline runs last so
// every other system has already subscribed to day:new / crop events).

import economy from '../systems/economy/index.js';
import inventory from '../systems/inventory/index.js';
import timecycle from '../systems/timecycle/index.js';
import soil from '../systems/soil/index.js';
import crops from '../systems/crops/index.js';
import watering from '../systems/watering/index.js';
import interaction from '../systems/interaction/index.js';
import shop from '../systems/shop/index.js';
import upgrades from '../systems/upgrades/index.js';
import decorations from '../systems/decorations/index.js';
import achievements from '../systems/achievements/index.js';
import audio from '../systems/audio/index.js';
import hud from '../systems/hud/index.js';
import settings from '../systems/settings/index.js';
import offline from '../systems/offline/index.js';

export const SYSTEMS = [
	['economy', economy],
	['inventory', inventory],
	['timecycle', timecycle],
	['soil', soil],
	['crops', crops],
	['watering', watering],
	['interaction', interaction],
	['shop', shop],
	['upgrades', upgrades],
	['decorations', decorations],
	['achievements', achievements],
	['audio', audio],
	['hud', hud],
	['settings', settings],
	['offline', offline],
];

// Names used by assets.js to fetch each system's asset manifest.
export const SYSTEM_NAMES = SYSTEMS.map(([name]) => name);
