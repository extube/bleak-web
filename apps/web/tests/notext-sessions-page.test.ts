/**
 * /harness Sessions page tests (TZ §8.2, DESIGN §4.3): the three states
 * (A no-agent / C the normal dialog view — the pass-1 state-B welcome
 * screen is dissolved, §14.4.1), the pinned create-first flow,
 * transcript rendering (bubbles / agent blocks / collapsible tool-call
 * rows), the `?chat=` sync (deep link + the new-chat-by-default entry, owner
 * directive 2026-12-09), chip-row switch +
 * delete-active fallback, the connection chip mapping (200/401/403/
 * no-token), the pinned header link, the 502 retry bubble with preserved
 * text, and the agent-401 banner. DESIGN §14.4 (owner revision pass 2,
 * 2026-12-05): the empty-state BACKDROP (mascot + caption, rendered before/under the transcript, gated by the
 * knownEmpty mechanism; the skeleton only for unknown emptiness) and the optimistic pendingUser driver (immediate
 * render in both send flows; the first message's bubble is never swapped for the skeleton). §15 (owner follow-up,
 * 2026-12-05): the in-thread greeting is RETIRED — new sessions start with an EMPTY thread (zero turns); the only
 * onboarding content is the backdrop's caption from lib/notext/emptyStateCopy.ts via the head/lead/outro
 * parts (the {question} slot lives in the component — §20.3). Pass 8 (§22.4, 2026-12-07): the question ROTATES
 * every 10 s with a CSS 3D cube flip (two faces on one grid cell), the glue is a DOM-level nowrap span,
 * {name} is reinstated and "Sessions" is renamed "Chats" (the sanctioned pass-6/7 pin rewrites).
 * Pass 3 (§17.4–§17.6, 2026-12-05): the mascot is 96px, the caption is the dash-free §17.4 copy; agent turns carry a
 * copy icon (raw-source copy) and BOTH branches render Markdown through the safe §17.6 renderer.
 * §26.1 (pass 12, 2026-12-08): the send STREAMS — the fake transport serves the a2u_ stream endpoint (scripted SSE
 * chunks; `streamHold` + `releaseStreamChunk()` gate one chunk per release so the intermediate pending-bubble states
 * are deterministic); the legacy suites keep the `streamMode: 'fail-start'` default (each send falls back through the
 * ONE sync attempt to the pinned sync path), the §26.1 suites script 'ok' / 'drop-mid' / 'error-frame'.
 * The transport is a controllable fake NotextClient — no real network.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import type { ChatSummary } from '@bleak/api-client/notext';
import {
  emptyStateCaptionParts
} from '../src/lib/notext/emptyStateCopy';
import { QUESTIONS_EN, QUESTIONS_RU } from '../src/lib/notext/questions';
import { agentAddressUrl } from '#lib/config';
import { streamEnd, streamFinished } from '../src/lib/notext/stream';
import { quotaUsage } from '../src/lib/notext/session';

/* --- the controllable fake transport ------------------------------------ */

const { state, calls, fetchFake, pageMock, gotoMock, replaceStateMock, releaseHeld, releaseStreamChunk } = vi.hoisted(() => {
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
     * render before any response. §14.4.2: 'get' holds the transcript
     * GET (the loading window of an active session). */
    hold: null as 'create' | 'post' | 'get' | null,
    /** §26.1: the stream send's scripted behavior. 'fail-start' (the
     * beforeEach default for the legacy suites) fails the stream START
     * instantly → every send falls back to the pinned sync path; the
     * streaming suites switch to 'ok' (scripted `streamFrames` chunks) /
     * 'drop-mid' (the scripted chunks then the connection RESETS) /
     * 'error-frame'. */
    streamMode: 'fail-start' as 'ok' | 'fail-start' | 'drop-mid' | 'error-frame',
    /** Raw SSE text chunks served when streamMode is 'ok' / 'drop-mid'. */
    streamFrames: [] as string[],
    /** §26.1: block the stream after EVERY chunk until releaseHeld() —
     * the intermediate pending-bubble states become observable. */
    streamHold: false as boolean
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
  /** §26.1 determinism: release exactly ONE streamed chunk — first wait
   * until the stream gate actually holds a chunk (the client's read chain
   * is microtask-driven), then release. */
  const releaseStreamChunk = async (): Promise<void> => {
    for (let guard = 0; guard < 500 && held === null; guard += 1) {
      await Promise.resolve();
    }
    releaseHeld();
    await Promise.resolve();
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
  /** §26.1: an SSE Response over a pull-streamed ReadableStream — one
   * chunk per read (deterministic frame-by-frame streaming), then close
   * (or a connection RESET for 'drop-mid'). With `state.streamHold` the
   * stream BLOCKS after every chunk until releaseHeld() — tests observe
   * the intermediate pending-bubble DOM states. A plain object Response
   * satisfies the client's postChatStream contract (status + headers +
   * body); the JSON suites keep using the real Response. */
  const sseResponse = (chunks: string[], reset: boolean): unknown => {
    const encoder = new TextEncoder();
    let i = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        return new Promise<void>((resolve) => {
          const step = (): void => {
            if (i < chunks.length) {
              controller.enqueue(encoder.encode(chunks[i++] as string));
              if (!reset && i >= chunks.length) {
                // the LAST chunk: close the stream immediately — the
                // queued chunk is still delivered, and the client's NEXT
                // read gets {done: true} without another gated pull
                controller.close();
              }
            } else if (reset) {
              controller.error(new Error('connection reset'));
            } else {
              controller.close();
            }
            resolve();
          };
          if (state.streamHold && i > 0) {
            // hold BEFORE serving the next chunk — the pending read waits
            // for releaseHeld(), which runs exactly one chunk per release
            held = step;
            return; // the pull promise stays pending until released
          }
          step();
        });
      }
    });
    return {
      status: 200,
      headers: { get: (name: string) => (name.toLowerCase() === 'content-type' ? 'text/event-stream' : null) },
      body
    };
  };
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
      const make = (): Response => {
        const base = (state.detailByChat[chatId] ??
          FIXED_MESSAGES) as Array<{ id: string; seq: number; role: string; content: string }>;
        const posted = (state.posted[chatId] ?? []).map((content, i) => ({
          id: `p-${chatId}-${i}`,
          seq: base.length + i + 1,
          role: 'user',
          content
        }));
        return respond(200, { id: chatId, title: 'First', messages: [...base, ...posted] });
      };
      if (state.hold === 'get') return holdOpen(make);
      return make();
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
              code:
                state.postStatus === 502
                  ? 'llm_unavailable'
                  : state.postStatus === 429
                    ? 'quota_exceeded'
                    : 'unauthorized',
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
    // §26.1: the STREAM send (a2u_ session surface) — POST …/messages/stream
    const streamMatch = path.match(/^\/api\/me\/agents\/a1\/chats\/([^/]+)\/messages\/stream$/);
    if (streamMatch !== null && method === 'POST') {
      if (state.streamMode === 'fail-start') {
        // a START failure (plain JSON 4xx/5xx before the stream opens) —
        // the caller runs its ONE sync fallback
        return respond(503, { error: { code: 'unavailable', message: 'no stream' } });
      }
      const chatId = streamMatch[1] ?? '';
      const message = (body as { message?: string })?.message ?? '';
      // the user's message is persisted BEFORE the first delta (the sync
      // fallback's POST is never reached on a successful stream). For a
      // drop-mid stream the persistence comes from the fallback's POST
      // (the fake keeps ONE persisted user turn — the real hub's
      // before-first-delta persistence is deduped by the fallback policy).
      if (state.streamMode !== 'drop-mid') {
        state.posted[chatId] = [...(state.posted[chatId] ?? []), message];
      }
      if (state.streamMode === 'error-frame') {
        return sseResponse(
          ['event: error\ndata: {"error":{"code":"llm_unavailable","message":"down"}}\n\n'],
          false
        ) as Response;
      }
      return sseResponse(state.streamFrames, state.streamMode === 'drop-mid') as Response;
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
  const pageMock = { url: new URL('http://localhost/harness-old') };
  const gotoMock = vi.fn();
  const replaceStateMock = vi.fn();
  return { state, calls, fetchFake, pageMock, gotoMock, replaceStateMock, releaseHeld, releaseStreamChunk };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: replaceStateMock }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

/* The §20.6 AC 13 mocked-rng test needs a CONTROLLABLE pick: the
 * questions module is mocked with a queue that, when enabled, hands out
 * scripted questions per mount; when disabled the mock delegates to the
 * REAL randomQuestion (all other suites exercise the production pick). */
const { pickQueue } = vi.hoisted(() => ({
  pickQueue: { enabled: false, queue: [] as string[] }
}));
vi.mock('#lib/notext/questions', async () => {
  const actual = await import('../src/lib/notext/questions');
  return {
    ...actual,
    randomQuestion: (locale: 'en' | 'ru', rng?: () => number): string => {
      if (pickQueue.enabled && pickQueue.queue.length > 0) {
        return pickQueue.queue.shift() as string;
      }
      return actual.randomQuestion(locale, rng);
    }
  };
});

import Page from '../src/routes/harness-old/+page.svelte';
import ChatEmptyState from '../src/lib/components/notext/sessions/ChatEmptyState.svelte';
import MessageTurn from '../src/lib/components/notext/sessions/MessageTurn.svelte';
import { session } from '../src/lib/notext/session';
import { setActiveAgent } from '../src/lib/notext/activeAgent';
import { chats, chatsStatus } from '../src/lib/notext/chatState';
import { saveAgentToken, clearAgentToken } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

/* The §22.4.4 caption is head + lead + the FRONT rotating-face question
 * + outro (the two faces share one grid cell — the folded face's text
 * is in the DOM but not on screen), so the caption is pinned through its
 * .empty-caption element and the front face button: the helper asserts
 * the rendered front question is a REAL question from the locale's list
 * and returns it (which carries its own trailing ? — §21.3; the template
 * adds none). */
const queryCaption = (): HTMLElement | null => document.querySelector('.empty-caption');

function readQuestion(locale: 'en' | 'ru' = 'en'): string {
  const front = queryQuestionButton();
  expect(front, 'the front question face is not rendered').not.toBeNull();
  const question = front?.textContent ?? '';
  expect(locale === 'ru' ? QUESTIONS_RU : QUESTIONS_EN).toContain(question);
  expect(question.endsWith('?'), question).toBe(true);
  return question;
}

const queryQuestionButton = (): HTMLButtonElement | null =>
  document.querySelector('.empty-caption .empty-question.front');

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
  state.streamMode = 'fail-start';
  state.streamFrames = [];
  state.streamHold = false;
  pageMock.url = new URL('http://localhost/harness-old');
  pickQueue.enabled = false;
  pickQueue.queue = [];
});

afterEach(() => {
  cleanup();
  // The module-scoped stream store survives renders — a test that ends
  // mid-stream would leave `sending: true` (the next render's composer
  // would be disabled). Reset with the same call the page uses.
  streamEnd();
  streamFinished.set(null);
  // the §QUOTA bar store is module-scoped too (tests set it directly)
  quotaUsage.set(null);
});

describe('state A — no agent', () => {
  it('renders ONLY the centered create block + a single green Register button', async () => {
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    expect(screen.getByRole('heading', { name: en['nt.harness.empty.title'] })).toBeTruthy();
    const register = screen.getByRole('link', { name: en['nt.harness.empty.button'] });
    expect(register.getAttribute('href')).toBe('/record');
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

describe('the dissolved state-B view — agent, zero sessions (§14.4.1, §15)', () => {
  it('renders the NORMAL dialog view with an EMPTY thread: no welcome screen, no in-thread message; Enter runs the pinned create flow', async () => {
    render(Page);
    // the state-B welcome screen is GONE: no `nt.harness.welcome` copy,
    // no standalone 64px welcome block
    expect(
      screen.queryByText("Hi — this is Ada's space. Say something below and your first conversation starts.")
    ).toBeNull();
    // §15: NO in-thread message of any kind — the transcript renders
    // ZERO turns; the only onboarding content is the backdrop
    // (mascot + caption) behind the empty thread
    await waitFor(() => {
      readQuestion();
    });
    const log = document.querySelector('[role="log"]') as HTMLElement;
    expect(log).not.toBeNull();
    expect(log.querySelectorAll('.turn')).toHaveLength(0);
    // the normal dialog chrome is present (header + composer)
    expect(document.querySelector('a.agent')).not.toBeNull();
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
      expect(gotoMock).toHaveBeenCalledWith('/harness-old?chat=c-new', { replaceState: true });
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
    // navigated into the created session (the normal dialog view)
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness-old?chat=c-new', { replaceState: true });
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

  it('no ?chat= param opens the NEW-CHAT dialog view by default (owner directive 2026-12-09): no auto-select replaceState, the empty backdrop + composer render', async () => {
    seedChats();
    render(Page);
    await tick();
    // the logged-in entry NEVER force-resumes the newest session — the
    // fresh-chat view is the default; old sessions open from the list
    expect(replaceStateMock).not.toHaveBeenCalled();
    // the new-chat empty state is visible (backdrop + composer), no
    // transcript content
    expect(document.querySelector('.empty-overlay')).toBeTruthy();
    expect(screen.getByLabelText(/Message Ada/)).toBeTruthy();
    expect(screen.queryByText('It is 21°C in Prague.')).toBeNull();
  });

  it('the deep link ?chat=c1 loads the transcript: bubbles, agent block, grouped tool rows', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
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

  it('§17.5: agent turns render a copy icon (Copy message) BELOW their text; user turns render none; the icon copies the RAW source', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('It is 21°C in Prague.')).toBeTruthy();
    });
    const copyButtons = screen.getAllByRole('button', { name: 'Copy message' });
    // the fixed transcript renders ONE agent MessageTurn (m4; the m2
    // tool-call turn renders as a collapsible tool row, not a MessageTurn)
    // — every agent turn gets one
    expect(copyButtons).toHaveLength(1);
    // user turns (the first bubble) render no copy affordance at all
    const userBubble = screen.getByText('what is the weather?').closest('.user');
    expect(userBubble?.querySelector('button')).toBeNull();
    // the copy is the RAW turn source (the content string, §17.5) —
    // exercised end-to-end on the page's own rendered transcript
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeText },
      configurable: true
    });
    fireEvent.click(copyButtons[0] as HTMLElement);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('It is 21°C in Prague.');
    });
  });

  it('the transcript scroll region exists and is pinned to the bottom', async () => {    seedChats();
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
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

  it('§22.5.2: the header link resolves through agentAddressUrl — the LOCAL localhost form in this DEV runtime (sanctioned §18.5a pin rewrite)', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
    render(Page);
    const url = agentAddressUrl('ada', 'DEV');
    await waitFor(() => {
      const link = document.querySelector('a.agent') as HTMLAnchorElement | null;
      expect(link).not.toBeNull();
      expect(link!.getAttribute('href')).toBe(url);
      expect(link!.getAttribute('target')).toBe('_blank');
      expect(link!.getAttribute('rel')).toBe('external');
      expect(link!.getAttribute('title')).toBe(url);
      expect(link!.getAttribute('aria-label')).toBe(
        en['nt.chat.header.open'].replace('{name}', 'Ada')
      );
    });
  });

  it('§22.5.2: the served Agent Card / public_url still do not drive the header — the resolved subdomain stands and NO card fetch fires', async () => {
    seedChats();
    // the card endpoint still serves a DIFFERENT pinned url (200) — the
    // header must ignore it (the §18.5a owner override of the §9.5
    // never-recompose rule: the resolved address is the owner canonical)
    state.cardUrl = 'https://served.example.com/ada';
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
    render(Page);
    await waitFor(() => {
      const link = document.querySelector('a.agent') as HTMLAnchorElement | null;
      expect(link).not.toBeNull();
      expect(link!.getAttribute('href')).toBe(agentAddressUrl('ada', 'DEV'));
      expect(link!.getAttribute('title')).toBe(agentAddressUrl('ada', 'DEV'));
    });
    // the header's Agent Card fetch is GONE from the /harness page —
    // the card machinery remains on the agents page (IdentityCard) only
    expect(calls.some((c) => c.path.includes('.well-known/agent-card.json'))).toBe(false);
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
      pageMock.url = new URL('http://localhost/harness-old?chat=c1');
      render(Page);
      await waitFor(() => {
        expect(screen.getByText(label)).toBeTruthy();
      });
    });
  }

  it('no stored token → "No token"', async () => {
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    clearAgentToken('a1');
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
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
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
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

  it('the daily quota 429 renders the ATTENTION LINE with the countdown to the midnight-UTC renewal (no retry button; the text stays for later)', async () => {
    state.postStatus = 429; // the stream START fails too (fail-start default) → the fallback 429s
    await renderAndSend();
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.error.quota.head'])).toBeTruthy();
    });
    const note = document.querySelector('.quota-note');
    expect(note).toBeTruthy();
    // the line carries the countdown (HH:MM:SS) + the renewal note
    const line = note?.querySelector('.quota-line')?.textContent ?? '';
    expect(line).toMatch(/\d{2}:\d{2}:\d{2}/);
    expect(line).toContain('midnight UTC');
    // no retry button (a retry cannot succeed until the day flips)
    expect(note?.querySelector('button')).toBeNull();
    // the unsent text STAYS in the composer (the user can send after the renewal)
    expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('hi again');
    // exactly two attempts, no duplicates persisted: the stream START + the one sync fallback
    expect(
      calls.filter((c) => c.method === 'POST' && c.path.includes('/messages/stream')).length
    ).toBe(1);
    expect(
      calls.filter((c) => c.method === 'POST' && !c.path.includes('/messages/stream')).length
    ).toBe(1);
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
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
  });

  it('the chip row renders with the active highlight; clicking a chip navigates via ?chat=', async () => {
    render(Page);
    const chips = document.querySelectorAll('.chips .chip');
    expect(chips).toHaveLength(2);
    const active = document.querySelector('.chips .chip.active');
    expect(active?.textContent).toContain('First');
    fireEvent.click(screen.getByRole('button', { name: 'Older' }));
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness-old?chat=c2', { replaceState: true });
    });
  });

  it('deleting the ACTIVE session asks for confirmation, DELETEs, and falls back to /harness (the new-chat view — the auto-select is retired, owner directive 2026-12-09)', async () => {
    pageMock.url = new URL('http://localhost/harness-old?chat=c1'); // c1 is ACTIVE via the deep link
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
      expect(gotoMock).toHaveBeenCalledWith('/harness-old', { replaceState: true });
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
/* DESIGN §14.4.2 (owner revision pass 2, 2026-12-05): the empty-state  */
/* BACKDROP — before/under the transcript, the knownEmpty gate, and the */
/* skeleton only for unknown emptiness.                                 */
/* ------------------------------------------------------------------ */

describe('§14.4.2 — the empty-state backdrop (mascot + caption under the transcript)', () => {
  it('renders the centered backdrop — mascot (96px decorative) + caption — BEFORE the transcript, purely presentational', async () => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z', 'Empty')]);
    state.detailByChat['c-empty'] = [];
    pageMock.url = new URL('http://localhost/harness-old?chat=c-empty');
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    const area = document.querySelector('.transcript-area') as HTMLElement;
    const overlay = document.querySelector('.transcript-area > .empty-overlay') as HTMLElement;
    const transcript = document.querySelector('.transcript-area > .transcript') as HTMLElement;
    expect(overlay).not.toBeNull();
    expect(transcript).not.toBeNull();
    // DOM order: the backdrop is rendered BEFORE the transcript (§14.4.2
    // — it paints under the conversation)
    expect(Array.prototype.indexOf.call(area.children, overlay)).toBeLessThan(
      Array.prototype.indexOf.call(area.children, transcript)
    );
    // z-order pinned at source level (happy-dom does not compute Svelte
    // scoped styles): the backdrop sits at z-index 2, the transcript at
    // relative z-index 1 — the backdrop is ABOVE the transcript in the
    // stacking so the real hit test resolves to the question button
    // (§21.1: the pass-6 z-index 0 was the click bug's root cause —
    // happy-dom's document.elementFromPoint was PROBED at
    // implementation time and ALWAYS returns null — Document.js "Always
    // returns null since Happy DOM does not render elements" — so
    // hit-testing cannot be simulated in this environment and the
    // source pins + the numeric comparison below are the
    // machine-checkable guarantee)
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*position:\s*absolute/);
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*inset:\s*0/);
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*pointer-events:\s*none/);
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*z-index:\s*2/);
    // §TWO-LEVEL CHAT (2026-12-09): the backdrop needs NO keyboard-hide
    // machinery — level 1 is a fixed FULL-SCREEN layer (the keyboard
    // overlays its bottom; the transcript never shrinks), so the centered
    // backdrop can never overflow the level 2 composer. The 3877790/
    // 3404529 hide rules are RETIRED with the two-level structure.
    expect(emptyStateSrc).not.toMatch(/keyboard-hidden/);
    expect(emptyStateSrc).not.toMatch(/MutationObserver/);
    const transcriptSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte'),
      'utf8'
    );
    expect(transcriptSrc).toMatch(/\.transcript\s*\{[^}]*position:\s*relative/);
    expect(transcriptSrc).toMatch(/\.transcript\s*\{[^}]*z-index:\s*1/);
    // §IOS ZOOM GUARD (2026-12-10): the composer textarea is 16px —
    // Safari auto-zooms the viewport on focus for any input smaller
    // than 16px, and the zoom+pan moved every layout-anchored fixed
    // layer (the level 2 composer block jumped out of the screen).
    const composerSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Composer.svelte'),
      'utf8'
    );
    const textareaRule =
      composerSrc.match(/textarea\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(textareaRule).toMatch(/font-size:\s*16px/);
    // §21.1: the NUMERIC comparison — both z-index values read from the
    // two style blocks and compared, so a future edit cannot silently
    // re-stack them (the overlay must stay STRICTLY above the transcript)
    const overlayZ = Number(
      (emptyStateSrc.match(/\.empty-overlay\s*\{[^}]*z-index:\s*(\d+)/) ?? [])[1]
    );
    const transcriptZ = Number(
      (transcriptSrc.match(/\.transcript\s*\{[^}]*z-index:\s*(\d+)/) ?? [])[1]
    );
    expect(Number.isFinite(overlayZ)).toBe(true);
    expect(Number.isFinite(transcriptZ)).toBe(true);
    expect(overlayZ).toBe(2); // §21.1 pinned value
    expect(transcriptZ).toBe(1); // the pass-5/pass-2 ordering unchanged
    expect(overlayZ).toBeGreaterThan(transcriptZ);
    // §21.1: the belt-and-braces guard — .transcript-area is a real
    // stacking context (isolation: isolate), so the raised overlay
    // z-index can never escape the transcript region
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).toMatch(/\.transcript-area\s*\{[^}]*isolation:\s*isolate/);
    // content: the agent.png figure at 96px (decorative; the 2026-12-10
    // mascot swap) + the §17.4 caption; the §13.6c onboarding block is
    // DISSOLVED
    const mascot = overlay.querySelector('img.empty-image');
    expect(mascot?.getAttribute('src')).toContain('agent');
    expect(getComputedStyle(mascot as Element).height).toBe('96px');
    expect(mascot?.getAttribute('alt')).toBe('');
    expect(overlay.querySelector('.onboard-greeting')).toBeNull();
    // §20.3: the overlay hosts EXACTLY ONE interactive element — the
    // §20.3/§22.4.1: the overlay hosts the question button ONLY (the
    // §20.4 pattern: pointer-events re-enabled on the control only) —
    // the rotating solid's TWO face slots (one is front, one folded
    // away, invisible); no other interactive element exists. The
    // caption's head/lead/outro stay plain text
    expect(overlay.querySelectorAll('button')).toHaveLength(2);
    expect(overlay.querySelectorAll('.empty-question')).toHaveLength(2);
    expect(overlay.querySelectorAll('.face.front')).toHaveLength(1);
    // the §17.4 caption renders verbatim (EN) under the mascot; the
    // thread is empty (no in-turn greeting anymore) and the composer
    // renders normally with the backdrop present (purely presentational)
    readQuestion();
    const log = document.querySelector('[role="log"]') as HTMLElement;
    expect(log.querySelectorAll('.turn')).toHaveLength(0);
    expect(screen.getByLabelText(/Message Ada/)).toBeTruthy();
  });

  it('the knownEmpty gate: the backdrop is hidden on a NEW (unknown-emptiness) session while loading, and shows once the empty fetch resolves', async () => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z', 'Empty')]);
    state.detailByChat['c-empty'] = [];
    state.hold = 'get';
    pageMock.url = new URL('http://localhost/harness-old?chat=c-empty');
    render(Page);
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'GET' && c.path === '/api/agents/a1/chats/c-empty')).toBe(
        true
      );
    });
    // the GET is held: the emptiness is UNKNOWN — the skeleton shows and
    // the backdrop is withheld (the §14.0 root cause, inverted)
    expect(document.querySelector('.skeleton')).not.toBeNull();
    expect(document.querySelector('.empty-overlay')).toBeNull();
    expect(queryCaption()).toBeNull();
    releaseHeld();
    // the fetch resolves EMPTY → known-empty → the backdrop renders
    // (§15: caption only — no skeleton, no in-thread greeting)
    await waitFor(() => {
      readQuestion();
    });
    expect(document.querySelector('.skeleton')).toBeNull();
  });

  it('the backdrop hides the moment any turn exists — persisted or optimistic', async () => {
    // persisted turns (the fixed transcript) → no backdrop
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    expect(document.querySelector('.empty-overlay')).toBeNull();
  });

  it('the backdrop hides while an optimistic pending turn exists (the driver runs first)', async () => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z')]);
    state.detailByChat['c-empty'] = [];
    state.hold = 'post';
    pageMock.url = new URL('http://localhost/harness-old?chat=c-empty');
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'first ever' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-empty')).toBe(
        true
      );
    });
    // the pending turn exists → the backdrop is gone, the bubble is shown
    expect(document.querySelector('.empty-overlay')).toBeNull();
    expect(screen.getByText('first ever')).toBeTruthy();
    releaseHeld();
    await waitFor(() => {
      expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).disabled).toBe(false);
    });
  });
});

/* ------------------------------------------------------------------ */
/* DESIGN §14.4.3 (owner revision pass 2): the optimistic pendingUser   */
/* driver — the first message renders immediately, in its final place,  */
/* and the skeleton never replaces it during the createFirst flight.    */
/* ------------------------------------------------------------------ */

describe('§14.4.3 — the optimistic pendingUser driver (renders before any response)', () => {
  it('state C: the user bubble appears on send while the POST is in flight, with the ThinkingIndicator beneath', async () => {
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    state.chats = [];
    state.hold = 'post';
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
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
  });

  it('the FIRST message (create-first flight): the bubble renders immediately in the SAME dialog view — no skeleton swap, no layout jump', async () => {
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
    // the create POST is still held: the pending user bubble is ALREADY
    // up in the normal dialog view (no welcome screen, no skeleton, no
    // backdrop — an optimistic turn exists; §15: no greeting anywhere)
    expect(screen.getByText('Hello there, first message')).toBeTruthy();
    expect(screen.getByText(en['nt.chat.thinking'])).toBeTruthy();
    expect(document.querySelector('.skeleton')).toBeNull();
    expect(document.querySelector('.empty-overlay')).toBeNull();
    expect(screen.queryByText(en['nt.chat.error.llm'])).toBeNull();
    releaseHeld();
    // the flow completes: the composer cleared; the §14.4.2
    // markKnownEmpty(created id) + the skeleton gate keep the turn list
    // rendering through the whole flight (source-pinned)
    await waitFor(() => {
      expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('');
    });
    expect(gotoMock).toHaveBeenCalledWith('/harness-old?chat=c-new', { replaceState: true });
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).toMatch(/markKnownEmpty\(created\.chat_id\)/);
    const transcriptSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte'),
      'utf8'
    );
    expect(transcriptSrc).toMatch(
      /loading\s*&&\s*turns\.length\s*===\s*0\s*&&\s*!knownEmpty/
    );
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
    expect(document.querySelector('.skeleton')).toBeNull();
    expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe(
      'the failing first message'
    );
  });
});

/* ------------------------------------------------------------------ */
/* DESIGN §15 (owner follow-up, 2026-12-05): the in-thread greeting is  */
/* RETIRED — an empty session renders ZERO turns; the only onboarding   */
/* content is the backdrop's caption (lib/notext/emptyStateCopy.ts via  */
/* the intro/outro parts — §20.3). Sanctioned spec change: the pass-2    */
/* §14.4.1 greeting pins are rewritten, not treated as regressions.     */
/* ------------------------------------------------------------------ */

describe('§15 — the greeting is retired (empty thread, backdrop caption only)', () => {
  beforeEach(() => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z', 'Empty')]);
    state.detailByChat['c-empty'] = [];
    pageMock.url = new URL('http://localhost/harness-old?chat=c-empty');
  });

  it('a fresh empty session renders ZERO turns — no in-thread message of any kind; the backdrop (mascot + caption) is the ONLY onboarding content', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    // the transcript is EMPTY: no synthetic agent turn, no user turn —
    // the role="log" region carries zero .turn elements
    const log = document.querySelector('[role="log"]') as HTMLElement;
    expect(log).not.toBeNull();
    expect(log.querySelectorAll('.turn')).toHaveLength(0);
    // the §15.2 caption renders VERBATIM with {name} interpolated (EN)
    readQuestion();
    expect(document.querySelector('.empty-overlay')).not.toBeNull();
    // NOT a special element: no banner/onboarding block around it, no
    // chips, no buttons in the whole view's empty state
    expect(document.querySelector('.onboard-greeting')).toBeNull();
    expect(document.querySelector('.onboard-chip')).toBeNull();
  });

  it('a session with EXISTING messages renders exactly as before — no greeting anywhere in a transcript with turns', async () => {
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    // the fixed transcript renders its turns; no backdrop, and none of
    // the §15.2 caption copy anywhere in the thread
    const log = document.querySelector('[role="log"]') as HTMLElement;
    expect(log.querySelectorAll('.turn').length).toBeGreaterThan(0);
    expect(document.querySelector('.empty-overlay')).toBeNull();
    expect(queryCaption()).toBeNull();
  });

  it('the caption is NOT persisted and NOT POSTed; the notext.onboarded.* flag is never written (the pass-1 module is retired)', async () => {
    expect(localStorage.getItem('notext.onboarded.a1')).toBeNull();
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    // local-only: the caption backdrop issued NO POST (not sent to the API)
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(localStorage.getItem('notext.onboarded.a1')).toBeNull();
  });

  it('the caption copy lives in ONE module whose head/lead/outro parts feed the backdrop (the §15.1 seam re-shaped, source-pinned — §20.3/§22.4.4)', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    // the component receives the caption as head/lead/outro parts + the
    // onask callback (the {question} slot lives in the component) and
    // does NOT call translate for the copy (§15.3 — the copy stays in
    // the hardcoded module, outside the nt.* table)
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(/head:\s*string/);
    expect(emptyStateSrc).toMatch(/lead:\s*string/);
    expect(emptyStateSrc).toMatch(/outro:\s*string/);
    expect(emptyStateSrc).toMatch(/onask:\s*\(question:\s*string\)\s*=>\s*void/);
    expect(emptyStateSrc).toMatch(/let\s*\{\s*head,\s*lead,\s*outro,\s*onask/);
    expect(emptyStateSrc).not.toMatch(/empty\.caption/);
    // the page is the module's only consumer: it computes the
    // head/lead/outro via emptyStateCaptionParts($locale, agentName)
    // (§22.4.4: {name} reinstated — the display name is filled by the
    // page, name else slug) and passes the parts
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).toMatch(/emptyStateCaptionParts\(\$locale,\s*agentName\)/);
    expect(pageSrc).toMatch(/agentName[^;]*agent\?\.name[^;]*agent\?\.slug/s);
    expect(pageSrc).toMatch(
      /head=\{emptyParts\.head\}\s*lead=\{emptyParts\.lead\}\s*outro=\{emptyParts\.outro\}\s*onask=\{\(q\)\s*=>\s*void send\(q\)\}/
    );
    // the typography pins (§15.2, carried over): 14px / weight 400 /
    // line-height 1.6 / --text-secondary / centered / pre-line /
    // --nt-space-4 gap
    expect(emptyStateSrc).toMatch(/\.empty-caption\s*\{[^}]*white-space:\s*pre-line/);
    expect(emptyStateSrc).toMatch(/\.empty-caption\s*\{[^}]*line-height:\s*1\.6/);
    expect(emptyStateSrc).toMatch(/\.empty-caption\s*\{[^}]*font-weight:\s*400/);
    expect(emptyStateSrc).toMatch(/\.empty-caption\s*\{[^}]*font-size:\s*14px/);
    expect(emptyStateSrc).toMatch(/\.empty-caption\s*\{[^}]*--text-secondary/);
    expect(emptyStateSrc).toMatch(/\.empty-inner\s*\{[^}]*--nt-space-4/);
  });

  it('the retirement is dead-code-free: greeting.ts no longer exists (renamed) and the retired symbols appear NOWHERE in src', () => {
    // the module file is gone (renamed to emptyStateCopy.ts, §15.1)
    expect(() =>
      readFileSync(join(WEB_ROOT, 'src/lib/notext/greeting.ts'), 'utf8')
    ).toThrow();
    const newModule = readFileSync(
      join(WEB_ROOT, 'src/lib/notext/emptyStateCopy.ts'),
      'utf8'
    );
    expect(newModule).toMatch(/emptyStateCaption/);
    // §15.4 acceptance 1: the strings `local-greeting` and the symbols
    // GREETING_EN / GREETING_RU / agentGreeting / greetingVisible appear
    // NOWHERE in src (sweep over every src file)
    const retired = [
      /local-greeting/,
      /GREETING_EN/,
      /GREETING_RU/,
      /agentGreeting/,
      /greetingVisible/
    ];
    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) out.push(...walk(full));
        else out.push(full);
      }
      return out;
    };
    for (const file of walk(join(WEB_ROOT, 'src'))) {
      const src = readFileSync(file, 'utf8');
      for (const pattern of retired) {
        expect(src, `${file} still matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('the pass-1 onboarding is GONE: the module file is deleted, no chip/button renders, and the page never touches the notext.onboarded.* flag', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    expect(() =>
      readFileSync(join(WEB_ROOT, 'src/lib/notext/onboarding.ts'), 'utf8')
    ).toThrow();
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).not.toMatch(/onboard/i);
    expect(pageSrc).not.toMatch(/notext\.onboarded/);
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).not.toMatch(/onboard|onchip/i);
    // §20.3/§22.4.1: the backdrop carries exactly the rotating solid's
    // TWO face buttons — the random question (the §15 pass-1
    // suggested-question chips stay gone; no separate chip elements)
    const overlayAgain = document.querySelector('.empty-overlay') as HTMLElement | null;
    expect(overlayAgain).not.toBeNull();
    expect(overlayAgain?.querySelectorAll('button')).toHaveLength(2);
    expect(overlayAgain?.querySelectorAll('.onboard-chip')).toHaveLength(0);
  });
});

/* --- §17.5 pass-4 mobile pins (DESIGN §18.5b–§18.5d) --------------------- */
/* happy-dom cannot evaluate media queries, so the mobile geometry is
 * pinned on the component SOURCES — the established pass-3 pattern
 * (notext-markdown.test.ts §17.6 pins). The helper extracts a component's
 * ONLY `@media (max-width: 767px)` block body with brace matching, so the
 * pins cannot accidentally match a desktop rule after the block. */
describe('§17.5 mobile pins (DESIGN §18.5b–d) — source pins', () => {
  const MESSAGE_TURN_PATH = join(WEB_ROOT, 'src/lib/components/notext/sessions/MessageTurn.svelte');
  const TOOL_CALL_ROW_PATH = join(WEB_ROOT, 'src/lib/components/notext/sessions/ToolCallRow.svelte');

  /** The body of the component's single `@media (max-width: 767px)` block. */
  function mobileBlock(src: string, file: string): string {
    const start = src.indexOf('@media (max-width: 767px)');
    expect(start, `no mobile media block in ${file}`).toBeGreaterThan(-1);
    const open = src.indexOf('{', start);
    let depth = 0;
    for (let i = open; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) return src.slice(open + 1, i);
      }
    }
    return '';
  }

  /** The FIRST `{rule} {…}` occurrence in the source — the base (desktop)
   * declaration block, wherever it sits relative to the media block. */
  function firstRule(src: string, selector: string): string {
    const match = new RegExp(`${selector}\\s*\\{([^}]*)\\}`).exec(src);
    expect(match, `no rule for ${selector}`).not.toBeNull();
    return match![1] ?? '';
  }

  it('§18.5b: on mobile the agent avatar leaves the row (display:none + gap:0) so the text starts at the avatar\u2019s former x; desktop keeps avatar + gap', () => {
    const src = readFileSync(MESSAGE_TURN_PATH, 'utf8');
    const mobile = mobileBlock(src, 'MessageTurn.svelte');
    // the avatar leaves the row; the gap collapses with it
    expect(mobile).toMatch(/\.agent \.avatar\s*\{[^}]*display:\s*none/);
    expect(mobile).toMatch(/\.agent\s*\{[^}]*gap:\s*0/);
    // desktop is UNCHANGED: the base rules keep the flex row geometry —
    // 20px pixel-agent avatar, flex:none, the --nt-space-2 gap — and the
    // avatar drop lives ONLY in the mobile block
    const agentRule = firstRule(src, '\\.agent');
    expect(agentRule).toMatch(/display:\s*flex/);
    expect(agentRule).toMatch(/gap:\s*var\(--nt-space-2\)/);
    const avatarRule = firstRule(src, '\\.agent \\.avatar');
    expect(avatarRule).toMatch(/flex:\s*none/);
    expect(avatarRule).not.toMatch(/display:\s*none/);
    // §23.5: the avatar carries the favicon's pixel agent (static,
    // decorative) — the gradient disc is gone
    expect(src).toMatch(/<img src=\{agentIcon\} alt="" width="20" height="20" \/>/);
    expect(src).not.toMatch(/GradientLogo/);
    expect(src).not.toMatch(/--accent-purple/);
  });

  it('§18.5c: on mobile .md pre gains max-width:100% (the code scrolls inside the block); the desktop pre carries no width cap', () => {
    const src = readFileSync(MESSAGE_TURN_PATH, 'utf8');
    const mobile = mobileBlock(src, 'MessageTurn.svelte');
    expect(mobile).toMatch(/\.md :global\(pre\)\s*\{[^}]*max-width:\s*100%/);
    // the §17.6 pin holds: overflow-x: auto is ON the pre (inside the
    // block, per Concept §17.5.3 — the block narrows, the CODE scrolls)
    // There are exactly TWO pre rules — the base (desktop) and the mobile
    // cap; the base one carries the scroll and NO width cap.
    const preRules = [...src.matchAll(/\.md :global\(pre\)\s*\{([^}]*)\}/g)].map(
      (m) => m[1] ?? ''
    );
    expect(preRules).toHaveLength(2);
    const basePre = preRules.find((body) => !/max-width/.test(body));
    expect(basePre).toBeTruthy();
    expect(basePre ?? '').toMatch(/overflow-x:\s*auto/);
    // the cap lives ONLY in the mobile rule
    expect(preRules.filter((body) => /max-width/.test(body))).toHaveLength(1);
  });

  it('§18.5d: on mobile ToolCallRow scrolls horizontally in its own row (overflow-x:auto + min-width:0) with NO visual restyle; desktop keeps the ellipsis clamp', () => {
    const src = readFileSync(TOOL_CALL_ROW_PATH, 'utf8');
    const mobile = mobileBlock(src, 'ToolCallRow.svelte');
    // the pinned scroll affordance — exactly the three releases
    expect(mobile).toMatch(/\.toolrow\s*\{[^}]*overflow-x:\s*auto/);
    expect(mobile).toMatch(/\.toolrow\s*\{[^}]*min-width:\s*0/);
    expect(mobile).toMatch(/\.head\s*\{[^}]*max-width:\s*none/);
    expect(mobile).toMatch(/\.summary\s*\{[^}]*overflow:\s*visible/);
    expect(mobile).toMatch(/\.summary\s*\{[^}]*text-overflow:\s*clip/);
    // style-neutrality assertion: the mobile block changes ONLY the
    // overflow behavior — no color/font-face/background/padding/border/
    // cursor/outline/shadow declaration may appear in it ("without
    // changing their styles in any way", Concept §17.5.4)
    expect(mobile).not.toMatch(/color|font-|background|padding|border|cursor|outline|shadow/);
    // the desktop clamp + visual styles are untouched (the FIRST rule
    // occurrence for each selector is the base declaration block)
    const headRule = firstRule(src, '\\.head');
    expect(headRule).toMatch(/max-width:\s*100%/);
    expect(headRule).toMatch(/font-family:\s*var\(--nt-font-mono\)/);
    expect(headRule).toMatch(/font-size:\s*13px/);
    expect(headRule).toMatch(/padding:\s*2px var\(--nt-space-2\)/);
    expect(headRule).toMatch(/cursor:\s*pointer/);
    const summaryRule = firstRule(src, '\\.summary');
    expect(summaryRule).toMatch(/overflow:\s*hidden/);
    expect(summaryRule).toMatch(/text-overflow:\s*ellipsis/);
    expect(summaryRule).toMatch(/white-space:\s*nowrap/);
    expect(firstRule(src, '\\.head:hover')).toMatch(/background:\s*var\(--bg-overlay\)/);
    expect(firstRule(src, '\\.head:focus-visible')).toMatch(
      /outline:\s*2px solid var\(--accent-blue\)/
    );
    // the expanded raw panel keeps its own scroll (unchanged, §18.5d)
    expect(firstRule(src, '\\.panel pre')).toMatch(/overflow:\s*auto/);
  });
});

/* --- §19 pass-5 pins (DESIGN §19.0–§19.4) -------------------------------- */
/* happy-dom cannot compute media queries or layout — scrollWidth/
 * scrollHeight are not derivable, so both-viewport and long-content
 * geometric truths (§19.3 AC 1–7) are pinned as SOURCE rules (the CSS the
 * browser will apply); the live geometric verification is the pre-event
 * manual smoke at a phone viewport with a long chat (the owner's §18.3
 * protocol). The BUG 1 root cause (§19.0.1): .text-col's align-items:
 * flex-start sizes .agent .text.md to fit-content, flooring at the
 * min-content width (inflated by the fenced pre's longest line and by any
 * unbreakable string — break-word does not reduce min-content); the fix
 * is the definite width: 100% + the anywhere min-content upgrade. The
 * BUG 2 root cause (§19.0.2): the bounded flex column is statically
 * complete — pinned per link so it cannot reappear silently; the shell's
 * dynamic-viewport keying is the surviving link class (the driver + gate
 * pins live in tests/app-height.test.ts). */
describe('§19 pass-5 pins (DESIGN §19.4) — overflow root causes + the bounded chain', () => {
  const MESSAGE_TURN_PATH = join(WEB_ROOT, 'src/lib/components/notext/sessions/MessageTurn.svelte');
  const TOOL_CALL_ROW_PATH = join(WEB_ROOT, 'src/lib/components/notext/sessions/ToolCallRow.svelte');
  const TRANSCRIPT_PATH = join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte');
  const PAGE_PATH = join(WEB_ROOT, 'src/routes/harness-old/+page.svelte');
  const LAYOUT_PATH = join(WEB_ROOT, 'src/routes/harness-old/+layout.svelte');

  /** The FIRST `{rule} {…}` occurrence in the source. */
  function firstRule(src: string, selector: string): string {
    const match = new RegExp(`${selector}\\s*\\{([^}]*)\\}`).exec(src);
    expect(match, `no rule for ${selector}`).not.toBeNull();
    return match![1] ?? '';
  }

  it('§19.1: the agent .md container carries the DEFINITE width:100% (killing the fit-content/min-content flooring from .text-col align-items:flex-start) and BOTH .md containers wrap anywhere (break-word gone)', () => {
    const src = readFileSync(MESSAGE_TURN_PATH, 'utf8');
    // comments stripped: the pins read RULES, and the fix rationale
    // comments legitimately MENTION the superseded value.
    const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
    // the definite width is ON the agent .md rule (and min-width: 0 stays)
    const agentMd = firstRule(css, '\\.agent \\.text\\.md');
    expect(agentMd).toMatch(/(?<![-\w])width:\s*100%\s*;/);
    expect(agentMd).toMatch(/min-width:\s*0/);
    // BOTH containers: overflow-wrap: anywhere — the min-content upgrade
    expect(agentMd).toMatch(/overflow-wrap:\s*anywhere/);
    const userMd = firstRule(css, '\\.user \\.text\\.md');
    expect(userMd).toMatch(/overflow-wrap:\s*anywhere/);
    // break-word is GONE (the anywhere upgrade replaced it everywhere)
    expect(css).not.toMatch(/overflow-wrap:\s*break-word/);
    // the documented mechanism stays in place: .text-col keeps
    // align-items: flex-start (§19.1 item 4 — the width fix makes it
    // harmless; the copy-row stays fit-content by design)
    const textCol = firstRule(css, '\\.text-col');
    expect(textCol).toMatch(/align-items:\s*flex-start/);
    // the §18.5c mobile pre cap is RETAINED — now truly relative to a
    // bounded container (its own pin above asserts the two-rule structure)
  });

  it('§19.1/§19.3 AC 1: NO overflow-x:hidden masking anywhere in the sessions chain — the ONLY horizontal scrolls are the sanctioned inner ones (.md pre, ToolCallRow toolrow, chips row), all overflow-x:auto', () => {
    const chain = [
      MESSAGE_TURN_PATH,
      TRANSCRIPT_PATH,
      TOOL_CALL_ROW_PATH,
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Composer.svelte'),
      join(WEB_ROOT, 'src/lib/components/notext/sessions/SessionChipRow.svelte'),
      join(WEB_ROOT, 'src/lib/components/notext/sessions/AgentHeader.svelte'),
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ThinkingIndicator.svelte'),
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      PAGE_PATH,
      LAYOUT_PATH
    ];
    for (const path of chain) {
      expect(readFileSync(path, 'utf8'), path).not.toMatch(/overflow-x:\s*hidden/);
    }
    // the sanctioned inner scrolls keep their auto (never hidden):
    // the fenced pre (code scrolls inside the block)…
    expect(readFileSync(MESSAGE_TURN_PATH, 'utf8')).toMatch(
      /\.md :global\(pre\)\s*\{[^}]*overflow-x:\s*auto/
    );
    // …the mobile command row…
    expect(readFileSync(TOOL_CALL_ROW_PATH, 'utf8')).toMatch(/overflow-x:\s*auto/);
    // …and the session chip row.
    expect(readFileSync(join(WEB_ROOT, 'src/lib/components/notext/sessions/SessionChipRow.svelte'), 'utf8')).toMatch(
      /overflow-x:\s*auto/
    );
  });

  it('§19.2: the bounded column chain is pinned PER LINK — .dialog/.transcript-area/.transcript/.scroller all flex:1 + min-height:0, .composer-area flex:none — and the pane keeps its scroll (§13.3.1, untouched)', () => {
    const page = readFileSync(PAGE_PATH, 'utf8');
    const dialog = firstRule(page, '\\.dialog');
    expect(dialog).toMatch(/(?<![-\w])flex:\s*1/);
    expect(dialog).toMatch(/min-height:\s*0/);
    const area = firstRule(page, '\\.transcript-area');
    expect(area).toMatch(/(?<![-\w])flex:\s*1/);
    expect(area).toMatch(/min-height:\s*0/);
    expect(area).toMatch(/min-width:\s*0/);
    const composer = firstRule(page, '\\.composer-area');
    expect(composer).toMatch(/(?<![-\w])flex:\s*none/);
    const transcript = readFileSync(TRANSCRIPT_PATH, 'utf8');
    const tRule = firstRule(transcript, '\\.transcript');
    expect(tRule).toMatch(/(?<![-\w])flex:\s*1/);
    expect(tRule).toMatch(/min-height:\s*0/);
    const scroller = firstRule(transcript, '\\.scroller');
    expect(scroller).toMatch(/(?<![-\w])flex:\s*1/);
    expect(scroller).toMatch(/min-height:\s*0/);
    expect(scroller).toMatch(/overflow-y:\s*auto/);
    // the pane stays the scroll container (Agents/Settings scroll it) —
    // §19.2 does not touch it, and NO overflow:hidden masking appears
    const layout = readFileSync(LAYOUT_PATH, 'utf8');
    expect(firstRule(layout, '\\.pane')).toMatch(/overflow-y:\s*auto/);
  });

  it('§19.4 item 5 (structural DOM pin): the dialog renders the bounded ancestor chain section.dialog > div.transcript-area > div.transcript > div.scroller > div.turn around a MessageTurn, and the composer area is the dialog\u2019s LAST flow child', async () => {
    // the state-C seed (the store is the layout/list source of truth) +
    // the ?chat= deep link that loads the fixed transcript
    state.chats = [chat('c1', '2026-12-02T10:00:00Z')];
    chats.set(state.chats);
    chatsStatus.set('ready');
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const dialog = document.querySelector('section.dialog');
    expect(dialog).toBeTruthy();
    // §TWO-LEVEL CHAT (2026-12-09): the transcript chain is INSIDE the
    // level 1 layer (.chat-layer), and the composer area lives in the
    // level 2 layer (.composer-layer) — the two fixed siblings of
    // section.dialog.
    const chatLayer = dialog?.querySelector(':scope > div.chat-layer');
    expect(chatLayer).toBeTruthy();
    const composerLayer = dialog?.querySelector(':scope > div.composer-layer');
    expect(composerLayer).toBeTruthy();
    const area = chatLayer?.querySelector(':scope > div.transcript-area');
    expect(area).toBeTruthy();
    const transcript = area?.querySelector(':scope > div.transcript');
    expect(transcript).toBeTruthy();
    const scroller = transcript?.querySelector(':scope > div.scroller');
    expect(scroller).toBeTruthy();
    const turn = scroller?.querySelector(':scope > div.turn');
    expect(turn).toBeTruthy();
    expect(turn?.querySelector(':scope .text.md')).toBeTruthy();
    // the composer area rides the level 2 layer; the level 1 layer ends
    // with the footer placeholder (the input block's reserved spot)
    const composerArea = composerLayer?.querySelector(':scope > div.composer-area');
    expect(composerArea).toBeTruthy();
    expect(chatLayer?.querySelector(':scope > div.composer-footer')).toBeTruthy();
    const layerChildren = [...(composerLayer?.children ?? [])];
    expect(layerChildren[layerChildren.length - 1]).toBe(composerArea);
  });

  it('§19.4 item 6a (long-content fixture): a 200-character unbreakable string renders INSIDE the pinned .agent .text.md container — the source rules rendering it are the §19.1 set (the geometry itself is the manual smoke)', () => {
    render(MessageTurn, { kind: 'agent', content: `token ${'x'.repeat(200)} end` });
    const md = document.querySelector('.agent > .text-col > .text.md');
    expect(md).toBeTruthy();
    expect(md?.textContent).toContain('x'.repeat(200));
    // the container the fixture rendered into is the one the §19.1 rules
    // style (width: 100% + anywhere — asserted on the component SOURCE,
    // since happy-dom derives no computed layout)
    const src = readFileSync(MESSAGE_TURN_PATH, 'utf8');
    const agentMd = firstRule(src, '\\.agent \\.text\\.md');
    expect(agentMd).toMatch(/(?<![-\w])width:\s*100%\s*;/);
    expect(agentMd).toMatch(/overflow-wrap:\s*anywhere/);
  });

  it('§19.4 item 6b (long-content fixture): a fenced block with a 200-column line renders INSIDE the pre whose inner scroll is pinned — the block narrows to the container and the code scrolls inside', () => {
    render(MessageTurn, { kind: 'agent', content: `\`\`\`\n${'c'.repeat(200)}\n\`\`\`` });
    const pre = document.querySelector('.agent > .text-col > .text.md pre');
    expect(pre).toBeTruthy();
    expect(pre?.textContent).toContain('c'.repeat(200));
    // the pre the fixture rendered into is the one with the pinned inner
    // scroll (the source rule; the geometry is the manual smoke)
    const src = readFileSync(MESSAGE_TURN_PATH, 'utf8');
    expect(src).toMatch(/\.md :global\(pre\)\s*\{[^}]*overflow-x:\s*auto/);
  });
});

/* ------------------------------------------------------------------ */
/* DESIGN §21 (pass 7; Concept §20): the owner's verbatim caption       */
/* with the RANDOM QUESTION — picked ONCE per ChatEmptyState mount (the */
/* page keys the backdrop on the active session so every empty-state    */
/* appearance re-rolls), rendered as a real inline <button> with        */
/* pointer-events:auto (the ONLY interactive element in the decorative  */
/* overlay), accent token ONLY, never underlined; clicking it (and ONLY */
/* it) sends the question VERBATIM (its own trailing ? — the template    */
/* adds none) through the page's normal send flow.                     */
/* ------------------------------------------------------------------ */

describe('§21 — the random question (per-mount pick, button wiring, click-outside guard)', () => {
  beforeEach(() => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z', 'Empty')]);
    state.detailByChat['c-empty'] = [];
    pageMock.url = new URL('http://localhost/harness-old?chat=c-empty');
  });

  it('§20.6 AC 13: each ChatEmptyState MOUNT picks FRESH (mocked rng) — two mounts with different picks render DIFFERENT questions, and the pick does NOT change while the backdrop stays mounted (not per user/session)', async () => {
    pickQueue.enabled = true;
    pickQueue.queue = ['Who can I discuss my startup with?'];
    render(Page);
    await waitFor(() => {
      expect(queryQuestionButton()?.textContent).toBe('Who can I discuss my startup with?');
    });
    // while the backdrop stays mounted the pick does NOT change — a
    // later scripted pick sits unused and an unrelated update re-render
    // keeps the same question
    pickQueue.queue = ['Who can recommend a marketer?'];
    await tick();
    expect(queryQuestionButton()?.textContent).toBe('Who can I discuss my startup with?');
    cleanup();
    // the second mount re-rolls (a fresh pick per render)
    pickQueue.queue = ['Who can recommend a marketer?'];
    render(Page);
    await waitFor(() => {
      expect(queryQuestionButton()?.textContent).toBe('Who can recommend a marketer?');
    });
  });

  it('§20.6 AC 13 (the #key pin): the page keys the backdrop instance on the active session ({#key activeChatId ?? \u0027none\u0027}) so every empty-state appearance remounts and re-rolls', async () => {
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'),
      'utf8'
    );
    // the key wraps the emptyStateVisible if-block, keyed on the active
    // session id ('none' with no session)
    expect(pageSrc).toMatch(/\{#key\s+activeChatId \?\? 'none'\s*\}\s*\{#if emptyStateVisible\}/);
  });

  it('§22.4.4 (EN): the caption renders the re-worded copy VERBATIM — {name} reinstated ("Hi! I\'m Ada."), the glue lead For example: , the question (its own ?) rendered bare after it (the no-quotes owner directive 2026-12-07)', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    const button = queryQuestionButton() as HTMLButtonElement;
    // the button's text is the question VERBATIM (it ends with its own
    // ?; the template adds none — §21.2a); everything else in the
    // caption stays plain text
    expect(button.textContent).toMatch(/^\S.*\?$/s);
    // the head text node precedes the glue span inside the caption (the
    // outro text node is EMPTY since the no-quotes owner directive
    // 2026-12-07 — it is filtered out by the non-empty check)
    const caption = queryCaption() as HTMLElement;
    const nodes = [...caption.childNodes].filter(
      (n) => n.nodeType === 3 && (n.textContent ?? '').length > 0
    ) as Text[];
    expect(nodes.map((n) => n.textContent ?? '')).toEqual([
      emptyStateCaptionParts('en', 'Ada').head
    ]);
    expect(emptyStateCaptionParts('en', 'Ada').outro).toBe('');
    // §22.4.4: the head renders VERBATIM ({name} RETIRED — the
    // 2026-12-10 owner wording no longer names the agent)
    expect(nodes[0]?.textContent).toBe(
      'Hi! I can help you find useful contacts, new acquaintances or suitable business partners! '
    );
    // §22.4.2: the glue is a real DOM span — ONE .glue wrapping the lead
    // AND the rotator (both question face buttons); the lead carries the
    // colon (the structural trailing-colon guarantee; the question
    // renders bare after it — no quotes, owner directive 2026-12-07)
    const glue = caption.querySelector('span.glue');
    expect(glue).not.toBeNull();
    expect(glue?.textContent?.startsWith('Just ask: ')).toBe(true);
    expect(glue?.querySelector('.rotator')).not.toBeNull();
    expect(glue?.querySelectorAll('.empty-question')).toHaveLength(2);
    // §22.4.2(iii): the markup adjacency — {head}<span class="glue">{
    // lead}<span … no whitespace text nodes at the glued seams
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(
      /class="empty-caption"[\s\S]{0,120}>\{head\}<span class="glue">\{lead\}<span/
    );
    // the owner's 2026-12-07 line-break directive: «Например:» /
    // "For example:" ends the intro line (the line ABOVE) — the
    // question starts its OWN line below (the rotator is a block
    // inside the glue span)
    const rotatorRule = emptyStateSrc.match(/(?<=^|\n)\s*\.rotator\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rotatorRule).toMatch(/(?<![-\w])display:\s*block;/);
    // the caption is real readable text (not aria-hidden)
    expect(caption.getAttribute('aria-hidden')).toBeNull();
  });

  it('§22.4.4 (RU): the owner wording renders VERBATIM in RU with the seeded pair — head + lead + front question + folded question + outro, exactly (both locales verified)', async () => {
    const frontQuestion = 'Кто может стать наставником?';
    const foldedQuestion = 'Кто разбирается в недвижимости?';
    pickQueue.enabled = true;
    pickQueue.queue = [frontQuestion, foldedQuestion];
    setLocale('ru');
    try {
      render(Page);
      const question = await waitFor(() => readQuestion('ru'));
      expect(question).toBe(frontQuestion);
      expect(QUESTIONS_RU).toContain(question);
      // the caption text reads head + lead + the two face questions +
      // outro — the owner's wording character-for-character (the folded
      // face's question sits between the front one and the caption's end)
      const caption = queryCaption() as HTMLElement;
      const parts = emptyStateCaptionParts('ru', 'Ada');
      expect(caption.textContent).toBe(
        parts.head + parts.lead + frontQuestion + foldedQuestion + parts.outro
      );
      expect(caption.textContent?.startsWith('Привет! Помогу найти')).toBe(true);
      expect(caption.textContent).toContain('Помогу найти полезные контакты');
      // the glue lead in RU (the 2026-12-10 owner wording)
      const glue = caption.querySelector('span.glue');
      expect(glue?.textContent?.startsWith('Просто спроси: ')).toBe(true);
      // the front question follows the lead IMMEDIATELY inside the glue
      // span (the structural colon+first-word join, §22.4.2)
      expect(caption.textContent).toContain('Просто спроси: ' + frontQuestion);
    } finally {
      setLocale('en');
      pickQueue.enabled = false;
      pickQueue.queue = [];
    }
  });

  it('§21.1 AC 2 (the LIVE-WIRING test): a NATIVE button.click() on the rendered question fires the send through the REAL DOM event path — the POST payload equals the clicked question VERBATIM (its own trailing ?); the composer textarea stays empty', async () => {
    render(Page);
    const question = await waitFor(() => readQuestion());
    // NATIVE HTMLElement.click() — a real, bubbling click event through
    // the actual DOM event path (resolving Svelte 5's delegated handler
    // from the live target chain), NOT a direct dispatchEvent on the
    // element (the pass-6 divergence: dispatch bypasses nothing here —
    // the handler chain itself is what the device also resolves once
    // the stacking is fixed, §21.1)
    (queryQuestionButton() as HTMLButtonElement).click();
    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-empty')
      ).toBe(true);
    });
    const post = calls.find(
      (c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-empty'
    );
    expect((post?.body as { message?: string })?.message).toBe(question); // VERBATIM
    // the composer textarea is NOT filled by the click
    expect((screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement).value).toBe('');
    // the question went through the optimistic first-message flight:
    // the pending bubble renders immediately (the backdrop hides)
    expect(screen.getByText(question)).toBeTruthy();
    expect(document.querySelector('.empty-overlay')).toBeNull();
  });

  it('§21.1 AC 2 (create-first): with NO session active a NATIVE button.click() runs the SAME createFirst flight a typed message would (POST /chats with the question as the title, verbatim)', async () => {
    // the pick is SEEDED (a ≤48-char question): the createFirst flight
    // pins the title as the first ~48 chars of the message (§14.4.3) —
    // with the unseeded random pick a longer question made the verbatim
    // title assertion randomly fail (a pre-existing flake this rewrite
    // removes without touching the pinned flight mechanics)
    pickQueue.enabled = true;
    pickQueue.queue = ['Who can I discuss my startup with?'];
    chats.set([]);
    state.chats = [];
    pageMock.url = new URL('http://localhost/harness-old');
    render(Page);
    const question = await waitFor(() => readQuestion());
    (queryQuestionButton() as HTMLButtonElement).click();
    await waitFor(() => {
      const create = calls.find((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats');
      expect(create).toBeTruthy();
      expect((create?.body as { title?: string })?.title).toBe(question);
      const post = calls.find(
        (c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-new'
      );
      expect((post?.body as { message?: string })?.message).toBe(question);
    });
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness-old?chat=c-new', { replaceState: true });
    });
  });

  it('§21.1 (supplementary): the dispatch-level pin is RETAINED — fireEvent.click (a direct dispatch on the button, the pass-6 style) also sends the question VERBATIM (it pins the handler chain; the native click above pins the live wiring)', async () => {
    render(Page);
    const question = await waitFor(() => readQuestion());
    // the button is grabbed THROUGH a waitFor and the click is AWAITED:
    // a straggler store write from the previous test's async tail can
    // unmount the intro (stage → boot) right after the first waitFor —
    // the unawaited click then rejected against a detached element as an
    // UNHANDLED REJECTION (vitest exited 1 with every test green — the
    // docs/bugs/ci-harness-kb-absolute-1.log red round); awaiting turns
    // any remaining race into a real, attributable test failure
    const questionButton = await waitFor(() => {
      const el = queryQuestionButton();
      expect(el, 'the front question face disappeared before the click').not.toBeNull();
      return el;
    });
    await fireEvent.click(questionButton as HTMLButtonElement);
    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-empty')
      ).toBe(true);
    });
    const post = calls.find(
      (c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c-empty'
    );
    expect((post?.body as { message?: string })?.message).toBe(question);
  });

  it('§20.6 AC 15: clicking anywhere OUTSIDE the question (the intro/outro caption text, the mascot, the overlay) does NOT send a message — the overlay keeps pointer-events:none and the question button is the only pointer-events:auto element', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    // the mount's loadChats round trip transiently flips chatsStatus to
    // 'loading' (stage → boot) and UNMOUNTS the intro right after it
    // first renders; the clicks re-grab each target through a waitFor
    // and are awaited — the unawaited variants rejected against the
    // detached elements as UNHANDLED REJECTIONS (vitest exited 1 with
    // every test green — docs/bugs/ci-harness-kb-absolute-1.log)
    const clickWhenPresent = async (selector: string): Promise<void> => {
      await waitFor(() => {
        expect(document.querySelector(selector), selector).not.toBeNull();
      });
      await fireEvent.click(document.querySelector(selector) as HTMLElement);
    };
    await clickWhenPresent('.empty-caption'); // the caption <p>
    await clickWhenPresent('.empty-inner');
    await clickWhenPresent('.empty-overlay');
    await clickWhenPresent('.empty-overlay img'); // the mascot (an <img> — the old inline svg is gone from ChatEmptyState)
    await tick();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    // source pins: the overlay is click-through, the button re-enabled
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(/\.empty-overlay\s*\{[^}]*pointer-events:\s*none/);
    expect(emptyStateSrc).toMatch(/\.empty-question\s*\{[^}]*pointer-events:\s*auto/);
  });

  it('§20.6 AC 16: the question is a real <button> styled with the ACCENT TOKEN ONLY — var(--accent-blue), NO underline in any state, inline with inherited metrics, the §7 focus ring, cursor pointer', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    const button = queryQuestionButton() as HTMLButtonElement;
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-hidden')).toBeNull();
    // the accessible name is the question text (verbatim — its own ?)
    expect(button.textContent).toBe(readQuestion());
    // the §20.3.3 style pins at source level (happy-dom computes no
    // Svelte scoped styles)
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = css.match(/\.empty-question\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/pointer-events:\s*auto/);
    expect(rule).toMatch(/display:\s*inline/);
    expect(rule).toMatch(/background:\s*none/);
    expect(rule).toMatch(/border:\s*none/);
    expect(rule).toMatch(/padding:\s*0/);
    expect(rule).toMatch(/margin:\s*0/);
    expect(rule).toMatch(/font:\s*inherit/);
    expect(rule).toMatch(/cursor:\s*pointer/);
    // ACCENT TOKEN ONLY — no raw hex, no other color token anywhere in
    // the button rules
    expect(rule).toMatch(/color:\s*var\(--accent-blue\)/);
    expect(rule).not.toMatch(/#[0-9a-fA-F]{3,8}/);
    expect(rule).not.toMatch(/var\(--(?!accent-blue)[^)]*\)/);
    // NEVER underlined in any state
    expect(rule).toMatch(/text-decoration:\s*none/);
    expect(css).not.toMatch(/\.empty-question[^{]*:hover/);
    expect(css).not.toMatch(/\.empty-question[^{]*text-decoration:\s*(?!none)/);
    // the §7 focus ring on :focus-visible
    const focusRule = css.match(/\.empty-question:focus-visible\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(focusRule).toMatch(/outline:\s*2px solid var\(--accent-blue\)/);
    expect(focusRule).toMatch(/box-shadow:\s*var\(--nt-focus-ring\)/);
  });

  it('§20.6 AC 18 (the module seam): the caption lives only in emptyStateCopy.ts and the questions only in questions.ts — neither module fetches, persists or POSTs; the rendering path consumes only the pinned signatures', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'),
      'utf8'
    );
    // the page does NOT import the questions module — the component's
    // randomQuestion contract is the only rendering-path dependency
    expect(pageSrc).not.toMatch(/randomQuestion|QUESTIONS_/);
    expect(pageSrc).toMatch(/emptyStateCaptionParts/);
    const copySrc = readFileSync(
      join(WEB_ROOT, 'src/lib/notext/emptyStateCopy.ts'),
      'utf8'
    ).replace(/\/\*[\s\S]*?\*\//g, ''); // comments stripped (the seam rationale mentions a future fetch)
    expect(copySrc).not.toMatch(/\bfetch\b|localStorage|sessionStorage|\.post\(/);
    // and the question is NOT persisted anywhere except as the sent
    // message (covered by the storage inventory: no new notext.* key)
    const keys = Object.keys(localStorage);
    expect(keys.filter((k) => k.startsWith('notext.onboarded'))).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* DESIGN §22.4.1 (pass 8; Concept §21.4.1): the 10 s question ROTATION —*/
/* a 3D cube flip on the repo Poller (10 s interval, visibility-skip    */
/* tick, NO queue buildup), the mirrored downward sign pair, the        */
/* role swap + one-frame transition suppression after each flip, and    */
/* the instant swap under prefers-reduced-motion. Component-level tests */
/* with FAKE TIMERS + a seeded `questions` array (production callers    */
/* omit it); the source pins carry the CSS 3D mechanics happy-dom       */
/* cannot evaluate.                                                     */
/* ------------------------------------------------------------------ */

describe('§22.4.1 — the 3D cube question rotation (10 s Poller, visibility-skip, role swap)', () => {
  const ROTATE_MS = 10_000;
  const FLIP_MS = 600;

  const renderRotator = (questions: string[]) =>
    render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask: () => {},
      questions
    });

  const frontFace = (): HTMLButtonElement | null =>
    document.querySelector('.empty-question.front');
  const facesEl = (): HTMLElement => document.querySelector('.faces') as HTMLElement;

  /** happy-dom stub of document.visibilityState (a configurable own
   * getter shadows the prototype's; pass undefined to restore). */
  const setVisibility = (value: string | null): void => {
    if (value === null) {
      delete (document as unknown as Record<string, unknown>).visibilityState;
      return;
    }
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => value
    });
  };

  afterEach(() => {
    setVisibility(null);
  });

  it('the question changes every 10 s while the tab is visible — two intervals → two changes (fake-timer test); each change is a FRESH pick', async () => {
    vi.useFakeTimers();
    try {
      // the mount consumes TWO seeds (both faces); each tick picks fresh
      const { unmount } = renderRotator([
        'Q one?',
        'Q two?',
        'Q three?',
        'Q four?',
        'Q five?'
      ]);
      expect(frontFace()?.textContent).toBe('Q one?');
      // interval 1: the fresh pick ('Q three?') is written into the folded
      // face and the flip runs; the swap completes 600ms later
      await vi.advanceTimersByTimeAsync(ROTATE_MS);
      expect(frontFace()?.textContent).toBe('Q one?'); // mid-flip: the front ROLE has not swapped yet
      await vi.advanceTimersByTimeAsync(FLIP_MS);
      expect(frontFace()?.textContent).toBe('Q three?');
      // interval 2 → the second change
      await vi.advanceTimersByTimeAsync(ROTATE_MS + FLIP_MS);
      expect(frontFace()?.textContent).toBe('Q four?');
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('the mid-flip mechanics (pinned, §22.4.1): during the 600ms the .faces solid carries the flipping class (the downward rotateX(-90deg) target) and the incoming question sits in the folded face; after the transition the roles swap and the solid resets to rest with the transition suppressed', async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderRotator(['Q one?', 'Q two?', 'Q three?']);
      expect(frontFace()?.textContent).toBe('Q one?');
      await vi.advanceTimersByTimeAsync(ROTATE_MS);
      // mid-flip: the solid is flipped, the incoming face holds the new
      // pick, exactly ONE face still carries the front role
      expect(facesEl()?.className).toContain('flipping');
      expect(facesEl()?.className).not.toContain('no-anim');
      expect(document.querySelectorAll('.empty-question').length).toBe(2);
      expect(document.querySelectorAll('.empty-question')[1]?.textContent).toBe('Q three?');
      expect(document.querySelectorAll('.face.front')).toHaveLength(1);
      // after the swap: rest state — flipping off, the roles swapped
      // (the incoming face is now .front), no-anim re-enabled for the
      // next flip
      await vi.advanceTimersByTimeAsync(FLIP_MS + 50);
      expect(facesEl()?.className).not.toContain('flipping');
      expect(facesEl()?.className).not.toContain('no-anim');
      expect(frontFace()?.textContent).toBe('Q three?');
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('visibility-skip (§21.8, NO queue buildup): while the tab is hidden the ticks SKIP (zero changes), and after the tab returns the next change happens at the first tick ≤10 s later', async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderRotator(['Q one?', 'Q two?', 'Q three?']);
      expect(frontFace()?.textContent).toBe('Q one?');
      setVisibility('hidden');
      await vi.advanceTimersByTimeAsync(ROTATE_MS * 3);
      expect(frontFace()?.textContent).toBe('Q one?'); // zero changes while hidden
      expect(document.querySelectorAll('.empty-question').length).toBe(2); // no queue — the solid always holds TWO faces
      // the tab returns: the next change at the first tick ≤10 s later
      setVisibility('visible');
      await vi.advanceTimersByTimeAsync(ROTATE_MS);
      await vi.advanceTimersByTimeAsync(FLIP_MS);
      expect(frontFace()?.textContent).toBe('Q three?');
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('the interval stops on unmount (the Poller start/stop pin) — no ticks, no changes after the component is gone', async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderRotator(['Q one?', 'Q two?', 'Q three?']);
      await vi.advanceTimersByTimeAsync(ROTATE_MS + FLIP_MS);
      expect(frontFace()?.textContent).toBe('Q three?');
      unmount();
      await vi.advanceTimersByTimeAsync(ROTATE_MS * 5);
      expect(document.querySelector('.empty-question')).toBeNull(); // nothing re-renders
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('ONLY the question animates/re-renders (§21.8): the head, lead and outro text nodes keep their DOM IDENTITY across a rotation (the static siblings are never re-rendered)', async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = renderRotator(['Q one?', 'Q two?', 'Q three?']);
      const caption = document.querySelector('.empty-caption') as HTMLElement;
      const before = [...caption.childNodes].filter((n) => n.nodeType === 3) as Text[];
      expect(before.map((n) => n.textContent)).toEqual(['Hi! ', '']);
      expect(before.length).toBe(2); // the lead lives INSIDE the glue span
      const glueLead = caption.querySelector('.glue')?.childNodes[0] as Text;
      expect(glueLead.textContent).toBe('For example: ');
      await vi.advanceTimersByTimeAsync(ROTATE_MS + FLIP_MS);
      expect(frontFace()?.textContent).toBe('Q three?');
      const after = [...caption.childNodes].filter((n) => n.nodeType === 3) as Text[];
      // the SAME node objects — a render-count/DOM-identity pin
      expect(after[0]).toBe(before[0]);
      expect(after[1]).toBe(before[1]);
      expect((caption.querySelector('.glue')?.childNodes[0] as Text) === glueLead).toBe(true);
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('at rest exactly ONE face is front-most and the click affordance survives the 3D transform — the NATIVE button.click() on the rendered front face fires onask with the question VERBATIM', async () => {
    const onask = vi.fn();
    render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask,
      questions: ['Who can I discuss my startup with?', 'Q two?', 'Q three?']
    });
    expect(document.querySelectorAll('.face.front')).toHaveLength(1);
    const question = frontFace()?.textContent ?? '';
    expect(question).toBe('Who can I discuss my startup with?');
    (frontFace() as HTMLButtonElement).click(); // NATIVE click (transform-agnostic)
    await vi.waitFor(() => {
      expect(onask).toHaveBeenCalledWith(question);
    });
  });

  it('the CSS 3D mechanics are pinned at source level (happy-dom evaluates no transforms): the preserve-3d grid solid, the backface-hidden faces on ONE shared grid cell (zero layout shift), the 600ms transition, the perspective wrapper, the MIRRORED downward sign pair and the one-frame suppression class', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
    // the solid
    expect(css).toMatch(/\.faces\s*\{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.faces\s*\{[^}]*transform-style:\s*preserve-3d/);
    expect(css).toMatch(
      /\.faces\s*\{[^}]*transition:\s*transform 600ms cubic-bezier\(0\.4,\s*0,\s*0\.2,\s*1\)/
    );
    // the mirrored DOWNWARD sign pair (§22.4.1 sanctions the mirror: the
    // literal reference pair read upward — the acceptance is behavioral,
    // "the outgoing exits downward, the incoming enters from above")
    expect(css).toMatch(/\.faces\.flipping\s*\{[^}]*transform:\s*rotateX\(-90deg\)/);
    expect(css).toMatch(
      /\.face:not\(\.front\)\s*\{[^}]*transform:\s*rotateX\(90deg\)\s*translateZ\(var\(--face-d,\s*0px\)\)/
    );
    expect(css).toMatch(
      /\.face\s*\{[^}]*transform:\s*rotateX\(0deg\)\s*translateZ\(var\(--face-d,\s*0px\)\)/
    );
    // the faces share ONE grid cell — the container's height is the MAX
    // of the two questions' natural heights (zero layout shift)
    expect(css).toMatch(/\.face\s*\{[^}]*grid-area:\s*1\s*\/\s*1/);
    expect(css).toMatch(/\.face\s*\{[^}]*backface-visibility:\s*hidden/);
    // the perspective wrapper is a BLOCK inside the flowing caption (the
    // owner's 2026-12-07 line-break directive: «Например:» / "For
    // example:" ends the intro line — the question starts its own line)
    expect(css).toMatch(/\.rotator\s*\{[^}]*display:\s*block/);
    expect(css).toMatch(/\.rotator\s*\{[^}]*perspective:\s*600px/);
    // the one-frame suppression class
    expect(css).toMatch(/\.faces\.no-anim\s*\{[^}]*transition:\s*none/);
    // the fold radius is measured (half the face height, plain DOM)
    expect(src).toMatch(/offsetHeight\s*\/\s*2/);
    expect(src).toMatch(/--face-d/);
  });

  it('prefers-reduced-motion: reduce → the swap is instant (the explicit transition:none companion is pinned — base.css covers keyframes only)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(src).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.faces\s*\{[^}]*transition:\s*none/
    );
  });

  it('the rotation interval + Poller wiring are pinned at source level (10 s, the repo primitive, started on mount, stopped in the $effect teardown, the visibility-skip tick)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(src).toMatch(/const ROTATE_MS = 10_000/);
    expect(src).toMatch(/new Poller\(\{\s*intervalMs:\s*ROTATE_MS,\s*tick/);
    expect(src).toMatch(/poller\.start\(\)/);
    expect(src).toMatch(/poller\.stop\(\)/);
    expect(src).toMatch(/document\.visibilityState !== 'visible'/);
  });
});

/* ------------------------------------------------------------------ */
/* DESIGN §22.4.2 (pass 8; Concept §21.4.2): the STRUCTURAL GLUE — the  */
/* DOM-level nowrap span supersedes the pass-7 U+2060 joiner (retired:  */
/* the cross-run text-node↔inline-element boundary defeats WJ, and     */
/* char-level glue is one overflow-wrap:anywhere away from defeat).     */
/* ------------------------------------------------------------------ */

describe('§22.4.2 — the structural glue (source pins)', () => {
  const emptyStateSrc = (): string =>
    readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );

  it('the .glue span carries white-space: nowrap and wraps the lead + the rotator (the quote and the question\'s first word are ONE unbreakable DOM unit)', () => {
    const css = emptyStateSrc().replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.glue\s*\{[^}]*white-space:\s*nowrap/);
    // the markup: the glue span wraps {lead} AND the .rotator
    expect(emptyStateSrc()).toMatch(/<span class="glue">\{lead\}<span\s+class="rotator"/);
    // the rotator closes INSIDE the glue span (the glued unit, then the
    // outro text node outside it)
    expect(emptyStateSrc()).toMatch(/<\/span><\/span><\/span>\{outro\}<\/p>/);
  });

  it('the white-space reset INSIDE the glue span keeps the questions wrapping at ~320px (§20.2\'s premise survives); the head stays OUTSIDE the span', () => {
    const css = emptyStateSrc().replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.rotator\s*\{[^}]*white-space:\s*normal/);
    expect(css).toMatch(/\.face\s*\{[^}]*white-space:\s*normal/);
  });

  it('NO U+2060 and NO QUOTE_GLUE remain in the component or the module (the pass-7 mechanism retired, §22.4.2)', () => {
    expect(emptyStateSrc()).not.toContain('QUOTE_GLUE');
    expect(emptyStateSrc()).not.toContain('\u2060');
    const moduleSrc = readFileSync(join(WEB_ROOT, 'src/lib/notext/emptyStateCopy.ts'), 'utf8');
    expect(moduleSrc).not.toContain('QUOTE_GLUE');
    expect(moduleSrc).not.toContain('\u2060');
  });
});

/* ------------------------------------------------------------------ */
/* §26.1 (pass 12) — the STREAMING send: the SSE sender + the pending   */
/* bubble (phase names the tool, deltas append PLAIN text, done swaps   */
/* the REAL row via the normal reload) + the ONE sync fallback policy.  */
/* The fake stream serves one scripted chunk per read; `streamHold`     */
/* blocks between chunks so the intermediate states are observable.     */
/* ------------------------------------------------------------------ */

describe('§26.1 — the streaming send (SSE + pending bubble + ONE fallback)', () => {
  const PHASE_LABEL = en['nt.chat.phase.search_contacts'];
  const REPLY = 'It is 21°C in Prague.';

  /** The hub's chat detail fixtures: the truth WITHOUT the streamed
   * reply (a mid-stream refetch) and the full truth (the reply
   * persisted at done). Mirrors the fake transport's FIXED_MESSAGES. */
  const TRUTH_BEFORE_REPLY = [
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
    }
  ];
  const TRUTH_WITH_REPLY = [...TRUTH_BEFORE_REPLY, { id: 'm4', seq: 4, role: 'agent', content: REPLY }];

  /** A long tool phase with `: ping` heartbeats keeping the connection
   * alive, then the streamed deltas, then the persisted `done` row. */
  const streamFrames = (tool: string, deltas: string[], full: string, heartbeats = 3): string[] => [
    `event: phase\ndata: ${JSON.stringify({ tool })}\n\n`,
    ...Array.from({ length: heartbeats }, () => ': ping\n\n'),
    ...deltas.map((text) => `event: delta\ndata: ${JSON.stringify({ text })}\n\n`),
    `event: done\ndata: ${JSON.stringify({ message: { id: 'm4', seq: 4, role: 'agent', content: full } })}\n\n`
  ];

  async function seedChatC1(): Promise<void> {
    chats.set([chat('c1', '2026-12-02T12:00:00Z')]);
    state.chats = [];
    pageMock.url = new URL('http://localhost/harness-old?chat=c1');
  }

  async function typeAndSend(text: string): Promise<HTMLTextAreaElement> {
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: text } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    return textarea;
  }

  /** The streamed plain text inside the pending bubble (null = absent). */
  const pendingPlain = (): string | null =>
    document.querySelector('.pending-turn .text.md.plain')?.textContent ?? null;

  it('desktop: phase names the tool (heartbeats hold the connection), deltas append PLAIN text monotonically, done swaps the REAL row — and the sync sender is never called', async () => {
    await seedChatC1();
    state.streamMode = 'ok';
    state.streamHold = true;
    state.streamFrames = streamFrames('search_contacts', ['It is ', '21°C in ', 'Prague.'], REPLY, 1);
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const textarea = await typeAndSend('how warm is it?');
    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'POST' && c.path === '/api/me/agents/a1/chats/c1/messages/stream')
      ).toBe(true);
    });
    // chunk 1 (the phase) delivered → the pending indicator NAMES the tool
    await waitFor(() => {
      expect(screen.getByText(PHASE_LABEL)).toBeTruthy();
    });
    // the optimistic user bubble + the pending bubble coexist; no sync POST
    expect(screen.getByText('how warm is it?')).toBeTruthy();
    expect(pendingPlain()).toBeNull(); // nothing streamed yet
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);

    // chunk 2: a heartbeat — the label holds, still no text
    await releaseStreamChunk();
    expect(screen.getByText(PHASE_LABEL)).toBeTruthy();
    expect(pendingPlain()).toBeNull();

    // chunk 3: the first delta — PLAIN text appends into the pending bubble
    await releaseStreamChunk();
    await waitFor(() => {
      expect(pendingPlain()).toBe('It is ');
    });
    // the deltas arrived → the phase label is gone (the text speaks for itself)
    expect(screen.queryByText(PHASE_LABEL)).toBeNull();

    // chunk 4: the second delta — MONOTONIC append (previous deltas never re-rendered)
    await releaseStreamChunk();
    await waitFor(() => {
      expect(pendingPlain()).toBe('It is 21°C in ');
    });

    // chunk 5: the last delta
    await releaseStreamChunk();
    await waitFor(() => {
      expect(pendingPlain()).toBe(REPLY);
    });

    // chunk 6: done → the send settles (the composer clears); the pending
    // bubble is replaced by the REAL row through the normal markdown
    // pipeline (the sync sender is never called)
    await releaseStreamChunk();
    await waitFor(() => {
      expect(textarea.value).toBe('');
    });
    expect(document.querySelector('.pending-turn')).toBeNull();
    expect(pendingPlain()).toBeNull();
    // the final row is the REAL turn: the copy icon + the markdown container
    const finalRow = screen.getByText(REPLY).closest('.agent');
    expect(finalRow).not.toBeNull();
    expect(finalRow?.querySelector('.copy-row')).not.toBeNull();
    // final-row identity vs sync: the streamed text IS the persisted row,
    // and the user turn renders exactly once
    expect(screen.getAllByText('how warm is it?')).toHaveLength(1);
    expect(document.querySelector('.bubble-error')).toBeNull();
    // exactly ONE request: the stream POST (the a2h_ sync sender never ran)
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
  });

  it('phone width (≤767px): the same streaming flow — the long tool phase keeps the connection alive and the final row replaces the pending bubble at the mobile left edge (no page scroll)', async () => {
    const previousWidth = window.innerWidth;
    window.innerWidth = 390; // phone width
    try {
      await seedChatC1();
      state.streamMode = 'ok';
      state.streamHold = true;
      // LONG tool phase: five heartbeats between the phase and the deltas
      state.streamFrames = streamFrames('networking', ['Hi', ' there.'], 'Hi there.', 5);
      render(Page);
      await waitFor(() => {
        expect(screen.getByText('what is the weather?')).toBeTruthy();
      });
      const textarea = await typeAndSend('long phase probe');
      await waitFor(() => {
        expect(screen.getByText(en['nt.chat.phase.networking'])).toBeTruthy();
      });
      // the heartbeats release one by one — the label holds through ALL of
      // them (the connection stays alive during the whole tool phase)
      for (let n = 0; n < 5; n += 1) {
        await releaseStreamChunk();
        expect(screen.getByText(en['nt.chat.phase.networking'])).toBeTruthy();
        expect(pendingPlain()).toBeNull();
      }
      // the deltas stream into the pending bubble
      await releaseStreamChunk();
      await waitFor(() => {
        expect(pendingPlain()).toBe('Hi');
      });
      await releaseStreamChunk();
      await waitFor(() => {
        expect(pendingPlain()).toBe('Hi there.');
      });
      // done → the send settles; the pending bubble is replaced by the REAL
      // row (the mobile left-edge geometry is the same MessageTurn contract
      // the §17.5 media block pins — source-checked in the geometry pins)
      await releaseStreamChunk();
      await waitFor(() => {
        expect(textarea.value).toBe('');
      });
      expect(document.querySelector('.pending-turn')).toBeNull();
      // pass-5: the streaming never scrolled the PAGE (the scroller's
      // own auto-scroll pinned to the bottom is the only movement)
      expect(window.scrollY ?? 0).toBe(0);
    } finally {
      window.innerWidth = previousWidth;
    }
  });

  // --- §QUOTA burned-limit bar (owner request 2026-12-08) ------------------

  it('the AgentHeader bottom-border line doubles as the burned-limit bar: the blue strip width = the burned percent (null store → no bar)', async () => {
    await seedChatC1();
    // 1.2 ₽ of the 4 ₽ daily budget = 30%.
    quotaUsage.set({ costNano: 1_200_000_000, limitNano: 4_000_000_000 });
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const bar = document.querySelector('.header .quota-bar');
    expect(bar).toBeTruthy();
    expect(bar?.getAttribute('style')).toContain('width: 30%');
    expect(bar?.getAttribute('aria-valuenow')).toBe('30');

    // The quota disabled → no bar at all.
    quotaUsage.set(null);
    await tick();
    expect(document.querySelector('.header .quota-bar')).toBeNull();
  });

  // --- the 2026-12-08 switch-away fix (lib/notext/stream.ts) ---------------

  it('switching TABS mid-stream (Agents/Settings unmount): the REMOUNTED page reattaches the pending bubble from the module store and the done marker swaps the REAL row', async () => {
    await seedChatC1();
    state.streamMode = 'ok';
    state.streamHold = true;
    // The hub's truth while the reply is still generating: everything
    // EXCEPT the reply row (a mid-stream refetch must not end the stream).
    state.detailByChat = { c1: TRUTH_BEFORE_REPLY };
    state.streamFrames = streamFrames('search_contacts', ['It is ', '21°C in ', 'Prague.'], REPLY, 1);
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    await typeAndSend('how warm is it?');
    await waitFor(() => {
      expect(screen.getByText(PHASE_LABEL)).toBeTruthy();
    });
    // The user switches to Agents/Settings → the page UNMOUNTS (the
    // module-scoped stream keeps running — the hub persists the reply
    // regardless).
    cleanup();
    render(Page); // the user comes back to Sessions
    // The pending bubble REATTACHES from the module store: the phase
    // label is live again, and the composer is DISABLED (the module
    // busy — no double-send while the old stream still runs).
    await waitFor(() => {
      expect(screen.getByText(PHASE_LABEL)).toBeTruthy();
    });
    const remountedTextarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    expect(remountedTextarea.disabled).toBe(true);
    // The reply lands (the hub persisted it): the truth now carries the
    // reply row; releasing the rest of the stream finishes the send —
    // the done marker drives the LIVE page's refetch → the REAL row.
    state.detailByChat = { c1: TRUTH_WITH_REPLY };
    await releaseStreamChunk(); // heartbeat
    await releaseStreamChunk(); // delta 1
    await releaseStreamChunk(); // delta 2
    await releaseStreamChunk(); // delta 3
    await releaseStreamChunk(); // done
    await waitFor(() => {
      // the REAL row (the copy icon) — getByText(REPLY) alone would also
      // match the streamed pending text (the same string mid-stream)
      const row = screen.getByText(REPLY).closest('.agent');
      expect(row?.querySelector('.copy-row')).not.toBeNull();
    });
    expect(document.querySelector('.pending-turn')).toBeNull();
    // exactly ONE send: the stream POST (no fallback, no duplicate)
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
  });

  it('the reply completing while AWAY: returning to Sessions fetches the persisted answer without any user action', async () => {
    await seedChatC1();
    state.streamMode = 'ok';
    state.streamHold = true;
    state.detailByChat = { c1: TRUTH_BEFORE_REPLY };
    state.streamFrames = streamFrames('search_contacts', ['It is ', '21°C in ', 'Prague.'], REPLY, 1);
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    await typeAndSend('how warm is it?');
    await waitFor(() => {
      expect(screen.getByText(PHASE_LABEL)).toBeTruthy();
    });
    cleanup(); // the user leaves mid-stream
    // The stream completes while the page is UNMOUNTED: the send
    // machinery sets the module-scoped done marker (the reply is on the
    // server either way — the detached generation).
    state.detailByChat = { c1: TRUTH_WITH_REPLY };
    await releaseStreamChunk();
    await releaseStreamChunk();
    await releaseStreamChunk();
    await releaseStreamChunk();
    await releaseStreamChunk();
    for (let guard = 0; guard < 50; guard += 1) {
      await Promise.resolve();
    }
    // The user returns: the remounted page consumes the done marker —
    // the transcript refetch shows the persisted reply. NO reload, NO
    // chat switch, NO retry needed (the reported bug: the answer was
    // unfetchable after a mid-stream switch).
    render(Page);
    await waitFor(() => {
      const row = screen.getByText(REPLY).closest('.agent');
      expect(row?.querySelector('.copy-row')).not.toBeNull();
    });
    expect(document.querySelector('.pending-turn')).toBeNull();
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1);
  });

  it('a connection drop BEFORE done → exactly ONE sync fallback attempt (no retry loops), then the REAL row arrives', async () => {
    await seedChatC1();
    state.streamMode = 'drop-mid';
    // phase + one delta, then the connection RESETS — `done` never arrives
    state.streamFrames = [
      `event: phase\ndata: ${JSON.stringify({ tool: 'search_contacts' })}\n\n`,
      `event: delta\ndata: ${JSON.stringify({ text: 'It is ' })}\n\n`
    ];
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const textarea = await typeAndSend('how warm is it?');
    // the fallback (the existing a2h_ sync sender) answers through the
    // normal reload machinery — the send settles (composer cleared)
    await waitFor(() => {
      expect(textarea.value).toBe('');
    });
    expect(document.querySelector('.pending-turn')).toBeNull();
    // ONE stream attempt + ONE sync POST — never a retry loop
    await tick();
    expect(
      calls.filter((c) => c.method === 'POST' && c.path === '/api/me/agents/a1/chats/c1/messages/stream')
    ).toHaveLength(1);
    expect(
      calls.filter((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c1')
    ).toHaveLength(1);
    expect(document.querySelector('.bubble-error')).toBeNull();
  });

  it('an error FRAME mid-stream → the inline error + the normal chat reload, NO sync fallback (the user turn is persisted)', async () => {
    await seedChatC1();
    state.streamMode = 'error-frame';
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    await typeAndSend('how warm is it?');
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.error.llm'])).toBeTruthy();
    });
    // the send settles (busy=false → the composer re-enables)
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    await waitFor(() => {
      expect(textarea.disabled).toBe(false);
    });
    // the normal reload machinery ran (initial + one refetch)
    expect(
      calls.filter((c) => c.method === 'GET' && c.path === '/api/agents/a1/chats/c1').length
    ).toBeGreaterThanOrEqual(2);
    // the pending bubble is gone; the user turn is the persisted server truth
    expect(document.querySelector('.pending-turn')).toBeNull();
    expect(screen.getByText('how warm is it?')).toBeTruthy();
    // the retry affordance of the llm failure (the same mapping as a 502)
    expect(screen.getByRole('button', { name: en['nt.chat.error.retry'] })).toBeTruthy();
    // NO sync POST ran (an error frame is not a transport failure)
    expect(
      calls.some((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c1')
    ).toBe(false);
  });

  it('a START failure (plain JSON before the stream opens) → ONE fallback through the sync sender (the pinned legacy path, asserted explicitly)', async () => {
    await seedChatC1();
    // streamMode stays 'fail-start' (the beforeEach default) — the fake
    // refuses the stream START with a plain-JSON 503
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const textarea = await typeAndSend('how warm is it?');
    await waitFor(() => {
      expect(textarea.value).toBe(''); // the fallback settled the send
    });
    expect(
      calls.filter((c) => c.method === 'POST' && c.path === '/api/me/agents/a1/chats/c1/messages/stream')
    ).toHaveLength(1);
    expect(
      calls.filter((c) => c.method === 'POST' && c.path === '/api/agents/a1/chats/c1')
    ).toHaveLength(1); // the ONE fallback — no retry loop
    const stream = calls.find(
      (c) => c.method === 'POST' && c.path === '/api/me/agents/a1/chats/c1/messages/stream'
    );
    expect((stream?.body as { message?: string })?.message).toBe('how warm is it?');
  });

  it('repeated sends never duplicate the optimistic user message (one stream POST per send, each turn exactly once)', async () => {
    await seedChatC1();
    state.streamMode = 'ok';
    state.streamFrames = streamFrames('search_contacts', [REPLY], REPLY, 0);
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const textarea = await typeAndSend('first question');
    await waitFor(() => {
      expect(textarea.value).toBe(''); // the first send settled
    });
    await typeAndSend('second question');
    await waitFor(() => {
      expect(textarea.value).toBe(''); // the second send settled
    });
    // exactly one stream POST per send
    expect(
      calls.filter((c) => c.method === 'POST' && c.path === '/api/me/agents/a1/chats/c1/messages/stream')
    ).toHaveLength(2);
    // each user turn renders EXACTLY once (no duplicated optimistic turns)
    expect(screen.getAllByText('first question')).toHaveLength(1);
    expect(screen.getAllByText('second question')).toHaveLength(1);
    expect(document.querySelector('.pending-turn')).toBeNull();
  });

  it('createFirst streams too: the first message is optimistic-visible THROUGH the stream (phase + deltas), the bubble survives the goto()', async () => {
    state.chats = [];
    state.streamMode = 'ok';
    state.streamHold = true;
    state.streamFrames = streamFrames('contact_agent', ['Hello ', 'there.'], 'Hello there.', 1);
    render(Page);
    const textarea = screen.getByLabelText(/Message Ada/) as HTMLTextAreaElement;
    fireEvent.input(textarea, { target: { value: 'Hello there, first message' } });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(
        calls.some((c) => c.method === 'POST' && c.path === '/api/me/agents/a1/chats/c-new/messages/stream')
      ).toBe(true);
    });
    // §14.4.3 + §26.1: the first-message optimistic bubble is visible
    // WHILE the stream runs, with the tool-naming indicator beneath
    await waitFor(() => {
      expect(screen.getByText(en['nt.chat.phase.contact_agent'])).toBeTruthy();
    });
    expect(screen.getByText('Hello there, first message')).toBeTruthy();
    // the deltas stream into the pending bubble
    await releaseStreamChunk(); // the heartbeat
    await releaseStreamChunk(); // delta 1
    await waitFor(() => {
      expect(pendingPlain()).toBe('Hello ');
    });
    await releaseStreamChunk(); // delta 2
    await waitFor(() => {
      expect(pendingPlain()).toBe('Hello there.');
    });
    // done → the send settles, the flow lands on the created session
    await releaseStreamChunk();
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness-old?chat=c-new', { replaceState: true });
    });
    await waitFor(() => {
      expect(textarea.value).toBe('');
    });
  });

  /* --- the geometry + guard pins (source-level; happy-dom resolves no
   * --- component CSS) — the §26.1 additions must keep the pass-5 and
   * --- §17.5/§18.5/§19.1 contracts while streaming. --- */

  it('geometry pins: the pending bubble renders INSIDE the transcript scroller via the SAME MessageTurn container (the pending→final swap cannot shift layout)', () => {
    const transcriptSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte'),
      'utf8'
    );
    // the pending turn sits AFTER the turn loop, INSIDE the scroller div
    expect(transcriptSrc).toMatch(/\{\/each\}\s*\{#if pending !== null\}/);
    expect(transcriptSrc).toMatch(
      /\{#if pending !== null\}[\s\S]*?\{\/if\}\s*\{\/if\}\s*<\/div>/
    );
    // the streamed text rides the same MessageTurn agent geometry
    expect(transcriptSrc).toMatch(/<MessageTurn kind="agent" content=\{pending\.text\} streaming \/>/);
    const messageTurnSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/MessageTurn.svelte'),
      'utf8'
    );
    // the streaming branch: the SAME `.text md` container (font/width/
    // overflow-wrap rules apply to BOTH states), plain, no markdown node,
    // no copy icon
    expect(messageTurnSrc).toMatch(/<div class="text md plain">\{content\}<\/div>/);
    const streamingBranch = messageTurnSrc.slice(
      messageTurnSrc.indexOf('{#if streaming}'),
      messageTurnSrc.indexOf('{:else}')
    );
    expect(streamingBranch).not.toContain('IconCopyButton');
    // and the swap's other side — the final row's markdown + copy icon
    // (the geometry delta is ONLY the copy row below the text)
    expect(messageTurnSrc).toMatch(
      /<div class="text md">\{@html html\}<\/div>\s*<span class="copy-row">/
    );
  });

  it('pass-5 pins hold while streaming: the pending turn adds NO scroll surface (the scroller auto-scroll covers the streamed growth)', () => {
    const transcriptSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte'),
      'utf8'
    );
    // the auto-scroll effect tracks the streamed text growth
    expect(transcriptSrc).toMatch(/void pending\?\.text\?\.length;/);
    // the pending-turn rule adds no overflow / height machinery
    const css = transcriptSrc.replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = css.match(/\.pending-turn\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule).toBeTruthy();
    expect(rule).not.toMatch(/overflow/);
    // the page's §26.1 state rides INSIDE the existing transcript — the
    // dialog block gains no scroll machinery of its own
    const pageSrc = readFileSync(join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'), 'utf8');
    const pageCss = pageSrc.slice(pageSrc.indexOf('<style>'));
    expect(pageCss).not.toMatch(/pending/i);
  });

  it('log hygiene (§26.1): the stream send path carries no logging — the token/session material never reaches any debug path', () => {
    const pageSrc = readFileSync(join(WEB_ROOT, 'src/routes/harness-old/+page.svelte'), 'utf8');
    expect(pageSrc).not.toMatch(/console\.(log|debug|info|warn|error|trace|dir)\(/);
  });
});
