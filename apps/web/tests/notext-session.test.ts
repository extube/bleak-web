/** Session store + harness guard (Concept §2.2/§3): init from the cookie or
 * the a2u_ fallback, 401 clears, guard redirects with a return path. The
 * notext client transport is the in-repo §9 mock. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { NotextClient, createMockNotextFetch } from '@bleak/api-client/notext';
import {
  session,
  adoptSession,
  initSession,
  logoutSession,
  refreshSession,
  requireSessionOrRedirect
} from '../src/lib/notext/session';
import { safeNext } from '../src/lib/notext/login';

// Point the session module at the mock transport for this test file.
vi.mock('../src/lib/notext/api', () => ({
  notext: new NotextClient({ fetch: createMockNotextFetch() })
}));

// Import AFTER the mock (module-init order): the mock client minted fresh.
async function mockLogin(): Promise<void> {
  const { notext } = await import('../src/lib/notext/api');
  const transport = (notext as unknown as { fetchImpl: typeof fetch }).fetchImpl;
  const res = (await transport('/api/me/agents/fake-github-login', {
    method: 'POST'
  })) as Response;
  const body = (await res.json()) as { token: string };
  await adoptSession(body.token);
}

beforeEach(() => {
  localStorage.clear();
  session.set(null);
});

describe('session store (mock transport)', () => {
  it('init with no session leaves the store null and clears the fallback', async () => {
    await initSession();
    expect(get(session)).toBeNull();
  });

  it('adopt → session user + empty agents; refresh keeps it', async () => {
    await mockLogin();
    const current = get(session);
    expect(current?.user.login).toBe('mockuser');
    expect(current?.agents).toEqual([]);
    await refreshSession();
    expect(get(session)?.user.login).toBe('mockuser');
  });

  it('register through the store transport lands in me().agents', async () => {
    await mockLogin();
    const { notext } = await import('../src/lib/notext/api');
    const reg = await notext.registerMyAgent({ slug: 'ada' });
    await refreshSession();
    expect(get(session)?.agents.map((a) => a.slug)).toEqual(['ada']);
    expect(reg.token).toMatch(/^a2h_mock/);
  });

  it('logout clears the store AND the fallback token', async () => {
    await mockLogin();
    await logoutSession();
    expect(get(session)).toBeNull();
    expect(localStorage.getItem('notext.session')).toBeNull();
  });

  it('logout clears the active-agent selection too (TZ §I4)', async () => {
    await mockLogin();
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
    await mockLogin();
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
