/**
 * The /profile hub (owner directive 2026-12-21 — the navigation refactor
 * + the settings/agents redesign): the hub's three blocks (Account,
 * Agents & Data / Sharing & support / the session-exit Log out), the
 * account menu (the guest-only A2U-sessions row), the guest guard on
 * the passkeys route, the data page (the sessions list + the delete-all
 * confirm), the share page (the agent address + the social intents) and
 * the help/faq pages. The transport is a controllable fake client.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';

const { state, calls, fetchFake, pageMock, gotoMock } = vi.hoisted(() => {
  const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
  const GUEST = { id: 'u2', login: 'guest-1', name: 'Guest', kind: 'guest', avatar_url: '' };
  const AGENT = { id: 'a1', slug: 'ada', name: 'Ada' };
  const state = {
    logoutStatus: 204 as number,
    USER,
    GUEST,
    AGENT,
    me: { user: USER, agents: [AGENT] } as Record<string, unknown>,
    tasks: [] as Array<{ id: string; contextId: string; skillId?: string; status: { state: string; timestamp: string } }>
  };
  const calls: Array<{ method: string; path: string }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path });
    if (path === '/api/me' && method === 'GET') {
      return respond(200, state.me);
    }
    if (path === '/api/agents/a1' && method === 'GET') {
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
    if (path === '/api/agents/a1/files' && method === 'GET') {
      return respond(200, { files: [] });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      if (state.logoutStatus !== 204) {
        return respond(state.logoutStatus, { error: { code: 'server_error', message: 'nope' } });
      }
      return new Response(null, { status: 204 });
    }
    if (path === '/a2a/ada' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as { id?: unknown; method?: string };
      if (body.method === 'tasks/list') {
        return respond(200, { jsonrpc: '2.0', id: body.id, result: { tasks: state.tasks, nextCursor: null } });
      }
      return respond(200, { jsonrpc: '2.0', id: body.id, error: { code: -32601, message: 'unsupported' } });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  const pageMock = { url: new URL('http://localhost/profile'), params: { id: 'a1' } };
  const gotoMock = vi.fn();
  return { state, calls, fetchFake, pageMock, gotoMock };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import ProfileHub from '../src/routes/profile/+page.svelte';
import AccountPage from '../src/routes/profile/account/+page.svelte';
import PasskeysPage from '../src/routes/profile/account/passkeys/+page.svelte';
import DataPage from '../src/routes/profile/data/+page.svelte';
import SharePage from '../src/routes/profile/share/+page.svelte';
import HelpPage from '../src/routes/profile/help/+page.svelte';
import FaqPage from '../src/routes/profile/help/faq/+page.svelte';
import AgentHub from '../src/routes/profile/agent/+page.svelte';
import { session } from '../src/lib/notext/session';
import { sessions as sessionsStore, sessionsStatus } from '../src/lib/notext/chatState';
import { saveAgentToken } from '../src/lib/notext/agentTokens';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the EN locale is pinned (the copy is asserted verbatim);
// the RU values are audited in i18n.test.ts.
setLocale('en');

const t = (key: keyof typeof en): string => en[key];

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', 'a2h_testtoken1234');
  session.set({
    user: state.USER as never,
    agents: [state.AGENT] as never,
    viaFallbackToken: false
  });
  setActiveAgent('a1');
  calls.length = 0;
  state.logoutStatus = 204;
  pageMock.url = new URL('http://localhost/profile');
  gotoMock.mockClear();
  sessionsStore.set([]);
  sessionsStatus.set('ready');
});

afterEach(() => {
  cleanup();
});

describe('the /profile hub — the three blocks', () => {
  it('renders the Account/Agents/Data rows, the Share/Help rows and the session-exit Log out block (the reference layout)', async () => {
    render(ProfileHub);
    await waitFor(() => {
      expect(screen.getByText(t('nt.profile.row.account'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.row.agents'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.row.data'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.row.share'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.row.help'))).toBeTruthy();
    });
    // the row targets
    const rows = document.querySelectorAll('a.row');
    const hrefs = Array.from(rows).map((r) => r.getAttribute('href'));
    expect(hrefs).toContain('/profile/account');
    expect(hrefs).toContain('/profile/agent');
    expect(hrefs).toContain('/profile/data');
    expect(hrefs).toContain('/profile/share');
    expect(hrefs).toContain('/profile/help');
    // the session-exit block: the Log out action row (a button, not a
    // link; the accessible name opens with the Log out label — the row
    // carries the §26.3.1 description line too)
    const logoutRow = screen.getByRole('button', { name: new RegExp(`^${t('nt.shell.user.logout')}`) });
    expect(logoutRow).toBeTruthy();
  });

  it('BUG 2026-12-24 (temp/bug-example-14.png): every settings row renders its ICON — the ProfileIcon glyphs live inside a real <svg> (the raw circle/path children without an svg parent drew blank tiles)', async () => {
    render(ProfileHub);
    await waitFor(() => screen.getByText(t('nt.profile.row.account')));
    const icons = document.querySelectorAll('.row .icon');
    expect(icons.length).toBeGreaterThanOrEqual(6); // the hub's six rows
    for (const icon of Array.from(icons)) {
      const svg = icon.querySelector('svg');
      expect(svg, 'the icon tile carries an <svg>').toBeTruthy();
      expect(svg!.children.length, 'the svg carries the drawn glyph shapes').toBeGreaterThan(0);
    }
  });

  it('the Log out row runs the same exit flow: POST /api/auth/logout → the landing (no confirm)', async () => {
    render(ProfileHub);
    const logoutRow = await screen.findByRole('button', {
      name: new RegExp(`^${t('nt.shell.user.logout')}`)
    });
    await fireEvent.click(logoutRow);
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/auth/logout')).toBe(true);
      expect(gotoMock).toHaveBeenCalledWith('/');
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the demo session sees the why-register card instead of the management blocks', async () => {
    session.set({ user: { id: 'u-demo', login: 'demo-x', name: 'Demo', kind: 'demo', avatar_url: '' } as never, demo: true, agents: [] as never, viaFallbackToken: false });
    render(ProfileHub);
    await waitFor(() => {
      expect(screen.getByText(t('nt.harness.empty.desc'))).toBeTruthy();
      expect(screen.getByText(t('nt.demo.create'))).toBeTruthy();
    });
    expect(screen.queryByText(t('nt.profile.row.account'))).toBeNull();
  });
});

describe('the account menu (/profile/account)', () => {
  it('renders the Tokens + Advanced rows; the A2U sessions row is GUEST-ONLY', async () => {
    render(AccountPage);
    await waitFor(() => {
      expect(screen.getByText(t('nt.profile.account.tokens'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.account.more'))).toBeTruthy();
      // the registered user sees NO passkeys row
      expect(screen.queryByText(t('nt.profile.account.passkeys'))).toBeNull();
    });
    cleanup();
    // the guest sees it
    session.set({ user: state.GUEST as never, agents: [] as never, viaFallbackToken: false });
    render(AccountPage);
    await waitFor(() => {
      expect(screen.getByText(t('nt.profile.account.passkeys'))).toBeTruthy();
    });
  });
});

describe('the passkeys route guard (/profile/account/passkeys)', () => {
  it('a non-guest is redirected back to /profile/account (the route never renders for them)', async () => {
    render(PasskeysPage);
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/profile/account', { replaceState: true });
    });
  });
});

describe('the data page (/profile/data)', () => {
  it('the owner directive 2026-12-24: the session LIST is gone — the page leads with the BIG size title of the saved sessions (B/KB/MB/GB)', async () => {
    const { seedRegistry, seedTranscript } = await import('../src/lib/notext/dialogStore');
    const agent = { id: 'a1', slug: 'ada' };
    seedRegistry(agent, [
      {
        contextId: 'c1',
        createdAt: Date.parse('2026-12-02T12:00:00Z'),
        lastActivity: Date.parse('2026-12-02T12:00:00Z')
      }
    ]);
    seedTranscript(agent, 'c1', [{ role: 'user', text: 'hello', at: 0 }]);
    sessionsStore.set([
      { id: 'c1', title: 'First', updated_at: '2026-12-02T12:00:00Z' } as never
    ]);
    render(DataPage);
    await waitFor(() => {
      // the BIG title: the total byte size of the saved transcripts
      const expected = new TextEncoder().encode(
        JSON.stringify([{ role: 'user', text: 'hello', at: 0 }])
      ).length;
      expect(screen.getByText(`${expected} B`)).toBeTruthy();
      expect(screen.getByText(t('nt.profile.data.size'))).toBeTruthy();
    });
    // the list rows are GONE — no session titles, no /harness deep links
    expect(screen.queryByText('First')).toBeNull();
    expect(document.querySelector('a[href="/harness?chat=c1"]')).toBeNull();
  });

  it('Delete all goes through the confirm dialog → the tombstone loop → the size title drops to 0 B + the empty note', async () => {
    sessionsStore.set([{ id: 'c1', title: 'First', updated_at: '2026-12-02T12:00:00Z' } as never]);
    // seed the registry so the tombstone loop has rows to delete; the
    // transcript store is seeded too (the module state survives across
    // tests in this file) — the expected byte size is computed in-test
    const { seedRegistry, seedTranscript } = await import('../src/lib/notext/dialogStore');
    const agent = { id: 'a1', slug: 'ada' };
    seedRegistry(agent, [
      { contextId: 'c1', createdAt: Date.parse('2026-12-02T12:00:00Z'), lastActivity: Date.parse('2026-12-02T12:00:00Z') }
    ]);
    seedTranscript(agent, 'c1', [{ role: 'agent', text: 'hi there', at: 0 }]);
    render(DataPage);
    const seededBytes = new TextEncoder().encode(
      JSON.stringify([{ role: 'agent', text: 'hi there', at: 0 }])
    ).length;
    await waitFor(() => screen.getByText(`${seededBytes} B`));
    fireEvent.click(screen.getByRole('button', { name: t('nt.profile.data.delete_all') }));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(within(dialog).getByText(t('nt.profile.data.delete_all.body'))).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: t('nt.profile.data.delete_all.confirm') }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByText(t('nt.profile.data.empty'))).toBeTruthy();
      expect(screen.getByText('0 B')).toBeTruthy();
    });
  });
});

describe('the share page (/profile/share)', () => {
  it('renders the agent address (the §23.2 composed URL) + the copy button + the five social intents; the platform link block always renders', async () => {
    pageMock.url = new URL('http://localhost/profile/share?agent=a1');
    render(SharePage);
    await waitFor(() => {
      expect(screen.getByText(t('nt.profile.share.agent'))).toBeTruthy();
    });
    // the composed agent address (the §23.2 matrix — the test env is DEV:
    // the hub-form URL carries the slug; PROD composes ada.notext.me)
    const values = Array.from(document.querySelectorAll('.link-value')).map((n) => n.textContent);
    expect(values.some((v) => (v ?? '').includes('ada'))).toBe(true);
    // the social intents: five per block (X, Telegram, WhatsApp, LinkedIn, Email)
    const socials = document.querySelectorAll('a.social');
    expect(socials.length).toBe(10);
    const labels = Array.from(socials).map((a) => a.getAttribute('aria-label'));
    for (const key of ['nt.profile.share.x', 'nt.profile.share.telegram', 'nt.profile.share.whatsapp', 'nt.profile.share.linkedin', 'nt.profile.share.email']) {
      expect(labels.filter((l) => l === en[key as keyof typeof en]).length).toBe(2);
    }
  });
});

describe('the help + faq pages', () => {
  it('the help page links the dedicated document paths (the CURRENT locale) + the FAQ sub-page + /docs', async () => {
    render(HelpPage);
    await waitFor(() => {
      const hrefs = Array.from(document.querySelectorAll('a.row')).map((r) => r.getAttribute('href'));
      expect(hrefs).toContain('/profile/help/faq');
      expect(hrefs).toContain('/docs');
      expect(hrefs).toContain('/docs/privacy/en');
      expect(hrefs).toContain('/docs/terms/en');
      expect(hrefs).toContain('/docs/cookies/en');
      expect(hrefs).toContain('/docs/license/en');
    });
  });

  it('the faq page renders the three platform questions with their answers', async () => {
    render(FaqPage);
    await waitFor(() => {
      expect(screen.getByText(t('nt.profile.faq.q1'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.faq.q2'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.faq.q3'))).toBeTruthy();
      expect(screen.getByText(t('nt.profile.faq.a1'))).toBeTruthy();
    });
  });
});

describe('the agent hub (/profile/agent)', () => {
  it('renders the selector chips + the per-agent rows (the <id> rides the URLs) + the Share-agent button — the persona card is REMOVED (owner directive 2026-12-24)', async () => {
    pageMock.url = new URL('http://localhost/profile/agent?agent=a1');
    render(AgentHub);
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.selector.desc'))).toBeTruthy();
    });
    // the persona identity card is GONE from the hub (the chips stay)
    expect(screen.queryByText(t('nt.agents.identity.title'))).toBeNull();
    const hrefs = Array.from(document.querySelectorAll('a.row')).map((r) => r.getAttribute('href'));
    expect(hrefs).toContain('/profile/account/agent/a1/name');
    expect(hrefs).toContain('/profile/account/agent/a1/md');
    expect(hrefs).toContain('/profile/account/agent/a1/contacts');
    const share = screen.getByRole('link', { name: t('nt.profile.agent.share') });
    expect(share.getAttribute('href')).toBe('/profile/share?agent=a1');
  });
});
