/**
 * Guest mode (owner directive 2026-12-15 — plan docs/GUEST-MODE-PLAN.md):
 * the session-store guest login (auto-guest custody: the a2u_ fallback
 * token + the sandbox agent's raw a2h_ token stored exactly like a
 * registered user's), the ensureSessionOrGuest boot semantics (the
 * sign-in card only when even the guest login failed), and the guest
 * UI surface: no sessions place in the panel + the bottom Log in
 * button, the guest states of /harness/agents + /harness/settings, and
 * the guest route policy in the shell boot. NO client-side API mocking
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
    /** The guest endpoint's answers: 200 by default; tests flip these. */
    guestCapacity: false,
    guestCalls: 0,
    user: {
      id: 'u-guest',
      login: 'guest-ab12cd34',
      name: 'Guest',
      avatar_url: '',
      kind: 'guest'
    },
    agents: [
      {
        id: 'a-sandbox',
        slug: 'guest-ab12cd34',
        name: 'Guest',
        description: 'Sandbox guest agent',
        status: 'active',
        public_url: 'http://hub.test/a2a/guest-ab12cd34',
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
    if (url === '/api/auth/guest' && method === 'POST') {
      hubState.guestCalls += 1;
      if (hubState.guestCapacity) {
        return json(
          { error: { code: 'guest_capacity', message: 'the hub guest capacity is exhausted' } },
          503
        );
      }
      hubState.token = `a2u_guest${hubState.guestCalls}token`;
      return json({
        token: hubState.token,
        user: hubState.user,
        agent_token: 'a2h_guestsandboxtoken1234',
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
  guestLogin,
  ensureSessionOrGuest,
  logoutSession
} from '../src/lib/notext/session';
import { getAgentTokenPair } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';

beforeEach(() => {
  localStorage.clear();
  session.set(null);
  hubState.token = null;
  hubState.guestCapacity = false;
  hubState.guestCalls = 0;
  hubState.user = {
    id: 'u-guest',
    login: 'guest-ab12cd34',
    name: 'Guest',
    avatar_url: '',
    kind: 'guest'
  };
});

afterEach(() => {
  session.set(null);
});

function source(rel: string): string {
  return readFileSync(join(WEB_ROOT, rel), 'utf8');
}

describe('guest session store (2026-12-15)', () => {
  it('guestLogin: the REAL session + the sandbox custody — the a2u_ fallback token AND the raw a2h_ token stored like any agent token; the store carries guest=true', async () => {
    expect(await guestLogin()).toBe(true);
    const current = get(session);
    expect(current?.guest).toBe(true);
    expect(current?.user.kind).toBe('guest');
    expect(current?.agents.map((a) => a.id)).toEqual(['a-sandbox']);
    // the custody: the session fallback + the sandbox agent's token pair
    expect(localStorage.getItem('notext.session')).toMatch(/^a2u_/);
    const pair = getAgentTokenPair('a-sandbox');
    expect(pair?.token).toBe('a2h_guestsandboxtoken1234');
  });

  it('ensureSessionOrGuest: no session → AUTO-GUEST (no sign-up click)', async () => {
    expect(await ensureSessionOrGuest()).toBe(true);
    expect(get(session)?.guest).toBe(true);
    expect(hubState.guestCalls).toBe(1);
  });

  it('ensureSessionOrGuest: an existing session is kept — no guest call', async () => {
    hubState.token = 'a2u_preexisting12345';
    hubState.user = { ...hubState.user, kind: 'github' } as typeof hubState.user;
    await ensureSessionOrGuest();
    expect(get(session)?.guest).toBe(false); // a github-kind user → no guest flow
    expect(hubState.guestCalls).toBe(0);
  });

  it('ensureSessionOrGuest: guest capacity → false (the sign-in card state), nothing stored', async () => {
    hubState.guestCapacity = true;
    expect(await ensureSessionOrGuest()).toBe(false);
    expect(get(session)).toBeNull();
    expect(localStorage.getItem('notext.session')).toBeNull();
  });

  it('logout clears the guest session like any other', async () => {
    await guestLogin();
    await logoutSession();
    expect(get(session)).toBeNull();
    expect(localStorage.getItem('notext.session')).toBeNull();
  });

  it('the i18n parity: nt.guest.* exists in BOTH dictionaries', () => {
    for (const key of ['nt.guest.login', 'nt.guest.create']) {
      expect(Object.keys(en)).toContain(key);
      expect(Object.keys(ru)).toContain(key);
    }
    expect(en['nt.guest.create']).not.toBe(ru['nt.guest.create']);
  });
});

describe('guest UI surface (source pins)', () => {
  it('/harness boot: auto-guest instead of the plain init (the sign-in card only on guest failure) — task 247: the consent gate precedes the guest POST', () => {
    const src = source('src/routes/harness/+page.svelte');
    expect(src).toMatch(/hasCurrentConsent\(\)/);
    expect(src).toMatch(/guestLogin\(\)/);
    // the send rides the agent surface (A2A): the sandbox agent's own token
    expect(src).toMatch(/dialogStream\(agentSlug, agentToken, message, history, contextId,/);
  });

  it('the shell boot: auto-guest + the guest route policy (register → /record, token → settings) — task 247: the consent gate precedes the guest POST', () => {
    const src = source('src/routes/harness/+layout.svelte');
    expect(src).toMatch(/hasCurrentConsent\(\)/);
    expect(src).toMatch(/guestLogin\(\)/);
    expect(src).toMatch(/ConsentGate/);
    expect(src).toMatch(/\.guest === true\)/);
    expect(src).toMatch(/resolve\('\/harness\/register'\)/);
    expect(src).toMatch(/resolve\('\/record'\)/);
    expect(src).toMatch(/resolve\('\/harness\/token'\)/);
    expect(src).toMatch(/resolve\('\/harness\/settings'\)/);
  });

  it('the sidebar: guests get NO sessions place and NO Agents/Settings nav — the bottom zone is the Log in button instead of the UserChip', () => {
    const src = source('src/lib/components/notext/shell/HarnessSidebar.svelte');
    // the sessions area is gated off for guests
    expect(src).toMatch(/\{#if !isGuest\}\s*\n\s*<div class="sessions-area">/);
    // the Agents/Settings nav items are removed for guests (only "New chat")
    expect(src).toMatch(/const visibleNav = \$derived\(/);
    expect(src).toMatch(/nav\.filter\(\(item\) => item\.icon === 'sessions'\)/);
    expect(src).toMatch(/\{#each visibleNav as item \(item\.href\)\}/);
    // the bottom zone: the guest Log in link, then the chip
    expect(src).toMatch(/user\?\.kind === 'guest'/);
    expect(src).toMatch(/class="login-link" href=\{loginHref\}/);
    expect(src).toMatch(/\{:else if user !== null\}\s*\n\s*<UserChip \{user\} \{onlogout\} \/>/);
    expect(src).toMatch(/const loginHref = resolve\('\/login'\)/);
  });

  it('/harness/agents guest state: the description + the Create-your-agent button → /record', () => {
    const src = source('src/routes/harness/agents/+page.svelte');
    expect(src).toMatch(/\{:else if isGuest\}/);
    expect(src).toMatch(/nt\.guest\.create/);
    expect(src).toMatch(/nt\.harness\.empty\.desc/);
    expect(src).toMatch(/href=\{registerHref\}/);
    expect(src).toMatch(/const registerHref = resolve\('\/record'\)/);
  });

  it('/harness/settings guest state: the same card, no SettingsView', () => {
    const src = source('src/routes/harness/settings/+page.svelte');
    expect(src).toMatch(/\{#if isGuest\}/);
    expect(src).toMatch(/nt\.guest\.create/);
    expect(src).toMatch(/<SettingsView \/>/);
    expect(src).toMatch(/const registerHref = resolve\('\/record'\)/);
  });

  it('/record guest flow: the sandbox agent is NOT "already owned" — the form shows; a guest submit (403) goes to GitHub login and returns to /record', () => {
    const src = source('src/routes/record/+page.svelte');
    // the already-owned gate excludes guest sessions
    expect(src).toMatch(/\$session\?\.guest !== true && \(\$session\?\.agents\?\.length \?\? 0\) > 0/);
    // the guest 403 → the login redirect with the /record return path
    expect(src).toMatch(/result\.error\.status === 403/);
    expect(src).toMatch(/encodeURIComponent\(RETURN_PATH\)/);
  });

  it('the /harness header: guests get a top-left register-agent button INSTEAD of the agent name link (the sandbox public page is a 404)', () => {
    const header = source('src/lib/components/notext/sessions/AgentHeader.svelte');
    expect(header).toMatch(/\{#if guest\}/);
    expect(header).toMatch(/class="register" href=\{resolve\('\/record'\)\}/);
    expect(header).toMatch(/nt\.guest\.create/);
    // the name-link branches live UNDER the guest branch
    expect(header.indexOf('{#if guest}')).toBeLessThan(header.indexOf('{:else if url'));
    const page = source('src/routes/harness/+page.svelte');
    expect(page).toMatch(/guest=\{\$session\?\.guest === true\}/);
  });

  it('the api-client: the ask stream is the agent A2A surface; guestLogin posts /api/auth/guest', () => {
    const src = source('../../packages/api-client/src/notext/client.ts');
    expect(src).toMatch(/\/a2a\/\$\{encodeURIComponent\(agentSlug\)\}/);
    expect(src).not.toMatch(/\/api\/agents\/\$\{encodeURIComponent\(agentId\)\}\/chats\//);
    expect(src).not.toMatch(/\/api\/me\/agents\/\$\{encodeURIComponent\(agentId\)\}\/chats\//);
    expect(src).toMatch(/async guestLogin\(consent\?:/);
    expect(src).toMatch(/'POST', '\/api\/auth\/guest'/);
  });

  it('/login in guest mode: a guest session is NOT authenticated there (the GitHub card shows); after a real login an unregistered user lands on /record', () => {
    const src = source('src/routes/login/+page.svelte');
    // the already-authed arrival excludes guests — the old bounce-to-
    // /harness swallowed the login page
    expect(src).toMatch(/get\(session\)\?\.guest !== true/);
    // the agent-aware post-login destination
    expect(src).toMatch(/function postLoginTarget\(\)/);
    expect(src).toMatch(/if \(\(get\(session\)\?\.agents\?\.length \?\? 0\) === 0\) return recordRoute;/);
    expect(src).toMatch(/const recordRoute = resolve\('\/record'\)/);
    // an ACCEPTED ?next= still wins over the default (out-of-scope falls through)
    expect(src).toMatch(/if \(acceptsNext\(raw\)\) return resolve\(safeNext\(raw\) as HarnessRoute\)/);
  });
});
