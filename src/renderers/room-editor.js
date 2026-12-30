/**
 * ============================================================
 * RENDERERS: ROOM EDITOR MODAL
 * ============================================================
 *
 * Renders the room editor modal — profile selector, clean mode,
 * suction, water level, intensity, passes, edge mop, and per-room
 * map-color fields. Carpet-locked rooms suppress mop fields and show
 * a notice.
 *
 * ============================================================
 */

import { normalizeHex, roomFillDefault } from "../cards/map-room-color.js";

/**
 * Mix room editor renderer methods onto the given prototype.
 *
 * @param {object} proto - VacuumCardRenderers prototype to extend.
 */
export function applyRoomEditorRenderer(proto) {

  /**
   * Render the full room editor modal (header, fields, footer).
   * Returns empty string when the editor is closed.
   *
   * @param {{ state: object }} ctx - Render context.
   * @returns {string} HTML string.
   */
  proto.renderRoomEditorModal = function (ctx) {
    const { state } = ctx;

    if (!state.isRoomEditorOpen()) return "";

    const room   = state.activeEditorRoom();
    const fields = state.editorFields();
    if (!room || !fields) return "";

    const isCarpet = state.isEditorRoomCarpet();

    return `
      <div class="evcc-modal-backdrop" data-action="close-room-editor">
        <div class="evcc-modal evcc-room-editor-modal" data-stop-propagation>

          <div class="evcc-modal-header">
            <div class="evcc-modal-title">${this.escapeHtml(room.name)}</div>
            <button
              type="button"
              class="evcc-chip evcc-chip--icon"
              data-action="close-room-editor"
              title="${this.t("common.close")}"
            >✕</button>
          </div>

          ${isCarpet ? `
            <div class="evcc-room-editor-carpet-notice">
              🪵 ${this.t("room_editor.carpet_notice")}
            </div>
          ` : ""}

          <div class="evcc-room-editor-include-row">
            <span class="evcc-room-editor-include-label">${this.t("room_editor.queue_status_label")}</span>
            <button
              type="button"
              class="evcc-chip evcc-chip--toggle-include ${room.enabled ? "active" : ""}"
              data-action="toggle-room"
              data-room-id="${room.id}"
              data-map-id="${this.escapeHtml(room.mapId)}"
              data-enabled="${room.enabled ? "true" : "false"}"
            >${room.enabled ? this.t("room_editor.included") : this.t("room_editor.excluded")}</button>
          </div>

          <div class="evcc-editor-field-groups">

            ${state.supportsRoomProfiles() ? this._renderProfileSelector(state, room, fields) : ""}
            ${this._renderCleanModeField(state, fields)}
            ${this._renderMopStateIndicator(state)}
            ${this._renderSuctionField(state, fields)}
            ${state.showWaterLevel()  ? this._renderWaterLevelField(state, fields)  : ""}
            ${this._renderIntensityField(state, fields)}
            ${this._renderPassesField(fields, state.maxCleanPasses(), state.passesIsGlobal())}
            ${state.showEdgeMopping() ? this._renderEdgeMoppingField(fields) : ""}
            ${this._renderTransitionField(room)}
            ${this._renderRoomColorField(room, fields)}

            ${state.roomEditorSaveError?.() ? `
              <div class="evcc-room-editor-save-error">
                ${this.escapeHtml(state.roomEditorSaveError())}
              </div>
            ` : ""}

          </div>

          <div class="evcc-modal-footer">
            <button
              type="button"
              class="evcc-chip"
              data-action="open-room-access"
              data-room-id="${room.id}"
              data-map-id="${this.escapeHtml(room.mapId)}"
            >${this.t("room_editor.access")}</button>

            <button
              type="button"
              class="evcc-chip"
              data-action="close-room-editor"
            >${this.t("common.cancel")}</button>

            <button
              type="button"
              class="evcc-chip evcc-chip--save"
              data-action="save-room-editor"
            >${this.t("common.save")}</button>
          </div>

        </div>
      </div>
    `;
  };

  /* =========================================================
     FIELD RENDERERS
     ========================================================= */

  /**
   * Profile preset selector.
   * Shows named profiles as chips + a "Custom" chip when diverged.
   */
  proto._renderProfileSelector = function (state, room, fields) {
    const isCustom = state.isCustomProfile();
    const options = state.roomProfilesList?.() ?? [];
    const currentProfileName = state.currentEditorManagedProfileName?.();
    const currentProfile = currentProfileName
      ? state.roomProfileDefinition?.(currentProfileName)
      : null;
    const currentProfileProtected = currentProfileName
      ? state.isProtectedRoomProfile?.(currentProfileName)
      : false;
    const hasCustomProfiles = (state.customRoomProfiles?.() ?? []).length > 0;

    if (options.length === 0) return "";

    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.cleaning_profile")}</div>
        <div class="evcc-chips">

          <button
            type="button"
            class="evcc-chip evcc-chip--custom ${isCustom ? "active" : ""}"
            data-field="profile_name"
            data-value="custom"
            ${isCustom ? "disabled" : ""}
          >${this.t("room_editor.custom")}</button>

          ${options.map((opt) => {
            // Built-in presets localize via their i18n key (t() output is already
            // HTML-escaped); user-created profiles show their own label (escaped).
            const key = this._builtInProfileI18nKey(opt.name);
            const label = key ? this.t(key) : this.escapeHtml(opt.label);
            return `
            <button
              type="button"
              class="evcc-chip ${!isCustom && fields.profile_name === opt.name ? "active" : ""}"
              data-field="profile_name"
              data-value="${this.escapeHtml(opt.name)}"
              data-action="apply-profile"
            >${label}</button>
          `;
          }).join("")}

        </div>

        <div class="evcc-room-profile-actions">
          <button
            type="button"
            class="evcc-chip"
            data-action="save-room-profile-as-new"
          >${this.t("room_editor.save_as_new")}</button>

          <button
            type="button"
            class="evcc-chip"
            data-action="overwrite-room-profile"
            ${hasCustomProfiles ? "" : "disabled"}
          >${this.t("room_editor.save_over")}</button>

          <button
            type="button"
            class="evcc-chip"
            data-action="rename-room-profile"
            ${currentProfileName && currentProfile && !currentProfileProtected ? "" : "disabled"}
          >${this.t("common.rename")}</button>

          <button
            type="button"
            class="evcc-chip evcc-chip--danger"
            data-action="delete-room-profile"
            ${currentProfileName && currentProfile && !currentProfileProtected ? "" : "disabled"}
          >${this.t("common.delete")}</button>
        </div>

        <div class="evcc-room-profile-meta">
          ${isCustom
            ? this.t("room_editor.meta_custom")
            : currentProfile
              ? (currentProfileProtected
                  // The BUILT-IN arm printed the backend's English label while the chip loop
                  // thirty lines up already mapped the very same name through
                  // _builtInProfileI18nKey — one translated row above one untranslated
                  // sentence about the row it just translated. The CUSTOM arm keeps the
                  // label as-is because a custom profile's label is the name the user typed.
                  ? this.t("room_editor.meta_profile_builtin", {
                      label: this.escapeHtml(this._profileDisplayName(currentProfileName, currentProfile.label)),
                    })
                  : this.t("room_editor.meta_profile_custom", { label: this.escapeHtml(currentProfile.label) }))
              : this.t("room_editor.meta_select")}
        </div>
      </div>
    `;
  };

  /**
   * Clean mode chip row — options declared by the adapter's
   * vocabulary.clean_mode_options. Carpet rooms see only vacuum-only
   * modes (filtered by state layer).
   */
  proto._renderCleanModeField = function (state, fields) {
    const options = state.cleanModeOptions();
    if (options.length === 0) return "";

    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.cleaning_mode")}</div>
        <div class="evcc-chips">
          ${options.map((opt) => `
            <button
              type="button"
              class="evcc-chip ${state._canonicalCleanModeCompare(fields.clean_mode) === state._canonicalCleanModeCompare(opt.value) ? "active" : ""}"
              data-field="clean_mode"
              data-value="${this.escapeHtml(opt.value)}"
            >${this.tVocab("clean_mode", opt.value, opt.label)}</button>
          `).join("")}
        </div>
      </div>
    `;
  };

  /**
   * Suction level chip row — options from adapter vocabulary.fan_speed_options.
   */
  proto._renderSuctionField = function (state, fields) {
    const options = state.suctionLevelOptions();
    if (options.length === 0) return "";

    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.suction_level")}</div>
        <div class="evcc-chips">
          ${options.map((opt) => `
            <button
              type="button"
              class="evcc-chip ${fields.fan_speed === opt.value ? "active" : ""}"
              data-field="fan_speed"
              data-value="${this.escapeHtml(opt.value)}"
            >${this.tVocab("fan_speed", opt.value, opt.label)}</button>
          `).join("")}
        </div>
      </div>
    `;
  };

  /**
   * Water level chip row — only rendered when mop mode is active and
   * room is not carpet. Options from adapter vocabulary.water_level_options.
   * Visibility controlled by state.showWaterLevel().
   */
  proto._renderWaterLevelField = function (state, fields) {
    // A RANGE brand (Dreame wetness 1..32) declares water_level_range, not options →
    // a slider. A brand declares exactly one, so at most one branch renders.
    const range = state.waterLevelRange && state.waterLevelRange();
    if (range) return this._renderWetnessSlider(state, fields, range);

    const options = state.waterLevelOptions();
    if (options.length === 0) return "";

    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.water_level")}</div>
        <div class="evcc-chips">
          ${options.map((opt) => `
            <button
              type="button"
              class="evcc-chip ${fields.water_level === opt.value ? "active" : ""}"
              data-field="water_level"
              data-value="${this.escapeHtml(opt.value)}"
            >${this.tVocab("water_level", opt.value, opt.label)}</button>
          `).join("")}
        </div>
      </div>
    `;
  };

  /**
   * Continuous wetness slider (Dreame 1..32). The stored water_level is a numeric
   * STRING; the slider commits input.value via the [data-slider-field] binding in
   * bindModalHostEvents. Endpoint labels come from the adapter's range.labels. An
   * unset value starts the thumb at the midpoint, not 0.
   */
  proto._renderWetnessSlider = function (state, fields, range) {
    const min = Number(range.min);
    const max = Number(range.max);
    const step = Number(range.step ?? 1);
    // The band words are the ADAPTER's English labels ("Slightly Dry"), i.e. vocabulary
    // VALUES: localize each through `vocab.water_level.<slug>` with the adapter's own word
    // as the fallback, so a custom-declared range keeps its author's wording. tVocabRaw,
    // because every sink below escapes (the twin would double-escape a translated
    // "Légèrement sec"). One localization point covers BOTH the initial word and the three
    // data-word-* attrs the drag binding copies from — fixing only the word would flip it
    // back to English on first drag.
    const rawLbls = range.labels ?? {};
    const band = (word) =>
      word == null || word === "" ? "" : this.tVocabRaw("water_level", word, word);
    const lbls = {
      min_label: band(rawLbls.min_label),
      mid_label: band(rawLbls.mid_label),
      max_label: band(rawLbls.max_label),
    };
    const mid = Math.round((min + max) / 2);
    const parsed = fields.water_level == null || fields.water_level === ""
      ? mid : Number(fields.water_level);
    const val = Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : mid;
    const third = (max - min) / 3;
    const word = val <= min + third ? lbls.min_label
      : val >= max - third ? lbls.max_label : lbls.mid_label;
    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.water_level")}</div>
        <div class="evcc-slider-row">
          <input type="range" class="evcc-range-slider"
            data-slider-field="water_level"
            data-word-low="${this.escapeHtml(lbls.min_label)}"
            data-word-mid="${this.escapeHtml(lbls.mid_label)}"
            data-word-high="${this.escapeHtml(lbls.max_label)}"
            min="${min}" max="${max}" step="${step}" value="${val}"
            aria-label="${this.escapeHtml(this.t("room_editor.water_level"))}" />
          <output class="evcc-slider-value">${val}</output>
          <span class="evcc-slider-word-wrap"><span class="evcc-slider-word" data-slider-word>${this.escapeHtml(word)}</span></span>
        </div>
      </div>
    `;
  };

  /**
   * Cleaning path chip row — options from adapter
   * vocabulary.clean_intensity_options. Brands that don't expose
   * a path/intensity concept declare an empty list and this row hides.
   */
  proto._renderIntensityField = function (state, fields) {
    // ONLY AN EXPLICIT FALSE HIDES THIS. `supports_cleaning_path` is True or False
    // when somebody knows — the user's own answer first, then what the brand derived
    // from the device — and null/undefined when nobody has established it. Treating
    // "not established" as False would deny the control to every brand that has never
    // been asked, which is exactly how a model-family guess came to speak for hardware
    // nobody checked. Absent means SHOW.
    //
    // What this stops: a Roborock whose mop-route select never carries a usable value
    // was being offered a Cleaning Path picker that stored a setting dispatch would
    // never send — a control that lies.
    if (state.supportsCleaningPath && state.supportsCleaningPath() === false) return "";

    const options = state.cleanIntensityOptions();
    if (options.length === 0) return "";

    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.cleaning_path")}</div>
        <div class="evcc-chips">
          ${options.map((opt) => `
            <button
              type="button"
              class="evcc-chip ${fields.clean_intensity === opt.value ? "active" : ""}"
              data-field="clean_intensity"
              data-value="${this.escapeHtml(opt.value)}"
            >${this.tVocab("clean_intensity", opt.value, opt.label)}</button>
          `).join("")}
        </div>
      </div>
    `;
  };

  /**
   * Clean passes — 1..maxPasses chips (adapter dispatch.passes_max; Eufy 2,
   * Roborock 3). Defaults to 2 when the bound is missing. When passes is global
   * the note states the WIRE rule: `app_segment_clean` carries ONE `repeat` for the
   * whole batch, so the engine takes the MAX across the selected rooms and that one
   * value applies to all of them. The chips stay interactive (harmless; the batch
   * max-wins path still reads them).
   *
   * ⚠ THE NOTE IS NOT A DEVICE CLAIM, AND IT USED TO BE ONE. It read "Passes are
   * controlled globally in the robot's own app" — which was measured live, on the
   * S6, a model that reports `isCustomCleanModeCountSupported: false` and genuinely
   * does ignore a per-segment repeat. But `passes_is_global` is declared BRAND-WIDE
   * in the Roborock dispatch block, so a finding true of ONE model was stated to
   * every Roborock owner — including the S7 (a15) and S8 (a70) this repo also
   * catalogues, which python-roborock names as carrying a per-segment `repeat` in
   * the customize-clean-mode table. A per-model measurement announced off a
   * brand-wide wire flag is the whole defect.
   *
   * ⚠ DO NOT "FIX" IT BY MAKING `passes_is_global` PER-MODEL. Its VALUE is already
   * right: it describes the command we send, and we send `app_segment_clean` on
   * every Roborock. That command has a single `repeat` field and no per-room slot,
   * so a False here would make the engine emit per-room passes into a command that
   * cannot carry them. Per-room passes on a capable model is a different COMMAND
   * (`set_customize_clean_mode`), not a different flag value — and that table only
   * applies while the robot's global mode is custom, which this dispatch never sets.
   */
  proto._renderPassesField = function (fields, maxPasses, passesIsGlobal) {
    const max = Math.max(1, Math.trunc(Number(maxPasses)) || 2);
    const chips = [];
    for (let n = 1; n <= max; n += 1) {
      chips.push(`
          <button
            type="button"
            class="evcc-chip ${fields.clean_passes === n ? "active" : ""}"
            data-field="clean_passes"
            data-value="${n}"
          >${this.t("room_editor.pass", { count: n })}</button>`);
    }
    const note = passesIsGlobal
      ? `<div class="evcc-room-editor-field-note">
           ${this.t("room_editor.passes_global_note")}
         </div>`
      : "";
    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.cleaning_passes")}</div>
        <div class="evcc-chips">${chips.join("")}</div>
        ${note}
      </div>
    `;
  };

  /**
   * Read-only mop-state indicator for OBSERVE-ONLY tank brands (Roborock S6: no
   * per-room clean_mode — mopping is whether the water tank is attached). Renders
   * nothing for brands with a per-room clean_mode: Eufy (snapshot.mop_active null)
   * AND settable-mop Roborock (S7+, supports_water_control), which show the editable
   * clean_mode picker instead — so we don't stack a read-only indicator on top of it.
   */
  proto._renderMopStateIndicator = function (state) {
    const mopActive = state.mopActive();
    if (mopActive === null || state.supportsSettableMop()) return "";
    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.cleaning_mode")}</div>
        <div class="evcc-room-editor-mopstate ${mopActive ? "mopping" : "vacuum"}">
          ${mopActive
            ? this.t("room_editor.mopstate_mopping")
            : this.t("room_editor.mopstate_vacuum")}
        </div>
      </div>
    `;
  };

  /**
   * Transition space toggle — immediate save, not buffered in editorFields.
   * Shows a soft callout when backend scoring flagged this room as a candidate.
   */
  proto._renderTransitionField = function (room) {
    const isTransition       = Boolean(room.isTransition       ?? room.is_transition);
    const transitionCandidate = Boolean(room.transitionCandidate ?? room.transition_candidate);

    const callout = transitionCandidate && !isTransition
      ? `<div class="evcc-room-editor-transition-callout">
           ${this.t("room_editor.transition_callout")}
         </div>`
      : "";

    return `
      <div class="evcc-editor-field-group evcc-editor-field-group--transition">
        <div class="evcc-field-label">${this.t("room_editor.transition_space_label")}</div>
        ${callout}
        <div class="evcc-chips">
          <button
            type="button"
            class="evcc-chip ${isTransition ? "active" : ""}"
            data-action="toggle-room-transition"
            data-room-id="${this.escapeHtml(String(room.id))}"
            data-map-id="${this.escapeHtml(String(room.mapId))}"
            data-value="${isTransition ? "false" : "true"}"
          >${isTransition ? this.t("room_editor.transition_is") : this.t("room_editor.transition_mark")}</button>
        </div>
      </div>
    `;
  };

  /**
   * Edge mopping toggle — only rendered when mop mode is active and
   * room is not carpet. Visibility controlled by state.showEdgeMopping().
   */
  proto._renderEdgeMoppingField = function (fields) {
    return `
      <div class="evcc-editor-field-group">
        <div class="evcc-field-label">${this.t("room_editor.edge_mopping")}</div>
        <div class="evcc-chips">
          <button
            type="button"
            class="evcc-chip ${fields.edge_mopping ? "active" : ""}"
            data-field="edge_mopping"
            data-value="true"
          >${this.t("common.on")}</button>
          <button
            type="button"
            class="evcc-chip ${!fields.edge_mopping ? "active" : ""}"
            data-field="edge_mopping"
            data-value="false"
          >${this.t("common.off")}</button>
        </div>
      </div>
    `;
  };

  /**
   * Per-room map fill color override. A native <input type="color"> is the swatch (it opens the
   * OS picker at the input, no positioning hack needed). Buffered in editorFields like the other
   * settings and persisted on Save. With no override the swatch previews the room's default palette
   * slot (by room id, the raster convention) and the picker opens there; a "reset" clears back to
   * the palette. See docs/dev/themeable-map-palette.md.
   */
  proto._renderRoomColorField = function (room, fields) {
    const override = normalizeHex(fields.color);
    const fallback = roomFillDefault(Number(room.id) - 1);   // this room's default palette color
    const inputValue = override || fallback;
    const hasOverride = !!override;
    // When unset, the swatch still previews the room's CURRENT (palette) color so the picker opens
    // there — the --unset class dashes the swatch + mutes the label so it reads as "not a custom
    // pick" rather than an already-set override.
    return `
      <div class="evcc-editor-field-group evcc-editor-field-group--color">
        <div class="evcc-field-label">${this.t("room_editor.color_label")}</div>
        <div class="evcc-room-color-row${hasOverride ? "" : " evcc-room-color-row--unset"}">
          <input
            type="color"
            class="evcc-room-color-input"
            data-room-color-input
            value="${this.escapeHtml(inputValue)}"
            title="${this.t("room_editor.color_pick_title")}"
            aria-label="${this.t("room_editor.color_label")}"
          />
          <span class="evcc-room-color-value">
            ${hasOverride ? this.escapeHtml(override) : this.t("room_editor.color_default")}
          </span>
          ${hasOverride ? `
            <button
              type="button"
              class="evcc-chip evcc-room-color-reset"
              data-action="reset-room-color"
            >${this.t("room_editor.color_reset")}</button>
          ` : ""}
        </div>
      </div>
    `;
  };
}
