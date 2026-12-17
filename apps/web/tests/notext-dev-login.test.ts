/**
 * The DEV-mode simulated GitHub login tests (owner directive
 * 2026-12-03): the PUBLIC_NODE_ENV GATING (the loader table + the
 * page-level dev branch), the in-app dev authorize screen (unmistakable
 * badge/muted border, prefilled login input, deterministic avatar
 * placeholder), consent → the hub's REAL `POST /api/auth/dev-login`
 * issues the session EXACTLY like the OAuth callback (same session store
 * write via the owning module, GET /api/me), the normal post-login
 * routing incl. safeNext validation, and logout via the normal path. NO
 * client-side API mocking exists — the network double below is a test
 * fake of the real hub surface. The STAGE/PROD page (real popup flow,
 * the dev screen never appears) is covered by tests/notext-login.test.ts
 * pinned to PROD.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { join, sep } from 'node:path';
import { readFileSync } from 'node:fs';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const { pageMock, gotoMock, openMock } = vi.hoisted(() => ({
  pageMock: { url: new URL('http://localhost/login') },
  gotoMock: vi.fn(),
  openMock: vi.fn(() => null)
}));

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

/** A stateful fake of the hub's session surface — the REAL client runs
 * against it (dev-login → /api/me → register → logout). */
const { fakeHubFetch, hubState } = vi.hoisted(() => {
  const hubState = {
    token: null as string | null,
    /** Mirrors the hub's A2A_HUB_DEV_LOGIN gate — false = 403 forbidden. */
    devLoginEnabled: true,
    user: { id: 'u1', login: 'devuser', name: 'Devuser', avatar_url: 'https://github.com/devuser.png' },
    agents: [] as Array<{ id: string; slug: string; [k: string]: unknown }>,
    /** §25.3: the agent's token rows (ids + creation dates only). */
    tokens: [] as Array<{ id: string; created_at: string }>,
    /** §25.3 dev-path observability: the list GET / mint POST counters. */
    tokenGets: 0,
    tokenPosts: 0
  };
  const json = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fakeHubFetch = (async (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const url = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (url === '/api/auth/dev-login' && method === 'POST') {
      if (!hubState.devLoginEnabled) {
        return json(
          { error: { code: 'forbidden', message: 'dev login is disabled (A2A_HUB_DEV_LOGIN)' } },
          403
        );
      }
      const body = JSON.parse(String(init?.body ?? '{}')) as { login?: string };
      const login = (body.login ?? '').trim() || 'devuser';
      hubState.user = { ...hubState.user, login, name: (login[0] ?? '?').toUpperCase() + login.slice(1) };
      hubState.token = `a2u_${login}token`;
      return json({ token: hubState.token, user: hubState.user });
    }
    if (url === '/api/me/agents' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as { slug: string };
      hubState.agents.push({ id: `a-${body.slug}`, slug: body.slug });
      return json({ id: `a-${body.slug}`, slug: body.slug, token: 'a2h_faketoken' }, 201);
    }
    if (/^\/api\/me\/agents\/[^/]+\/tokens$/.test(url) && method === 'GET') {
      if (!hubState.token) return json({ error: { code: 'unauthorized' } }, 401);
      hubState.tokenGets += 1;
      return json({ tokens: hubState.tokens });
    }
    if (/^\/api\/me\/agents\/[^/]+\/tokens$/.test(url) && method === 'POST') {
      if (!hubState.token) return json({ error: { code: 'unauthorized' } }, 401);
      hubState.tokenPosts += 1;
      const row = { id: `tok_${hubState.tokens.length + 1}`, created_at: '2026-12-08T12:00:00Z' };
      hubState.tokens.push(row);
      return json({ token: 'a2h_devmintedtoken99999', id: row.id }, 201);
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

// The notext singleton rides the REAL client against the fake hub — the
// consent round-trip below is the genuine dev-login flow (no parallel
// mechanism, no shipped mock transport).
vi.mock('#lib/notext/api', async () => {
  const { NotextClient } = await import('@bleak/api-client/notext');
  return { notext: new NotextClient({ fetch: fakeHubFetch }) };
});

import Page from '../src/routes/login/+page.svelte';
import { loadDevLoginScreen } from '../src/lib/notext/devLogin';
import { session, logoutSession } from '../src/lib/notext/session';
import { saveAgentTokenPair, getAgentTokenPair } from '../src/lib/notext/agentTokens';
import { setLocale } from '#lib/i18n/locale';

// Pin the EN locale for the component suites (the RU mirrors are audited in
// i18n.test.ts; the source-level guard below pins the RU badge value).
setLocale('en');

beforeEach(async () => {
  localStorage.clear();
  // task 247 (compliance P0): the entry-consent gate — these suites
  // exercise the POST-gate flows (the GitHub button, the dev login,
  // the /record submit), so the gate is pre-passed here; the gate
  // itself is tested in notext-consent.test.ts.
  localStorage.setItem(
    'notext.consent',
    JSON.stringify({ policy_version: '1', accepted_at: new Date().toISOString() })
  );
  session.set(null);
  hubState.token = null;
  hubState.agents = [];
  hubState.tokens = [];
  hubState.tokenGets = 0;
  hubState.tokenPosts = 0;
  pageMock.url = new URL('http://localhost/login');
  gotoMock.mockClear();
  openMock.mockClear();
  // the dev surface rides the DEV mode (the simulated GitHub auth) —
  // enable it for the component suites (string only: import.meta.env is
  // process.env-backed under vitest)
  (import.meta.env as { PUBLIC_NODE_ENV?: string }).PUBLIC_NODE_ENV = 'DEV';
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(import.meta.env as { PUBLIC_NODE_ENV?: string }, 'PUBLIC_NODE_ENV');
});

/** Drain the microtask chain of the dev-login round-trip. */
async function settle(): Promise<void> {
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await tick();
}

/* ------------------------------------------------------------------ */
/* (a) gating — the loader table + the page-level dev branch           */
/* ------------------------------------------------------------------ */

describe('dev-login gating (2026-12-03 — PUBLIC_NODE_ENV=DEV only, never STAGE/PROD)', () => {
  // import.meta.env is process.env-backed under vitest (string-coercing:
  // assigning undefined stores the STRING "undefined") — unset keys with
  // `delete`, only ever assign strings.
  function setMode(mode: string | undefined): string | undefined {
    const env = import.meta.env as { PUBLIC_NODE_ENV?: string };
    const saved = env.PUBLIC_NODE_ENV;
    if (mode === undefined) {
      Reflect.deleteProperty(env, 'PUBLIC_NODE_ENV');
    } else {
      env.PUBLIC_NODE_ENV = mode;
    }
    return saved;
  }
  function restoreMode(saved: string | undefined): void {
    const env = import.meta.env as { PUBLIC_NODE_ENV?: string };
    if (saved === undefined) {
      Reflect.deleteProperty(env, 'PUBLIC_NODE_ENV');
    } else {
      env.PUBLIC_NODE_ENV = saved;
    }
  }

  it('dev server without PUBLIC_NODE_ENV → DEV by fallback → the screen resolves (vitest runtime: DEV=true)', async () => {
    const saved = setMode(undefined);
    try {
      expect(await loadDevLoginScreen()).not.toBeNull();
    } finally {
      restoreMode(saved);
    }
  });

  it('DEV mode → the screen resolves', async () => {
    const saved = setMode('DEV');
    try {
      expect(await loadDevLoginScreen()).not.toBeNull();
    } finally {
      restoreMode(saved);
    }
  });

  it('STAGE mode → null — the real popup flow is the only path', () => {
    const saved = setMode('STAGE');
    try {
      expect(loadDevLoginScreen()).toBeNull();
    } finally {
      restoreMode(saved);
    }
  });

  it('PROD mode → null — the real popup flow is the only path', () => {
    const saved = setMode('PROD');
    try {
      expect(loadDevLoginScreen()).toBeNull();
    } finally {
      restoreMode(saved);
    }
  });

  it('a dev-server runtime does NOT imply DEV mode — an explicit STAGE/PROD wins', () => {
    const saved = setMode('PROD');
    try {
      expect(loadDevLoginScreen()).toBeNull();
    } finally {
      restoreMode(saved);
    }
  });

  it('page-level: in DEV the GitHub button opens the IN-APP screen and NEVER a popup', async () => {
    vi.stubGlobal('open', openMock); // any popup attempt would fail the test
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    // the screen arrives through the gated dynamic import — findBy waits
    // (§22.5.1: the badge copy reads LOCAL now — the DEV→LOCAL rename)
    expect(await screen.findByText('LOCAL — simulated GitHub login')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Authorize' })).toBeTruthy();
    expect(openMock).not.toHaveBeenCalled(); // the popup flow is untouched
    expect(gotoMock).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
/* (b)+(c)+(d) — consent issues a REAL session via the hub dev-login   */
/* ------------------------------------------------------------------ */

describe('dev consent → session issued by the real hub endpoint', () => {
  it('the screen: badge, prefilled editable login, deterministic avatar placeholder; cancel closes without a popup', async () => {
    vi.stubGlobal('open', openMock);
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    expect(await screen.findByText('LOCAL — simulated GitHub login')).toBeTruthy();

    const input = (await screen.findByLabelText('GitHub login')) as HTMLInputElement;
    expect(input.value).toBe('devuser'); // prefilled
    fireEvent.input(input, { target: { value: 'octocat' } });
    await tick();
    const avatar = document.querySelector('img.avatar') as HTMLImageElement;
    expect(avatar).not.toBeNull();
    expect(avatar.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/); // deterministic placeholder

    await screen.getByRole('button', { name: 'Cancel' }).click();
    await settle();
    expect(screen.queryByText('LOCAL — simulated GitHub login')).toBeNull(); // back to the card
    expect(openMock).not.toHaveBeenCalled();
    expect(get(session)).toBeNull(); // nothing issued without consent
  });

  it('consent → the session store is set from the hub dev-login (/api/me honors the real data); zero agents → the routing target is the green Register empty state', async () => {
    vi.stubGlobal('open', openMock);
    pageMock.url = new URL('http://localhost/login?next=%2Fharness%2Fregister');
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    const input = (await screen.findByLabelText('GitHub login')) as HTMLInputElement;
    fireEvent.input(input, { target: { value: 'octocat' } });
    await tick();
    await screen.findByRole('button', { name: 'Authorize' }).then((b) => b.click());
    await vi.waitFor(() => expect(gotoMock).toHaveBeenCalled());

    // same session store write via the owning module (notext.session fallback
    // token + GET /api/me) — not a parallel mechanism
    const current = get(session);
    expect(current).not.toBeNull();
    expect(current?.user.login).toBe('octocat');
    expect(current?.agents).toEqual([]); // zero agents → the green Register empty state
    expect(current?.viaFallbackToken).toBe(true); // the dev-login token rides a2u_
    // §25.3.1: none → done (no cross-check GET, no mint POST)
    expect(hubState.tokenGets).toBe(0);
    expect(hubState.tokenPosts).toBe(0);
    expect(localStorage.getItem('notext.session')).toMatch(/^a2u_/);
    // the validated ?next= route (safeNext) — the normal post-login routing
    expect(gotoMock).toHaveBeenCalledWith('/harness/register');
    expect(openMock).not.toHaveBeenCalled(); // never a popup
    // no session/token material in the DOM or URL (TZ §I7)
    expect(document.body.textContent).not.toMatch(/a2[hu]_/);
    expect(gotoMock.mock.calls[0]?.[0]).not.toMatch(/a2u_/);
  });

  it('§25.3 the dev-login adopt path runs the SAME reuse-or-mint helper: an ACTIVE stored pair is REUSED — the tokens list GET, NO POST, the pair untouched', async () => {
    vi.stubGlobal('open', openMock);
    // the browser already holds a pair for the dev user's agent, and the
    // server still lists its id
    saveAgentTokenPair('a-ada', { token: 'a2h_activestoreddevpair1', id: 'tok_1' });
    hubState.agents.push({ id: 'a-ada', slug: 'ada' });
    hubState.tokens.push({ id: 'tok_1', created_at: '2026-12-01T10:00:00Z' });
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await (await screen.findByRole('button', { name: 'Authorize' })).click();
    await vi.waitFor(() => expect(gotoMock).toHaveBeenCalled());

    expect(get(session)?.agents).toEqual([{ id: 'a-ada', slug: 'ada' }]);
    // REUSED: the cross-check GET ran against the session, no mint happened
    await vi.waitFor(() => expect(hubState.tokenGets).toBe(1));
    expect(hubState.tokenPosts).toBe(0);
    expect(hubState.tokens).toHaveLength(1); // no server-side growth
    expect(getAgentTokenPair('a-ada')).toEqual({
      token: 'a2h_activestoreddevpair1',
      id: 'tok_1'
    });
  });

  it('§25.3 the dev-login adopt path: a REVOKED stored pair (absent from the list) mints — exactly one POST; the pair is replaced; zero agents → no token calls', async () => {
    vi.stubGlobal('open', openMock);
    // the stored id is NOT in the server list (revoked server-side)
    saveAgentTokenPair('a-ada', { token: 'a2h_revokedstoreddevpair', id: 'tok_gone' });
    hubState.agents.push({ id: 'a-ada', slug: 'ada' });
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await (await screen.findByRole('button', { name: 'Authorize' })).click();
    await vi.waitFor(() => expect(gotoMock).toHaveBeenCalled());

    await vi.waitFor(() => expect(hubState.tokenPosts).toBe(1));
    expect(hubState.tokens).toHaveLength(1);
    expect(getAgentTokenPair('a-ada')).toEqual({
      token: 'a2h_devmintedtoken99999',
      id: 'tok_1'
    });
    // the plaintext never renders (TZ §I7)
    expect(document.body.textContent).not.toContain('a2h_devmintedtoken99999');
  });

  it('safeNext validation on the dev path: out-of-scope ?next= falls to the agent-aware default (/record for an unregistered user)', async () => {    vi.stubGlobal('open', openMock);
    pageMock.url = new URL('http://localhost/login?next=//evil.example');
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await (await screen.findByRole('button', { name: 'Authorize' })).click();
    await vi.waitFor(() => expect(gotoMock).toHaveBeenCalled());

    expect(gotoMock).toHaveBeenCalledWith('/record'); // no open redirect; the unregistered dev user registers
  });

  it('a refused dev login (flag off → 403) lands on the generic error card with Retry', async () => {
    // the hub without A2A_HUB_DEV_LOGIN: the endpoint answers 403 forbidden
    hubState.devLoginEnabled = false;
    try {
      render(Page);
      await settle();
      await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
      await (await screen.findByRole('button', { name: 'Authorize' })).click();
      expect(await screen.findByText("Can't reach the hub.")).toBeTruthy(); // the generic card
      expect(get(session)).toBeNull();
    } finally {
      hubState.devLoginEnabled = true;
    }
  });

  it('logout via the normal path clears the session (store + fallback token)', async () => {
    vi.stubGlobal('open', openMock);
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await (await screen.findByRole('button', { name: 'Authorize' })).click();
    await vi.waitFor(() => expect(get(session)).not.toBeNull());

    await logoutSession();
    expect(get(session)).toBeNull();
    expect(localStorage.getItem('notext.session')).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* (e)+(f) — the bundle guard + the unmistakable dev look              */
/* ------------------------------------------------------------------ */

describe('bundle guard (2026-12-03 — build-time elimination, not a runtime guard)', () => {
  it('the dynamic-import edge is gated INLINE in the loader module — in-module folding; a cross-module const would not fold', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/lib/notext/devLogin.ts'), 'utf8').replace(
      /\s+/g,
      ' '
    );
    expect(src).toContain("import.meta.env.PUBLIC_NODE_ENV ?? import.meta.env.VITE_NODE_ENV");
    expect(src).toContain("import.meta.env.DEV ? 'DEV' : 'PROD'");
    const gate = src.match(/if \(nodeEnv === 'DEV'\) \{ return import\( ?'/);
    expect(gate, 'the gate must wrap the dynamic import edge').not.toBeNull();
    expect(src).toContain('return null;');
  });

  it('the login page never imports the dev screen statically and routes start() through the loader', () => {
    const page = readFileSync(join(WEB_ROOT, 'src/routes/login/+page.svelte'), 'utf8');
    expect(page).not.toMatch(/import\s+\w+\s+from\s+'[^']*DevAuthScreen\.svelte'/);
    expect(page).toContain('loadDevLoginScreen');
    // the prod shape: the button opens the popup ONLY when the loader is null
    const start = page.match(/function start\(\): void \{[\s\S]*?\n {2}\}/)?.[0] ?? '';
    expect(start).toContain('devScreenPromise !== null');
    expect(start).toContain('machine.start(currentTarget())');
  });

  it('the dev screen cannot be confused with real GitHub: dashed muted border + badge copy, no accent colors, no raw hex (§I7)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/login/DevAuthScreen.svelte'),
      'utf8'
    );
    expect(src).toContain('border: 1px dashed'); // muted card border
    expect(src).toContain("translate($locale, 'nt.login.dev.badge')"); // the badge
    expect(src).not.toMatch(/accent-blue|--success|green/); // no GitHub-blue, no green
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/); // no raw hex in .svelte
    // the badge value itself is the unmistakable copy in both dictionaries
    // (§22.5.1: the DEV→LOCAL rename — the values re-valued, the key
    // names and the muted styling unchanged)
    const en = readFileSync(join(WEB_ROOT, 'src/lib/i18n/en.ts'), 'utf8');
    const ru = readFileSync(join(WEB_ROOT, 'src/lib/i18n/ru.ts'), 'utf8');
    expect(en).toContain("'nt.login.dev.badge': 'LOCAL — simulated GitHub login'");
    expect(ru).toMatch(/'nt\.login\.dev\.badge': 'LOCAL — симуляция входа GitHub'/);
  });
});
