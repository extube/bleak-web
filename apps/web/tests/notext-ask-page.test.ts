/**
 * /harness behavioral tests — the ask-page A2A wiring (2026-12-19):
 * the ?chat= deep link holds while the 15 s sessions poll refreshes (the
 * dialogue must NOT flicker to the intro when the list reloads), and the
 * transcript loads ONCE per open (no per-poll transcript refetch).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/svelte';

const { state, calls, fetchFake, pageMock, gotoMock } = vi.hoisted(() => {
  const state = {
    meStatus: 200 as number,
    me: {
      user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '', kind: 'github' },
      agents: [] as Array<{ id: string; slug: string; name?: string }>
    },
    tasks: [] as Array<{
      id: string;
      contextId: string;
      skillId?: string;
      status: { state: string; timestamp: string };
    }>,
    taskHistory: {} as Record<
      string,
      Array<{ role: string; parts: Array<{ kind: string; text: string }> }>
    >,
    healthStatus: 200 as number
  };
  const calls: Array<{ method: string; path: string; body?: string }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path, body: init?.body === undefined ? undefined : String(init.body) });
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
    if (path === '/a2a/ada' && method === 'POST') {
      const body = JSON.parse(String(init?.body ?? '{}')) as {
        id?: unknown;
        method?: string;
        params?: { id?: string; contextId?: string };
      };
      if (body.method === 'tasks/list') {
        const rows =
          body.params?.contextId !== undefined
            ? state.tasks.filter((t) => t.contextId === body.params?.contextId)
            : state.tasks;
        return respond(200, { jsonrpc: '2.0', id: body.id, result: { tasks: rows, nextCursor: null } });
      }
      if (body.method === 'tasks/get') {
        const id = body.params?.id ?? '';
        const task = state.tasks.find((t) => t.id === id);
        if (task === undefined) {
          return respond(200, { jsonrpc: '2.0', id: body.id, error: { code: -32001, message: 'task not found' } });
        }
        return respond(200, {
          jsonrpc: '2.0',
          id: body.id,
          result: { ...task, history: state.taskHistory[id] ?? [] }
        });
      }
      return respond(200, { jsonrpc: '2.0', id: body.id, error: { code: -32601, message: 'no method' } });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  return {
    state,
    calls,
    fetchFake,
    pageMock: { url: new URL('http://localhost/harness?chat=c1') },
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

import Page from '../src/routes/harness/+page.svelte';
import { session } from '../src/lib/notext/session';
import { sessionsStatus, clearSessions } from '../src/lib/notext/chatState';
import { saveAgentToken } from '../src/lib/notext/agentTokens';
import { setActiveAgent } from '../src/lib/notext/activeAgent';


const AGENT = { id: 'a1', slug: 'ada', name: 'Ada' };
const CTX = 'c1';

function seedDialog(): void {
  state.tasks = [
    { id: 't2', contextId: CTX, skillId: 'ask', status: { state: 'completed', timestamp: '2026-12-19T10:00:00Z' } },
    { id: 't1', contextId: CTX, skillId: 'ask', status: { state: 'completed', timestamp: '2026-12-19T09:00:00Z' } }
  ];
  state.taskHistory = {
    t1: [{ role: 'user', parts: [{ kind: 'text', text: 'hello' }] }],
    t2: [
      { role: 'user', parts: [{ kind: 'text', text: 'hello' }] },
      { role: 'agent', parts: [{ kind: 'text', text: 'hi there' }] }
    ]
  };
}

/** The transcript batch = tasks/list(contextId) + the full tasks/get row. */
const transcriptLists = (): number =>
  calls.filter(
    (c) =>
      c.path === '/a2a/ada' &&
      (c.body ?? '').includes('"tasks/list"') &&
      (c.body ?? '').includes(`"contextId":"${CTX}"`)
  ).length;

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    'notext.consent',
    JSON.stringify({ policy_version: '1', accepted_at: new Date().toISOString() })
  );
  session.set(null);
  clearSessions();
  sessionsStatus.set('idle');
  calls.length = 0;
  state.meStatus = 200;
  state.me = { user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '', kind: 'github' }, agents: [AGENT] };
  state.healthStatus = 200;
  seedDialog();
  pageMock.url = new URL(`http://localhost/harness?chat=${CTX}`);
  gotoMock.mockClear();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(min-width: 768px)',
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn()
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('/harness — the ?chat= deep link holds across the sessions poll', () => {
  it('the dialogue stays open while the silent poll refreshes the list — no intro flash, no per-poll transcript refetch', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    render(Page);
    // the boot: the transcript opens for ?chat=c1 (list + full history)
    await waitFor(() => {
      expect(transcriptLists()).toBe(1);
    });
    // the silent poll tick (the route Poller's tick = refreshSessionsIfVisible)
    // — exported? no: drive the module the way the page does
    const { loadSessions } = await import('../src/lib/notext/chatState');
    for (let i = 0; i < 3; i += 1) {
      await loadSessions({ id: AGENT.id, slug: AGENT.slug }, { silent: true });
      await new Promise((r) => setTimeout(r, 5));
    }
    // the dialogue is STILL the active one and the transcript did NOT reload
    expect(transcriptLists()).toBe(1);
    // the sessions list still carries the dialogue (the poll re-listed it)
    expect(document.querySelector('[role="log"]')?.textContent ?? '').toContain('hi there');
  });

  it('a FAILED silent poll keeps the last-known list (no empty-list flash)', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('[role="log"]')?.textContent ?? '').toContain('hi there');
    });
    // the hub hiccups: tasks/list comes back EMPTY (dialogues are archived —
    // a real wipe never happens) → the old code wiped the store → the open
    // dialogue flipped to the intro for one poll cycle
    state.tasks = [];
    const { loadSessions } = await import('../src/lib/notext/chatState');
    await loadSessions({ id: AGENT.id, slug: AGENT.slug }, { silent: true });
    // the open dialogue survives the hiccup (still rendered, still active)
    expect(document.querySelector('[role="log"]')?.textContent ?? '').toContain('hi there');
    // and the RECOVERY poll re-syncs normally (the same list comes back)
    seedDialog();
    await loadSessions({ id: AGENT.id, slug: AGENT.slug }, { silent: true });
    expect(document.querySelector('[role="log"]')?.textContent ?? '').toContain('hi there');
  });
});
