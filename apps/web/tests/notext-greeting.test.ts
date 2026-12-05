/**
 * The §14.4.1 every-session greeting module (lib/notext/greeting.ts):
 * the hardcoded one-place copy (GREETING_EN / GREETING_RU — owner
 * directive, deliberately OUTSIDE the nt.* i18n table), the
 * agentGreeting() injection seam ({name} interpolation, locale-aware)
 * and the folded pass-1 chips content (the copy fully explains how to
 * interact with the agent — no chip UI anywhere).
 */
import { describe, expect, it } from 'vitest';
import * as greetingModule from '../src/lib/notext/greeting';
import { agentGreeting, GREETING_EN, GREETING_RU } from '../src/lib/notext/greeting';

const EN_EXACT =
  "Hi! I'm {name} — your agent. Write to me in the field below and press Enter — I'll answer right here. You can ask me anything: who I am, what I can do, who lives on the A2A network — or whatever else is on your mind. Shift+Enter adds a new line. Every chat in the Sessions list is a separate conversation with me, and each new one starts with this message.";

const RU_EXACT =
  'Привет! Я {name} — твой агент. Напиши мне в поле ниже и нажми Enter — я отвечу прямо здесь. Спроси что угодно: кто я, что умею, кто живёт в сети A2A — или о чём угодно ещё. Shift+Enter — новая строка. Каждый чат в списке «Сессии» — отдельный разговор со мной, и каждый новый начинается с этого сообщения.';

describe('the §14.4.1 greeting module — the hardcoded one-place copy', () => {
  it('GREETING_EN / GREETING_RU carry the exact DESIGN §14.4.1 copy verbatim (both locales ship at once)', () => {
    expect(GREETING_EN).toBe(EN_EXACT);
    expect(GREETING_RU).toBe(RU_EXACT);
  });

  it('the copy fully explains how to interact with the agent — the pass-1 chips content is folded INTO the text', () => {
    // what to ask (the three former chip topics live in the message text)
    expect(GREETING_EN).toContain('who I am, what I can do, who lives on the A2A network');
    expect(GREETING_RU).toContain('кто я, что умею, кто живёт в сети A2A');
    // how to send (Enter) + the newline hint (Shift+Enter)
    expect(GREETING_EN).toContain('press Enter');
    expect(GREETING_EN).toContain('Shift+Enter adds a new line');
    expect(GREETING_RU).toContain('нажми Enter');
    expect(GREETING_RU).toContain('Shift+Enter — новая строка');
    // the Sessions-list model (every chat is a separate conversation)
    expect(GREETING_EN).toContain('Every chat in the Sessions list is a separate conversation');
    expect(GREETING_RU).toContain('Каждый чат в списке «Сессии» — отдельный разговор');
  });

  it('agentGreeting() interpolates {name} for both locales (the seam the transcript merge consumes)', () => {
    expect(agentGreeting('Ada', 'en')).toBe(EN_EXACT.replace('{name}', 'Ada'));
    expect(agentGreeting('Ада', 'ru')).toBe(RU_EXACT.replace('{name}', 'Ада'));
    // an empty name degrades gracefully (no dangling placeholder)
    expect(agentGreeting('', 'en')).not.toContain('{name}');
    expect(agentGreeting('', 'ru')).not.toContain('{name}');
  });

  it('the module is the rendering path\u2019s only dependency — an API-provided greeting would replace the constants\u2019 source with no rendering-path changes (§14.4.1 seam)', () => {
    // the module exports exactly the pinned surface: the two constants +
    // the single agentGreeting function (no fetch, no i18n-table read)
    expect(Object.keys(greetingModule).sort()).toEqual([
      'GREETING_EN',
      'GREETING_RU',
      'agentGreeting'
    ]);
  });
});
