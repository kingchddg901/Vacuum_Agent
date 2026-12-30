// REPLICA RN1RX2AT -- primary: src/styles/run-profiles.js's panel tokens. The two
// sidecol panels are meant to read as a set; restyle one and they stop matching.
// CSS for the Saved Zones sidebar panel (Wave 3b) — mirrors the run-profiles
// panel tokens so the two sidecol panels read as a set. Cut 2 adds the collapse
// header, per-row multi-select, the shared setting selects and the actions bar.

export const savedZonesStyles = `
  /* anchor: CNXDKP5B */
  .evcc-saved-zones-panel {
    flex: 1 1 300px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    border-radius: var(--evcc-radius-panel, 16px);
    border: 1px solid var(--evcc-border-default);
    background: var(--evcc-surface-panel, var(--evcc-panel-bg, #1c2127));
    box-shadow: var(--evcc-shadow-card, 0 6px 14px rgba(0, 0, 0, 0.14));
  }

  /* anchor: CNHZZ19E */
  .evcc-saved-zones-header {
    display: flex;
    align-items: center;
    gap: 10px;
    cursor: pointer;
    user-select: none;
    /* WRAP. The selection badge is flex:0 0 auto and grows with its label: at the 1.3x
       OS font scale it took 152px of a 308px header, leaving the title 115px, and
       "enregistrees" does not fit in 115px. The title then overflowed by 61px and the
       subtitle by 38px -- neither of which is a defect in the title or the subtitle.
       Wrapping lets the text take its own line instead of whatever the badge leaves.

       THE BASIS BELOW IS PART OF THIS, and the pair is not belt-and-braces. Ablated
       against the banner gate alone the basis looked free -- 12 of 12 green without
       it -- so it was nearly dropped. That gate only renders 360px mobile, which is
       below any sane basis and therefore wraps either way; the basis earns its place
       at DESKTOP width, where flex:1 1 auto lets this header wrap when it should not
       and moved four gallery baselines. A null from a sample that cannot contain the
       effect is not a null: wrap fixes the overflow, the basis confines the fix. */
    flex-wrap: wrap;
  }
  .evcc-saved-zones-header:focus-visible {
    outline: 2px solid var(--evcc-accent, #4c9be8);
    outline-offset: 2px;
    border-radius: 6px;
  }

  .evcc-saved-zones-header-text {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    /* A REAL BASIS, not auto -- see the wrap note on .evcc-saved-zones-header. With
       auto this block wraps at desktop width too, which is not what the wrap is for. */
    flex: 1 1 11rem;
  }

  .evcc-saved-zones-title {
    font-size: 0.96rem;
    font-weight: 700;
    color: var(--evcc-text-primary);
  }

  .evcc-saved-zones-subtitle,
  .evcc-saved-zones-empty {
    font-size: 0.78rem;
    line-height: 1.45;
    color: var(--evcc-text-secondary);
  }

  .evcc-saved-zones-selbadge {
    flex: 0 0 auto;
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 999px;
    color: var(--evcc-text-on-accent);
    background: var(--evcc-accent, #4c9be8);
  }

  .evcc-saved-zones-chevron {
    flex: 0 0 auto;
    color: var(--evcc-text-muted);
    transition: transform 0.15s ease;
    /* A SQUARE rotation target, AND A CONTAINED GLYPH. The collapsed state rotates
       this caret -90deg, so anything that spills the box vertically comes back as
       HORIZONTAL overflow of the header.

       The square box below was the first half of this fix and it works: the border
       box is 1em x 1em and rotates inside itself, footprint invariant. It was not
       enough, because the GLYPH is not the box. Measured 2026-12-30 in the pinned
       image: the chevron's own scrollHeight is 22px inside a 16px-tall box, because
       the font's line box for U+25BE exceeds 1em -- so 6px hung below the border box,
       the rotation turned it sideways, and the header read +6px over. At the 1.3x OS
       font scale it reads +8px, which is the same 1.375 ratio.

       This is why it was logged THREE times as a cosmetic English subtitle overflow.
       It is locale-independent (identical in en, de and fr) and has nothing to do
       with any text: the previous note had that part exactly right and then fixed the
       half that was already square. overflow:hidden is what actually contains it --
       ablated three ways (rotation removed, this line, caret removed) and only these
       take the header to 0, while removing the badge leaves it at 6. The ink of a
       small centred triangle sits far inside 16px, so nothing visible is cut; that
       was checked by screenshot, not assumed. */
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1em;
    height: 1em;
    line-height: 1;
    overflow: hidden;
  }
  .evcc-saved-zones-chevron.is-collapsed {
    transform: rotate(-90deg);
  }

  .evcc-saved-zones-settings {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    border-radius: var(--evcc-radius-inner, 12px);
    border: 1px solid var(--evcc-border-default);
    background: color-mix(in srgb, var(--evcc-surface-input) 60%, transparent);
  }

  .evcc-saved-zones-section-title {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--evcc-text-muted);
  }

  .evcc-saved-zones-note {
    display: block;
    margin-top: 3px;
    font-size: 0.72rem;
    font-weight: 400;
    text-transform: none;
    letter-spacing: 0;
    color: var(--evcc-text-secondary);
  }

  .evcc-saved-zones-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .evcc-saved-zones-room-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .evcc-saved-zones-room-header {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--evcc-text-muted);
  }

  /* anchor: CN15KDB5 */
  .evcc-saved-zones-item {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-radius: var(--evcc-radius-inner, 12px);
    border: 1px solid var(--evcc-border-default);
    background: color-mix(in srgb, var(--evcc-surface-input) 72%, transparent);
  }

  /* anchor: CN8PQBTZ */
  .evcc-saved-zones-item.is-selected {
    border-color: var(--evcc-accent, #4c9be8);
    background: color-mix(in srgb, var(--evcc-accent, #4c9be8) 16%, var(--evcc-surface-input));
  }

  .evcc-saved-zones-item--disabled {
    opacity: 0.5;
  }

  .evcc-saved-zones-item-main {
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    flex: 1 1 auto;
    cursor: pointer;
  }

  .evcc-saved-zones-check {
    flex: 0 0 auto;
    align-self: center;
    width: 16px;
    height: 16px;
    accent-color: var(--evcc-accent, #4c9be8);
    cursor: pointer;
  }

  .evcc-saved-zones-item-name {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--evcc-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .evcc-saved-zones-area {
    font-size: 0.74rem;
    color: var(--evcc-text-muted);
    white-space: nowrap;
  }

  .evcc-saved-zones-item-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .evcc-saved-zones-roomsel {
    font-size: 0.76rem;
    padding: 4px 6px;
    border-radius: 8px;
    border: 1px solid var(--evcc-border-default);
    background: var(--evcc-surface-input, #222831);
    color: var(--evcc-text-primary);
    max-width: 150px;
  }

  .evcc-saved-zones-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  .evcc-saved-zones-cap-warn {
    font-size: 0.74rem;
    font-weight: 600;
    color: var(--evcc-sem-error);
  }

  .evcc-saved-zones-drawbtn {
    align-self: flex-start;
    font-weight: 700;
  }

  .evcc-saved-zones-draw {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 10px 12px;
    border-radius: var(--evcc-radius-inner, 12px);
    border: 1px dashed var(--evcc-accent, #4c9be8);
    background: color-mix(in srgb, var(--evcc-accent, #4c9be8) 10%, transparent);
  }
  .evcc-saved-zones-draw-hint {
    font-size: 0.78rem;
    line-height: 1.4;
    color: var(--evcc-text-secondary);
  }
  .evcc-saved-zones-draw-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
`;
