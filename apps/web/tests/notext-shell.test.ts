/**
 * Harness shell tests (TZ §8.2, DESIGN §3; reworked §14.2): the layout's
 * guard (unauthenticated /harness/* → /login?next=…), the nav active
 * states (including /harness/token → Settings), the saved-sessions list
 * (active highlight + hover delete with the confirm dialog +
 * delete-active fallback), the user-chip logout (clears the session
 * store + notext.session + notext.activeAgent → /login), the
 * collapsible drawer (open/close controls + tooltips + keyboard +
 * persistence), the mobile off-canvas drawer with the desktop UserChip
 * inside the panel (§18.4b), and the §14.2.1 content margins. The
 * notext transport is a controllable fake client.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, fireEvent, within } from '@testing-library/svelte';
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
    tasks: [] as Array<{ id: string; contextId: string; skillId?: string; status: { state: string; timestamp: string } }>,
    taskHistory: {} as Record<string, Array<{ role: string; parts: Array<{ kind: string; text: string }> }>>,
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
    // the A2A ask surface (2026-12-19): POST /a2a/ada — the JSON-RPC 2.0
    // envelope (tasks/list / tasks/get) drives the saved-dialogue list
    if (path === '/a2a/ada' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        id?: unknown;
        method?: string;
        params?: unknown;
      };
      if (body.method === 'tasks/list') {
        return respond(200, {
          jsonrpc: '2.0',
          id: body.id,
          result: { tasks: state.tasks, nextCursor: null }
        });
      }
      if (body.method === 'tasks/get') {
        const id = (body.params as { id?: string } | undefined)?.id ?? '';
        const task = state.tasks.find((t) => t.id === id);
        if (task === undefined) {
          return respond(200, {
            jsonrpc: '2.0',
            id: body.id,
            error: { code: -32001, message: 'task not found' }
          });
        }
        return respond(200, {
          jsonrpc: '2.0',
          id: body.id,
          result: { ...task, history: state.taskHistory[id] ?? [] }
        });
      }
      return respond(200, {
        jsonrpc: '2.0',
        id: body.id,
        error: { code: -32601, message: `method ${String(body.method)} is not supported` }
      });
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
import { session } from '../src/lib/notext/session';
import {
  sessions,
  sessionsStatus,
  clearSessions
} from '../src/lib/notext/chatState';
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
const LAYOUT_SRC = readFileSync(join(WEB_ROOT, 'src/routes/harness/+layout.svelte'), 'utf8');
const AGENTS_PAGE_SRC = readFileSync(
  join(WEB_ROOT, 'src/routes/profile/agent/+page.svelte'),
  'utf8'
);
const SETTINGS_PAGE_SRC = readFileSync(
  join(WEB_ROOT, 'src/routes/profile/+page.svelte'),
  'utf8'
);
const REGISTER_PAGE_SRC = readFileSync(join(WEB_ROOT, 'src/routes/record/+page.svelte'), 'utf8');
const TOKEN_PAGE_SRC = readFileSync(
  join(WEB_ROOT, 'src/routes/profile/account/tokens/+page.svelte'),
  'utf8'
);
const SESSIONS_PAGE_SRC = readFileSync(join(WEB_ROOT, 'src/routes/harness/+page.svelte'), 'utf8');
const DOCK_FILE = join(WEB_ROOT, 'src/lib/components/notext/shell/UserDock.svelte');

/** Forces the layout's breakpoint decision (§14.2.2/§14.2.3): desktop by
 * default in this environment (happy-dom, 1024px); `false` simulates a
 * phone viewport. */
function stubViewport(desktop: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: desktop ? query === '(min-width: 768px)' : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn()
  }));
}

const AGENT = { id: 'a1', slug: 'ada', name: 'Ada' };

beforeEach(() => {
  localStorage.clear();
  // §22.11: the intro funnel is DISABLED — the per-user intro flag drives
  // nothing anymore (the layout-boot redirect is REMOVED; the flag stays
  // inert custody for the future rebuild). The shell never reads it; the
  // set below is purely the pre-existing storage hygiene ('u1' is the
  // fixture user id).
  localStorage.setItem('notext.introSeen.u1', '1');
  // task 247 (compliance P0): the entry-consent gate — the shell suites
  // exercise the POST-gate boot flows (auto-demo, the 401 redirect,
  // the health split), so the gate is pre-passed here; the gate itself
  // is tested in notext-consent.test.ts.
  localStorage.setItem(
    'notext.consent',
    JSON.stringify({ policy_version: '1', accepted_at: new Date().toISOString() })
  );
  session.set(null);
  // clearSessions also resets the module's preview cache + the local-hide
  // sets (per-agent module state must not leak between tests)
  clearSessions();
  sessionsStatus.set('idle');
  calls.length = 0;
  state.meStatus = 200;
  state.me = { user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' }, agents: [AGENT] };
  state.tasks = [];
  state.taskHistory = {};
  state.healthStatus = 200;
  pageMock.url = new URL('http://localhost/harness/agents');
  gotoMock.mockClear();
  // the desktop decision is deterministic in this environment (happy-dom
  // reports matches:true for min-width:768px at 1024px — pinned anyway)
  stubViewport(true);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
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
        `/login?next=${encodeURIComponent('/harness/agents')}`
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
  it('NAV REFACTOR (owner directive 2026-12-21): the panel keeps ONE nav item ("New dialogue") — the Agents and Settings items are GONE; the bottom zone is the UserChip with the settings icon-button (→ /profile)', async () => {
    renderShell();
    await waitFor(() => {
      expect(screen.getByRole('link', { name: en['nt.shell.nav.newchat'] })).toBeTruthy();
      // the removed nav items: no links anywhere in the panel
      expect(screen.queryByRole('link', { name: en['nt.shell.nav.agents'] })).toBeNull();
      expect(
        (document.querySelector('aside.sidebar') as HTMLElement).querySelectorAll('a.nav-item')
      ).toHaveLength(1);
      expect(screen.getByText('octo')).toBeTruthy();
      // §18.4b: ONE UserChip in the panel at BOTH breakpoints — the
      // bottom zone renders the same chip everywhere (a single settings
      // icon-button; the Log out button lives in the /profile hub)
      expect(
        within(document.querySelector('aside.sidebar') as HTMLElement).getAllByRole('button', {
          name: en['nt.shell.nav.settings']
        })
      ).toHaveLength(1);
      expect(
        within(document.querySelector('aside.sidebar') as HTMLElement).queryAllByRole('button', {
          name: en['nt.shell.user.logout']
        })
      ).toHaveLength(0);
      expect(
        document.querySelectorAll('aside.sidebar .user-block, aside.sidebar .chip-slot')
      ).toHaveLength(0);
    });
  });

  it('active states: the "New dialogue" item highlights ONLY on /harness; /harness/agents (the legacy redirect stub) and /profile highlight nothing', async () => {
    // the template route renders no shell at all
    pageMock.url = new URL('http://localhost/harness/agents');
    renderShell();
    await waitFor(() => {
      expect(
        screen.getByRole('link', { name: en['nt.shell.nav.newchat'] }).getAttribute('aria-current')
      ).toBeNull();
    });
    // the management surface moved into /profile: the shell runs BARE
    // there (owner directive 2026-12-24 — no left panel, no nav at all)
    cleanup();
    sessions.set([]);
    pageMock.url = new URL('http://localhost/profile');
    renderShell();
    await waitFor(() => {
      expect(screen.queryByRole('navigation')).toBeNull();
      expect(document.getElementById('nt-sidebar')).toBeNull();
    });
    // the template route /harness renders NO shell (the page is self-booting)
    cleanup();
    sessions.set([]);
    pageMock.url = new URL('http://localhost/harness');
    renderShell();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('NAV REFACTOR: the Settings/Token deep links are legacy (redirect stubs) — no nav item ever highlights on them', async () => {
    pageMock.url = new URL('http://localhost/harness/token');
    renderShell();
    await waitFor(() => {
      const items = document.querySelectorAll('aside.sidebar a.nav-item');
      expect(items).toHaveLength(1);
      expect(items[0]?.getAttribute('aria-current')).toBeNull();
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

  it('§14.4.4 + §17.2b: pressing the "New chat" item NEVER creates a session — it is a plain navigate-to-/harness link (renamed only, the design verdict kept)', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    state.tasks = [
      { id: 't1', contextId: 'c1', skillId: 'ask', status: { state: 'completed', timestamp: '2026-12-02T12:00:00Z' } }
    ];
    state.taskHistory = {
      t1: [{ role: 'user', parts: [{ kind: 'text', text: 'First' }] }]
    };
    renderShell();
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/a2a/ada')).toBe(true);
    });
    const sessions = screen.getByRole('link', { name: en['nt.shell.nav.newchat'] });
    expect(sessions.getAttribute('href')).toBe('/harness'); // navigation, not creation
    const postsBefore = calls.filter((c) => c.method === 'POST').length;
    fireEvent.click(sessions);
    await tick();
    // no extra POST /a2a/ada (no message/send — the item only navigates)
    expect(calls.filter((c) => c.method === 'POST').length).toBe(postsBefore);
    expect(gotoMock).not.toHaveBeenCalled();
  });
});

describe('the saved-sessions list (agent token, agent surface)', () => {
  beforeEach(() => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    // A2A: the dialogue list = tasks/list grouped by contextId; the
    // newest task of each context carries the title (the user question)
    // + the preview (the agent reply) via tasks/get (historyLength 2).
    state.tasks = [
      { id: 't1', contextId: 'c1', skillId: 'ask', status: { state: 'completed', timestamp: '2026-12-02T12:00:00Z' } },
      { id: 't2', contextId: 'c2', skillId: 'ask', status: { state: 'completed', timestamp: '2026-12-01T09:00:00Z' } }
    ];
    state.taskHistory = {
      t1: [
        { role: 'user', parts: [{ kind: 'text', text: 'First' }] },
        { role: 'agent', parts: [{ kind: 'text', text: 'first last' }] }
      ],
      t2: [
        { role: 'user', parts: [{ kind: 'text', text: 'Older' }] },
        { role: 'agent', parts: [{ kind: 'text', text: 'older last' }] }
      ]
    };
  });

  it('loads the list with the stored a2h_ token (A2A tasks/list + tasks/get) and shows newest first', async () => {
    renderShell();
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/a2a/ada')).toBe(true);
      const rows = document.querySelectorAll('.list .row');
      expect(rows).toHaveLength(2);
      expect(rows[0]?.textContent).toContain('First');
      expect(rows[1]?.textContent).toContain('Older');
      expect(rows[0]?.textContent).toContain('first last');
    });
  });

  it('the phantom-dialogue guard (2026-12-19 owner bug): tasks/list rows of OTHER skills (about/get_bonds/get_contacts from the A2A machine traffic, contact_agent conversations) never surface as dialogues — the list groups ask-skill tasks only', async () => {
    state.tasks = [
      ...state.tasks,
      // an inbound skill call from another agent on a FRESH context
      { id: 't3', contextId: 'cx-machine-1', skillId: 'about', status: { state: 'completed', timestamp: '2026-12-02T13:00:00Z' } },
      // an agent-to-agent contact_agent conversation context
      { id: 't4', contextId: 'cx-machine-2', skillId: 'contact_agent', status: { state: 'completed', timestamp: '2026-12-02T14:00:00Z' } },
      // a mirrored skill task SHARING an ask context (provenance record)
      { id: 't5', contextId: 'c1', skillId: 'get_contacts', status: { state: 'completed', timestamp: '2026-12-02T15:00:00Z' } }
    ];
    renderShell();
    await waitFor(() => {
      const rows = document.querySelectorAll('.list .row');
      // exactly the two ask dialogues — the machine contexts are gone,
      // and the mirrored row did not duplicate the c1 dialogue
      expect(rows).toHaveLength(2);
      expect(rows[0]?.textContent).toContain('First');
      expect(rows[1]?.textContent).toContain('Older');
    });
  });

  it('the active session is highlighted (aria-current) from the ?chat= param', async () => {
    pageMock.url = new URL('http://localhost/harness/agents?chat=c1');
    renderShell();
    await waitFor(() => {
      expect(document.querySelector('.list .item.active')?.textContent).toContain('First');
      const activeRow = document.querySelector('.list .row[aria-current="true"]');
      expect(activeRow?.textContent).toContain('First');
    });
  });

  it('hover delete → confirm dialog → DELETE → navigation (delete-active fallback)', async () => {
    pageMock.url = new URL('http://localhost/harness/agents?chat=c1');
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
    // A2A: tasks are archived — no DELETE surface. The dialogue is hidden
    // LOCALLY (no server call; the row disappears from the list).
    await waitFor(() => {
      expect(document.querySelectorAll('.list .row').length).toBe(1);
    });
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    // the active dialogue died → back to /harness (next-newest auto-selects)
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

describe('the user chip settings icon-button (NAV REFACTOR, owner directive 2026-12-21)', () => {
  it('the bottom-zone button is the settings gear — click navigates to /profile; NO logout happens (the Log out button lives in the hub\'s session-exit block)', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    renderShell();
    await waitFor(() => {
      expect(screen.getByText('octo')).toBeTruthy();
    });
    const chipZone = document.querySelector('aside.sidebar .bottom') as HTMLElement;
    fireEvent.click(
      within(chipZone).getAllByRole('button', { name: en['nt.shell.nav.settings'] })[0]!
    );
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/profile');
    });
    await tick();
    // no logout ran — the session and the custody stay intact
    expect(calls.some((c) => c.method === 'POST' && c.path === '/api/auth/logout')).toBe(false);
    expect(get(activeAgent)).toBe('a1');
  });
});

/* --- §14.2: the collapsible drawer + the mobile off-canvas drawer ------- */

describe('the collapsible drawer (desktop ≥768px, §14.2.2)', () => {
  /** The panel's close arrow — scoped to the aside (the mobile scrim
   * carries the same label; it is a separate control). */
  function panelScope(): HTMLElement {
    return document.getElementById('nt-sidebar') as HTMLElement;
  }

  it('starts OPEN on desktop with no stored preference; the open toggle is absent while the panel is open', async () => {
    renderShell();
    await waitFor(() => {
      expect(document.getElementById('nt-sidebar')).not.toBeNull();
      expect(document.querySelector('.pane-toggle')).toBeNull();
      expect(within(panelScope()).getByRole('button', { name: en['nt.shell.drawer.close'] })).toBeTruthy();
    });
  });

  it('the panel header row hosts the close arrow with the pinned a11y attributes (title + aria-label + aria-controls/expanded)', async () => {
    renderShell();
    await waitFor(() => {
      const close = within(panelScope()).getByRole('button', {
        name: en['nt.shell.drawer.close']
      }) as HTMLButtonElement;
      expect(close.id).toBe('nt-sidebar-close');
      expect(close.getAttribute('title')).toBe(en['nt.shell.drawer.close']);
      expect(close.getAttribute('aria-controls')).toBe('nt-sidebar');
      expect(close.getAttribute('aria-expanded')).toBe('true');
    });
  });

  it('the close arrow slides the panel closed: shell gains sidebar-closed, the panel turns inert, focus returns to the open toggle, "closed" persists', async () => {
    renderShell();
    await waitFor(() => {
      expect(
        within(panelScope()).getByRole('button', { name: en['nt.shell.drawer.close'] })
      ).toBeTruthy();
    });
    fireEvent.click(
      within(panelScope()).getByRole('button', { name: en['nt.shell.drawer.close'] })
    );
    await waitFor(() => {
      const panel = document.getElementById('nt-sidebar') as HTMLElement;
      expect(panel.classList.contains('closed')).toBe(true);
      expect(panel.hasAttribute('inert')).toBe(true);
      expect(document.querySelector('.shell.sidebar-closed')).not.toBeNull();
      const toggle = document.querySelector('.pane-toggle') as HTMLButtonElement;
      expect(toggle).not.toBeNull();
      expect(document.activeElement).toBe(toggle);
    });
    expect(localStorage.getItem('notext.sidebar')).toBe('closed');
  });

  it('the open toggle carries the pinned a11y attributes and slides the panel open: inert drops, focus moves to the close button, "open" persists', async () => {
    localStorage.setItem('notext.sidebar', 'closed');
    renderShell();
    const toggle = (await screen.findByRole('button', {
      name: en['nt.shell.drawer.open']
    })) as HTMLButtonElement;
    expect(toggle.getAttribute('title')).toBe(en['nt.shell.drawer.open']);
    expect(toggle.getAttribute('aria-controls')).toBe('nt-sidebar');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    await waitFor(() => {
      const panel = document.getElementById('nt-sidebar') as HTMLElement;
      expect(panel.classList.contains('open')).toBe(true);
      expect(panel.hasAttribute('inert')).toBe(false);
      expect(document.activeElement).toBe(document.getElementById('nt-sidebar-close'));
      expect(document.querySelector('.pane-toggle')).toBeNull();
    });
    expect(localStorage.getItem('notext.sidebar')).toBe('open');
  });

  it('a persisted "closed" preference starts the drawer closed on desktop; absent key defaults to open (§14.8 item 6)', async () => {
    localStorage.setItem('notext.sidebar', 'closed');
    renderShell();
    await waitFor(() => {
      expect(document.getElementById('nt-sidebar')?.hasAttribute('inert')).toBe(true);
    });
    cleanup();
    localStorage.removeItem('notext.sidebar');
    renderShell();
    await waitFor(() => {
      expect(document.getElementById('nt-sidebar')?.hasAttribute('inert')).toBe(false);
    });
  });

  it('Esc closes the panel while focus is inside it and returns focus to the open toggle', async () => {
    renderShell();
    await waitFor(() => {
      expect(
        within(panelScope()).getByRole('button', { name: en['nt.shell.drawer.close'] })
      ).toBeTruthy();
    });
    within(panelScope()).getByRole('button', { name: en['nt.shell.drawer.close'] }).focus();
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(document.getElementById('nt-sidebar')?.hasAttribute('inert')).toBe(true);
      expect(document.activeElement).toBe(document.querySelector('.pane-toggle'));
    });
  });

  it('Esc does NOT close the panel when focus is elsewhere on the page (desktop pin: focus must be inside the panel)', async () => {
    renderShell();
    await waitFor(() => {
      expect(within(panelScope()).getByRole('button', { name: en['nt.shell.drawer.close'] })).toBeTruthy();
    });
    fireEvent.keyDown(window, { key: 'Escape' });
    await tick();
    expect(document.getElementById('nt-sidebar')?.hasAttribute('inert')).toBe(false);
  });

  it('the slide is pinned in source: margin-left −240px + visibility hidden, 200ms ease-out, instant under reduced motion', () => {
    expect(SIDEBAR_SRC).toMatch(/\.sidebar\.closed\s*\{\s*\n\s*margin-left:\s*-240px;\s*\n\s*visibility:\s*hidden;/);
    expect(SIDEBAR_SRC).toMatch(/margin-left 200ms ease-out/);
    expect(SIDEBAR_SRC).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\n\s*\.sidebar,\s*\n\s*\.sidebar\.open\s*\{\s*\n\s*transition:\s*none;/
    );
  });

  it('the pane hosts the absolute open toggle (top-left corner, above page content below modals)', () => {
    expect(LAYOUT_SRC).toMatch(
      /\.pane-toggle\s*\{\s*\n\s*position:\s*absolute;\s*\n\s*top:\s*var\(--nt-space-3\);\s*\n\s*left:\s*var\(--nt-space-3\);\s*\n\s*z-index:\s*20;/
    );
    expect(LAYOUT_SRC).toMatch(/\{#if !isBare && !sidebarOpen\}/);
  });
});

describe('the mobile off-canvas drawer (<768px, §14.2.3 + §14.2.4)', () => {
  function renderMobile(): void {
    stubViewport(false);
    renderShell();
  }

  it('the drawer ALWAYS starts closed on mobile — the stored desktop preference is ignored, never written', async () => {
    localStorage.setItem('notext.sidebar', 'open');
    renderMobile();
    await waitFor(() => {
      const panel = document.getElementById('nt-sidebar') as HTMLElement;
      expect(panel.classList.contains('closed')).toBe(true);
      expect(panel.hasAttribute('inert')).toBe(true);
    });
    // opening on mobile writes nothing (desktop-only persistence)
    fireEvent.click(screen.getByRole('button', { name: en['nt.shell.drawer.open'] }));
    await waitFor(() => {
      expect(document.getElementById('nt-sidebar')?.classList.contains('open')).toBe(true);
    });
    expect(localStorage.getItem('notext.sidebar')).toBe('open'); // untouched value
  });

  it('the drawer geometry is pinned in source: fixed off-canvas panel, width min(280px, 84vw), z-index 40 over the scrim', () => {
    expect(SIDEBAR_SRC).toMatch(
      /@media\s*\(max-width:\s*767px\)\s*\{\s*\n\s*\.sidebar\s*\{[\s\S]*?position:\s*fixed;\s*\n\s*left:\s*0;\s*\n\s*top:\s*0;\s*\n\s*bottom:\s*0;\s*\n\s*width:\s*min\(280px,\s*84vw\);[\s\S]*?transform:\s*translateX\(-100%\);/
    );
    expect(SIDEBAR_SRC).toMatch(/z-index:\s*40;/);
    // the §3.2 64px icon rail is SUPERSEDED — no rail remnants
    expect(SIDEBAR_SRC).not.toMatch(/width:\s*64px/);
    expect(LAYOUT_SRC).toMatch(/\.scrim\s*\{[\s\S]*?position:\s*fixed;\s*\n\s*inset:\s*0;[\s\S]*?rgba\(0,\s*0,\s*0,\s*0\.5\);[\s\S]*?z-index:\s*30;/);
  });

  it('the full panel content renders on mobile: nav WITH labels, divider, sessions list, close button', async () => {
    renderMobile();
    await waitFor(() => {
      expect(screen.getByRole('link', { name: en['nt.shell.nav.newchat'] })).toBeTruthy();
      expect(screen.getByRole('button', { name: en['nt.shell.drawer.close'] })).toBeTruthy();
    });
    // the label-hiding rule of the rail is gone
    expect(SIDEBAR_SRC).not.toMatch(/\.label\s*\{\s*\n\s*display:\s*none/);
  });

  it('scrim click closes the mobile drawer', async () => {
    renderMobile();
    fireEvent.click(await screen.findByRole('button', { name: en['nt.shell.drawer.open'] }));
    await waitFor(() => {
      expect(document.getElementById('nt-sidebar')?.classList.contains('open')).toBe(true);
    });
    fireEvent.click(document.querySelector('.scrim') as HTMLElement);
    await waitFor(() => {
      expect(document.getElementById('nt-sidebar')?.classList.contains('closed')).toBe(true);
      // closing returns focus to the open toggle (§14.2.3)
      expect(document.activeElement).toBe(document.querySelector('.pane-toggle'));
    });
  });

  it('focus is trapped inside the panel while the mobile drawer is open (shift-Tab on the first focusable wraps to the last)', async () => {
    renderMobile();
    fireEvent.click(await screen.findByRole('button', { name: en['nt.shell.drawer.open'] }));
    await waitFor(() => {
      expect(document.activeElement).toBe(document.getElementById('nt-sidebar-close'));
    });
    const panel = document.getElementById('nt-sidebar') as HTMLElement;
    const focusables = panel.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled])'
    );
    const last = focusables[focusables.length - 1]!;
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('§18.4b the drawer bottom zone is the EXACT desktop UserChip at BOTH breakpoints: 24px avatar + the login nickname + the 28px ghost settings gear — same component, no separate mobile block', async () => {
    renderMobile();
    await waitFor(() => {
      expect(document.querySelector('aside.sidebar .chip')).not.toBeNull();
    });
    // the chip structure: the nickname IS user.login, the settings gear
    // sits at the chip's right end (the desktop UserChip markup, unmodified)
    const chip = document.querySelector('aside.sidebar .chip') as HTMLElement;
    expect(chip.querySelector('.login')?.textContent).toBe('octo');
    expect(within(chip).getByRole('button', { name: en['nt.shell.nav.settings'] })).toBeTruthy();
    // the pass-4 §16.2 icon-only block and its breakpoint toggles are
    // DELETED — no residue in markup or styles (the same `UserChip`
    // component renders at both breakpoints; the 2026-12-15 demo
    // branch renders the chip under `{:else if user !== null}` after
    // the demo Log in link)
    expect(SIDEBAR_SRC).toMatch(/\{:else if user !== null\}\s*\n\s*<UserChip \{user\} \{onsettings\} \/>/);
    expect(SIDEBAR_SRC).not.toMatch(/user-block|chip-slot|block-avatar|block-logout/);
  });

  it('the drawer UserChip reuses the SAME settings flow (→ /profile, no logout)', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    renderMobile();
    await waitFor(() => {
      expect(document.querySelector('aside.sidebar .chip')).not.toBeNull();
    });
    const chipZone = document.querySelector('aside.sidebar .bottom') as HTMLElement;
    fireEvent.click(within(chipZone).getByRole('button', { name: en['nt.shell.nav.settings'] }));
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/profile');
    });
    expect(calls.some((c) => c.method === 'POST' && c.path === '/api/auth/logout')).toBe(false);
  });

  it('the mobile drawer does not reflow the content: the pane stays in place (fixed drawer + in-flow margins)', () => {
    // the drawer is position: fixed (overlays) — the pane keeps its own
    // layout; no margin/shift rules tied to the open state on mobile
    expect(SIDEBAR_SRC).toMatch(/position:\s*fixed;/);
    expect(LAYOUT_SRC).not.toMatch(/\.pane\s*\{[^}]*margin-left/);
  });

});

/* --- §14.2.5: UserDock dissolved; the pass-1 pins rewritten ------------- */

describe('UserDock dissolved (§14.2.5)', () => {
  it('the UserDock component is DELETED — the file is gone and the layout stops rendering it', () => {
    expect(() => readFileSync(DOCK_FILE, 'utf8')).toThrow();
    expect(LAYOUT_SRC).not.toMatch(/UserDock/);
  });

  it('the §13.3.3 dock-clearance paddings are RETIRED — no 96px guard remains in the harness', () => {
    for (const src of [
      AGENTS_PAGE_SRC,
      SETTINGS_PAGE_SRC,
      REGISTER_PAGE_SRC,
      TOKEN_PAGE_SRC,
      SESSIONS_PAGE_SRC
    ]) {
      expect(src).not.toMatch(/96px/);
    }
    expect(LAYOUT_SRC).not.toMatch(/96px/);
  });
});

/* --- §14.2.1: the content margins (right = left, top + bottom) ---------- */

describe('global layout (§13.3.1 pane scroll + §14.2.1 margins)', () => {
  it('the pane is the scroll container — the desktop panel is in-flow (240px / 100dvh / flex:none), the pane never scrolls it away', () => {
    expect(LAYOUT_SRC).toMatch(
      /\.pane\s*\{[^}]*overflow-y:\s*auto;[\s\S]*?\}/
    );
    expect(SIDEBAR_SRC).toMatch(/width:\s*240px;\s*\n\s*flex:\s*none;\s*\n\s*height:\s*100%/);
  });

  /** The kit source — every /profile/* sub-page composes its shell
   * through it (the 2026-12-24 bento restyle). */
  const BENTO_PAGE_SRC = readFileSync(
    join(WEB_ROOT, 'src/lib/components/notext/profile/BentoPage.svelte'),
    'utf8'
  );

  it.each([
    ['Profile hub', SETTINGS_PAGE_SRC],
    ['the BentoPage kit (the /profile/* sub-pages)', BENTO_PAGE_SRC]
  ])('the %s content column carries 16px all round below 768px (§14.2.1)', (_name, src) => {
    expect(src).toMatch(/\.page\s*\{\s*\n\s*padding:\s*var\(--nt-space-4\);/);
  });

  it.each([
    ['Profile hub', SETTINGS_PAGE_SRC],
    ['the BentoPage kit (the /profile/* sub-pages)', BENTO_PAGE_SRC]
  ])('the %s gains the 64px left AND right + 32px top and bottom margins at ≥768px (§14.8 item 4)', (_name, src) => {
    expect(src).toMatch(
      /@media\s*\(min-width:\s*768px\)\s*\{\s*\.page\s*\{\s*\n\s*padding:\s*var\(--nt-space-6\)\s*var\(--nt-space-8\);/
    );
  });

  it('the BentoPage kit header keeps the muted subtitle slot (the reference header of the data page)', () => {
    expect(BENTO_PAGE_SRC).toMatch(/class="head-sub"/);
    expect(BENTO_PAGE_SRC).toMatch(/color:\s*var\(--nt-profile-muted\)/);
  });

  it('the Profile hub title keeps the 32px gap below the header row (§13.3.2, on top of the §14.2.1 margins) — the gap rides the ROW margin so the title centers against the back button (owner bug-example-17)', () => {
    expect(SETTINGS_PAGE_SRC).toMatch(/\.head-row\s*\{[^}]*margin:\s*0 0 var\(--nt-space-6\);/);
    expect(SETTINGS_PAGE_SRC).toMatch(/\.page-title\s*\{[^}]*margin:\s*0;/);
  });

  it('the Sessions chat view keeps its internal padding scheme and gains NO content-column margins (§14.2.1)', () => {
    // the pane itself is never padded — the only padding-left in the
    // layout is the §14.2.2 closed-panel clearance for the chat header
    expect(LAYOUT_SRC).not.toMatch(/\.pane\s*\{[^}]*padding/);
    expect(SESSIONS_PAGE_SRC).not.toMatch(/page-title/);
    expect(SESSIONS_PAGE_SRC).not.toMatch(/padding:\s*var\(--nt-space-6\)\s*var\(--nt-space-8\)/);
    expect(SESSIONS_PAGE_SRC).not.toMatch(/padding-left:\s*var\(--nt-space-8\)/);
  });

  it('the closed-panel clearance is pinned: the chat header, the mobile chip row AND the content pages\' title rows shift right of the toggle ONLY while the panel is closed (§14.2.2 + §18.4)', () => {
    expect(LAYOUT_SRC).toMatch(
      /\.shell\.sidebar-closed :global\(\.dialog \.header\),\s*\n\s*\.shell\.sidebar-closed :global\(\.dialog \.chips\),\s*\n\s*\.shell\.sidebar-closed :global\(\.page \.page-title\)\s*\{\s*\n\s*padding-left:\s*calc\(var\(--nt-space-4\)\s*\+\s*40px\);/
    );
    // the title-row clearance exists ONLY in that conditional group —
    // no open-state/unconditional reservation for it anywhere
    expect(LAYOUT_SRC.match(/:global\(\.page \.page-title\)/g)).toHaveLength(1);
  });

  it('§18.4 the profile pages ride the shell clearance ONLY where the toggle exists: the hub keeps the bare h1.page-title; the sub-pages render the BentoPage kit header (the /profile tree runs the shell BARE — no toggle, no clearance needed)', () => {
    // the hub keeps the bare h1.page-title
    expect(SETTINGS_PAGE_SRC).toMatch(/<h1 class="page-title">/);
    // the sub-pages render the kit's rounded-square back button + title
    for (const src of [AGENTS_PAGE_SRC, TOKEN_PAGE_SRC]) {
      expect(src).toMatch(/<BentoPage/);
      // the pages add NO own toggle-slot reservation — the /profile tree
      // is BARE (no toggle exists there at all)
      expect(src).not.toMatch(/padding-left:\s*calc/);
    }
    // the kit header: the back square + the title (the reference header)
    expect(BENTO_PAGE_SRC).toMatch(/class="back"/);
    expect(BENTO_PAGE_SRC).toMatch(/<h1 class="page-title">\{title\}<\/h1>/);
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
      'nt.shell.drawer.open',
      'nt.shell.drawer.close',
      'nt.chat.delete.confirm.title',
      'nt.harness.sessions.error'
    ]) {
      expect((en as Record<string, string>)[key]).toBeTruthy();
      expect((ru as Record<string, string>)[key]).toBeTruthy();
    }
  });

  it('the §14.5 drawer keys carry the verbatim owner copy (EN "Open panel"/"Close panel", RU «Открыть панель»/«Закрыть панель»)', () => {
    expect(en['nt.shell.drawer.open']).toBe('Open panel');
    expect(ru['nt.shell.drawer.open']).toBe('Открыть панель');
    expect(en['nt.shell.drawer.close']).toBe('Close panel');
    expect(ru['nt.shell.drawer.close']).toBe('Закрыть панель');
  });
});

/* --- §17.2 (Concept §16.2): the panel user-row + the New chat rename ---- */

describe('§17.2: the panel nav item is "New chat" (UI16-02)', () => {
  it('the sidebar labels its first nav item from the NEW key nt.shell.nav.newchat — both breakpoints share one component, so the rename applies at both', () => {
    expect(SIDEBAR_SRC).toMatch(/label:\s*translate\(\$locale,\s*'nt\.shell\.nav\.newchat'\)/);
  });

  it('the NEW key exists in BOTH dictionaries with the A2A-era copy (EN "New dialogue" / RU "Новый диалог" — not a mirror)', () => {
    expect(en['nt.shell.nav.newchat']).toBe('New dialogue');
    expect(ru['nt.shell.nav.newchat']).toBe('Новый диалог');
    expect(ru['nt.shell.nav.newchat']).not.toBe(en['nt.shell.nav.newchat']);
  });

  it('NO key collision: nt.shell.nav.sessions is RE-VALUED to the ask-dialogue wording (2026-12-19) and keeps its /harness document-title consumer; the sidebar consumes nt.shell.nav.newchat', () => {
    expect(en['nt.shell.nav.sessions']).toBe('Ask dialogues');
    expect(ru['nt.shell.nav.sessions']).toBe('Ask-диалоги');
    // the document-title consumer survives untouched (LAYOUT_SRC +layout.svelte)
    expect(LAYOUT_SRC).toMatch(/translate\(\$locale,\s*'nt\.shell\.nav\.sessions'\)/);
    // the sidebar consumes the new-chat key — the re-valued key has exactly
    // ONE remaining consumer (the title), so a rename can never corrupt it
    expect(SIDEBAR_SRC).not.toMatch(/'nt\.shell\.nav\.sessions'/);
  });

  it('the lower list label is nt.shell.sessions.label — RE-VALUED to the requests wording (2026-12-24: ASK-Диалоги → Запросы), still rendered in the panel', async () => {
    expect(en['nt.shell.sessions.label']).toBe('Requests');
    expect(ru['nt.shell.sessions.label']).toBe('Запросы');
    expect(SIDEBAR_SRC).toMatch(/'nt\.shell\.sessions\.label'/);
    renderShell();
    await waitFor(() => {
      // the panel's area-label reads the EN list label (locale pinned)
      expect(document.querySelector('aside.sidebar .area-label')?.textContent).toBe(
        en['nt.shell.sessions.label']
      );
    });
  });

  it('the rename is behavior-neutral: the item stays the plain <a href="/harness"> with the aria-current mechanics (§17.2b pin, verified above)', () => {
    expect(SIDEBAR_SRC).toMatch(/\{\s*href:\s*sessionsHref,\s*label:\s*translate\(\$locale,\s*'nt\.shell\.nav\.newchat'\),\s*icon:\s*'sessions'\s*\}/);
  });

  it('the nav labels are LOCALE-REACTIVE — the items are a $derived (re-run on every $locale write), never a plain const captured once at mount (the language-switch bug fix: «Новый Чат»/«Агенты»/«Настройки» follow the switch without a reload)', () => {
    // the nav array is declared WITH the $derived rune…
    expect(SIDEBAR_SRC).toMatch(/const nav = \$derived<NavItem\[\]>\(\[/);
    // …and NO plain-const capture of the translated labels remains
    expect(SIDEBAR_SRC).not.toMatch(/const nav:\s*NavItem\[\]\s*=\s*\[/);
    // every other label in the shell is $derived too (the sweep)
    for (const key of [
      'nt.shell.aria',
      'nt.shell.sessions.label',
      'nt.shell.sessions.empty.noagent',
      'nt.shell.sessions.empty.nochat',
      'nt.harness.sessions.error',
      'nt.shell.drawer.close'
    ]) {
      expect(
        SIDEBAR_SRC.includes(`$derived(translate($locale, '${key}')`)
      ).toBe(true);
    }
  });
});
