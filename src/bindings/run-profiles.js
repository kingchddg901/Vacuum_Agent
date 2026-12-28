/**
 * ============================================================
 * BINDINGS: RUN PROFILES
 * ============================================================
 *
 * Wires the saved run profile side panel — create, apply, edit,
 * and delete profile actions.
 *
 * ============================================================
 */

import {
  sanitizeStepsForSave,
  stepsHaveRoomGroup,
  setChargeTarget,
  setWaitMinutes,
} from "../state/steps-order.js";

/**
 * Mix run profiles binding methods onto the given prototype.
 *
 * @param {object} proto - VacuumCardBindings prototype to extend.
 */
export function applyRunProfilesBindings(proto) {
  /**
   * Should the user be told that an overwrite KEPT the profile's stored sequence?
   *
   * `overwrite_run_profile` re-snapshots its steps from the live queue, which is one
   * flat list of enabled rooms. Two stored shapes have no spelling there — a room in
   * two groups ("vacuum the kitchen, then mop it") and two adjacent groups — so the
   * backend preserves those instead of flattening them and reports `steps_preserved`.
   * The rooms the user had enabled did NOT become this profile's run, and saying
   * nothing reads as though they did.
   *
   * Silent when the steps editor is open: the draft is written immediately after the
   * overwrite and replaces those steps anyway, so nothing was held back.
   *
   * Extracted rather than inlined in the click handler so it can be aimed at a known
   * input — a toast nobody can test is a toast nobody can prove fires.
   *
   * @param {object|null} result - The overwrite service response.
   * @param {boolean} stepsEditorOpen - Whether the draft steps editor is expanded.
   * @returns {boolean}
   */
  proto._shouldAnnounceStepsPreserved = function (result, stepsEditorOpen) {
    return Boolean(result?.steps_preserved) && !stepsEditorOpen;
  };

  /**
   * Bind all run profile panel interactions.
   */
  proto._bindRunProfiles = function () {
    this.card._on(
      this.card.$("[data-action='open-new-run-profile']"),
      "click",
      () => {
        this.card._state.openNewRunProfileEditor?.();
        this.card._scheduleRender();
      }
    );

    this.card._on(
      this.card.$("[data-action='cancel-run-profile-editor']"),
      "click",
      () => {
        this.card._state.closeRunProfileEditor?.();
        this.card._scheduleRender();
      }
    );

    this.card._onAll("[data-run-profile-field='name']", "input", (e) => {
      this.card._state.updateRunProfileDraft?.("name", e.currentTarget.value);
    });

    this.card._onAll("[data-run-profile-field='expose_as_button']", "change", (e) => {
      this.card._state.updateRunProfileDraft?.("expose_as_button", e.currentTarget.checked);
      this.card._scheduleRender();
    });

    // ISSUE #50 — persisted per-profile strict order. Re-renders because the hint text
    // below the checkbox is conditional on it.
    this.card._onAll("[data-run-profile-field='strict_order']", "change", (e) => {
      this.card._state.updateRunProfileDraft?.("strict_order", e.currentTarget.checked);
      this.card._scheduleRender();
    });

    this.card._onAll("[data-action='apply-run-profile']", "click", async (e) => {
      const profileId = e.currentTarget.dataset.profileId;
      if (!profileId) return;

      this.card._state.selectRunProfile?.(profileId);

      const result = await this.card._actions.applyRunProfile({
        vacuum_entity_id: this.card._state.vacuumEntityId?.(),
        map_id: this.card._state.activeMapId?.(),
        profile_id: profileId,
      });

      if (result?.ok === false) {
        this.card.showToast((result.reason ? this.esc(result.reason) : this.t("bind_run_profiles.unable_apply")), { kind: "error" });
        return;
      }

      // Remember the applied profile so a plain Start dispatches its steps (A).
      this.card._state.setAppliedRunProfile?.(profileId);
      this.card._state.clearStartConfirmation?.();
      this.card._state.clearCancelRunConfirmation?.();
      this.card._state.closeRunProfileEditor?.();

      await this.card.refreshDashboardSnapshot?.();
      this.card._scheduleRender();
    });

    this.card._on(
      this.card.$("[data-action='save-new-run-profile']"),
      "click",
      async () => {
        const draft = this.card._state.runProfileDraft?.();
        const name = String(draft?.name ?? "").trim();
        if (!name) {
          this.card.showToast(this.t("bind_run_profiles.enter_name"), { kind: "error" });
          return;
        }

        const result = await this.card._actions.saveRunProfile({
          vacuum_entity_id: this.card._state.vacuumEntityId?.(),
          map_id: this.card._state.activeMapId?.(),
          name,
          expose_as_button: Boolean(draft?.expose_as_button),
          strict_order: Boolean(draft?.strict_order),
        });

        if (result?.ok === false) {
          this.card.showToast((result.reason ? this.esc(result.reason) : this.t("bind_run_profiles.unable_save")), { kind: "error" });
          return;
        }

        await this.card.refreshRunProfiles?.();
        this.card._state.selectRunProfile?.(result?.profile_id ?? null);
        this.card._state.closeRunProfileEditor?.();
        this.card._scheduleRender();
      }
    );

    this.card._on(
      this.card.$("[data-action='run-run-profile']"),
      "click",
      async (e) => {
        const profileId = e.currentTarget.dataset.profileId;
        if (!profileId) return;

        this.card._state.selectRunProfile?.(profileId);
        this.card._state.setAppliedRunProfile?.(profileId);

        const result = await this.card._actions.startRunProfile({
          vacuum_entity_id: this.card._state.vacuumEntityId?.(),
          map_id: this.card._state.activeMapId?.(),
          profile_id: profileId,
        });

        if (result?.ok === false) {
          this.card.showToast((result.reason ? this.esc(result.reason) : this.t("bind_run_profiles.unable_run")), { kind: "error" });
          return;
        }

        this.card._state.clearStartConfirmation?.();
        this.card._state.closeRunProfileEditor?.();
        await this.card.refreshDashboardSnapshot?.();
        this.card._scheduleRender();
      }
    );

    this.card._on(
      this.card.$("[data-action='edit-run-profile']"),
      "click",
      (e) => {
        const profileId = e.currentTarget.dataset.profileId;
        if (!profileId) return;

        this.card._state.selectRunProfile?.(profileId);
        this.card._state.openSelectedRunProfileEditor?.();
        this.card._scheduleRender();
      }
    );

    this.card._on(
      this.card.$("[data-action='overwrite-run-profile']"),
      "click",
      async () => {
        const profile = this.card._state.selectedRunProfile?.();
        const draft = this.card._state.runProfileDraft?.();
        if (!profile) return;

        const name = String(draft?.name ?? "").trim();
        if (!name) {
          this.card.showToast(this.t("bind_run_profiles.enter_name"), { kind: "error" });
          return;
        }

        const result = await this.card._actions.overwriteRunProfile({
          vacuum_entity_id: this.card._state.vacuumEntityId?.(),
          map_id: this.card._state.activeMapId?.(),
          profile_id: profile.id,
          name,
          expose_as_button: Boolean(draft?.expose_as_button),
          strict_order: Boolean(draft?.strict_order),
        });

        if (result?.ok === false) {
          this.card.showToast((result.reason ? this.esc(result.reason) : this.t("bind_run_profiles.unable_overwrite")), { kind: "error" });
          return;
        }

        // The stored sequence had no spelling in the flat live queue -- a room in two
        // groups, or two adjacent groups -- so the backend KEPT it instead of
        // re-snapshotting over it. Say so: the rooms the user has enabled did not become
        // this profile's run, and silence there reads as though they did.
        //
        // Not when the steps editor is open, because the draft written just below
        // replaces those steps anyway, so nothing was actually held back.
        if (this._shouldAnnounceStepsPreserved(
          result, Boolean(this.card._state.isDraftStepsExpanded?.())
        )) {
          this.card.showToast(this.t("bind_run_profiles.steps_preserved"), { kind: "info" });
        }

        // Persist the ordered steps too, when the user has engaged the steps editor.
        if (this.card._state.isDraftStepsExpanded?.()) {
          const clean = sanitizeStepsForSave(this.card._state.runProfileDraftSteps?.() ?? []);
          if (!stepsHaveRoomGroup(clean)) {
            this.card.showToast(this.t("bind_run_profiles.steps_need_group"), { kind: "error" });
            return;
          }
          await this.card._actions.setRunProfileSteps({
            vacuum_entity_id: this.card._state.vacuumEntityId?.(),
            map_id: this.card._state.activeMapId?.(),
            profile_id: profile.id,
            steps: clean,
          });
        }

        await this.card.refreshRunProfiles?.();
        this.card._state.selectRunProfile?.(profile.id);
        this.card._state.closeRunProfileEditor?.();
        this.card._scheduleRender();
      }
    );

    this.card._on(
      this.card.$("[data-action='delete-run-profile']"),
      "click",
      async (e) => {
        const profileId = e.currentTarget.dataset.profileId;
        const profile = this.card._state.selectedRunProfile?.();
        if (!profileId || !profile) return;

        if (!(await this.card._confirm(this.t("bind_run_profiles.confirm_delete", { name: this.esc(profile.name) }), { danger: true }))) return;

        const result = await this.card._actions.deleteRunProfile({
          vacuum_entity_id: this.card._state.vacuumEntityId?.(),
          map_id: this.card._state.activeMapId?.(),
          profile_id: profileId,
        });

        if (result?.ok === false) {
          this.card.showToast((result.reason ? this.esc(result.reason) : this.t("bind_run_profiles.unable_delete")), { kind: "error" });
          return;
        }

        await this.card.refreshRunProfiles?.();
        this.card._state.selectRunProfile?.(null);
        this.card._state.closeRunProfileEditor?.();
        this.card._scheduleRender();
      }
    );

    /* ---- steps editor (charge steps + room groups) ---- */

    this.card._onAll("[data-action='add-run-profile-charge']", "click", () => {
      const ok = this.card._state.addDraftChargeStep?.();
      // Draft state changes either way (the collapsed view still expands even
      // when nothing was inserted -- see addDraftChargeStep), so always re-render.
      if (ok === false) {
        this.card.showToast(this.t("bind_run_profiles.break_needs_group"), { kind: "error" });
      }
      this.card._scheduleRender();
    });

    this.card._onAll("[data-action='add-run-profile-wait']", "click", () => {
      const ok = this.card._state.addDraftWaitStep?.();
      if (ok === false) {
        this.card.showToast(this.t("bind_run_profiles.break_needs_group"), { kind: "error" });
      }
      this.card._scheduleRender();
    });

    this.card._onAll("[data-action='capture-run-profile-group']", "click", () => {
      const ok = this.card._state.captureCurrentRoomsAsDraftGroup?.();
      if (ok === false) {
        this.card.showToast(this.t("bind_run_profiles.capture_no_rooms"), { kind: "error" });
        return;
      }
      this.card._scheduleRender();
    });

    // ISSUE #84 — one click for "vacuum this, then mop it". The sequence was always
    // authorable (set the rooms to vacuum, capture, change them to mop, capture again)
    // and nobody found it, which is why two brands asked for a feature that shipped
    // with #72. Returns a REASON rather than false: "nothing is enabled" is a step the
    // user can take, "this robot cannot mop" is not, and one sentence cannot say both.
    this.card._onAll("[data-action='capture-run-profile-vac-then-mop']", "click", () => {
      const outcome = this.card._state.captureVacThenMopAsDraftGroups?.();
      if (outcome === "no_rooms") {
        this.card.showToast(this.t("bind_run_profiles.capture_no_rooms"), { kind: "error" });
        return;
      }
      if (outcome === "no_mop_mode") {
        this.card.showToast(this.t("bind_run_profiles.no_mop_mode"), { kind: "error" });
        return;
      }
      this.card._scheduleRender();
    });

    this.card._onAll("[data-action='remove-run-profile-step']", "click", (e) => {
      this.card._state.removeDraftStep?.(Number(e.currentTarget.dataset.stepIndex));
      this.card._scheduleRender();
    });

    this.card._onAll("[data-action='move-run-profile-step']", "click", (e) => {
      this.card._state.moveDraftStep?.(
        Number(e.currentTarget.dataset.stepIndex),
        Number(e.currentTarget.dataset.stepDir),
      );
      this.card._scheduleRender();
    });

    this.card._onAll("[data-run-profile-charge-index]", "change", (e) => {
      this.card._state.setDraftChargeTarget?.(
        Number(e.currentTarget.dataset.runProfileChargeIndex),
        e.currentTarget.value,
      );
      this.card._scheduleRender();
    });

    this.card._onAll("[data-run-profile-wait-index]", "change", (e) => {
      this.card._state.setDraftWaitMinutes?.(
        Number(e.currentTarget.dataset.runProfileWaitIndex),
        e.currentTarget.value,
      );
      this.card._scheduleRender();
    });

    // Inline-edit a charge/wait value from its QUEUE CHIP -> persist to the APPLIED profile.
    const _editAppliedStep = async (stepIndex, apply) => {
      if (!Number.isFinite(stepIndex)) return;
      const profileId = this.card._state.pendingStepRunProfileId?.();
      const profile = (this.card._state.savedRunProfiles?.() ?? []).find((p) => p.id === profileId);
      if (!profile) return;
      const result = await this.card._actions.setRunProfileSteps({
        vacuum_entity_id: this.card._state.vacuumEntityId?.(),
        map_id: this.card._state.activeMapId?.(),
        profile_id: profileId,
        steps: sanitizeStepsForSave(apply(profile.steps)),
      });
      if (result?.ok === false) {
        this.card.showToast?.((result.reason ? this.esc(result.reason) : this.t("bind_run_profiles.unable_save")), { kind: "error" });
        return;
      }
      await this.card.refreshRunProfiles?.();
      this.card._scheduleRender();
    };

    this.card._onAll("[data-chip-charge-index]", "change", (e) => {
      const si = Number(e.currentTarget.dataset.chipChargeIndex);
      const val = e.currentTarget.value;
      _editAppliedStep(si, (steps) => setChargeTarget(steps, si, val));
    });

    this.card._onAll("[data-chip-wait-index]", "change", (e) => {
      const si = Number(e.currentTarget.dataset.chipWaitIndex);
      const val = e.currentTarget.value;
      _editAppliedStep(si, (steps) => setWaitMinutes(steps, si, val));
    });
  };
}
