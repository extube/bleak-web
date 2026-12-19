/**
 * The §21.3 questions module (lib/notext/questions.ts — pass 7; Concept
 * §20.3): EXACTLY 48 EN + 48 RU business-networking pairs in ONE named
 * module (the §15 single-copy-source rule extended), parity-test exempt
 * like emptyStateCopy (deliberately outside the nt.* table), the RU list
 * the OWNER'S Concept §20.3 list VERBATIM (machine-diffed per item —
 * this file embeds the verbatim array so the diff is permanent), every
 * entry CAPITALIZED and ending with its own trailing `?` (the caption
 * template supplies NO extra `?`, §21.2's reconciliation; the pass-6
 * no-dash/no-?/lowercase pins are superseded — the owner's verbatim
 * items 19/43 carry hyphens), and the pure injectable-rng
 * randomQuestion(locale, rng?) — always-0 → the first question,
 * always→0.999… → the last; a future API-provided list replaces ONLY
 * this module's internals (the seam — zero rendering-path changes).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import * as questionsModule from '../src/lib/notext/questions';
import {
  QUESTIONS_DE,
  QUESTIONS_EN,
  QUESTIONS_ES,
  QUESTIONS_FR,
  QUESTIONS_JA,
  QUESTIONS_PT,
  QUESTIONS_RU,
  QUESTIONS_ZH,
  randomQuestion
} from '../src/lib/notext/questions';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

/** The Concept §20.3 owner list VERBATIM (48 items, embedded — the
 * §21.3 "source pin making the check permanent"): QUESTIONS_RU must
 * equal this array item-by-item. */
const CONCEPT_20_3_VERBATIM: readonly string[] = [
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

describe('§21.3 — exactly 48 EN + 48 RU business-networking pairs', () => {
  it('QUESTIONS_EN and QUESTIONS_RU each carry EXACTLY 48 entries (the length is the module contract; the pass-6 128 pins are rewritten, sanctioned)', () => {
    expect(QUESTIONS_EN).toHaveLength(48);
    expect(QUESTIONS_RU).toHaveLength(48);
  });

  it('the six 2026-12-17 locale pools each carry EXACTLY 48 unique entries and randomQuestion serves them', () => {
    for (const [locale, pool] of [
      ['fr', QUESTIONS_FR],
      ['de', QUESTIONS_DE],
      ['es', QUESTIONS_ES],
      ['pt', QUESTIONS_PT],
      ['zh', QUESTIONS_ZH],
      ['ja', QUESTIONS_JA]
    ] as const) {
      expect(pool, `${locale} pool length`).toHaveLength(48);
      expect(new Set(pool).size, `${locale} pool uniqueness`).toBe(48);
      // the pick routes to the locale's own pool (always-0 rng → the first)
      expect(randomQuestion(locale, () => 0)).toBe(pool[0]);
    }
  });

  it('QUESTIONS_RU equals the Concept §20.3 owner list VERBATIM, item-by-item (the §21.3 machine diff made permanent — the wrapped doc lines re-joined)', () => {
    expect(QUESTIONS_RU).toEqual(CONCEPT_20_3_VERBATIM);
  });

  it('every entry is CAPITALIZED and ends with its own trailing `?` (the §20.2/§21.2 reconciliation: the template must not double it)', () => {
    for (const question of [...QUESTIONS_EN, ...QUESTIONS_RU]) {
      expect(question, question).toMatch(/^[A-ZА-ЯЁ]/);
      expect(question.endsWith('?'), question).toBe(true);
      // no leading/trailing whitespace, no empty entries
      expect(question, question).toBe(question.trim());
      expect(question.length).toBeGreaterThan(0);
    }
  });

  it('no duplicates within a locale and the 48 EN/RU slots pair 1:1 by index', () => {
    expect(new Set(QUESTIONS_EN).size).toBe(48);
    expect(new Set(QUESTIONS_RU).size).toBe(48);
    expect(QUESTIONS_EN.length).toBe(QUESTIONS_RU.length);
  });

  it('the pass-6 everyday-life style pins are SUPERSEDED: the owner verbatim items carry hyphens (19/43) and the old lowercase/no-?/no-dash rules no longer apply to the list (the no-dash rule STAYS for the CAPTION — pinned in notext-empty-state-copy)', () => {
    // the superseded shape is asserted POSITIVELY so a future edit that
    // re-applies the old rules is caught: hyphenated owner items survive
    expect(QUESTIONS_RU).toContain('Кто посоветует бизнес-юриста?');
    expect(QUESTIONS_RU).toContain('Кто поможет проверить бизнес-идею?');
  });
});

describe('§21.3 — randomQuestion(locale, rng?) is PURE with an injectable rng', () => {
  it('rng always 0 → the FIRST question; rng always →0.999… → the LAST question (the pinned floor(rng() × 48) mapping)', () => {
    const zero = (): number => 0;
    const nearOne = (): number => 0.999999;
    expect(randomQuestion('en', zero)).toBe(QUESTIONS_EN[0]);
    expect(randomQuestion('ru', zero)).toBe(QUESTIONS_RU[0]);
    expect(randomQuestion('en', nearOne)).toBe(QUESTIONS_EN[QUESTIONS_EN.length - 1]);
    expect(randomQuestion('ru', nearOne)).toBe(QUESTIONS_RU[QUESTIONS_RU.length - 1]);
  });

  it('a mid-range rng maps to QUESTIONS[floor(rng() × 48)] — verifiable against the array for sample values', () => {
    const samples = [0.5, 0.25, 0.75, 0.1, 0.01, 0.99, 0.3333, 0.007];
    for (const sample of samples) {
      const rng = (): number => sample;
      const idx = Math.floor(sample * 48);
      expect(randomQuestion('en', rng)).toBe(QUESTIONS_EN[idx]);
      expect(randomQuestion('ru', rng)).toBe(QUESTIONS_RU[idx]);
    }
  });

  it('locale selection: any non-RU locale falls back to the EN list (the pinned two-locale shape)', () => {
    const rng = (): number => 0;
    expect(randomQuestion('xx' as 'en' | 'ru', rng)).toBe(QUESTIONS_EN[0]);
  });

  it('with no rng argument the default Math.random always returns a real list entry (the production pick is never undefined)', () => {
    for (const locale of ['en', 'ru'] as const) {
      for (let i = 0; i < 50; i++) {
        const picked = randomQuestion(locale);
        expect(locale === 'ru' ? QUESTIONS_RU : QUESTIONS_EN).toContain(picked);
      }
    }
  });

  it('the module is PURE — no fetch, no storage access, no POST (the sweep custody rule; source-pinned)', () => {
    expect(Object.keys(questionsModule).sort()).toEqual([
      'QUESTIONS_DE',
      'QUESTIONS_EN',
      'QUESTIONS_ES',
      'QUESTIONS_FR',
      'QUESTIONS_JA',
      'QUESTIONS_PT',
      'QUESTIONS_RU',
      'QUESTIONS_ZH',
      'randomQuestion'
    ]);
    // EmptyStateLocale rides along as a type-only re-export (erased at
    // runtime — not in the keys above). The source carries NO network,
    // storage or persistence machinery at all: the seam is a plain
    // constant swap. (Comments stripped first — the seam rationale
    // legitimately MENTIONS a future fetch.)
    const source = readFileSync(
      join(WEB_ROOT, 'src/lib/notext/questions.ts'),
      'utf8'
    ).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(source).not.toMatch(/\bfetch\b/);
    expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB/);
    expect(source).not.toMatch(/\.post\(|XMLHttpRequest|WebSocket/);
  });
});
