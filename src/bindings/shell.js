/**
 * ============================================================
 * BINDINGS: THE CLASS SHELL
 * ============================================================
 *
 * The GENERIC class-level half of `VacuumCardBindings` -- the card reference, `sync`,
 * and the three i18n/escaping delegates -- with NO module imports.
 *
 * `bindEvents()` is deliberately NOT here. It fans out to every subsystem binder
 * (`_bindNav`, `_bindRooms`, `_bindThemeEditor`, 22 of them), so it only makes sense
 * on a barrel that has all of them; the map host never calls it and binds its one
 * surface through `_bindMap` directly. Putting it in the shell would import nothing
 * but would make a trimmed barrel carry a method that throws on first use.
 *
 * Why the shell is its own file at all: the map host needs a bindings object built
 * from ONE of the twenty-three modules, and importing `index.js` to get the class
 * would pull all twenty-three back in. The only thing that differs between the two
 * barrels is the MODULE LIST, and `scripts/check-barrel-closure.mjs` checks it.
 *
 * ============================================================
 */

export class VacuumCardBindingsShell {

  /**
   * @param {object} card - The host `VacuumCard` custom element instance.
   */
  constructor(card) {
    this.card = card;
  }

  /**
   * Update the card reference without recreating the object.
   *
   * @param {object} card - New card instance.
   * @returns {VacuumCardBindings} `this` for chaining.
   */
  sync(card) {
    this.card = card;
    return this;
  }

  /**
   * Translate a UI string for a binding (toast / confirm / error message). The
   * binding prototype has no `t` of its own, so it delegates to the renderers'
   * i18n (`card._renderers.t`, defined in renderers/shared.js); if the renderers
   * aren't constructed yet it falls back to the key — a visible miss, never a
   * throw. Interpolation values are raw, escaped by the caller at the sink as
   * before (trust model B escapes only the catalog string).
   *
   * @param {string} key - dot-namespaced string key (e.g. "bind_rooms.saved").
   * @param {Record<string, unknown>} [vars] - interpolation values (raw).
   * @returns {string}
   */
  t(key, vars) {
    return this.card?._renderers?.t?.(key, vars) ?? key;
  }

  /** Markup-preserving translate (see `t`); delegates to `card._renderers.tRaw`. */
  tRaw(key, vars) {
    return this.card?._renderers?.tRaw?.(key, vars) ?? key;
  }

  /**
   * HTML-escape a RAW value so it is display-ready for a sink that interpolates
   * directly (toast / dialog message). Use ONLY for raw strings (e.g. a backend
   * `result.message` / `result.reason`) — never on `t()` output, which is already
   * escaped (that would double-escape, trust model B). Delegates to the renderers'
   * `escapeHtml`; falls back to the raw string only before renderers exist (a path
   * user-driven handlers never hit).
   *
   * @param {*} value - raw, unescaped value.
   * @returns {string} HTML-safe string.
   */
  esc(value) {
    return this.card?._renderers?.escapeHtml?.(value) ?? String(value ?? "");
  }
}
