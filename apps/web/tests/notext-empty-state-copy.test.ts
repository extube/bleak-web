/**
 * The §22.4.4 empty-state caption module (lib/notext/emptyStateCopy.ts —
 * pass 8; Concept §21.4.4): the OWNER'S VERBATIM re-worded templates
 * ({name} REINSTATED — name, else slug; "Попроси меня найти…" /
 * "Ask me to find…" — the 2026-12-07 owner wording;
 * "For example:"/"Например:") as {name}+{question} templates in ONE
 * place, hardcoded OUTSIDE the nt.* i18n table (the parity exemption
 * carried over, §15.3/§21.6), ZERO hyphens/dashes/mid-dots in both
 * locales, ONE flowing paragraph (no \n), NO quotes around the
 * question in either locale (the pass-6 single AND the pass-8 double
 * quotes are retired — owner directive 2026-12-07: the question renders
 * bare), NO trailing `?`
 * after the slot (the questions carry their own — the template must not
 * double it, §21.2a), and the emptyStateCaption(question, locale, name)
 * / emptyStateCaptionParts(locale, name) injection seam (the
 * single-copy-source rule intact; the module invariant
 * emptyStateCaption(q, locale, name) === head + lead + q + outro).
 *
 * The GLUE is structural (§22.4.2 — the pass-7 U+2060 word-joiner is
 * RETIRED): the lead (`For example: ` / `Например: `) is its OWN part,
 * the text of the component's nowrap .glue span — the colon lives
 * inside it; NO U+2060 exists anywhere in src (the
 * QUOTE_GLUE constant is gone).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as emptyStateCopyModule from '../src/lib/notext/emptyStateCopy';
import {
  emptyStateCaption,
  emptyStateCaptionParts,
  CAPTION_EN,
  CAPTION_RU
} from '../src/lib/notext/emptyStateCopy';

const WEB_ROOT = process.cwd().endsWith(`${join('apps', 'web')}`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

/** The §22.4.4 re-worded templates VERBATIM (the three owner deltas
 * applied; RU keeps the owner's «партнеров» spelling — do not polish). */
const EN_EXACT =
  'Hi! I\'m {name}. Ask me to find useful contacts, new acquaintances or suitable business partners! For example: {question}';

const RU_EXACT =
  'Привет! Я {name}. Попроси меня найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! Например: {question}';

/** The §17.4 rule carried over (§21.2 keeps it for the CAPTION): NO
 * hyphen `-`, en/em dash, mid-dot `·` (or any other dash-family
 * character) anywhere in the copy — checked over the whole Unicode dash
 * range plus the mid-dot separator. (SUPERSEDED for the LIST content —
 * the owner's verbatim questions carry hyphens; pinned in
 * notext-questions.test.ts.) */
const DASH_LIKE = /[\u002D\u058A\u1806\u2010-\u2015\u2043\u2212\u2796\uFE58\u00B7]/;

describe('§22.4.4 — the caption module carries the re-worded owner wording VERBATIM', () => {
  it('CAPTION_EN / CAPTION_RU carry the exact DESIGN §22.4.4 copy verbatim (both locales ship at once)', () => {
    expect(CAPTION_EN).toBe(EN_EXACT);
    expect(CAPTION_RU).toBe(RU_EXACT);
  });

  it('the owner deltas are in effect ({name} reinstated; "Попроси меня найти…" / "Ask me to find…" — the 2026-12-07 owner wording; "For example:"/"Например:" — the digital-twin sentence and "To start, ask:" are gone)', () => {
    // {name} REINSTATED in both templates
    expect(CAPTION_EN).toContain("{name}");
    expect(CAPTION_RU).toContain('{name}');
    // the digital-twin sentence is gone
    expect(CAPTION_EN).not.toContain('digital twin');
    expect(CAPTION_RU).not.toContain('цифровой двойник');
    // the owner's wording (2026-12-07)
    expect(CAPTION_EN).toContain('Ask me to find useful contacts');
    expect(CAPTION_RU).toContain('Попроси меня найти полезные контакты');
    // the new lead, replacing "To start, ask:"/"А для начала спроси:"
    expect(CAPTION_EN).toContain('For example: {question}');
    expect(CAPTION_RU).toContain('Например: {question}');
    expect(CAPTION_EN).not.toContain('To start, ask');
    expect(CAPTION_RU).not.toContain('А для начала');
    // the old "Помогу тебе быстрее" lead-in is gone
    expect(CAPTION_RU).not.toContain('Помогу тебе');
    // RU «партнеров» verbatim
    expect(CAPTION_RU).toContain('партнеров по бизнесу');
  });

  it('NO quotes around the question in EITHER locale — the pass-6 single AND the pass-8 double quote shapes are both retired (owner directive 2026-12-07: the question renders bare)', () => {
    expect(CAPTION_EN).toContain('For example: {question}');
    expect(CAPTION_RU).toContain('Например: {question}');
    // no quote of any family touches the slot
    expect(CAPTION_EN).not.toContain('"{question}');
    expect(CAPTION_EN).not.toContain('{question}"');
    expect(CAPTION_RU).not.toContain('"{question}');
    expect(CAPTION_RU).not.toContain('{question}"');
    expect(CAPTION_EN).not.toContain('\'{question}');
    expect(CAPTION_EN).not.toContain('{question}\'');
    expect(CAPTION_RU).not.toContain('\'{question}');
    expect(CAPTION_RU).not.toContain('{question}\'');
    expect(CAPTION_EN).not.toContain('“{question}');
    expect(CAPTION_EN).not.toContain('{question}”');
    expect(CAPTION_RU).not.toContain('«{question}');
    expect(CAPTION_RU).not.toContain('{question}»');
  });

  it('the template does NOT append a `?` after the slot — the questions carry their own trailing ? (§21.2a reconciliation; the rendered caption contains exactly the question\'s own one ?)', () => {
    expect(CAPTION_EN.endsWith('{question}?"')).toBe(false);
    expect(CAPTION_RU.endsWith('{question}?"')).toBe(false);
    expect(CAPTION_EN.endsWith('{question}')).toBe(true);
    expect(CAPTION_RU.endsWith('{question}')).toBe(true);
    // the rendered caption: a ?-terminated question adds exactly its own
    // one ? and nothing else
    const ruQuestion = 'С кем обсудить мой стартап?';
    const rendered = emptyStateCaption(ruQuestion, 'ru', 'ada');
    expect((rendered.match(/\?/g) ?? []).length).toBe(1);
    expect(rendered).toBe(
      'Привет! Я ada. Попроси меня найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! Например: С кем обсудить мой стартап?'
    );
    // a ?-less question renders without one being added either
    const enRendered = emptyStateCaption('no mark here', 'en', 'ada');
    expect((enRendered.match(/\?/g) ?? []).length).toBe(0);
  });

  it('ONE flowing paragraph per locale — NO \\n in the constants, exactly ONE {question} slot and ONE {name} slot each', () => {
    expect(CAPTION_EN).not.toContain('\n');
    expect(CAPTION_RU).not.toContain('\n');
    expect((CAPTION_EN.match(/\{question\}/g) ?? []).length).toBe(1);
    expect((CAPTION_RU.match(/\{question\}/g) ?? []).length).toBe(1);
    expect((CAPTION_EN.match(/\{name\}/g) ?? []).length).toBe(1);
    expect((CAPTION_RU.match(/\{name\}/g) ?? []).length).toBe(1);
  });

  it('ZERO hyphens/dashes/mid-dots in BOTH locales (the §17.4 no-dash rule stays for the CAPTION templates — the questions are exempt per §21.3)', () => {
    expect(DASH_LIKE.test(CAPTION_EN)).toBe(false);
    expect(DASH_LIKE.test(CAPTION_RU)).toBe(false);
    // and the rendered caption is dash-free too (with a dash-free
    // question)
    expect(DASH_LIKE.test(emptyStateCaption('Who can I ask?', 'en', 'ada'))).toBe(false);
    expect(DASH_LIKE.test(emptyStateCaption('Кто разбирается?', 'ru', 'ada'))).toBe(false);
  });

  it('emptyStateCaption(question, locale, name) renders the full string with BOTH slots replaced — the module invariant is head + lead + question + outro (the pass-7 intro + q + outro shape is superseded, sanctioned)', () => {
    for (const locale of ['en', 'ru'] as const) {
      const { head, lead, outro } = emptyStateCaptionParts(locale, 'ada');
      const question = locale === 'ru' ? 'Кто может стать наставником?' : 'Who could become a mentor?';
      expect(emptyStateCaption(question, locale, 'ada')).toBe(head + lead + question + outro);
    }
  });

  it('emptyStateCaptionParts(locale, name) fills {name} BEFORE the split and splits at the {question} slot: head before the lead, lead = For example:  / Например:  (the glue span\'s text), outro EMPTY (the no-quotes owner directive) — the parts reassemble into the exact template', () => {
    for (const locale of ['en', 'ru'] as const) {
      const parts = emptyStateCaptionParts(locale, 'ada');
      const template = (locale === 'ru' ? RU_EXACT : EN_EXACT).replace('{name}', 'ada');
      // the lead is the pinned glue text (§22.4.2) — colon, no quote
      expect(parts.lead).toBe(locale === 'ru' ? 'Например: ' : 'For example: ');
      // outro = empty since the 2026-12-07 no-quotes directive
      expect(parts.outro).toBe('');
      expect(parts.outro).not.toContain('?'); // no ? belongs to any part
      // the parts reassemble into the exact template
      expect(parts.head + parts.lead + '{question}' + parts.outro).toBe(template);
      // the head ends at the lead (everything before "For example:")
      expect(parts.head).toBe(
        locale === 'ru'
          ? 'Привет! Я ada. Попроси меня найти полезные контакты, новые знакомства или подходящих партнеров по бизнесу! '
          : "Hi! I'm ada. Ask me to find useful contacts, new acquaintances or suitable business partners! "
      );
    }
  });

  it('the {name} fallback chain is the CALLER\'s (name else slug): the module fills the slot with the passed display name verbatim, with no extra fallback branch (the empty state renders only with an active agent)', () => {
    // a non-empty name goes in verbatim (the page passes name-else-slug)
    expect(emptyStateCaptionParts('en', 'Ada Lovelace').head).toContain("I'm Ada Lovelace.");
    expect(emptyStateCaptionParts('ru', 'Ada Lovelace').head).toContain('Я Ada Lovelace.');
    // a slug passed as the display name is filled the same way
    expect(emptyStateCaptionParts('en', 'ada-2').head).toContain("I'm ada-2.");
  });

  it('the glue is STRUCTURAL — NO U+2060 word-joiner remains anywhere in src and the QUOTE_GLUE constant is gone (the pass-7 mechanism retired, §22.4.2)', () => {
    // the module's own source carries no WJ and no QUOTE_GLUE
    const moduleSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/notext/emptyStateCopy.ts'),
      'utf8'
    );
    expect(moduleSrc).not.toContain('QUOTE_GLUE');
    // a whole-src sweep over the TEXT sources: no U+2060 anywhere
    // (binary assets under src/lib/assets are not text and are skipped)
    const TEXT_EXT = /\.(ts|svelte|css|scss|html|js)$/;
    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) out.push(...walk(full));
        else if (TEXT_EXT.test(full)) out.push(full);
      }
      return out;
    };
    let swept = 0;
    for (const file of walk(join(WEB_ROOT, 'src'))) {
      swept += 1;
      const src = readFileSync(file, 'utf8');
      expect(src, `${file} still carries U+2060`).not.toContain('\u2060');
    }
    // the sweep is not vacuous (it covers the caption module itself)
    expect(swept).toBeGreaterThan(50);
    // and no rendered part carries the joiner (byte-level)
    const parts = emptyStateCaptionParts('en', 'ada');
    expect(parts.head + parts.lead + parts.outro).not.toContain('\u2060');
    expect(emptyStateCaption('Q?', 'ru', 'ada')).not.toContain('\u2060');
  });

  it('locale selection: any non-RU locale falls back to EN (the pinned two-locale shape)', () => {
    expect(emptyStateCaption('Who can I ask?', 'xx' as 'en' | 'ru', 'ada')).toBe(
      EN_EXACT.replace('{name}', 'ada').replace('{question}', 'Who can I ask?')
    );
    expect(emptyStateCaptionParts('xx' as 'en' | 'ru', 'ada').head).toBe(
      emptyStateCaptionParts('en', 'ada').head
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
