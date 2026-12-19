/**
 * The /harness/token deep-link (TZ §8.5, DESIGN §4.6; §26.2 — the anchor
 * repoint): the token URL mounts the SAME SettingsView as
 * /harness/settings (no redirect, the URL preserved), scrolls the Tokens
 * block (#tokens) into view and focuses its Import action once; the
 * in-page anchors #tokens/#connection exist (the #token custody anchor
 * and the #subdomain anchor retired with the deleted panels); the
 * sidebar highlights Settings for both URLs.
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
  it('mounts the SAME SettingsView content, keeps the URL, focuses the Tokens block Import action (§26.2 repoint)', async () => {
    pageMock.url = new URL('http://localhost/harness/token');
    render(TokenPage);
    // the same shared view: the Tokens block first (and the other panels)
    await waitFor(() => screen.getByText(t('nt.settings.tokens.title')));
    expect(screen.getByText(t('nt.settings.connection.title'))).toBeTruthy();
    // the removed "Agent token" panel and the Subdomain panel render
    // nowhere (their anchors retired with them — §26.2/§23.3)
    expect(screen.queryByText('Agent token')).toBeNull();
    expect(screen.queryByText('Subdomain')).toBeNull();
    expect(document.getElementById('subdomain')).toBeNull();
    expect(document.getElementById('token')).toBeNull();
    // the Tokens section is anchored on the page
    expect(document.getElementById('tokens')).toBeTruthy();
    // RENDER: no redirect machinery fired — the URL stays /harness/token
    expect(pageMock.url.pathname).toBe('/harness/token');
    expect(gotoMock).not.toHaveBeenCalled();
    expect(replaceStateMock).not.toHaveBeenCalled();
    // the deep-link moves focus to the Tokens block's Import action (the
    // custody-restore path — the §26.2 repoint of the old Restore focus)
    await waitFor(() => {
      expect(document.activeElement?.id).toBe('nt-settings-tokens-import');
    });
  });

  it('the in-page anchors #tokens / #connection exist; #token and #subdomain are gone (§26.2/§23.3)', async () => {
    pageMock.url = new URL('http://localhost/harness/token');
    render(TokenPage);
    await waitFor(() => screen.getByText(t('nt.settings.tokens.title')));
    for (const id of ['tokens', 'connection']) {
      expect(document.getElementById(id)).toBeTruthy();
    }
    // the retired anchors died with their panels — the deep-link is
    // UNAFFECTED (it mounts SettingsView with focusToken → the #tokens
    // scroll + the Import focus)
    expect(document.getElementById('token')).toBeNull();
    expect(document.getElementById('subdomain')).toBeNull();
  });
});

describe('/harness/settings mounts the same view without the deep-link focus', () => {
  it('renders the identical panels; the Import action is NOT auto-focused', async () => {
    pageMock.url = new URL('http://localhost/harness/settings');
    render(SettingsPage);
    await waitFor(() => screen.getByText(t('nt.settings.tokens.title')));
    expect(document.getElementById('tokens')).toBeTruthy();
    expect(gotoMock).not.toHaveBeenCalled();
    // no deep-link focus on the plain settings URL
    expect(document.activeElement?.id).not.toBe('nt-settings-tokens-import');
  });
});

describe('the sidebar highlights Settings for both URLs', () => {
  const shellProps = {
    user: USER,
    hasAgent: true,
    sessions: [],
    sessionsStatus: 'ready' as const,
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
