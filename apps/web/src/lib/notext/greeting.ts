/**
 * The every-session greeting (DESIGN §14.4.1, Concept §14.4 item 1): the
 * hardcoded agent greeting that opens EVERY new session — including the
 * very first — rendered as an ordinary agent reply through the regular
 * Transcript → MessageTurn path (never a banner, chip or special block).
 *
 * HARDCODED for now, in ONE place: the copy lives in the GREETING_EN /
 * GREETING_RU constants below (owner-directive — deliberately OUTSIDE the
 * `nt.*` i18n table; the i18n parity test exempts this module, DESIGN
 * §14.5). The content fully explains how to interact with the agent —
 * pass-1's suggested-question chips are folded into the message text
 * (§14.4.1: the chips are dissolved into the copy, not kept as UI).
 *
 * Injection seam (pinned): `agentGreeting(agentName, locale)` is the ONLY
 * thing the rendering path consumes. When the backend later provides the
 * greeting (config/API), only this module's internals change — a fetch or
 * config read instead of the constants — with zero rendering-path
 * changes. The greeting is NOT persisted, NOT POSTed and not part of
 * server truth (local-only until backend persistence arrives).
 */

export const GREETING_EN =
  "Hi! I'm {name} — your agent. Write to me in the field below and press Enter — I'll answer right here. You can ask me anything: who I am, what I can do, who lives on the A2A network — or whatever else is on your mind. Shift+Enter adds a new line. Every chat in the Sessions list is a separate conversation with me, and each new one starts with this message.";

export const GREETING_RU =
  'Привет! Я {name} — твой агент. Напиши мне в поле ниже и нажми Enter — я отвечу прямо здесь. Спроси что угодно: кто я, что умею, кто живёт в сети A2A — или о чём угодно ещё. Shift+Enter — новая строка. Каждый чат в списке «Сессии» — отдельный разговор со мной, и каждый новый начинается с этого сообщения.';

export type GreetingLocale = 'en' | 'ru';

/** The greeting text for one locale with the agent name interpolated.
 * The single consumer is the Sessions page's transcript merge (§14.4.1);
 * replacing the constants' source (an API/config value later) would not
 * touch the rendering path. */
export function agentGreeting(agentName: string, locale: GreetingLocale): string {
  const template = locale === 'ru' ? GREETING_RU : GREETING_EN;
  return template.replace('{name}', agentName);
}
