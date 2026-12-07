/**
 * The §21.2 empty-state caption module (lib/notext/emptyStateCopy.ts —
 * pass 7; Concept §20.2): the OWNER'S VERBATIM wording (RU — do not
 * polish; EN reference translation) as {question} templates in ONE
 * place, hardcoded OUTSIDE the nt.* i18n table (the parity exemption
 * carried over, §15.3/§21.6), ZERO hyphens/dashes/mid-dots in both
 * locales, ONE flowing paragraph (no \n), the {name} interpolation
 * RETIRED, DOUBLE quotes around the question (the pass-6 single quotes
 * are superseded), NO trailing `?` after the slot (the questions carry
 * their own — the template must not double it, §21.2a), and the
 * emptyStateCaption(question, locale) / emptyStateCaptionParts(locale)
 * injection seam (the single-copy-source rule intact; the module test
 * invariant emptyStateCaption(q, locale) === intro + q + outro). The
 * intro carries the U+2060 WORD-JOINER glue (§21.2b) so the opening
 * quote is never orphaned at a line end.
 */
import { describe, expect, it } from 'vitest';
import * as emptyStateCopyModule from '../src/lib/notext/emptyStateCopy';
import {
  emptyStateCaption,
  emptyStateCaptionParts,
  CAPTION_EN,
  CAPTION_RU
} from '../src/lib/notext/emptyStateCopy';

/** The §21.2a re-worded templates: double quotes, NO trailing ? after
 * the slot (the questions carry their own ?, §21.3). */
const EN_EXACT =
  'Hi! I\'m your digital twin. With me you can quickly find useful contacts, new acquaintances or suitable business partners! To start, ask: "{question}"';

const RU_EXACT =
  'Привет! Я твой цифровой двойник. С помощью меня ты можешь быстрее найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! А для начала спроси: "{question}"';

/** The §21.2b word-joiner glue (an explicit escape — the invisible
 * character is asserted through its codepoint, never as a raw glyph). */
const WJ = '\u2060';

/** The §17.4 rule carried over (§21.2 keeps it for the CAPTION): NO
 * hyphen `-`, en/em dash, mid-dot `·` (or any other dash-family
 * character) anywhere in the copy — checked over the whole Unicode dash
 * range plus the mid-dot separator. (SUPERSEDED for the LIST content —
 * the owner's verbatim questions carry hyphens; pinned in
 * notext-questions.test.ts.) */
const DASH_LIKE = /[\u002D\u058A\u1806\u2010-\u2015\u2043\u2212\u2796\uFE58\u00B7]/;

describe('§21.2a — the caption module carries the re-worded owner wording VERBATIM', () => {
  it('CAPTION_EN / CAPTION_RU carry the exact DESIGN §21.2a copy verbatim (both locales ship at once)', () => {
    expect(CAPTION_EN).toBe(EN_EXACT);
    expect(CAPTION_RU).toBe(RU_EXACT);
  });

  it('DOUBLE quotes around the question in BOTH locales — no single-quote rendering remains around the slot (the pass-6 \' quotes are superseded)', () => {
    expect(CAPTION_EN).toContain('ask: "{question}"');
    expect(CAPTION_RU).toContain('спроси: "{question}"');
    // the old single-quote shapes are gone
    expect(CAPTION_EN).not.toContain('\'{question}');
    expect(CAPTION_EN).not.toContain('{question}\'');
    expect(CAPTION_RU).not.toContain('\'{question}');
    expect(CAPTION_RU).not.toContain('{question}\'');
  });

  it('the template does NOT append a `?` after the slot — the questions carry their own trailing ? (§21.2a reconciliation; the rendered caption contains exactly the question\'s own one ?)', () => {
    expect(CAPTION_EN.endsWith('{question}?"')).toBe(false);
    expect(CAPTION_RU.endsWith('{question}?"')).toBe(false);
    expect(CAPTION_EN.endsWith('{question}"')).toBe(true);
    expect(CAPTION_RU.endsWith('{question}"')).toBe(true);
    // the rendered caption: a ?-terminated question adds exactly its own
    // one ? and nothing else
    const ruQuestion = 'С кем обсудить мой стартап?';
    const rendered = emptyStateCaption(ruQuestion, 'ru');
    expect((rendered.match(/\?/g) ?? []).length).toBe(1);
    // the WJ glue rides between the opening quote and the question's
    // first word (§21.2b)
    expect(rendered).toBe(
      'Привет! Я твой цифровой двойник. С помощью меня ты можешь быстрее найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! А для начала спроси: "' + WJ + 'С кем обсудить мой стартап?"'
    );
    // a ?-less question renders without one being added either
    const enRendered = emptyStateCaption('no mark here', 'en');
    expect((enRendered.match(/\?/g) ?? []).length).toBe(0);
  });

  it('ONE flowing paragraph per locale — NO \\n in the constants, exactly ONE {question} slot each', () => {
    expect(CAPTION_EN).not.toContain('\n');
    expect(CAPTION_RU).not.toContain('\n');
    expect((CAPTION_EN.match(/\{question\}/g) ?? []).length).toBe(1);
    expect((CAPTION_RU.match(/\{question\}/g) ?? []).length).toBe(1);
  });

  it('ZERO hyphens/dashes/mid-dots in BOTH locales (the §17.4 no-dash rule stays for the CAPTION templates — the questions are exempt per §21.3)', () => {
    expect(DASH_LIKE.test(CAPTION_EN)).toBe(false);
    expect(DASH_LIKE.test(CAPTION_RU)).toBe(false);
    // and the rendered caption is dash-free too (with a dash-free
    // question)
    expect(DASH_LIKE.test(emptyStateCaption('Who can I ask?', 'en'))).toBe(false);
    expect(DASH_LIKE.test(emptyStateCaption('Кто разбирается?', 'ru'))).toBe(false);
  });

  it('the {name} agent interpolation is GONE — the caption does not name the agent (carried over from pass 6)', () => {
    expect(CAPTION_EN).not.toContain('{name}');
    expect(CAPTION_RU).not.toContain('{name}');
    expect(CAPTION_EN).not.toContain('A2A');
    expect(CAPTION_RU).not.toContain('A2A');
  });

  it('emptyStateCaption(question, locale) renders the full string with the slot replaced — the module invariant is intro + question + outro (the old …+ \'?\' +… invariant is rewritten, §21.2a)', () => {
    for (const locale of ['en', 'ru'] as const) {
      const { intro, outro } = emptyStateCaptionParts(locale);
      const question = locale === 'ru' ? 'Кто может стать наставником?' : 'Who could become a mentor?';
      expect(emptyStateCaption(question, locale)).toBe(intro + question + outro);
    }
  });

  it('emptyStateCaptionParts(locale) splits at the {question} slot: intro through the opening " PLUS the U+2060 word-joiner glue, outro the closing " — the module invariant holds', () => {
    for (const locale of ['en', 'ru'] as const) {
      const { intro, outro } = emptyStateCaptionParts(locale);
      // the glue is present at the exact seam where the orphan could
      // form (§21.2b — asserted through the codepoint, never as a glyph)
      expect(intro.endsWith('"' + WJ)).toBe(true);
      // the opening quote itself is a DOUBLE quote
      expect(intro.endsWith('"' + WJ) && !intro.endsWith("'" + WJ)).toBe(true);
      // outro = the closing " only
      expect(outro).toBe('"');
      expect(outro).not.toContain(WJ);
      expect(outro).not.toContain('?'); // no ? belongs to either part
      // the parts reassemble into the exact template (modulo the glue —
      // intro minus the WJ + slot + outro === the template)
      expect(intro.slice(0, -WJ.length) + '{question}' + outro).toBe(
        locale === 'ru' ? RU_EXACT : EN_EXACT
      );
    }
  });

  it('the glue is IDENTICAL in both locales and dynamic-safe — the same U+2060 codepoint regardless of which question\'s first word follows', () => {
    const enIntro = emptyStateCaptionParts('en').intro;
    const ruIntro = emptyStateCaptionParts('ru').intro;
    expect(enIntro.endsWith(WJ)).toBe(true);
    expect(ruIntro.endsWith(WJ)).toBe(true);
    // the character immediately before the question's first word in the
    // RENDERED string (for any question) is the glue, then the quote —
    // i.e. quote + first word are one unbreakable unit
    for (const question of [
      'Who can I discuss my startup with?',
      'Кто работает в здравоохранении?',
      'С кем обсудить карьеру в продакт-менеджменте?'
    ]) {
      for (const locale of ['en', 'ru'] as const) {
        const { intro, outro } = emptyStateCaptionParts(locale);
        const caption = emptyStateCaption(question, locale);
        const at = caption.length - question.length - outro.length;
        expect(caption.slice(0, at)).toBe(intro);
        expect(caption.charAt(at - 1)).toBe(WJ);
        expect(caption.charAt(at - 2)).toBe('"');
      }
    }
  });

  it('locale selection: any non-RU locale falls back to EN (the pinned two-locale shape)', () => {
    // the rendered caption carries the glue (intro + q + outro), so the
    // expected string is the template with the WJ injected after the
    // opening quote
    expect(emptyStateCaption('Who can I ask?', 'xx' as 'en' | 'ru')).toBe(
      EN_EXACT.replace('{question}', 'Who can I ask?').replace('ask: "', 'ask: "' + WJ)
    );
    expect(emptyStateCaptionParts('xx' as 'en' | 'ru').intro).toBe(
      emptyStateCaptionParts('en').intro
    );
  });

  it('the module is the rendering path’s only dependency — an API- or persona-provided caption would replace the constants’ source with no rendering-path changes (the §15.1 seam)', () => {
    // the module exports exactly the pinned surface: the two constants +
    // the two functions (no fetch, no i18n-table read; EmptyStateLocale
    // is a type-only export, erased at runtime)
    expect(Object.keys(emptyStateCopyModule).sort()).toEqual([
      'CAPTION_EN',
      'CAPTION_RU',
      'emptyStateCaption',
      'emptyStateCaptionParts'
    ]);
  });
});
