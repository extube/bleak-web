/**
 * The §15 empty-state caption module (lib/notext/emptyStateCopy.ts):
 * the hardcoded one-place copy (CAPTION_EN / CAPTION_RU — owner
 * directive, deliberately OUTSIDE the nt.* i18n table, the parity
 * exemption carried over from greeting.ts, DESIGN §15.3), the
 * emptyStateCaption() injection seam ({name} interpolation, locale-
 * aware) and the retired §14.4.1 greeting's informational content
 * folded into the copy (DESIGN §15.2 — the only onboarding surface).
 */
import { describe, expect, it } from 'vitest';
import * as emptyStateCopyModule from '../src/lib/notext/emptyStateCopy';
import { emptyStateCaption, CAPTION_EN, CAPTION_RU } from '../src/lib/notext/emptyStateCopy';

const EN_EXACT =
  "Hi — I'm {name}, your agent. Write below and press Enter — I'll answer right here.\nAsk me anything: who I am · what I can do · who lives on the A2A network — or whatever else is on your mind.\nShift+Enter adds a new line. Every chat in the Sessions list is a separate conversation with me.";

const RU_EXACT =
  'Привет! Я {name}, твой агент. Напиши ниже и нажми Enter — я отвечу прямо здесь.\nСпроси что угодно: кто я · что умею · кто живёт в сети A2A — или о чём угодно ещё.\nShift+Enter — новая строка. Каждый чат в списке «Сессии» — отдельный разговор со мной.';

describe('the §15 empty-state caption module — the hardcoded one-place copy', () => {
  it('CAPTION_EN / CAPTION_RU carry the exact DESIGN §15.2 copy verbatim (both locales ship at once)', () => {
    expect(CAPTION_EN).toBe(EN_EXACT);
    expect(CAPTION_RU).toBe(RU_EXACT);
  });

  it('ONE string per locale with explicit \\n breaks — THREE logical lines, no sub-keys (§15.2 pinned choice)', () => {
    expect(CAPTION_EN.split('\n')).toHaveLength(3);
    expect(CAPTION_RU.split('\n')).toHaveLength(3);
    // the mid-dot separators on the example-questions line — NOT bullets
    // (the block is centered text; bullets fight centering, §15.2)
    expect(CAPTION_EN.split('\n')[1]).toContain('who I am · what I can do · who lives on the A2A network');
    expect(CAPTION_RU.split('\n')[1]).toContain('кто я · что умею · кто живёт в сети A2A');
    expect(CAPTION_EN).not.toMatch(/^\s*[-•*]/m);
    expect(CAPTION_RU).not.toMatch(/^\s*[-•*]/m);
  });

  it('the copy fully explains how to interact with the agent — the informational content moved from the retired §14.4.1 greeting (§15.2)', () => {
    // what to ask (the former chip topics as plain text)
    expect(CAPTION_EN).toContain('Ask me anything');
    expect(CAPTION_RU).toContain('Спроси что угодно');
    // how to send (Enter) + the newline hint (Shift+Enter)
    expect(CAPTION_EN).toContain('press Enter');
    expect(CAPTION_EN).toContain('Shift+Enter adds a new line');
    expect(CAPTION_RU).toContain('нажми Enter');
    expect(CAPTION_RU).toContain('Shift+Enter — новая строка');
    // the Sessions-list model (every chat is a separate conversation)
    expect(CAPTION_EN).toContain('Every chat in the Sessions list is a separate conversation');
    expect(CAPTION_RU).toContain('Каждый чат в списке «Сессии» — отдельный разговор');
  });

  it('emptyStateCaption() interpolates {name} ONCE (the intro) for both locales (the seam the page consumes, §15.1)', () => {
    expect(emptyStateCaption('Ada', 'en')).toBe(EN_EXACT.replace('{name}', 'Ada'));
    expect(emptyStateCaption('Ада', 'ru')).toBe(RU_EXACT.replace('{name}', 'Ада'));
    // {name} appears exactly once per locale
    expect((CAPTION_EN.match(/\{name\}/g) ?? []).length).toBe(1);
    expect((CAPTION_RU.match(/\{name\}/g) ?? []).length).toBe(1);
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
