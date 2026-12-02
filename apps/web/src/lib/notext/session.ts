/**
 * The notext session store (Concept §2.1–§2.2 — the management scope).
 *
 * Holds the GitHub-identified user + their agents. The httpOnly
 * `notext_session` cookie is the primary credential (set by the backend
 * callback, same-origin); the `a2u_` bearer fallback lives in
 * localStorage under `notext.session` (written only by agentTokens.ts —
 * see the storage-inventory rule) and is attached when present.
 *
 * Token discipline: the store never logs token material; on a 401 from a
 * session call the fallback token is dropped and the store cleared (the
 * redirect-to-login lives in the harness layout guard).
 */
import { get, writable } from 'svelte/store';
import type { NotextUser, OwnedAgent } from '@bleak/api-client/notext';
import { notext } from './api';
import { clearActiveAgent } from './activeAgent';
import { clearSessionToken, readStoredSessionToken, storeSessionToken } from './agentTokens';

export interface NotextSession {
  user: NotextUser;
  agents: OwnedAgent[];
  /** True when the session came from the `a2u_` localStorage fallback. */
  viaFallbackToken: boolean;
}

export const session = writable<NotextSession | null>(null);

/**
 * Call once per app start (root layout mount): adopt the stored `a2u_`
 * fallback token (if any) and fetch `GET /api/me`. A 401 clears the
 * fallback and leaves the store null — the harness guard then redirects
 * to `/login`.
 */
export async function initSession(): Promise<void> {
  const token = readStoredSessionToken();
  try {
    const me = await notext.me(token ?? undefined);
    session.set({
      user: me.user,
      agents: me.agents,
      viaFallbackToken: token !== null
    });
  } catch {
    clearSessionToken();
    session.set(null);
  }
}

/**
 * Adopt a login result (`{token, user}` from the callback JSON fallback or
 * the mock login): persist the `a2u_` fallback token, then build the store
 * from `GET /api/me` (which also sees the fresh cookie when same-origin).
 */
export async function adoptSession(token: string): Promise<void> {
  storeSessionToken(token);
  await initSession();
}

/** Re-fetch `GET /api/me` (agents may have changed). */
export async function refreshSession(): Promise<void> {
  await initSession();
}

/** POST /api/auth/logout + drop all local session state. */
export async function logoutSession(): Promise<void> {
  const token = readStoredSessionToken();
  try {
    await notext.logout(token ?? undefined);
  } catch {
    /* the local state is cleared regardless — never trap the user */
  }
  clearSessionToken();
  // the active-agent selection dies with the session (TZ §I4 — cleared on
  // logout via the owning module; agent delete clears it the same way)
  clearActiveAgent();
  session.set(null);
}

/**
 * Harness guard (Concept §3): true when a session exists; otherwise
 * redirects to `/login?next=<path>` and returns false. `next` must be a
 * same-origin path (never an absolute URL). `redirect` is injectable
 * for tests.
 */
export function requireSessionOrRedirect(
  returnPath: string,
  redirect: (loginPath: string) => void = defaultRedirect
): boolean {
  if (get(session) !== null) return true;
  redirect(`/login?next=${encodeURIComponent(returnPath)}`);
  return false;
}

function defaultRedirect(loginPath: string): void {
  void import('$app/navigation').then(({ goto }) => goto(loginPath));
}
