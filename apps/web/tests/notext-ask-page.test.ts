/**
 * /harness behavioral tests — the CLIENT-OWNED dialog surface (owner
 * directive 2026-12-20): the dialog list + transcripts live in the
 * localStorage registry (lib/notext/dialogStore) — the server task
 * store is never the source of chat content. Pinned here: a seeded
 * registry renders its transcript with ZERO server content fetches; the
 * one-time migration seeds the registry from the server grouping and
 * never consults the server for the list again; the ?chat= deep link
 * validates against the REGISTRY.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/svelte';
import { get } from 'svelte/store';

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
import {
  clearDialogStore,
  hasRegistry,
  listDialogs,
  seedRegistry,
  seedTranscript
} from '../src/lib/notext/dialogStore';
import { saveAgentToken } from '../src/lib/notext/agentTokens';
import { setActiveAgent } from '../src/lib/notext/activeAgent';

const AGENT = { id: 'a1', slug: 'ada', name: 'Ada' };
const REF = { id: 'a1', slug: 'ada' };
const CTX = 'c1';

/** Seed the CLIENT-OWNED registry + transcript directly (the store is
 * the source — no server involved). */
function seedLocalDialog(): void {
  seedRegistry(REF, [{ contextId: CTX, createdAt: 900, lastActivity: 2000, lastTaskId: 't2' }]);
  seedTranscript(REF, CTX, [
    { role: 'user', text: 'hello', at: 1000 },
    { role: 'agent', text: 'hi there', at: 2000 }
  ]);
}

const a2aCalls = (): Array<{ method: string; path: string; body?: string }> =>
  calls.filter((c) => c.path === '/a2a/ada');
const listCalls = (): number =>
  a2aCalls().filter((c) => (c.body ?? '').includes('"tasks/list"')).length;
const getTaskCalls = (): number =>
  a2aCalls().filter((c) => (c.body ?? '').includes('"tasks/get"')).length;

beforeEach(() => {
  localStorage.clear();
  clearDialogStore();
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
  state.tasks = [];
  state.taskHistory = {};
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

describe('/harness — the client-owned dialog registry (2026-12-20)', () => {
  it('a seeded registry renders the transcript + the list with ZERO server content fetches — the registry is the store (the old flicker-guard concern is structural now)', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    seedLocalDialog();
    render(Page);
    // the transcript opens from the LOCAL store — no /a2a traffic at all
    await waitFor(() => {
      expect(document.querySelector('[role="log"]')?.textContent ?? '').toContain('hi there');
    });
    expect(a2aCalls()).toEqual([]);
    // the list is registry-backed too (the row renders in the sidebar)
    expect(listDialogs(REF).map((row) => row.id)).toEqual([CTX]);
    // repeated "poll-style" refreshes stay local and keep the dialog open
    const { loadSessions } = await import('../src/lib/notext/chatState');
    for (let i = 0; i < 3; i += 1) {
      await loadSessions(REF, { silent: true });
    }
    expect(a2aCalls()).toEqual([]);
    expect(document.querySelector('[role="log"]')?.textContent ?? '').toContain('hi there');
  });

  it('the ONE-TIME migration seeds the registry from the server grouping (tasks/list + ONE tasks/get per recent context) — then never again', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    // the legacy server truth: two ask tasks in one context (newest first)
    state.tasks = [
      { id: 't2', contextId: CTX, skillId: 'ask', status: { state: 'completed', timestamp: '2026-12-19T10:00:00Z' } },
      { id: 't1', contextId: CTX, skillId: 'ask', status: { state: 'completed', timestamp: '2026-12-19T09:00:00Z' } }
    ];
    state.taskHistory = {
      t2: [
        { role: 'user', parts: [{ kind: 'text', text: 'hello' }] },
        { role: 'agent', parts: [{ kind: 'text', text: 'hi there' }] }
      ]
    };
    expect(hasRegistry(REF)).toBe(false);
    render(Page);
    // the migration ran: the registry exists and the transcript was
    // seeded from the newest task's FULL history (the reply renders)
    await waitFor(() => {
      expect(hasRegistry(REF)).toBe(true);
      expect(document.querySelector('[role="log"]')?.textContent ?? '').toContain('hi there');
    });
    expect(listCalls()).toBe(1); // ONE tasks/list pass
    expect(getTaskCalls()).toBe(1); // ONE tasks/get for the context
    // the list row carries the derived title + preview (zero further fetches)
    const rows = listDialogs(REF);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.title).toBe('hello');
    expect(rows[0]?.last_message).toBe('hi there');
    // "never again": a fresh list load reads the REGISTRY — no server calls
    calls.length = 0;
    clearSessions();
    sessionsStatus.set('idle');
    const { loadSessions } = await import('../src/lib/notext/chatState');
    await loadSessions(REF);
    expect(a2aCalls()).toEqual([]);
    expect(listDialogs(REF)).toHaveLength(1);
  });

  it('the ?chat= deep link validates against the REGISTRY — an unknown id never opens a dialog', async () => {
    saveAgentToken('a1', 'a2h_testtoken1234');
    setActiveAgent('a1');
    seedLocalDialog();
    pageMock.url = new URL('http://localhost/harness?chat=ghost-id');
    render(Page);
    await waitFor(() => {
      // the boot settles (the registry list loaded)
      expect(get(sessionsStatus)).toBe('ready');
    });
    await new Promise((r) => setTimeout(r, 20));
    // no transcript for an id the registry doesn't know — the intro view
    expect(document.querySelector('[role="log"]')?.textContent ?? '').not.toContain('hi there');
  });
});
