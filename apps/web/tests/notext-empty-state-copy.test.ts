/**
 * The §20.3.1 empty-state caption module (lib/notext/emptyStateCopy.ts —
 * pass 6; Concept §19.3): the OWNER'S VERBATIM wording (RU — do not
 * polish; EN reference translation) as {question} templates in ONE
 * place, hardcoded OUTSIDE the nt.* i18n table (the parity exemption
 * carried over, §15.3/§20.5), ZERO hyphens/dashes/mid-dots in both
 * locales, ONE flowing paragraph (no \n), the {name} interpolation
 * RETIRED, and the emptyStateCaption(question, locale) /
 * emptyStateCaptionParts(locale) injection seam (the single-copy-source
 * rule intact; the module test invariant
 * emptyStateCaption(q, locale) === intro + q + '?' + outro).
 */
import { describe, expect, it } from 'vitest';
import * as emptyStateCopyModule from '../src/lib/notext/emptyStateCopy';
import {
  emptyStateCaption,
  emptyStateCaptionParts,
  CAPTION_EN,
  CAPTION_RU
} from '../src/lib/notext/emptyStateCopy';

const EN_EXACT =
  "Hi! I'm your digital twin. With me you can quickly find useful contacts, new acquaintances or suitable business partners! To start, ask: '{question}?'";

const RU_EXACT =
  "Привет! Я твой цифровой двойник. С помощью меня ты можешь быстрее найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! А для начала спроси: '{question}?'";

/** The §17.4 rule carried over (§20.3): NO hyphen `-`, en/em dash,
 * mid-dot `·` (or any other dash-family character) anywhere in the
 * copy — checked over the whole Unicode dash range plus the mid-dot
 * separator. */
const DASH_LIKE = /[\u002D\u058A\u1806\u2010-\u2015\u2043\u2212\u2796\uFE58\u00B7]/;

describe('§20.3.1 — the caption module carries the owner wording VERBATIM', () => {
  it('CAPTION_EN / CAPTION_RU carry the exact DESIGN §20.3.1 copy verbatim (both locales ship at once)', () => {
    expect(CAPTION_EN).toBe(EN_EXACT);
    expect(CAPTION_RU).toBe(RU_EXACT);
  });

  it('ONE flowing paragraph per locale — NO \\n in the constants, exactly ONE {question} slot each (§20.3.1 pinned)', () => {
    expect(CAPTION_EN).not.toContain('\n');
    expect(CAPTION_RU).not.toContain('\n');
    expect((CAPTION_EN.match(/\{question\}/g) ?? []).length).toBe(1);
    expect((CAPTION_RU.match(/\{question\}/g) ?? []).length).toBe(1);
    // the `?` and the closing `'` after the slot belong to the template
    expect(CAPTION_EN.endsWith("{question}?'")).toBe(true);
    expect(CAPTION_RU.endsWith("{question}?'")).toBe(true);
  });

  it('ZERO hyphens/dashes/mid-dots in BOTH locales (the §17.4 no-dash rule carries over to the new copy)', () => {
    expect(DASH_LIKE.test(CAPTION_EN)).toBe(false);
    expect(DASH_LIKE.test(CAPTION_RU)).toBe(false);
    // and the rendered caption is dash-free too (with a dash-free
    // question — the questions module is dash-free, pinned separately)
    expect(DASH_LIKE.test(emptyStateCaption('find a coach', 'en'))).toBe(false);
    expect(DASH_LIKE.test(emptyStateCaption('найди тренера', 'ru'))).toBe(false);
  });

  it('the {name} agent interpolation is GONE — the new caption does not name the agent (§20.3.1)', () => {
    expect(CAPTION_EN).not.toContain('{name}');
    expect(CAPTION_RU).not.toContain('{name}');
    // the old §17.4 copy is superseded: neither the greeting nor the
    // A2A-network phrasing appears anywhere
    expect(CAPTION_EN).not.toContain('{name}.');
    expect(CAPTION_EN).not.toContain('A2A');
    expect(CAPTION_RU).not.toContain('A2A');
  });

  it('emptyStateCaption(question, locale) renders the full verbatim string with the slot replaced — the old {name} signature is REPLACED (no dead parameter)', () => {
    expect(emptyStateCaption('find a boxing coach near me', 'en')).toBe(
      EN_EXACT.replace('{question}', 'find a boxing coach near me')
    );
    expect(emptyStateCaption('найди тренера по боксу рядом со мной', 'ru')).toBe(
      RU_EXACT.replace('{question}', 'найди тренера по боксу рядом со мной')
    );
    // a question with a trailing ? is not double-punctuated by the
    // module — the template's ? always follows the slot as-is
    expect(emptyStateCaption('?', 'en')).toBe(EN_EXACT.replace('{question}', '?'));
  });

  it('emptyStateCaptionParts(locale) splits at the {question} slot: intro through the opening quote, outro the closing quote — the module invariant holds', () => {
    for (const locale of ['en', 'ru'] as const) {
      const { intro, outro } = emptyStateCaptionParts(locale);
      // intro = everything through the opening ' (…To start, ask: ' /
      // …спроси: '), outro = the closing '
      expect(intro.endsWith("'")).toBe(true);
      expect(outro).toBe("'");
      expect(outro).not.toContain('?'); // the ? belongs to neither part
      // the module test invariant (§20.3.1)
      expect(emptyStateCaption('find a piano tuner', locale)).toBe(
        intro + 'find a piano tuner' + '?' + outro
      );
      // and the parts reassemble into the exact template
      expect(intro + '{question}' + '?' + outro).toBe(
        locale === 'ru' ? RU_EXACT : EN_EXACT
      );
    }
  });

  it('locale selection: any non-RU locale falls back to EN (the pinned two-locale shape)', () => {
    expect(emptyStateCaption('find a coach', 'xx' as 'en' | 'ru')).toBe(
      EN_EXACT.replace('{question}', 'find a coach')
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
