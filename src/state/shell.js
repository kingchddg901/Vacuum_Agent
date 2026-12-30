/**
 * ============================================================
 * STATE: THE CLASS SHELL
 * ============================================================
 *
 * The class-level half of `VacuumCardState`, with NO module imports.
 *
 * Why it is its own file: the map host needs state built from a handful of the
 * modules, and importing `index.js` to get the class would pull every one of them
 * back in -- the whole point of the split. Importing the shell costs nothing. The
 * alternative was copying this class body into a second barrel, which is a replica of
 * real code; this way the only thing that differs between the barrels is the MODULE
 * LIST, and `scripts/check-barrel-closure.mjs` checks that.
 *
 * ============================================================
 */

// The ONE import the shell needs. i18nLanguage falls back to resolveLang(hass, config)
// when the card has installed no resolver, and moving the method here without its
// import left that fallback throwing ReferenceError -- caught by [SQO-globe-wired],
// which exercises exactly that path. i18n/index.js is a leaf the full barrel already
// pulls in, so this costs the trimmed barrel nothing it was not carrying.
import { resolveLang } from "../i18n/index.js";

export class VacuumCardStateShell {

  /**
   * @param {object} hass - Home Assistant hass object
   * @param {object} config - Lovelace card config
   */
  constructor(hass, config) {
    this.hass = hass;
    this.config = config;
    this._migrateLegacyVacKeys?.();   // carry over pre-fix suffix-less localStorage prefs
  }

  /**
   * Refresh hass and config references on every HA update.
   * @returns {this}
   */
  sync(hass, config) {
    this.hass = hass;
    this.config = config;
    this._migrateLegacyVacKeys?.();   // retry the one-time prefs migration once the vacuum is known
    return this;
  }

  /**
   * Install the card's language resolver.
   *
   * State holds `hass` and `config` but NOT `_langOverride` — the per-user globe
   * lives on the card element, because it is a per-user choice persisted per
   * browser rather than card config. State-level modules that render localized
   * text (the steps-queue order adapter's break chips, and anything that follows)
   * therefore cannot reach the globe on their own: `resolveLang(hass, config)`
   * silently resolves to the HA/pin language, so a user who picks Arabic on the
   * globe sees an Arabic modal with English chips inside it.
   *
   * Same shape as `setConfirmationsRenderTrigger` (anchor CNMY8CY9) — a callback
   * from the card rather than a back-reference, so state never holds the element.
   *
   * @param {() => string} fn - returns the card's resolved BCP-47 language.
   * @returns {this}
   */
  setLangResolver(fn) {
    this._langResolver = typeof fn === "function" ? fn : null;
    return this;
  }

  /**
   * The language state-level renderers should translate into.
   *
   * Prefers the card's resolver (globe-aware). Falls back to hass+config so a
   * state constructed without a card — every unit test, and the window between
   * construction and the first hass sync — still resolves a real language rather
   * than throwing. The fallback is the OLD behaviour, so an uninstalled resolver
   * degrades to HA/pin rather than to English literals; [SI-lang-*] pins that the
   * card actually installs it, because a seam nobody wires is decorative.
   *
   * @returns {string} BCP-47 code.
   */
  i18nLanguage() {
    if (this._langResolver) {
      const code = this._langResolver();
      if (code) return String(code);
    }
    return resolveLang(this.hass, this.config);
  }
}
