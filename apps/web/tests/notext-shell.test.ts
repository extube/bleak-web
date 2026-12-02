/**
 * Harness shell tests (TZ §8.2, DESIGN §3): the layout's guard (unauthent-
 * icated /harness/* → /login?next=…), the nav active states (including
 * /harness/token → Settings), the saved-sessions list (active highlight +
 * hover delete with the confirm dialog + delete-active fallback), the
 * user-chip logout (clears the session store + notext.session +
 * notext.activeAgent → /login), and the mobile rail/chip-row invariants.
 * The notext transport is a controllable fake client.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const { state, calls, fetchFake, pageMock, gotoMock } = vi.hoisted(() => {
  const state = {
    meStatus: 200 as number,
    me: {
      user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' },
      agents: [] as Array<{ id: string; slug: string; name?: string }>
    },
    chats: [] as Array<{ id: string; title?: string; last_message?: string; created_at?: string; updated_at?: string }>,
    healthStatus: 200 as number
  };
  const calls: Array<{ method: string; path: string }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path });
    if (path === '/api/me' && method === 'GET') {
      if (state.meStatus !== 200) {
        return respond(401, { error: { code: 'unauthorized', message: 'login required' } });
      }
      return respond(200, state.me);
    }
    if (path === '/api/health' && method === 'GET') {
      if (state.healthStatus !== 200) throw new Error('network down');
      return respond(200, { status: 'ok', service: 'x', time: '', sqlite: 'ok', llm: { state: 'ok' } });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      state.meStatus = 401;
      return new Response(null, { status: 204 });
    }
    if (/^\/api\/agents\/a1\/chats$/.test(path) && method === 'GET') {
      return respond(200, { chats: state.chats });
    }
    if (/^\/api\/agents\/a1\/chats\/[^/]+$/.test(path) && method === 'DELETE') {
      state.chats = state.chats.filter((entry) => entry.id !== path.split('/').pop());
      return new Response(null, { status: 204 });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  return {
    state,
    calls,
    fetchFake,
    pageMock: { url: new URL('http://localhost/harness') },
    gotoMock: vi.fn()
  };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import HarnessPaneFixture from './fixtures/HarnessPaneFixture.svelte';
import SessionChipRow from '../src/lib/components/notext/sessions/SessionChipRow.svelte';
import { session } from '../src/lib/notext/session';
import { chats, chatsStatus } from '../src/lib/notext/chatState';
import { saveAgentToken } from '../src/lib/notext/agentTokens';
import { setActiveAgent, activeAgent } from '../src/lib/notext/activeAgent';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const WEB_ROOT = process.cwd().endsWith(`${'apps'.concat('/web')}`) ? process.cwd() : process.cwd();
const SIDEBAR_SRC = readFileSync(
  join(WEB_ROOT, 'src/lib/components/notext/shell/HarnessSidebar.svelte'),
  'utf8'
);

const AGENT = { id: 'a1', slug: 'ada', name: 'Ada' };

beforeEach(() => {
  localStorage.clear();
  session.set(null);
  chats.set([]);
  chatsStatus.set('idle');
  calls.length = 0;
  state.meStatus = 200;
  state.me = { user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' }, agents: [AGENT] };
  state.chats = [];
  state.healthStatus = 200;
  pageMock.url = new URL('http://localhost/harness');
  gotoMock.mockClear();
});

afterEach(() => {
  cleanup();
});

function renderShell(): void {
  render(HarnessPaneFixture);
}

describe('the guard (unauthenticated /harness/*)', () => {
  it('a failed /api/me (401) redirects to /login?next=<current path>', async () => {
    state.meStatus = 401;
    renderShell();
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent('/harness')}`
      );
    });
    // the shell never renders for an unauthenticated user
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('the hub unreachable (health probe fails) → the error card + Retry, no redirect', async () => {
    state.meStatus = 401;
    state.healthStatus = 503;
    renderShell();
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    });
    expect(gotoMock).not.toHaveBeenCalled();
  });

  it('Retry re-runs the boot (a recovered hub authenticates and renders the shell)', async () => {
    state.meStatus = 401;
    state.healthStatus = 503;
    renderShell();
    await screen.findByRole('button', { name: 'Retry' });
    state.healthStatus = 200;
    state.meStatus = 200;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByRole('navigation')).toBeTruthy();
      expect(document.querySelector('.pane-child')).not.toBeNull();
    });
  });
});

describe('the sidebar (desktop ≥768px)', () => {
  it('renders the three nav items with the labels + the user chip', async () => {
    renderShell();
    await waitFor(() => {
      expect(screen.getByRole('link', { name: en['nt.shell.nav.sessions'] })).toBeTruthy();
      expect(screen.getByRole('link', { name: en['nt.shell.nav.agents'] })).toBeTruthy();
      expect(screen.getByRole('link', { name: en['nt.shell.nav.settings'] })).toBeTruthy();
      expect(screen.getByText('octo')).toBeTruthy();
      expect(screen.getByRole('button', { name: en['nt.shell.user.logout'] })).toBeTruthy();
    });
  });

  it('active states: /harness highlights Sessions; /harness/agents highlights Agents', async () => {
    renderShell();
    await waitFor(() => {
      const sessions = screen.getByRole('link', { name: en['nt.shell.nav.sessions'] });
      expect(sessions.getAttribute('aria-current')).toBe('page');
    });
    cleanup();
    chats.set([]);
    pageMock.url = new URL('http://localhost/harness/agents');
    renderShell();
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: en['nt.shell.nav.agents'] }).getAttribute('aria-current')
      ).toBe('page');
      expect(
        screen.getByRole('link', { name: en['nt.shell.nav.sessions'] }).getAttribute('aria-current')
      ).toBeNull();
    });
  });

  it('/harness/token highlights Settings (the deep link)', async () => {
    pageMock.url = new URL('http://localhost/harness/token');
    renderShell();
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: en['nt.shell.nav.settings'] }).getAttribute('aria-current')
      ).toBe('page');
    });
  });

  it('empty states: no agent → "No agent yet"; agent without sessions → "No sessions yet"', async () => {
    state.me.agents = [];
    renderShell();
    await waitFor(() => {
      expect(screen.getByText(en['nt.shell.sessions.empty.noagent'])).toBeTruthy();
    });
  });

  it('agent without sessions → "No sessions yet"', async () => {
    renderShell();
    await waitFor(() => {
      expect(screen.getByText(en['nt.shell.sessions.empty.nochat'])).toBeTruthy();
    });
  });
});

describe('the saved-sessions list (agent token, agent surface)', () => {
  beforeEach(() => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    state.chats = [
      { id: 'c2', title: 'Older', last_message: 'older last', created_at: '2026-12-01T09:00:00Z', updated_at: '2026-12-01T09:00:00Z' },
      { id: 'c1', title: 'First', last_message: 'first last', created_at: '2026-12-02T12:00:00Z', updated_at: '2026-12-02T12:00:00Z' }
    ];
  });

  it('loads the list with the stored a2h_ token and shows newest first', async () => {
    renderShell();
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'GET' && c.path === '/api/agents/a1/chats')).toBe(true);
      const rows = document.querySelectorAll('.list .row');
      expect(rows).toHaveLength(2);
      expect(rows[0]?.textContent).toContain('First');
      expect(rows[1]?.textContent).toContain('Older');
      expect(rows[0]?.textContent).toContain('first last');
    });
  });

  it('the active session is highlighted (aria-current) from the ?chat= param', async () => {
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    renderShell();
    await waitFor(() => {
      expect(document.querySelector('.list .item.active')?.textContent).toContain('First');
      const activeRow = document.querySelector('.list .row[aria-current="true"]');
      expect(activeRow?.textContent).toContain('First');
    });
  });

  it('hover delete → confirm dialog → DELETE → navigation (delete-active fallback)', async () => {
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    renderShell();
    await waitFor(() => {
      expect(document.querySelector('.list .item.active')).not.toBeNull();
    });
    const deleteBtn = screen.getByRole('button', {
      name: en['nt.shell.sessions.delete'].replace('{title}', 'First')
    });
    fireEvent.click(deleteBtn);
    await tick();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: en['nt.chat.delete.confirm.confirm'] }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/agents/a1/chats/c1')).toBe(
        true
      );
    });
    // the active session died → back to /harness (next-newest auto-selects)
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness', { replaceState: true });
    });
  });

  it('clicking a session row navigates to /harness?chat=<id> (replaceState)', async () => {
    renderShell();
    await waitFor(() => {
      expect(document.querySelectorAll('.list .row').length).toBe(2);
    });
    fireEvent.click(document.querySelectorAll('.list .row')[1]!);
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness?chat=c2', { replaceState: true });
    });
  });
});

describe('the user chip logout', () => {
  it('POST /api/auth/logout + clears notext.session + notext.activeAgent → /login', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    renderShell();
    await waitFor(() => {
      expect(screen.getByText('octo')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: en['nt.shell.user.logout'] }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/auth/logout')).toBe(true);
      expect(get(activeAgent)).toBeNull();
      expect(gotoMock).toHaveBeenCalledWith('/login');
    });
    await tick();
    expect(localStorage.getItem('notext.session')).toBeNull();
    expect(localStorage.getItem('notext.activeAgent')).toBeNull();
  });
});

/* --- mobile invariants (DESIGN §3.2) ------------------------------------ */

describe('mobile invariants', () => {
  it('the sidebar collapses to a 64px icon rail below 768px (labels + list hidden, avatar → Settings)', () => {
    expect(SIDEBAR_SRC).toMatch(/max-width:\s*767px/);
    expect(SIDEBAR_SRC).toMatch(/width:\s*64px/);
    expect(SIDEBAR_SRC).toMatch(/\.rail-avatar/); // the avatar-only bottom (taps → Settings)
    expect(SIDEBAR_SRC).toMatch(/\.sessions-area,\s*\n\s*\.chip-slot\s*\{\s*\n\s*display:\s*none/);
  });

  it('the mobile chip row exists for the Sessions pane (rendered inside the page, mobile-only)', async () => {
    const onselect = vi.fn();
    render(SessionChipRow, {
      props: {
        chats: [{ id: 'c1', title: 'First', created_at: '', updated_at: '' }],
        activeChatId: 'c1',
        onselect,
        ondelete: vi.fn()
      }
    });
    expect(document.querySelector('.chips .chip.active')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'First' }));
    expect(onselect).toHaveBeenCalledWith('c1');
  });
});

/* --- i18n parity for the new keys is enforced by tests/i18n.test.ts; the
 * --- shell references its keys on both locales' dictionaries verbatim: --- */

describe('shell key spot-checks (both dictionaries)', () => {
  it('nt.shell.* and nt.chat.delete.* exist in EN and RU', () => {
    for (const key of [
      'nt.shell.nav.sessions',
      'nt.shell.sessions.empty.noagent',
      'nt.shell.sessions.delete',
      'nt.shell.user.logout',
      'nt.chat.delete.confirm.title',
      'nt.harness.sessions.error'
    ]) {
      expect((en as Record<string, string>)[key]).toBeTruthy();
      expect((ru as Record<string, string>)[key]).toBeTruthy();
    }
  });
});
