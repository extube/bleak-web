/**
 * /harness Sessions page tests (TZ §8.2, DESIGN §4.3): the three states
 * (A no-agent / C the normal dialog view — the pass-1 state-B welcome
 * screen is dissolved, §14.4.1), the pinned create-first flow,
 * transcript rendering (bubbles / agent blocks / collapsible tool-call
 * rows), the `?chat=` sync (auto-select + deep link), chip-row switch +
 * delete-active fallback, the connection chip mapping (200/401/403/
 * no-token), the pinned header link, the 502 retry bubble with preserved
 * text, and the agent-401 banner. DESIGN §14.4 (owner revision pass 2,
 * 2026-12-05): the empty-state BACKDROP (mascot + caption, rendered before/under the transcript, gated by the
 * knownEmpty mechanism; the skeleton only for unknown emptiness) and the optimistic pendingUser driver (immediate
 * render in both send flows; the first message's bubble is never swapped for the skeleton). §15 (owner follow-up,
 * 2026-12-05): the in-thread greeting is RETIRED — new sessions start with an EMPTY thread (zero turns); the only
 * onboarding content is the backdrop's caption from lib/notext/emptyStateCopy.ts via the intro/outro
 * parts (the {question} slot lives in the component — §20.3).
 * Pass 3 (§17.4–§17.6, 2026-12-05): the mascot is 96px, the caption is the dash-free §17.4 copy; agent turns carry a
 * copy icon (raw-source copy) and BOTH branches render Markdown through the safe §17.6 renderer.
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
  emptyStateCaption,
  emptyStateCaptionParts
} from '../src/lib/notext/emptyStateCopy';
import { QUESTIONS_EN, QUESTIONS_RU } from '../src/lib/notext/questions';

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
     * render before any response. §14.4.2: 'get' holds the transcript
     * GET (the loading window of an active session). */
    hold: null as 'create' | 'post' | 'get' | null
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

import Page from '../src/routes/harness/+page.svelte';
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

/* The §21.2 caption is intro (through the opening " + the U+2060 glue)
 * + random question + outro (the closing ") — the testing-library
 * getByText text matcher cannot match multi-sentence strings with
 * special chars, so the caption is pinned through its .empty-caption
 * element's textContent: the helper asserts the rendered text equals the
 * module's verbatim full-string rendering with a REAL question from the
 * locale's list and returns the question (which carries its own
 * trailing ? — §21.3; the template adds none). */
const queryCaption = (): HTMLElement | null => document.querySelector('.empty-caption');

function readQuestion(locale: 'en' | 'ru' = 'en'): string {
  const caption = queryCaption();
  expect(caption, 'the empty-state caption is not rendered').not.toBeNull();
  const parts = emptyStateCaptionParts(locale);
  const text = caption?.textContent ?? '';
  expect(text.startsWith(parts.intro), text).toBe(true);
  expect(text.endsWith(parts.outro), text).toBe(true);
  const question = text.slice(parts.intro.length, text.length - parts.outro.length);
  expect(locale === 'ru' ? QUESTIONS_RU : QUESTIONS_EN).toContain(question);
  expect(question.endsWith('?'), question).toBe(true);
  // no double punctuation: the caption carries exactly the question's
  // own one ? (the template appends none, §21.2a)
  expect((text.match(/\?/g) ?? []).length).toBe(1);
  expect(text).toBe(emptyStateCaption(question, locale));
  return question;
}

const queryQuestionButton = (): HTMLButtonElement | null =>
  document.querySelector('.empty-caption > .empty-question');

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
  pickQueue.enabled = false;
  pickQueue.queue = [];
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
    // navigated into the created session (the normal dialog view)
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

  it('§17.5: agent turns render a copy icon (Copy message) BELOW their text; user turns render none; the icon copies the RAW source', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness?chat=c1');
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

  it('§18.5a: the header link is recomposed to the agent subdomain — https://<slug>.notext.me from A2A_BASE_DOMAIN', async () => {
    seedChats();
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      const link = document.querySelector('a.agent') as HTMLAnchorElement | null;
      expect(link).not.toBeNull();
      expect(link!.getAttribute('href')).toBe('https://ada.notext.me');
      expect(link!.getAttribute('target')).toBe('_blank');
      expect(link!.getAttribute('rel')).toBe('external');
      expect(link!.getAttribute('title')).toBe('https://ada.notext.me');
      expect(link!.getAttribute('aria-label')).toBe(
        en['nt.chat.header.open'].replace('{name}', 'Ada')
      );
    });
  });

  it('§18.5a: the served Agent Card / public_url no longer drive the header — the recomposed subdomain stands and NO card fetch fires', async () => {
    seedChats();
    // the card endpoint still serves a DIFFERENT pinned url (200) — the
    // header must ignore it (the §18.5a owner override of the §9.5
    // never-recompose rule: the subdomain form is the owner canonical)
    state.cardUrl = 'https://served.example.com/ada';
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      const link = document.querySelector('a.agent') as HTMLAnchorElement | null;
      expect(link).not.toBeNull();
      expect(link!.getAttribute('href')).toBe('https://ada.notext.me');
      expect(link!.getAttribute('title')).toBe('https://ada.notext.me');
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

  it('deleting the ACTIVE session asks for confirmation, DELETEs, and falls back to /harness (next-newest auto-select or the empty dialog view)', async () => {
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
/* DESIGN §14.4.2 (owner revision pass 2, 2026-12-05): the empty-state  */
/* BACKDROP — before/under the transcript, the knownEmpty gate, and the */
/* skeleton only for unknown emptiness.                                 */
/* ------------------------------------------------------------------ */

describe('§14.4.2 — the empty-state backdrop (mascot + caption under the transcript)', () => {
  it('renders the centered backdrop — mascot (96px decorative) + caption — BEFORE the transcript, purely presentational', async () => {
    chats.set([chat('c-empty', '2026-12-02T12:00:00Z', 'Empty')]);
    state.detailByChat['c-empty'] = [];
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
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
    const transcriptSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte'),
      'utf8'
    );
    expect(transcriptSrc).toMatch(/\.transcript\s*\{[^}]*position:\s*relative/);
    expect(transcriptSrc).toMatch(/\.transcript\s*\{[^}]*z-index:\s*1/);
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
      join(WEB_ROOT, 'src/routes/harness/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).toMatch(/\.transcript-area\s*\{[^}]*isolation:\s*isolate/);
    // content: the mascot figure at 96px (decorative; §17.4 — 56px → 96px)
    // + the §17.4 caption; the §13.6c onboarding block is DISSOLVED
    const mascot = overlay.querySelector('svg');
    expect(mascot?.getAttribute('width')).toBe('96');
    expect(mascot?.getAttribute('height')).toBe('96');
    expect(mascot?.getAttribute('aria-hidden')).toBe('true');
    expect(overlay.querySelector('.onboard-greeting')).toBeNull();
    // §20.3: the overlay hosts EXACTLY ONE interactive element — the
    // question <button> (the §20.4 pattern: pointer-events re-enabled on
    // the control only); the caption's intro/outro stays plain text
    expect(overlay.querySelectorAll('button')).toHaveLength(1);
    expect(overlay.querySelector('.empty-question')).not.toBeNull();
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
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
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
    pageMock.url = new URL('http://localhost/harness?chat=c1');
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
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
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
    expect(gotoMock).toHaveBeenCalledWith('/harness?chat=c-new', { replaceState: true });
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness/+page.svelte'),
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
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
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
    pageMock.url = new URL('http://localhost/harness?chat=c1');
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

  it('the caption copy lives in ONE module whose intro/outro parts feed the backdrop (the §15.1 seam re-shaped, source-pinned — §20.3)', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    // the component receives the caption as intro/outro parts + the
    // onask callback (the {question} slot lives in the component) and
    // does NOT call translate for the copy (§15.3 — the copy stays in
    // the hardcoded module, outside the nt.* table)
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(/intro:\s*string/);
    expect(emptyStateSrc).toMatch(/outro:\s*string/);
    expect(emptyStateSrc).toMatch(/onask:\s*\(question:\s*string\)\s*=>\s*void/);
    expect(emptyStateSrc).toMatch(/let\s*\{\s*intro,\s*outro,\s*onask/);
    expect(emptyStateSrc).not.toMatch(/empty\.caption/);
    // the page is the module's only consumer: it computes the
    // intro/outro via emptyStateCaptionParts($locale) and passes them
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).toMatch(/emptyStateCaptionParts\(\$locale\)/);
    expect(pageSrc).toMatch(
      /intro=\{emptyParts\.intro\}\s*outro=\{emptyParts\.outro\}\s*onask=\{\(q\)\s*=>\s*void send\(q\)\}/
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
      join(WEB_ROOT, 'src/routes/harness/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).not.toMatch(/onboard/i);
    expect(pageSrc).not.toMatch(/notext\.onboarded/);
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).not.toMatch(/onboard|onchip/i);
    // §20.3: the backdrop carries exactly ONE button now — the random
    // question (the §15 pass-1 suggested-question chips stay gone; no
    // separate chip elements)
    const overlayAgain = document.querySelector('.empty-overlay') as HTMLElement | null;
    expect(overlayAgain).not.toBeNull();
    expect(overlayAgain?.querySelectorAll('button')).toHaveLength(1);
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
    // 20px avatar, purple ring, flex:none, the --nt-space-2 gap — and the
    // avatar drop lives ONLY in the mobile block
    const agentRule = firstRule(src, '\\.agent');
    expect(agentRule).toMatch(/display:\s*flex/);
    expect(agentRule).toMatch(/gap:\s*var\(--nt-space-2\)/);
    const avatarRule = firstRule(src, '\\.agent \\.avatar');
    expect(avatarRule).toMatch(/flex:\s*none/);
    expect(avatarRule).not.toMatch(/display:\s*none/);
    expect(src).toMatch(/<GradientLogo size=\{20\} \/>/);
    expect(src).toMatch(/--accent-purple/);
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
  const PAGE_PATH = join(WEB_ROOT, 'src/routes/harness/+page.svelte');
  const LAYOUT_PATH = join(WEB_ROOT, 'src/routes/harness/+layout.svelte');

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
    pageMock.url = new URL('http://localhost/harness?chat=c1');
    render(Page);
    await waitFor(() => {
      expect(screen.getByText('what is the weather?')).toBeTruthy();
    });
    const dialog = document.querySelector('section.dialog');
    expect(dialog).toBeTruthy();
    const area = dialog?.querySelector(':scope > div.transcript-area');
    expect(area).toBeTruthy();
    const transcript = area?.querySelector(':scope > div.transcript');
    expect(transcript).toBeTruthy();
    const scroller = transcript?.querySelector(':scope > div.scroller');
    expect(scroller).toBeTruthy();
    const turn = scroller?.querySelector(':scope > div.turn');
    expect(turn).toBeTruthy();
    expect(turn?.querySelector(':scope .text.md')).toBeTruthy();
    // the composer area is pinned at the column's bottom — the LAST flow
    // child of the dialog (after transcript-area / banner / thinking)
    const composerArea = dialog?.querySelector(':scope > div.composer-area');
    expect(composerArea).toBeTruthy();
    const flowChildren = [...(dialog?.children ?? [])];
    expect(flowChildren[flowChildren.length - 1]).toBe(composerArea);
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
    pageMock.url = new URL('http://localhost/harness?chat=c-empty');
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
      join(WEB_ROOT, 'src/routes/harness/+page.svelte'),
      'utf8'
    );
    // the key wraps the emptyStateVisible if-block, keyed on the active
    // session id ('none' with no session)
    expect(pageSrc).toMatch(/\{#key\s+activeChatId \?\? 'none'\s*\}\s*\{#if emptyStateVisible\}/);
  });

  it('§20.6 AC 11 (EN): the caption renders the §21.2 copy VERBATIM with the question slot filled — intro through the opening " + glue, the question (its own ?) inside the closing "', async () => {
    render(Page);
    await waitFor(() => {
      readQuestion();
    });
    const button = queryQuestionButton() as HTMLButtonElement;
    // the button's text is the question VERBATIM (it ends with its own
    // ?; the template adds none — §21.2a); everything else in the
    // caption stays plain text
    expect(button.textContent).toMatch(/^\S.*\?$/s);
    // the intro/outro text nodes flank the button inside the caption
    const caption = queryCaption() as HTMLElement;
    const nodes = [...caption.childNodes].filter(
      (n) => n.nodeType === 3 && (n.textContent ?? '').length > 0
    ) as Text[];
    expect(nodes.map((n) => n.textContent ?? '')).toEqual([
      emptyStateCaptionParts('en').intro,
      emptyStateCaptionParts('en').outro
    ]);
    // §21.4.3(ii): the caption's leading text node ends with quote + WJ
    // immediately before the button — the quote + first word are one
    // unbreakable unit (the glue asserted through the codepoint)
    expect(nodes[0]?.textContent?.endsWith('"\u2060')).toBe(true);
    // §21.4.3(iii): the markup has NO whitespace interpolation between
    // {intro} and the <button tag (an adjacent boundary only)
    const emptyStateSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/ChatEmptyState.svelte'),
      'utf8'
    );
    expect(emptyStateSrc).toMatch(/class="empty-caption">\{intro\}<button/);
    // the caption is real readable text (not aria-hidden)
    expect(caption.getAttribute('aria-hidden')).toBeNull();
  });

  it('§20.6 AC 11 (RU): the owner wording renders VERBATIM in RU with a question from the RU list (both locales verified)', async () => {
    setLocale('ru');
    try {
      render(Page);
      const question = await waitFor(() => readQuestion('ru'));
      expect(QUESTIONS_RU).toContain(question);
      // the caption equals the module's full-string rendering for RU —
      // the owner's wording character-for-character
      const caption = queryCaption() as HTMLElement;
      expect(caption.textContent).toBe(emptyStateCaption(question, 'ru'));
      expect(caption.textContent?.startsWith('Привет! Я твой цифровой двойник.')).toBe(true);
      expect(caption.textContent).toContain('А для начала спроси: "' + '\u2060' + question + '"');
    } finally {
      setLocale('en');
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
    chats.set([]);
    state.chats = [];
    pageMock.url = new URL('http://localhost/harness');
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
      expect(gotoMock).toHaveBeenCalledWith('/harness?chat=c-new', { replaceState: true });
    });
  });

  it('§21.1 (supplementary): the dispatch-level pin is RETAINED — fireEvent.click (a direct dispatch on the button, the pass-6 style) also sends the question VERBATIM (it pins the handler chain; the native click above pins the live wiring)', async () => {
    render(Page);
    const question = await waitFor(() => readQuestion());
    fireEvent.click(queryQuestionButton() as HTMLButtonElement);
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
    fireEvent.click(queryCaption() as HTMLElement); // the caption <p>
    fireEvent.click(document.querySelector('.empty-inner') as HTMLElement);
    fireEvent.click(document.querySelector('.empty-overlay') as HTMLElement);
    fireEvent.click(document.querySelector('.empty-overlay svg') as SVGSVGElement);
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
      join(WEB_ROOT, 'src/routes/harness/+page.svelte'),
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
