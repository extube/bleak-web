/**
 * /a2a/{slug} tests (owner brief 2026-12-23): the data layer
 * (#lib/notext/agentPage — card URL shape, the `about` skill pin, the
 * examples-only chips, the stateless message/send payload with
 * metadata.skill/history, the artifact-first reply extraction) and the
 * page's two states (intro chips → dialog bubbles, tray filtering, the
 * reset, the not-found card).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/svelte';

import Page from '../src/routes/a2a/[slug]/+page.svelte';
import {
  agentAvatarSvg,
  agentAvatarUri,
  hashSlug
} from '../src/routes/a2a/agentAvatar';
import {
  aboutQuestions,
  aboutSkill,
  askAbout,
  cachedReply,
  cardUrl,
  clearReplyCache,
  fetchAgentCard,
  outboundText,
  replyFromTask,
  SEEN_HI_NOTE,
  type AgentCard
} from '../src/lib/notext/agentPage';

const { state, calls, pageMock, gotoMock, respond } = vi.hoisted(() => {
  const state = {
    cardStatus: 200 as number,
    rpcStatus: 200 as number,
    rpcBody: {
      jsonrpc: '2.0',
      id: 1,
      result: {
        id: 't1',
        contextId: 'c1',
        status: { state: 'completed' },
        skillId: 'about',
        artifacts: [{ name: 'about', parts: [{ kind: 'text', text: 'Привет, я агент!' }] }]
      }
    } as Record<string, unknown>
  };
  const calls: Array<{ method: string; path: string; body?: string; accept?: string }> = [];
  const pageMock = { params: { slug: 'ada' }, url: new URL('http://localhost/a2a/ada') };
  const gotoMock = vi.fn();
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  return { state, calls, pageMock, gotoMock, respond };
});

const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const path = String(input).replace(/^https?:\/\/[^/]+/, '');
  const method = (init?.method ?? 'GET').toUpperCase();
  const headers = new Headers(init?.headers);
  calls.push({
    method,
    path,
    body: init?.body === undefined ? undefined : String(init.body),
    accept: headers.get('accept') ?? undefined
  });
  if (path.startsWith('/a2a/') && path.endsWith('.well-known/agent-card.json')) {
    if (state.cardStatus !== 200) return respond(state.cardStatus, { error: 'x' });
    return respond(200, {
      protocolVersion: '1.0',
      name: 'Ada',
      description: 'A bio',
      skills: [
        {
          id: 'about',
          name: 'About',
          description: 'Brief self-introduction.',
          examples: ['Кто ты?', 'Чем занимаешься?']
        }
      ]
    });
  }
  if (path === '/a2a/ada' && method === 'POST') {
    if (state.rpcStatus !== 200) return respond(state.rpcStatus, { error: 'x' });
    return respond(200, state.rpcBody);
  }
  return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
};

vi.stubGlobal('fetch', fetchFake as typeof fetch);
vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

afterEach(() => {
  cleanup();
  calls.length = 0;
  gotoMock.mockClear();
  clearReplyCache();
  state.cardStatus = 200;
  state.rpcStatus = 200;
  state.rpcBody = {
    jsonrpc: '2.0',
    id: 1,
    result: {
      id: 't1',
      contextId: 'c1',
      status: { state: 'completed' },
      skillId: 'about',
      artifacts: [{ name: 'about', parts: [{ kind: 'text', text: 'Привет, я агент!' }] }]
    }
  } as Record<string, unknown>;
});

/* ------------------------------------------------------------------ */
/* (a) the data layer                                                  */
/* ------------------------------------------------------------------ */

describe('agentPage — card', () => {
  it('pins the per-tenant card URL (encoded slug)', () => {
    expect(cardUrl('ada')).toBe('/a2a/ada/.well-known/agent-card.json');
    expect(cardUrl('a b')).toBe('/a2a/a%20b/.well-known/agent-card.json');
  });

  it('finds the about skill by id or name, case-insensitive', () => {
    const card = (skills: Array<Record<string, string>>): AgentCard =>
      ({ name: 'A', skills }) as unknown as AgentCard;
    expect(aboutSkill(card([{ id: 'about', name: 'About' }]))?.id).toBe('about');
    expect(aboutSkill(card([{ id: 'x', name: 'about' }]))?.id).toBe('x');
    expect(aboutSkill(card([{ id: 'x', name: 'About' }]))?.id).toBe('x');
    expect(aboutSkill(card([{ id: 'x', name: 'Get bonds' }]))).toBeNull();
  });

  it('chips = ONLY the about examples, trimmed and deduplicated', () => {
    const card = {
      name: 'A',
      skills: [
        {
          id: 'about',
          name: 'About',
          description: 'Brief self-introduction.',
          examples: ['  Кто ты? ', '', 'Кто ты?', 'Чем занимаешься?']
        }
      ]
    } as unknown as AgentCard;
    expect(aboutQuestions(card)).toEqual(['Кто ты?', 'Чем занимаешься?']);
  });

  it('no examples → the skill description as the single chip', () => {
    const card = {
      name: 'A',
      skills: [{ id: 'about', name: 'About', description: 'Brief self-introduction.' }]
    } as unknown as AgentCard;
    expect(aboutQuestions(card)).toEqual(['Brief self-introduction.']);
  });

  it('no about skill → no chips', () => {
    expect(aboutQuestions({ name: 'A', skills: [{ id: 'ask', name: 'Ask' }] })).toEqual([]);
    expect(aboutQuestions({ name: 'A', skills: [] })).toEqual([]);
  });

  it('fetch classifies: ok / not-found / unavailable', async () => {
    const ok = await fetchAgentCard('ada');
    expect(ok).toEqual({ ok: true, card: expect.objectContaining({ name: 'Ada' }) });
    state.cardStatus = 404;
    const notFound = await fetchAgentCard('ada');
    expect(notFound).toEqual({ ok: false, reason: 'not-found' });
    state.cardStatus = 503;
    const unavailable = await fetchAgentCard('ada');
    expect(unavailable).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('fetch rejects malformed cards (no name / no skills array)', async () => {
    const original = globalThis.fetch;
    vi.stubGlobal(
      'fetch',
      (() =>
        Promise.resolve(new Response('{"name":"","skills":[]}', { status: 200 }))) as typeof fetch
    );
    const bad = await fetchAgentCard('ada');
    expect(bad).toEqual({ ok: false, reason: 'unavailable' });
    vi.stubGlobal(
      'fetch',
      (() => Promise.resolve(new Response('{"name":"A"}', { status: 200 }))) as typeof fetch
    );
    const noSkills = await fetchAgentCard('ada');
    expect(noSkills).toEqual({ ok: false, reason: 'unavailable' });
    vi.stubGlobal('fetch', original);
  });
});

describe('agentPage — the dialog turn', () => {
  it('POSTs message/send with skill about + stateless history', async () => {
    const reply = await askAbout('ada', 'Кто ты?', [
      { role: 'user', text: 'old question' },
      { role: 'agent', text: 'old answer' }
    ]);
    expect(reply).toBe('Привет, я агент!');
    const call = calls[calls.length - 1]!;
    expect(call.method).toBe('POST');
    expect(call.path).toBe('/a2a/ada');
    const body = JSON.parse(call.body ?? '{}') as {
      jsonrpc: string;
      method: string;
      params: { message: { role: string; metadata: Record<string, unknown>; parts: unknown[] } };
    };
    expect(body.jsonrpc).toBe('2.0');
    expect(body.method).toBe('message/send');
    expect(body.params.message.role).toBe('user');
    expect(body.params.message.metadata.skill).toBe('about');
    expect(body.params.message.metadata.history).toEqual([
      { role: 'user', text: 'old question' },
      { role: 'agent', text: 'old answer' }
    ]);
    expect(body.params.message.parts).toEqual([{ kind: 'text', text: 'Кто ты?' }]);
  });

  it('caps the history ride-along at 20 turns', async () => {
    const long = Array.from({ length: 30 }, (_, i): { role: 'user'; text: string } => ({
      role: 'user',
      text: `q${i}`
    }));
    await askAbout('ada', 'Кто ты?', long);
    const body = JSON.parse(calls[calls.length - 1]!.body ?? '{}') as {
      params: { message: { metadata: { history: unknown[] } } };
    };
    expect(body.params.message.metadata.history).toHaveLength(20);
    expect(body.params.message.metadata.history![19]).toEqual({ role: 'user', text: 'q29' });
  });

  it('reply: artifact first, last agent history message as the fallback', () => {
    expect(
      replyFromTask({
        artifacts: [{ name: 'about', parts: [{ kind: 'text', text: 'from artifact' }] }],
        history: [
          { role: 'user', parts: [{ kind: 'text', text: 'q' }] },
          { role: 'agent', parts: [{ kind: 'text', text: 'from history' }] }
        ]
      })
    ).toBe('from artifact');
    expect(
      replyFromTask({
        artifacts: [],
        history: [
          { role: 'agent', parts: [{ kind: 'text', text: 'first' }] },
          { role: 'agent', parts: [{ kind: 'text', text: 'second' }] }
        ]
      })
    ).toBe('second');
    expect(replyFromTask({ artifacts: [], history: [] })).toBe('');
  });

  it('rpc errors and empty replies throw', async () => {
    state.rpcBody = { jsonrpc: '2.0', id: 1, error: { code: -32602, message: 'bad params' } };
    await expect(askAbout('ada', 'q', [])).rejects.toThrow('bad params');
    state.rpcBody = { jsonrpc: '2.0', id: 1, result: { artifacts: [], history: [] } };
    await expect(askAbout('ada', 'q', [])).rejects.toThrow('empty reply');
  });

  it('outboundText: EVERY turn carries the SEEN_HI_NOTE (the intro block already greets)', () => {
    const out = outboundText('Как дела?');
    expect(out.startsWith(SEEN_HI_NOTE)).toBe(true);
    expect(out.endsWith('Как дела?')).toBe(true);
  });

  it('successful replies are cached per slug+question — a re-ask makes NO second POST', async () => {
    clearReplyCache();
    expect(cachedReply('ada', 'Кто ты?')).toBeNull();
    const first = await askAbout('ada', 'Кто ты?', []);
    const postsAfterFirst = calls.filter((c) => c.method === 'POST').length;
    expect(postsAfterFirst).toBe(1);
    // the cached hit returns the SAME reply with zero network activity
    expect(cachedReply('ada', 'Кто ты?')).toBe(first);
    expect(await askAbout('ada', 'Кто ты?', [])).toBe(first);
    expect(calls.filter((c) => c.method === 'POST').length).toBe(postsAfterFirst);
    // failures are never cached
    state.rpcBody = { jsonrpc: '2.0', id: 1, error: { code: -32000, message: 'boom' } };
    await expect(askAbout('ada', 'fresh question', [])).rejects.toThrow('boom');
    expect(cachedReply('ada', 'fresh question')).toBeNull();
    expect(calls.filter((c) => c.method === 'POST').length).toBe(postsAfterFirst + 1);
  });
});

/* ------------------------------------------------------------------ */
/* (c) the slug-generated avatar                                       */
/* ------------------------------------------------------------------ */

describe('agentAvatar — the slug-generated punk avatar (owner template 2026-12-24)', () => {
  it('is a PURE function of the slug — same slug, same face on every reload', () => {
    expect(agentAvatarUri('nano')).toBe(agentAvatarUri('nano'));
    expect(agentAvatarSvg('nano')).toBe(agentAvatarSvg('nano'));
  });

  it('different slugs render different avatars', () => {
    expect(agentAvatarUri('nano')).not.toBe(agentAvatarUri('longtest'));
  });

  it('the URI is an svg data URI; the SVG is a crispEdges viewBox 12 with the #E2DDD5 ground', () => {
    expect(agentAvatarUri('nano')).toMatch(/^data:image\/svg\+xml,/);
    const svg = agentAvatarSvg('nano');
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 12 12"/);
    expect(svg).toContain('shape-rendering="crispEdges"');
    // the template paints its OWN background rect (#E2DDD5)
    expect(svg).toContain('<rect width="12" height="12" fill="#E2DDD5" />');
  });

  it('the hash + bit-shift trait picks match the owner template (pinned values)', () => {
    expect(hashSlug('nano')).toBe(0xb33c384f); // FNV-1a, pinned
    // 'nano' → skin 2, hair color 3, body color 3, hair style 5 (beanie),
    // body style 0 (jacket) — the template's bit-shift chain, pinned
    const svg = agentAvatarSvg('nano');
    expect(svg).toContain('fill="#E0A882"'); // skin 3
    expect(svg).toContain('fill="#E64A19"'); // ginger hair
    expect(svg).toContain('fill="#26C6DA"'); // hair accent
    expect(svg).toContain('fill="#00BFA5"'); // teal body
    expect(svg).not.toContain('fill="#FF4081"'); // other hair accent — absent
  });

  it('the page renders the avatar <img> per state (intro hero / dialog bar, filling the circles)', async () => {
    const { container, getByText } = render(Page);
    await waitFor(() =>
      expect(container.querySelector('.agent-name')?.textContent).toBe('Ada')
    );
    // intro: the hero avatar
    expect(container.querySelectorAll('img.pixel-avatar')).toHaveLength(1);
    // dialog: the compact bar's avatar
    getByText('Над чем ты сейчас работаешь?').closest('button')!.click();
    await waitFor(() =>
      expect(
        container.querySelectorAll('.bubble-agent:not(.typing-bubble)').length
      ).toBe(1)
    );
    const imgs = container.querySelectorAll('img.pixel-avatar');
    expect(imgs).toHaveLength(1);
    expect(imgs[0]!.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);
    // both states' avatars come from the SAME slug seed
    expect(imgs[0]!.closest('.avatar-bar')).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* (b) the page — two states                                           */
/* ------------------------------------------------------------------ */

describe('/a2a/[slug] page', () => {
  it('intro → dialog: the asked chip rides as the bubble, the reply lands, the tray filters', async () => {
    const { container, getByText, queryByText } = render(Page);

    // intro: name, greeting, the FOUR fixed questions
    await waitFor(() =>
      expect(container.querySelector('.agent-name')?.textContent).toBe('Ada')
    );
    expect(getByText('Привет! Я AI-представитель')).toBeTruthy();
    const chips = container.querySelectorAll('.chip-full');
    expect(chips).toHaveLength(4);
    expect(chips[0]!.textContent).toContain('Над чем ты сейчас работаешь?');
    expect(chips[3]!.textContent).toContain('Какие у тебя ключевые навыки и интересы?');
    // the privacy note sits below the whole talk block
    expect(container.querySelector('.privacy-note')?.textContent).toContain(
      'Диалог не сохраняется'
    );
    expect(container.querySelector('.privacy-note')?.textContent).not.toContain(
      'почти приватный'
    );

    // the ask
    (chips[0] as HTMLButtonElement).click();

    await waitFor(() => expect(getByText('Привет, я агент!')).toBeTruthy());

    // dialog: the compact bar, the user bubble, the asked chip GONE from the tray
    expect(getByText('AI-представитель')).toBeTruthy();
    expect(container.querySelector('.bubble-user')?.textContent).toBe(
      'Над чем ты сейчас работаешь?'
    );
    // the privacy note lives under the chips in the intro card (it is
    // INTRO-scoped — hidden once the dialog opens)
    expect(container.querySelector('.privacy-note')).toBeNull();
    // the reply bubble has NO avatar in front of it (owner round 2026-12-23)
    expect(container.querySelector('.row-agent .avatar')).toBeNull();
    expect(queryByText('Продолжить диалог:')).toBeTruthy();
    // three of the four questions remain in the tray
    const trayChips = container.querySelectorAll('.chip-rest');
    expect(trayChips).toHaveLength(3);
    expect(trayChips[0]!.textContent).toContain('Расскажи о главных проектах');
  });

  it('intro talk header: two-tone mixed weight + chevron (no pixel font)', async () => {
    const { container } = render(Page);
    await waitFor(() =>
      expect(container.querySelector('.agent-name')?.textContent).toBe('Ada')
    );
    const title = container.querySelector('.talk-title');
    expect(title?.querySelector('.talk-name')?.textContent).toBe('Ada');
    expect(title?.querySelector('.talk-muted')?.textContent).toContain('Поговорить с');
    expect(title?.querySelector('.talk-chevron')).toBeTruthy();
  });

  it('all asked → the reset button replaces the tray; reset returns to intro', async () => {
    const { container, getByText, queryByText, getByRole } = render(Page);

    await waitFor(() =>
      expect(container.querySelector('.agent-name')?.textContent).toBe('Ada')
    );
    const replies = (): number =>
      container.querySelectorAll('.bubble-agent:not(.typing-bubble)').length;
    const askNext = (label: string): void => {
      getByText(label).closest('button')!.click();
    };

    // each wait pins the REPLY count (excluding the typing indicator) so
    // the previous turn has fully landed — the user bubble renders
    // immediately and would satisfy an early matcher while `pending`
    // is still set, swallowing the next click
    askNext('Над чем ты сейчас работаешь?');
    await waitFor(() => expect(replies()).toBe(1));
    askNext('Расскажи о главных проектах');
    await waitFor(() => expect(replies()).toBe(2));
    askNext('Что для тебя важно в общении и работе?');
    await waitFor(() => expect(replies()).toBe(3));
    askNext('Какие у тебя ключевые навыки и интересы?');
    await waitFor(() => expect(replies()).toBe(4));
    await waitFor(() => expect(queryByText('Продолжить диалог:')).toBeNull());

    const resetBtn = getByRole('button', { name: 'Начать диалог заново' });
    resetBtn.click();
    await waitFor(() => expect(getByText('Привет! Я AI-представитель')).toBeTruthy());
    // the transcript cleared, all four chips are back
    expect(container.querySelector('.bubble-user')).toBeNull();
    expect(container.querySelectorAll('.chip-full')).toHaveLength(4);
  });

  it('EVERY turn carries the SEEN_HI_NOTE outbound; the user bubble stays plain', async () => {
    const { container, getByText } = render(Page);
    await waitFor(() =>
      expect(container.querySelector('.agent-name')?.textContent).toBe('Ada')
    );
    const postBodies = (): string[] =>
      calls.filter((c) => c.method === 'POST').map((c) => c.body ?? '');

    getByText('Над чем ты сейчас работаешь?').closest('button')!.click();
    await waitFor(() =>
      expect(
        container.querySelectorAll('.bubble-agent:not(.typing-bubble)').length
      ).toBe(1)
    );
    // turn 1 ALREADY carries the note (the intro block greeted, not the agent)
    const first = JSON.parse(postBodies()[0]!).params.message.parts[0].text;
    expect(first.startsWith(SEEN_HI_NOTE)).toBe(true);
    expect(first.endsWith('Над чем ты сейчас работаешь?')).toBe(true);

    getByText('Расскажи о главных проектах').closest('button')!.click();
    await waitFor(() =>
      expect(
        container.querySelectorAll('.bubble-agent:not(.typing-bubble)').length
      ).toBe(2)
    );
    // turn 2: the note again…
    const second = JSON.parse(postBodies()[1]!).params.message.parts[0].text;
    expect(second.startsWith(SEEN_HI_NOTE)).toBe(true);
    expect(second.endsWith('Расскажи о главных проектах')).toBe(true);
    // …and the stateless history carries the PLAIN prior turns
    const history = JSON.parse(postBodies()[1]!).params.message.metadata.history;
    expect(history[0]).toEqual({
      role: 'user',
      text: 'Над чем ты сейчас работаешь?'
    });
    // …while the user bubbles show the PLAIN questions only
    expect(container.querySelector('.bubble-user')?.textContent).toBe(
      'Над чем ты сейчас работаешь?'
    );
    expect(container.querySelectorAll('.bubble-user')[1]!.textContent).toBe(
      'Расскажи о главных проектах'
    );
  });

  it('cache: after a reset the same question answers instantly with NO second POST', async () => {
    const { container, getByText, getByRole } = render(Page);
    await waitFor(() =>
      expect(container.querySelector('.agent-name')?.textContent).toBe('Ada')
    );
    const postCount = (): number => calls.filter((c) => c.method === 'POST').length;

    // ask all four sequentially, waiting for each REPLY count to grow
    // (a user bubble renders immediately, a reply only after its turn)
    const replies = (): number =>
      container.querySelectorAll('.bubble-agent:not(.typing-bubble)').length;
    for (const [i, q] of [
      'Над чем ты сейчас работаешь?',
      'Расскажи о главных проектах',
      'Что для тебя важно в общении и работе?',
      'Какие у тебя ключевые навыки и интересы?'
    ].entries()) {
      getByText(q).closest('button')!.click();
      await waitFor(() => expect(replies()).toBe(i + 1));
    }
    expect(postCount()).toBe(4);

    // reset → re-ask the FIRST question → the cached reply lands with no RPC
    getByRole('button', { name: 'Начать диалог заново' }).click();
    await waitFor(() => expect(container.querySelectorAll('.chip-full')).toHaveLength(4));
    getByText('Над чем ты сейчас работаешь?').closest('button')!.click();
    await waitFor(() => expect(replies()).toBe(1));
    expect(container.querySelector('.bubble-user')?.textContent).toBe(
      'Над чем ты сейчас работаешь?'
    );
    expect(postCount()).toBe(4); // unchanged — the cache served it
  });

  it('unknown slug → the not-found card', async () => {
    const original = globalThis.fetch;
    vi.stubGlobal(
      'fetch',
      (() => Promise.resolve(new Response('{"error":"x"}', { status: 404 }))) as typeof fetch
    );
    try {
      const { getByText, findByText } = render(Page);
      expect(await findByText('Агент не найден')).toBeTruthy();
      expect(getByText('Такого агента нет на хабе — проверьте адрес.')).toBeTruthy();
    } finally {
      vi.stubGlobal('fetch', original);
    }
  });
});
