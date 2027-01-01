// Regression test — issue #84, reported against 2.8.0 by a Dreame L10 S Ultra Gen2 owner:
// *"it ignores the settings set in the 'This run's settings', and does whatever the settings
// (or last settings) on the Dreame App ... regardless of what is set in Vacuum Agent."*
//
// THE PANEL RENDERED A CONTROL IT NEVER SENT. `renderers/rooms.js` draws the global Custom
// panel, `bindings/rooms.js` records each pick into card state and its own comment states the
// contract — *"it rides start_selected_rooms.global_settings at start"* — and
// `state/map.js` builds the payload in `globalSettingsPayload` /
// `globalSettingsByPhasePayload`. Both builders had exactly ONE consumer:
// `cards/dashboard-card.js`, a different surface. The panel's own start flow
// (`actions/rooms.js` startCleaning) assembled `startRequest` from a fixed field list and
// never read either builder, and `actions/run-profiles.js` startRunProfile destructured
// `{vacuum_entity_id, map_id, profile_id}` and dropped anything else — the card→service
// three-layer plumbing trap, both copies.
//
// WHY IT FAILED SILENTLY, which is the part worth keeping. The backend opens with
// `if not gs or not settings: return False`, so a payload with no `global_settings` is a
// NO-OP, not an error. `_apply_run_global_settings` writes the axes and then READS THEM BACK,
// refusing to clean with values the device quietly declined — but nothing was ever written,
// so there was nothing to read back and nothing to refuse. The run started, the robot used
// whatever the vendor app last set, and the learning layer recorded the settings the card
// INTENDED. A dropped field and a device that declined the write are indistinguishable from
// both ends; only the payload says which.
//
// Run: node --test src/actions/start-run-global-settings.test.mjs
//
// Coverage (SRG = Start Run Globals):
//   [SRG-1] a room start carries global_settings when the panel holds picks
//   [SRG-2] a room start carries global_settings_by_phase for per-stage overrides
//   [SRG-3] both keys are OMITTED, not sent empty, when the panel holds nothing —
//           the device is then left with what it has, which is the documented no-op
//   [SRG-4] a STEPPED-PROFILE start carries them too (the second dropped copy)
//   [SRG-5] the profile wrapper still sends its own three fields (the restructure
//           that added globals must not drop what was already there)

import { test } from "node:test";
import assert from "node:assert/strict";

import { makeActions, envelope } from "./_test-host.mjs";

const PICKS = { mode: "vacuum_then_mop", suction: "standard", water: "moist" };
const BY_PHASE = { 1: { mode: "mop", water: "wet" } };

function makeCard({ globals = {}, byPhase = {} } = {}) {
  const hassCalls = [];
  const card = makeActions({
    hass: {
      callService: async (domain, service, data, target, notifyOnError, returnResponse) => {
        hassCalls.push({ domain, service, data, returnResponse });
        if (service === "get_start_status") return envelope({ blocked: false, reason: "ready" });
        if (service === "start_selected_rooms") return envelope({ started: true });
        if (service === "start_run_profile") return envelope({ ok: true });
        return undefined;
      },
    },
  });

  card.state = {
    vacuumEntityId: () => "vacuum.robin",
    activeMapId: () => "1",
    batteryLevel: () => 80,
    strictOrder: () => false,
    resetLiveTrail: () => {},
    setStartStatus: () => {},
    clearCancelRunConfirmation: () => {},
    setStartConfirmation: () => {},
    clearStartConfirmation: () => {},
    setLearningEstimate: () => {},
    setLearningReanchored: () => {},
    setLearningCompletedRooms: () => {},
    setLearningNextRoom: () => {},
    setLearningJobActive: () => {},
    beginLearningJob: () => {},
    learningReanchored: () => null,
    // The two builders under test. The REAL ones (state/map.js) already return {} unless
    // `globalSettingsMode() === "off"`, which is the same predicate the panel renders on —
    // so an empty object here is exactly what a device in per-room mode produces, and the
    // caller must not invent a key from it.
    globalSettingsPayload: () => ({ ...globals }),
    globalSettingsByPhasePayload: () => ({ ...byPhase }),
  };
  card.runLearningEstimate = async () => null;

  return { card, hassCalls };
}

const startOf = (calls, service) => calls.find((c) => c.service === service)?.data;

test("[SRG-1] a room start carries the panel's global settings", async () => {
  const { card, hassCalls } = makeCard({ globals: PICKS });
  await card.startCleaning();

  const data = startOf(hassCalls, "start_selected_rooms");
  assert.ok(data, "start_selected_rooms was never called");
  assert.deepEqual(
    data.global_settings,
    PICKS,
    "the panel's picks never reached the service — this is #84: the control renders, the " +
      "pick lands in card state, and the run goes out with no global_settings at all, so the " +
      "backend no-ops and the robot keeps the vendor app's last mode",
  );
});

test("[SRG-2] a room start carries the per-stage overrides", async () => {
  const { card, hassCalls } = makeCard({ globals: PICKS, byPhase: BY_PHASE });
  await card.startCleaning();

  const data = startOf(hassCalls, "start_selected_rooms");
  assert.deepEqual(data.global_settings_by_phase, BY_PHASE);
  assert.deepEqual(data.global_settings, PICKS, "the base must still ride alongside the overrides");
});

test("[SRG-3] nothing picked sends NO key, rather than an empty one", async () => {
  const { card, hassCalls } = makeCard();
  await card.startCleaning();

  const data = startOf(hassCalls, "start_selected_rooms");
  assert.ok(!("global_settings" in data), "an empty global_settings is not the same as absent");
  assert.ok(!("global_settings_by_phase" in data), "an empty by-phase map must be omitted too");
  assert.equal(data.vacuum_entity_id, "vacuum.robin");
});

test("[SRG-4] a stepped-profile start carries them too", async () => {
  const { card, hassCalls } = makeCard({ globals: PICKS, byPhase: BY_PHASE });
  await card.startRunProfile({
    vacuum_entity_id: "vacuum.robin",
    map_id: "1",
    profile_id: "p-vac-then-mop",
  });

  const data = startOf(hassCalls, "start_run_profile");
  assert.ok(data, "start_run_profile was never called");
  assert.deepEqual(
    data.global_settings,
    PICKS,
    "the profile wrapper destructured a fixed field list, so anything not in it was dropped " +
      "on the floor — the same gap as the room path, in the one path that runs a multi-leg " +
      "profile's stages",
  );
  assert.deepEqual(data.global_settings_by_phase, BY_PHASE);
});

test("[SRG-5] the profile wrapper still sends its own three fields", async () => {
  const { card, hassCalls } = makeCard({ globals: PICKS });
  await card.startRunProfile({
    vacuum_entity_id: "vacuum.robin",
    map_id: "7",
    profile_id: "p-1",
  });

  const data = startOf(hassCalls, "start_run_profile");
  assert.equal(data.vacuum_entity_id, "vacuum.robin");
  assert.equal(data.map_id, "7");
  assert.equal(data.profile_id, "p-1");
});
