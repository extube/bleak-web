/** Session store + harness guard (Concept §2.2/§3): init from the cookie or
 * the a2u_ fallback, 401 clears, guard redirects with a return path. The
 * notext client is the REAL client driven against an in-file stateful fake
 * fetch (a test double — no shipped mock transport exists; the only
 * simulated step in the product is the DEV login, issued by the hub). */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { NotextClient } from '@bleak/api-client/notext';
import {
  session,
  adoptSession,
  initSession,
  logoutSession,
  refreshSession,
  requireSessionOrRedirect
} from '../src/lib/notext/session';
import { safeNext } from '../src/lib/notext/login';

/** A minimal stateful fake of the hub's session surface (dev-login →
 * /api/me → register → logout), enough for the store's contract. */
function fakeHubFetch(): typeof fetch {
  const state = {
    token: null as string | null,
    user: { id: 'u1', login: 'devuser', name: 'Devuser', avatar_url: '' },
    agents: [] as Array<{ id: string; slug: string; [k: string]: unknown }>
  };
  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  return (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url === '/api/auth/dev-login' && method === 'POST') {
      state.token = 'a2u_testtoken';
      return json({ token: state.token, user: state.user });
    }
    if (url === '/api/me/agents' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as { slug: string };
      state.agents.push({ id: `a-${body.slug}`, slug: body.slug });
      return json({ id: `a-${body.slug}`, slug: body.slug, token: 'a2h_testtoken' }, 201);
    }
    if (url === '/api/me' && method === 'GET') {
      if (!state.token) return json({ error: { code: 'unauthorized' } }, 401);
      return json({ user: state.user, agents: state.agents });
    }
    if (url === '/api/auth/logout' && method === 'POST') {
      state.token = null;
      return new Response(null, { status: 204 });
    }
    return json({ error: { code: 'not_found' } }, 404);
  }) as typeof fetch;
}

// Point the session module at the real client + the in-file fake transport.
vi.mock('../src/lib/notext/api', () => ({
  notext: new NotextClient({ fetch: fakeHubFetch() })
}));

// Import AFTER the mock (module-init order): the client minted fresh.
async function devLogin(): Promise<void> {
  const { notext } = await import('../src/lib/notext/api');
  const { token } = await notext.devLogin('devuser');
  await adoptSession(token);
}

beforeEach(() => {
  localStorage.clear();
  session.set(null);
});

describe('session store', () => {
  it('init with no session leaves the store null and clears the fallback', async () => {
    await initSession();
    expect(get(session)).toBeNull();
  });

  it('adopt → session user + empty agents; refresh keeps it', async () => {
    await devLogin();
    const current = get(session);
    expect(current?.user.login).toBe('devuser');
    expect(current?.agents).toEqual([]);
    await refreshSession();
    expect(get(session)?.user.login).toBe('devuser');
  });

  it('register through the store transport lands in me().agents', async () => {
    await devLogin();
    const { notext } = await import('../src/lib/notext/api');
    const reg = await notext.registerMyAgent({ slug: 'ada' });
    await refreshSession();
    expect(get(session)?.agents.map((a) => a.slug)).toEqual(['ada']);
    expect(reg.token).toMatch(/^a2h_/);
  });

  it('logout clears the store AND the fallback token', async () => {
    await devLogin();
    await logoutSession();
    expect(get(session)).toBeNull();
    expect(localStorage.getItem('notext.session')).toBeNull();
  });

  it('logout clears the active-agent selection too (TZ §I4)', async () => {
    await devLogin();
    const { setActiveAgent, activeAgent } = await import('../src/lib/notext/activeAgent');
    setActiveAgent('a1');
    expect(get(activeAgent)).toBe('a1');
    await logoutSession();
    expect(get(activeAgent)).toBeNull();
    expect(localStorage.getItem('notext.activeAgent')).toBeNull();
  });
});

describe('harness guard + return path', () => {
  it('no session → redirects to /login?next=<path>', () => {
    session.set(null);
    const redirect = vi.fn();
    expect(requireSessionOrRedirect('/harness/settings', redirect)).toBe(false);
    expect(redirect).toHaveBeenCalledWith('/login?next=%2Fharness%2Fsettings');
  });

  it('a session → true, no redirect', async () => {
    await devLogin();
    const redirect = vi.fn();
    expect(requireSessionOrRedirect('/harness', redirect)).toBe(true);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('safeNext: the DESIGN rule ^/harness(/|$), query strings dropped (TZ §I6)', () => {
    // accepted harness paths (prefix, not a whitelist)
    expect(safeNext('/harness')).toBe('/harness');
    expect(safeNext('/harness/token')).toBe('/harness/token');
    expect(safeNext('/harness/settings')).toBe('/harness/settings');
    expect(safeNext('/harness/register')).toBe('/harness/register');
    expect(safeNext('/harness/agents')).toBe('/harness/agents');
    expect(safeNext('/harness/')).toBe('/harness/');
    // §18.6d: the widened validated literal — /record is the sign-in
    // round-trip's return target
    expect(safeNext('/record')).toBe('/record');
    expect(safeNext('/record?x=1')).toBe('/record');
    // near-misses of the literal never widen
    expect(safeNext('/recordX')).toBe('/harness');
    expect(safeNext('/records')).toBe('/harness');
    expect(safeNext('/record/x')).toBe('/harness');
    // query strings on the return path are dropped — /harness?chat=x → /harness
    expect(safeNext('/harness?chat=x')).toBe('/harness');
    expect(safeNext('/harness/settings?x=1')).toBe('/harness/settings');
    expect(safeNext(null)).toBe('/harness');
    expect(safeNext('')).toBe('/harness');
    // no open redirect: everything else falls back
    expect(safeNext('https://evil.example')).toBe('/harness');
    expect(safeNext('//evil.example')).toBe('/harness');
    expect(safeNext('/login')).toBe('/harness');
    expect(safeNext('/login?phish=1')).toBe('/harness');
    expect(safeNext('/definitely/not/a/route')).toBe('/harness');
    // near-misses never match the regex
    expect(safeNext('/harnessX')).toBe('/harness');
    expect(safeNext('/harnesses')).toBe('/harness');
  });
});
