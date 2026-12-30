/**
 * ============================================================
 * STATE: LEARNING
 * ============================================================
 *
 * PURPOSE
 * -------
 * Card-local learning system state for estimate consumption,
 * live reanchoring, next-room banner updates, and queue-
 * independent per-room estimate access.
 *
 * This file owns:
 * - pre-job estimate payload storage
 * - live reanchored estimate storage
 * - completed room accumulation
 * - job-active tracking
 * - next-room banner payload storage
 * - post-job summary snapshot storage
 * - queue-independent room estimate storage
 * - room estimate metadata (stale/rebuilt/estimated_at)
 * - learning state lifecycle helpers
 *
 *
 * WHAT THIS FILE SHOULD NOT CONTAIN
 * ----------------------------------
 * - service calls
 * - event subscriptions
 * - rendering
 * - click bindings
 *
 *
 * HOW THIS FILE FITS INTO THE SYSTEM
 * -----------------------------------
 * Mixed onto VacuumCardState via applyLearningState(proto).
 *
 * This state is intentionally card-local. The integration is the
 * source of truth for learning models and estimate generation,
 * while the card stores the latest estimate/reanchor payloads
 * needed for rendering and mid-job updates.
 *
 *
 * CARD STATE MACHINE
 * ------------------
 * state = {
 *   estimate: null,          // full payload from run_learning_estimate
 *   reanchored: null,        // latest payload from reanchor_learning_timeline
 *   completedRooms: [],      // all completed rooms so far in this job
 *   nextRoom: null,          // latest get_next_room result
 *   jobActive: false,
 *   summary: null,           // post-job summary snapshot
 *
 *   roomEstimates: {},       // { [room_id]: entry } from get_room_learning_estimates
 *   roomEstimateMeta: {
 *     stats_stale: false,
 *     stats_rebuilt_at: null,
 *     estimated_at: null,
 *     room_count: 0,
 *     current_battery: null,
 *     map_id: null,
 *     vacuum_entity_id: null,
 *   },
 * }
 *
 * ============================================================
 */

export function applyLearningState(proto) {

  /* =========================================================
     INTERNAL ENSURE / RESET
     ========================================================= */

  /** Lazily creates the learning state container on first access. */
  proto._ensureLearningState = function () {
    if (!this._learning) {
      this._learning = {
        estimate: null,
        reanchored: null,
        completedRooms: [],
        nextRoom: null,
        jobActive: false,
        summary: null,
        dashboardSnapshot: null,
        incompleteRunLog: null,
        troubleRoomsLog: null,

        roomEstimates: {},
        roomEstimateMeta: {
          stats_stale: false,
          stats_rebuilt_at: null,
          estimated_at: null,
          room_count: 0,
          current_battery: null,
          map_id: null,
          vacuum_entity_id: null,
        },
      };
    }

    if (!Array.isArray(this._learning.completedRooms)) {
      this._learning.completedRooms = [];
    }

    if (!this._learning.roomEstimates || typeof this._learning.roomEstimates !== "object") {
      this._learning.roomEstimates = {};
    }

    if (!this._learning.roomEstimateMeta || typeof this._learning.roomEstimateMeta !== "object") {
      this._learning.roomEstimateMeta = {
        stats_stale: false,
        stats_rebuilt_at: null,
        estimated_at: null,
        room_count: 0,
        current_battery: null,
        map_id: null,
        vacuum_entity_id: null,
      };
    }

    return this._learning;
  };

  /** Reset all card-local learning state to a clean baseline. */
  proto.clearLearningState = function () {
    this._learning = {
      estimate: null,
      reanchored: null,
        completedRooms: [],
        nextRoom: null,
        jobActive: false,
        summary: null,
        dashboardSnapshot: null,
        incompleteRunLog: null,
        troubleRoomsLog: null,

        roomEstimates: {},
      roomEstimateMeta: {
        stats_stale: false,
        stats_rebuilt_at: null,
        estimated_at: null,
        room_count: 0,
        current_battery: null,
        map_id: null,
        vacuum_entity_id: null,
      },
    };
  };

  /**
   * Reset queue-dependent learning state.
   * RULES: room estimate cache is preserved — it is queue-independent.
   */
  proto.clearLearningJobContext = function () {
    const learning = this._ensureLearningState();

    learning.estimate = null;
    learning.reanchored = null;
    learning.completedRooms = [];
    learning.nextRoom = null;
    learning.jobActive = false;
    learning.summary = null;
  };

  /* =========================================================
     RAW ACCESSORS
     ========================================================= */

  proto.learningState = function () {
    return this._ensureLearningState();
  };

  proto.dashboardSnapshot = function () {
    return this._ensureLearningState().dashboardSnapshot ?? null;
  };

  proto.dashboardLearningProcessing = function () {
    return this.dashboardSnapshot()?.learning_processing ?? null;
  };

  // Map switcher: the per-vacuum map-switching select, backend-resolved — from the
  // declared `active_map` role when that is a select (Roborock, Dreame), else from the
  // eufy-clean fork's `_map_select` sibling of the live-map camera (Eufy, whose
  // active_map is a read-only sensor). null = control hidden. Before issue #61 only the
  // fork rung existed, so a correctly-configured Roborock got no switcher at all.
  proto.mapSwitcher = function () {
    return this.dashboardSnapshot()?.map_switcher ?? null;
  };

  proto.dashboardJobProgress = function () {
    return this.dashboardSnapshot()?.job_progress ?? null;
  };

  // Total live queue: the running job's whole phase sequence as ordered chips (rooms + breaks +
  // zone), each done/current/upcoming, from the active_job clone. Null/empty when idle.
  proto.dashboardLiveQueue = function () {
    const lq = this.dashboardJobProgress()?.live_queue;
    if (!lq || lq.active !== true || !Array.isArray(lq.steps) || !lq.steps.length) return null;
    return lq;
  };

  /**
   * Is one of our jobs in flight right now?
   *
   * The value is already in the snapshot — this only surfaces it. The chain is
   * jobs/active_job.py:145 (dispatched_job_is_in_flight, "THE single answer")
   * -> core/manager.py:4391, which sets live_queue.active from
   * `status in {"started", "paused"}`.
   *
   * PAUSED COUNTS, deliberately and already: a job paused mid-room is exactly
   * when a user wants the status pane on screen.
   *
   * Not dashboardLiveQueue(): that also requires a non-empty `steps` array, so
   * it answers "is there a queue worth drawing" and returns null for a running
   * job with no steps. Right for the queue panel, wrong for this question.
   */
  proto.hasActiveJob = function () {
    return this.dashboardJobProgress()?.live_queue?.active === true;
  };

  // Collapse state for the live-queue panel (its own separate view — defaults expanded).
  proto.isLiveQueueCollapsed = function () {
    return Boolean(this._liveQueueCollapsed);
  };

  proto.toggleLiveQueueCollapsed = function () {
    this._liveQueueCollapsed = !this._liveQueueCollapsed;
  };

  // Live charge-phase status for the progress banner, or null when not charging.
  // Reads the JOB-level charge_* fields (the charge phase has no current room).
  proto.liveChargeStatus = function () {
    const jp = this.dashboardJobProgress();
    if (!jp?.charge_phase_active) return null;
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
    return {
      targetPercent: num(jp.charge_target_percent),
      etaMinutes: num(jp.charge_eta_minutes),
      fromBattery: num(jp.charge_from_battery),
      etaSource: jp.charge_eta_source || null,
      // Live battery for the delta-to-target shrink. Prefer the snapshot's current_battery —
      // the SAME backend reading the ETA uses (the card's own entity read can lag/read 0
      // during the dock/charge transition); fall back to the entity read only if absent.
      currentBattery: num(jp.current_battery) ?? num(this.batteryLevel?.()),
    };
  };

  // Live wait-phase status for the countdown banner, or null when not in a wait phase.
  proto.liveWaitStatus = function () {
    const jp = this.dashboardJobProgress();
    if (!jp?.wait_phase_active) return null;
    const n = Number(jp.wait_minutes);
    return {
      minutes: Number.isFinite(n) ? n : null,
      startedAt: jp.wait_started_at || null,
    };
  };

  // Live zone-phase status for the progress banner, or null when not cleaning a zone. A zone
  // has no current room, so the room timeline can't surface it — this drives the banner so the
  // live view shows "Cleaning zone: <names>" instead of going blank mid-zone.
  proto.liveZoneStatus = function () {
    const jp = this.dashboardJobProgress();
    if (!jp?.zone_phase_active) return null;
    const names = Array.isArray(jp.zone_phase_names) ? jp.zone_phase_names.filter(Boolean) : [];
    const eta = Number(jp.zone_phase_eta_minutes);
    return {
      names,
      etaMinutes: Number.isFinite(eta) ? eta : null,
      startedAt: jp.zone_phase_started_at || null,
    };
  };

  proto.dashboardJobControl = function () {
    return this.dashboardSnapshot()?.job_control ?? null;
  };

  proto.dashboardStartStatus = function () {
    return this.dashboardSnapshot()?.start_status ?? null;
  };

  proto.dashboardLifecycle = function () {
    return this.dashboardSnapshot()?.lifecycle ?? null;
  };

  proto.dashboardUpkeep = function () {
    return this.dashboardSnapshot()?.upkeep ?? null;
  };

  /* ---- tab-gating capabilities (default true = show, Eufy-safe) ---- */

  /**
   * Whether this vacuum has a dock / Base Station (gates the Base Station tab).
   * Default true so a snapshot missing the key (Eufy or an older backend) keeps
   * the tab; only an adapter that reports false (Roborock S6, no dock) hides it.
   */
  proto.supportsBaseStation = function () {
    const v = this.dashboardSnapshot()?.supports_base_station;
    return v === undefined || v === null ? true : Boolean(v);
  };

  /**
   * Whether the provider accepts an ad-hoc free-form zone clean (draw a box on
   * the live map → clean it). Unlike the other supports_* getters this defaults
   * to FALSE when absent: zone clean is a new, opt-in capability that only the
   * adapters declaring dispatch.zone_command set true, so an older snapshot or a
   * brand without it must NOT surface the control.
   */
  proto.supportsZoneClean = function () {
    return Boolean(this.dashboardSnapshot()?.supports_zone_clean);
  };

  /**
   * Whether the provider accepts a cruise-to-point ("tap the map → send the robot
   * there") command. Like supportsZoneClean this defaults to FALSE when absent: go-to
   * is a new, opt-in capability that only an adapter declaring a `goto` dispatch block
   * (currently Dreame) reports true, so an older snapshot or a brand without it must NOT
   * surface the control.
   */
  proto.supportsGoto = function () {
    return Boolean(this.dashboardSnapshot()?.supports_goto);
  };

  /**
   * Native per-clean zone settings the card renders as selects — a list of
   * {key, label, options:[{value,label}], default}, derived backend-side from the
   * adapter's zone.params (Dreame suction/water). The chosen tokens ride the zone CALL
   * (start_zone_clean.settings), NOT a global entity set. Empty for brands whose zone
   * takes no per-call settings (Roborock/Eufy) — the panel then uses its entity rows.
   */
  proto.zoneSettings = function () {
    const z = this.dashboardSnapshot()?.zone_settings;
    return Array.isArray(z) ? z : [];
  };

  /**
   * The device's GLOBAL setting axes for a brand whose per-room and global settings are
   * mutually exclusive MODES rather than layers (Dreame). Same {key, label, options,
   * default} shape as zoneSettings, projected backend-side from
   * dispatch.global_settings. Empty for every brand without such a mode.
   */
  proto.globalSettings = function () {
    const g = this.dashboardSnapshot()?.global_settings;
    return Array.isArray(g) ? g : [];
  };

  /**
   * Which mode the device is in RIGHT NOW: "on" = the per-room settings apply, "off" =
   * the globals do, null = unknown or no such mode.
   *
   * This is the switch itself, not a card-invented flag — so the card can render the
   * surface that actually controls the next run. With it "off", every per-room value the
   * card shows is inert, because the device never reads the saved per-room store in that
   * mode; showing those chips there would be showing settings that do nothing.
   */
  /**
   * The phases THIS run would have, as the backend's own engine builds them:
   * [{index, label}]. Empty on an atomic run (one phase, nothing to override per phase).
   *
   * PROJECTED, NEVER DERIVED HERE. Phases are engine- and option-dependent — a
   * path-optimising brand emits one phase per ROOM under strict order while an atomic
   * engine emits exactly one and ignores the flag, and breaks add their own — so a
   * card-side derivation from queue_steps.breaks would disagree with the dispatch in at
   * least two ways, and an override would land on the wrong phase. One owner.
   */
  proto.globalSettingsPhases = function () {
    const snap = this.dashboardSnapshot();
    // BOTH SHAPES ARE PROJECTED and the card picks by its OWN toggle, because the snapshot
    // cannot see an unsaved strict-order choice -- and on a path-optimising brand that
    // choice is exactly what turns one batch phase into one per room. Picking the wrong
    // list would show stages that do not exist and land an override on the wrong one.
    const key = (this.strictOrder?.() ? "global_settings_phases_strict" : "global_settings_phases");
    const p = snap?.[key];
    if (Array.isArray(p)) return p;
    // An older backend sends neither; fall back to the non-strict key, then to nothing.
    const base = snap?.global_settings_phases;
    return Array.isArray(base) ? base : [];
  };

  proto.globalSettingsMode = function () {
    const m = this.dashboardSnapshot()?.global_settings_mode;
    return (m === "on" || m === "off") ? m : null;
  };

  /**
   * Whether the provider's edge-mopping control is meaningful on this device
   * (Q11/CARD-8). Defaults true when the snapshot omits the key -- mirrors
   * supportsBaseStation and the Eufy adapter's own default, so an older
   * backend keeps the control; only a brand that reports false (Roborock,
   * every engine) loses it.
   */
  proto.supportsEdgeMopping = function () {
    const v = this.dashboardSnapshot()?.supports_edge_mopping;
    return v === undefined || v === null ? true : Boolean(v);
  };

  /**
   * Can this vacuum vary its cleaning path (pass density) at all?
   *
   * THREE STATES, and the third one is the point: `true` / `false` when somebody
   * knows — the USER's own answer first, then whatever the brand could DERIVE from
   * the device — and `null` when nobody has established it.
   *
   * Unlike `supportsEdgeMopping` this does NOT collapse the unknown case, because the
   * two are not the same question. Edge mopping has a sensible default; this one was
   * being answered by a model-family GUESS that read as False, which denies a control
   * to hardware that may well have it. A caller must therefore test `=== false` and
   * show the control otherwise.
   *
   * NOT `supports_path_control`, which the backend's dispatcher reads as GO-TO.
   */
  proto.supportsCleaningPath = function () {
    const v = this.dashboardSnapshot()?.supports_cleaning_path;
    return v === undefined || v === null ? null : Boolean(v);
  };

  /**
   * The vacuum's provider setting-select entity-ids, resolved by the backend from
   * the adapter's `settings_selects` (existence-checked). Keyed by setting name
   * (fan_speed / clean_mode / clean_intensity / water_level / …). The zone panel
   * renders these as live controls. Empty object when none resolve.
   */
  proto.settingEntities = function () {
    return this.dashboardSnapshot()?.setting_entities ?? {};
  };

  /**
   * Whether the optional CV libraries (numpy/Pillow/scipy) that power Auto (CV)
   * map segmentation are available in this HA environment. Default true (assume
   * available unless the backend says otherwise) so older snapshots are unaffected.
   * When false the card hides Auto (CV) and explains; live/custom/manual still work.
   */
  proto.cvAvailable = function () {
    const v = this.dashboardSnapshot()?.cv_available;
    return v === undefined || v === null ? true : Boolean(v);
  };
  /** The optional CV packages that are missing in this HA env (e.g. ["scipy"]), or []. */
  proto.cvMissing = function () {
    return this.dashboardSnapshot()?.cv_missing ?? [];
  };

  /**
   * The HA `image` entity that exposes this vacuum's LIVE map picture (Roborock
   * core integration: image.{vacuum}_{map-slug}), or null. Used as a live backdrop
   * for the Map view when there's no CV/custom map. Backend-derived + existence-
   * checked into the snapshot; null for Eufy / older backends (no live backdrop).
   */
  proto.liveMapImageEntity = function () {
    return this.dashboardSnapshot()?.live_map_image_entity ?? null;
  };

  /**
   * Adapter-declared vocabulary surface from the dashboard snapshot.
   * Contains the option lists the card's room editor and rule editor
   * use to populate dropdowns (clean_mode_options / fan_speed_options /
   * water_level_options / clean_intensity_options) plus alias maps.
   * Each option list is `[{value, label}, ...]`.
   */
  proto.dashboardAdapterVocabulary = function () {
    return this.dashboardSnapshot()?.adapter_vocabulary ?? null;
  };

  /**
   * Return the adapter-declared option list for one dropdown role.
   *
   * @param {string} roleKey - One of "clean_mode" / "fan_speed" /
   *                           "water_level" / "clean_intensity".
   * @returns {Array<{value: string, label: string}>} List of options,
   *   or `[]` when the adapter hasn't declared one for this role.
   */
  proto.adapterOptionsFor = function (roleKey) {
    const vocab = this.dashboardAdapterVocabulary();
    const list = vocab?.[`${roleKey}_options`];
    return Array.isArray(list) ? list : [];
  };

  /**
   * Is this room setting at the BRAND's default for that axis?
   *
   * The Rooms view hides a chip whose value is the default, and it used to decide
   * that with brand words written into the renderer: `["off","normal"]` for suction,
   * which matches NO shipped brand's vocabulary and so never fired, and `"standard"`
   * for the cleaning path, right for Roborock and Dreame by coincidence and wrong for
   * Eufy, where `standard` is a RETIRED clean_intensity value. Core owns the key,
   * never the brand's word — the backend states each brand's own default.
   *
   * An EMPTY value counts as default: nothing was chosen, so there is nothing to show.
   * An absent declaration returns false, so an unknown brand shows every chip rather
   * than silently hiding settings the user did pick.
   *
   * @param {string} field - Canonical axis name ("fan_speed", "clean_intensity", …).
   * @param {*} value - The room's stored value for that axis.
   * @returns {boolean}
   */
  proto.isBrandDefaultSetting = function (field, value) {
    const text = String(value ?? "").trim();
    if (!text) return true;
    const declared = this.dashboardSnapshot()?.room_setting_defaults?.[field];
    if (declared == null || String(declared).trim() === "") return false;
    return text.toLowerCase() === String(declared).trim().toLowerCase();
  };

  /**
   * Convenience: just the `value` strings from adapterOptionsFor(role).
   * Useful where the card historically worked with flat string arrays.
   */
  proto.adapterOptionValuesFor = function (roleKey) {
    return this.adapterOptionsFor(roleKey).map((o) => o?.value).filter(Boolean);
  };

  /**
   * The adapter-declared CONTINUOUS range `{min,max,step,labels}` for a role
   * (Dreame water_level -> water_level_range). Null when the axis is enum-shaped
   * (declares `<role>_options`) or absent — a brand declares exactly ONE per axis,
   * so the card branches slider-vs-chips on which of the two is non-null.
   */
  proto.adapterRangeFor = function (roleKey) {
    const vocab = this.dashboardAdapterVocabulary();
    const r = vocab?.[`${roleKey}_range`];
    return r && typeof r === "object" && r.min != null && r.max != null ? r : null;
  };

  proto.dashboardStatusSummary = function () {
    return this.dashboardSnapshot()?.status_summary ?? null;
  };

  proto.dashboardAttentionSummary = function () {
    return this.dashboardSnapshot()?.attention_summary ?? null;
  };

  proto.dashboardPlannedJobEstimate = function () {
    return this.dashboardSnapshot()?.planned_job_estimate ?? null;
  };

  proto.dashboardPlannedWaterEstimate = function () {
    return this.dashboardPlannedJobEstimate()?.water_estimate ?? null;
  };

  proto.dashboardPlannedWaterRooms = function () {
    const rooms = this.dashboardPlannedWaterEstimate()?.rooms;
    return Array.isArray(rooms) ? rooms : [];
  };

  proto.dashboardPlannedWaterRoomForRoom = function (roomId, roomSlug = null) {
    const wantedId = roomId == null ? null : String(roomId);
    const wantedSlug = roomSlug == null ? null : String(roomSlug).trim().toLowerCase();

    return this.dashboardPlannedWaterRooms().find((entry) => {
      const entryId = entry?.room_id == null ? null : String(entry.room_id);
      const entrySlug = entry?.slug == null ? null : String(entry.slug).trim().toLowerCase();

      if (wantedId != null && entryId === wantedId) return true;
      if (wantedSlug && entrySlug === wantedSlug) return true;
      return false;
    }) ?? null;
  };

  proto.dashboardPlannedJobEstimateAvailable = function () {
    return Boolean(this.dashboardPlannedJobEstimate()?.available);
  };

  // Per-zone estimate breakdown (Wave 2): [{zone_id, name, minutes, seconds, source,
  // sample_count, area_m2}] — drives the per-zone time + learned/estimate marker on its chip.
  proto.dashboardPlannedJobEstimateZones = function () {
    const zones = this.dashboardPlannedJobEstimate()?.zone_estimate?.zones;
    return Array.isArray(zones) ? zones : [];
  };

  proto.dashboardPlannedJobEstimateTotalMinutes = function () {
    const value = Number(this.dashboardPlannedJobEstimate()?.total_minutes);
    return Number.isFinite(value) ? value : null;
  };

  proto.dashboardJobProgressTimeline = function () {
    const timeline = this.dashboardJobProgress()?.timeline;
    return Array.isArray(timeline) ? timeline : [];
  };

  proto._dashboardJobIsActive = function () {
    const progress = this.dashboardJobProgress();
    if (!progress || typeof progress !== "object") return false;

    if (typeof progress.terminal === "boolean") {
      return !progress.terminal;
    }

    const status = String(progress.status ?? "").trim().toLowerCase();
    if (!status) return false;

    return ![
      "complete",
      "completed",
      "finished",
      "idle",
      "terminal",
      "not_started",
      "inactive",
    ].includes(status);
  };

  /* =========================================================
     INCOMPLETE RUN LOG
     ========================================================= */

  proto.incompleteRunLog = function () {
    return this._ensureLearningState().incompleteRunLog ?? null;
  };

  proto.hasIncompleteRunLog = function () {
    const log = this.incompleteRunLog();
    if (!log) return false;
    const missed = log.missed_room_ids;
    return Array.isArray(missed) && missed.length > 0;
  };

  proto.incompleteRunMissedRoomIds = function () {
    const ids = this.incompleteRunLog()?.missed_room_ids;
    return Array.isArray(ids) ? ids : [];
  };

  proto.incompleteRunMissedRooms = function () {
    const rooms = this.incompleteRunLog()?.missed_rooms;
    return Array.isArray(rooms) ? rooms : [];
  };

  proto.setIncompleteRunLog = function (payload) {
    const learning = this._ensureLearningState();
    learning.incompleteRunLog = payload ?? null;
  };

  proto.clearIncompleteRunLog = function () {
    const learning = this._ensureLearningState();
    learning.incompleteRunLog = null;
  };

  /* =========================================================
     TROUBLE ROOMS LOG
     ========================================================= */

  proto.troubleRoomsLog = function () {
    return this._ensureLearningState().troubleRoomsLog ?? null;
  };

  /**
   * Returns true when the log has at least one trouble room.
   */
  proto.hasTroubleRooms = function () {
    const log = this.troubleRoomsLog();
    if (!log || typeof log !== "object") return false;
    const rooms = log.rooms;
    if (!rooms || typeof rooms !== "object") return false;
    return Object.values(rooms).some((r) => r?.is_trouble === true);
  };

  /**
   * Return the trouble-rooms entry for a specific room_id, or null.
   * Accepts numeric or string room_id.
   */
  proto.troubleRoomForRoom = function (roomId) {
    const log = this.troubleRoomsLog();
    if (!log || typeof log !== "object") return null;
    const rooms = log.rooms;
    if (!rooms || typeof rooms !== "object") return null;

    const wantedKey = String(roomId);
    const entry = rooms[wantedKey] ?? null;
    return entry;
  };

  proto.setTroubleRoomsLog = function (payload) {
    const learning = this._ensureLearningState();
    learning.troubleRoomsLog = payload ?? null;
  };

  proto.clearTroubleRoomsLog = function () {
    const learning = this._ensureLearningState();
    learning.troubleRoomsLog = null;
  };

  proto.learningEstimate = function () {
    const learning = this._ensureLearningState();
    return learning.estimate ?? this.dashboardPlannedJobEstimate() ?? null;
  };

  proto.learningReanchored = function () {
    return this._ensureLearningState().reanchored ?? null;
  };

  proto.learningCompletedRooms = function () {
    return [...this._ensureLearningState().completedRooms];
  };

  proto.learningNextRoom = function () {
    return this._ensureLearningState().nextRoom ?? null;
  };

  proto.learningJobActive = function () {
    if (this._dashboardJobIsActive()) return true;
    return Boolean(this._ensureLearningState().jobActive);
  };

  /* =========================================================
     SUMMARY ACCESS
     ========================================================= */

  proto.learningSummary = function () {
    return this._ensureLearningState().summary ?? null;
  };

  proto.hasLearningSummary = function () {
    return Boolean(this._ensureLearningState().summary);
  };

  proto.clearLearningSummary = function () {
    const learning = this._ensureLearningState();
    learning.summary = null;
  };

  /* =========================================================
     ROOM ESTIMATE ACCESS
     ========================================================= */

  proto.roomEstimates = function () {
    return this._ensureLearningState().roomEstimates ?? {};
  };

  proto.roomEstimateMeta = function () {
    return this._ensureLearningState().roomEstimateMeta ?? {};
  };

  proto.hasRoomEstimates = function () {
    return Object.keys(this.roomEstimates()).length > 0;
  };

  proto.roomEstimateForRoom = function (roomId) {
    const wanted = String(roomId);
    const estimates = this.roomEstimates();

    for (const [key, value] of Object.entries(estimates)) {
      if (String(key) === wanted) return value ?? null;
    }

    return null;
  };

  proto.roomEstimatesStatsStale = function () {
    return Boolean(this.roomEstimateMeta().stats_stale);
  };

  proto.roomEstimatesStatsRebuiltAt = function () {
    return this.roomEstimateMeta().stats_rebuilt_at ?? null;
  };

  proto.roomEstimatesEstimatedAt = function () {
    return this.roomEstimateMeta().estimated_at ?? null;
  };

  proto.roomEstimateCount = function () {
    const explicit = Number(this.roomEstimateMeta().room_count);
    if (Number.isFinite(explicit)) return explicit;

    return Object.keys(this.roomEstimates()).length;
  };

  /* =========================================================
     SETTERS / MUTATION
     ========================================================= */

  /**
   * Store the full pre-job estimate response.
   * RULES: full payload must be preserved — reanchor_learning_timeline requires it as input.
   */
  proto.setLearningEstimate = function (payload) {
    const learning = this._ensureLearningState();
    learning.estimate = payload ?? null;
  };

  proto.setDashboardSnapshot = function (payload) {
    const learning = this._ensureLearningState();
    learning.dashboardSnapshot = payload ?? null;
  };

  proto.setLearningReanchored = function (payload) {
    const learning = this._ensureLearningState();
    learning.reanchored = payload ?? null;
  };

  proto.setLearningNextRoom = function (payload) {
    const learning = this._ensureLearningState();
    learning.nextRoom = payload ?? null;
  };

  proto.setLearningJobActive = function (value) {
    const learning = this._ensureLearningState();
    learning.jobActive = Boolean(value);
  };

  proto.setLearningCompletedRooms = function (rooms) {
    const learning = this._ensureLearningState();
    learning.completedRooms = Array.isArray(rooms) ? [...rooms] : [];
  };

  /**
   * Store queue-independent room-level estimates keyed by room_id for O(1) lookup.
   * @param {object} result - full response payload from get_room_learning_estimates
   */
  proto.setRoomEstimates = function (result) {
    const learning = this._ensureLearningState();
    const nextEstimates = {};

    for (const room of result?.rooms ?? []) {
      if (room?.room_id == null) continue;
      nextEstimates[room.room_id] = room;
    }

    learning.roomEstimates = nextEstimates;
    learning.roomEstimateMeta = {
      stats_stale: Boolean(result?.stats_stale),
      stats_rebuilt_at: result?.stats_rebuilt_at ?? null,
      estimated_at: result?.estimated_at ?? null,
      room_count: Number(result?.room_count ?? Object.keys(nextEstimates).length) || 0,
      current_battery: result?.current_battery ?? null,
      map_id: result?.map_id ?? null,
      vacuum_entity_id: result?.vacuum_entity_id ?? null,
    };
  };

  proto.clearRoomEstimates = function () {
    const learning = this._ensureLearningState();
    learning.roomEstimates = {};
    learning.roomEstimateMeta = {
      stats_stale: false,
      stats_rebuilt_at: null,
      estimated_at: null,
      room_count: 0,
      current_battery: null,
      map_id: null,
      vacuum_entity_id: null,
    };
  };

  /**
   * Append one completed-room record for use by reanchor_learning_timeline.
   * @param {{ room_id: number, actual_duration_minutes: number }} entry
   */
  proto.pushCompletedLearningRoom = function (entry) {
    const learning = this._ensureLearningState();
    if (!entry || entry.room_id == null) return;

    const minutes = Number(entry.actual_duration_minutes);
    if (!Number.isFinite(minutes)) return;

    learning.completedRooms.push({
      room_id: entry.room_id,
      actual_duration_minutes: minutes,
    });
  };

  /* =========================================================
     JOB LIFECYCLE HELPERS
     ========================================================= */

  /**
   * Transition into active live-job mode after start_selected_rooms succeeds.
   * RULES: initial live anchor is set to the original estimate.
   */
  proto.beginLearningJob = function () {
    const learning = this._ensureLearningState();

    learning.jobActive = true;
    learning.reanchored = learning.estimate ?? null;
    learning.completedRooms = [];
    learning.nextRoom = null;
    learning.summary = null;
  };

  /**
   * End the live learning job and snapshot a brief summary for post-job UI.
   * RULES: only live-job state is cleared; the estimate is preserved for reference.
   */
  proto.endLearningJob = function (actualOverride = null) {
    const learning = this._ensureLearningState();

    const estimate = learning.estimate;
    const reanchored = learning.reanchored ?? estimate;
    const completed = Array.isArray(learning.completedRooms)
      ? learning.completedRooms
      : [];

    // Authoritative actuals come from the EVENT_JOB_FINISHED payload — they
    // carry the real duration and room_count from the finalized job record.
    // The live `completedRooms` array can be empty on short 1-room runs if
    // the room_finished event arrives before learningJobActive flips true,
    // and `total_minutes` from estimate/reanchored is a *prediction* not the
    // measured outcome. Prefer override values when present.
    const actualMinutes = Number(
      actualOverride?.actual_cleaning_minutes ??
      actualOverride?.duration_minutes
    );
    const actualRoomCount = Number(actualOverride?.room_count);

    const fallbackTotal = Number(
      reanchored?.total_minutes ??
      estimate?.total_minutes ??
      0
    );

    if (estimate || reanchored || completed.length || actualOverride) {
      learning.summary = {
        finished_at: new Date().toISOString(),
        total_minutes: Number.isFinite(actualMinutes) && actualMinutes > 0
          ? actualMinutes
          : (fallbackTotal || 0),
        rooms_completed: Number.isFinite(actualRoomCount) && actualRoomCount > 0
          ? actualRoomCount
          : completed.length,
        predicted_total_minutes: fallbackTotal || null,
        battery_warning: Boolean(reanchored?.battery_warning),

        /*
         * Keep the final resolved payload available for richer
         * post-job rendering later without recomputing.
         */
        final_payload: reanchored ?? estimate ?? null,
      };
    } else {
      learning.summary = null;
    }

    // Clear only live-job state.
    learning.jobActive = false;
    learning.reanchored = null;
    learning.completedRooms = [];
    learning.nextRoom = null;

    /*
     * Preserve estimate so the card can still reference the last
     * known estimate context if needed. A new job / queue change
     * can clear everything explicitly through clearLearningState().
     */
  };

  /* =========================================================
     HIGH-LEVEL FLAGS
     ========================================================= */

  proto.hasLearningEstimate = function () {
    const estimate = this.learningEstimate();
    return Boolean(estimate) && !estimate?.error;
  };

  proto.learningEstimateError = function () {
    return this.learningEstimate()?.error ?? null;
  };

  proto.learningEstimateErrorDetail = function () {
    return this.learningEstimate()?.error_detail ?? null;
  };

  proto.learningStatsStale = function () {
    return Boolean(this.learningEstimate()?.stats_stale);
  };

  proto.learningBatteryWarning = function () {
    // Pick the first source that actually CARRIES the key, not the first non-null source.
    //
    // This was `dashboardJobProgress() ?? learningReanchored() ?? learningEstimate()`, and
    // `??` short-circuits on any non-nullish operand — including an object that simply
    // lacks the key. The backend always emits a job_progress object, and job_progress does
    // NOT carry `battery_warning` (only the estimate / re-anchor payloads do), so the two
    // working branches behind it were unreachable and the warning could never render on
    // any brand, at any battery level, in any run.
    //
    // The same `?? `chain is correct for the siblings around it, because job_progress DOES
    // carry those fields — which is exactly why prepending it here went unnoticed.
    const sources = [
      this.dashboardJobProgress(),
      this.learningReanchored(),
      this.learningEstimate(),
    ];
    const source = sources.find((s) => s && typeof s === "object" && "battery_warning" in s);
    return Boolean(source?.battery_warning);
  };

  /**
   * Return whether the estimate panel should be rendered.
   * RULES: returns false when the estimate has an error field — callers should show a guidance state instead.
   */
  proto.learningCanRenderEstimatePanel = function () {
    const estimate = this.learningEstimate();
    if (!estimate) return false;
    if (estimate.error) return false;
    return true;
  };

  /* =========================================================
     PRE-JOB SUMMARY HELPERS
     ========================================================= */

  proto.learningTotalMinutes = function () {
    const value = Number(
      this.dashboardPlannedJobEstimateTotalMinutes() ??
      this.learningEstimate()?.total_minutes
    );
    return Number.isFinite(value) ? value : null;
  };

  proto.learningJobEtaAt = function () {
    return (
      this.dashboardJobProgress()?.status_summary?.eta_at ??
      this.dashboardPlannedJobEstimate()?.job_eta_at ??
      this.learningEstimate()?.job_eta_at ??
      null
    );
  };

  proto.learningConfidenceBreakpoint = function () {
    return (
      this.dashboardPlannedJobEstimate()?.confidence_breakpoint ??
      this.learningEstimate()?.confidence_breakpoint ??
      null
    );
  };

  proto.learningRoomTimeline = function () {
    const dashboardTimeline = this.dashboardJobProgressTimeline();
    if (dashboardTimeline.length) return dashboardTimeline;

    const plannedTimeline = this.dashboardPlannedJobEstimate()?.room_timeline;
    if (Array.isArray(plannedTimeline) && plannedTimeline.length) {
      return plannedTimeline;
    }

    const source = this.learningReanchored() ?? this.learningEstimate();
    return Array.isArray(source?.room_timeline) ? source.room_timeline : [];
  };

  /* =========================================================
     LIVE JOB HELPERS
     ========================================================= */

  proto.learningRoomsCompletedCount = function () {
    const completedIds = this.dashboardJobProgress()?.completed_room_ids;
    if (Array.isArray(completedIds)) {
      return completedIds.length;
    }

    const source = this.learningReanchored();
    const direct = Number(source?.rooms_completed);
    if (Number.isFinite(direct)) return direct;

    return this._ensureLearningState().completedRooms.length;
  };

  proto.learningRoomsRemainingCount = function () {
    const remainingIds = this.dashboardJobProgress()?.remaining_room_ids;
    if (Array.isArray(remainingIds)) {
      return remainingIds.length;
    }

    const source = this.learningReanchored();
    const direct = Number(source?.rooms_remaining);
    if (Number.isFinite(direct)) return direct;

    const timeline = this.learningRoomTimeline();
    return timeline.filter((entry) => !entry?.completed).length;
  };

  proto.learningAllCompleted = function () {
    const progress = this.dashboardJobProgress();
    if (progress && typeof progress.terminal === "boolean") {
      return progress.terminal;
    }

    const source = this.learningReanchored();
    if (typeof source?.all_completed === "boolean") {
      return source.all_completed;
    }

    const nextRoom = this.learningNextRoom();
    return Boolean(nextRoom && Object.keys(nextRoom).length === 0);
  };

  proto.learningLiveBannerRoom = function () {
    const currentRoomId = this.dashboardJobProgress()?.current_room_id;
    if (currentRoomId != null) {
      const currentEntry = this.learningTimelineEntryForRoom(currentRoomId);
      if (currentEntry) return currentEntry;
    }

    const currentEntry = this.learningRoomTimeline().find(
      (entry) => Boolean(entry?.current)
    );
    if (currentEntry) return currentEntry;

    return this.learningNextRoom();
  };

  /* =========================================================
     ROOM-LEVEL LOOKUPS
     ========================================================= */

  /**
   * Find one room's entry in the latest learning timeline by room_id.
   * @param {number|string} roomId
   * @returns {object|null}
   */
  proto.learningTimelineEntryForRoom = function (roomId) {
    const wanted = String(roomId);
    return this.learningRoomTimeline().find(
      (entry) => String(entry?.room_id) === wanted
    ) ?? null;
  };
}
