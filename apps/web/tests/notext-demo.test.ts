/**
 * Demo mode (owner directive 2026-12-15 — plan docs/DEMO-MODE-PLAN.md):
 * the session-store demo login (auto-demo custody: the a2u_ fallback
 * token + the sandbox agent's raw a2h_ token stored exactly like a
 * registered user's), the ensureSessionOrDemo boot semantics (the
 * sign-in card only when even the demo login failed), and the demo
 * UI surface: no sessions place in the panel + the bottom Log in
 * button, the demo states of /harness/agents + /harness/settings, and
 * the demo route policy in the shell boot. NO client-side API mocking
 * exists — the network double below is a test fake of the real hub
 * surface; the REAL client runs against it.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import { join, sep } from 'node:path';
import { readFileSync } from 'node:fs';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const { fakeHubFetch, hubState } = vi.hoisted(() => {
  const hubState = {
    token: null as string | null,
    /** The demo endpoint's answers: 200 by default; tests flip these. */
    demoCapacity: false,
    demoCalls: 0,
    user: {
      id: 'u-demo',
      login: 'demo-ab12cd34',
      name: 'Demo',
      avatar_url: '',
      kind: 'demo'
    },
    agents: [
      {
        id: 'a-sandbox',
        slug: 'demo-ab12cd34',
        name: 'Demo',
        description: 'Sandbox demo agent',
        status: 'active',
        public_url: 'http://hub.test/a2a/demo-ab12cd34',
        created_at: '2026-12-15T10:00:00Z'
      }
    ]
  };
  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fakeHubFetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url === '/api/auth/demo' && method === 'POST') {
      hubState.demoCalls += 1;
      if (hubState.demoCapacity) {
        return json(
          { error: { code: 'demo_capacity', message: 'the hub demo capacity is exhausted' } },
          503
        );
      }
      hubState.token = `a2u_demo${hubState.demoCalls}token`;
      return json({
        token: hubState.token,
        user: hubState.user,
        agent_token: 'a2h_demosandboxtoken1234',
        agent: hubState.agents[0]
      });
    }
    if (url === '/api/me' && method === 'GET') {
      if (!hubState.token) return json({ error: { code: 'unauthorized' } }, 401);
      return json({ user: hubState.user, agents: hubState.agents });
    }
    if (url === '/api/auth/logout' && method === 'POST') {
      hubState.token = null;
      return new Response(null, { status: 204 });
    }
    return json({ error: { code: 'not_found' } }, 404);
  }) as typeof fetch;
  return { fakeHubFetch, hubState };
});

vi.mock('$app/state', () => ({ page: { url: new URL('http://localhost/harness') } }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

vi.mock('#lib/notext/api', async () => {
  const { NotextClient } = await import('@bleak/api-client/notext');
  return { notext: new NotextClient({ fetch: fakeHubFetch }) };
});

import {
  session,
  demoLogin,
  ensureSessionOrDemo,
  logoutSession
} from '../src/lib/notext/session';
import { getAgentTokenPair } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';

beforeEach(() => {
  localStorage.clear();
  session.set(null);
  hubState.token = null;
  hubState.demoCapacity = false;
  hubState.demoCalls = 0;
  hubState.user = {
    id: 'u-demo',
    login: 'demo-ab12cd34',
    name: 'Demo',
    avatar_url: '',
    kind: 'demo'
  };
});

afterEach(() => {
  session.set(null);
});

function source(rel: string): string {
  return readFileSync(join(WEB_ROOT, rel), 'utf8');
}

describe('demo session store (2026-12-15)', () => {
  it('demoLogin: the REAL session + the sandbox custody — the a2u_ fallback token AND the raw a2h_ token stored like any agent token; the store carries demo=true', async () => {
    expect(await demoLogin()).toBe(true);
    const current = get(session);
    expect(current?.demo).toBe(true);
    expect(current?.user.kind).toBe('demo');
    expect(current?.agents.map((a) => a.id)).toEqual(['a-sandbox']);
    // the custody: the session fallback + the sandbox agent's token pair
    expect(localStorage.getItem('notext.session')).toMatch(/^a2u_/);
    const pair = getAgentTokenPair('a-sandbox');
    expect(pair?.token).toBe('a2h_demosandboxtoken1234');
  });

  it('ensureSessionOrDemo: no session → AUTO-DEMO (no sign-up click)', async () => {
    expect(await ensureSessionOrDemo()).toBe(true);
    expect(get(session)?.demo).toBe(true);
    expect(hubState.demoCalls).toBe(1);
  });

  it('ensureSessionOrDemo: an existing session is kept — no demo call', async () => {
    hubState.token = 'a2u_preexisting12345';
    hubState.user = { ...hubState.user, kind: 'github' } as typeof hubState.user;
    await ensureSessionOrDemo();
    expect(get(session)?.demo).toBe(false); // a github-kind user → no demo flow
    expect(hubState.demoCalls).toBe(0);
  });

  it('ensureSessionOrDemo: demo capacity → false (the sign-in card state), nothing stored', async () => {
    hubState.demoCapacity = true;
    expect(await ensureSessionOrDemo()).toBe(false);
    expect(get(session)).toBeNull();
    expect(localStorage.getItem('notext.session')).toBeNull();
  });

  it('logout clears the demo session like any other', async () => {
    await demoLogin();
    await logoutSession();
    expect(get(session)).toBeNull();
    expect(localStorage.getItem('notext.session')).toBeNull();
  });

  it('the i18n parity: nt.demo.* exists in BOTH dictionaries', () => {
    for (const key of ['nt.demo.login', 'nt.demo.create']) {
      expect(Object.keys(en)).toContain(key);
      expect(Object.keys(ru)).toContain(key);
    }
    expect(en['nt.demo.create']).not.toBe(ru['nt.demo.create']);
  });
});

describe('demo UI surface (source pins)', () => {
  it('/harness boot: auto-demo instead of the plain init (the sign-in card only on demo failure) — task 247: the consent gate precedes the demo POST', () => {
    const src = source('src/routes/harness/+page.svelte');
    expect(src).toMatch(/hasCurrentConsent\(\)/);
    expect(src).toMatch(/demoLogin\(\)/);
    // the send rides the agent surface (A2A): the sandbox agent's own token
    expect(src).toMatch(/dialogStream\(agentSlug, agentToken, message, history, contextId,/);
  });

  it('the shell boot: auto-demo + the demo route policy (register → /record, token → settings) — task 247: the consent gate precedes the demo POST', () => {
    const src = source('src/routes/harness/+layout.svelte');
    expect(src).toMatch(/hasCurrentConsent\(\)/);
    expect(src).toMatch(/demoLogin\(\)/);
    expect(src).toMatch(/ConsentGate/);
    expect(src).toMatch(/\.demo === true\)/);
    expect(src).toMatch(/resolve\('\/harness\/register'\)/);
    expect(src).toMatch(/resolve\('\/record'\)/);
    expect(src).toMatch(/resolve\('\/harness\/token'\)/);
    // NAV REFACTOR (owner directive 2026-12-21): the token demo state
    // lives on the profile tokens page now
    expect(src).toMatch(/resolve\('\/profile\/account\/tokens'\)/);
  });

  it('the sidebar: demos get NO sessions place and the ONE nav item — the bottom zone is the Log in button instead of the UserChip (NAV REFACTOR 2026-12-21: the nav is ONE item for everyone; the chip carries the settings gear)', () => {
    const src = source('src/lib/components/notext/shell/HarnessSidebar.svelte');
    // the sessions area is gated off for demos
    expect(src).toMatch(/\{#if !isDemo\}\s*\n\s*<div class="sessions-area">/);
    // the nav is ONE item for everyone (the Agents/Settings items are gone)
    expect(src).toMatch(/\{#each nav as item \(item\.href\)\}/);
    expect(src).not.toMatch(/visibleNav/);
    // the bottom zone: the demo Log in link, then the settings chip
    expect(src).toMatch(/user\?\.kind === 'demo'/);
    expect(src).toMatch(/class="login-link" href=\{loginHref\}/);
    expect(src).toMatch(/\{:else if user !== null\}\s*\n\s*<UserChip \{user\} \{onsettings\} \/>/);
    expect(src).toMatch(/const loginHref = resolve\('\/login'\)/);
  });

  it('/profile/agent demo state: the description + the Create-your-agent button → /record', () => {
    const src = source('src/routes/profile/agent/+page.svelte');
    expect(src).toMatch(/\{:else if isDemo\}/);
    expect(src).toMatch(/nt\.demo\.create/);
    expect(src).toMatch(/nt\.harness\.empty\.desc/);
    expect(src).toMatch(/href=\{registerHref\}/);
    expect(src).toMatch(/const registerHref = resolve\('\/record'\)/);
  });

  it('/profile + /profile/account/tokens demo states: the same card, no SettingsView', () => {
    const hub = source('src/routes/profile/+page.svelte');
    expect(hub).toMatch(/\{#if isDemo\}/);
    expect(hub).toMatch(/nt\.demo\.create/);
    expect(hub).toMatch(/const registerHref = resolve\('\/record'\)/);
    const tokens = source('src/routes/profile/account/tokens/+page.svelte');
    expect(tokens).toMatch(/\{#if isDemo\}/);
    expect(tokens).toMatch(/<SettingsView sessionExit=\{false\} \/>/);
    expect(tokens).toMatch(/const registerHref = resolve\('\/record'\)/);
  });

  it('/record demo flow: the sandbox agent is NOT "already owned" — the form shows; a demo submit (403) goes to GitHub login and returns to /record', () => {
    const src = source('src/routes/record/+page.svelte');
    // the already-owned gate excludes demo sessions
    expect(src).toMatch(/\$session\?\.demo !== true && \(\$session\?\.agents\?\.length \?\? 0\) > 0/);
    // the demo 403 → the login redirect with the /record return path
    expect(src).toMatch(/result\.error\.status === 403/);
    expect(src).toMatch(/encodeURIComponent\(RETURN_PATH\)/);
  });

  it('the /harness header: demos get a top-left register-agent button INSTEAD of the agent name link (the sandbox public page is a 404)', () => {
    const header = source('src/lib/components/notext/sessions/AgentHeader.svelte');
    expect(header).toMatch(/\{#if demo\}/);
    expect(header).toMatch(/class="register" href=\{resolve\('\/record'\)\}/);
    expect(header).toMatch(/nt\.demo\.create/);
    // the name-link branches live UNDER the demo branch
    expect(header.indexOf('{#if demo}')).toBeLessThan(header.indexOf('{:else if url'));
    const page = source('src/routes/harness/+page.svelte');
    expect(page).toMatch(/demo=\{\$session\?\.demo === true\}/);
  });

  it('the api-client: the ask stream is the agent A2A surface; demoLogin posts /api/auth/demo', () => {
    const src = source('../../packages/api-client/src/notext/client.ts');
    expect(src).toMatch(/\/a2a\/\$\{encodeURIComponent\(agentSlug\)\}/);
    expect(src).not.toMatch(/\/api\/agents\/\$\{encodeURIComponent\(agentId\)\}\/chats\//);
    expect(src).not.toMatch(/\/api\/me\/agents\/\$\{encodeURIComponent\(agentId\)\}\/chats\//);
    expect(src).toMatch(/async demoLogin\(consent\?:/);
    expect(src).toMatch(/'POST', '\/api\/auth\/demo'/);
  });

  it('/login in demo mode: a demo session is NOT authenticated there (the GitHub card shows); after a real login an unregistered user lands on /record', () => {
    const src = source('src/routes/login/+page.svelte');
    // the already-authed arrival excludes demos — the old bounce-to-
    // /harness swallowed the login page
    expect(src).toMatch(/get\(session\)\?\.demo !== true/);
    // the agent-aware post-login destination
    expect(src).toMatch(/function postLoginTarget\(\)/);
    expect(src).toMatch(/if \(\(get\(session\)\?\.agents\?\.length \?\? 0\) === 0\) return recordRoute;/);
    expect(src).toMatch(/const recordRoute = resolve\('\/record'\)/);
    // an ACCEPTED ?next= still wins over the default (out-of-scope falls through)
    expect(src).toMatch(/if \(acceptsNext\(raw\)\) return resolve\(safeNext\(raw\) as HarnessRoute\)/);
  });
});
