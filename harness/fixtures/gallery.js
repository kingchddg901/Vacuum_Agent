/**
 * ============================================================
 * HARNESS FIXTURE: ALL-STATES GALLERIES
 * ============================================================
 *
 * Each gallery is a REAL tab render whose stub `state` (+ learning
 * controller) is shaped to force every colored branch onto one
 * screen at real size — the honest instrument for colorblind
 * validation (distinguishability is relative; states must be
 * co-present and adjacent in real layout, never a swatch strip).
 *
 * Entry shape:
 *   { id, view, label, tokens[], state{}, controller?{}, bundle?{}, clip? }
 *   - tokens : the semantic-color tokens this entry visibly exercises
 *              (the completeness test asserts the registry enum is
 *              covered by the union of these).
 *   - clip   : optional selector to screenshot instead of the whole
 *              card (used by the status-dot strip).
 *
 * Shapes were reverse-engineered from the renderers and verified by
 * screenshot — see harness/README.md.
 *
 * ============================================================
 */

/* =========================================================
   HELPERS
   ========================================================= */

/** A room object with the fields the rooms renderer reads. */
import { FLOOR_TEXTURE_REGISTRY } from "../../src/textures/floor-texture-registry.js";

function room(id, name, extra = {}) {
  return {
    id,
    mapId: "main",
    name,
    order: Number(id),
    enabled: true,
    clean_mode: "vacuum",
    ...extra,
  };
}

/** A learning controller stub: per-room progress snapshots + job percent. */
function controllerFor(snapshots = {}, jobPercent = 50) {
  return {
    getJobProgressPercent: () => jobPercent,
    getRoomProgressPercent: (id) => snapshots[String(id)]?.percent ?? 0,
    getRoomProgressSnapshot: (id) => snapshots[String(id)] ?? null,
  };
}

/* =========================================================
   ROOMS — active job, every queue + confidence state
   ========================================================= */

const ROOMS_ACTIVE = {
  id: "rooms-active",
  view: "rooms",
  label: "Rooms — active job (current / completed / remaining / idle + confidence tiers)",
  // Floor textures need HA-served mask PNGs (absent headless), so suppress
  // them here to keep the colorblind read on the semantic states.
  bundle: { "--evcc-floor-textures-card-enabled": "0" },
  tokens: [
    "--evcc-color-cleaning",
    "--evcc-status-dot-cleaning",
    "--evcc-sem-success", "--evcc-sem-warning", "--evcc-sem-error",
    "--evcc-learning-confidence-high-bg", "--evcc-learning-confidence-high-border", "--evcc-learning-confidence-high-text",
    "--evcc-learning-confidence-medium-bg", "--evcc-learning-confidence-medium-border", "--evcc-learning-confidence-medium-text",
    "--evcc-learning-confidence-low-border", "--evcc-learning-confidence-low-text",
    "--evcc-learning-confidence-neutral-border", "--evcc-learning-confidence-neutral-text",
    "--evcc-estimate-learned-bg", "--evcc-estimate-learned-border", "--evcc-estimate-learned-text",
    "--evcc-estimate-default-bg", "--evcc-estimate-default-border", "--evcc-estimate-default-text",
    "--evcc-confidence-high-bg", "--evcc-confidence-high-border", "--evcc-confidence-high-text",
    "--evcc-confidence-medium-bg", "--evcc-confidence-medium-border", "--evcc-confidence-medium-text",
    "--evcc-confidence-low-bg", "--evcc-confidence-low-border", "--evcc-confidence-low-text",
    // Learning panels (summary / pre-job / live progress / notices) and the
    // room warning note all render in this active-job fixture — verified by
    // screenshot.
    "--evcc-learning-note-text", "--evcc-learning-warning-text",
    "--evcc-learning-panel-bg", "--evcc-learning-panel-border",
    "--evcc-learning-text-muted", "--evcc-learning-text-primary", "--evcc-learning-text-secondary",
  ],
  state: {
    vacuumState: () => "cleaning",
    vacuumStateLabel: () => "Cleaning",
    hasActiveRun: () => true,
    canStartCleaning: () => false,
    startBlockedReason: () => "Job in progress",
    hasStartWarning: () => false,
    enabledRoomCount: () => 4,
    // Suppress the confirmation-flow and contradictory post/pre-job panels the
    // null-object would otherwise read truthy, so the baseline shows ONLY the
    // active-job states we mean to exhibit.
    startRequiresConfirmation: () => false,
    startConfirmation: () => null,
    startPreflight: () => null,
    cancelRunRequiresConfirmation: () => false,
    clearQueueRequiresConfirmation: () => false,
    // Suppress the null-object's truthy default so the zone-picker modal doesn't render
    // over the active-job baseline (the picker is only openable pre-run in real use).
    queueZonePickerOpen: () => false,
    // Likewise suppress the live zone-phase banner — this baseline exhibits a ROOM run, not a
    // zone phase, so the null-object's truthy default must not paint a "Cleaning zone" banner.
    liveZoneStatus: () => null,
    canPauseRun: () => true,
    canResumeRun: () => false,
    hasLearningSummary: () => false,
    learningAllCompleted: () => false,
    learningBatteryWarning: () => false,
    hasIncompleteRunLog: () => false,
    activeJobRooms: () => [
      { jobOrder: 1, id: "1", name: "Kitchen" },
      { jobOrder: 2, id: "2", name: "Living Room" },
      { jobOrder: 3, id: "3", name: "Bedroom" },
    ],
    learningCompletedRooms: () => [{ room_id: "2" }],
    learningRoomTimeline: () => [
      { room_id: "1", current: true, minutes: 14, confidence_breakpoint: { ui_variant: "success" } },
      { room_id: "2", completed: true, minutes: 20, confidence_breakpoint: { ui_variant: "warning" } },
      { room_id: "3", remaining: true, minutes: 9, confidence_breakpoint: { ui_variant: "error" } },
    ],
    roomEstimateForRoom: (id) => {
      const byId = {
        "1": { source: "learned", minutes: 14, confidence_breakpoint: { ui_variant: "success" } },
        "2": { source: "learned", minutes: 20, confidence_breakpoint: { ui_variant: "warning" } },
        "3": { source: "learned", minutes: 9, confidence_breakpoint: { ui_variant: "error" } },
        "4": { source: "default", minutes: 12 },
      };
      const e = byId[String(id)];
      return e ? { ...e, error: null } : null;
    },
    troubleRoomForRoom: (id) =>
      String(id) === "4"
        ? { is_trouble: true, miss_count: 2, run_count: 8, miss_rate: 0.25 }
        : null,
    getRoomsForActiveMap: () => [
      room("1", "Kitchen", { floor_type: "tile", clean_mode: "vacuum_mop", fan_speed: "max", water_level: "high", clean_intensity: "deep", clean_passes: 2, edge_mopping: true }),
      room("2", "Living Room", { floor_type: "carpet", clean_mode: "vacuum", fan_speed: "high" }),
      room("3", "Bedroom", { floor_type: "wood", clean_mode: "vacuum_mop", water_level: "medium" }),
      room("4", "Office", { floor_type: "marble", clean_mode: "vacuum" }),
      room("5", "Bathroom", { enabled: false, floor_type: "tile" }),
    ],
  },
  controller: controllerFor(
    {
      "1": { isCurrent: true, isCompleted: false, percent: 42, elapsedMinutes: 6, remainingMinutes: 8 },
      "2": { isCurrent: false, isCompleted: true, percent: 100 },
      "3": { isCurrent: false, isCompleted: false, percent: 0 },
    },
    42,
  ),
};

/* =========================================================
   LEARNING REVIEW — every job badge variant
   ========================================================= */

const LEARNING_REVIEW = {
  id: "review-badges",
  view: "learning_review",
  label: "Learning Review — excluded / suggested / warning / neutral job badges",
  tokens: ["--evcc-sem-error", "--evcc-sem-warning"],
  state: {
    learningHistorySnapshot: () => ({
      available: true,
      message: "Review runs used for learning and exclude bad history when needed.",
      updated_at: "2026-06-05T10:00:00Z",
      summary: { filtered_job_count: 3, filtered_room_count: 2, filtered_room_profile_count: 2 },
      jobs: [
        {
          // External-origin graduated run: carries a (stale) sanity_passed:false to prove
          // the origin-scoped suppression — it must show the neutral "External" badge and
          // NOT "Sanity Failed" (external is its own flag, not a sanity verdict). Also
          // exercises the Area Cleaned cell.
          job_id: "job_2026-06-05T08-45", started_at: "2026-06-05T08:45:00Z", duration_minutes: 45.5,
          outlier_score: 0.12, status: "completed", status_label: "Completed", origin: "external",
          sanity_passed: false, cleaning_area_m2: 15.2,
          used_for_learning: true, excluded_from_learning: false, exclude_allowed: true,
          is_multi_room: true, room_slugs: ["living_room", "kitchen"],
          primary_room_label: "Living Room", profile_label: "Deep Mop", profile_key: "vacuum_mop_deep",
        },
        {
          // Internal single-room run: sanity_passed:false here DOES show "Sanity Failed"
          // (guard is origin-scoped), and Area Cleaned renders on a single-room run.
          job_id: "job_2026-06-04T18-30", started_at: "2026-06-04T18:30:00Z", duration_minutes: 38.2,
          outlier_score: 0.81, status: "cancelled", status_label: "Cancelled",
          used_for_learning: false, excluded_from_learning: false, exclude_allowed: true,
          exclude_suggested: true, exclude_suggested_reason_label: "Incomplete Run",
          sanity_passed: false, cleaning_area_m2: 2.5, is_single_room: true, room_slugs: ["kitchen"],
          primary_room_label: "Kitchen", profile_label: "Vacuum Quick", profile_key: "vacuum_quick",
        },
        {
          job_id: "job_2026-06-03T09-10", started_at: "2026-06-03T09:10:00Z", duration_minutes: 50.0,
          outlier_score: 0.40, status: "completed", status_label: "Completed",
          used_for_learning: false, excluded_from_learning: true, restore_allowed: true,
          exclude_suggested: true, exclude_suggested_reason_label: "Manual Test",
          mid_job_recharge_observed: true, is_multi_room: true, room_slugs: ["bedroom", "office"],
          primary_room_label: "Bedroom", profile_label: "Deep Mop", profile_key: "vacuum_mop_deep",
        },
      ],
    }),
    learningHistoryFilters: () => ({ room_slug: "", profile_key: "", status: "", used_for_learning: "" }),
    learningHistoryRooms: () => [
      { room_slug: "living_room", room_name: "Living Room" },
      { room_slug: "kitchen", room_name: "Kitchen" },
    ],
    learningHistoryProfiles: () => [
      { profile_key: "vacuum_mop_deep", label: "Deep Mop" },
      { profile_key: "vacuum_quick", label: "Vacuum Quick" },
    ],
    learningHistoryStatusOptions: () => [
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
    learningHistoryUsedOptions: () => [
      { value: "true", label: "Used" },
      { value: "false", label: "Not Used" },
    ],
    learningHistorySortOptions: () => [
      { value: "newest", label: "Newest" },
      { value: "outlier", label: "Outlier" },
    ],
    learningHistorySort: () => "newest",
    learningHistoryExcludeReasonOptions: () => [
      { value: "manual_test", label: "Manual Test" },
      { value: "incomplete", label: "Incomplete Run" },
    ],
    reviewProfileMatcherFields: () => ({
      clean_mode: "vacuum_mop", fan_speed: "high", water_level: "medium",
      clean_intensity: "deep", clean_passes: 2, edge_mopping: true,
    }),
    reviewProfileMatcherMatches: () => [{ profile_key: "vacuum_mop_deep", label: "Deep Mop" }],
    showReviewProfileMatcherWaterLevel: () => true,
    showReviewProfileMatcherEdgeMopping: () => true,
    cleanModeOptions: () => [{ value: "vacuum", label: "Vacuum" }, { value: "vacuum_mop", label: "Vacuum + Mop" }],
    suctionLevelOptions: () => [{ value: "high", label: "High" }, { value: "max", label: "Max" }],
    waterLevelOptions: () => [{ value: "medium", label: "Medium" }, { value: "high", label: "High" }],
    cleanIntensityOptions: () => [{ value: "standard", label: "Standard" }, { value: "deep", label: "Deep" }],
  },
};

/* =========================================================
   MAPPING REVIEW — all six bounds badges
   =========================================================
   Badge colors are registry-backed after the Wave-4 migration
   (src/styles/mapping-review.js): ok→sem-success, likely+warn→
   sem-warning, outlier→sem-error, baseline→sem-info, excluded→
   text-muted. likely/warn intentionally share warning (text-
   distinguished). A CVD bundle overriding --evcc-sem-* recolors
   these too.
   ========================================================= */

function boundsRun(jobId, recordedAt, box, extra = {}) {
  return { job_id: jobId, recorded_at: recordedAt, excluded: false, sample_count: 45, ...box, ...extra };
}

/* =========================================================
   STATUS DOTS — real header dot, one render per state
   =========================================================
   The card shows only one or two dots at a time, so each dot is
   rendered as a real header at real size; the gallery sheet
   juxtaposes them for the side-by-side distinguishability read.
   ========================================================= */

const DOT_STATES = [
  { id: "cleaning", vs: "cleaning", vl: "Cleaning", tokens: ["--evcc-status-dot-cleaning", "--evcc-color-cleaning"] },
  { id: "returning", vs: "returning", vl: "Returning", tokens: ["--evcc-status-dot-returning"] },
  { id: "paused", vs: "paused", vl: "Paused", tokens: ["--evcc-status-dot-paused"] },
  { id: "error", vs: "error", vl: "Error", ds: "error", dl: "Error", tokens: ["--evcc-status-dot-error", "--evcc-color-error"] },
  { id: "docked", vs: "docked", vl: "Docked", ds: "idle", dl: "Idle", tokens: ["--evcc-status-dot-docked", "--evcc-color-docked"] },
  { id: "charging", vs: "docked", vl: "Docked", ds: "charging", dl: "Charging", tokens: ["--evcc-status-dot-charging"] },
  { id: "offline", vs: "unknown", vl: "Offline", ds: "offline", dl: "Offline", tokens: ["--evcc-status-dot-offline"] },
  { id: "unavailable", vs: "unavailable", vl: "Unavailable", ds: "unavailable", dl: "Unavailable", tokens: ["--evcc-status-dot-unavailable"] },
  { id: "idle", vs: "idle", vl: "Idle", tokens: ["--evcc-status-dot-idle", "--evcc-color-idle"] },
];

const STATUS_DOTS = DOT_STATES.map((d) => ({
  id: `dot-${d.id}`,
  view: "rooms",
  label: `Status dot — ${d.vl}`,
  clip: "[data-evcc-header-root]",
  tokens: d.tokens,
  state: {
    vacuumState: () => d.vs,
    vacuumStateLabel: () => d.vl,
    dockStatus: () => d.ds ?? null,
    dockStatusLabel: () => d.dl ?? null,
  },
}));

/* =========================================================
   EXTERNAL JOBS — the "app-started runs" review subtab
   =========================================================
   The Learning Review view has two subtabs; the per-tab shooter
   only captures the default (History). This forces the External
   Jobs subtab (reviewSubtab -> "external") with a pending list so
   the app-started-run review surface gets its own baseline.
   ========================================================= */

const EXTERNAL_JOBS = {
  id: "external-jobs",
  view: "learning_review",
  label: "Learning Review — External Jobs subtab (app-started runs awaiting review)",
  tokens: [],
  state: {
    reviewSubtab: () => "external",
    externalBrand: () => "Eufy",
    externalPendingRuns: () => [
      {
        pending_job_id: "ext_2026-06-06T14-20",
        detection_ts: "2026-06-06T14:20:00Z",
        suggested_room_count: 3,
        segments: [{ area_m2: 18 }, { area_m2: 24 }, { area_m2: 11 }],
      },
      {
        pending_job_id: "ext_2026-06-05T09-05",
        detection_ts: "2026-06-05T09:05:00Z",
        suggested_room_count: 1,
        segments: [{ area_m2: 32 }],
      },
    ],
  },
};

/* =========================================================
   EXTERNAL REVIEW WIZARD — the two-step modal (body-level)
   =========================================================
   The wizard mounts to a body-level modal host (main.js
   _renderModals), NOT renderView — so it is captured via the
   harness `modal` opt (renders renderExternalWizardModal into the
   modal host) and clipped to the modal shell. One shared run's
   data drives both steps: step 1 = confirm room count (v2 re-
   segment: count stepper + split/merge), step 2 = name each room
   + correct settings. An uncertain inactive cut inside rooms 1 & 2
   exercises the "Split here · uncertain" affordance.
   ========================================================= */

const WIZARD_SEGMENTS = [
  { order: 0, boundary_id: 0,  area_m2: 18, time_wall_s: 840,  pass_count: 1, settings: { clean_mode: "vacuum" } },
  { order: 1, boundary_id: 30, area_m2: 24, time_wall_s: 1200, pass_count: 2, settings: { clean_mode: "vacuum_mop", fan_speed: "high", water_level: "high", clean_intensity: "deep" } },
  { order: 2, boundary_id: 66, area_m2: 11, time_wall_s: 540,  pass_count: 1, settings: { clean_mode: "vacuum" } },
];

// Full boundary menu; activeBoundaries (30, 66) are the cuts currently in play.
// The two inactive cuts (12, 66-internal 48) are uncertain — they surface as
// "Split here · uncertain" inside the room whose span contains them.
const WIZARD_CANDIDATES = [
  { id: 12, confident: false },
  { id: 30, confident: true },
  { id: 48, confident: false },
  { id: 66, confident: true },
];

const WIZARD_ROOMS = [
  { room_id: "1", name: "Kitchen" },
  { room_id: "2", name: "Living Room" },
  { room_id: "3", name: "Bedroom" },
  { room_id: "4", name: "Office" },
];

// Step-2 room groups (v2 = one group per segment), each lead carrying a
// shortlist + captured settings so the room panels render fully populated.
const WIZARD_GROUPS = [
  { orders: [0], segments: [WIZARD_SEGMENTS[0]], lead: { order: 0, pass_count: 1, settings: WIZARD_SEGMENTS[0].settings, shortlist: [{ room_id: "1", name: "Kitchen", learned_area_m2: 17 }, { room_id: "4", name: "Office", learned_area_m2: 21 }] } },
  { orders: [1], segments: [WIZARD_SEGMENTS[1]], lead: { order: 1, pass_count: 2, settings: WIZARD_SEGMENTS[1].settings, shortlist: [{ room_id: "2", name: "Living Room", learned_area_m2: 25 }] } },
  { orders: [2], segments: [WIZARD_SEGMENTS[2]], lead: { order: 2, pass_count: 1, settings: WIZARD_SEGMENTS[2].settings, shortlist: [{ room_id: "3", name: "Bedroom", learned_area_m2: 12 }] } },
];

function wizardState(step) {
  const w = {
    pendingJobId: "ext_2026-06-06T14-20",
    mapId: "main",
    step,
    resegmentable: true,
    segments: WIZARD_SEGMENTS,
    candidates: WIZARD_CANDIDATES,
    activeBoundaries: [30, 66],
    splits: {},
    assignments: {
      0: { room_id: "1", edge_mopping: false, override: false, overrides: {} },
      1: { room_id: "2", edge_mopping: true,  override: false, overrides: { clean_mode: "vacuum_mop", water_level: "high" } },
      2: { room_id: "3", edge_mopping: false, override: false, overrides: {} },
    },
    rooms: WIZARD_ROOMS,
    suggestedRoomCount: 3,
    resegmentMeta: null,
    blocked: null,
    busy: false,
    error: null,
  };
  return {
    isExternalWizardOpen: () => true,
    externalWizard: () => w,
    externalWizardGroups: () => WIZARD_GROUPS,
    // Step-2 setting chips read their options from the adapter vocabulary,
    // same accessors the room editor uses.
    suctionLevelOptions: () => [{ value: "standard", label: "Standard" }, { value: "high", label: "High" }, { value: "max", label: "Max" }],
    cleanIntensityOptions: () => [{ value: "standard", label: "Standard" }, { value: "deep", label: "Deep" }],
    waterLevelOptions: () => [{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }],
  };
}

const EXTERNAL_WIZARD_STEP1 = {
  id: "external-wizard-step1",
  view: "learning_review",
  label: "External review wizard — step 1 (confirm room count: stepper + split / merge)",
  tokens: [],
  modal: "renderExternalWizardModal",
  clip: ".evcc-external-wizard-modal",
  state: wizardState(1),
};

const EXTERNAL_WIZARD_STEP2 = {
  id: "external-wizard-step2",
  view: "learning_review",
  label: "External review wizard — step 2 (name each room + correct settings)",
  tokens: [],
  modal: "renderExternalWizardModal",
  clip: ".evcc-external-wizard-modal",
  state: wizardState(2),
};

/* =========================================================
   POPULATED TABS — theme-showcase fixtures
   =========================================================
   The per-tab shooter renders these tabs from the stub null-object,
   which leaves them EMPTY (zeros / "No data") — so a theme preview
   shows the theme recoloring blank panels. These fixtures populate
   the data-bearing accessors with realistic content so the theme
   gallery (and the docs shots) show each tab fully rendered. They are
   deliberately date-math-free so the visual baselines stay
   deterministic (e.g. maintenance omits `reset_at`, which would drive
   a now-relative "Due in N days" line).
   ========================================================= */

const METRICS_OVERVIEW = {
  id: "metrics-overview",
  view: "metrics",
  label: "Metrics — overview (learned profiles, time windows, learning quality)",
  tokens: [],
  state: {
    metricsSnapshot: () => ({
      available: true,
      message: "Usage, learning quality, water, and dock metrics across the learning dataset.",
      updated_at: "2026-06-07T08:30:00Z",
    }),
    metricsActiveTab: () => "learning",
    metricsTabOptions: () => [
      { value: "learning", label: "Learning" },
      { value: "rooms", label: "Rooms" },
      { value: "profiles", label: "Profiles" },
      { value: "water", label: "Water" },
      { value: "dock", label: "Dock" },
      { value: "battery", label: "Battery" },
    ],
    metricsOverview: () => ({
      metrics: {
        job_count: 128,
        learning_used_count: 96,
        excluded_count: 7,
        mid_job_recharge_count: 4,
        wash_cycle_count: 41,
      },
      metric_windows: {
        today: { total_duration_minutes: 78, job_count: 2, learning_used_count: 2, total_water_used_ml: 410, mid_job_recharge_count: 0 },
        last_7_days: { total_duration_minutes: 506, job_count: 11, learning_used_count: 9, total_water_used_ml: 2870, mid_job_recharge_count: 1 },
        last_30_days: { total_duration_minutes: 2184, job_count: 47, learning_used_count: 38, total_water_used_ml: 11540, mid_job_recharge_count: 3 },
      },
    }),
    metricsFilters: () => ({ room_slug: "", profile_key: "", status: "", used_for_learning: "" }),
    metricsFilterRoomOptions: () => [
      { value: "kitchen", label: "Kitchen" },
      { value: "living_room", label: "Living Room" },
      { value: "bedroom", label: "Bedroom" },
      { value: "office", label: "Office" },
    ],
    metricsFilterProfileOptions: () => [
      { value: "vacuum_mop_deep", label: "Deep Mop", subtitle: "vacuum + mop · deep" },
      { value: "vacuum_quick", label: "Vacuum Quick", subtitle: "vacuum · standard" },
    ],
    metricsFilterStatusOptions: () => [
      { value: "completed", label: "Completed" },
      { value: "cancelled", label: "Cancelled" },
    ],
    metricsFilterUsedOptions: () => [
      { value_key: "true", label: "Used" },
      { value_key: "false", label: "Not Used" },
    ],
    // Only `.length` of each array is read → drives the mini-card counts.
    metricsLearningStats: () => ({ exact: new Array(6).fill(0), baselines: new Array(4).fill(0), accuracy: new Array(9).fill(0) }),
    metricsFoundProfiles: () => [
      { profile_key: "vacuum_mop_deep", profile_label: "Deep Mop", profile_subtitle: "Kitchen", room_slug: "kitchen", room_label: "Kitchen", trust_level: "trusted", run_count: 24, learning_run_count: 21, trust_reason_text: "21 of 24 runs within tolerance" },
      { profile_key: "vacuum_quick", profile_label: "Vacuum Quick", profile_subtitle: "Living Room", room_slug: "living_room", room_label: "Living Room", trust_level: "building_trust", run_count: 9, learning_run_count: 5, trust_reason_text: "5 of 9 runs used — needs 3 more" },
      { profile_key: "vacuum_mop_standard", profile_label: "Standard Mop", profile_subtitle: "Bedroom", room_slug: "bedroom", room_label: "Bedroom", trust_level: "trusted", run_count: 17, learning_run_count: 16, trust_reason_text: "16 of 17 runs within tolerance" },
      { profile_key: "vacuum_eco", profile_label: "Eco Vacuum", profile_subtitle: "Office", room_slug: "office", room_label: "Office", trust_level: "low_confidence", run_count: 4, learning_run_count: 2, trust_reason_text: "Only 2 usable runs so far" },
    ],
  },
};

const MAINTENANCE = {
  id: "maintenance",
  view: "maintenance",
  label: "Maintenance — consumables + station (healthy / warning / replace states)",
  tokens: [],
  state: {
    // Everything hangs off this one accessor. `reset_at` is intentionally
    // omitted so the now-relative "Due in N days" projection never fires.
    dashboardUpkeep: () => ({
      attention_summary: "2 items need attention soon",
      updated_at: "2026-06-07T07:30:00Z",
      attention_count: 2,
      highest_priority_status_label: "Replace Soon",
      station_water: 28,
      station_water_label: null,
      model_meta: { name: "Eufy X10 Pro Omni", guide_family_name: "X-Series Omni" },
      maintenance_items: [
        { kind: "maintenance", component: "rolling_brush", entity_id: "sensor.alfred_rolling_brush_life", label: "Rolling Brush", status: "good", remaining_percent: 78, remaining_hours: 234, interval_hours: 300, used_since_reset_hours: 66, guide: { display: { frequency: "every_2_weeks" } } },
        { kind: "maintenance", component: "side_brush", entity_id: "sensor.alfred_side_brush_life", label: "Side Brush", status: "warning", remaining_percent: 18, remaining_hours: 36, interval_hours: 200, used_since_reset_hours: 164, guide: { display: { frequency: "monthly" } } },
        // status:"replace_now" @0% mirrors Chris's actual box (2026-08-07) and is
        // the ONLY state the all-states gallery was missing. It matters beyond
        // colour coverage: "replace_now" is the LONGEST status string in most
        // locales ("Заменить сейчас", "Binnenkort vervangen"), and pairing a long
        // status with a short title is exactly what starved the title box into a
        // one-character-per-line column on his phone. With filter:"good" the
        // fixture could not produce that failure at all.
        { kind: "maintenance", component: "filter", entity_id: "sensor.alfred_filter_life", label: "Dust Filter", status: "replace_now", remaining_percent: 0, remaining_hours: 0, interval_hours: 150, used_since_reset_hours: 150, guide: { display: { frequency: "every_3_months" } } },
        // component was "sensors" (plural) — no such vocab key, so this title fell
        // back to the raw English label and never translated in ANY locale, in a
        // fixture whose job is i18n coverage. His box reports "sensor".
        { kind: "maintenance", component: "sensor", entity_id: "sensor.alfred_sensor_cleaning", label: "Cliff & Wall Sensors", status: "replace_soon", remaining_percent: 9, remaining_hours: 8, interval_hours: 90, used_since_reset_hours: 82, guide: { display: { frequency: "weekly" } } },
      ],
      replacement_items: [
        { kind: "replacement", component: "mop_pads", entity_id: "sensor.alfred_mop_pad_life", label: "Mop Pads", status: "good", remaining_percent: 72, usage_hours: 84, max_life_hours: 300, guide: { display: { frequency: "every_2_months" } } },
        { kind: "replacement", component: "dust_bag", entity_id: "sensor.alfred_dust_bag", label: "Dust Bag", status: "replace_now", remaining_percent: 3, usage_hours: 196, max_life_hours: 200, guide: { display: { frequency: "as_needed" } } },
      ],
    }),
    maintenanceActiveTab: () => "maintenance_items",
    dashboardPlannedWaterEstimate: () => ({ available_clean_tank_ml: 1280 }),
    dashboardAttentionSummary: () => "2 items need attention soon",
    dashboardStatusSummary: () => "Maintenance snapshot up to date",
    activeMaintenanceModalItem: () => null,
  },
};

const ROOM_RULES = {
  id: "room-rules",
  view: "room_rules",
  label: "Room Rules — per-room blocker + modifier rules (entity-driven)",
  tokens: [],
  state: {
    getRoomsForActiveMap: () => [
      { id: "1", mapId: "main", name: "Kitchen", order: 1, enabled: true, clean_mode: "vacuum", rules: [{}, {}] },
      { id: "2", mapId: "main", name: "Living Room", order: 2, enabled: true, clean_mode: "vacuum", rules: [{}] },
      { id: "3", mapId: "main", name: "Bedroom", order: 3, enabled: true, clean_mode: "vacuum", rules: [] },
      { id: "4", mapId: "main", name: "Office", order: 4, enabled: true, clean_mode: "vacuum", rules: [{}, {}, {}] },
    ],
    resolvedRoomRulesRoom: () => ({ id: "1", mapId: "main", name: "Kitchen", order: 1 }),
    // null => render the rule LIST, not the editor (stub null-object reads truthy).
    roomRulesDraft: () => null,
    roomRulesDraftMode: () => null,
    roomRulesSaveError: () => null,
    roomRulesForRoom: (roomId) =>
      String(roomId) === "1"
        ? [
            { id: "rule_door_open", kind: "blocker", label: "Skip when front door is open", entity_id: "binary_sensor.front_door", enabled: true },
            { id: "rule_guest_mode", kind: "modifier", label: "Quiet clean in guest mode", entity_id: "input_boolean.guest_mode", enabled: true, fan_out_room_ids: ["2"] },
          ]
        : [],
    ruleConditionSummary: (rule) =>
      rule.entity_id === "binary_sensor.front_door"
        ? "When binary_sensor.front_door is on"
        : "When input_boolean.guest_mode is on",
    ruleEffectSummary: (rule) =>
      rule.kind === "blocker" ? "Skip this room" : "Fan speed → Quiet, Clean passes → 1",
  },
};

/* =========================================================
   RUN PROFILES — steps editor, unsupported-position break struck through
   =========================================================
   CARD-6 clause (1): a legacy profile already carrying a charge_wait/wait
   at index 0 or the last index has nothing to bracket and will never run.
   isUnsupportedBreakPosition (state/steps-order.js) flags it; the renderer
   (run-profiles.js's _renderRunProfileStepsEditor) shows it struck-through
   with a "will be skipped" note instead of an ordinary editable row. Draft
   carries BOTH a leading charge_wait (struck) and a trailing wait (struck)
   around two normal room_group steps (not struck) — the "honest instrument"
   pattern: unsupported and supported rows co-present for direct contrast,
   not a single state in isolation.
   ========================================================= */

const RUN_PROFILES_UNSUPPORTED_BREAK = {
  id: "run-profiles-unsupported-break",
  view: "rooms",
  label: "Rooms — run profile steps editor, unsupported-position break struck through (CARD-6)",
  tokens: ["--evcc-sem-warning"],
  state: {
    getRoomsForActiveMap: () => [
      room("1", "Kitchen"),
      room("2", "Living Room"),
    ],
    savedRunProfiles: () => [],
    selectedRunProfile: () => null,
    isRunProfileEditorOpen: () => true,
    runProfileEditorMode: () => "edit",
    runProfileDraft: () => ({ name: "Weeknight Deep Clean", expose_as_button: false }),
    isDraftStepsExpanded: () => true,
    runProfileDraftSteps: () => [
      // Leading -- struck through, "will be skipped".
      { type: "charge_wait", target_battery_percent: 80 },
      // Two ordinary, supported room_group steps -- NOT struck, for contrast.
      { type: "room_group", rooms: [{ room_id: 1, clean_mode: "vacuum" }] },
      { type: "room_group", rooms: [{ room_id: 2, clean_mode: "vacuum_mop" }] },
      // Trailing -- struck through, "will be skipped".
      { type: "wait", wait_minutes: 15 },
    ],
    // This fixture exhibits an idle editor, not an active job -- without an explicit
    // false here the null-object's truthy default paints the entire job-control /
    // cancel-confirmation / learning-progress stack over the steps editor (mirrors
    // the same suppression ROOMS_ACTIVE needs, just inverted for the idle case).
    hasActiveRun: () => false,
    canStartCleaning: () => true,
    hasStartWarning: () => false,
    roomEstimateForRoom: () => null,
    troubleRoomForRoom: () => null,
    startMopCarpetWarning: () => null,
    startOrderAdvisory: () => null,
    startRequiresConfirmation: () => false,
    startConfirmation: () => null,
    startPreflight: () => null,
    cancelRunRequiresConfirmation: () => false,
    clearQueueRequiresConfirmation: () => false,
    hasLearningSummary: () => false,
    learningAllCompleted: () => false,
    learningBatteryWarning: () => false,
    hasIncompleteRunLog: () => false,
    // These learning-panel pieces are each independently gated on their OWN accessor
    // (not on hasActiveRun), so the null-object's truthy default still paints the
    // processing toggle, pre-job estimate, live queue banner, and charge/wait banners
    // over the steps editor unless each is suppressed here individually.
    shouldShowLiveQueue: () => false,
    liveChargeStatus: () => null,
    liveWaitStatus: () => null,
    dashboardLearningProcessing: () => null,
    dashboardPlannedJobEstimate: () => null,
    learningEstimate: () => null,
    // Suppress the null-object's truthy default so the saved-zone-step picker modal
    // doesn't render over the steps editor (this fixture isn't exhibiting that flow).
    queueZonePickerOpen: () => false,
    // Likewise suppress the live zone-phase banner -- not relevant to a paused editor draft.
    liveZoneStatus: () => null,
    // OPT IN to the "Add vacuum, then mop" chip. This is the only gallery case that
    // renders the steps editor, so it is the only place that chip can be covered at
    // all -- and the opt-in has to be explicit, because makeStubState now answers this
    // predicate FALSE by default (a predicate must not absorb; see stub-state.js).
    // Production reads it off the adapter's DECLARED clean_mode options, which a flat
    // fixture has none of, so `true` here stands for "this robot declares a mop mode".
    canVacThenMop: () => true,
  },
};

/* =========================================================
   EXPORT
   ========================================================= */

/* =========================================================
   ROOMS — Cyrillic room NAMES (Russian pilot's live data)
   =========================================================
   The user's actual situation: an English UI (no ru catalog ships yet) with
   room names entered in Cyrillic, which flow through as escaped `{name}` vars.
   Reuses the rich active-job fixture so the names hit the queue, the active-job
   list, the room chips, and the learning timeline; one deliberately LONG name
   ("Детская комната") stresses chip width. This is the one REAL-DATA case (vs
   synthetic pseudo-long) — it verifies non-Latin user data renders (font /
   encoding, no tofu) and fits, not just that the catalog can be widened. */
const ROOMS_CYRILLIC = {
  id: "rooms-cyrillic",
  view: "rooms",
  label: "Rooms — Cyrillic room names (Russian pilot data)",
  bundle: ROOMS_ACTIVE.bundle,
  tokens: ROOMS_ACTIVE.tokens,
  state: {
    ...ROOMS_ACTIVE.state,
    activeJobRooms: () => [
      { jobOrder: 1, id: "1", name: "Кухня" },
      { jobOrder: 2, id: "2", name: "Гостиная" },
      { jobOrder: 3, id: "3", name: "Спальня" },
    ],
    getRoomsForActiveMap: () => [
      room("1", "Кухня", { floor_type: "tile", clean_mode: "vacuum_mop", fan_speed: "max", water_level: "high", clean_intensity: "deep", clean_passes: 2, edge_mopping: true }),
      room("2", "Гостиная", { floor_type: "carpet", clean_mode: "vacuum", fan_speed: "high" }),
      room("3", "Спальня", { floor_type: "wood", clean_mode: "vacuum_mop", water_level: "medium" }),
      room("4", "Детская комната", { floor_type: "marble", clean_mode: "vacuum" }),
      room("5", "Кабинет", { enabled: false, floor_type: "tile" }),
    ],
  },
  controller: ROOMS_ACTIVE.controller,
};

/* =========================================================
   ROOMS — OpenDyslexic (accessibility typeface)
   =========================================================
   The SAME fixture as ROOMS_ACTIVE, shot in the other typeface. Deliberately
   not a new scenario: the point is a side-by-side of identical content, so any
   difference in the shot is the FONT and not the data. OpenDyslexic is wider
   and heavier than the default, so this is where chip wrapping, queue-row
   truncation and header fit get to fail visibly.

   Claims no semantic-colour tokens — it is a typography case, not a colour one,
   and gallery-completeness is about colour coverage. */
const ROOMS_OPENDYSLEXIC = {
  id: "rooms-opendyslexic",
  view: "rooms",
  label: "Rooms — OpenDyslexic (accessibility typeface)",
  bundle: ROOMS_ACTIVE.bundle,
  tokens: ROOMS_ACTIVE.tokens,
  state: ROOMS_ACTIVE.state,
  controller: ROOMS_ACTIVE.controller,
  font: "opendyslexic",
};

/* =========================================================
   SETUP -> SYSTEM — the entity-binding table
   ---------------------------------------------------------
   The screen that reports how every role was bound, added in
   2.1.0. It renders a TABLE, which is the layout most likely
   to break under a long-word locale, and its source/reason
   labels are catalog strings that reach the DOM through
   several different paths — so it needs the localized, RTL
   and entity-leak gates the other populated views already
   get.

   ⚠ EVERY chosen_by / reason STRING HERE IS A REAL BACKEND
   VALUE. The first version of this fixture invented two
   (`entry_sweep`, `ambiguous`) and the rendered screen showed
   the raw keys `system.source_entry_sweep` and
   `system.reason_ambiguous` back as user-facing text. All 26
   localized/RTL/escaping assertions PASSED on it — a missing
   catalog key is still plain text with no entity and no
   overflow — so only the baseline screenshot caught it. A
   fixture invented rather than derived agrees with whoever
   wrote it, not with the code.

   The vocabulary is closed and lives in core/capabilities.py:
     chosen_by  BY_OBJECT_ID / BY_TRANSLATION_KEY /
                BY_STATE_CLASS / BY_MAGNITUDE (a contest rung)
                · FROM_DERIVED / FROM_OVERRIDE /
                FROM_DEVICE_SIBLING / FROM_CONFIG_ENTRY_SIBLING
                (where the winner came from) · declared_rescue
     reason     REASON_DISABLED / REASON_ABSENT /
                REASON_REGISTERED_NO_STATE /
                REASON_OVERRIDE_UNRESOLVED
                (`resolved` renders nothing by design)

   Note `ambiguous` is NOT a reason: an undecidable contest
   `continue`s without merging a candidate, so the role reports
   REASON_ABSENT. It is tracked separately in rpt["ambiguous"]
   for the options flow to pre-fill.

   The rows below cover all 9 sources and all 4 renderable
   reasons, so every one of the 13 catalog keys this screen can
   emit is exercised in all 18 locales. A key deleted or
   renamed now fails the gate instead of shipping as an
   identifier.
   ========================================================= */
const SETUP_SYSTEM = {
  id: "setup-system",
  view: "setup",
  label: "Setup → System — entity bindings (resolved / contested / overridden / unresolved)",
  tokens: [],
  state: {
    setupSubtab: () => "system",
    stateOf: (id) => ({
      "sensor.alfred_battery": "82",
      "sensor.alfred_cleaning_area": "0.0",
      "sensor.alfred_mop_life": "94",
      "sensor.living_room_x10_brush_life": "61",
      "sensor.alfred_water_tank": "full",
      "sensor.alfred_side_brush_life": "77",
      "sensor.alfred_filter_life": "35",
    })[id] ?? null,
    entityBindings: () => [
      // --- the four CONTEST rungs, strongest evidence first ---
      {
        role: "cleaning_area",
        entity_id: "sensor.alfred_cleaning_area",
        chosen_by: "state_class",
        reason: "resolved",
        rejected: { "sensor.alfred_total_cleaning_area": "total_increasing" },
        options: ["sensor.alfred_cleaning_area", "sensor.alfred_total_cleaning_area"],
      },
      {
        role: "battery",
        entity_id: "sensor.alfred_battery",
        chosen_by: "translation_key",
        reason: "resolved",
        rejected: { "sensor.alfred_battery_level": "battery_level" },
        options: [],
      },
      {
        role: "water_tank",
        entity_id: "sensor.alfred_water_tank",
        chosen_by: "object_id",
        reason: "resolved",
        rejected: { "sensor.living_room_x10_water_tank": "alfred" },
        options: [],
      },
      {
        role: "filter_life",
        entity_id: "sensor.alfred_filter_life",
        chosen_by: "magnitude",
        reason: "resolved",
        rejected: { "sensor.alfred_filter_life_total": "17975.0" },
        options: [],
      },
      // --- the four ORIGINS a winner can come from ---
      { role: "mop_life", entity_id: "sensor.alfred_mop_life", chosen_by: "derived", reason: "resolved", options: [] },
      {
        role: "side_brush_life",
        entity_id: "sensor.alfred_side_brush_life",
        chosen_by: "device_sibling",
        reason: "resolved",
        options: [],
      },
      {
        role: "brush_life",
        entity_id: "sensor.living_room_x10_brush_life",
        chosen_by: "config_entry_sibling",
        reason: "resolved",
        options: ["sensor.living_room_x10_brush_life", "sensor.alfred_brush_life"],
      },
      {
        role: "rolling_brush_life",
        entity_id: "sensor.living_room_x10_rolling_brush_life",
        chosen_by: "override",
        reason: "resolved",
        overridden: true,
        options: ["sensor.living_room_x10_rolling_brush_life", "sensor.alfred_rolling_brush_life"],
      },
      {
        role: "dust_bin",
        entity_id: "sensor.living_room_x10_dust_bin",
        chosen_by: "declared_rescue",
        reason: "resolved",
        options: [],
      },
      // --- the four RENDERABLE reasons (`resolved` shows nothing) ---
      {
        role: "sensor_dirty",
        entity_id: "sensor.alfred_sensor_dirty",
        chosen_by: "derived",
        reason: "disabled",
        options: [],
      },
      {
        role: "detergent",
        entity_id: null,
        chosen_by: "derived",
        reason: "absent",
        rejected: {
          "sensor.alfred_detergent": "competing",
          "sensor.living_room_x10_detergent": "competing",
        },
        options: ["sensor.alfred_detergent", "sensor.living_room_x10_detergent"],
      },
      {
        role: "dock_water",
        entity_id: "sensor.alfred_dock_water",
        chosen_by: "device_sibling",
        reason: "registered_no_state",
        options: [],
      },
      {
        role: "mop_pad",
        entity_id: "sensor.alfred_mop_pad",
        chosen_by: "derived",
        reason: "override_unresolved",
        options: ["sensor.alfred_mop_pad", "sensor.living_room_x10_mop_pad"],
      },
    ],
  },
};

/* =========================================================
   FLOOR MATERIALS — every registry material, textures ON
   ========================================================= */

/**
 * DERIVED FROM THE REGISTRY, never a hand-listed seven.
 *
 * The card's own editor preview (renderers/theme-preview.js
 * _renderThemePreviewFloorTextures) DOES hand-list them, and that list is only
 * reachable when a user has focused the Floor Textures token group in the editor
 * — so an eighth material would show up in the token groups and in no preview
 * anywhere. This board is whatever the registry holds, and [FLOOR-1] proves each
 * entry actually RENDERS rather than merely being declared.
 */
const FLOOR_MATERIALS = Object.keys(FLOOR_TEXTURE_REGISTRY).filter((k) => k !== "default");

const materialLabel = (key) =>
  key.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

const FLOOR_MATERIALS_GALLERY = {
  id: "floor-materials",
  view: "rooms",
  label: "Floor materials — every registry material with its texture composited",
  // Deliberately NO `--evcc-floor-textures-card-enabled: 0`, unlike the three rooms
  // galleries: this board exists to show the materials. force_floor_texture keeps it
  // rendering even for a theme that turns card textures off, on the same grounds the
  // shipped preview card gives — a preview must preview.
  tokens: [],
  // Clip to the room grid. Unclipped this renders the whole rooms view -- queue,
  // live progress, estimates -- and the materials end up buried mid-page, which is
  // the exact complaint this board exists to answer.
  clip: ".evcc-room-grid",
  state: {
    // Inherit the active-job suppressors (queueZonePickerOpen: false and the rest);
    // a bare state lets the stub null-object read every modal as OPEN, which put an
    // "Add a zone step" dialog over the first render of this board.
    ...ROOMS_ACTIVE.state,
    getRoomsForActiveMap: () =>
      FLOOR_MATERIALS.map((key, i) =>
        room(String(i + 1), materialLabel(key), {
          floor_type: key,
          force_floor_texture: true,
          clean_mode: "vacuum_mop",
        })),
    // Neutralise the per-room job noise the inherited state carries: it is keyed to
    // rooms 1-5 and would stamp estimates, a trouble badge and progress chips across
    // materials that mean nothing here. The subject is the MATERIAL.
    roomEstimateForRoom: () => null,
    troubleRoomForRoom: () => null,
    learningCompletedRooms: () => [],
    hasActiveRun: () => false,
  },
};

/* =========================================================
   ROOMS — "This run's settings" (the GLOBAL Custom panel)
   =========================================================
   The surface a device in GLOBAL mode gets: `customized_cleaning` OFF means the
   per-room store is inert and these four axes are what the next run reads. Nothing
   else in the harness renders it -- every other rooms fixture omits
   `global_settings_mode`, which `globalSettingsMode()` answers as null, and the panel
   returns "" for anything but "off". So the panel shipped across three commits with
   ZERO pixels pinned anywhere: the visual gate reported clean because it could not see
   its subject, not because nothing moved.

   DERIVED FROM THE PRODUCER, not invented: the four axes, their option words and their
   defaults are `GLOBAL_SETTINGS` in adapters/dreame/vocabulary.py, and the outline shape
   is what planning/run_plan.py:project_run_phases returns ({index, label, phase_type,
   configurable}). A fixture spelled from the renderer instead would agree with the
   renderer and with nothing else.

   Two things it exists to hold, both of which look identical to "fine" when broken:
     * SUCTION IS SEEDED `turbo`, NOT ITS `standard` DEFAULT -- the device's `current`
       value, per the ruling that a draft must not send defaults blindly. Seeded from
       `default` the select reads "Standard" and the shot still looks perfectly
       reasonable; only a baseline knows which word was there. It renders as "Turbo",
       not the adapter's own "Max": a key in ZONE_SETTING_FIELDS is localized through
       `vocab.fan_speed.<value>` and the adapter label is only the unmapped fallback.
       Measured, not assumed -- the first draft of this note said "Max".
     * STAGE 2 IS A charge_wait, SO IT DRAWS NO BLOCK AND STAGE 3 IS STILL CALLED
       "Stage 3". The job's current_phase_index counts the wait, so renumbering around
       it would land every later override one stage off -- and a renumbered panel is a
       tidy-looking panel.

   Clipped to the panel for the same reason the floor board is: unclipped, it is a few
   hundred pixels of a very tall rooms view, and the gate's budget is an ABSOLUTE 60
   pixels over the whole image.

   Claims no semantic-colour tokens: the panel is drawn entirely in --evcc-text-*, so it
   is a layout/content case and gallery-completeness is about colour coverage. */
const GLOBAL_SETTINGS_SPEC = [
  { key: "mode", label: "Mode", default: "vacuum", current: "vacuum_then_mop",
    options: [
      { value: "vacuum", label: "Vacuum" },
      { value: "mop", label: "Mop" },
      { value: "vacuum_mop", label: "Vacuum & Mop" },
      { value: "vacuum_then_mop", label: "Vacuum, then mop" },
    ] },
  { key: "suction", label: "Suction", default: "standard", current: "turbo",
    options: [
      { value: "quiet", label: "Quiet" },
      { value: "standard", label: "Standard" },
      { value: "strong", label: "Intense" },
      { value: "turbo", label: "Max" },
    ] },
  { key: "route", label: "Route", default: "standard", current: null,
    options: [
      { value: "quick", label: "Quick" },
      { value: "standard", label: "Standard" },
      { value: "intensive", label: "Intensive" },
      { value: "deep", label: "Deep" },
    ] },
  { key: "water", label: "Water", default: "moist", current: "wet",
    options: [
      { value: "slightly_dry", label: "Slightly Dry" },
      { value: "moist", label: "Moist" },
      { value: "wet", label: "Wet" },
    ] },
];

/* index 1 is the charge_wait: it keeps its place in the list and loses its block. */
const GLOBAL_SETTINGS_PHASES = [
  { index: 0, label: "Kitchen, Living Room", phase_type: "cleaning", configurable: true },
  { index: 1, label: "", phase_type: "charge_wait", configurable: false },
  { index: 2, label: "Bedroom", phase_type: "cleaning", configurable: true },
];

const ROOMS_GLOBAL_SETTINGS = {
  id: "rooms-global-settings",
  view: "rooms",
  label: "Rooms — \u201CThis run\u2019s settings\u201D: the global Custom panel, with a per-stage override",
  bundle: ROOMS_ACTIVE.bundle,
  tokens: [],
  clip: ".evcc-global-settings",
  state: {
    // Inherit the modal/confirmation suppressors: a bare state lets the stub null-object
    // read every dialog as OPEN, which is what put a zone picker over the floor board.
    ...ROOMS_ACTIVE.state,
    // A PRE-RUN surface. The panel renders either way, but global settings are chosen
    // before a start, and the inherited active-job state would paint a live timeline
    // above a panel describing the run that has not begun.
    hasActiveRun: () => false,
    canStartCleaning: () => true,
    startBlockedReason: () => null,
    learningRoomTimeline: () => [],
    learningCompletedRooms: () => [],
    activeJobRooms: () => [],
    canPauseRun: () => false,
    globalSettings: () => GLOBAL_SETTINGS_SPEC,
    globalSettingsMode: () => "off",
    globalSettingsPhases: () => GLOBAL_SETTINGS_PHASES,
    // No draft has been touched, so every read falls through to the seed the renderer
    // computed -- which is the whole point of the suction row reading "Max".
    globalSettingValue: (_key, dflt) => dflt,
    globalPhaseSettingValue: (_idx, _key, dflt) => dflt,
    syncGlobalPhaseDraft: () => {},
  },
  controller: ROOMS_ACTIVE.controller,
};

export const GALLERY = [
  FLOOR_MATERIALS_GALLERY,
  ROOMS_ACTIVE,
  SETUP_SYSTEM,
  ROOMS_OPENDYSLEXIC,
  ROOMS_CYRILLIC,
  ROOMS_GLOBAL_SETTINGS,
  LEARNING_REVIEW,
  EXTERNAL_JOBS,
  EXTERNAL_WIZARD_STEP1,
  EXTERNAL_WIZARD_STEP2,
  METRICS_OVERVIEW,
  MAINTENANCE,
  ROOM_RULES,
  RUN_PROFILES_UNSUPPORTED_BREAK,
  ...STATUS_DOTS,
];
