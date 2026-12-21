/**
 * The legacy settings/token deep links (owner directive 2026-12-21 —
 * the /profile hub): /harness/settings, /harness/token and
 * /harness/agents are REDIRECT STUBS now — their load functions throw
 * the SvelteKit redirect to the /profile equivalents; the token
 * management renders at /profile/account/tokens (the shared
 * SettingsView, session-exit block off — the Log out button lives in
 * the /profile hub's exit block).
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';

const { fetchFake, pageMock, gotoMock, replaceStateMock } = vi.hoisted(() => {
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    if (path === '/api/agents/a1') {
      return respond(200, { id: 'a1', slug: 'ada', name: 'Ada', status: 'active' });
    }
    if (path === '/api/me') {
      return respond(200, { user: { id: 'u1', login: 'octo' }, agents: [AGENT_MOCK] });
    }
    // the Security block's multi-token surface (owner §24.3): an empty list
    if (path === '/api/me/agents/a1/tokens') {
      return respond(200, { tokens: [] });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  const AGENT_MOCK = { id: 'a1', slug: 'ada', name: 'Ada' };
  const pageMock = { url: new URL('http://localhost/profile/account/tokens') };
  const gotoMock = vi.fn();
  const replaceStateMock = vi.fn();
  return { fetchFake, pageMock, gotoMock, replaceStateMock, AGENT_MOCK };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: replaceStateMock }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import * as SettingsRedirect from '../src/routes/harness/settings/+page.ts';
import * as TokenRedirect from '../src/routes/harness/token/+page.ts';
import * as AgentsRedirect from '../src/routes/harness/agents/+page.ts';
import TokensPage from '../src/routes/profile/account/tokens/+page.svelte';
import { session } from '../src/lib/notext/session';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { saveAgentToken } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', 'a2h_testtoken1234');
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  pageMock.url = new URL('http://localhost/profile/account/tokens');
});

afterEach(() => {
  cleanup();
});

/** The load functions throw the SvelteKit Redirect — classify it. */
function redirectOf(load: () => unknown): { status: number; location: string } {
  try {
    load();
  } catch (error) {
    const e = error as { status?: number; location?: string; body?: { location?: string } };
    return {
      status: e.status ?? 0,
      location: e.location ?? e.body?.location ?? ''
    };
  }
  return { status: 0, location: '' };
}

describe('the legacy settings/token/agents routes are redirect stubs', () => {
  it('/harness/settings → 308 /profile', () => {
    expect(redirectOf(SettingsRedirect.load)).toEqual({ status: 308, location: '/profile' });
  });

  it('/harness/token → 308 /profile/account/tokens', () => {
    expect(redirectOf(TokenRedirect.load)).toEqual({
      status: 308,
      location: '/profile/account/tokens'
    });
  });

  it('/harness/agents → 308 /profile/agent', () => {
    expect(redirectOf(AgentsRedirect.load)).toEqual({ status: 308, location: '/profile/agent' });
  });

  it('the redirect stubs carry NO page component — the old SettingsView mounts live on the profile routes only', async () => {
    const { readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    for (const rel of [
      'src/routes/harness/settings/+page.svelte',
      'src/routes/harness/token/+page.svelte',
      'src/routes/harness/agents/+page.svelte'
    ]) {
      expect(() => readFileSync(join(process.cwd(), 'apps/web', rel), 'utf8')).toThrow();
    }
  });
});

describe('/profile/account/tokens renders the token management (the deep-link target)', () => {
  it('mounts the shared SettingsView (the Tokens block + the connection), no session-exit block (the Log out button lives in the /profile hub)', async () => {
    render(TokensPage);
    await waitFor(() => screen.getByText(en['nt.settings.tokens.title']));
    expect(document.getElementById('tokens')).toBeTruthy();
    expect(document.getElementById('connection')).toBeTruthy();
    // the session-exit block is OFF on the tokens page
    expect(screen.queryByRole('button', { name: en['nt.shell.user.logout'] })).toBeNull();
    // the account danger zone lives in /profile/account/more
    expect(screen.queryByText(en['nt.account.danger.title'])).toBeNull();
  });
});
