/**
 * The empty-state caption (DESIGN §22.4.4, pass 8; Concept §21.4.4): the
 * ONLY onboarding surface of the sessions dialog — the informational
 * copy under the 96px mascot in the empty-state backdrop. The wording is
 * THE OWNER'S VERBATIM caption (RU below is the owner text — do not
 * polish; EN is the reference translation). 2026-12-10 owner wording: the
 * {name} slot is RETIRED (the caption no longer names the agent) and the
 * lead is «Просто спроси:» / "Just ask:" — RU below is the owner text. ONE flowing paragraph, NO
 * `\n` in the constants, dash-free (no `-`, `–`, `—`, no mid-dot `·` —
 * the §17.4 no-dash rule carries over). The caption's
 * `{question}` slot is filled with ONE
 * random question from lib/notext/questions.ts; the questions carry
 * their OWN trailing `?` (§21.3) — the template supplies NO extra `?`
 * (it would double every question mark) and NO quotes around the
 * question in EITHER locale (the pass-6 single quotes AND the pass-8
 * double quotes are both retired — owner directive 2026-12-07: the
 * question renders bare).
 *
 * HARDCODED for now, in ONE place: the copy lives in the CAPTION_EN /
 * CAPTION_RU constants below (owner-directive — deliberately OUTSIDE the
 * `nt.*` i18n table; the i18n parity test exempts this module, DESIGN
 * §14.5/§15.3/§21.6 rule).
 *
 * Injection seam (pinned): `emptyStateCaption(question, locale, name)`
 * and `emptyStateCaptionParts(locale, name)` are the ONLY things the
 * rendering path consumes (the page passes the head/lead/outro parts to
 * ChatEmptyState — the module's only consumer). When a future API- or
 * persona-provided caption replaces the constants, ONLY this module's
 * internals change (a fetch/config read instead of the constants) —
 * zero rendering-path changes. The caption is NOT persisted, NOT POSTed
 * and not part of server truth (local-only hardcoded copy).
 *
 * The GLUE is structural, not character-level (DESIGN §22.4.2, pass 8 —
 * the pass-7 U+2060 word-joiner is RETIRED): the joiner lived at the end
 * of the intro TEXT NODE while the question's first word sat inside the
 * button's INLINE BOX — browsers segment text runs independently and
 * treat the cross-run text-node↔inline-element boundary as a generic
 * soft-wrap opportunity, so the WJ's LB12/LB12a prohibition never guarded
 * the join; char-level glue is also one `overflow-wrap: anywhere`
 * relaxation away from defeat. The DOM-level fix lives in the COMPONENT
 * (a .glue span wrapping the lead + the rotator; amended by the owner's
 * 2026-12-07 line-break directive — the component's rotator is display:
 * block, so the lead sits at the END of the intro line, the line ABOVE
 * the question, and the question starts its own line below);
 * this module guarantees it structurally by SPLITTING the template so
 * the lead (`For example: ` / `Например: `) is its OWN part — the
 * trailing colon lives inside the lead, the same unit the component
 * wraps around the question. No U+2060
 * anywhere.
 */

export const CAPTION_EN =
  'Hi! I can help you find useful contacts, new acquaintances or suitable business partners! Just ask: {question}';

export const CAPTION_RU =
  'Привет! Помогу найти полезные контакты, новые знакомства или подходящих партнеров! Просто спроси: {question}';

export const CAPTION_FR =
  'Salut ! Je peux vous aider à trouver des contacts utiles, de nouvelles rencontres ou des partenaires d’affaires adaptés ! Posez simplement : {question}';

export const CAPTION_DE =
  'Hallo! Ich helfe dir, nützliche Kontakte, neue Bekanntschaften oder passende Geschäftspartner zu finden! Frag einfach: {question}';

export const CAPTION_ES =
  '¡Hola! Puedo ayudarte a encontrar contactos útiles, nuevas amistades o socios de negocios adecuados! Solo pregunta: {question}';

export const CAPTION_PT =
  'Oi! Posso te ajudar a encontrar contatos úteis, novas amizades ou parceiros de negócios adequados! Pergunte: {question}';

export const CAPTION_ZH =
  '你好！我可以帮你找到有用的人脉、结识新朋友或找到合适的商务伙伴！直接问：{question}';

export const CAPTION_JA =
  'こんにちは！役立つコンタクト、新しい出会い、適切なビジネスパートナーを見つけるお手伝いをします！聞いてみて：{question}';

/** The 2026-12-17 8-locale rollout: the caption speaks every site locale
 * (the type IS the i18n Locale union; the i18n parity test still exempts
 * this module — the copy stays hardcoded in ONE place). */
export type EmptyStateLocale = 'en' | 'ru' | 'fr' | 'de' | 'es' | 'pt' | 'zh' | 'ja';

const NAME_SLOT = '{name}';
const QUESTION_SLOT = '{question}';

/** The §22.4.2 LEAD segment — the glue span's text (lead + rotator are
 * ONE nowrap unit in the component): the intro's tail through the
 * colon. The trailing colon lives inside the lead, so "the colon must
 * never wrap alone onto the next line" and "the word must immediately
 * follow it" hold STRUCTURALLY (there IS no text-node↔inline-element
 * boundary outside the span). zh/ja use the full-width '：' (no space). */
const LEAD_EN = 'Just ask: ';
const LEAD_RU = 'Просто спроси: ';
const LEAD_FR = 'Posez simplement : ';
const LEAD_DE = 'Frag einfach: ';
const LEAD_ES = 'Solo pregunta: ';
const LEAD_PT = 'Pergunte: ';
const LEAD_ZH = '直接问：';
const LEAD_JA = '聞いてみて：';

const CAPTIONS: Record<EmptyStateLocale, string> = {
  en: CAPTION_EN,
  ru: CAPTION_RU,
  fr: CAPTION_FR,
  de: CAPTION_DE,
  es: CAPTION_ES,
  pt: CAPTION_PT,
  zh: CAPTION_ZH,
  ja: CAPTION_JA
};

const LEADS: Record<EmptyStateLocale, string> = {
  en: LEAD_EN,
  ru: LEAD_RU,
  fr: LEAD_FR,
  de: LEAD_DE,
  es: LEAD_ES,
  pt: LEAD_PT,
  zh: LEAD_ZH,
  ja: LEAD_JA
};

/** The caption template split at the `{question}` slot into the THREE
 * parts the component renders (§22.4.4 — the pass-7 intro/outro
 * two-part shape is superseded): `head` = everything before the lead
 * (wraps freely, OUTSIDE the glue span), `lead` = `For example: ` /
 * `Например: ` (the glue span's text — the component wraps lead +
 * rotator in the nowrap span), `outro` = the EMPTY tail (the no-quotes
 * owner directive 2026-12-07). The `{name}`
 * slot is filled BEFORE the split (the page passes the resolved display
 * name — name, else slug; no name/slug case cannot occur: the empty
 * state renders only with an active agent — no fallback branch). The
 * questions carry their own trailing `?` — NO `?` belongs to any part
 * (the pass-6 strip hack stays retired): the rendered caption is
 * exactly head + lead + question + outro (§21.2a; the outro is EMPTY
 * since the owner's 2026-12-07 no-quotes directive). */
export function emptyStateCaptionParts(
  locale: EmptyStateLocale,
  agentName: string
): { head: string; lead: string; outro: string } {
  const lead = LEADS[locale] ?? LEAD_EN;
  const template = (CAPTIONS[locale] ?? CAPTION_EN).replace(NAME_SLOT, () => agentName);
  const slot = template.indexOf(QUESTION_SLOT);
  if (slot < 0) return { head: template, lead: '', outro: '' };
  const leadStart = slot - lead.length;
  return {
    head: template.slice(0, leadStart),
    lead: template.slice(leadStart, slot),
    outro: template.slice(slot + QUESTION_SLOT.length)
  };
}

/** The full plain caption string for one locale with the name + question
 * interpolated (test / parity use and the future non-interactive
 * fallback). Module invariant (§21.2a — the old `…+ '?' +…` invariant
 * stays rewritten; the pass-7 `intro + q + outro` shape is superseded):
 * emptyStateCaption(q, locale, name) === head + lead + q + outro. */
export function emptyStateCaption(
  question: string,
  locale: EmptyStateLocale,
  agentName: string
): string {
  const { head, lead, outro } = emptyStateCaptionParts(locale, agentName);
  return head + lead + question + outro;
}
