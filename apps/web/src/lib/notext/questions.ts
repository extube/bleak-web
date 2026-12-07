/**
 * The §21.3 random-question module (DESIGN §21.3, pass 7; Concept §20.3):
 * the hardcoded question list for the empty-state caption — EXACTLY 48
 * business-networking questions (the OWNER'S Concept §20.3 list VERBATIM
 * in RU + the matching 48-item EN reference translation, DESIGN §21.3's
 * table), ONE named module (the §15 single-copy-source rule extended to
 * the list). Every entry is CAPITALIZED and ends with its own trailing
 * `?` (the caption template supplies NO extra `?` — §21.2's
 * reconciliation). The no-dash rule is SUPERSEDED for the list content:
 * the owner's verbatim items 19 and 43 contain hyphens
 * (бизнес-юриста / бизнес-идею; the EN mirrors them).
 *
 * Like emptyStateCopy, the list is deliberately OUTSIDE the `nt.*` i18n
 * table (parity-test exempt), NOT persisted, NOT POSTed, NOT part of
 * server truth — hardcoded local copy in ONE place.
 *
 * The seam (pinned): when a future API- or persona-provided question
 * list replaces the constants, ONLY this module's internals change (a
 * fetch/config read instead of the arrays) — zero rendering-path
 * changes. `randomQuestion`'s signature is the only contract the
 * rendering path depends on.
 */
import type { EmptyStateLocale } from './emptyStateCopy';

export type { EmptyStateLocale };

export const QUESTIONS_EN: readonly string[] = [
  'Who can I discuss my startup with?',
  'Who can recommend a marketer?',
  'Who works in green energy?',
  'Who can I discuss foreign markets with?',
  'Who has recently launched a business?',
  'Who could become a partner in EdTech?',
  'Who can I discuss product design with?',
  'Who understands investments?',
  'Who is interested in artificial intelligence?',
  'Who can help launch a podcast?',
  'Who is building an early-stage startup?',
  'Where can I find a technical co-founder?',
  'Who works in healthcare?',
  'Who can I discuss a consulting career with?',
  'Who can help promote a product?',
  'Who does user research?',
  'Who works with machine learning?',
  'Who can I discuss team hiring with?',
  'Who can recommend a business lawyer?',
  'Who understands international sales?',
  'Who can I discuss a product management career with?',
  'Who has recently changed careers?',
  'Who works in the nonprofit sector?',
  'Who understands business finance?',
  'Who could benefit from my service?',
  'Who can I discuss a personal brand with?',
  'Who organizes professional meetups?',
  'Who could become a mentor?',
  'Who can I discuss a game industry career with?',
  'Who can help prepare for an interview?',
  'Who works on an international team?',
  'Who understands e-commerce?',
  'Who can help with app design?',
  'Who can I discuss a university partnership with?',
  'Who knows how to attract the first users?',
  'Who works in cybersecurity?',
  'Who can I discuss entering the US market with?',
  'Who can recommend a PR specialist?',
  'Who is developing social projects?',
  'Who has scaled their business?',
  'Who is interested in a sustainability project?',
  'Who can I discuss business automation with?',
  'Who can help validate a business idea?',
  'Who does venture investing?',
  'Who understands real estate?',
  'Who can I discuss a data analytics career with?',
  'Who is ready to co-host an event?',
  'Who can introduce me to the right specialists?'
];

/** The owner's Concept §20.3 list VERBATIM (the doc-line wraps re-joined
 * with single spaces; the §21.3 machine diff — re-run by the worker and
 * pinned in tests/notext-questions.test.ts — makes this permanent). */
export const QUESTIONS_RU: readonly string[] = [
  'С кем обсудить мой стартап?',
  'Кто посоветует маркетолога?',
  'Кто работает в зелёной энергетике?',
  'С кем обсудить зарубежные рынки?',
  'Кто недавно запустил бизнес?',
  'Кто станет партнёром в EdTech?',
  'С кем обсудить продуктовый дизайн?',
  'Кто разбирается в инвестициях?',
  'Кто интересуется искусственным интеллектом?',
  'Кто поможет запустить подкаст?',
  'Кто развивает стартап на ранней стадии?',
  'Где найти технического сооснователя?',
  'Кто работает в здравоохранении?',
  'С кем обсудить карьеру в консалтинге?',
  'Кто поможет продвинуть продукт?',
  'Кто занимается исследованиями пользователей?',
  'Кто работает с машинным обучением?',
  'С кем обсудить найм команды?',
  'Кто посоветует бизнес-юриста?',
  'Кто разбирается в международных продажах?',
  'С кем обсудить карьеру в продакт-менеджменте?',
  'Кто недавно сменил профессию?',
  'Кто работает в некоммерческом секторе?',
  'Кто разбирается в финансах бизнеса?',
  'Кому может быть полезен мой сервис?',
  'С кем обсудить личный бренд?',
  'Кто организует профессиональные встречи?',
  'Кто может стать наставником?',
  'С кем обсудить карьеру в игровой индустрии?',
  'Кто поможет подготовиться к собеседованию?',
  'Кто работает в международной команде?',
  'Кто разбирается в электронной коммерции?',
  'Кто поможет с дизайном приложения?',
  'С кем обсудить партнёрство с университетом?',
  'Кто знает, как привлечь первых пользователей?',
  'Кто работает в кибербезопасности?',
  'С кем обсудить выход на рынок США?',
  'Кто посоветует PR-специалиста?',
  'Кто развивает социальные проекты?',
  'Кто масштабировал свой бизнес?',
  'Кому интересен проект об устойчивом развитии?',
  'С кем обсудить автоматизацию бизнеса?',
  'Кто поможет проверить бизнес-идею?',
  'Кто занимается венчурными инвестициями?',
  'Кто разбирается в недвижимости?',
  'С кем обсудить карьеру в аналитике данных?',
  'Кто готов провести совместное мероприятие?',
  'Кто познакомит меня с нужными специалистами?'
];

/** The pure random pick: `idx = floor(rng() * QUESTIONS.length)` over
 * the locale's list; the rng is INJECTABLE for tests (rng() ∈ [0,1) —
 * always 0 → the first question, always →0.999… → the last). Default is
 * Math.random. The module is PURE: no fetch, no storage, no POST. */
export function randomQuestion(
  locale: EmptyStateLocale,
  rng: () => number = Math.random
): string {
  const questions = locale === 'ru' ? QUESTIONS_RU : QUESTIONS_EN;
  const idx = Math.floor(rng() * questions.length);
  const picked = questions[Math.max(0, Math.min(idx, questions.length - 1))];
  if (picked === undefined) throw new Error('randomQuestion: the question list is empty');
  return picked;
}
