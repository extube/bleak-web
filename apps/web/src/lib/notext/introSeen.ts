/**
 * The introSeen custody (DESIGN §22.6 — Concept §21.6/§21.7): the per-user
 * first-run flag `notext.introSeen.<userId>` = '1' in localStorage. Per-user
 * scoping is deliberate — a shared browser does not re-trap the same user
 * after a logout/login cycle.
 *
 * §22.11 (DESIGN — owner §12.z / Concept §23, 2026-12-07): the intro funnel
 * is DISABLED. The pass-8 layout-boot reader is GONE — no navigation is
 * driven by this module anymore (the route itself redirects to /harness;
 * the page tests pin the unreachability). The module stays in the repo as
 * INERT CUSTODY for the future rebuild: the ONLY writer remains the intro
 * page's exit paths (the skip button and the finale's "Start chatting"
 * call `markIntroSeen` — §22.6 "the exit paths"); no other page writes the
 * flag.
 *
 * Best-effort try/catch like registerDraft.ts — storage failures never
 * block the app.
 */

/** The family prefix — the key is `notext.introSeen.<userId>`. */
export const INTRO_SEEN_KEY_PREFIX = 'notext.introSeen.';

/** The full storage key for one user. */
export function introSeenKey(userId: string): string {
  return `${INTRO_SEEN_KEY_PREFIX}${userId}`;
}

/** True when the user has seen (or skipped) the intro. A storage failure
 * reads as "not seen" — the intro re-shows, which is the safe direction. */
export function hasSeenIntro(userId: string): boolean {
  try {
    return localStorage.getItem(introSeenKey(userId)) === '1';
  } catch {
    return false;
  }
}

/** Mark the intro seen (skip or completion). Best-effort: a quota / write
 * failure is swallowed — the intro re-shows next harness entry. */
export function markIntroSeen(userId: string): void {
  try {
    localStorage.setItem(introSeenKey(userId), '1');
  } catch {
    /* storage unavailable — nothing to remember */
  }
}
