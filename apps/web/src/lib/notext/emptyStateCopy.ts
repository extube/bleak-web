/**
 * The empty-state caption (DESIGN §15.1–15.2, Concept §15): the ONLY
 * onboarding surface of the sessions dialog — the informational copy
 * under the 56px mascot in the empty-state backdrop (the pass-2 §14.4.1
 * in-thread greeting is RETIRED; its content moved here as plain text,
 * the former suggested-question chips dissolved into the copy line).
 *
 * HARDCODED for now, in ONE place: the copy lives in the CAPTION_EN /
 * CAPTION_RU constants below (owner-directive — deliberately OUTSIDE the
 * `nt.*` i18n table; the i18n parity test exempts this module, DESIGN
 * §14.5 rule carried over to the new module name, §15.3). One string per
 * locale with explicit `\n` line breaks — rendered by a single <p> with
 * `white-space: pre-line` (no sub-keys, no list markup, §15.2).
 *
 * Injection seam (pinned): `emptyStateCaption(agentName, locale)` is the
 * ONLY thing the rendering path consumes (the page passes it to
 * ChatEmptyState's required `caption` prop — the module's only consumer,
 * §15.1). When a future API- or persona-provided caption replaces the
 * constants, ONLY this module's internals change (a fetch/config read
 * instead of the constants) — zero rendering-path changes. The caption
 * is NOT persisted, NOT POSTed and not part of server truth (local-only
 * hardcoded copy, Concept §15 point 4).
 */

export const CAPTION_EN =
  "Hi — I'm {name}, your agent. Write below and press Enter — I'll answer right here.\nAsk me anything: who I am · what I can do · who lives on the A2A network — or whatever else is on your mind.\nShift+Enter adds a new line. Every chat in the Sessions list is a separate conversation with me.";

export const CAPTION_RU =
  'Привет! Я {name}, твой агент. Напиши ниже и нажми Enter — я отвечу прямо здесь.\nСпроси что угодно: кто я · что умею · кто живёт в сети A2A — или о чём угодно ещё.\nShift+Enter — новая строка. Каждый чат в списке «Сессии» — отдельный разговор со мной.';

export type EmptyStateLocale = 'en' | 'ru';

/** The caption text for one locale with the agent name interpolated.
 * The single consumer is the Sessions page → ChatEmptyState's caption
 * prop (§15.1); replacing the constants' source (an API/persona value
 * later) would not touch the rendering path. */
export function emptyStateCaption(agentName: string, locale: EmptyStateLocale): string {
  const template = locale === 'ru' ? CAPTION_RU : CAPTION_EN;
  return template.replace('{name}', agentName);
}
