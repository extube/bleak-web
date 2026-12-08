/**
 * The /record intro block copy (UI24-02, Concept §26.1): the SAME block
 * as the new-chat empty state — image + text + rotating questions —
 * rendered between the /record page header and the form, in BOTH auth
 * states (Q2). The wording is the Concept §26.1 VERBATIM text carried by
 * the NEW i18n key `nt.record.block.text` (RU is the owner text — do not
 * polish; EN is the reference translation), so the copy lives INSIDE the
 * parity-checked nt.* table — unlike the /harness empty-state caption,
 * whose hardcoded constants (lib/notext/emptyStateCopy.ts) stay untouched
 * here (two different surfaces, two different copies).
 *
 * The pass-8 GLUE rules carry over STRUCTURALLY (DESIGN §22.4.2): the
 * module splits the template at the LEAD («Например:» / "For example:")
 * so the lead is its OWN part — the trailing colon lives inside the lead,
 * the same unit the component wraps (with the rotator) in the nowrap
 * `.glue` span; the question renders BARE after it (no quotes, the
 * owner's 2026-12-07 directive). The rendered caption is exactly
 * head + lead + question + outro, with `outro` EMPTY.
 *
 * Injection seam (the emptyStateCopy shape, pinned):
 * `recordBlockCaptionParts(locale)` is the ONLY thing the /record page
 * consumes. The module never fetches, persists or POSTs — local-only
 * display copy (the questions are display-only on /record, Q3).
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
 * the §26.1 verbatim flow), `lead` = the colon-bearing glue text,
 * `outro` = the EMPTY tail (no-quotes owner directive 2026-12-07). */
export function recordBlockCaptionParts(
  locale: Locale
): { head: string; lead: string; outro: string } {
  const lead = locale === 'ru' ? LEAD_RU : LEAD_EN;
  const template = translate(locale, 'nt.record.block.text' as MessageKey);
  const leadStart = template.indexOf(lead.trimEnd());
  if (leadStart < 0) return { head: template, lead: '', outro: '' };
  return {
    head: template.slice(0, leadStart),
    lead: template.slice(leadStart),
    outro: ''
  };
}
