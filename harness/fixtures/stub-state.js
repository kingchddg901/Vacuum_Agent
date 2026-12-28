/**
 * ============================================================
 * HARNESS FIXTURE: STUB STATE
 * ============================================================
 *
 * PURPOSE
 * -------
 * A headless stand-in for the live `VacuumCardState` accessor
 * object (src/state/index.js) so a tab's pure `render(ctx)` can
 * run with NO Home Assistant runtime.
 *
 * WHY A NULL-OBJECT
 * -----------------
 * Renderers read ~184 distinct `state.foo()` accessors across the
 * nine tabs. Wave 1's job is the SMOKE contract — "every tab
 * renders from the stub without throwing" — not realistic data.
 * Hand-typing 184 empties would be throwaway work: Wave 2 fixtures
 * replace them with real per-tab data anyway.
 *
 * So any accessor we don't explicitly define returns a recording
 * NULL-OBJECT: callable, indexable, iterable (empty), and string/
 * number coercible — it survives `.map()`, `.length`, property
 * chains, and template interpolation without throwing. Every access
 * path it sees is recorded, so the smoke run doubles as a census of
 * the accessor surface each tab actually touches (the seed list for
 * Wave 2 fixtures).
 *
 * This is a test-harness null-object, not production code. A throw
 * here still means something real: a renderer reached OUTSIDE its
 * `state`/`ctx` contract (a true global, the DOM) — exactly the
 * contract breach the smoke test exists to catch.
 *
 * ============================================================
 */

// Array methods that must hand back a real, empty result so callers
// can keep chaining (`.map(...).join("")`, spread, `.length`, etc.).
const ARRAY_EMPTY = new Set([
  "map", "filter", "slice", "concat", "flat", "flatMap", "sort", "reverse",
]);

/**
 * Build a recursive, recording null-object. Any property access returns
 * another null-object (recording its path); any call returns itself.
 *
 * @param {Set<string>|null} record - sink for accessed paths (or null).
 * @param {string} path - dotted access path so far, for the census.
 * @param {object|null} seed - optional real values for specific own props. A
 *   matched prop returns its value (recursing with the nested object as the
 *   next seed; a primitive is returned as-is) instead of an absorbing
 *   null-object. Used to inject a real `_hass.locale.language` for i18n locale
 *   runs while every OTHER access still absorbs + records as normal.
 * @returns {*} a proxy that absorbs reads/calls without throwing.
 */
export function makeNullObject(record, path = "", seed = null) {
  const target = function nullObject() {};
  const obj = new Proxy(target, {
    apply: () => obj,
    construct: () => obj,
    get(t, prop) {
      switch (prop) {
        case Symbol.toPrimitive: return (hint) => (hint === "number" ? 0 : "");
        case Symbol.iterator:    return function* empty() {};
        case Symbol.asyncIterator: return undefined;
        case "toString":         return () => "";
        case "valueOf":          return () => 0;
        case "length":           return 0;
        case "then":             return undefined;        // never thenable
        case "toJSON":           return () => null;
        // `name` is a STRING FIELD THE CARD READS — a profile's name, a room's, a
        // zone's. Forwarding it to the target handed back the function's own name, so
        // every absorbed object rendered the literal text "nullObject", and these
        // previews are published to the gallery page. It is configurable on a function,
        // so the trap may legally return something else; every other coercion here
        // already returns an empty value for exactly this reason.
        case "name":             return "";
        case "prototype": case "constructor":
          return Reflect.get(t, prop);
      }
      if (typeof prop === "symbol") return undefined;
      // Seeded real values (e.g. _hass.locale.language) win over absorption.
      if (seed && typeof prop === "string" && Object.prototype.hasOwnProperty.call(seed, prop)) {
        const v = seed[prop];
        const next = path ? `${path}.${prop}` : prop;
        return v !== null && typeof v === "object"
          ? makeNullObject(record, next, v)
          : v;
      }
      // Array-shaped helpers → empty results so chaining keeps working.
      if (ARRAY_EMPTY.has(prop)) return () => [];
      if (prop === "join")    return () => "";
      if (prop === "forEach") return () => {};
      if (prop === "reduce")  return (_fn, init) => init;
      if (prop === "find" || prop === "at") return () => undefined;
      if (prop === "some" || prop === "every" || prop === "includes") return () => false;
      if (prop === "indexOf" || prop === "findIndex") return () => -1;
      if (prop === "keys" || prop === "values" || prop === "entries") return () => [][prop]();
      // Anything else: record the path, hand back another null-object.
      const next = path ? `${path}.${String(prop)}` : String(prop);
      if (record) record.add(next);
      return makeNullObject(record, next);
    },
  });
  return obj;
}

/**
 * Build a stub `state` accessor object.
 *
 * The header / render-context essentials are made REAL so the card
 * chrome renders honestly (name, status dots, battery). Everything
 * else falls through to a recording null-object.
 *
 * RESOLUTION ORDER — overrides > essentials > real > null-object.
 *
 * `real` is an OPTIONAL live `VacuumCardState` instance to delegate to. Some
 * views cannot be fixtured as flat data at all: the Themes tab reads
 * `_ensureThemeState()` (a mutable object the sub-tab, the working draft and the
 * facet filter all live on) and `resolvedTheme()` (several hundred resolved
 * token values, seeded from the room-fill palette and the floor-texture
 * registry). Hand-writing those returns would be transcribing an implementation,
 * and the transcript would drift from it silently. Handing the fixture the real
 * state object instead means the tab is driven by the code that ships.
 *
 * Kept BELOW `essentials` on purpose: a real state built against an empty hass
 * answers the header accessors with nulls, which would render the card chrome as
 * "Unknown" in every shot that used one.
 *
 * @param {object}  [opts]
 * @param {object}  [opts.overrides] - per-accessor real returns (Wave 2 fixtures).
 * @param {Set<string>} [opts.record] - census sink for unstubbed accessors.
 * @param {object|null} [opts.real] - live state instance to delegate to (opt-in).
 * @returns {Proxy} stub state.
 */
export function makeStubState({ overrides = {}, record = null, real = null } = {}) {
  // Called WITHOUT optional chaining by buildRenderContext / renderHeader,
  // so these must exist and return sensible, typed values.
  const essentials = {
    vacuumDisplayName: () => "Alfred",
    vacuumObjectId:    () => "alfred",
    vacuumState:       () => "docked",
    vacuumStateLabel:  () => "Docked",
    batteryLevel:      () => 100,
    dockStatus:        () => "charging",
    dockStatusLabel:   () => "Charging",
    isMobileViewport:  () => false,
    isMapViewActive:   () => false,

    // A PREDICATE MUST NOT FALL THROUGH TO THE NULL-OBJECT. Absorption returns a
    // CALLABLE, TRUTHY object, which is a sane default for "give me a value" and
    // exactly backwards for "is this true?" — every `if (state.somePredicate())`
    // takes the true branch.
    //
    // This one decides whether a per-room setting chip is at its brand default and
    // should therefore be HIDDEN. Absorbed, it hid the suction, path and water chips
    // in every gallery shot, and three accepted baselines quietly stopped covering
    // any setting chip at all — a regression blind spot introduced by the fixture, in
    // the shots whose whole job is to notice chips changing.
    //
    // False is the honest stub answer: a fixture room has no brand declaration behind
    // it, and the production accessor returns false when there is none, so nothing is
    // claimed to be "at default" and every chip renders and stays covered.
    isBrandDefaultSetting: () => false,

    // SAME TRAP, SECOND INSTANCE -- and the note above is the only reason it was looked
    // for. `canVacThenMop` gates the "Add vacuum, then mop" chip in the run-profile
    // steps editor: production answers FALSE when the adapter declares no mop mode, so
    // a robot that cannot mop is never offered the chip.
    //
    // Absorbed, it read TRUE in every fixture -- measured 2026-12-28 in the
    // run-profiles entry, in rooms-active, and in the BARE stub that drives
    // tab-rooms.png -- which is wrong in both directions at once. The chip appeared in
    // shots whose fixture never asked for it; and, worse, it would go on appearing
    // with the accessor DELETED, so no baseline could ever notice the capability gate
    // going away. A shot that renders a chip unconditionally is not covering the chip.
    //
    // False is the honest stub answer for the same reason as above: a flat fixture room
    // has no brand declaration behind it, so nothing declares a mop mode, and the
    // production accessor returns false when nothing does.
    //
    // The run-profiles gallery entry opts IN explicitly (`canVacThenMop: () => true`)
    // so the chip has exactly one shot that covers it on purpose.
    canVacThenMop: () => false,
  };

  const base = { ...essentials, ...overrides };

  return new Proxy(base, {
    get(t, prop) {
      if (prop in t) return Reflect.get(t, prop);
      if (typeof prop === "symbol") return undefined;
      if (real) {
        // Bind so `this` inside the real accessor is the real instance, not the
        // proxy — otherwise every internal `this._themeState` read would route
        // back through here and be absorbed by the null-object.
        const value = real[prop];
        if (typeof value === "function") return value.bind(real);
        if (value !== undefined) return value;
      }
      if (record) record.add(String(prop));
      // Unstubbed accessor: a callable null-object (so `state.x()` and
      // `state.x?.()` both yield an absorbing value).
      return makeNullObject(record, String(prop));
    },
  });
}
