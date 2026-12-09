/**
 * The /record intro block copy (UI24-02, Concept §30.1 — pass 13, was
 * §26.1): the SAME block as the new-chat empty state — image + text +
 * the rotating faces — rendered between the /record page header and the
 * form, in BOTH auth states (Q2). The wording is the Concept §30.1
 * VERBATIM text carried by the i18n key `nt.record.block.text` (RU is
 * the owner text — do not polish; EN is the reference translation), so
 * the copy lives INSIDE the parity-checked nt.* table — unlike the
 * /harness empty-state caption, whose hardcoded constants
 * (lib/notext/emptyStateCopy.ts) stay untouched here (two different
 * surfaces, two different copies).
 *
 * The pass-8 GLUE rules carry over STRUCTURALLY (DESIGN §22.4.2): the
 * module splits the template at the LEAD («Например:» / "For example:")
 * so the lead is its OWN part — the trailing colon lives inside the lead,
 * the same unit the component wraps (with the rotator) in the nowrap
 * `.glue` span; the faces render BARE after it (no quotes, the owner's
 * 2026-12-07 directive). The template's `{link}` slot (Concept §30.1)
 * marks the ROTATOR's position — the module collapses it (`translate(…,
 * { link: '' })`), so the rendered caption is exactly
 * head + lead + face-content, the `{link}` position occupied by the
 * rotator (DESIGN §27.1/§27.2; the pass-13 faces are REAL agent
 * addresses, not questions).
 *
 * Injection seam (the emptyStateCopy shape, pinned):
 * `recordBlockCaptionParts(locale)` is the ONLY thing the /record page
 * consumes. The module never fetches, persists or POSTs — local-only
 * display copy (the page fetches the directory; §27.3).
 */
import { translate, type Locale, type MessageKey } from '#lib/i18n/locale';

/** The pass-8 glue lead shapes (§22.4.2) — the same units the /harness
 * module carries; redeclared locally so the /harness copy constants stay
 * untouched (the /record key owns its verbatim text in the nt.* table). */
const LEAD_EN = 'For example: ';
const LEAD_RU = 'Например: ';

/** The caption template split at the glue lead into the THREE parts the
 * component renders: `head` = everything before the lead (wraps freely,
 * OUTSIDE the glue span; the space before «Например» stays in the head —
 * the §30.1 verbatim flow), `lead` = the colon-bearing glue text,
 * `outro` = the EMPTY tail (no-quotes owner directive 2026-12-07). The
 * `{link}` slot (§30.1) is collapsed BEFORE the split — the rotator
 * occupies its position (§27.2), so head + lead + face-content is the
 * whole rendered caption. */
export function recordBlockCaptionParts(
  locale: Locale
): { head: string; lead: string; outro: string } {
  const lead = locale === 'ru' ? LEAD_RU : LEAD_EN;
  const template = translate(locale, 'nt.record.block.text' as MessageKey, { link: '' });
  const leadStart = template.indexOf(lead.trimEnd());
  if (leadStart < 0) return { head: template, lead: '', outro: '' };
  return {
    head: template.slice(0, leadStart),
    lead: template.slice(leadStart),
    outro: ''
  };
}
