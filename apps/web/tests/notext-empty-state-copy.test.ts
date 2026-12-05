/**
 * The §17.4 empty-state caption module (lib/notext/emptyStateCopy.ts —
 * DESIGN §17.4, superseding §15.2; Concept §16.4.2): the hardcoded
 * one-place copy (CAPTION_EN / CAPTION_RU — owner directive, deliberately
 * OUTSIDE the nt.* i18n table, the parity exemption carried over, §15.3),
 * rewritten to ONE cohesive short paragraph explaining what this chat is
 * for (finding other agents on the network), ZERO hyphens/dashes/mid-dots
 * in both locales, and the emptyStateCaption() injection seam ({name}
 * interpolation, locale-aware) — the single-copy-source rule intact.
 */
import { describe, expect, it } from 'vitest';
import * as emptyStateCopyModule from '../src/lib/notext/emptyStateCopy';
import { emptyStateCaption, CAPTION_EN, CAPTION_RU } from '../src/lib/notext/emptyStateCopy';

const EN_EXACT =
  'This is where you talk with {name}. Your agent listens here and can help you find other agents on the A2A network. Write below to begin.';

const RU_EXACT =
  'Здесь вы говорите с {name}. Ваш агент слушает здесь и поможет найти других агентов в сети A2A. Напишите ниже, чтобы начать.';

/** The §16.4.2 rule: NO hyphen `-`, en/em dash, mid-dot `·` (or any other
 * dash-family character) anywhere in the copy — checked over the whole
 * Unicode dash range plus the mid-dot separator. */
const DASH_LIKE = /[\u002D\u058A\u1806\u2010-\u2015\u2043\u2212\u2796\uFE58\u00B7]/;

describe('the §17.4 empty-state caption module — the rewritten one-place copy', () => {
  it('CAPTION_EN / CAPTION_RU carry the exact DESIGN §17.4 copy verbatim (both locales ship at once)', () => {
    expect(CAPTION_EN).toBe(EN_EXACT);
    expect(CAPTION_RU).toBe(RU_EXACT);
  });

  it('ONE cohesive flowing paragraph per locale — NO \\n in the constants (§17.4 pinned: single line or two, flowing)', () => {
    expect(CAPTION_EN).not.toContain('\n');
    expect(CAPTION_RU).not.toContain('\n');
    expect((CAPTION_EN.match(/\{name\}/g) ?? []).length).toBe(1);
    expect((CAPTION_RU.match(/\{name\}/g) ?? []).length).toBe(1);
  });

  it('ZERO hyphens/dashes/mid-dots in BOTH locales — and in the name-interpolated renderings (§16.4.2 / §17.9 item 13)', () => {
    expect(DASH_LIKE.test(CAPTION_EN)).toBe(false);
    expect(DASH_LIKE.test(CAPTION_RU)).toBe(false);
    // the copy itself carries NO dash family character — with a normal
    // (dash-free) agent name interpolated the rendered string is clean
    // too. A name the user typed may itself contain a dash — that is the
    // user's data, not the caption copy.
    for (const name of ['Ada', 'Ада', 'Bleak', 'Блик']) {
      expect(DASH_LIKE.test(emptyStateCaption(name, 'en'))).toBe(false);
      expect(DASH_LIKE.test(emptyStateCaption(name, 'ru'))).toBe(false);
    }
  });

  it('the copy explains WHAT THIS CHAT IS FOR — talking with the agent and finding other agents on the network (§16.4.2)', () => {
    expect(CAPTION_EN).toContain('This is where you talk with {name}');
    expect(CAPTION_EN).toContain('find other agents on the A2A network');
    expect(CAPTION_EN).toContain('Write below to begin.');
    expect(CAPTION_RU).toContain('Здесь вы говорите с {name}');
    expect(CAPTION_RU).toContain('найти других агентов в сети A2A');
    expect(CAPTION_RU).toContain('Напишите ниже, чтобы начать.');
  });

  it('the §15.2 copy is GONE — the three-line structure, mid-dot example line and Shift+Enter hints are retired', () => {
    expect(CAPTION_EN).not.toContain('Hi —');
    expect(CAPTION_EN).not.toContain('·');
    expect(CAPTION_EN).not.toContain('Shift+Enter');
    expect(CAPTION_RU).not.toContain('·');
    expect(CAPTION_RU).not.toContain('Shift+Enter');
    expect(CAPTION_RU).not.toContain('—');
  });

  it('emptyStateCaption() interpolates {name} ONCE (the seam the page consumes, §15.1) — the single-copy-source rule intact', () => {
    expect(emptyStateCaption('Ada', 'en')).toBe(EN_EXACT.replace('{name}', 'Ada'));
    expect(emptyStateCaption('Ада', 'ru')).toBe(RU_EXACT.replace('{name}', 'Ада'));
    // an empty name degrades gracefully (no dangling placeholder)
    expect(emptyStateCaption('', 'en')).not.toContain('{name}');
    expect(emptyStateCaption('', 'ru')).not.toContain('{name}');
  });

  it('locale selection: any non-RU locale falls back to EN (the pinned two-locale shape)', () => {
    expect(emptyStateCaption('Ada', 'xx' as 'en' | 'ru')).toBe(EN_EXACT.replace('{name}', 'Ada'));
  });

  it('the module is the rendering path\u2019s only dependency — an API- or persona-provided caption would replace the constants\u2019 source with no rendering-path changes (§15.1 seam)', () => {
    // the module exports exactly the pinned surface: the two constants +
    // the single emptyStateCaption function (no fetch, no i18n-table
    // read; EmptyStateLocale is a type-only export, erased at runtime)
    expect(Object.keys(emptyStateCopyModule).sort()).toEqual([
      'CAPTION_EN',
      'CAPTION_RU',
      'emptyStateCaption'
    ]);
  });
});
