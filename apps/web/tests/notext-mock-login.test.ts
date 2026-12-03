/**
 * The mock GitHub login tests (Concept §12.p): the PUBLIC_API_MOCKS=1
 * GATING (the loader table + the page-level mock branch; a plain dev build
 * without the flag runs the REAL popup flow — the mock screen is usable
 * only when the mock transport is active), the in-app mock authorize
 * screen (unmistakable badge/muted border, prefilled login input,
 * deterministic avatar placeholder), consent → the mock transport issues
 * the session EXACTLY like the real flow (same session store write via the
 * owning module, GET /api/me from the mock data), the normal post-login
 * routing incl. safeNext validation, and logout via the normal path. The
 * prod-shape page (real popup flow, mock never appears) is covered by
 * tests/notext-login.test.ts pinned to DEV=false.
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
// The notext singleton rides the REAL in-repo mock transport — the consent
// round-trip below is the genuine §12.p flow (no hand-stubbed API layer).
vi.mock('#lib/notext/api', async () => {
  const { NotextClient, createMockNotextFetch } = await import('@bleak/api-client/notext');
  return { notext: new NotextClient({ fetch: createMockNotextFetch() }) };
});

import Page from '../src/routes/login/+page.svelte';
import { loadMockLoginScreen } from '../src/lib/notext/mockLogin';
import { session, logoutSession } from '../src/lib/notext/session';
import { setLocale } from '#lib/i18n/locale';

// Pin the EN locale for the component suites (the RU mirrors are audited in
// i18n.test.ts; the source-level guard below pins the RU badge value).
setLocale('en');

beforeEach(async () => {
  localStorage.clear();
  session.set(null);
  // the mock transport is a stateful per-file singleton — log it out so
  // every test starts unauthenticated (the onMount check stays honest)
  await logoutSession();
  pageMock.url = new URL('http://localhost/login');
  gotoMock.mockClear();
  openMock.mockClear();
  // the mock surface rides the PUBLIC_API_MOCKS=1 gate (the same flag that
  // activates the mock transport) — enable it for the component suites
  (import.meta.env as { PUBLIC_API_MOCKS: string | undefined }).PUBLIC_API_MOCKS = '1';
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  (import.meta.env as { PUBLIC_API_MOCKS: string | undefined }).PUBLIC_API_MOCKS = undefined;
});

/** Drain the microtask chain of the mock-transport round-trip. */
async function settle(): Promise<void> {
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await tick();
}

/* ------------------------------------------------------------------ */
/* (a) gating — the loader table + the page-level mock branch          */
/* ------------------------------------------------------------------ */

describe('mock-login gating (§12.p — PUBLIC_API_MOCKS=1 only, never without the flag)', () => {
  function setEnv(
    dev: boolean,
    flag: string | undefined
  ): { dev: boolean; flag: string | undefined } {
    const env = import.meta.env as { DEV: boolean; PUBLIC_API_MOCKS: string | undefined };
    const saved = { dev: env.DEV, flag: env.PUBLIC_API_MOCKS };
    env.DEV = dev;
    env.PUBLIC_API_MOCKS = flag;
    return saved;
  }
  function restoreEnv(saved: { dev: boolean; flag: string | undefined }): void {
    const env = import.meta.env as { DEV: boolean; PUBLIC_API_MOCKS: string | undefined };
    env.DEV = saved.dev;
    env.PUBLIC_API_MOCKS = saved.flag;
  }

  it('dev build without the flag → null — the real popup flow runs against the real hub', () => {
    const saved = setEnv(true, undefined);
    try {
      expect(loadMockLoginScreen()).toBeNull();
    } finally {
      restoreEnv(saved);
    }
  });

  it('dev build with PUBLIC_API_MOCKS=1 → the mock screen resolves', async () => {
    const saved = setEnv(true, '1');
    try {
      expect(await loadMockLoginScreen()).not.toBeNull();
    } finally {
      restoreEnv(saved);
    }
  });

  it('prod build without the flag → null — the real popup flow is the only path', () => {
    const saved = setEnv(false, undefined);
    try {
      expect(loadMockLoginScreen()).toBeNull();
    } finally {
      restoreEnv(saved);
    }
  });

  it('prod build with PUBLIC_API_MOCKS=1 → the mock screen resolves', async () => {
    const saved = setEnv(false, '1');
    try {
      expect(await loadMockLoginScreen()).not.toBeNull();
    } finally {
      restoreEnv(saved);
    }
  });

  it('prod build with PUBLIC_API_MOCKS=0 → null (the flag is opt-in)', () => {
    const saved = setEnv(false, '0');
    try {
      expect(loadMockLoginScreen()).toBeNull();
    } finally {
      restoreEnv(saved);
    }
  });

  it('page-level: with the mock surface available the GitHub button opens the IN-APP screen and NEVER a popup', async () => {
    vi.stubGlobal('open', openMock); // any popup attempt would fail the test
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    // the screen arrives through the gated dynamic import — findBy waits
    expect(await screen.findByText('MOCK — development only')).toBeTruthy();
    expect(await screen.findByRole('button', { name: 'Authorize' })).toBeTruthy();
    expect(openMock).not.toHaveBeenCalled(); // the popup flow is untouched
    expect(gotoMock).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
/* (b)+(c)+(d) — consent issues the session like the real flow         */
/* ------------------------------------------------------------------ */

describe('mock consent → session issued exactly like the real flow (§12.p)', () => {
  it('the screen: badge, prefilled editable login, deterministic avatar placeholder; cancel closes without a popup', async () => {
    vi.stubGlobal('open', openMock);
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    expect(await screen.findByText('MOCK — development only')).toBeTruthy();

    const input = (await screen.findByLabelText('GitHub login')) as HTMLInputElement;
    expect(input.value).toBe('mockuser'); // prefilled
    fireEvent.input(input, { target: { value: 'octocat' } });
    await tick();
    const avatar = document.querySelector('img.avatar') as HTMLImageElement;
    expect(avatar).not.toBeNull();
    expect(avatar.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/); // deterministic placeholder

    await screen.getByRole('button', { name: 'Cancel' }).click();
    await settle();
    expect(screen.queryByText('MOCK — development only')).toBeNull(); // back to the card
    expect(openMock).not.toHaveBeenCalled();
    expect(get(session)).toBeNull(); // nothing issued without consent
  });

  it('consent → the session store is set from the mock transport (/api/me honors the mock data); zero agents → the routing target is the green Register empty state', async () => {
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
    // token + GET /api/me from the mock data) — not a parallel mechanism
    const current = get(session);
    expect(current).not.toBeNull();
    expect(current?.user.login).toBe('octocat');
    expect(current?.agents).toEqual([]); // zero agents → the green Register empty state
    expect(current?.viaFallbackToken).toBe(true); // the mock token rides a2u_
    expect(localStorage.getItem('notext.session')).toMatch(/^a2u_mock/);
    // the validated ?next= route (safeNext) — the normal post-login routing
    expect(gotoMock).toHaveBeenCalledWith('/harness/register');
    expect(openMock).not.toHaveBeenCalled(); // never a popup
    // no session/token material in the DOM or URL (TZ §I7)
    expect(document.body.textContent).not.toMatch(/a2[hu]_/);
    expect(gotoMock.mock.calls[0]?.[0]).not.toMatch(/a2u_/);
  });

  it('safeNext validation on the mock path: out-of-scope ?next= falls back to /harness', async () => {
    vi.stubGlobal('open', openMock);
    pageMock.url = new URL('http://localhost/login?next=//evil.example');
    render(Page);
    await settle();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await (await screen.findByRole('button', { name: 'Authorize' })).click();
    await vi.waitFor(() => expect(gotoMock).toHaveBeenCalled());

    expect(gotoMock).toHaveBeenCalledWith('/harness'); // no open redirect
  });

  it('logout via the normal path clears the mock session (store + fallback token)', async () => {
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
/* (e)+(f) — the prod-bundle guard + the unmistakable mock look        */
/* ------------------------------------------------------------------ */

describe('prod-bundle guard (§12.p — build-time elimination, not a runtime guard)', () => {
  it('the dynamic-import edge is gated INLINE in the loader module — in-module folding; a cross-module const would not fold', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/lib/notext/mockLogin.ts'), 'utf8').replace(
      /\s+/g,
      ' '
    );
    const gate = src.match(
      /if \(([^)]*import\.meta\.env\.PUBLIC_API_MOCKS[^)]*)\) \{ return import\( ?'/
    );
    expect(gate, 'the gate must wrap the dynamic import edge').not.toBeNull();
    expect(gate?.[1]).toContain("import.meta.env.PUBLIC_API_MOCKS === '1'");
    expect(gate?.[1]).not.toContain('import.meta.env.DEV'); // the transport flag is the only gate
    expect(src).toContain('return null;');
  });

  it('the login page never imports the mock screen statically and routes start() through the loader', () => {
    const page = readFileSync(join(WEB_ROOT, 'src/routes/login/+page.svelte'), 'utf8');
    expect(page).not.toMatch(/import\s+\w+\s+from\s+'[^']*MockAuthScreen\.svelte'/);
    expect(page).toContain('loadMockLoginScreen');
    // the prod shape: the button opens the popup ONLY when the loader is null
    const start = page.match(/function start\(\): void \{[\s\S]*?\n {2}\}/)?.[0] ?? '';
    expect(start).toContain('mockScreenPromise !== null');
    expect(start).toContain('machine.start(currentTarget())');
  });

  it('the mock screen cannot be confused with real GitHub: dashed muted border + badge copy, no accent colors, no raw hex (§I7)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/login/MockAuthScreen.svelte'),
      'utf8'
    );
    expect(src).toContain('border: 1px dashed'); // muted card border
    expect(src).toContain("translate($locale, 'nt.login.mock.badge')"); // the badge
    expect(src).not.toMatch(/accent-blue|--success|green/); // no GitHub-blue, no green
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/); // no raw hex in .svelte
    // the badge value itself is the unmistakable copy in both dictionaries
    const en = readFileSync(join(WEB_ROOT, 'src/lib/i18n/en.ts'), 'utf8');
    const ru = readFileSync(join(WEB_ROOT, 'src/lib/i18n/ru.ts'), 'utf8');
    expect(en).toContain("'nt.login.mock.badge': 'MOCK — development only'");
    expect(ru).toMatch(/'nt\.login\.mock\.badge': 'МОК/);
  });
});
