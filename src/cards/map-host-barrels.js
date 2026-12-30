/**
 * ============================================================
 * MAP HOST: THE TRIMMED BARRELS
 * ============================================================
 *
 * Four collaborator classes built from only the modules the map host can reach,
 * instead of the four full `index.js` barrels it used to import.
 *
 * WHY. The map host is a LAZY bundle -- the dashboard card pulls it with a runtime
 * `import()` only when `show_map` is on -- but it was importing every renderer, every
 * state module, every binding and every action to call five renderer methods and one
 * binding method. The barrels are prototype-composed (`proto.foo = function`), so a
 * cross-module call is an ordinary `this.foo()`: esbuild cannot tree-shake it and an
 * import grep cannot see it. Measured 2026-12-30: 581 KB of the 1062 KB those four
 * imports contribute is unreachable from this host. Trimming halves the bundle.
 *
 * WHY THIS IS SAFE, and it is a proof rather than care:
 *
 *   1. There is NO DYNAMIC DISPATCH in the kept set. The whole frontend has exactly
 *      three sites -- renderers/theme-preview.js `this[entry.method](...)` and two in
 *      bindings/base-station.js `this.card._actions[method]()` -- and all three are in
 *      modules this file does not keep. With none left, every call out of a kept
 *      module is a visible `this.X(` token, so a static check is COMPLETE rather than
 *      best-effort. ⚠ ADD A FOURTH DYNAMIC SITE TO A KEPT MODULE AND THAT LAPSES.
 *   2. `scripts/check-barrel-closure.mjs` enforces it: every prototype method called
 *      by a kept module, and every method this card element calls on its
 *      collaborators, must be defined by a kept module. It runs in CI.
 *
 * WHAT THE CHECK ALREADY CAUGHT. The set derived from the five renderer entry points
 * was WRONG: this element also calls `_state.pushToast(...)`, and `pushToast` lives in
 * state/toasts.js, which is not reachable from any renderer. Without the element's own
 * calls in the check, the first toast raised from the map host would have thrown a
 * TypeError -- a path no render test exercises. toasts.js is 2 KB and is kept.
 *
 * ADDING A CALL HERE. If this element (or a kept module) starts calling something new,
 * the gate fails and names the method and the module that owns it: add that module to
 * the list below. It is a build failure, never a user's broken map.
 *
 * The class SHELLS come from `<dir>/shell.js` so the class-level code lives once and
 * is not a replica -- the only thing that differs between the two barrels is the
 * module list, which is what the gate reads.
 *
 * ============================================================
 */

import { VacuumCardRenderersShell } from "../renderers/shell.js";
import { applySharedRenderers }     from "../renderers/shared.js";
import { applyMapRenderers }        from "../renderers/map.js";
import { applyFloorTextureSurface } from "../renderers/floor-texture-surface.js";

import { VacuumCardStateShell }     from "../state/shell.js";
import { applyConfirmationsState }  from "../state/confirmations.js";
import { applyCoreState }           from "../state/core.js";
import { applyLearningState }       from "../state/learning.js";
import { applyMapState }            from "../state/map.js";
import { applyRoomEditorState }     from "../state/room-editor.js";
import { applyRoomProfilesState }   from "../state/room-profiles.js";
import { applyRoomsState }          from "../state/rooms.js";
import { applyRunProfilesState }    from "../state/run-profiles.js";
import { applySavedZonesState }     from "../state/saved-zones.js";
import { applyToastsState }         from "../state/toasts.js";

import { VacuumCardBindingsShell }  from "../bindings/shell.js";
import { applyMapBindings }         from "../bindings/map.js";

import { VacuumCardActionsShell }   from "../actions/shell.js";
import { applyCoreActions }         from "../actions/core.js";
import { applyMapActions }          from "../actions/map.js";
import { applyRoomsActions }        from "../actions/rooms.js";
import { applyLearningActions }     from "../actions/learning.js";

/* anchor: CNMAPBRL  the trimmed map-host barrels; closure-gated */

export class MapHostRenderers extends VacuumCardRenderersShell {}
applySharedRenderers(MapHostRenderers.prototype);
applyMapRenderers(MapHostRenderers.prototype);
applyFloorTextureSurface(MapHostRenderers.prototype);

export class MapHostState extends VacuumCardStateShell {}
applyConfirmationsState(MapHostState.prototype);
applyCoreState(MapHostState.prototype);
applyLearningState(MapHostState.prototype);
applyMapState(MapHostState.prototype);
applyRoomEditorState(MapHostState.prototype);
applyRoomProfilesState(MapHostState.prototype);
applyRoomsState(MapHostState.prototype);
applyRunProfilesState(MapHostState.prototype);
applySavedZonesState(MapHostState.prototype);
applyToastsState(MapHostState.prototype);

export class MapHostBindings extends VacuumCardBindingsShell {}
applyMapBindings(MapHostBindings.prototype);

export class MapHostActions extends VacuumCardActionsShell {}
applyCoreActions(MapHostActions.prototype);
applyMapActions(MapHostActions.prototype);
applyRoomsActions(MapHostActions.prototype);
applyLearningActions(MapHostActions.prototype);
