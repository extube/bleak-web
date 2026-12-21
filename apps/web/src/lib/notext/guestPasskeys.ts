/**
 * The guest passkeys' show-once custody (owner directive 2026-12-21).
 * The four passkeys ride the POST /api/auth/guest answer in plaintext
 * EXACTLY ONCE (hashes only at rest) and are NEVER persisted — not in
 * localStorage, not in sessionStorage, not in the URL. A module-level
 * writable the /login handler fills right before the client-side
 * goto('/login/guest'); the page CONSUMES it (read + clear) on mount, so
 * a reload re-enters the guard state instead of re-showing the
 * credentials. No key: nothing to restore.
 */
import { writable, get } from 'svelte/store';

export type GuestPasskeys = {
  login: string; // the guest user's login (for the page's context line)
  passkeys: string[]; // exactly 4 × `xxxx-xxxx-xxxx-xxxx`
};

const store = writable<GuestPasskeys | null>(null);

/** Stage the payload right before the goto (in-memory only). */
export function stageGuestPasskeys(p: GuestPasskeys): void {
  store.set(p);
}

/** Consume: the /login/guest page's one read — returns the payload and
 * clears it immediately (a reload finds nothing, by design). */
export function consumeGuestPasskeys(): GuestPasskeys | null {
  const p = get(store);
  store.set(null);
  return p;
}
