/**
 * The introSeen custody (DESIGN §22.6 — Concept §21.6/§21.7): the per-user
 * first-run flag `notext.introSeen.<userId>` = '1' in localStorage. Per-user
 * scoping is deliberate — a shared browser does not re-trap the same user
 * after a logout/login cycle.
 *
 * The harness layout's boot sequence is the READER: after the guard passes
 * (`ready === true`), an absent flag for the current user redirects any
 * harness entry to `/harness/intro` (the first-run funnel — the
 * post-registration landing and deep links included). The ONLY writer is
 * this module (the storage-inventory sweep rule): the intro page's skip
 * button and the finale's "Start chatting" both call `markIntroSeen`
 * (§22.6 "the exit paths"); no other page writes the flag.
 *
 * Best-effort try/catch like registerDraft.ts — storage failures never
 * block the app; on failure the intro simply re-shows (the flag stays
 * absent).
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
