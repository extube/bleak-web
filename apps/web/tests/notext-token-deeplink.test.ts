/**
 * The /harness/token deep-link (TZ §8.5, DESIGN §4.6 + §13.2 — the RENDER
 * decision): the token URL mounts the SAME SettingsView as
 * /harness/settings (no redirect, the URL preserved), scrolls #token
 * into view and — since §13.2.2 removed the paste field — focuses the
 * RENEW button once; the in-page anchors #token/#connection/#security
 * exist (the #subdomain anchor retired with the Subdomain panel, §23.3);
 * the sidebar highlights Settings for both URLs.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/svelte';

const { fetchFake, pageMock, gotoMock, replaceStateMock } = vi.hoisted(() => {
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    if (path === '/api/agents/a1') {
      return respond(200, { id: 'a1', slug: 'ada', name: 'Ada', status: 'active' });
    }
    if (path === '/api/me') {
      return respond(200, { user: { id: 'u1', login: 'octo' }, agents: [AGENT_MOCK] });
    }
    // the Security block's multi-token surface (owner §24.3): an empty list
    if (path === '/api/me/agents/a1/tokens') {
      return respond(200, { tokens: [] });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  const AGENT_MOCK = { id: 'a1', slug: 'ada', name: 'Ada' };
  const pageMock = { url: new URL('http://localhost/harness/token') };
  const gotoMock = vi.fn();
  const replaceStateMock = vi.fn();
  return { fetchFake, pageMock, gotoMock, replaceStateMock, AGENT_MOCK };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: replaceStateMock }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import TokenPage from '../src/routes/harness/token/+page.svelte';
import SettingsPage from '../src/routes/harness/settings/+page.svelte';
import HarnessSidebar from '../src/lib/components/notext/shell/HarnessSidebar.svelte';
import { session } from '../src/lib/notext/session';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { saveAgentToken } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };
const t = (key: keyof typeof en): string => en[key];

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', 'a2h_storedtoken1234567890');
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  gotoMock.mockReset();
  replaceStateMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('/harness/token renders Settings (RENDER, not redirect)', () => {
  it('mounts the SAME SettingsView content, keeps the URL, focuses the Renew button (§13.2.2 retarget)', async () => {
    pageMock.url = new URL('http://localhost/harness/token');
    render(TokenPage);
    // the same shared view: the token panel (and the other panels) render
    await waitFor(() => screen.getByText(t('nt.settings.token.title')));
    expect(screen.getByText(t('nt.settings.connection.title'))).toBeTruthy();
    expect(screen.getByText(t('nt.settings.security.title'))).toBeTruthy();
    // the removed Subdomain panel renders nowhere (its deep-link-free
    // anchor retired with it — §23.3)
    expect(screen.queryByText('Subdomain')).toBeNull();
    expect(document.getElementById('subdomain')).toBeNull();
    // the token section is anchored on the page
    expect(document.getElementById('token')).toBeTruthy();
    // RENDER: no redirect machinery fired — the URL stays /harness/token
    expect(pageMock.url.pathname).toBe('/harness/token');
    expect(gotoMock).not.toHaveBeenCalled();
    expect(replaceStateMock).not.toHaveBeenCalled();
    // the deep-link moves focus to the Renew button (the paste field it
    // retargets away from is removed entirely — §13.2.2)
    await waitFor(() => {
      expect(document.activeElement?.id).toBe('nt-settings-renew');
    });
    // the paste field is gone for good
    expect(screen.queryByLabelText('Paste another token')).toBeNull();
  });

  it('the in-page anchors #token / #connection / #security all exist; #subdomain is gone (§23.3)', async () => {
    pageMock.url = new URL('http://localhost/harness/token');
    render(TokenPage);
    await waitFor(() => screen.getByText(t('nt.settings.token.title')));
    for (const id of ['token', 'connection', 'security']) {
      expect(document.getElementById(id)).toBeTruthy();
    }
    // the Subdomain anchor retired with the panel — the deep-link is
    // UNAFFECTED (§23.3: it mounts SettingsView with focusToken → the
    // #token scroll + the Restore focus)
    expect(document.getElementById('subdomain')).toBeNull();
  });
});

describe('/harness/settings mounts the same view without the deep-link focus', () => {
  it('renders the identical panels; the Renew button is NOT auto-focused', async () => {
    pageMock.url = new URL('http://localhost/harness/settings');
    render(SettingsPage);
    await waitFor(() => screen.getByText(t('nt.settings.token.title')));
    expect(document.getElementById('token')).toBeTruthy();
    expect(gotoMock).not.toHaveBeenCalled();
    // no deep-link focus on the plain settings URL
    expect(document.activeElement?.id).not.toBe('nt-settings-renew');
  });
});

describe('the sidebar highlights Settings for both URLs', () => {
  const shellProps = {
    user: USER,
    hasAgent: true,
    chats: [],
    chatsStatus: 'ready' as const,
    activeChatId: null,
    onselect: vi.fn(),
    ondelete: vi.fn(),
    onlogout: vi.fn()
  };

  it('/harness/token → Settings carries aria-current="page"', async () => {
    pageMock.url = new URL('http://localhost/harness/token');
    render(HarnessSidebar, { props: shellProps });
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: t('nt.shell.nav.settings') }).getAttribute('aria-current')
      ).toBe('page');
    });
  });

  it('/harness/settings → Settings carries aria-current="page"', async () => {
    pageMock.url = new URL('http://localhost/harness/settings');
    render(HarnessSidebar, { props: shellProps });
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: t('nt.shell.nav.settings') }).getAttribute('aria-current')
      ).toBe('page');
    });
  });
});
