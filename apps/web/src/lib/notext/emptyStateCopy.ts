/**
 * The empty-state caption (DESIGN §17.4, superseding §15.2; Concept
 * §16.4.2): the ONLY onboarding surface of the sessions dialog — the
 * informational copy under the 96px mascot in the empty-state backdrop.
 * Owner rules for the pass-3 rewrite: the caption is SMALL, explains
 * WHAT THIS CHAT IS FOR (finding other agents on the network), uses NO
 * hyphens or dashes (no `-`, `–`, `—` and no mid-dot `·` separators) and
 * reads as ONE cohesive short piece — a single flowing paragraph with
 * NO `\n` in the constants (the `white-space: pre-line` on the caption
 * element is kept but is inert without breaks).
 *
 * HARDCODED for now, in ONE place: the copy lives in the CAPTION_EN /
 * CAPTION_RU constants below (owner-directive — deliberately OUTSIDE the
 * `nt.*` i18n table; the i18n parity test exempts this module, DESIGN
 * §14.5 rule carried over to the new module name, §15.3). One string per
 * locale, rendered by a single <p> (no sub-keys, no list markup).
 *
 * Injection seam (pinned): `emptyStateCaption(agentName, locale)` is the
 * ONLY thing the rendering path consumes (the page passes it to
 * ChatEmptyState's required `caption` prop — the module's only consumer,
 * §15.1). When a future API- or persona-provided caption replaces the
 * constants, ONLY this module's internals change (a fetch/config read
 * instead of the constants) — zero rendering-path changes. The caption
 * is NOT persisted, NOT POSTed and not part of server truth (local-only
 * hardcoded copy).
 */

export const CAPTION_EN =
  'This is where you talk with {name}. Your agent listens here and can help you find other agents on the A2A network. Write below to begin.';

export const CAPTION_RU =
  'Здесь вы говорите с {name}. Ваш агент слушает здесь и поможет найти других агентов в сети A2A. Напишите ниже, чтобы начать.';

export type EmptyStateLocale = 'en' | 'ru';

/** The caption text for one locale with the agent name interpolated.
 * The single consumer is the Sessions page → ChatEmptyState's caption
 * prop (§15.1); replacing the constants' source (an API/persona value
 * later) would not touch the rendering path. */
export function emptyStateCaption(agentName: string, locale: EmptyStateLocale): string {
  const template = locale === 'ru' ? CAPTION_RU : CAPTION_EN;
  return template.replace('{name}', agentName);
}
