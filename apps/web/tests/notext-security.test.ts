/**
 * The Tokens block (Concept §26.2–§26.4): the server-stored multi-token
 * surface in Settings — FIRST in the panel order — with the head's TWO
 * §13.0 icon buttons (Import + "+"/Mint), the rows (the CONSTANT masked
 * `a2h_` line, the deterministic `YYYY-MM-DD HH:MM` created stamp with
 * the full ISO in the title attr, ONE delete icon button — NO copy
 * buttons on rows; the delete is CONFIRM-guarded and lands in the
 * idempotent-204 revoke + refresh + re-sort), the CURRENT row (the
 * browser-stored pair's id) highlighted + sorted top (rows without a
 * stored id render unhighlighted), the mint flow (plaintext shown ONCE
 * in the inline reveal strip — the nt.reveal.warn line + the
 * click-to-copy row + the Done dismiss; the mint ALSO writes the custody
 * pair {token, id} — §26.3 — and the plaintext is never displayed again
 * after dismissal), the states (loading note / empty copy with the head
 * actions reachable / 401 → login redirect / 404 → gone + me-refresh /
 * ErrorCard) and the web-session-only reachability (NO `a2h_` material
 * ever reaches the three calls — the cookie session flows; the calls
 * carry no Authorization header).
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
    // --- the multi-token surface (§26.2) ---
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
import TokensPanel from '../src/lib/components/notext/settings/TokensPanel.svelte';
import { session } from '../src/lib/notext/session';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { getAgentTokenPair, saveAgentToken, saveAgentTokenPair, clearAgentToken } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: EN locale pinned (the §26 copy is asserted verbatim);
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
const MASKED = `a2h_${'•'.repeat(16)}`;

const tokenCalls = (): Array<{ method: string; path: string; auth: string | null }> =>
  calls.filter((c) => c.path.startsWith('/api/me/agents/a1/tokens'));
const agentGets = (): Array<{ method: string; path: string; auth: string | null }> =>
  calls.filter((c) => c.path === '/api/agents/a1' && c.method === 'GET');
const deleteAria = (date: string): string =>
  t('nt.settings.tokens.delete_row').replace('{date}', date);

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
/* component smoke — TokensPanel alone (transport-free)                 */
/* ------------------------------------------------------------------ */

describe('TokensPanel component (the §26.2 row anatomy)', () => {
  const base = {
    tokens: [ROW_OLD, ROW_NEW] as never[],
    currentId: null as string | null,
    masked: MASKED,
    loading: false,
    error: null,
    minted: null,
    busy: false,
    revokingId: null,
    onmint: vi.fn(),
    ondelete: vi.fn(),
    onimport: vi.fn(() => 'saved' as const),
    ondismiss: vi.fn()
  };

  function fresh(): typeof base {
    return { ...base, onmint: vi.fn(), ondelete: vi.fn(), onimport: vi.fn(() => 'saved' as const), ondismiss: vi.fn() };
  }

  it('renders the rows with the CONSTANT masked line + the YYYY-MM-DD HH:MM stamp (full ISO in the title attr); NO primary chip, NO copy buttons on rows', () => {
    render(TokensPanel, { props: fresh() });
    expect(screen.getByText(t('nt.settings.tokens.title'))).toBeTruthy();
    // the deterministic i18n-free stamp: the ISO sliced, no Intl
    expect(screen.getByText('2026-12-01 10:00')).toBeTruthy();
    expect(screen.getByText('2026-12-07 09:30')).toBeTruthy();
    const old = screen.getByText('2026-12-01 10:00');
    expect(old.getAttribute('title')).toBe('2026-12-01T10:00:00Z');
    // the masked line: a2h_ + dots ONLY, on EVERY row, never a token character
    const masked = screen.getAllByLabelText('Agent token (masked)');
    expect(masked).toHaveLength(2);
    for (const m of masked) {
      expect(m.textContent).toBe(MASKED);
      expect(m.textContent).toMatch(/^a2h_•+$/);
    }
    // served order (oldest first) renders verbatim (no stored id → no lift)
    const rows = document.querySelectorAll('.rows > .row');
    expect(rows[0]?.textContent).toContain('2026-12-01 10:00');
    expect(rows[1]?.textContent).toContain('2026-12-07 09:30');
    // the PRIMARY chip is GONE (§26.2 — the key died with the rename)
    expect(screen.queryByText('Primary')).toBeNull();
    expect(Object.hasOwn(en, 'nt.settings.security.primary')).toBe(false);
    // NO copy buttons on rows: each row carries EXACTLY ONE button (the delete)
    for (const row of rows) {
      expect(row.querySelectorAll('button')).toHaveLength(1);
    }
    // no reveal → no copy affordance anywhere
    expect(screen.queryByRole('button', { name: t('nt.reveal.copy') })).toBeNull();
    // and the plaintext characters never render
    expect(document.body.textContent).not.toContain('storedtoken');
  });

  it('the head row: the title left, the TWO §13.0 icon buttons right (Import then "+"/Mint), real labeled buttons with the §18.3b glyphs', () => {
    render(TokensPanel, { props: fresh() });
    const importBtn = screen.getByRole('button', { name: t('nt.settings.tokens.import') });
    const mintBtn = screen.getByRole('button', { name: t('nt.settings.tokens.mint') });
    const title = document.getElementById('nt-settings-tokens-title') as HTMLElement;
    // the head wraps title + icons on ONE row; Import precedes Mint
    const head = importBtn.closest('.tokens-head');
    expect(head).toBeTruthy();
    expect(head?.contains(title)).toBe(true);
    expect(
      importBtn.compareDocumentPosition(mintBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      title.compareDocumentPosition(importBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // the §13.0 pattern pins: real <button> (keyboard-activatable), the
    // native title + a MATCHING aria-label, the §18.3b down-tray glyph on
    // the import, the "+" cross on the mint (16×16 viewBox, stroke
    // currentColor, no fill)
    for (const btn of [importBtn, mintBtn]) {
      expect(btn.tagName).toBe('BUTTON');
      expect((btn as HTMLButtonElement).type).toBe('button');
      expect(btn.getAttribute('title')).toBeTruthy();
      expect(btn.getAttribute('aria-label')).toBe(btn.getAttribute('title'));
      expect(btn.querySelector('svg')?.getAttribute('viewBox')).toBe('0 0 16 16');
      const glyph = btn.querySelector('svg path');
      expect(glyph?.getAttribute('stroke')).toBe('currentColor');
      expect(glyph?.getAttribute('fill')).toBe('none');
    }
    expect(importBtn.getAttribute('title')).toBe(t('nt.settings.tokens.import'));
    expect(mintBtn.getAttribute('title')).toBe(t('nt.settings.tokens.mint'));
    expect(importBtn.id).toBe('nt-settings-tokens-import');
    expect(mintBtn.id).toBe('nt-settings-tokens-mint');
  });

  it('the per-row delete: a 28px §13.0 trash icon button with the interpolated accessible name; CONFIRM-guarded (the kit dialog) — confirm fires the handler with the row id, cancel does nothing', async () => {
    const ondelete = vi.fn();
    render(TokensPanel, { props: { ...fresh(), ondelete } });
    const aria1 = deleteAria('2026-12-01 10:00');
    const aria2 = deleteAria('2026-12-07 09:30');
    const btn1 = screen.getByRole('button', { name: aria1 }) as HTMLButtonElement;
    const btn2 = screen.getByRole('button', { name: aria2 });
    // title + aria-label carry the SAME interpolated name (the §13.0 kit
    // tooltip pattern; the date disambiguates for screen readers)
    expect(btn1.getAttribute('title')).toBe(aria1);
    expect(btn1.tagName).toBe('BUTTON');
    expect((btn1 as HTMLButtonElement).type).toBe('button');
    expect(btn1.className).toContain('icon-btn');
    const glyph = btn1.querySelector('svg path');
    expect(glyph?.getAttribute('stroke-width')).toBe('1.3');
    // CONFIRM-guarded: the first click opens the kit ConfirmDialog —
    // NOTHING is deleted yet
    await fireEvent.click(btn1);
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.tokens.delete_confirm.body'))).toBeTruthy();
    expect(ondelete).not.toHaveBeenCalled();
    // cancel → the dialog closes, no delete
    await fireEvent.click(within(dialog).getByRole('button', { name: t('nt.common.cancel') }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(ondelete).not.toHaveBeenCalled();
    // confirm → the parent's delete handler fires with the row's id
    await fireEvent.click(btn1);
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.tokens.delete_confirm.confirm')
      })
    );
    await waitFor(() => expect(ondelete).toHaveBeenCalledWith('tok_1'));
    // the other row's button is independent
    await fireEvent.click(btn2);
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.tokens.delete_confirm.confirm')
      })
    );
    await waitFor(() => expect(ondelete).toHaveBeenCalledWith('tok_2'));
    expect(ondelete).toHaveBeenCalledTimes(2);
  });

  it("while a delete is in flight only THAT row's button disables (the others stay interactive); the head icons disable while busy", async () => {
    render(TokensPanel, {
      props: { ...fresh(), busy: true, revokingId: 'tok_1' }
    });
    expect((screen.getByRole('button', { name: deleteAria('2026-12-01 10:00') }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: deleteAria('2026-12-07 09:30') }) as HTMLButtonElement).disabled).toBe(false);
    // the head icons: disabled while busy (mint + import)
    expect(
      (screen.getByRole('button', { name: t('nt.settings.tokens.mint') }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole('button', { name: t('nt.settings.tokens.import') }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it('§26.2 the CURRENT row (currentId) is highlighted (.row.current) and sorted TOP; rows without a stored id render unhighlighted in served order', () => {
    // currentId = tok_new (a minted pair) — the row lifts above both
    // served rows and carries the highlight
    const { unmount } = render(TokensPanel, {
      props: { ...fresh(), tokens: [ROW_OLD, ROW_NEW, ROW_MINTED] as never[], currentId: 'tok_new' }
    });
    const rows = document.querySelectorAll('.rows > .row');
    expect(rows[0]?.textContent).toContain('2026-12-08 12:00'); // the current row first
    expect(rows[0]?.classList.contains('current')).toBe(true);
    expect(rows[1]?.classList.contains('current')).toBe(false);
    expect(rows[2]?.classList.contains('current')).toBe(false);
    unmount();
    cleanup();

    // no stored id (legacy/imported custody) → NO row is highlighted,
    // the served order renders verbatim
    render(TokensPanel, { props: { ...fresh(), tokens: [ROW_OLD, ROW_NEW] as never[], currentId: null } });
    expect(document.querySelectorAll('.rows > .row.current')).toHaveLength(0);
    const rows2 = document.querySelectorAll('.rows > .row');
    expect(rows2[0]?.textContent).toContain('2026-12-01 10:00');
  });

  it('the states: loading note (first fetch) / empty copy with the head actions reachable / the inline ErrorCard', () => {
    const { unmount } = render(TokensPanel, {
      props: { ...fresh(), tokens: [], loading: true }
    });
    expect(screen.getByText(t('nt.common.loading'))).toBeTruthy();
    unmount();
    cleanup();

    render(TokensPanel, { props: { ...fresh(), tokens: [] } });
    expect(screen.getByText(t('nt.settings.tokens.empty'))).toBeTruthy();
    // no dead end: BOTH head actions are present and enabled
    expect(
      (screen.getByRole('button', { name: t('nt.settings.tokens.mint') }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    expect(
      (screen.getByRole('button', { name: t('nt.settings.tokens.import') }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    unmount();
    cleanup();

    render(TokensPanel, {
      props: { ...fresh(), error: { message: 'token table exploded', code: 'boom' } }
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
    const { rerender } = render(TokensPanel, {
      props: { ...fresh(), minted: MINTED as never, ondismiss }
    });
    // the warning line reuses the existing nt.reveal.warn copy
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
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.tokens.done') }));
    expect(ondismiss).toHaveBeenCalledTimes(1);
    rerender({ ...base, minted: null, onmint: vi.fn(), ondelete: vi.fn(), onimport: vi.fn(() => 'saved' as const), ondismiss });
    await waitFor(() => {
      expect(screen.queryByText(MINTED.token)).toBeNull();
      expect(screen.queryByText(t('nt.reveal.warn'))).toBeNull();
    });
  });

  it('the "+" Mint icon fires the parent handler directly (no confirm); Import picks the hidden .txt file and hands the RAW text to the parent (an invalid verdict renders role="alert")', async () => {
    const onmint = vi.fn();
    const onimport = vi.fn(() => 'saved' as const);
    const { unmount } = render(TokensPanel, { props: { ...fresh(), onmint, onimport } });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.tokens.mint') }));
    expect(onmint).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    // the hidden picker exists (accept=.txt); a picked file hands the
    // RAW text over — the parent trims + validates
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input?.getAttribute('accept')).toBe('.txt,text/plain');
    Object.defineProperty(input, 'files', {
      value: [new File([`  ${TOKEN}\n`], 'a2h_ada-1765000000000.txt', { type: 'text/plain' })],
      configurable: true
    });
    await fireEvent.change(input);
    await waitFor(() => expect(onimport).toHaveBeenCalledWith(`  ${TOKEN}\n`));
    expect(screen.queryByRole('alert')).toBeNull();
    unmount();
    cleanup();

    // an invalid verdict → the parent returns 'invalid' → the inline alert
    const rejecting = vi.fn(() => 'invalid' as const);
    render(TokensPanel, { props: { ...fresh(), onimport: rejecting } });
    const input2 = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input2, 'files', {
      value: [new File(['garbage'], 'a2h_ada-1.txt', { type: 'text/plain' })],
      configurable: true
    });
    await fireEvent.change(input2);
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(t('nt.settings.tokens.import_invalid'));
    });
  });

  it('deep-link focus (focusImport) moves focus to the Import icon button', async () => {
    render(TokensPanel, { props: { ...fresh(), focusImport: true } });
    await waitFor(() => {
      expect(document.activeElement?.id).toBe('nt-settings-tokens-import');
    });
  });

  it('i18n delta (§26): the ten Tokens keys carry the verbatim EN/RU copy; the Ping re-label; the dead key families are gone from BOTH dictionaries', () => {
    expect(en['nt.settings.tokens.title']).toBe('Tokens');
    expect(ru['nt.settings.tokens.title']).toBe('Токены');
    expect(en['nt.settings.tokens.mint']).toBe('Mint token');
    expect(ru['nt.settings.tokens.mint']).toBe('Выпустить токен');
    expect(en['nt.settings.tokens.import']).toBe('Import token');
    expect(ru['nt.settings.tokens.import']).toBe('Импортировать токен');
    expect(en['nt.settings.tokens.import_invalid']).toBe(
      "That file doesn't contain a valid agent token — it must start with a2h_."
    );
    expect(ru['nt.settings.tokens.import_invalid']).toBe(
      'В этом файле нет действительного токена агента — он должен начинаться с a2h_.'
    );
    expect(en['nt.settings.tokens.empty']).toBe(
      'No active tokens. Mint one to let another agent or device act as this agent.'
    );
    expect(ru['nt.settings.tokens.empty']).toBe(
      'Активных токенов нет. Выпустите токен, чтобы другой агент или устройство могли действовать от имени агента.'
    );
    expect(en['nt.settings.tokens.delete_row']).toBe('Delete the token created {date}');
    expect(ru['nt.settings.tokens.delete_row']).toBe('Удалить токен, созданный {date}');
    expect(en['nt.settings.tokens.delete_confirm.title']).toBe('Delete the token?');
    expect(ru['nt.settings.tokens.delete_confirm.title']).toBe('Удалить токен?');
    expect(en['nt.settings.tokens.delete_confirm.body']).toBe(
      'Anything acting as this agent with the token loses access immediately.'
    );
    expect(ru['nt.settings.tokens.delete_confirm.body']).toBe(
      'Все, кто действует от имени агента с этим токеном, потеряют доступ немедленно.'
    );
    expect(en['nt.settings.tokens.delete_confirm.confirm']).toBe('Delete');
    expect(ru['nt.settings.tokens.delete_confirm.confirm']).toBe('Удалить');
    expect(en['nt.settings.tokens.done']).toBe('Done');
    expect(ru['nt.settings.tokens.done']).toBe('Готово');
    // the Connection re-label (§26.7): "Check again" → "Ping"
    expect(en['nt.settings.connection.check']).toBe('Ping');
    expect(ru['nt.settings.connection.check']).toBe('Пинг');
    // the dead families are gone from BOTH dictionaries
    for (const dict of [en, ru]) {
      for (const key of [
        'nt.settings.token.title',
        'nt.settings.token.masked_label',
        'nt.settings.token.masked_note',
        'nt.settings.token.none',
        'nt.settings.token.export',
        'nt.settings.token.import',
        'nt.settings.token.import_invalid',
        'nt.settings.renew',
        'nt.settings.renew.confirm.title',
        'nt.settings.renew.confirm.body',
        'nt.settings.revoke',
        'nt.settings.revoke.confirm',
        'nt.settings.revoke.done',
        'nt.settings.security.title',
        'nt.settings.security.mint',
        'nt.settings.security.empty',
        'nt.settings.security.primary',
        'nt.settings.security.revoke_row',
        'nt.settings.security.done'
      ] as const) {
        expect(Object.hasOwn(dict, key)).toBe(false);
      }
    }
  });
});

/* ------------------------------------------------------------------ */
/* integration through the SettingsView (the §26.2 state machine)       */
/* ------------------------------------------------------------------ */

describe('the Tokens block on /harness/settings', () => {
  it('§25.3 session-only listing pin: an EMPTY custody store (zero notext.agentToken.* keys) still lists every served token; the list GET carries NO Authorization header (no a2h_ material is ever required or sent)', async () => {
    // a fresh browser: the pass-9/10 bearer-less pins stand — the block
    // needs NO custody material to render the full server list
    clearAgentToken('a1');
    state.tokens = [ROW_OLD, ROW_NEW];
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    expect(screen.getByText('2026-12-07 09:30')).toBeTruthy();
    // zero notext.agentToken.* keys in localStorage
    expect(
      Object.keys(localStorage).filter((k) => k.startsWith('notext.agentToken.'))
    ).toEqual([]);
    // the list call went out bearer-less (the httpOnly a2u_ cookie session
    // is the only credential)
    const gets = tokenCalls().filter((c) => c.method === 'GET');
    expect(gets.length).toBeGreaterThanOrEqual(1);
    for (const call of gets) {
      expect(call.auth).toBeNull();
    }
  });

  it('renders FIRST in the order tokens → connection → language → log out, and lists the served tokens', async () => {
    state.tokens = [ROW_OLD, ROW_NEW];
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    // the block order (§26.2: the Tokens block is FIRST)
    const ids: string[] = ['tokens', 'connection', 'language'];
    for (let i = 0; i < ids.length - 1; i++) {
      const a = document.getElementById(ids[i] ?? '');
      const b = document.getElementById(ids[i + 1] ?? '');
      expect(a).toBeTruthy();
      expect(b).toBeTruthy();
      expect(a!.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // the "Agent token" block is gone entirely (§26.2)
    expect(document.getElementById('token')).toBeNull();
    expect(screen.queryByText('Check again')).toBeNull();
    expect(screen.getByText('2026-12-07 09:30')).toBeTruthy();
  });

  it('the loading note shows while the first fetch is in flight (no skeletons); the fetch lands into a single GET', async () => {
    render(Page);
    const tokens = document.getElementById('tokens') as HTMLElement;
    // the initial render carries the loading note inside the tokens
    // panel (the first fetch has not resolved in the same sync tick)
    expect(within(tokens).getByText(t('nt.common.loading'))).toBeTruthy();
    // the first fetch lands: the empty copy replaces it after ONE GET
    await waitFor(() => within(tokens).getByText(t('nt.settings.tokens.empty')));
    expect(tokenCalls().filter((c) => c.method === 'GET')).toHaveLength(1);
  });

  it('empty list → the pinned empty copy with the head actions reachable', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.tokens.empty')));
    expect(
      (screen.getByRole('button', { name: t('nt.settings.tokens.mint') }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    expect(
      (screen.getByRole('button', { name: t('nt.settings.tokens.import') }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  });

  it('mint: click "+" → POST (no bearer) → the plaintext shown ONCE in the reveal → the pair custody write {token, id} → the refreshed list gains the row → THAT row is deletable via its id', async () => {
    state.tokens = [ROW_OLD];
    state.minted = MINTED;
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    localStorage.setItem('sentinel', 'keep');
    // the server's list gains the minted row between the POST and the
    // re-fetch (the mock reads the array at call time)
    state.tokens = [ROW_OLD, ROW_MINTED];
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.tokens.mint') }));
    // the POST went out with NO Authorization header (cookie session only)
    await waitFor(() => {
      const post = tokenCalls().find((c) => c.method === 'POST');
      expect(post).toBeTruthy();
      expect(post?.auth).toBeNull();
    });
    // the reveal shows the plaintext once
    await waitFor(() => screen.getByText(MINTED.token));
    // the mint REPLACES the old pair (§26.3): exactly ONE saved pair —
    // the minted token + its server id
    expect(getAgentTokenPair('a1')).toEqual({ token: MINTED.token, id: 'tok_new' });
    expect(localStorage.getItem('notext.agentToken.a1')).toBe(
      JSON.stringify({ token: MINTED.token, id: 'tok_new' })
    );
    // simultaneously the list re-fetched: the new row appears (CURRENT —
    // highlighted, sorted top)
    await waitFor(() => {
      expect(tokenCalls().filter((c) => c.method === 'GET')).toHaveLength(2);
      expect(screen.getByText('2026-12-08 12:00')).toBeTruthy();
    });
    const rows = document.querySelectorAll('.rows > .row');
    expect(rows[0]?.classList.contains('current')).toBe(true);
    expect(rows[0]?.textContent).toContain('2026-12-08 12:00');
    // the connection re-checked with the FRESH token (the pair replaced)
    await waitFor(() => {
      expect(agentGets().at(-1)?.auth).toBe(`Bearer ${MINTED.token}`);
    });
    // deleting THAT row again works via its id (confirm-guarded)
    state.tokens = [ROW_OLD];
    await fireEvent.click(screen.getByRole('button', { name: deleteAria('2026-12-08 12:00') }));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.tokens.delete_confirm.confirm')
      })
    );
    await waitFor(() => {
      expect(
        tokenCalls().find(
          (c) => c.method === 'DELETE' && c.path === '/api/me/agents/a1/tokens/tok_new'
        )
      ).toBeTruthy();
    });
    // the refreshed list dropped the row
    await waitFor(() => expect(screen.queryByText('2026-12-08 12:00')).toBeNull());
    // no NEW storage keys appeared (the pair lives under the same key)
    const keys = Object.keys(localStorage).filter((k) => k !== 'sentinel');
    expect(keys.sort()).toEqual(['bleak.locale', 'notext.activeAgent', 'notext.agentToken.a1']);
  });

  it('Done dismisses the reveal — afterwards NO UI path displays the plaintext again (the list carries the masked line + dates only)', async () => {
    state.tokens = [ROW_OLD];
    state.minted = MINTED;
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    state.tokens = [ROW_OLD, ROW_MINTED];
    // mint → the once-only reveal
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.tokens.mint') }));
    await waitFor(() => screen.getByText(MINTED.token));
    // Done dismisses → the parent clears `minted` → the plaintext is
    // NEVER displayed again
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.tokens.done') }));
    await waitFor(() => expect(screen.queryByText(MINTED.token)).toBeNull());
    // the list keeps rendering WITHOUT the plaintext (masked lines + dates)
    expect(screen.getByText('2026-12-01 10:00')).toBeTruthy();
    expect(screen.getByText('2026-12-08 12:00')).toBeTruthy();
    expect(document.body.textContent).not.toContain(MINTED.token);
  });

  it('delete: CONFIRM-guarded → DELETE with the row id (no bearer) → refresh-on-delete + re-sort (the current row back on top) + the connection re-checks', async () => {
    // the browser's own custody pair mirrors tok_1 → the CURRENT row
    saveAgentTokenPair('a1', { token: TOKEN, id: 'tok_1' });
    state.tokens = [ROW_OLD, ROW_NEW];
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    // the current row is highlighted + sorted top despite the served order
    let rows = document.querySelectorAll('.rows > .row');
    expect(rows[0]?.classList.contains('current')).toBe(true);
    expect(rows[0]?.textContent).toContain('2026-12-01 10:00');
    const beforeAgentGets = agentGets().length;
    // the server's post-delete list (the mock reads the array at call time)
    state.tokens = [ROW_OLD];
    // delete the NON-current row (tok_2): confirm-guarded
    await fireEvent.click(screen.getByRole('button', { name: deleteAria('2026-12-07 09:30') }));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.tokens.delete_confirm.title'))).toBeTruthy();
    await fireEvent.click(
      within(dialog).getByRole('button', { name: t('nt.settings.tokens.delete_confirm.confirm') })
    );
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
    // the current row STAYS highlighted + on top after the re-sort
    rows = document.querySelectorAll('.rows > .row');
    expect(rows[0]?.classList.contains('current')).toBe(true);
    // the connection re-checked (tokenVersion bumped by the delete)
    await waitFor(() => expect(agentGets().length).toBeGreaterThan(beforeAgentGets));
  });

  it('idempotent 204: deleting an already-revoked/unknown id still lands in a refreshed, consistent list', async () => {
    state.tokens = [ROW_OLD];
    render(Page);
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    state.revokeTokenStatus = 204; // the backend answers 204 for ANY id
    state.tokens = [ROW_OLD]; // nothing changed server-side
    await fireEvent.click(screen.getByRole('button', { name: deleteAria('2026-12-01 10:00') }));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.tokens.delete_confirm.confirm')
      })
    );
    await waitFor(() => {
      expect(tokenCalls().filter((c) => c.method === 'GET')).toHaveLength(2);
    });
    // the list is consistent: the remaining row still renders
    expect(screen.getByText('2026-12-01 10:00')).toBeTruthy();
  });

  it('the CURRENT row: a legacy/no-id custody (plain saveAgentToken) renders every row unhighlighted, served order intact', async () => {
    state.tokens = [ROW_OLD, ROW_NEW];
    render(Page); // the beforeEach wrote a raw-token-shaped pair (id: null)
    await waitFor(() => screen.getByText('2026-12-01 10:00'));
    expect(getAgentTokenPair('a1')?.id).toBeNull();
    expect(document.querySelectorAll('.rows > .row.current')).toHaveLength(0);
    const rows = document.querySelectorAll('.rows > .row');
    expect(rows[0]?.textContent).toContain('2026-12-01 10:00');
  });

  it('import through the block: a valid file is saved as the pair {token, id: null} (§26.3 — the file carries the plaintext ONLY) and the connection re-checks; NO reveal', async () => {
    localStorage.clear(); // import into an empty browser
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.tokens.empty')));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', {
      value: [new File([`  ${TOKEN}\n`], 'a2h_ada-1765000000000.txt', { type: 'text/plain' })],
      configurable: true
    });
    await fireEvent.change(input);
    await waitFor(() => {
      expect(getAgentTokenPair('a1')).toEqual({ token: TOKEN, id: null });
      expect(agentGets().at(-1)?.auth).toBe(`Bearer ${TOKEN}`);
    });
    // import is a restore, not an issuance: NO reveal anywhere
    expect(screen.queryByText(t('nt.reveal.warn'))).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    // an invalid file shows the inline alert and writes NOTHING
    const before = getAgentTokenPair('a1');
    Object.defineProperty(input, 'files', {
      value: [new File(['not a token at all'], 'a2h_ada-2.txt', { type: 'text/plain' })],
      configurable: true
    });
    await fireEvent.change(input);
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(t('nt.settings.tokens.import_invalid'));
    });
    expect(getAgentTokenPair('a1')).toEqual(before);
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
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.tokens.mint') }));
    await waitFor(() => screen.getByText('2026-12-08 12:00'));
    // the server's post-delete list (the mock reads the array at call time)
    state.tokens = [ROW_OLD];
    await fireEvent.click(screen.getByRole('button', { name: deleteAria('2026-12-08 12:00') }));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.tokens.delete_confirm.confirm')
      })
    );
    await waitFor(() => expect(screen.queryByText('2026-12-08 12:00')).toBeNull());
    // ALL token-surface calls went out bearer-less; the custody bearer
    // appears ONLY on the agent-surface connection check — the FIRST
    // check ran with the pre-mint custody, the LAST one with the fresh
    // pair (the mint replaced the pair, §26.3)
    const tokenSurface = tokenCalls();
    expect(tokenSurface.length).toBeGreaterThan(2);
    for (const call of tokenSurface) {
      expect(call.auth).toBeNull();
    }
    const gets = agentGets();
    expect(gets.length).toBeGreaterThan(1);
    expect(gets[0]?.auth).toBe(`Bearer ${TOKEN}`);
    expect(gets.at(-1)?.auth).toBe(`Bearer ${MINTED.token}`);
  });

  it('source pin: the TokensPanel wiring passes no custody/agent-token material — the panel imports no agentTokens module and the SettingsView calls are bearer-less', () => {
    const panelSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/settings/TokensPanel.svelte'),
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
    // the minted plaintext is memory-only; the custody write is the PAIR
    // (§26.3) — the token + its id replace the old pair via the module
    expect(viewSrc).toMatch(/minted = await notext\.createAgentToken\(agentId\)/);
    expect(viewSrc).toMatch(/saveAgentTokenPair\(agentId, \{ token: minted\.token, id: minted\.id \}\)/);
  });
});
