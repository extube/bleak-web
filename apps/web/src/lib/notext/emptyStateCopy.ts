/**
 * The empty-state caption (DESIGN §20.3.1, pass 6; Concept §19.3): the
 * ONLY onboarding surface of the sessions dialog — the informational
 * copy under the 96px mascot in the empty-state backdrop. The wording is
 * the OWNER'S VERBATIM caption (RU below is the owner text — do not
 * polish; EN is the reference translation). ONE flowing paragraph, NO
 * `\n` in the constants, dash-free (no `-`, `–`, `—`, no mid-dot `·` —
 * the §17.4 no-dash rule carries over). The caption carries a `{question}`
 * slot filled with ONE random question from lib/notext/questions.ts;
 * the `?` and the closing `'` after the slot belong to the template. The
 * old `{name}` agent interpolation is RETIRED (the new caption does not
 * name the agent).
 *
 * HARDCODED for now, in ONE place: the copy lives in the CAPTION_EN /
 * CAPTION_RU constants below (owner-directive — deliberately OUTSIDE the
 * `nt.*` i18n table; the i18n parity test exempts this module, DESIGN
 * §14.5/§15.3/§20.5 rule).
 *
 * Injection seam (pinned): `emptyStateCaption(question, locale)` and
 * `emptyStateCaptionParts(locale)` are the ONLY things the rendering
 * path consumes (the page passes the intro/outro parts to
 * ChatEmptyState — the module's only consumer). When a future API- or
 * persona-provided caption replaces the constants, ONLY this module's
 * internals change (a fetch/config read instead of the constants) —
 * zero rendering-path changes. The caption is NOT persisted, NOT POSTed
 * and not part of server truth (local-only hardcoded copy).
 */

export const CAPTION_EN =
  "Hi! I'm your digital twin. With me you can quickly find useful contacts, new acquaintances or suitable business partners! To start, ask: '{question}?'";

export const CAPTION_RU =
  "Привет! Я твой цифровой двойник. С помощью меня ты можешь быстрее найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! А для начала спроси: '{question}?'";

export type EmptyStateLocale = 'en' | 'ru';

const QUESTION_SLOT = '{question}';

/** The caption template split at the `{question}` slot: `intro` is
 * everything through the opening `'` (…To start, ask: ' / …спроси: '),
 * `outro` is the closing `'`. The `?` between them belongs to NEITHER
 * part — the component (and emptyStateCaption below) inserts it, so the
 * rendered caption is intro + question + '?' + outro and the full
 * clickable text INCLUDING the `?` is what the question button sends
 * (§20.3). */
export function emptyStateCaptionParts(locale: EmptyStateLocale): {
  intro: string;
  outro: string;
} {
  const template = locale === 'ru' ? CAPTION_RU : CAPTION_EN;
  const slot = template.indexOf(QUESTION_SLOT);
  if (slot < 0) return { intro: template, outro: '' };
  const tail = template.slice(slot + QUESTION_SLOT.length);
  return {
    intro: template.slice(0, slot),
    outro: tail.startsWith('?') ? tail.slice(1) : tail
  };
}

/** The full plain caption string for one locale with the question
 * interpolated (test / parity use and the future non-interactive
 * fallback). Module invariant:
 * emptyStateCaption(q, locale) === parts.intro + q + '?' + parts.outro. */
export function emptyStateCaption(question: string, locale: EmptyStateLocale): string {
  const { intro, outro } = emptyStateCaptionParts(locale);
  return intro + question + '?' + outro;
}
