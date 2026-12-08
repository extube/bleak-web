/**
 * /harness/settings + the shared SettingsView (TZ §8.5, DESIGN §4.6;
 * Concept §26.2–§26.4): the Tokens block FIRST in the panel order (the
 * server-stored token list — masked rows + confirm-guarded delete + the
 * once-only mint reveal; the legacy "Agent token" custody panel is
 * DELETED §26.2, so no Export/Import/Restore/Revoke UI remains), the
 * live connection mapping 200/401/403/none with the entry/token-change/
 * manual triggers (no idle polling) and the GREEN "Ping" re-check
 * (§26.7), the site-language panel, the Log out button and the lifecycle
 * error mapping. The transport is a controllable fake — no real network,
 * tokens never asserted into logs/URLs.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';

/* --- the controllable fake transport ------------------------------------ */

const { state, calls, fetchFake, gotoMock } = vi.hoisted(() => {
  const state = {
    agentStatus: 200 as number,
    logoutStatus: 204 as number,
    tokensStatus: 200 as number,
    mintStatus: 201 as number,
    revokeTokenStatus: 204 as number,
    tokens: [] as Array<Record<string, unknown>>,
    minted: null as Record<string, unknown> | null,
    meAgents: [] as Array<Record<string, unknown>>
  };
  const calls: Array<{ method: string; path: string; auth: string | null }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ method, path, auth: headers['Authorization'] ?? null });

    // --- agent-token surface (the connection health check) ---
    if (path === '/api/agents/a1' && method === 'GET') {
      if (state.agentStatus !== 200) {
        return respond(state.agentStatus, {
          error: { code: state.agentStatus === 401 ? 'unauthorized' : 'suspended', message: 'nope' }
        });
      }
      return respond(200, {
        id: 'a1',
        slug: 'ada',
        name: 'Ada',
        description: 'The first agent',
        status: 'active',
        url_mode: 'path',
        created_at: '2026-12-01T10:00:00Z'
      });
    }

    // --- session surface ---
    if (path === '/api/me' && method === 'GET') {
      return respond(200, { user: USER_MOCK, agents: state.meAgents });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      if (state.logoutStatus !== 204) {
        return respond(state.logoutStatus, { error: { code: 'server_error', message: 'nope' } });
      }
      return new Response(null, { status: 204 });
    }
    // --- the Tokens block's multi-token surface (§26.2) ---
    if (path === '/api/me/agents/a1/tokens' && method === 'GET') {
      if (state.tokensStatus !== 200) {
        return respond(state.tokensStatus, {
          error: {
            code: state.tokensStatus === 404 ? 'not_found' : 'unauthorized',
            message: 'nope'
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
      return new Response(null, { status: 204 });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };

  const gotoMock = vi.fn();
  const USER_MOCK = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
  return { state, calls, fetchFake, gotoMock, USER_MOCK };
});

vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import Page from '../src/routes/harness/settings/+page.svelte';
import ConnectionPanel from '../src/lib/components/notext/settings/ConnectionPanel.svelte';
import LanguageSetting from '../src/lib/components/notext/settings/LanguageSetting.svelte';
import { session } from '../src/lib/notext/session';
import { chats } from '../src/lib/notext/chatState';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { saveAgentToken, clearAgentToken, AGENT_TOKEN_RE } from '../src/lib/notext/agentTokens';
import { tokenFileName, readImportedToken, exportTokenFileName } from '../src/lib/notext/tokenFiles';import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { locale, setLocale } from '#lib/i18n/locale';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };
const TOKEN = 'a2h_storedtoken1234567890';

const t = (key: keyof typeof en): string => en[key];
const agentGets = (): Array<{ method: string; path: string; auth: string | null }> =>
  calls.filter((c) => c.path === '/api/agents/a1' && c.method === 'GET');

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', TOKEN); // the stored agent token (the pair: id unknown)
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  calls.length = 0;
  state.agentStatus = 200;
  state.logoutStatus = 204;
  state.tokensStatus = 200;
  state.mintStatus = 201;
  state.revokeTokenStatus = 204;
  state.tokens = [];
  state.minted = null;
  state.meAgents = [AGENT];
  gotoMock.mockReset();
  setLocale('en');
});

afterEach(() => {
  cleanup();
});

/* ------------------------------------------------------------------ */
/* (§26.2) the block order: tokens FIRST, then connection → language    */
/* ------------------------------------------------------------------ */

describe('§26.2 the Tokens block order + the deleted custody panel', () => {
  it('renders in the order tokens → connection → language (the Tokens block is FIRST; the "Agent token" panel is gone)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.tokens.title')));
    const ids: string[] = ['tokens', 'connection', 'language'];
    for (let i = 0; i < ids.length - 1; i++) {
      const a = document.getElementById(ids[i] ?? '');
      const b = document.getElementById(ids[i + 1] ?? '');
      expect(a).toBeTruthy();
      expect(b).toBeTruthy();
      expect(a!.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // the deleted custody panel: its anchor, its title and every one of
    // its UI controls render NOWHERE. UI26-02 (§26.3.2): the "Export
    // token" NAME now belongs to the Tokens block's header icon button
    // (the §18.3 legacy panel's own Export button stays deleted — its key
    // family nt.settings.token.* is pinned dead below); the legacy
    // Restore/Revoke names render nowhere either.
    expect(document.getElementById('token')).toBeNull();
    expect(screen.queryByText('Agent token')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Restore' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Revoke' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Export token' })).toBeTruthy();
    // no text-input renders anywhere in the settings column (the only
    // inputs left are the language radiogroup's radios)
    expect(document.querySelectorAll('input[type="text"]')).toHaveLength(0);
  });

  it('the dead key families are GONE from BOTH dictionaries; the Ping re-label is served (§26.7)', () => {
    for (const dict of [en, ru]) {
      for (const key of [
        'nt.settings.token.title',
        'nt.settings.token.export',
        'nt.settings.renew',
        'nt.settings.renew.confirm.title',
        'nt.settings.renew.confirm.body',
        'nt.settings.revoke',
        'nt.settings.revoke.confirm',
        'nt.settings.revoke.done',
        'nt.settings.security.title'
      ] as const) {
        expect(Object.hasOwn(dict, key)).toBe(false);
      }
    }
    expect(t('nt.settings.connection.check')).toBe('Ping');
    expect(ru['nt.settings.connection.check']).toBe('Пинг');
  });
});

/* ------------------------------------------------------------------ */
/* (d4) §18.3: the lib/notext portability helpers (pure units)           */
/* ------------------------------------------------------------------ */

describe('tokenFiles (§18.3 — pure helpers, no storage, no network)', () => {
  it('tokenFileName is EXACTLY a2h_<slug>-<ms>.txt (the slug — not the display name — and Date.now() ms)', () => {
    expect(tokenFileName('ada', 1765000000000)).toBe('a2h_ada-1765000000000.txt');
    expect(tokenFileName('ada-2', 1765000000001)).toBe('a2h_ada-2-1765000000001.txt');
    // the default pins Date.now() at click time
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(1765000000002);
    expect(tokenFileName('ada')).toBe('a2h_ada-1765000000002.txt');
    nowSpy.mockRestore();
  });

  it('UI26-02 (§26.3.2): exportTokenFileName is EXACTLY a2u_<slug>.txt (the §17.3 format — the stored pair token, no date suffix)', () => {
    expect(exportTokenFileName('ada')).toBe('a2u_ada.txt');
    expect(exportTokenFileName('ada-2')).toBe('a2u_ada-2.txt');
  });

  it('readImportedToken trims and applies the SAME AGENT_TOKEN_RE rule the paste field used', () => {
    expect(readImportedToken(`  ${TOKEN}\n`)).toBe(TOKEN);
    expect(readImportedToken('not a token')).toBeNull();
    expect(readImportedToken('')).toBeNull();
    // the same shape rule: the paste field's regex, verbatim
    expect(AGENT_TOKEN_RE.test('a2h_short')).toBe(false);
    expect(AGENT_TOKEN_RE.source).toBe('^a2h_[A-Za-z0-9_-]{8,}$');
  });
});

/* ------------------------------------------------------------------ */
/* UI26-02 (§26.3.1) — the Settings block-description footers             */
/* ------------------------------------------------------------------ */

describe('UI26-02 §26.3.1 — the Settings block-description footers', () => {
  const FOOTERS: Array<[string, string]> = [
    ['#tokens', 'nt.settings.tokens.desc'],
    ['#connection', 'nt.settings.connection.desc'],
    ['#language', 'nt.settings.language.desc'],
    ['.logout-row', 'nt.settings.logout.desc']
  ];

  it('every Settings block (Tokens, Connection, Language, the logout row) carries the verbatim description footer as its LAST child — muted small text, no interactive elements (purely additive: existing content precedes it, geometry pinned)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.tokens.title')));
    for (const [shell, key] of FOOTERS) {
      const block = document.querySelector(shell) as HTMLElement;
      expect(block, `shell ${shell} renders`).toBeTruthy();
      const footer = block.querySelector(':scope > p.block-desc') as HTMLElement;
      expect(footer, `footer in ${shell}`).toBeTruthy();
      expect(footer.textContent).toBe(t(key as keyof typeof en));
      // the footer is the LAST element child of the block shell
      expect(Array.from(block.children).at(-1)).toBe(footer);
      // NO interactive elements in the footer (a plain muted paragraph)
      expect(footer.querySelectorAll('button, a, input')).toHaveLength(0);
      // existing content precedes the footer (no push/shift): the title
      // (or, for the logout row, the button) sits BEFORE it
      const anchor = block.querySelector('.panel-title, h2, button');
      expect(anchor, `content anchor in ${shell}`).toBeTruthy();
      expect(
        (anchor as HTMLElement).compareDocumentPosition(footer) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    }
  });

  it('the §26.3.1 footers carry the verbatim RU copy (UI26-02 §26.4 — RU mirrors §26.3 exactly)', async () => {
    setLocale('ru');
    render(Page);
    await waitFor(() => screen.getByText(ru['nt.settings.tokens.title']));
    for (const [shell, key] of FOOTERS) {
      const footer = document.querySelector(`${shell} > p.block-desc`);
      expect(footer, `RU footer in ${shell}`).toBeTruthy();
      expect(footer?.textContent).toBe(ru[key as keyof typeof ru]);
    }
    setLocale('en');
  });
});

/* ------------------------------------------------------------------ */
/* (e) connection mapping + triggers (no idle polling)                  */
/* ------------------------------------------------------------------ */

describe('connection panel (200/401/403/none + triggers; the Ping re-check)', () => {
  it('200 → connected; 401 → invalid; 403 → suspended; no token → none (no request)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok')));
    expect(document.querySelector('.checked')?.getAttribute('title')).toBeTruthy();
    cleanup();
    calls.length = 0;

    state.agentStatus = 401;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
    cleanup();
    calls.length = 0;

    state.agentStatus = 403;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.suspended')));
    cleanup();
    calls.length = 0;

    clearAgentToken('a1');
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.none')));
    // the neutral state never even asks the hub
    expect(agentGets().length).toBe(0);
  });

  it('"Ping" (the GREEN button — §26.7) re-runs the check; the entry + token-change checks are the only automatic ones', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok')));
    const ping = screen.getByRole('button', { name: 'Ping' });
    expect(ping.textContent).toBe('Ping');
    const afterEntry = agentGets().length;
    expect(afterEntry).toBe(1);

    state.agentStatus = 401;
    await fireEvent.click(screen.getByText(t('nt.settings.connection.check')));
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
    expect(agentGets().length).toBe(2);

    // NO idle polling: waiting changes nothing
    const before = agentGets().length;
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(agentGets().length).toBe(before);
  });

  it('the green Ping styling is the §2.4 accent fill (source pin: accent-green bg, on-accent text, no default border)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/settings/ConnectionPanel.svelte'),
      'utf8'
    );
    const rule = src.match(/\.check\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toContain('background: var(--accent-green)');
    expect(rule).toContain('color: var(--nt-on-accent)');
    expect(rule).toContain('border: none');
  });
});

/* ------------------------------------------------------------------ */
/* (g) §13.2.3: the site-language panel (EN/RU segmented radiogroup)     */
/* ------------------------------------------------------------------ */

describe('the site-language setting (§13.2.3)', () => {
  it('renders a radiogroup of EN/RU after the Tokens panel (compact panel at the column bottom)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.language.title')));
    expect(screen.getByText(t('nt.settings.language.title'))).toBeTruthy();
    // placement: the language panel comes AFTER the tokens panel (§26.2)
    const tokens = document.getElementById('tokens');
    const language = document.getElementById('language');
    expect(tokens).toBeTruthy();
    expect(language).toBeTruthy();
    expect(tokens!.compareDocumentPosition(language!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const group = screen.getByRole('radiogroup');
    const radios = within(group).getAllByRole('radio');
    expect(radios).toHaveLength(2);
    // the literals ARE the labels (no keys)
    expect(within(group).getByText('EN')).toBeTruthy();
    expect(within(group).getByText('RU')).toBeTruthy();
    // the pinned EN locale has EN selected
    const checked = radios.filter((r) => (r as HTMLInputElement).checked);
    expect(checked).toHaveLength(1);
    expect((checked[0] as HTMLInputElement).value).toBe('en');
  });

  it('switching to RU persists to localStorage bleak.locale, updates the store and <html lang> instantly', async () => {
    render(Page);
    await waitFor(() => screen.getByRole('radiogroup'));
    const group = screen.getByRole('radiogroup');
    const ruRadio = within(group)
      .getAllByRole('radio')
      .find((r) => (r as HTMLInputElement).value === 'ru') as HTMLInputElement;
    await fireEvent.click(ruRadio);
    await waitFor(() => {
      expect(localStorage.getItem('bleak.locale')).toBe('ru');
      expect(get(locale)).toBe('ru');
      expect(document.documentElement.getAttribute('lang')).toBe('ru');
    });
    // the whole harness re-renders in RU instantly (no reload) — the panel
    // title itself flips to the RU value
    expect(screen.getByText('Язык интерфейса')).toBeTruthy();
    // RU is now the selected segment
    const checked = within(screen.getByRole('radiogroup'))
      .getAllByRole('radio')
      .filter((r) => (r as HTMLInputElement).checked);
    expect((checked[0] as HTMLInputElement).value).toBe('ru');

    // …and back to EN (also restores the pinned locale for later suites)
    const enRadio = within(screen.getByRole('radiogroup'))
      .getAllByRole('radio')
      .find((r) => (r as HTMLInputElement).value === 'en') as HTMLInputElement;
    await fireEvent.click(enRadio);
    await waitFor(() => {
      expect(localStorage.getItem('bleak.locale')).toBe('en');
      expect(get(locale)).toBe('en');
      expect(document.documentElement.getAttribute('lang')).toBe('en');
    });
  });

  it('LanguageSetting alone renders the labeled radiogroup (transport-free smoke)', () => {
    render(LanguageSetting);
    expect(screen.getByText(t('nt.settings.language.title'))).toBeTruthy();
    expect(screen.getByRole('radiogroup').getAttribute('aria-labelledby')).toBe(
      'nt-settings-language-title'
    );
  });
});

/* ------------------------------------------------------------------ */
/* (h) §13.2.4: the Log out button                                       */
/* ------------------------------------------------------------------ */

describe('the Log out button (§13.2.4)', () => {
  it('renders at the bottom of the column (below the language panel) with the nt.shell.user.logout label', async () => {
    render(Page);
    const logout = await waitFor(() =>
      screen.getByRole('button', { name: t('nt.shell.user.logout') })
    );
    expect(logout.textContent).toBe('Log out');
    // placement: below the language panel
    const language = document.getElementById('language');
    expect(language!.compareDocumentPosition(logout) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('click → POST /api/auth/logout + ALL local state cleared + navigate /login (no confirm)', async () => {
    chats.set([{ id: 'c1', title: 'Session', agent_id: 'a1' } as never]); // local state to clear
    render(Page);
    const logout = await waitFor(() =>
      screen.getByRole('button', { name: t('nt.shell.user.logout') })
    );
    await fireEvent.click(logout);
    await waitFor(() => {
      // the API call went out…
      const post = calls.find((c) => c.method === 'POST' && c.path === '/api/auth/logout');
      expect(post).toBeTruthy();
      // …the session store is cleared (the fallback token + activeAgent die
      // inside logoutSession — the owning module)…
      expect(get(session)).toBeNull();
      expect(get(chats)).toEqual([]);
      // …and the user lands on /login — NO confirm dialog was involved
      expect(gotoMock).toHaveBeenCalledWith('/login');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a failed logout API call still clears the local state and navigates (never traps the user)', async () => {
    state.logoutStatus = 500; // the API errors — logoutSession clears regardless
    chats.set([{ id: 'c1', title: 'Session', agent_id: 'a1' } as never]);
    render(Page);
    const logout = await waitFor(() =>
      screen.getByRole('button', { name: t('nt.shell.user.logout') })
    );
    await fireEvent.click(logout);
    await waitFor(() => {
      expect(get(session)).toBeNull();
      expect(get(chats)).toEqual([]);
      expect(gotoMock).toHaveBeenCalledWith('/login');
    });
  });
});

/* ------------------------------------------------------------------ */
/* component smoke — the panels alone (transport-free)                  */
/* ------------------------------------------------------------------ */

describe('component smoke', () => {
  it('ConnectionPanel alone renders the mapped state, the checked-at title and the Ping button', async () => {
    const oncheck = vi.fn();
    render(ConnectionPanel, {
      props: { status: 'invalid', checkedAt: new Date(2026, 11, 2, 12, 0, 0), oncheck }
    });
    expect(screen.getByText(t('nt.settings.connection.invalid'))).toBeTruthy();
    const checked = document.querySelector('.checked');
    expect(checked?.getAttribute('title')).toContain('2026');
    // §22.2: the timestamp lives in the header row (.panel-head), AFTER the
    // title — right-aligned at the section's top edge
    const head = checked?.parentElement;
    expect(head?.classList.contains('panel-head')).toBe(true);
    const headTitle = head?.querySelector('h2.panel-title');
    expect(headTitle).toBeTruthy();
    expect(headTitle?.nextElementSibling).toBe(checked);
    await fireEvent.click(screen.getByText(t('nt.settings.connection.check')));
    expect(oncheck).toHaveBeenCalled();
  });

  it('§22.2: the .checked span is absent while loading (no reserved ghost slot — the head keeps the title alone)', () => {
    render(ConnectionPanel, { props: { status: 'loading', checkedAt: new Date(), oncheck: vi.fn() } });
    expect(document.querySelector('.panel-head h2.panel-title')).toBeTruthy();
    expect(document.querySelector('.checked')).toBeNull();
  });

  it('§22.2: absent checkedAt → the .checked span is absent, the head is one flex line with the title only', () => {
    render(ConnectionPanel, { props: { status: 'none', checkedAt: null, oncheck: vi.fn() } });
    expect(document.querySelector('.panel-head h2.panel-title')).toBeTruthy();
    expect(document.querySelector('.checked')).toBeNull();
  });

  it('§23.3: the Subdomain panel is REMOVED — the file is gone, nothing references it, and its four keys are gone from BOTH dictionaries', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.language.title')));
    // the panel's anchor and copy render NOWHERE in the settings column
    expect(document.getElementById('subdomain')).toBeNull();
    expect(screen.queryByText('Subdomain')).toBeNull();
    expect(screen.queryByText('Поддомен')).toBeNull();
    // the four subdomain keys are gone from both dictionaries
    for (const key of [
      'nt.settings.subdomain.title',
      'nt.settings.subdomain.caption',
      'nt.settings.subdomain.card_url',
      'nt.settings.subdomain.open'
    ] as const) {
      expect(Object.hasOwn(en, key)).toBe(false);
      expect(Object.hasOwn(ru, key)).toBe(false);
    }
    // the surviving keys stay (IconCopyButton consumers elsewhere)
    expect(Object.hasOwn(en, 'nt.common.copy')).toBe(true);
    expect(Object.hasOwn(en, 'nt.settings.copied')).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* pass 8 §22.2 — "Last check" at the section's TOP-RIGHT corner        */
/* ------------------------------------------------------------------ */

describe('pass 8 §22.2 — the Connection last-check corner', () => {
  it('source pins: the two-row grid — .panel-head (title left, .checked right at the top edge), the body row unchanged', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/settings/ConnectionPanel.svelte'),
      'utf8'
    );
    // .panel is the positioning context
    expect(src).toMatch(/\.panel\s*\{[^}]*position:\s*relative/s);
    // the header row: baseline, space-between, wraps at ~320px
    expect(src).toMatch(/\.panel-head\s*\{[^}]*display:\s*flex/s);
    expect(src).toMatch(/\.panel-head\s*\{[^}]*align-items:\s*baseline/s);
    expect(src).toMatch(/\.panel-head\s*\{[^}]*justify-content:\s*space-between/s);
    expect(src).toMatch(/\.panel-head\s*\{[^}]*flex-wrap:\s*wrap/s);
    // the checked span keeps its typography + never wraps mid-value
    expect(src).toMatch(/\.checked\s*\{[^}]*font-size:\s*13px/s);
    expect(src).toMatch(/\.checked\s*\{[^}]*color:\s*var\(--text-tertiary\)/s);
    expect(src).toMatch(/\.checked\s*\{[^}]*overflow-wrap:\s*normal/s);
    // the body row keeps chip + check (margin-left: auto on .check)
    expect(src).toMatch(/\.check\s*\{[^}]*margin-left:\s*auto/s);
  });

  it('the timestamp renders only when checkedAt !== null && status !== loading; the row keeps the chip + Ping beneath', () => {
    render(ConnectionPanel, {
      props: { status: 'ok', checkedAt: new Date(2026, 11, 2, 14, 5, 33), oncheck: vi.fn() }
    });
    const checked = document.querySelector('.checked');
    // the value composes the same key: "Last checked {toLocaleTimeString}"
    expect(checked?.textContent).toBe(`Last checked ${new Date(2026, 11, 2, 14, 5, 33).toLocaleTimeString()}`);
    expect(checked?.getAttribute('title')).toContain('2026');
    // the body row: chip + check button, unchanged under the head
    const row = document.querySelector('.row');
    expect(row?.querySelector('.chip')).toBeTruthy();
    expect(row?.querySelector('button.check')).toBeTruthy();
  });
});
