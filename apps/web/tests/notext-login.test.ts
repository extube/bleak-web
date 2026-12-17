/**
 * The GitHub login flow tests (TZ §8.1, DESIGN §4.2): (a) the PURE state
 * machine — idle→waiting→done routes to the validated next, cancel aborts,
 * the 180 s timeout errors, the popup-close error-detection pragmatics;
 * (b) the mapped-error table → the exact nt.login.error.* copy keys;
 * (d) the already-authed immediate redirect; (e) component smoke — exactly
 * one GitHub-blue button (never green), the waiting state announced
 * politely with a working cancel, and the popup-blocked branch rendering
 * the "Open GitHub" default button. window.open and the timers are
 * injectable/mocked — no real popup, no real network (TZ §I7).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { join, sep } from 'node:path';
import { readFileSync } from 'node:fs';

// Owner directive 2026-12-03: the dev login gate reads import.meta.env at
// module eval — pin the PROD shape for this whole file BEFORE the static
// imports, so everything below tests the REAL popup flow (the simulated
// GitHub authorize screen rides the DEV mode; its suites live in
// tests/notext-dev-login.test.ts).
vi.hoisted(() => {
  (import.meta.env as { PUBLIC_NODE_ENV?: string }).PUBLIC_NODE_ENV = 'PROD';
});

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

/* ------------------------------------------------------------------ */
/* (a)+(b) — the pure machine: a fake popup + a manual injected clock, */
/* no vitest fake timers needed here (the clock is a dep).             */
/* ------------------------------------------------------------------ */

import {
  LoginMachine,
  LOGIN_ERROR_COPY,
  loginErrorReason,
  safeNext,
  type LoginMachineDeps,
  type LoginPopup,
  type LoginState
} from '../src/lib/notext/login';

type FakeTimer = { fn: () => void; at: number; alive: boolean };

interface Harness {
  deps: LoginMachineDeps;
  popup: LoginPopup & { closed: boolean };
  probe: ReturnType<typeof vi.fn<() => Promise<string | null>>>;
  poll: ReturnType<typeof vi.fn<() => Promise<boolean>>>;
  onDone: ReturnType<typeof vi.fn<(target: string) => void>>;
  navigate: ReturnType<typeof vi.fn<(url: string) => void>>;
  authed: { value: boolean };
  /** Advance the injected clock, firing every due timer (with microtask
   * flushes between — the tick's async poll re-arms the next one). */
  advance(ms: number): Promise<void>;
}

function makeHarness(): Harness {
  let now = 1_000_000;
  const timers: FakeTimer[] = [];
  const flush = async (): Promise<void> => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
  };
  const popup: LoginPopup & { closed: boolean } = {
    closed: false,
    close: vi.fn(),
    probeError: vi.fn(async () => null)
  };
  const authed = { value: false };
  const poll = vi.fn(async () => authed.value);
  const onDone = vi.fn();
  const navigate = vi.fn();
  const deps: LoginMachineDeps = {
    startUrl: () => '/api/auth/github/start',
    openPopup: () => popup,
    navigate,
    poll,
    schedule: (fn, ms) => {
      const t: FakeTimer = { fn, at: now + ms, alive: true };
      timers.push(t);
      return () => {
        t.alive = false;
      };
    },
    now: () => now,
    onDone
  };
  return {
    deps,
    popup,
    probe: popup.probeError as ReturnType<typeof vi.fn<() => Promise<string | null>>>,
    poll,
    onDone,
    navigate,
    authed,
    advance: async (ms: number) => {
      now += ms;
      for (;;) {
        const due = timers.filter((t) => t.alive && t.at <= now).sort((a, b) => a.at - b.at)[0];
        if (!due) break;
        due.alive = false;
        due.fn();
        await flush();
      }
      await flush();
    }
  };
}

/** Subscribe the machine once per test and expose the latest state. */
function track(machine: LoginMachine): { current: LoginState } {
  let current: LoginState = { kind: 'idle' };
  machine.state.subscribe((s) => (current = s));
  return {
    get current() {
      return current;
    }
  };
}

describe('login state machine (pure, injectable clock/poll — TZ §8.1 a)', () => {
  it('idle → waiting → done routes to the validated next and closes the popup', async () => {
    const h = makeHarness();
    const m = new LoginMachine(h.deps);
    const s = track(m);
    expect(s.current).toEqual({ kind: 'idle' });

    m.start('/harness');
    expect(s.current).toEqual({ kind: 'waiting' });
    expect(h.poll).not.toHaveBeenCalled(); // the first tick waits 1.5 s

    await h.advance(1500);
    expect(h.poll).toHaveBeenCalledTimes(1);
    expect(s.current).toEqual({ kind: 'waiting' });

    h.authed.value = true;
    await h.advance(1500);
    expect(h.poll).toHaveBeenCalledTimes(2);
    expect(s.current).toEqual({ kind: 'done' });
    expect(h.onDone).toHaveBeenCalledWith('/harness');
    expect(h.popup.close).toHaveBeenCalled();
  });

  it('cancel aborts the poll timer, closes the popup, returns to idle', async () => {
    const h = makeHarness();
    const m = new LoginMachine(h.deps);
    const s = track(m);
    m.start('/harness');
    await h.advance(1500);
    expect(h.poll).toHaveBeenCalledTimes(1);

    m.cancel();
    expect(s.current).toEqual({ kind: 'idle' });
    expect(h.popup.close).toHaveBeenCalled();

    const polls = h.poll.mock.calls.length;
    await h.advance(60_000); // no scheduled ticks survive the cancel
    expect(h.poll.mock.calls.length).toBe(polls);
  });

  it('the 180 s timeout errors (the generic card) and closes the popup', async () => {
    const h = makeHarness();
    const m = new LoginMachine(h.deps);
    const s = track(m);
    m.start('/harness');

    await h.advance(180_000); // every 1.5 s tick polls; none ever auths
    expect(s.current).toEqual({ kind: 'error', reason: 'network' });
    expect(h.popup.close).toHaveBeenCalled();

    const polls = h.poll.mock.calls.length;
    await h.advance(10_000); // the timer chain is dead — no stray polls
    expect(h.poll.mock.calls.length).toBe(polls);
  });

  it('popup closed WITHOUT a session: one final poll (the source of truth), then ONE body read → the mapped card', async () => {
    const h = makeHarness();
    const m = new LoginMachine(h.deps);
    const s = track(m);
    m.start('/harness');
    h.popup.closed = true; // the user closed it mid-flow
    h.probe.mockResolvedValueOnce('503');
    await h.advance(1500);
    expect(h.poll).toHaveBeenCalledTimes(1); // the final poll
    expect(h.probe).toHaveBeenCalledTimes(1); // the ONE same-origin read
    expect(s.current).toEqual({ kind: 'error', reason: '503' });
    expect(h.popup.close).toHaveBeenCalled();
  });

  it('popup closed without a session AND the body unreadable → the generic card; a session on the final poll wins', async () => {
    const h = makeHarness();
    const m = new LoginMachine(h.deps);
    const s = track(m);
    m.start('/harness');
    h.popup.closed = true;
    h.probe.mockResolvedValueOnce(null);
    await h.advance(1500);
    expect(s.current).toEqual({ kind: 'error', reason: 'network' });

    const h2 = makeHarness();
    const m2 = new LoginMachine(h2.deps);
    const s2 = track(m2);
    m2.start('/harness');
    h2.popup.closed = true;
    h2.authed.value = true;
    await h2.advance(1500);
    expect(s2.current).toEqual({ kind: 'done' });
    expect(h2.onDone).toHaveBeenCalledWith('/harness');
    expect(h2.probe).not.toHaveBeenCalled(); // success needs no body read
  });

  it('window.open returns null → the popup-blocked branch; "Open GitHub" navigates the same window', () => {
    const h = makeHarness();
    const blocked: LoginMachineDeps = { ...h.deps, openPopup: () => null };
    const m = new LoginMachine(blocked);
    const s = track(m);
    m.start('/harness');
    expect(s.current).toEqual({ kind: 'popup-blocked' });
    m.openSameWindow();
    expect(h.navigate).toHaveBeenCalledWith('/api/auth/github/start');
  });

  it('the error card restarts (Try again → waiting again); start is ignored while waiting', async () => {
    const h = makeHarness();
    const m = new LoginMachine(h.deps);
    const s = track(m);
    m.start('/harness');
    m.start('/harness'); // ignored — already waiting
    expect(h.poll).not.toHaveBeenCalled();
    await h.advance(180_000);
    expect(s.current).toEqual({ kind: 'error', reason: 'network' });
    m.start('/harness/settings'); // Try again — allowed from error
    expect(s.current).toEqual({ kind: 'waiting' });
    h.authed.value = true;
    await h.advance(1500);
    expect(h.onDone).toHaveBeenCalledWith('/harness/settings');
  });

  it('destroy() on unmount aborts the timers and closes the popup', async () => {
    const h = makeHarness();
    const m = new LoginMachine(h.deps);
    m.start('/harness');
    m.destroy();
    expect(h.popup.close).toHaveBeenCalled();
    await h.advance(60_000);
    expect(h.poll).not.toHaveBeenCalled();
  });
});

describe('mapped-error table (TZ §8.1 b — exact nt.login.error.* copy keys)', () => {
  it('the backend error codes (auth_github.go writeErr) map to the DESIGN §4.2 reasons', () => {
    expect(loginErrorReason('rate_limited')).toBe('429');
    expect(loginErrorReason('not_configured')).toBe('503');
    expect(loginErrorReason('github_exchange_failed')).toBe('502');
    expect(loginErrorReason('github_profile_failed')).toBe('502');
    expect(loginErrorReason('invalid_state')).toBe('network');
    expect(loginErrorReason('internal')).toBe('network');
    expect(loginErrorReason(null)).toBe('network');
    expect(loginErrorReason(undefined)).toBe('network');
  });

  it('each reason carries the EXACT nt.login.error.* copy key', () => {
    expect(LOGIN_ERROR_COPY['429']).toBe('nt.login.error.429');
    expect(LOGIN_ERROR_COPY['503']).toBe('nt.login.error.503');
    expect(LOGIN_ERROR_COPY['502']).toBe('nt.login.error.502');
    expect(LOGIN_ERROR_COPY.network).toBe('nt.login.error.network');
    expect(Object.keys(LOGIN_ERROR_COPY).sort()).toEqual(['429', '502', '503', 'network']);
  });

  it('the copy keys exist in the EN dictionary with the DESIGN §6.2 values verbatim', async () => {
    const { en } = await import('../src/lib/i18n/en');
    expect(en['nt.login.error.429']).toBe('Too many attempts. Wait a minute and try again.');
    expect(en['nt.login.error.503']).toBe("GitHub sign-in isn't configured on the server yet.");
    expect(en['nt.login.error.502']).toBe("GitHub sign-in failed on the server's side. Try again.");
    expect(en['nt.login.error.network']).toBe("Can't reach the hub.");
  });
});

describe('safeNext — the ^/harness(/|$) rule (DESIGN §1.1/§3.4, TZ §I6)', () => {
  it('accepts harness paths only; everything else (incl. /login, //evil) falls back to /harness', () => {
    expect(safeNext('/harness')).toBe('/harness');
    expect(safeNext('/harness/settings')).toBe('/harness/settings');
    expect(safeNext('/harness/settings?x=1')).toBe('/harness/settings');
    expect(safeNext('/harness?chat=x')).toBe('/harness');
    expect(safeNext(null)).toBe('/harness');
    expect(safeNext('')).toBe('/harness');
    expect(safeNext('/login')).toBe('/harness');
    expect(safeNext('//evil.example')).toBe('/harness');
    expect(safeNext('https://evil.example')).toBe('/harness');
    expect(safeNext('/harnessX')).toBe('/harness');
  });
});

/* ------------------------------------------------------------------ */
/* (d)+(e) — component smoke: the $app seams + the notext transport    */
/* mocked; window.open stubbed; vitest fake timers drive the polls.    */
/* ------------------------------------------------------------------ */

const { pageMock, gotoMock, meMock, listMock, createMock } = vi.hoisted(() => ({
  pageMock: { url: new URL('http://localhost/login') },
  gotoMock: vi.fn(),
  meMock: vi.fn(),
  listMock: vi.fn(),
  createMock: vi.fn()
}));

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', () => ({
  notext: {
    me: meMock,
    listAgentTokens: listMock,
    createAgentToken: createMock,
    githubStartUrl: () => '/api/auth/github/start'
  }
}));

import Page from '../src/routes/login/+page.svelte';
import { session } from '../src/lib/notext/session';
import { saveAgentTokenPair } from '../src/lib/notext/agentTokens';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const idleUser = { id: 1, login: 'octo', name: 'Octo', avatar_url: null };

/** A fake popup Window-like object (what window.open returns): same-origin
 * location + a settable final body — the page's REAL probe logic runs over
 * it (cross-origin/unreadable behavior comes free). window.open "reopens"
 * it closed=false, like a fresh popup for the Try-again restart. */
function fakeGithubWindow(): {
  win: {
    closed: boolean;
    close: ReturnType<typeof vi.fn>;
    location: { origin: string; href: string };
    document: { body: { textContent: string } };
  };
  openMock: ReturnType<typeof vi.fn>;
} {
  const win = {
    closed: false,
    close: vi.fn(),
    location: { origin: window.location.origin, href: '/api/auth/github/callback' },
    document: { body: { textContent: '' } }
  };
  const openMock = vi.fn(() => {
    win.closed = false;
    return win as unknown as Window;
  });
  return { win, openMock };
}

beforeEach(() => {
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
  pageMock.url = new URL('http://localhost/login');
  gotoMock.mockClear();
  meMock.mockReset();
  listMock.mockReset();
  createMock.mockReset();
  meMock.mockRejectedValue(new Error('notext-node 401 (unauthorized) on /api/me'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Render + settle the onMount auth check (refreshSession → me → the
 * store/redirect decision). Works under fake and real timers alike. */
async function renderSettled(): Promise<void> {
  render(Page);
  await tick();
  await vi.advanceTimersByTimeAsync(0);
  await tick();
}

describe('/login page (DESIGN §4.2)', () => {
  it('renders exactly ONE GitHub-blue "Sign in with GitHub" button with the inline mark — never green', async () => {
    vi.useFakeTimers();
    await renderSettled();
    const buttons = screen.getAllByRole('button', { name: 'Sign in with GitHub' });
    expect(buttons).toHaveLength(1);
    // the inline SVG mark rides inside the button
    expect(document.querySelector('button svg.mark')).not.toBeNull();
    // GitHub-blue, never green: the button rule in the source is
    // token-driven var(--accent-blue) with no green token or raw hex.
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/+page.svelte'), 'utf8');
    const githubRule = src.match(/\.github\s*\{[^}]*\}/)?.[0] ?? '';
    expect(githubRule).toContain('background: var(--accent-blue)');
    expect(githubRule).not.toMatch(/green|--success/);
    expect(githubRule).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('click opens the OAuth popup (browser navigation, never fetched) and switches to the waiting state — disabled button + spinner, hint, polite announcement, working cancel', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    await renderSettled();
    const mountPolls = meMock.mock.calls.length; // the onMount auth check

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    expect(openMock).toHaveBeenCalledWith(
      '/api/auth/github/start',
      'notext-login',
      'width=680,height=720'
    );

    await vi.advanceTimersByTimeAsync(1600); // the first 1.5 s poll (401 → keep polling)
    expect(meMock.mock.calls.length).toBe(mountPolls + 1);

    // waiting: disabled button + spinner, cancel ghost, hint, polite live region
    const waiting = screen.getByRole('button', {
      name: 'Waiting for GitHub…'
    }) as HTMLButtonElement;
    expect(waiting.disabled).toBe(true);
    expect(document.querySelector('.waiting[aria-live="polite"]')).not.toBeNull();
    expect(document.querySelector('.spinner')).not.toBeNull();
    expect(screen.getByText('Complete the sign-in in the pop-up window.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();

    // cancel: aborts the poll, closes the popup, back to idle
    await screen.getByRole('button', { name: 'Cancel' }).click();
    await tick();
    expect(screen.queryByText('Waiting for GitHub…')).toBeNull();
    const polls = meMock.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10_000); // no stray polls after cancel
    expect(meMock.mock.calls.length).toBe(polls);
  });

  it('success: the poll sets the session, the popup closes and the app routes to the validated next', async () => {
    vi.useFakeTimers();
    const { win, openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    // the MOUNT auth check must fail (call 1); the machine's poll succeeds
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({ user: idleUser, agents: [] });
    pageMock.url = new URL('http://localhost/login?next=%2Fharness%2Fsettings');
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);

    expect(gotoMock).toHaveBeenCalledWith('/harness/settings');
    expect(win.close).toHaveBeenCalled();
    // the card never flashes back — the busy area holds until navigation
    expect(screen.queryByRole('button', { name: 'Sign in with GitHub' })).toBeNull();
    expect(get(session)?.user.login).toBe('octo');
  });

  it('§25.3 login-token REUSE: a FRESH browser (no stored pair) mints ONE token for the FIRST owned agent — NO cross-check GET, the pair saved {token, id}; the plaintext never renders', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    // the MOUNT auth check must fail (call 1); the machine's poll succeeds
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [
        { id: 'agent-1', slug: 'ada', name: 'Ada' },
        { id: 'agent-2', slug: 'grace', name: 'Grace' }
      ]
    });
    createMock.mockResolvedValue({
      token: 'a2h_mintedlogintoken9999',
      id: 'tok_login',
      created_at: '2026-12-08T12:00:00Z'
    });
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    // the login routed; the session is set
    expect(gotoMock).toHaveBeenCalledWith('/harness');
    expect(get(session)?.user.login).toBe('octo');
    // ONE mint, for the FIRST agent only (me.agents[0]); no stored pair →
    // the cross-check list GET never runs
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(createMock).toHaveBeenCalledWith('agent-1');
    expect(listMock).not.toHaveBeenCalled();
    // the custody pair saved: the minted token + its server id — the §26.3
    // pair REPLACES whatever was stored (the JSON pair under the ONE key)
    expect(localStorage.getItem('notext.agentToken.agent-1')).toBe(
      JSON.stringify({ token: 'a2h_mintedlogintoken9999', id: 'tok_login' })
    );
    // the plaintext never renders on the login page
    expect(document.body.textContent).not.toContain('a2h_mintedlogintoken9999');
  });

  it('§25.3 no-double-create: an ACTIVE stored pair (its id in the session-only list) is REUSED — the cross-check GET runs, NO POST, the pair untouched', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    saveAgentTokenPair('agent-1', { token: 'a2h_activestoredtoken99', id: 'tok_active' });
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [{ id: 'agent-1', slug: 'ada', name: 'Ada' }]
    });
    listMock.mockResolvedValue([
      { id: 'tok_active', created_at: '2026-12-01T10:00:00Z' },
      { id: 'tok_other', created_at: '2026-12-02T10:00:00Z' }
    ]);
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    expect(get(session)?.user.login).toBe('octo');
    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(1));
    expect(listMock).toHaveBeenCalledWith('agent-1');
    // the no-double-create invariant: repeated logins NEVER POST
    expect(createMock).not.toHaveBeenCalled();
    // the stored pair is untouched (still exactly ONE stored pair)
    expect(localStorage.getItem('notext.agentToken.agent-1')).toBe(
      JSON.stringify({ token: 'a2h_activestoredtoken99', id: 'tok_active' })
    );
  });

  it('§25.3 repeated logins: a second login with the pair minted by the first REUSES it (the list GET runs again, still NO POST)', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [{ id: 'agent-1', slug: 'ada', name: 'Ada' }]
    });
    createMock.mockResolvedValue({ token: 'a2h_mintedlogintoken9999', id: 'tok_login' });
    // first login: fresh browser → mint; the server now lists the minted id
    await renderSettled();
    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    listMock.mockResolvedValue([{ id: 'tok_login', created_at: '2026-12-08T12:00:00Z' }]);

    // SECOND login on the same browser: the stored active pair is reused
    cleanup();
    session.set(null);
    // the second mount's auth check must fail too (a fresh /login visit)
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    await renderSettled();
    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    await waitFor(() => expect(listMock).toHaveBeenCalledTimes(1));
    expect(createMock).toHaveBeenCalledTimes(1); // still the FIRST login's mint
    expect(localStorage.getItem('notext.agentToken.agent-1')).toBe(
      JSON.stringify({ token: 'a2h_mintedlogintoken9999', id: 'tok_login' })
    );
  });

  it('§25.3 a REVOKED stored pair (its id ABSENT from the list) falls back to minting — exactly one POST; the pair is replaced', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    saveAgentTokenPair('agent-1', { token: 'a2h_revokedstoredtoken1', id: 'tok_gone' });
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [{ id: 'agent-1', slug: 'ada', name: 'Ada' }]
    });
    // the revoked token disappeared from the list immediately
    listMock.mockResolvedValue([{ id: 'tok_other', created_at: '2026-12-02T10:00:00Z' }]);
    createMock.mockResolvedValue({ token: 'a2h_freshmintedtoken999', id: 'tok_new' });
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(createMock).toHaveBeenCalledWith('agent-1');
    expect(listMock).toHaveBeenCalledTimes(1);
    // the mint REPLACES the revoked pair (§26.3 — exactly ONE stored pair)
    expect(localStorage.getItem('notext.agentToken.agent-1')).toBe(
      JSON.stringify({ token: 'a2h_freshmintedtoken999', id: 'tok_new' })
    );
  });

  it('§25.3 an id-null pair (legacy plaintext / imported — unvalidatable) MINTS on login; the cross-check GET never runs', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    saveAgentTokenPair('agent-1', { token: 'a2h_legacyimportedtoken', id: null });
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [{ id: 'agent-1', slug: 'ada', name: 'Ada' }]
    });
    createMock.mockResolvedValue({ token: 'a2h_mintedoverlegacy9999', id: 'tok_new' });
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    expect(listMock).not.toHaveBeenCalled();
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem('notext.agentToken.agent-1')).toBe(
      JSON.stringify({ token: 'a2h_mintedoverlegacy9999', id: 'tok_new' })
    );
  });

  it('§25.3 the cross-check FAILS (network/5xx/401/404) → NO mint this login — the conservative no-op (a transient failure never double-creates); the login completes', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    saveAgentTokenPair('agent-1', { token: 'a2h_activestoredtoken99', id: 'tok_active' });
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [{ id: 'agent-1', slug: 'ada', name: 'Ada' }]
    });
    listMock.mockRejectedValue(new Error('notext-node 500 (server_error) on /api/me/agents/agent-1/tokens'));
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    // the routing + the session survive (best-effort, never breaks the login)
    expect(gotoMock).toHaveBeenCalledWith('/harness');
    expect(get(session)?.user.login).toBe('octo');
    expect(listMock).toHaveBeenCalledTimes(1);
    expect(createMock).not.toHaveBeenCalled();
    // the stored pair is untouched
    expect(localStorage.getItem('notext.agentToken.agent-1')).toBe(
      JSON.stringify({ token: 'a2h_activestoredtoken99', id: 'tok_active' })
    );
  });

  it('§25.3 me.agents EMPTY → neither the cross-check GET nor the POST runs; custody under a DIFFERENT agent id is never consulted (and the unregistered user lands on /record — owner directive 2026-12-15)', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({ user: idleUser, agents: [] });
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    // the unregistered user's default landing is /record (2026-12-15)
    expect(gotoMock).toHaveBeenCalledWith('/record');
    expect(listMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();

    // a pair stored under ANOTHER user's agent id (a different GitHub
    // user on the same browser) is never consulted — the current user's
    // first agent has no key → mint (no GET)
    cleanup();
    session.set(null);
    localStorage.clear();
    // task 247: the fresh browser cleared the consent too — re-pass the
    // gate before the second login round
    localStorage.setItem(
      'notext.consent',
      JSON.stringify({ policy_version: '1', accepted_at: new Date().toISOString() })
    );
    saveAgentTokenPair('agent-other', { token: 'a2h_someoneelsespair000', id: 'tok_stale' });
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [{ id: 'agent-1', slug: 'ada', name: 'Ada' }]
    });
    createMock.mockResolvedValue({ token: 'a2h_mintedfornewuser999', id: 'tok_new' });
    await renderSettled();
    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    expect(listMock).not.toHaveBeenCalled();
    await waitFor(() => expect(createMock).toHaveBeenCalledWith('agent-1'));
    expect(localStorage.getItem('notext.agentToken.agent-other')).toBe(
      JSON.stringify({ token: 'a2h_someoneelsespair000', id: 'tok_stale' })
    );
  });

  it('§25.3 the mint is BEST-EFFORT: a failed POST never breaks the login (the session + the routing carry on)', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({
      user: idleUser,
      agents: [{ id: 'agent-1', slug: 'ada', name: 'Ada' }]
    });
    createMock.mockRejectedValue(new Error('notext-node 500 (server_error) on /api/me/agents/a1/tokens'));
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    await tick();

    expect(gotoMock).toHaveBeenCalledWith('/harness');
    expect(get(session)?.user.login).toBe('octo');
    expect(createMock).toHaveBeenCalledTimes(1);
    // nothing was written into custody
    expect(localStorage.getItem('notext.agentToken.agent-1')).toBeNull();
  });

  it('the mapped error card renders with role=alert + "Try again"; Try again restarts the flow', async () => {
    vi.useFakeTimers();
    const { win, openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    // the popup closed without a session; the final body reads rate_limited
    win.closed = true;
    win.document.body.textContent = JSON.stringify({ error: { code: 'rate_limited' } });
    await vi.advanceTimersByTimeAsync(1600);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Too many attempts. Wait a minute and try again.');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();

    // Try again restarts: a fresh popup, waiting again, no error card
    await screen.getByRole('button', { name: 'Try again' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    expect(screen.getByRole('button', { name: 'Waiting for GitHub…' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('§12.p prod shape: the mock authorize screen NEVER appears — the click goes straight to the OAuth popup', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await tick();
    // the mock surface is dev-only: no badge, no consent screen, no input
    expect(screen.queryByText('MOCK — development only')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Authorize' })).toBeNull();
    expect(screen.queryByLabelText('GitHub login')).toBeNull();
    expect(openMock).toHaveBeenCalledWith('/api/auth/github/start', 'notext-login', 'width=680,height=720');
  });

  it('popup blocked: window.open → null renders the inline notice + the "Open GitHub" default button', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('open', vi.fn(() => null));
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await tick();
    expect(
      screen.getByText(
        "Pop-up blocked. Continuing in this window — sign in on GitHub, and you'll be brought back."
      )
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Open GitHub' })).toBeTruthy();
  });

  it('already-authed arrival redirects immediately to the validated next — the card never renders', async () => {
    vi.useFakeTimers();
    meMock.mockResolvedValue({ user: idleUser, agents: [] }); // GET /api/me → 200
    pageMock.url = new URL('http://localhost/login?next=%2Fharness%2Fagents');
    await renderSettled();

    expect(gotoMock).toHaveBeenCalledWith('/harness/agents');
    expect(screen.queryByRole('button', { name: 'Sign in with GitHub' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('out-of-scope ?next= is ignored (the agent-aware default: /record for an unregistered user); no token material in the DOM', async () => {
    vi.useFakeTimers();
    const { openMock } = fakeGithubWindow();
    vi.stubGlobal('open', openMock);
    // the MOUNT auth check must fail (call 1); the machine's poll succeeds
    meMock.mockRejectedValueOnce(new Error('notext-node 401 (unauthorized) on /api/me'));
    meMock.mockResolvedValue({ user: idleUser, agents: [] });
    pageMock.url = new URL('http://localhost/login?next=//evil.example');
    await renderSettled();

    await screen.getByRole('button', { name: 'Sign in with GitHub' }).click();
    await vi.advanceTimersByTimeAsync(1600);
    expect(gotoMock).toHaveBeenCalledWith('/record');
    // the start URL carries no token material; nothing token-shaped in the DOM
    expect(openMock).toHaveBeenCalledWith(
      '/api/auth/github/start',
      'notext-login',
      expect.anything()
    );
    expect(document.body.textContent).not.toMatch(/a2[hu]_/);
  });
});
