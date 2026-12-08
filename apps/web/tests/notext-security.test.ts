/**
 * The Security block (owner §24.3, DESIGN §23.3): the server-stored
 * multi-token surface in Settings — the list rows (the deterministic
 * `YYYY-MM-DD HH:MM` created stamp with the full ISO in the title attr,
 * the PRIMARY chip, the 28px §13.0 trash icon button that revokes
 * DIRECTLY, no confirm), the Mint flow (plaintext shown ONCE in the
 * inline reveal — the nt.reveal.warn line + the click-to-copy row +
 * the Done dismiss; memory-only, no custody write, never displayed
 * again), the states (loading note / empty copy / 401 → login redirect
 * / 404 → gone + me-refresh / ErrorCard) and the web-session-only
 * reachability (NO `a2h_` material ever reaches the three calls — the
 * cookie session flows; the calls carry no Authorization header).
 * The transport is a controllable fake — no real network, token
 * material never asserted into logs/URLs.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { get } from 'svelte/store';
import { join, sep } from 'node:path';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const { state, calls, fetchFake, gotoMock } = vi.hoisted(() => {
  const state = {
    tokensStatus: 200 as number,
    mintStatus: 201 as number,
    revokeTokenStatus: 204 as number,
    tokens: [] as Array<Record<string, unknown>>,
    minted: null as Record<string, unknown> | null
  };
  const calls: Array<{ method: string; path: string; auth: string | null }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ method, path, auth: headers['Authorization'] ?? null });

    if (path === '/api/agents/a1' && method === 'GET') {
      return respond(200, {
        id: 'a1',
        slug: 'ada',
        name: 'Ada',
        status: 'active',
        created_at: '2026-12-01T10:00:00Z'
      });
    }
    if (path === '/api/me' && method === 'GET') {
      return respond(200, { user: USER_MOCK, agents: [AGENT_MOCK] });
    }
    // --- the multi-token surface (owner §24.3) ---
    if (path === '/api/me/agents/a1/tokens' && method === 'GET') {
      if (state.tokensStatus !== 200) {
        return respond(state.tokensStatus, {
          error: {
            code: state.tokensStatus === 404 ? 'not_found' : 'unauthorized',
            message: state.tokensStatus === 500 ? 'token table exploded' : 'nope'
          }
        });
      }
      return respond(200, { tokens: state.tokens });
    }
    if (path === '/api/me/agents/a1/tokens' && method === 'POST') {
      if (state.mintStatus !== 201) {
        return respond(state.mintStatus, {
          error: { code: state.mintStatus === 404 ? 'not_found' : 'unauthorized', message: 'nope' }
        });
      }
      return respond(201, state.minted);
    }
    if (path.startsWith('/api/me/agents/a1/tokens/') && method === 'DELETE') {
      if (state.revokeTokenStatus !== 204) {
        return respond(state.revokeTokenStatus, {
          error: {
            code: state.revokeTokenStatus === 404 ? 'not_found' : 'unauthorized',
            message: 'nope'
          }
        });
      }
      return new Response(null, { status: 204 }); // idempotent 204
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };

  const gotoMock = vi.fn();
  const USER_MOCK = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
  const AGENT_MOCK = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };
  return { state, calls, fetchFake, gotoMock, USER_MOCK, AGENT_MOCK };
});

vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import Page from '../src/routes/harness/settings/+page.svelte';
import SecurityPanel from '../src/lib/components/notext/settings/SecurityPanel.svelte';
import { session } from '../src/lib/notext/session';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { saveAgentToken } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: EN locale pinned (the §23.3 EN copy is asserted verbatim);
// the RU values are spot-checked in the i18n delta suite below.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };
const TOKEN = 'a2h_storedtoken1234567890';
const MINTED = {
  token: 'a2h_brandnewmintedtoken9999',
  id: 'tok_new',
  created_at: '2026-12-08T12:00:00Z'
};
const ROW_OLD = { id: 'tok_1', created_at: '2026-12-01T10:00:00Z', primary: true };
const ROW_NEW = { id: 'tok_2', created_at: '2026-12-07T09:30:00Z' };
/** The row the server's list gains after the POST (same id as MINTED). */
const ROW_MINTED = { id: 'tok_new', created_at: '2026-12-08T12:00:00Z' };

const t = (key: keyof typeof en): string => en[key];

const tokenCalls = (): Array<{ method: string; path: string; auth: string | null }> =>
  calls.filter((c) => c.path.startsWith('/api/me/agents/a1/tokens'));
const agentGets = (): Array<{ method: string; path: string; auth: string | null }> =>
  calls.filter((c) => c.path === '/api/agents/a1' && c.method === 'GET');

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', TOKEN); // the browser's own custody token (the connection check reads it)
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  calls.length = 0;
  state.tokensStatus = 200;
  state.mintStatus = 201;
  state.revokeTokenStatus = 204;
  state.tokens = [];
  state.minted = null;
  gotoMock.mockReset();
  setLocale('en');
});

afterEach(() => {
  cleanup();
});

/* ------------------------------------------------------------------ */
/* component smoke — SecurityPanel alone (transport-free)               */
/* ------------------------------------------------------------------ */

describe('SecurityPanel component (the §23.3 row anatomy)', () => {
  const base = {
    tokens: [ROW_OLD, ROW_NEW] as never[],
    loading: false,
    error: null,
    minted: null,
    busy: false,
    revokingId: null,
    onmint: vi.fn(),
    onrevoke: vi.fn(),
    ondismiss: vi.fn()
  };

  it('renders the rows in served order with the YYYY-MM-DD HH:MM stamp (full ISO in the title attr) and the PRIMARY chip on the mirroring row', () => {
    render(SecurityPanel, { props: { ...base, onmint: vi.fn(), onrevoke: vi.fn(), ondismiss: vi.fn() } });
    expect(screen.getByText(t('nt.settings.security.title'))).toBeTruthy();
    // the deterministic i18n-free stamp: the ISO sliced, no Intl
    expect(screen.getByText('2026-12-01 10:00')).toBeTruthy();
    expect(screen.getByText('2026-12-07 09:30')).toBeTruthy();
    const old = screen.getByText('2026-12-01 10:00');
    expect(old.getAttribute('title')).toBe('2026-12-01T10:00:00Z');
    // served order (oldest first) renders verbatim
    const rows = document.querySelectorAll('.rows > .row');
    expect(rows[0]?.textContent).toContain('2026-12-01 10:00');
    expect(rows[1]?.textContent).toContain('2026-12-07 09:30');
    // the PRIMARY chip: only on the mirroring row, the pinned copy
    const chips = screen.getAllByText(t('nt.settings.security.primary'));
    expect(chips).toHaveLength(1);
    expect(chips[0]?.closest('.row')).toBe(rows[0]);
  });

  it('the per-row revoke: a 28px §13.0 trash icon button with the interpolated accessible name; DIRECT revoke on click (no confirm dialog ever)', async () => {
    const onrevoke = vi.fn();
    render(SecurityPanel, { props: { ...base, onrevoke } });
    const aria1 = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-01 10:00');
    const aria2 = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-07 09:30');
    const btn1 = screen.getByRole('button', { name: aria1 }) as HTMLButtonElement;
    const btn2 = screen.getByRole('button', { name: aria2 });
    // title + aria-label carry the SAME interpolated name (the §13.0 kit
    // tooltip pattern; the date disambiguates for screen readers)
    expect(btn1.getAttribute('title')).toBe(aria1);
    // the §13.0 pattern pins: real button, 28px ghost, the trash glyph
    expect(btn1.tagName).toBe('BUTTON');
    expect((btn1 as HTMLButtonElement).type).toBe('button');
    expect(btn1.className).toContain('icon-btn');
    const glyph = btn1.querySelector('svg path');
    expect(btn1.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(glyph?.getAttribute('stroke')).toBe('currentColor');
    expect(glyph?.getAttribute('stroke-width')).toBe('1.3');
    expect(glyph?.getAttribute('fill')).toBe('none');
    // DIRECT revoke: click fires the handler with the row's id — and NO
    // confirm dialog renders anywhere
    await fireEvent.click(btn1);
    expect(onrevoke).toHaveBeenCalledWith('tok_1');
    expect(screen.queryByRole('dialog')).toBeNull();
    // the other row's button is independent
    await fireEvent.click(btn2);
    expect(onrevoke).toHaveBeenCalledWith('tok_2');
    expect(onrevoke).toHaveBeenCalledTimes(2);
  });

  it("while a revoke is in flight only THAT row's button disables (the others stay interactive); the Mint button disables while busy", async () => {
    render(SecurityPanel, {
      props: { ...base, busy: true, revokingId: 'tok_1', onmint: vi.fn(), onrevoke: vi.fn(), ondismiss: vi.fn() }
    });
    const aria1 = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-01 10:00');
    const aria2 = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-07 09:30');
    expect((screen.getByRole('button', { name: aria1 }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: aria2 }) as HTMLButtonElement).disabled).toBe(false);
    // Mint: disabled while any load/mint/revoke is in flight
    const mint = screen.getByRole('button', { name: t('nt.settings.security.mint') }) as HTMLButtonElement;
    expect(mint.disabled).toBe(true);
  });

  it('the states: loading note (first fetch) / empty copy with Mint reachable / the inline ErrorCard', () => {
    const { unmount } = render(SecurityPanel, {
      props: { ...base, tokens: [], loading: true, onmint: vi.fn(), onrevoke: vi.fn(), ondismiss: vi.fn() }
    });
    expect(screen.getByText(t('nt.common.loading'))).toBeTruthy();
    unmount();
    cleanup();

    render(SecurityPanel, {
      props: { ...base, tokens: [], onmint: vi.fn(), onrevoke: vi.fn(), ondismiss: vi.fn() }
    });
    expect(screen.getByText(t('nt.settings.security.empty'))).toBeTruthy();
    // no dead end: the Mint button is present and enabled
    const mint = screen.getByRole('button', { name: t('nt.settings.security.mint') }) as HTMLButtonElement;
    expect(mint.disabled).toBe(false);
    unmount();
    cleanup();

    render(SecurityPanel, {
      props: {
        ...base,
        error: { message: 'token table exploded', code: 'boom' },
        onmint: vi.fn(),
        onrevoke: vi.fn(),
        ondismiss: vi.fn()
      }
    });
    const alert = screen.getByRole('alert');
    expect(within(alert).getByText('token table exploded')).toBeTruthy();
    expect(within(alert).getByText('boom')).toBeTruthy();
  });

  it('the Mint reveal: the nt.reveal.warn line + the click-to-copy field (green check persists, "Copied" announce); Done dismisses and the plaintext is GONE', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    const ondismiss = vi.fn();
    const { rerender } = render(SecurityPanel, {
      props: { ...base, minted: MINTED as never, onmint: vi.fn(), onrevoke: vi.fn(), ondismiss }
    });    // the warning line reuses the existing nt.reveal.warn copy
    expect(screen.getByText(t('nt.reveal.warn'))).toBeTruthy();
    // the plaintext renders ONCE (the click-to-copy field)
    expect(screen.getByText(MINTED.token)).toBeTruthy();
    // the whole field is a real button with the nt.reveal.copy aria-label
    const field = screen.getByRole('button', { name: t('nt.reveal.copy') });
    await fireEvent.click(field);
    expect(writeText).toHaveBeenCalledWith(MINTED.token);
    // the copy glyph swapped to the green check + the one "Copied" announce
    await waitFor(() => {
      expect(document.querySelector('.token-field .check')).toBeTruthy();
      const status = [...document.querySelectorAll('[role="status"]')].find(
        (el) => el.textContent === t('nt.settings.copied')
      );
      expect(status).toBeTruthy();
    });
    // re-copy stays allowed (no masking at any point while mounted)
    await fireEvent.click(field);
    expect(writeText).toHaveBeenCalledTimes(2);
    expect(screen.getByText(MINTED.token)).toBeTruthy();

    // Done dismisses → the parent clears `minted` → the plaintext is
    // NEVER displayed again
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.security.done') }));
    expect(ondismiss).toHaveBeenCalledTimes(1);
    rerender({
      tokens: base.tokens as never[],
      loading: false,
      error: null,
      minted: null,
      busy: false,
      revokingId: null,
      onmint: vi.fn(),
      onrevoke: vi.fn(),
      ondismiss
    });
    await waitFor(() => {
      expect(screen.queryByText(MINTED.token)).toBeNull();
      expect(screen.queryByText(t('nt.reveal.warn'))).toBeNull();
    });
  });

  it('the Mint button fires the parent handler directly (no confirm)', async () => {
    const onmint = vi.fn();
    render(SecurityPanel, { props: { ...base, onmint } });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.security.mint') }));
    expect(onmint).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('i18n delta (§23.7): the six new keys carry the verbatim EN/RU copy; the four subdomain keys are gone', () => {
    expect(en['nt.settings.security.title']).toBe('Security');
    expect(ru['nt.settings.security.title']).toBe('Безопасность');
    expect(en['nt.settings.security.mint']).toBe('Mint token');
    expect(ru['nt.settings.security.mint']).toBe('Выпустить токен');
    expect(en['nt.settings.security.empty']).toBe(
      'No active tokens. Mint one to let another agent or device act as this agent.'
    );
    expect(ru['nt.settings.security.empty']).toBe(
      'Активных токенов нет. Выпустите токен, чтобы другой агент или устройство могли действовать от имени агента.'
    );
    expect(en['nt.settings.security.primary']).toBe('Primary');
    expect(ru['nt.settings.security.primary']).toBe('Основной');
    expect(en['nt.settings.security.revoke_row']).toBe('Revoke the token created {date}');
    expect(ru['nt.settings.security.revoke_row']).toBe('Отозвать токен, созданный {date}');
    expect(en['nt.settings.security.done']).toBe('Done');
    expect(ru['nt.settings.security.done']).toBe('Готово');
    for (const key of [
      'nt.settings.subdomain.title',
      'nt.settings.subdomain.caption',
      'nt.settings.subdomain.card_url',
      'nt.settings.subdomain.open'
    ] as const) {
      expect(Object.hasOwn(en, key)).toBe(false);
      expect(Object.hasOwn(ru, key)).toBe(false);
    }
  });
});

/* ------------------------------------------------------------------ */
/* integration through the SettingsView (the §23.3 state machine)       */
/* ------------------------------------------------------------------ */

describe('the Security block on /harness/settings', () => {
  it('renders in the order token → connection → security → language → log out, and lists the served tokens', async () => {
    state.tokens = [ROW_OLD, ROW_NEW];
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    // the block order (§23.3: the Subdomain slot)
    const ids: string[] = ['token', 'connection', 'security', 'language'];
    for (let i = 0; i < ids.length - 1; i++) {
      const a = document.getElementById(ids[i] ?? '');
      const b = document.getElementById(ids[i + 1] ?? '');
      expect(a).toBeTruthy();
      expect(b).toBeTruthy();
      expect(a!.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // the primary row carries the chip
    expect(screen.getByText(t('nt.settings.security.primary'))).toBeTruthy();
    expect(screen.getByText('2026-12-07 09:30')).toBeTruthy();
  });

  it('the loading note shows while the first fetch is in flight (no skeletons); the fetch lands into a single GET', async () => {
    render(Page);
    const security = document.getElementById('security') as HTMLElement;
    // the initial render carries the loading note inside the security
    // panel (the first fetch has not resolved in the same sync tick)
    expect(within(security).getByText(t('nt.common.loading'))).toBeTruthy();
    // the first fetch lands: the empty copy replaces it after ONE GET
    await waitFor(() => within(security).getByText(t('nt.settings.security.empty')));
    expect(tokenCalls().filter((c) => c.method === 'GET')).toHaveLength(1);
  });

  it('empty list → the pinned empty copy with Mint reachable', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.security.empty')));
    expect(
      (screen.getByRole('button', { name: t('nt.settings.security.mint') }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  });

  it('mint: click → POST (no bearer) → the plaintext shown ONCE in the reveal → the refreshed list gains the row → THAT row is deletable via its id; NO custody write, nothing persisted', async () => {
    state.tokens = [ROW_OLD];
    state.minted = MINTED;
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    localStorage.setItem('sentinel', 'keep');
    // the server's list gains the minted row between the POST and the
    // re-fetch (the mock reads the array at call time)
    state.tokens = [ROW_OLD, ROW_MINTED];
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.security.mint') }));
    // the POST went out with NO Authorization header (cookie session only)
    await waitFor(() => {
      const post = tokenCalls().find((c) => c.method === 'POST');
      expect(post).toBeTruthy();
      expect(post?.auth).toBeNull();
    });
    // the reveal shows the plaintext once
    await waitFor(() => screen.getByText(MINTED.token));
    // simultaneously the list re-fetched: the new row appears
    await waitFor(() => {
      expect(tokenCalls().filter((c) => c.method === 'GET')).toHaveLength(2);
      expect(screen.getByText('2026-12-08 12:00')).toBeTruthy();
    });
    // deleting THAT row again works via its id (the owner's explicit check)
    const newAria = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-08 12:00');
    const deleteNew = screen.getByRole('button', { name: newAria });
    state.tokens = [ROW_OLD];
    await fireEvent.click(deleteNew);
    await waitFor(() => {
      expect(
        tokenCalls().find((c) => c.method === 'DELETE' && c.path === '/api/me/agents/a1/tokens/tok_new')
      ).toBeTruthy();
    });
    // the refreshed list dropped the row
    await waitFor(() => expect(screen.queryByText('2026-12-08 12:00')).toBeNull());
    // NO custody write: no NEW storage keys, no plaintext persisted, the
    // browser's own token is untouched
    const keys = Object.keys(localStorage).filter((k) => k !== 'sentinel');
    expect(keys.sort()).toEqual(['bleak.locale', 'notext.activeAgent', 'notext.agentToken.a1']);
    for (const key of keys) {
      expect(localStorage.getItem(key)).not.toContain(MINTED.token);
    }
  });

  it('Done dismisses the reveal — afterwards NO UI path displays the plaintext again (the list carries ids + dates only)', async () => {
    state.tokens = [ROW_OLD];
    state.minted = MINTED;
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    state.tokens = [ROW_OLD, ROW_MINTED];
    // mint → the once-only reveal
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.security.mint') }));
    await waitFor(() => screen.getByText(MINTED.token));
    // Done dismisses → the parent clears `minted` → the plaintext is
    // NEVER displayed again
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.security.done') }));
    await waitFor(() => expect(screen.queryByText(MINTED.token)).toBeNull());
    // the list keeps rendering WITHOUT the plaintext (ids + dates only)
    expect(screen.getByText('2026-12-01 10:00')).toBeTruthy();
    expect(screen.getByText('2026-12-08 12:00')).toBeTruthy();
    expect(document.body.textContent).not.toContain(MINTED.token);
  });

  it('revoke: DIRECT (no confirm) → DELETE with the row id (no bearer) → refresh-on-delete (the row disappears) + the connection re-checks (tokenVersion bump)', async () => {
    state.tokens = [ROW_OLD, ROW_NEW];
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    const beforeAgentGets = agentGets().length;
    const aria = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-07 09:30');
    state.tokens = [ROW_OLD]; // the server's post-revoke list
    await fireEvent.click(screen.getByRole('button', { name: aria }));
    await waitFor(() => {
      const del = tokenCalls().find((c) => c.method === 'DELETE');
      expect(del).toBeTruthy();
      expect(del?.path).toBe('/api/me/agents/a1/tokens/tok_2');
      expect(del?.auth).toBeNull(); // NO a2h_ material — the cookie flows
    });
    // refresh-on-delete: the list re-fetched and the row is gone
    await waitFor(() => {
      expect(screen.queryByText('2026-12-07 09:30')).toBeNull();
      expect(screen.getByText('2026-12-01 10:00')).toBeTruthy();
    });
    // the connection re-checked (tokenVersion bumped by the revoke)
    await waitFor(() => expect(agentGets().length).toBeGreaterThan(beforeAgentGets));
    // no confirm dialog was ever involved
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('idempotent 204: revoking an already-revoked/unknown id still lands in a refreshed, consistent list', async () => {
    state.tokens = [ROW_OLD];
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    state.revokeTokenStatus = 204; // the backend answers 204 for ANY id
    state.tokens = [ROW_OLD]; // nothing changed server-side
    const aria = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-01 10:00');
    await fireEvent.click(screen.getByRole('button', { name: aria }));
    await waitFor(() => {
      expect(tokenCalls().filter((c) => c.method === 'GET')).toHaveLength(2);
    });
    // the list is consistent: the remaining row still renders
    expect(screen.getByText('2026-12-01 10:00')).toBeTruthy();
    expect(screen.getByText(t('nt.settings.security.primary'))).toBeTruthy();
  });

  it('401 (no session): the store clears + the login redirect /login?next=/harness/settings', async () => {
    state.tokensStatus = 401;
    render(Page);
    await waitFor(() => {
      expect(get(session)).toBeNull();
      expect(gotoMock).toHaveBeenCalledWith('/login?next=%2Fharness%2Fsettings');
    });
  });

  it('404 (agent not owned): the gone copy + the me-refresh (the list self-heals)', async () => {
    state.tokensStatus = 404;
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.danger.gone'))).toBeTruthy();
      expect(calls.find((c) => c.method === 'GET' && c.path === '/api/me')).toBeTruthy();
    });
  });

  it("network/unexpected error: the inline ErrorCard with the server's human message", async () => {
    state.tokensStatus = 500;
    render(Page);
    await waitFor(() => screen.getByText('token table exploded'));
  });

  it('SESSION-ONLY reachability: every call to the three token endpoints carries NO Authorization header (no a2h_ material ever passed)', async () => {
    state.tokens = [ROW_OLD, ROW_NEW];
    state.minted = MINTED;
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    // mint: the POST + the re-fetch go out bearer-less
    state.tokens = [ROW_OLD, ROW_NEW, ROW_MINTED];
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.security.mint') }));
    await waitFor(() => screen.getByText('2026-12-08 12:00'));
    const aria = t('nt.settings.security.revoke_row').replace('{date}', '2026-12-08 12:00');
    state.tokens = [ROW_OLD];
    await fireEvent.click(screen.getByRole('button', { name: aria }));
    await waitFor(() => expect(screen.queryByText('2026-12-08 12:00')).toBeNull());
    // ALL token-surface calls went out bearer-less; the custody bearer
    // appears ONLY on the agent-surface connection check
    const tokenSurface = tokenCalls();
    expect(tokenSurface.length).toBeGreaterThan(2);
    for (const call of tokenSurface) {
      expect(call.auth).toBeNull();
    }
    for (const call of agentGets()) {
      expect(call.auth).toBe(`Bearer ${TOKEN}`);
    }
  });

  it('source pin: the SecurityPanel wiring passes no custody/agent-token material — the panel imports no agentTokens module and the SettingsView calls are bearer-less', () => {
    const panelSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/settings/SecurityPanel.svelte'),
      'utf8'
    );
    // no custody module, no a2h_ material: the panel is presentational
    expect(panelSrc).not.toMatch(/agentTokens/);
    expect(panelSrc).not.toMatch(/getAgentToken|saveAgentToken|AGENT_TOKEN/);
    const viewSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/settings/SettingsView.svelte'),
      'utf8'
    );
    // the three calls take NO bearer argument (the cookie session flows)
    expect(viewSrc).toMatch(/notext\.listAgentTokens\(agentId\)/);
    expect(viewSrc).toMatch(/notext\.createAgentToken\(agentId\)/);
    expect(viewSrc).toMatch(/notext\.revokeAgentToken\(agentId, tokenId\)/);
    // and the minted state is memory-only: never persisted (no
    // saveAgentToken/minted coupling), never logged
    expect(viewSrc).toMatch(/minted = await notext\.createAgentToken\(agentId\)/);
  });
});
