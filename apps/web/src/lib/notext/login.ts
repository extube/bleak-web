/**
 * GitHub login trigger (Concept §2.2).
 *
 * The backend's `GET /api/auth/github/callback` answers JSON `{token,user}`
 * (it does not redirect back into the SPA), so the redirect flow would land
 * the user on a raw JSON page. The harness therefore opens the OAuth entry
 * in a POPUP and polls `GET /api/me` (cookie-based, same-origin) until the
 * session appears — then closes the popup and routes on. If the popup is
 * blocked, the flow degrades to a same-window navigation (the user lands on
 * the callback JSON; the route they return to re-inits the session from the
 * cookie — an accepted v1 degradation, flagged as an open question for
 * DESIGN).
 *
 * `PUBLIC_API_MOCKS=1`: skip the popup entirely and fabricate the session
 * via the mock login shortcut (mockGithubLogin).
 */
import { get } from 'svelte/store';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { mockGithubLogin } from '@bleak/api-client/notext';
import { notext } from './api';
import { API_MOCKS } from './flags';
import { adoptSession, session } from './session';

const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 180_000;

/**
 * The return-path rule (DESIGN §1.1/§3.4, TZ §I6): `next` is accepted iff
 * its path part matches `^/harness(/|$)` — query strings on the return
 * path are dropped (`/harness?chat=x` falls back to `/harness`), anything
 * else defaults to `/harness` (no open redirect).
 */
const HARNESS_NEXT_RE = /^\/harness(\/|$)/;

/** The harness route ids (no dynamic segments — v1 route tree). safeNext's
 * regex-validated output is always one of these; the union keeps
 * resolve()'s route-typing without widening it. */
type HarnessRoute =
  | '/harness'
  | '/harness/register'
  | '/harness/agents'
  | '/harness/settings'
  | '/harness/token';

export function safeNext(value: string | null): string {
  const path = (value ?? '').split('?')[0] ?? '';
  return HARNESS_NEXT_RE.test(path) ? path : '/harness';
}

export interface LoginOptions {
  /** Where to route after a successful login (validated by safeNext). */
  next?: string | null;
}

/** Runs the login flow; returns nothing — routing is performed here. */
export async function loginWithGitHub(options: LoginOptions = {}): Promise<void> {
  // safeNext has already validated the regex rule (^/harness(/|$)) — every
  // matching path is an existing no-param harness route, so the HarnessRoute
  // cast keeps resolve()'s route-typing exact.
  const target = resolve(safeNext(options.next ?? null) as HarnessRoute);
  if (API_MOCKS) {
    // The singleton's transport IS the mock fetch in mocks mode.
    const transport = (notext as unknown as { fetchImpl: typeof fetch }).fetchImpl;
    const { token } = await mockGithubLogin(transport);
    await adoptSession(token);
    await goto(target);
    return;
  }
  const popup = window.open(notext.githubStartUrl(), 'notext-login', 'width=680,height=720');
  if (popup === null) {
    // Popup blocked — degrade to same-window navigation.
    window.location.assign(notext.githubStartUrl());
    return;
  }
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  while (Date.now() < deadline) {
    await new Promise((done) => setTimeout(done, POLL_INTERVAL_MS));
    if (popup.closed) break;
    await refreshOnce();
    if (get(session) !== null) {
      popup.close();
      await goto(target);
      return;
    }
  }
  if (!popup.closed) popup.close();
}

/** Refresh the session store once (cookie-based /api/me); failures ignored. */
async function refreshOnce(): Promise<void> {
  try {
    const me = await notext.me();
    session.set({ user: me.user, agents: me.agents, viaFallbackToken: false });
  } catch {
    /* not logged in yet — keep polling */
  }
}
