/**
 * Consent custody (task 247 — compliance P0, owner directive
 * 2026-12-17): the entry consent record lives in localStorage as
 * `{policy_version, accepted_at}`. The gate (ConsentGate.svelte) shows
 * BEFORE any account-creating request; a POLICY_VERSION change re-opens
 * the gate for returning users. Logout clears the record (the consent
 * is per-session-entry; the backend record is task 248's).
 *
 * Pure and test-friendly: storage failures read as "no consent" — the
 * gate re-shows, which is the safe direction.
 */
const CONSENT_KEY = 'notext.consent';

/** The current policy version — bump when task 246's documents change
 * materially (a mismatch re-prompts every user on entry). */
export const POLICY_VERSION = '1';

export type ConsentRecord = { policy_version: string; accepted_at: string };

/** The stored consent (null when absent / unparsable). */
export function getConsent(): ConsentRecord | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (raw === null) return null;
    const value = JSON.parse(raw) as Partial<ConsentRecord>;
    if (typeof value.policy_version !== 'string' || typeof value.accepted_at !== 'string') {
      return null;
    }
    return { policy_version: value.policy_version, accepted_at: value.accepted_at };
  } catch {
    return null;
  }
}

/** True when the stored consent matches the CURRENT policy version. */
export function hasCurrentConsent(): boolean {
  return getConsent()?.policy_version === POLICY_VERSION;
}

/** Record the acceptance (the gate's continue action). */
export function saveConsent(version: string = POLICY_VERSION): void {
  try {
    const record: ConsentRecord = { policy_version: version, accepted_at: new Date().toISOString() };
    localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    /* storage failure: the gate re-shows next entry — safe direction */
  }
}

/** Clear the record (logout; account deletion). */
export function clearConsent(): void {
  try {
    localStorage.removeItem(CONSENT_KEY);
  } catch {
    /* already gone */
  }
}
