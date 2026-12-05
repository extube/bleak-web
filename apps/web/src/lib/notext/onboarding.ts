/**
 * First-session onboarding flag in the browser (DESIGN §13.6c, Concept
 * §13.6 item 3 — frontend-only, no API change).
 *
 * One localStorage key per agent: `notext.onboarded.<agentId>` — written
 * after the user's FIRST successful send (any session). The flag gates the
 * local onboarding block (the agent-voice greeting + the three
 * suggested-question chips): together with the empty active history it
 * approximates "the user's very first session" per-browser with zero API
 * change; a user clearing storage sees the greeting once more (acceptable —
 * the block is purely presentational: the greeting is NOT persisted and
 * NOT sent to the API, §13.6c).
 *
 * The only place this key family is written is this module (the
 * storage-inventory rule, TZ §I4 — the sweep pins the writer list).
 */
const ONBOARDED_PREFIX = 'notext.onboarded.';

export function onboardedKey(agentId: string): string {
  return `${ONBOARDED_PREFIX}${agentId}`;
}

/** True when the agent's onboarding flag is present. A blocked storage
 * reads as "not onboarded" (graceful degradation — the presentational
 * block simply shows; the write below degrades the same way). */
export function isOnboarded(agentId: string): boolean {
  try {
    return localStorage.getItem(onboardedKey(agentId)) !== null;
  } catch {
    return false;
  }
}

/** Write the flag — idempotent, called after every successful send (the
 * first one is the moment §13.6c pins). */
export function markOnboarded(agentId: string): void {
  try {
    localStorage.setItem(onboardedKey(agentId), '1');
  } catch {
    /* storage unavailable — the greeting shows again on the next entry */
  }
}

/** Drop the flag (teardown symmetry with the other notext.* owners). */
export function clearOnboarded(agentId: string): void {
  try {
    localStorage.removeItem(onboardedKey(agentId));
  } catch {
    /* nothing to forget */
  }
}
