/**
 * /harness/settings + the shared SettingsView (TZ §8.5, DESIGN §4.6,
 * §13.2): the masked display never leaks token characters, the LIVE
 * renew (confirm → POST → the §8.3 once-only reveal with auto-save +
 * fresh copied-state), the revoke-vs-forget semantics (server DELETE +
 * dead-token line vs local-only clear, never the API), the connection
 * mapping 200/401/403/none with the entry/token-change/manual triggers
 * (no idle polling) and the 404 → gone copy + me-refresh. §13.2 amends
 * the page: the paste-restore field is REMOVED (field + helper copy —
 * and the deep-link focus retargets to the Renew button), "Revoke on
 * server" is relabeled to "Revoke" (same destructive action + confirm),
 * a site-language panel (EN/RU radiogroup wired to setLocale →
 * localStorage bleak.locale, instant switch) sits after Subdomain and
 * the Log out button (logoutSession → POST /api/auth/logout + clear
 * local state → /login, no confirm) closes the column. The transport is
 * a controllable fake — no real network, tokens never asserted into
 * logs/URLs.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';

/* --- the controllable fake transport ------------------------------------ */

const { state, calls, fetchFake, gotoMock } = vi.hoisted(() => {
  const state = {
    agentStatus: 200 as number,
    renewStatus: 201 as number,
    revokeStatus: 204 as number,
    logoutStatus: 204 as number,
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
    if (path === '/api/me/agents/a1/token/renew' && method === 'POST') {
      if (state.renewStatus !== 201) {
        return respond(state.renewStatus, {
          error: {
            code: state.renewStatus === 404 ? 'not_found' : 'unauthorized',
            message: 'nope'
          }
        });
      }
      return respond(201, { token: 'a2h_renewedtoken999' });
    }
    if (path === '/api/me/agents/a1/token' && method === 'DELETE') {
      if (state.revokeStatus !== 204) {
        return respond(state.revokeStatus, {
          error: { code: state.revokeStatus === 404 ? 'not_found' : 'unauthorized', message: 'nope' }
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
import TokenPanel from '../src/lib/components/notext/settings/TokenPanel.svelte';
import ConnectionPanel from '../src/lib/components/notext/settings/ConnectionPanel.svelte';
import SubdomainPanel from '../src/lib/components/notext/settings/SubdomainPanel.svelte';
import LanguageSetting from '../src/lib/components/notext/settings/LanguageSetting.svelte';
import { session } from '../src/lib/notext/session';
import { chats } from '../src/lib/notext/chatState';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import {
  saveAgentToken,
  clearAgentToken,
  agentTokenKey,
  maskAgentLine
} from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { locale, setLocale } from '#lib/i18n/locale';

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
  saveAgentToken('a1', TOKEN); // the stored agent token
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  calls.length = 0;
  state.agentStatus = 200;
  state.renewStatus = 201;
  state.revokeStatus = 204;
  state.logoutStatus = 204;
  state.meAgents = [AGENT];
  gotoMock.mockReset();
  setLocale('en');
});

afterEach(() => {
  cleanup();
});

/* ------------------------------------------------------------------ */
/* (a) the masked display                                               */
/* ------------------------------------------------------------------ */

describe('the masked display (no token characters, ever)', () => {
  it('renders a2h_ + dots ONLY with the "Agent token (masked)" aria-label', async () => {
    render(Page);
    await waitFor(() => screen.getByLabelText('Agent token (masked)'));
    const masked = screen.getByLabelText('Agent token (masked)');
    expect(masked.textContent).toBe(maskAgentLine());
    expect(masked.textContent).toMatch(/^a2h_•+$/);
    // the stored token's characters never appear anywhere in the DOM
    expect(document.body.textContent).not.toContain('storedtoken');
  });

  it('carries the once-only caption', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.token.masked_note')));
    expect(screen.getByText(t('nt.settings.token.masked_label'))).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* (b) §13.2: the paste surface is REMOVED; Revoke is relabeled          */
/* ------------------------------------------------------------------ */

describe('§13.2 removals + relabels', () => {
  it('the paste field, its Save button and all helper copy are GONE from the page', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.token.title')));
    // no labeled input (the paste field's label is gone from the dictionary)
    expect(screen.queryByLabelText('Paste another token')).toBeNull();
    expect(screen.queryByText('Save')).toBeNull();
    expect(screen.queryByText("That doesn't look like an agent token — it should start with `a2h_`.", { exact: false })).toBeNull();
    expect(screen.queryByText('Connected — try the dialog.')).toBeNull();
    // no text-input renders anywhere in the settings column (the only
    // inputs left are the language radiogroup's radios)
    expect(document.querySelectorAll('input[type="text"]')).toHaveLength(0);
  });

  it('"Revoke on server" is relabeled to "Revoke" — the destructive action + confirm semantics are unchanged', async () => {
    render(Page);
    await waitFor(() => screen.getByRole('button', { name: t('nt.settings.revoke') }));
    // the old label is gone…
    expect(screen.queryByText('Revoke on server')).toBeNull();
    // …the short label is on the danger-bordered button
    const revoke = screen.getByRole('button', { name: t('nt.settings.revoke') });
    expect(revoke.className).toContain('danger');
    // the confirm dialog still guards it (same semantics)
    await fireEvent.click(revoke);
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.revoke.confirm'))).toBeTruthy();
  });

  it('the re-valued "no paste" copy is served (connection.invalid + revoke.done)', async () => {
    state.agentStatus = 401;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
    expect(t('nt.settings.connection.invalid')).toBe('Token invalid — renew it.');
    expect(t('nt.settings.revoke.done')).toBe(
      'Invalidated on the server — renew a token to reconnect.'
    );
  });
});

/* ------------------------------------------------------------------ */
/* (c) renew: confirm → POST → the once-only reveal → auto-save          */
/* ------------------------------------------------------------------ */

describe('renew (the live lifecycle)', () => {
  it('confirm → POST renew → the §8.3 reveal with the fresh token auto-saved', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.renew.confirm.body'))).toBeTruthy();
    await fireEvent.click(within(dialog).getByRole('button', { name: t('nt.settings.renew') }));
    await waitFor(() => {
      const post = calls.find(
        (c) => c.method === 'POST' && c.path === '/api/me/agents/a1/token/renew'
      );
      expect(post).toBeTruthy();
      // auto-save replaced the localStorage key (owning module, BEFORE copy)
      expect(localStorage.getItem(agentTokenKey('a1'))).toBe('a2h_renewedtoken999');
    });
    // the once-only reveal shows the fresh token
    expect(screen.getByText(t('nt.reveal.title'))).toBeTruthy();
    expect(screen.getByText('a2h_renewedtoken999')).toBeTruthy();
    // the copied-state reset: the fresh reveal offers green Copy (the
    // click-to-copy field + the CTA); §14.3 REMOVED the "copied once"
    // warning — the key is gone from the dictionary and nothing renders it
    expect(screen.getAllByRole('button', { name: t('nt.reveal.copy') })).toHaveLength(2);
    expect(Object.hasOwn(en, 'nt.reveal.copied_once')).toBe(false);
    // the fresh token re-checked the connection
    await waitFor(() => {
      expect(agentGets().at(-1)?.auth).toBe('Bearer a2h_renewedtoken999');
    });
  });

  it('the renew confirm copy warns about the immediate invalidation (Esc cancels)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.renew.confirm.title'))).toBeTruthy();
    await fireEvent.keyDown(dialog, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((c) => c.path.includes('/token/renew'))).toBeUndefined();
  });
});

/* ------------------------------------------------------------------ */
/* (d) revoke vs forget semantics                                       */
/* ------------------------------------------------------------------ */

describe('revoke vs forget token', () => {
  it('revoke: confirm → DELETE (204) → the dead-token line; the local copy is kept', async () => {
    state.agentStatus = 401; // the re-check with the dead token maps to invalid
    render(Page);
    await waitFor(() => screen.getByRole('button', { name: t('nt.settings.revoke') }));
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.revoke') }));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.revoke.confirm'))).toBeTruthy();
    await fireEvent.click(
      within(dialog).getByRole('button', { name: t('nt.settings.revoke') })
    );
    await waitFor(() => {
      expect(
        calls.find((c) => c.method === 'DELETE' && c.path === '/api/me/agents/a1/token')
      ).toBeTruthy();
      expect(screen.getByText(t('nt.settings.revoke.done'))).toBeTruthy();
    });
    // the local copy is KEPT (dead) — nothing was cleared
    expect(localStorage.getItem(agentTokenKey('a1'))).toBe(TOKEN);
    // the connection re-checked and maps 401 → "Token invalid — renew it."
    await waitFor(() => screen.getByText(t('nt.settings.connection.invalid')));
  });

  it('forget: confirm → clears the localStorage key ONLY — never the API', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.forget')));
    await fireEvent.click(screen.getByText(t('nt.settings.forget')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.settings.forget.confirm'))).toBeTruthy();
    await fireEvent.click(within(dialog).getByRole('button', { name: t('nt.settings.forget') }));
    await waitFor(() => {
      expect(screen.getByText(t('nt.settings.token.none'))).toBeTruthy();
    });
    expect(localStorage.getItem(agentTokenKey('a1'))).toBeNull();
    // no lifecycle call went out — forget is purely local
    expect(calls.find((c) => c.method === 'DELETE' || c.method === 'POST')).toBeUndefined();
    // the connection maps the missing token to the neutral state
    await waitFor(() => screen.getByText(t('nt.settings.connection.none')));
  });
});

/* ------------------------------------------------------------------ */
/* (e) connection mapping + triggers (no idle polling)                  */
/* ------------------------------------------------------------------ */

describe('connection panel (200/401/403/none + triggers)', () => {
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

  it('"Check again" re-runs the check; the entry + token-change checks are the only automatic ones', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.connection.ok')));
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
});

/* ------------------------------------------------------------------ */
/* (f) 404 → the gone copy + a me-refresh; session 401 → login redirect  */
/* ------------------------------------------------------------------ */

describe('lifecycle error mapping', () => {
  it('renew 404 → "That agent is gone already." + GET /api/me refresh', async () => {
    state.renewStatus = 404;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.renew')
      })
    );
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.danger.gone'))).toBeTruthy();
      expect(calls.find((c) => c.method === 'GET' && c.path === '/api/me')).toBeTruthy();
    });
  });

  it('revoke 404 → the gone copy + the me-refresh (no local clearing)', async () => {
    state.revokeStatus = 404;
    render(Page);
    await waitFor(() => screen.getByRole('button', { name: t('nt.settings.revoke') }));
    await fireEvent.click(screen.getByRole('button', { name: t('nt.settings.revoke') }));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.revoke')
      })
    );
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.danger.gone'))).toBeTruthy();
      expect(calls.find((c) => c.method === 'GET' && c.path === '/api/me')).toBeTruthy();
    });
    expect(localStorage.getItem(agentTokenKey('a1'))).toBe(TOKEN);
  });

  it('a session 401 on renew clears the store and redirects to /login?next=…', async () => {
    state.renewStatus = 401;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(screen.getByText(t('nt.settings.renew')));
    await fireEvent.click(
      within(await waitFor(() => screen.getByRole('dialog'))).getByRole('button', {
        name: t('nt.settings.renew')
      })
    );
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/login?next=%2Fharness%2Fsettings');
    });
  });
});

/* ------------------------------------------------------------------ */
/* (g) §13.2.3: the site-language panel (EN/RU segmented radiogroup)     */
/* ------------------------------------------------------------------ */

describe('the site-language setting (§13.2.3)', () => {
  it('renders a radiogroup of EN/RU after the Subdomain panel (compact panel at the column bottom)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.settings.language.title')));
    expect(screen.getByText(t('nt.settings.language.title'))).toBeTruthy();
    // placement: the language panel comes AFTER the subdomain panel
    const subdomain = document.getElementById('subdomain');
    const language = document.getElementById('language');
    expect(subdomain).toBeTruthy();
    expect(language).toBeTruthy();
    expect(subdomain!.compareDocumentPosition(language!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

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
  it('ConnectionPanel alone renders the mapped state, the checked-at title and Check again', async () => {
    const oncheck = vi.fn();
    render(ConnectionPanel, {
      props: { status: 'invalid', checkedAt: new Date(2026, 11, 2, 12, 0, 0), oncheck }
    });
    expect(screen.getByText(t('nt.settings.connection.invalid'))).toBeTruthy();
    const checked = document.querySelector('.checked');
    expect(checked?.getAttribute('title')).toContain('2026');
    await fireEvent.click(screen.getByText(t('nt.settings.connection.check')));
    expect(oncheck).toHaveBeenCalled();
  });

  it('SubdomainPanel alone renders the domain, the absolute card URL and the external Open', () => {
    render(SubdomainPanel, { props: { slug: 'ada' } });
    expect(screen.getByText('ada.notext.me')).toBeTruthy();
    expect(screen.getByText(t('nt.settings.subdomain.caption'))).toBeTruthy();
    const open = screen.getByText(t('nt.settings.subdomain.open')).closest('a');
    expect(open?.getAttribute('href')).toBe(
      `${window.location.origin}/a2a/ada/.well-known/agent-card.json`
    );
    expect(open?.getAttribute('rel')).toBe('external');
    expect(open?.getAttribute('target')).toBe('_blank');
  });

  it('SubdomainPanel copy rows are the §18.1 IconCopyButton (no text copy label) — the domain and the absolute card URL are what gets copied, announced via role=status', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(SubdomainPanel, { props: { slug: 'ada' } });
    // two icon controls, no visible text "Copy" label anywhere
    const buttons = screen.getAllByRole('button', { name: t('nt.common.copy') });
    expect(buttons).toHaveLength(2);
    expect(screen.queryByText(t('nt.common.copy'))).toBeNull();
    for (const button of buttons) {
      expect(button.classList.contains('icon-copy')).toBe(true);
      expect(button.getAttribute('title')).toBe(t('nt.common.copy'));
      expect(button.getAttribute('aria-label')).toBe(t('nt.common.copy'));
    }
    const [domainButton, cardButton] = buttons;
    if (!domainButton || !cardButton) throw new Error('expected two copy buttons');
    // site 1: the domain row copies the composed domain
    await fireEvent.click(domainButton);
    expect(writeText).toHaveBeenCalledWith('ada.notext.me');
    await waitFor(() => {
      expect(document.querySelector('[role="status"]')?.textContent).toBe(t('nt.settings.copied'));
    });
    // site 2: the card URL row copies the absolute card URL
    await fireEvent.click(cardButton);
    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/a2a/ada/.well-known/agent-card.json`
    );
  });

  it('TokenPanel alone renders the no-token state with Renew as the primary action; no paste field remains', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: false,
        serverInvalidated: false,
        saving: false,
        error: null,
        onrenew: vi.fn(),
        onrevoke: vi.fn(),
        onforget: vi.fn()
      }
    });
    expect(screen.getByText(t('nt.settings.token.none'))).toBeTruthy();
    expect(screen.getByText(t('nt.settings.renew'))).toBeTruthy();
    expect(screen.queryByLabelText('Paste another token')).toBeNull();
    expect(document.querySelectorAll('input[type="text"]')).toHaveLength(0);
  });

  it('TokenPanel deep-link focus (focusRenew) moves focus to the Renew button', async () => {
    render(TokenPanel, {
      props: {
        tokenPresent: false,
        serverInvalidated: false,
        saving: false,
        error: null,
        onrenew: vi.fn(),
        onrevoke: vi.fn(),
        onforget: vi.fn(),
        focusRenew: true
      }
    });
    await waitFor(() => {
      expect(document.activeElement?.id).toBe('nt-settings-renew');
    });
  });
});
