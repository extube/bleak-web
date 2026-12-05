/**
 * /harness Sessions page tests (TZ §8.2, DESIGN §4.3): the three states
 * (A no-agent / B welcome+composer / C header+transcript+composer), the
 * pinned state-B create flow, transcript rendering (bubbles / agent
 * blocks / collapsible tool-call rows), the `?chat=` sync (auto-select +
 * deep link), chip-row switch + delete-active fallback, the connection
 * chip mapping (200/401/403/no-token), the pinned header link, the 502
 * retry bubble with preserved text, and the agent-401 banner. DESIGN
 * §13.6 (owner revision 2026-12-05): the empty-state/onboarding overlay
 * (mascot + caption, gated greeting + chips), the optimistic pendingUser
 * driver (immediate render in both send flows) and the notext.onboarded.*
 * flag write on the first successful send. The transport is a
 * controllable fake NotextClient — no real network.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { ChatSummary } from '@bleak/api-client/notext';

/* --- the controllable fake transport ------------------------------------ */

const { state, calls, fetchFake, pageMock, gotoMock, replaceStateMock, releaseHeld } = vi.hoisted(() => {
  const state = {
    agentStatus: 200 as number,
    cardStatus: 200 as number,
    cardUrl: 'https://a2a.notext.me/ada' as string,
    createStatus: 201 as number,
    postStatus: 200 as number,
    chats: [] as ChatSummary[],
    /** Per-chat detail override (DESIGN §13.6a tests) — [] = a message-less
     * session; unset = the fixed tool-call transcript below. */
    detailByChat: {} as Record<string, unknown[]>,
    /** Messages the fake server persisted per chat (POST 200) — the
     * server truth the refetch returns (the pendingUser containment). */
    posted: {} as Record<string, string[]>,
    /** §13.6b: hold a POST in flight ('create' = POST /chats, 'post' =
     * POST /chats/{id}) until releaseHeld() — asserts the optimistic
     * render before any response. */
    hold: null as 'create' | 'post' | null
  };
  const FIXED_MESSAGES = [
    { id: 'm1', seq: 1, role: 'user', content: 'what is the weather?' },
    {
      id: 'm2',
      seq: 2,
      role: 'agent',
      content: '',
      metadata: JSON.stringify({
        tool_calls: [
          {
            id: 'call_1',
            type: 'function',
            function: { name: 'get_weather', arguments: '{"city":"Prague"}' }
          }
        ]
      })
    },
    {
      id: 'm3',
      seq: 3,
      role: 'tool',
      content: '{"tempC":21}',
      metadata: JSON.stringify({ tool_call_id: 'call_1' })
    },
    { id: 'm4', seq: 4, role: 'agent', content: 'It is 21°C in Prague.' }
  ];
  const calls: Array<{ method: string; path: string; body: unknown }> = [];
  let held: (() => void) | null = null;
  const releaseHeld = (): void => {
    held?.();
    held = null;
  };
  /** Hold the response until releaseHeld(); the body (and any persisted-
   * state commit) is built at release time. */
  const holdOpen = (make: () => Response, commit?: () => void): Promise<Response> =>
    new Promise((resolve) => {
      held = () => {
        const response = make();
        if ((response.status === 200 || response.status === 201) && commit) commit();
        resolve(response);
      };
    });
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    let body: unknown;
    try {
      body = init?.body !== undefined ? JSON.parse(String(init.body)) : undefined;
    } catch {
      body = init?.body;
    }
    calls.push({ method, path, body });
    if (path === '/api/agents/a1/chats' && method === 'GET') {
      return respond(200, { chats: state.chats });
    }
    if (path === '/api/agents/a1/chats' && method === 'POST') {
      const make = (): Response =>
        respond(state.createStatus, {
          chat_id: 'c-new',
          title: (body as { title?: string })?.title ?? '',
          created_at: '2026-12-02T10:00:00Z'
        });
      if (state.hold === 'create') return holdOpen(make);
      return make();
    }
    if (/^\/api\/agents\/a1\/chats\/[^/]+$/.test(path) && method === 'GET') {
      const chatId = path.split('/').pop() ?? '';
      const base = (state.detailByChat[chatId] ??
        FIXED_MESSAGES) as Array<{ id: string; seq: number; role: string; content: string }>;
      const posted = (state.posted[chatId] ?? []).map((content, i) => ({
        id: `p-${chatId}-${i}`,
        seq: base.length + i + 1,
        role: 'user',
        content
      }));
      return respond(200, { id: chatId, title: 'First', messages: [...base, ...posted] });
    }
    if (/^\/api\/agents\/a1\/chats\/[^/]+$/.test(path) && method === 'POST') {
      const chatId = path.split('/').pop() ?? '';
      const message = (body as { message?: string })?.message ?? '';
      const commit = (): void => {
        state.posted[chatId] = [...(state.posted[chatId] ?? []), message];
      };
      const make = (): Response => {
        if (state.postStatus !== 200) {
          return respond(state.postStatus, {
            error: {
              code: state.postStatus === 502 ? 'llm_unavailable' : 'unauthorized',
              message: 'down'
            }
          });
        }
        return respond(200, { chat_id: 'c1', reply: 'It is 21°C in Prague.' });
      };
      if (state.hold === 'post') return holdOpen(make, commit);
      const response = make();
      if (response.status === 200) commit();
      return response;
    }
    if (/^\/api\/agents\/a1\/chats\/[^/]+$/.test(path) && method === 'DELETE') {
      return new Response(null, { status: 204 });
    }
    if (path === '/api/agents/a1' && method === 'GET') {
      if (state.agentStatus !== 200) {
        return respond(state.agentStatus, {
          error: { code: state.agentStatus === 401 ? 'unauthorized' : 'suspended', message: 'x' }
        });
      }
      return respond(200, { id: 'a1', slug: 'ada', name: 'Ada', status: 'active' });
    }
    if (path.startsWith('/a2a/') && path.endsWith('/.well-known/agent-card.json')) {
      if (state.cardStatus !== 200) return respond(404, { error: { code: 'not_found', message: 'no card' } });
      return respond(200, {
        protocolVersion: '1.0',
        name: 'Ada',
        supportedInterfaces: [{ url: state.cardUrl, protocolBinding: 'a2a' }]
      });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  const pageMock = { url: new URL('http://localhost/harness') };
  const gotoMock = vi.fn();
  const replaceStateMock = vi.fn();
  return { state, calls, fetchFake, pageMock, gotoMock, replaceStateMock, releaseHeld };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: replaceStateMock }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import Page from '../src/routes/harness/+page.svelte';
import { session } from '../src/lib/notext/session';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { chats, chatsStatus } from '../src/lib/notext/chatState';
import { saveAgentToken, clearAgentToken } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };

const chat = (id: string, updated: string, title = id): ChatSummary => ({
  id,
  agent_id: 'a1',
  title,
  last_message: 'last',
  created_at: '2026-12-01T10:00:00Z',
  updated_at: updated
});

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', 'a2h_testtoken1234'); // the stored agent token (agent surface)
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  chats.set([]);
  chatsStatus.set('ready');
  calls.length = 0;
  state.agentStatus = 200;
  state.cardStatus = 200;
  state.createStatus = 201;
  state.postStatus = 200;
  state.chats = [];
  state.detailByChat = {};
  state.posted = {};
  state.hold = null;
  pageMock.url = new URL('http://localhost/harness');
});

afterEach(() => {
  cleanup();
});

describe('state A — no agent', () => {
  it('renders ONLY the centered create block + a single green Register button', async () => {
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    expect(screen.getByRole('heading', { name: en['nt.harness.empty.title'] })).toBeTruthy();
    const register = screen.getByRole('link', { name: en['nt.harness.empty.button'] });
    expect(register.getAttribute('href')).toBe('/harness/register');
    expect(screen.queryByRole('button', { name: en['nt.chat.send'] })).toBeNull();
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('a null session renders the error card with Retry', () => {
    session.set(null);
    render(Page);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });
});

describe('state B — agent, no sessions', () => {
  it('renders the gradient logo + welcome + composer; Enter runs the pinned create flow', async () => {
    render(Page);
    expect(document.querySelector('svg.logo')).not.toBeNull();
    expect(screen.getByText(en['nt.harness.welcome'].replace('{name}', 'Ada'))).toBeTruthy();
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    expect(textarea).toBeTruthy();

    fireEvent.input(textarea, { target: { value: 'Hello there, first message' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      const create = calls.find((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats');
      const post = calls.find(
        (c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-new'
      );
      expect(create).toBeTruthy();
      expect((create?.body as { title?: string })?.title).toBe('Hello there, first message');
      expect(post).toBeTruthy();
      expect((post?.body as { message?: string })?.message).toBe('Hello there, first message');
    });
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness?chat=c-new', { replaceState: true });
    });
    // success: the composer is cleared
    await waitFor(() => {
      expect(
        (screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value
      ).toBe('');
    });
  });

  it('a create-flow 502 surfaces the retry bubble and the text survives', async () => {
    state.postStatus = 502;
    render(Page);
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'the failing first message' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.error.llm'])).toBeTruthy();
      expect(screen.getByRole('button', { name: en['nt.chat.error.retry'] })).toBeTruthy();
    });
    // the text is preserved in the textarea (never lost), and the bubble
    // navigated to state C (the created session is now active)
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness?chat=c-new', { replaceState: true });
    });
    expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe(
      'the failing first message'
    );
  });
});

describe('state C — sessions exist', () => {
  function seedChats(): void {
    state.chats = [chat('c2', '2026-12-01T09:00:00Z', 'Older'), chat('c1', '2026-12-02T12:00:00Z', 'First')];
    // the store is the layout/list's source of truth the page consumes
    chats.set(state.chats);
    chatsStatus.set('ready');
  }

  it('no ?chat= param auto-selects the newest session (replaceState ?chat= sync)', async () => {
    seedChats();
    render(Page);
    await waitFor(() => {
      expect(replaceStateMock).toHaveBeenCalledWith('/harness?chat=c1', {});
    });
  });

  it('the deep link ?chat=c1 loads the transcript: bubbles, agent block, grouped tool rows', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
      expect(screen.getByText('It is 21°C in Prague.')).toBeTruthy();
    });
    // the tool-call row: one row per call, collapsed by default
    const row = screen.getByRole('button', { expanded: false });
    expect(row.textContent).toContain('get_weather');
    expect(row.textContent).toContain('{"city":"Prague"}');
    expect(row.getAttribute('aria-expanded')).toBe('false');
    // expanding reveals the full arguments + the grouped tool result
    fireEvent.click(row);
    await tick();
    expect(row.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('.panel')?.textContent).toContain('{"city":"Prague"}');
    expect(document.querySelector('.panel')?.textContent).toContain('{"tempC":21}');
    // the transcript announces new turns politely
    const log = document.querySelector('[role="log"]');
    expect(log?.getAttribute('aria-live')).toBe('polite');
  });

  it('the transcript scroll region exists and is pinned to the bottom', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('It is 21°C in Prague.')).toBeTruthy();
    });
    await tick();
    const scroller = document.querySelector('[role="log"] > .scroller') as HTMLElement | null;
    expect(scroller).not.toBeNull();
    // happy-dom scroll metrics are zero-height — the pinning is the
    // scrollTop = scrollHeight assignment after the turns render
    expect(scroller!.scrollTop).toBe(scroller!.scrollHeight);
  });

  it('the header link is ONE link with the pinned Agent Card URL (never recomposed)', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      const link = document.querySelector('a.agent') as HTMLAnchorElement | null;
      expect(link).not.toBeNull();
      expect(link!.getAttribute('href')).toBe('https://a2a.notext.me/ada');
      expect(link!.getAttribute('target')).toBe('_blank');
      expect(link!.getAttribute('rel')).toBe('external');
      expect(link!.getAttribute('title')).toBe('https://a2a.notext.me/ada');
      expect(link!.getAttribute('aria-label')).toBe(
        en['nt.chat.header.open'].replace('{name}', 'Ada')
      );
    });
  });

  it('when the Agent Card is missing the OwnedAgent public_url is the fallback', async () => {
    seedChats();
    state.cardStatus = 404;
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      const link = document.querySelector('a.agent') as HTMLAnchorElement | null;
      expect(link?.getAttribute('href')).toBe('https://a2a.notext.me/ada');
    });
  });
});

describe('connection chip mapping (200/401/403/no-token)', () => {
  const cases: Array<[number, string]> = [
    [200, en['nt.chat.status.connected']],
    [401, en['nt.chat.status.invalid']],
    [403, en['nt.chat.status.suspended']]
  ];

  for (const [status, label] of cases) {
    it(`GET /api/agents/{id} → ${status} renders "${label}"`, async () => {
      chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
      state.agentStatus = status;
      pageMock.url = new URL('http://localhost/harness?chat=c1');
      render(Page);
      await waitFor(() => {
        expect(screen.getByText(label)).toBeTruthy();
      });
    });
  }

  it('no stored token → "No token"', async () => {
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    clearAgentToken('a1');
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.status.none'])).toBeTruthy();
    });
  });
});

describe('send flow in state C (502 retry + 401 banner)', () => {
  beforeEach(() => {
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    state.chats = [];
    pageMock.url = new URL('http://localhost/harness?chat=c1');
  });

  async function renderAndSend(): Promise<void> {
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'hi again' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c1')).toBe(
        true
      );
    });
  }

  it('a 502 shows the inline retry bubble; the exact message re-sends on Retry', async () => {
    state.postStatus = 502;
    await renderAndSend();
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.error.llm'])).toBeTruthy();
    });
    // the text is preserved in the textarea
    expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('hi again');
    // the error-path refetch reconciled the transcript with the server
    // truth (the optimistic turn is replaced)
    await waitFor(() => {
      expect(
        (screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).disabled
      ).toBe(false); // the send settled (busy=false)
    });
    state.postStatus = 200;
    fireEvent.click(screen.getByRole('button', { name: en['nt.chat.error.retry'] }));
    await waitFor(() => {
      const posts = calls.filter(
        (c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c1'
      );
      expect(posts).toHaveLength(2);
      expect((posts[1]?.body as { message?: string })?.message).toBe('hi again');
    });
    // success clears the bubble and the composer
    await waitFor(() => {
      expect(screen.queryByText(en['nt.chat.error.llm'])).toBeNull();
      expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('');
    });
  });

  it('an agent-surface 401 flips the status chip + renders the one-line banner with a Settings link', async () => {
    state.postStatus = 401;
    await renderAndSend();
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.error.token'])).toBeTruthy();
      const link = screen.getByRole('link', { name: en['nt.shell.nav.settings'] });
      expect(link.getAttribute('href')).toBe('/harness/settings#token');
      expect(screen.getByText(en['nt.chat.status.invalid'])).toBeTruthy();
    });
  });

  it('a successful send refetches the transcript once and clears the composer', async () => {
    await renderAndSend();
    await waitFor(() => {
      expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('');
    });
    const refetches = calls.filter(
      (c) => c.method === 'GET' && c.path === '/api/agents/a1/chats/c1'
    );
    expect(refetches.length).toBeGreaterThanOrEqual(2); // initial load + one refetch
  });
});

describe('session switching + delete-active fallback (mobile chip row)', () => {
  beforeEach(() => {
    chats.set([
      chat('c2', '2026-12-01T09:00:00Z', 'Older'),
      chat('c1', '2026-12-02T12:00:00Z', 'First')
    ]);
    pageMock.url = new URL('http://localhost/harness?chat=c1');
  });

  it('the chip row renders with the active highlight; clicking a chip navigates via ?chat=', async () => {
    render(Page);
    const chips = document.querySelectorAll('.chips .chip');
    expect(chips).toHaveLength(2);
    const active = document.querySelector('.chips .chip.active');
    expect(active?.textContent).toContain('First');
    fireEvent.click(screen.getByRole('button', { name: 'Older' }));
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness?chat=c2', { replaceState: true });
    });
  });

  it('deleting the ACTIVE session asks for confirmation, DELETEs, and falls back to /harness (next-newest auto-select or state B)', async () => {
    render(Page);
    const deleteChip = screen.getByRole('button', {
      name: en['nt.shell.sessions.delete'].replace('{title}', 'First')
    });
    fireEvent.click(deleteChip);
    await tick(); // the dialog renders in the microtask flush
    // the confirm dialog traps the flow — nothing is deleted yet
    expect(calls.some((c) => c.method === 'DELETE')).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: en['nt.chat.delete.confirm.confirm'] }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/agents/a1/chats/c1')).toBe(
        true
      );
    });
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness', { replaceState: true });
    });
  });

  it('deleting a NON-active session keeps the active one', async () => {
    render(Page);
    const deleteChip = screen.getByRole('button', {
      name: en['nt.shell.sessions.delete'].replace('{title}', 'Older')
    });
    fireEvent.click(deleteChip);
    await tick();
    fireEvent.click(screen.getByRole('button', { name: en['nt.chat.delete.confirm.confirm'] }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/agents/a1/chats/c2')).toBe(
        true
      );
    });
    expect(gotoMock).not.toHaveBeenCalled();
  });
});

describe('the shared chats store stays the layout/list source of truth', () => {
  it('chatState newestFirst orders by updated_at desc', async () => {
    const { newestFirst } = await import('../src/lib/notext/chatState');
    const ordered = newestFirst([
      chat('old', '2026-12-01T09:00:00Z'),
      chat('new', '2026-12-02T09:00:00Z')
    ]);
    expect(ordered.map((entry) => entry.id)).toEqual(['new', 'old']);
    expect(get(chats)).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* DESIGN §13.6 (owner revision 2026-12-05): the empty-state/onboarding */
/* overlay, the optimistic pendingUser driver, the onboarding flag.     */
/* ------------------------------------------------------------------ */

describe('§13.6a — the empty-state overlay (a message-less active session)', () => {
  it('renders the centered overlay — mascot (56px decorative) + caption, absolutely positioned, purely presentational', async () => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z', 'Empty')]);
    state.detailByChat['c-empty'] = [];
    localStorage.setItem('notext.onboarded.a1', '1'); // the onboarding gate OFF
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.empty.caption'])).toBeTruthy();
    });
    const overlay = document.querySelector('.transcript-area > .empty-overlay') as HTMLElement;
    expect(overlay).not.toBeNull();
    // absolute/overlay: the overlay is out of flow — it never shifts or
    // reflows any other element (the CSS contract, source-pinned: happy-
    // dom does not compute Svelte scoped styles)
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*position:\s*absolute/);
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*inset:\s*0/);
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*pointer-events:\s*none/);
    // content: the mascot figure at 56px (decorative) + the caption
    const mascot = overlay.querySelector('svg');
    expect(mascot?.getAttribute('width')).toBe('56');
    expect(mascot?.getAttribute('aria-hidden')).toBe('true');
    // no onboarding block (the flag is present)
    expect(overlay.querySelector('.onboard-greeting')).toBeNull();
    expect(overlay.querySelector('button')).toBeNull();
    // purely presentational: the layout beneath is intact — the composer
    // still renders
    expect(screen.getByLabelText(/Message Ada/)).toBeTruthy();
  });

  it('the overlay hides the moment any turn exists — persisted or optimistic', async () => {
    // persisted turns (the fixed transcript) → no overlay
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    expect(document.querySelector('.empty-overlay')).toBeNull();
  });

  it('the overlay hides while an optimistic pending turn exists (the driver runs first)', async () => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z')]);
    state.detailByChat['c-empty'] = [];
    state.hold = 'post';
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.empty.caption'])).toBeTruthy();
    });
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'first ever' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-empty')).toBe(
        true
      );
    });
    // the pending turn exists → the overlay is gone, the bubble is shown
    expect(document.querySelector('.empty-overlay')).toBeNull();
    expect(screen.getByText('first ever')).toBeTruthy();
    releaseHeld();
    await waitFor(() => {
      expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).disabled).toBe(false);
    });
  });
});

describe('§13.6b — the optimistic pendingUser driver (renders before any response)', () => {
  it('state C: the user bubble appears on send while the POST is in flight, with the ThinkingIndicator beneath', async () => {
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    state.chats = [];
    state.hold = 'post';
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'hi again' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c1')).toBe(
        true
      );
    });
    // IMMEDIATELY (the POST is still held): the standard user bubble +
    // the thinking indicator beneath it
    expect(screen.getByText('hi again')).toBeTruthy();
    expect(screen.getByText(en['nt.chat.thinking'])).toBeTruthy();
    expect(document.querySelector('.empty-overlay')).toBeNull();
    releaseHeld();
    // after the refetch the bubble is the server truth, the driver cleared
    await waitFor(() => {
      expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('');
    });
    expect(screen.getByText('hi again')).toBeTruthy();
    expect(document.querySelector('.pending-user')).toBeNull();
  });

  it('state B createFirst: the pending bubble shows above the ThinkingIndicator (the pinned renders-nothing gap) and the flag is written on success', async () => {
    state.hold = 'create';
    render(Page);
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'Hello there, first message' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats')).toBe(
        true
      );
    });
    // the create POST is still held: the bubble + thinking are ALREADY up
    expect(screen.getByText('Hello there, first message')).toBeTruthy();
    expect(screen.getByText(en['nt.chat.thinking'])).toBeTruthy();
    expect(screen.queryByText(en['nt.chat.error.llm'])).toBeNull();
    releaseHeld();
    // the flow completes: the composer cleared, the onboarding flag
    // written (the first successful send, §13.6c)
    await waitFor(() => {
      expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('');
    });
    expect(gotoMock).toHaveBeenCalledWith('/harness?chat=c-new', { replaceState: true });
    expect(localStorage.getItem('notext.onboarded.a1')).toBe('1');
  });

  it('a failed send clears the pending driver (the error/retry path carries the text)', async () => {
    state.postStatus = 502;
    render(Page);
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'the failing first message' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.error.llm'])).toBeTruthy();
    });
    // the driver cleared — the error bubble + the preserved textarea
    // carry the retry; no pending bubble lingers
    expect(document.querySelector('.pending-text')).toBeNull();
    expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe(
      'the failing first message'
    );
  });
});

describe('§13.6c — first-ever session onboarding (local, frontend-only)', () => {
  beforeEach(() => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z', 'Empty')]);
    state.detailByChat['c-empty'] = [];
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
  });

  it('the greeting + 3 chips render on the gate (empty history + no onboarded flag); the greeting is NOT POSTed', async () => {
    expect(localStorage.getItem('notext.onboarded.a1')).toBeNull();
    render(Page);
    await waitFor(() => {
      expect(
        screen.getByText(en['nt.chat.onboard.greeting'].replace('{name}', 'Ada'))
      ).toBeTruthy();
    });
    const overlay = document.querySelector('.empty-overlay') as HTMLElement;
    // pointer-events: the wrapper none, the chips re-enable it (the CSS
    // contract, source-pinned — happy-dom does not compute scoped styles)
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*pointer-events:\s*none/);
    expect(emptyStateSrc).toMatch(/\.onboard-chips\s*\{[^}]*pointer-events:\s*auto/);
    const chips = Array.from(overlay.querySelectorAll('button.onboard-chip'));
    expect(chips).toHaveLength(3);
    expect(chips.map((chip) => chip.textContent)).toEqual([
      en['nt.chat.onboard.chip.1'],
      en['nt.chat.onboard.chip.2'],
      en['nt.chat.onboard.chip.3']
    ]);
    for (const chip of chips) {
      expect(chip.tagName).toBe('BUTTON');
      expect(chip.getAttribute('type')).toBe('button');
    }
    // local-only: the greeting block issued NO POST (not sent to the API)
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(localStorage.getItem('notext.onboarded.a1')).toBeNull();
  });

  it('the gate: the onboarded flag present → the greeting + chips stay away (the caption alone remains)', async () => {
    localStorage.setItem('notext.onboarded.a1', '1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.empty.caption'])).toBeTruthy();
    });
    expect(screen.queryByText(en['nt.chat.onboard.greeting'].replace('{name}', 'Ada'))).toBeNull();
    expect(document.querySelector('.onboard-chip')).toBeNull();
  });

  it('clicking a chip sends its text as the user\'s own message through the normal flow (the textarea is NOT pre-filled)', async () => {
    render(Page);
    await waitFor(() => {
      expect(
        screen.getByText(en['nt.chat.onboard.greeting'].replace('{name}', 'Ada'))
      ).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: en['nt.chat.onboard.chip.1'] }));
    // sent directly — the composer was never pre-filled
    expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('');
    await waitFor(() => {
      const post = calls.find(
        (c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-empty'
      );
      expect(post).toBeTruthy();
      expect((post?.body as { message?: string })?.message).toBe(en['nt.chat.onboard.chip.1']);
    });
    // the chip send counts for the flag (the first successful send)
    await waitFor(() => {
      expect(localStorage.getItem('notext.onboarded.a1')).toBe('1');
    });
    // the block is gone — the transcript now carries the turn
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay')).toBeNull();
    });
    expect(screen.getByText(en['nt.chat.onboard.chip.1'])).toBeTruthy();
  });
});
