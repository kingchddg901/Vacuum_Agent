// All side-effecting actions for the Rooms view: toggle, start, clear, save fields, and ordering.

import {
  DOMAIN,
  SERVICE_GET_START_STATUS,
  SERVICE_START_SELECTED_ROOMS,
  SERVICE_CLEAR_QUEUE,
  SERVICE_UPDATE_ROOM_FIELDS,
  SERVICE_ADD_QUEUE_BREAK,
  SERVICE_ADD_QUEUE_ZONE,
  SERVICE_CLEAR_QUEUE_BREAKS,
  SERVICE_REMOVE_QUEUE_BREAK,
  SERVICE_SET_QUEUE_BREAKS,
} from "../constants.js";
import { normalizeHex } from "../cards/map-room-color.js";

export function applyRoomsActions(proto) {
  /**
   * Toggle one room's switch entity on or off.
   * @param {string} mapId
   * @param {number} roomId
   * @param {boolean} currentEnabled - current state; toggled to its opposite
   */
  proto.toggleRoomEnabled = async function (mapId, roomId, currentEnabled, opts = {}) {
    // Composer lock: while a job runs, its queue is FROZEN (the record + live view read the
    // active_job clone). Ignore room toggles from ANY vector (room card, map tap, bulk select)
    // so re-queuing can't mutate the live selection mid-run — compose only when idle. This is the
    // single chokepoint every toggle path funnels through. `opts.force` lets a legitimate POST-run
    // action (retryMissedRooms, offered by the incomplete-run banner) re-select rooms even in the
    // poll-skew window where the vacuum entity still reads cleaning after the job is terminal.
    if (!opts.force && this.state?.hasActiveRun?.()) return;
    // Hand-editing the room selection diverges from any applied stepped profile, so a
    // subsequent Start runs the FLAT selection, not the profile's steps.
    this.state.clearAppliedRunProfile?.();
    const switchEntityId = this.state.findRoomSwitchEntityId(mapId, roomId);

    if (!switchEntityId) {
      console.warn(
        `[eufy-vacuum-command-center] Switch entity not found for room ${roomId} on map ${mapId}. ` +
          `Check that eufy_vacuum switch entities are loaded in HA. ` +
          `Available switches:`,
        this.state._findRoomSwitchEntities().map((s) => s.entityId),
      );
      return;
    }

    await this.callHA(currentEnabled ? "turn_off" : "turn_on", switchEntityId);
  };

  /**
   * Execute the full start flow: confirm start status, call start_selected_rooms,
   * run learning estimate, and enter active job mode.
   * RULES:
   * - run_learning_estimate is called after start succeeds
   * - start_selected_rooms uses returnResponse=true (job_control.py registers it
   *   supports_response=True — CARD-1/FE-ERR-1) so a refusal at the ACTUAL
   *   dispatch is distinguishable from a genuine start, not just the earlier
   *   get_start_status pre-check.
   * @param {object} [options]
   * @param {boolean} [options.confirmReducedRun]
   * @param {string}  [options.confirmToken]
   * @returns {Promise<object>} start response or blocking status
   */
  proto.startCleaning = async function (options = {}) {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId) return;

    const payload = {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
    };

    // ------------------------------------------------------
    // anchor: BNB9BKM3
    // 1) Confirm start status against backend truth
    // ------------------------------------------------------
    const startStatusResult = await this.callService(
      DOMAIN,
      SERVICE_GET_START_STATUS,
      payload,
      true,
    );

    const startStatus = startStatusResult?.response ?? startStatusResult;
    if (startStatus) {
      this.state.setStartStatus(startStatus);
    }

    if (startStatus?.blocked) {
      this.state.clearStartConfirmation();
      return startStatus;
    }

    // ------------------------------------------------------
    // anchor: BNAXGMHJ
    // 2) Start selected rooms
    // ------------------------------------------------------
    const startRequest = {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
    };

    if (options.confirmReducedRun) {
      startRequest.confirm_reduced_run = true;
    }

    if (options.confirmToken) {
      startRequest.confirm_token = options.confirmToken;
    }

    // Opt-in strict room order (per-run): clean one room at a time in the queue
    // order on brands that otherwise path-optimize. No-op for order-honoring
    // brands (the backend gates it on honors_clean_order). Off by default.
    if (this.state.strictOrder?.()) {
      startRequest.strict_order = true;
    }

    // "This run's settings" -- the global Custom panel's picks (bindings/rooms.js:
    // `global-native-setting` / `global-phase-setting-<n>`). THE PANEL IS THE ONLY SURFACE
    // THAT RENDERS THAT PANEL AND IT WAS THE ONE SURFACE THAT NEVER SENT IT. The picks
    // landed in card state, this payload was assembled from a fixed field list without
    // them, and `dashboard-card.js` -- a different surface -- was the only consumer of
    // `globalSettingsPayload`. The backend then took `if not gs or not settings: return
    // False` and no-opped, so the device kept whatever the vendor app last set; and because
    // nothing was written, the read-back that exists to REFUSE a run whose settings did not
    // take had nothing to compare, so the run started in the vendor's mode instead of
    // failing visibly. Reported against 2.8.0 on issue #84.
    //
    // EMPTY unless the device is in global mode (`globalSettingsMode() === "off"`) -- the
    // same predicate the panel renders on -- so the key is omitted rather than carrying
    // values the backend would no-op on.
    const globals = this.state.globalSettingsPayload?.() ?? {};
    if (Object.keys(globals).length) {
      startRequest.global_settings = globals;
    }
    // Only the stages that DIFFER from the base; the backend inherits the rest.
    const globalsByPhase = this.state.globalSettingsByPhasePayload?.() ?? {};
    if (Object.keys(globalsByPhase).length) {
      startRequest.global_settings_by_phase = globalsByPhase;
    }

    // Fresh trace for this clean (state.resetLiveTrail) — a whole multi-room run is ONE trace;
    // mid-clean docks (recharge / strict-order return) don't call this, so they never split it.
    this.state.resetLiveTrail?.();
    const startResult = await this.callService(
      DOMAIN,
      SERVICE_START_SELECTED_ROOMS,
      startRequest,
      true,
    );

    const startResponse = startResult?.response ?? startResult ?? {};

    if (
      startResponse?.started === false &&
      startResponse?.reason === "confirmation_required"
    ) {
      this.state.setStartConfirmation(
        startResponse?.preflight ?? startStatus?.preflight ?? startStatus ?? null,
        startResponse?.confirm_token ?? null,
      );
      return startResponse;
    }

    if (startResponse?.started === false) {
      this.state.clearStartConfirmation();
      // The toast is NOT fired here any more. core.js's callService inspection
      // now covers {started:false} as well as {success:false} (MZ-2), so
      // toasting again would double it. What stays here is the state cleanup,
      // which is this call site's own business — confirmation_required is
      // handled above and never reaches this branch.
      return startResponse;
    }

    this.state.clearStartConfirmation();
    this.state.clearCancelRunConfirmation();

    // ------------------------------------------------------
    // anchor: BNYCFWAT
    // 3) Run learning estimate and store the full payload
    // ------------------------------------------------------
    const estimate = await this.runLearningEstimate({
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
      current_battery: this.state.batteryLevel(),
    });

    this.state.setLearningEstimate(estimate ?? null);

    // Reset any stale live-job fields before a new run starts.
    this.state.setLearningReanchored(null);
    this.state.setLearningCompletedRooms([]);
    this.state.setLearningNextRoom(null);
    this.state.setLearningJobActive(false);

    // ------------------------------------------------------
    // anchor: BN7WZN6Q
    // 4) Enter active learning-job mode
    // ------------------------------------------------------
    this.state.beginLearningJob();

    // Resolve the first banner state immediately from the
    // initial anchor when an estimate exists.
    if (this.state.learningReanchored()) {
      const nextRoom = await this.getNextLearningRoom({
        reanchored_estimate: this.state.learningReanchored(),
      });

      this.state.setLearningNextRoom(
        nextRoom && Object.keys(nextRoom).length ? nextRoom : {},
      );
    }

    return startResponse ?? { started: true };
  };

  /**
   * Enable only the missed rooms and disable all others so the user can start a retry.
   * Does not start the job — leaves that to the user via the normal start button.
   * @param {number[]} missedRoomIds - from the incomplete run log
   * @param {string} [recordedMapId] - the map_id the incomplete-run log was recorded
   *        against. Optional for legacy logs / direct callers without one.
   */
  proto.retryMissedRooms = async function (missedRoomIds, recordedMapId) {
    if (!Array.isArray(missedRoomIds) || missedRoomIds.length === 0) return;

    // CARD-5 (#16:A4-STATE-4 card half): the incomplete-run log's own map_id is
    // the ONLY reliable signal for which physical rooms these ids name -- the
    // user may have switched maps between the incomplete run and clicking
    // retry, and small per-map integer ids collide across maps. recordedMapId
    // is optional (legacy logs / direct callers without one) -- omitting it
    // trusts the active map, matching pre-fix behavior; providing one that
    // DISAGREES with the active map refuses outright rather than silently
    // retargeting a different physical room.
    if (recordedMapId != null && String(recordedMapId) !== String(this.state.activeMapId())) {
      this.showServiceRefusalToast?.("map_mismatch");
      return { queued: false, reason: "map_mismatch" };
    }

    const rooms = this.state.getRoomsForActiveMap();
    const missedSet = new Set(missedRoomIds.map(String));

    // force: this is a POST-run recovery (the run finished incomplete), not mid-run composing — it
    // must bypass the composer lock. Also RETURN the promise so the caller sees success, not
    // undefined (the binding treated undefined as failure and always showed an error toast).
    return await Promise.all(
      rooms.map((r) => {
        const isMissed = missedSet.has(String(r.id));
        if (isMissed && !r.enabled) {
          return this.toggleRoomEnabled(r.mapId, r.id, false, { force: true }); // enable
        }
        if (!isMissed && r.enabled) {
          return this.toggleRoomEnabled(r.mapId, r.id, true, { force: true });  // disable
        }
        return Promise.resolve();
      })
    );
  };

  /** Disable all enabled rooms and call clear_queue on the backend. */
  proto.clearQueue = async function () {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId) return;

    const rooms = this.state.getRoomsForActiveMap();
    await Promise.all(
      rooms
        .filter((r) => r.enabled)
        .map((r) => this.toggleRoomEnabled(r.mapId, r.id, true)),
    );

    await this.callService(DOMAIN, SERVICE_CLEAR_QUEUE, {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
    });

    this.state.clearStartConfirmation();
    this.state.clearCancelRunConfirmation();

    // Queue invalidation should clear queue-derived learning
    // state while preserving queue-independent helper chips.
    this.state.clearLearningJobContext();
  };

  /**
   * Add a charge/wait break to the live queue, turning it into a stepped run.
   * Defaults to a mid-queue slot (the backend clamps to an interior position);
   * charge defaults to 90%, wait to 20 min. Same pattern any future step type
   * (empty_dust, zone) will reuse — just another break_type.
   */
  proto.addQueueBreak = async function (breakType, opts = {}) {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId) return;
    const enabledCount = this.state.enabledRoomCount?.() ?? 0;
    const data = {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
      break_type: breakType,
      after_index: opts.afterIndex ?? Math.max(1, Math.floor(enabledCount / 2)),
    };
    if (breakType === "charge_wait") {
      data.target_battery_percent = opts.targetBatteryPercent ?? 90;
    } else {
      data.wait_minutes = opts.waitMinutes ?? 20;
    }
    await this.callService(DOMAIN, SERVICE_ADD_QUEUE_BREAK, data);
  };

  /**
   * Insert a zone step — clean the named saved zones together in one phase, at a
   * default mid-queue slot (backend clamps to an interior position). The same
   * inserted-step path as a break, so it reorders/removes through the P3b machinery.
   */
  proto.addQueueZone = async function (zoneIds, opts = {}) {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId) return;
    const ids = (Array.isArray(zoneIds) ? zoneIds : []).map(String).filter(Boolean);
    if (!ids.length) return;
    const enabledCount = this.state.enabledRoomCount?.() ?? 0;
    await this.callService(DOMAIN, SERVICE_ADD_QUEUE_ZONE, {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
      after_index: opts.afterIndex ?? Math.max(1, Math.floor(enabledCount / 2)),
      zone_ids: ids,
    });
  };

  /** Remove all queue breaks — the queue drops back to a flat clean. */
  proto.clearQueueBreaks = async function () {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId) return;
    await this.callService(DOMAIN, SERVICE_CLEAR_QUEUE_BREAKS, {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
    });
  };

  /** Remove a single break by its index in the ordered break list. */
  proto.removeQueueBreak = async function (index) {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId) return;
    await this.callService(DOMAIN, SERVICE_REMOVE_QUEUE_BREAK, {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
      index,
    });
  };

  /**
   * Replace ALL queue breaks in one call — the primitive behind reordering (from the
   * steps order adapter's persist) and param-edit. `breaks` is the full desired list of
   * {after_index, break_type, target_battery_percent?|wait_minutes?}; the backend clamps
   * and re-sorts.
   */
  proto.persistQueueBreaks = async function (breaks) {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId) return;
    await this.callService(DOMAIN, SERVICE_SET_QUEUE_BREAKS, {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
      breaks: Array.isArray(breaks) ? breaks : [],
    });
  };

  /**
   * Edit one break's value (charge % or wait minutes). The queue is wholesale, so read the
   * current breaks off the snapshot, swap the one field, and resend the full list.
   */
  proto.updateQueueBreakParam = async function (breakIndex, { targetBatteryPercent, waitMinutes } = {}) {
    const current = this.state.dashboardSnapshot?.()?.queue_steps?.breaks;
    if (!Array.isArray(current)) return;
    const breaks = current.map((entry, i) => {
      const step = entry?.step || {};
      const out = {
        after_index: entry?.after_index,
        break_type: step.type,
      };
      if (step.type === "charge_wait") {
        out.target_battery_percent =
          i === breakIndex && targetBatteryPercent != null
            ? targetBatteryPercent
            : step.target_battery_percent;
      } else if (step.type === "wait") {
        out.wait_minutes =
          i === breakIndex && waitMinutes != null ? waitMinutes : step.wait_minutes;
      } else if (step.type === "zone") {
        // A zone has no editable value here, but its ids must survive a wholesale resend
        // (editing a DIFFERENT break rebuilds the full list) or the backend drops the zone.
        out.zone_ids = step.zone_ids;
      }
      return out;
    });
    await this.persistQueueBreaks(breaks);
  };

  /** Enable all rooms that are currently disabled. */
  proto.selectAllRooms = async function () {
    const rooms = this.state.getRoomsForActiveMap();
    await Promise.all(
      rooms
        .filter((r) => !r.enabled)
        .map((r) => this.toggleRoomEnabled(r.mapId, r.id, false)),
    );
  };

  /**
   * Force a fresh room-estimate pull.
   * WHY: an explicit save is a strong user action; chips must not show stale data after it.
   */
  proto.refreshRoomLearningEstimates = async function (options = {}) {
  const vacuumEntityId = options.vacuum_entity_id ?? this.state.vacuumEntityId();
  const mapId = options.map_id ?? this.state.activeMapId();
  if (!vacuumEntityId || !mapId) return null;

  const result = await this.callService(
    DOMAIN,
    "get_room_learning_estimates",
    {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
    },
    true,
  );

  const response = result?.response ?? result ?? null;
  if (response) {
    this.state.setRoomEstimates?.(response);
  }

  return response;
};

  /**
   * Persist room field overrides and refresh the room estimate cache.
   * RULES: null optional fields (water_level, profile_name) must be omitted from the
   *        payload — sending null causes HA service schema validation failures.
   * @param {number} roomId
   * @param {object} fields
   * @returns {Promise<object|null>}
   */
  proto.updateRoomFields = async function (roomId, fields = {}) {
    const vacuumEntityId = this.state.vacuumEntityId();
    const mapId = this.state.activeMapId();
    if (!vacuumEntityId || !mapId || roomId == null) return null;

    // Hand-editing a room's fields diverges from any applied stepped profile, so a
    // subsequent Start runs the FLAT just-edited selection, not the profile's steps.
    // (Shared path for saveRoomEditor / applyRoomProfile / saveRoomTransition / saveRoomAccess.)
    this.state.clearAppliedRunProfile?.();

    const cleanedFields = { ...fields };

    if (
      cleanedFields.water_level == null ||
      String(cleanedFields.water_level).trim() === ""
    ) {
      delete cleanedFields.water_level;
    }

    if (
      cleanedFields.profile_name == null ||
      String(cleanedFields.profile_name).trim() === ""
    ) {
      delete cleanedFields.profile_name;
    }

    const payload = {
      vacuum_entity_id: vacuumEntityId,
      map_id: mapId,
      room_id: roomId,
      ...cleanedFields,
    };

    const result = await this.callService(
      DOMAIN,
      SERVICE_UPDATE_ROOM_FIELDS,
      payload,
      true,
    );

    const response = result?.response ?? result ?? null;

    if (response) {
      try {
        await this.refreshRoomLearningEstimates({
          vacuum_entity_id: vacuumEntityId,
          map_id: mapId,
        });
      } catch (err) {
        console.warn(
          "[eufy-vacuum-command-center] Failed to refresh room learning estimates after save",
          err,
        );
      }
    }

    return response;
  };

  /** Persist the current room editor working fields via updateRoomFields. */
  proto.saveRoomEditor = async function () {
    const room = this.state.activeEditorRoom?.();
    const fields = this.state.editorFields?.();
    if (!room || !fields) return null;

    const payload = {
      clean_mode: fields.clean_mode,
      fan_speed: fields.fan_speed,
      clean_intensity: fields.clean_intensity,
      clean_passes: fields.clean_passes,
    };

    if (
      this.state.showWaterLevel() &&
      fields.water_level != null &&
      String(fields.water_level).trim() !== ""
    ) {
      payload.water_level = fields.water_level;
    }

    if (this.state.showEdgeMopping()) {
      payload.edge_mopping = Boolean(fields.edge_mopping);
    }

    // Per-room map fill override. Always sent (canonical hex, or null to clear) — the editor is the
    // source of truth for this room's color, so a reset must persist as an explicit clear. The
    // backend only writes color when the key is present, so this never clobbers other callers.
    payload.color = normalizeHex(fields.color);

    return this.updateRoomFields(room.id, payload);
  };

  /**
   * Persist a named preset profile selection for a room.
   * @param {number} roomId
   * @param {string} profileName
   */
  proto.applyRoomProfile = async function (roomId, profileName) {
    return this.updateRoomFields(roomId, {
      profile_name: profileName,
    });
  };

  /** Persist the is_transition flag for a room. */
  proto.saveRoomTransition = async function (roomId, isTransition) {
    return this.updateRoomFields(roomId, {
      is_transition: isTransition,
    });
  };

  /** Persist access graph fields (grants_access_to, is_dock_room) for a room. */
  proto.saveRoomAccess = async function (roomId, grantsAccessTo, isDockRoom) {
    return this.updateRoomFields(roomId, {
      grants_access_to: grantsAccessTo,
      is_dock_room:     isDockRoom,
    });
  };

  /**
   * Persist a room's dynamic blocker/modifier rules.
   *
   * THE SIBLING THAT WAS MISSING. `bindings/room-rules.js` has called this since the repo's
   * first commit (not present at eae291fa) and it has never existed, so both call sites --
   * save and delete -- used `?.()` and evaluated to `undefined`. The drawer then closed with
   * no error and the rule simply was not there on the next snapshot read: a UI glitch, not a
   * failure, which is why it survived. Everything else in the chain was already built --
   * `update_room_fields` declares `rules` (services.yaml), its schema accepts it
   * (services/rooms.py::update_room_fields) and the manager writes it (core/manager.py, the
   * `if rules is not None` branch).
   *
   * NO mapId PARAMETER, deliberately. `updateRoomFields` resolves the map from
   * `state.activeMapId()`, and the rules UI is active-map scoped on both ends
   * (`resolvedRoomRulesRoom` and `roomRulesForRoom` both go through `getRoomsForActiveMap`),
   * so a room id here is always on the active map. Taking a `mapId` we then discard would
   * promise a targeting the service does not honour.
   *
   * PASSING `[]` IS MEANINGFUL. The delete path sends the remaining rules, which is an empty
   * array once the last one goes. The backend guards on `is not None`, not truthiness, so an
   * empty list persists as a clear rather than being skipped -- do not "optimise" either side
   * to bail on an empty array.
   *
   * @param {number} roomId - room on the ACTIVE map.
   * @param {Array<object>} rules - the room's complete rule list (from `_buildRulePayload`).
   */
  proto.saveRoomRules = async function (roomId, rules) {
    return this.updateRoomFields(roomId, {
      rules: Array.isArray(rules) ? rules : [],
    });
  };

  /**
   * Clear the whole access graph for the active map.
   *
   * RELEASING THE DOCK CLEARS THE GRAPH (Chris, 2026-08-04): the tree is rooted
   * at the dock, so a rootless tree is not worth keeping. Goes through the
   * replace-all service rather than N per-room writes so the map is never
   * observably half-cleared, and so it lands on `blank` — the PERMISSIVE state,
   * where basic runs work — rather than the `partial` state a bare unset would
   * leave, which refuses every run.
   *
   * Same call that a YAML user makes to take the second exit the start refusal
   * names ("clear all access settings to allow basic runs").
   *
   * @returns {Promise<object|null>} the service response, incl. block_code_after.
   */
  proto.clearRoomAccessGraph = async function () {
    return this.callService(
      "eufy_vacuum",
      "set_room_access_graph",
      {
        vacuum_entity_id: this.state.vacuumEntityId(),
        map_id: this.state.activeMapId(),
      },
      true
    );
  };

  /**
   * Cancel the tracked run and clear any pending start/cancel confirmation state.
   *
   * WHY the integration service and not `vacuum.return_to_base`: this used to send the
   * stock HA dock command directly. The robot obeyed, so a cancel LOOKED like it worked
   * -- but the integration was never told the job ended early. The tracker kept believing
   * the run was live, and when the robot reached the dock the finalizer saw "docked, no
   * phases left" and wrote `status: completed`, `was_cancelled: false`,
   * `used_for_learning: true`. Truncated room times were then learned as honest ones and
   * no incomplete-run log entry was ever written.
   *
   * `cancel_active_job` performs the return-to-base ITSELF (see its docstring) and then
   * finalizes, so this is a replacement -- not a second command. It is also the only way
   * in through RP-010's cancel chokepoint: the single-flight latch, the watchdog stop that
   * prevents app_segment_clean being re-dispatched mid-cancel, and the terminal-state
   * confirm before the record is written. The card starts jobs through
   * `start_selected_rooms`; opening the job through the seam and closing it around the
   * seam is what produced the asymmetry.
   *
   * `map_id` is optional server-side (blank resolves to the active map) but is passed when
   * known, matching how the dashboard card calls `start_selected_rooms`.
   */
  proto.cancelActiveRun = async function () {
    const vacuumEntityId = this.state.vacuumEntityId();
    if (!vacuumEntityId) return;

    const data = { vacuum_entity_id: vacuumEntityId };
    const mapId = this.state.activeMapId?.();
    if (mapId != null) data.map_id = mapId;

    await this.callService("eufy_vacuum", "cancel_active_job", data);

    this.state.clearCancelRunConfirmation?.();
    this.state.clearStartConfirmation?.();
  };

  /**
   * Write new order values to the per-room HA number entities.
   * WHY number entities: keeps ordering visible and editable from the integration side.
   * @param {object[]} rooms - ordered room list
   */
  proto.persistRoomOrdering = async function (rooms) {
    // Composer lock: reordering is queue structure — frozen while a job runs (same guard as
    // toggleRoomEnabled), so a run-locked card can't be drag-reordered into the running job.
    if (this.state?.hasActiveRun?.()) return;
    const mapId = this.state.activeMapId();
    if (!mapId || !Array.isArray(rooms)) return;

    // Reordering rooms diverges from any applied stepped profile, so a subsequent Start
    // runs the FLAT just-reordered selection, not the profile's saved step sequence.
    this.state.clearAppliedRunProfile?.();

    await Promise.all(
      rooms.map(async (room, index) => {
        const entityId = this.state.findRoomOrderNumberEntityId(mapId, room.id);
        if (!entityId) return;

        await this.callService("number", "set_value", {
          entity_id: entityId,
          value: index + 1,
        });
      }),
    );
  };
}