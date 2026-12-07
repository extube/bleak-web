/**
 * The empty-state caption (DESIGN §21.2, pass 7; Concept §20.2): the
 * ONLY onboarding surface of the sessions dialog — the informational
 * copy under the 96px mascot in the empty-state backdrop. The wording is
 * the OWNER'S VERBATIM caption (RU below is the owner text — do not
 * polish; EN is the reference translation). ONE flowing paragraph, NO
 * `\n` in the constants, dash-free (no `-`, `–`, `—`, no mid-dot `·` —
 * the §17.4 no-dash rule carries over). The caption carries a
 * `{question}` slot filled with ONE random question from
 * lib/notext/questions.ts; the questions carry their OWN trailing `?`
 * (§21.3) — the template supplies NO extra `?` (it would double every
 * question mark) and wraps the question in DOUBLE quotes `"` in BOTH
 * locales (the pass-6 single quotes are superseded, §21.2a). The old
 * `{name}` agent interpolation is RETIRED (the caption does not name the
 * agent).
 *
 * HARDCODED for now, in ONE place: the copy lives in the CAPTION_EN /
 * CAPTION_RU constants below (owner-directive — deliberately OUTSIDE the
 * `nt.*` i18n table; the i18n parity test exempts this module, DESIGN
 * §14.5/§15.3/§21.6 rule).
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
  'Hi! I\'m your digital twin. With me you can quickly find useful contacts, new acquaintances or suitable business partners! To start, ask: "{question}"';

export const CAPTION_RU =
  'Привет! Я твой цифровой двойник. С помощью меня ты можешь быстрее найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! А для начала спроси: "{question}"';

export type EmptyStateLocale = 'en' | 'ru';

const QUESTION_SLOT = '{question}';

/** The §21.2b quote-glue: a WORD-JOINER (U+2060, line-break class WJ
 * per UAX #14) appended to the intro so the opening `"` and the
 * question's FIRST WORD form ONE unbreakable unit — the opening quote
 * is NEVER orphaned at a line end (it wraps to the next line together
 * with the first word; the rest of the question keeps wrapping
 * normally). WJ is zero-width (no visual change — an NBSP would insert
 * a visible space; a nowrap wrapper would forbid wrapping INSIDE the
 * question at ~320px), honored by all modern engines, dynamic-safe
 * (applies regardless of which question is picked), identical in both
 * locales, and NOT collapsed by `white-space: pre-line` (it is not a
 * collapsible white-space character). It lives HERE — the single seam
 * the component consumes — so it automatically covers the render,
 * emptyStateCaption, and any future consumer. */
const QUOTE_GLUE = '\u2060';

/** The caption template split at the `{question}` slot: `intro` is
 * everything through the opening `"` PLUS the U+2060 word-joiner glue
 * (…To start, ask: "⁠ / …спроси: "⁠ — the quote + first word of the
 * question are one unbreakable unit, §21.2b), `outro` is the closing
 * `"`. The questions carry their own trailing `?` — NO `?` belongs to
 * either part (the pass-6 `tail.startsWith('?')` strip hack is
 * retired): the rendered caption is exactly intro + question + outro
 * (§21.2a). */
export function emptyStateCaptionParts(locale: EmptyStateLocale): {
  intro: string;
  outro: string;
} {
  const template = locale === 'ru' ? CAPTION_RU : CAPTION_EN;
  const slot = template.indexOf(QUESTION_SLOT);
  if (slot < 0) return { intro: template, outro: '' };
  return {
    intro: template.slice(0, slot) + QUOTE_GLUE,
    outro: template.slice(slot + QUESTION_SLOT.length)
  };
}

/** The full plain caption string for one locale with the question
 * interpolated (test / parity use and the future non-interactive
 * fallback). Module invariant (§21.2a — the old `…+ '?' +…` invariant
 * is rewritten): emptyStateCaption(q, locale) === intro + q + outro. */
export function emptyStateCaption(question: string, locale: EmptyStateLocale): string {
  const { intro, outro } = emptyStateCaptionParts(locale);
  return intro + question + outro;
}
