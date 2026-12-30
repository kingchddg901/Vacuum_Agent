/**
 * ============================================================
 * RENDERERS: THE CLASS SHELL
 * ============================================================
 *
 * The class-level half of `VacuumCardRenderers`, with NO module imports.
 *
 * Why it is its own file: the map host needs a renderer object built from three of
 * the twenty-nine renderer modules, and importing `index.js` to get the class would
 * pull all twenty-nine back in -- the whole point of the split. Importing the shell
 * costs nothing. The alternative was copying the class body into a second barrel,
 * which is a replica of real code; this way the only thing that differs between the
 * barrels is the MODULE LIST, and `scripts/check-barrel-closure.mjs` checks that.
 *
 * ============================================================
 */

export class VacuumCardRenderersShell {
  /**
   * @param {object} card - The host `VacuumCard` custom element instance.
   */
  constructor(card) {
    this.card = card;
  }

  /**
   * Update the card reference after a hot-reload or config change.
   *
   * @param {object} card - New card instance.
   * @returns {this} `this` for chaining.
   */
  sync(card) {
    this.card = card;
    return this;
  }
}
