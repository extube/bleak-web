/**
 * notext-client tests — endpoint/shape/attachment policy pinned from
 * /mount/notext-node/internal/swagger/openapi.json (+ handler sources).
 * Transport is an injected mock fetch; every test asserts the URL, the
 * method, the Bearer attachment and the parsed body shape.
 */
import { describe, expect, it } from 'vitest';
import { NotextClient, NotextApiError } from '../src/notext/client.js';

interface Recorded {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: string;
}

function recordingFetch(handler: (r: Recorded) => Response | Promise<Response>): {
  fetchImpl: typeof fetch;
  calls: Recorded[];
} {
  const calls: Recorded[] = [];
  const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const call: Recorded = {
      url: String(input),
      method: (init?.method ?? 'GET').toUpperCase(),
      headers,
      body: init?.body === undefined ? undefined : String(init.body)
    };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
  return { fetchImpl, calls };
}

const ok = (body: unknown): Response =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
const created = (body: unknown): Response =>
  new Response(JSON.stringify(body), { status: 201, headers: { 'Content-Type': 'application/json' } });
const noContent = (): Response => new Response(null, { status: 204 });
const err = (status: number, code: string, message: string): Response =>
  new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });

describe('public surface', () => {
  it('health: GET /api/health, no auth header', async () => {
    const rec = recordingFetch(() => ok({ status: 'ok', service: 'a2a-hub', time: 't', sqlite: 'ok', llm: { state: 'ok' } }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const health = await c.health();
    expect(rec.calls[0]?.url).toBe('/api/health');
    expect(rec.calls[0]?.headers['Authorization']).toBeUndefined();
    expect(health.status).toBe('ok');
    expect(health.llm.state).toBe('ok');
  });

  it('listAgents unwraps {agents: [...]}', async () => {
    const rec = recordingFetch(() => ok({ agents: [{ id: '1', slug: 'ada' }] }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const agents = await c.listAgents();
    expect(rec.calls[0]?.url).toBe('/api/agents');
    expect(agents).toEqual([{ id: '1', slug: 'ada' }]);
  });

  it('registerAgent posts the RegisterRequest and returns the once-only token', async () => {
    const rec = recordingFetch(() => created({ id: 'a1', slug: 'ada', token: 'a2h_x' }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const res = await c.registerAgent({ slug: 'ada', name: 'Ada', url_mode: 'path' });
    expect(rec.calls[0]?.method).toBe('POST');
    expect(rec.calls[0]?.body).toBe('{"slug":"ada","name":"Ada","url_mode":"path"}');
    expect(res.token).toBe('a2h_x');
  });

  it('stats and statsInteractions hit the public endpoints', async () => {
    const rec = recordingFetch((r) =>
      r.url === '/api/stats'
        ? ok({ agents: 3, conversations: 5, tasks: 9 })
        : ok({ edges: [{ from_slug: 'a', to_slug: 'b', tasks: 1, last_at: 't' }], nodes: [{ slug: 'a', name: 'A' }] })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const stats = await c.stats();
    const graph = await c.statsInteractions();
    expect(stats).toEqual({ agents: 3, conversations: 5, tasks: 9 });
    expect(graph.edges).toHaveLength(1);
    expect(graph.nodes[0]?.slug).toBe('a');
  });
});

describe('agent card + A2A JSON-RPC', () => {
  it('agentCard fetches the per-tenant well-known URL', async () => {
    const rec = recordingFetch(() => ok({ protocolVersion: '1.0', supportedInterfaces: [{ url: 'https://a2a.notext.me/ada' }] }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const card = await c.agentCard('ada');
    expect(rec.calls[0]?.url).toBe('/a2a/ada/.well-known/agent-card.json');
    expect(card.supportedInterfaces?.[0]?.url).toBe('https://a2a.notext.me/ada');
  });

  it('a2aRequest posts a JSON-RPC 2.0 envelope and returns it verbatim', async () => {
    const rec = recordingFetch(() => ok({ jsonrpc: '2.0', id: 7, result: { tasks: [], nextCursor: null } }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const res = await c.a2aRequest('ada', 'tasks/list', { pageSize: 50 }, 7);
    expect(rec.calls[0]?.url).toBe('/a2a/ada');
    expect(JSON.parse(rec.calls[0]?.body ?? '{}')).toEqual({
      jsonrpc: '2.0',
      id: 7,
      method: 'tasks/list',
      params: { pageSize: 50 }
    });
    expect(res.result).toEqual({ tasks: [], nextCursor: null });
  });

  it('a2aListTasks unwraps {tasks, nextCursor} and a2a rpc errors throw NotextApiError with the a2a code', async () => {
    const rec = recordingFetch((r) =>
      r.body?.includes('"method":"tasks/list"')
        ? ok({ jsonrpc: '2.0', id: 1, result: { tasks: [{ id: 't1', contextId: 'c1', status: { state: 'completed' } }], nextCursor: '3' } })
        : ok({ jsonrpc: '2.0', id: 1, error: { code: -32001, message: 'task not found' } })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const list = await c.a2aListTasks('ada', {});
    expect(list.tasks).toHaveLength(1);
    expect(list.nextCursor).toBe('3');
    await expect(c.a2aGetTask('ada', { id: 'nope' })).rejects.toMatchObject({
      name: 'NotextApiError',
      code: 'a2a_-32001'
    });
  });
});

describe('session surface (a2u_ bearer fallback / cookie)', () => {
  it('me() attaches the bearer when a session token is given, none otherwise (cookie)', async () => {
    const rec = recordingFetch(() => ok({ user: { id: 'u', login: 'me' }, agents: [] }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.me('a2u_tok');
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2u_tok');
    await c.me();
    expect(rec.calls[1]?.headers['Authorization']).toBeUndefined();
  });

  it('logout is POST 204', async () => {
    const rec = recordingFetch(() => noContent());
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.logout('a2u_tok')).resolves.toBeUndefined();
    expect(rec.calls[0]?.method).toBe('POST');
  });

  it('registerMyAgent posts to /api/me/agents and returns the once token', async () => {
    const rec = recordingFetch(() => created({ id: 'a1', slug: 'ada', token: 'a2h_new' }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const res = await c.registerMyAgent({ slug: 'ada' }, 'a2u_tok');
    expect(rec.calls[0]?.url).toBe('/api/me/agents');
    expect(res.token).toBe('a2h_new');
  });

  it('slugAvailable encodes the query and unwraps {available}', async () => {
    const rec = recordingFetch(() => ok({ available: true }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    expect(await c.slugAvailable('ada-lo', 'a2u_tok')).toBe(true);
    expect(rec.calls[0]?.url).toBe('/api/me/agents/slug-available?slug=ada-lo');
  });

  it('renewAgentToken returns the new token; invalidate + delete are 204', async () => {
    const rec = recordingFetch((r) =>
      r.url.includes('/token/renew') ? ok({ token: 'a2h_rotated' }) : noContent()
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    expect(await c.renewAgentToken('a1', 'a2u_tok')).toBe('a2h_rotated');
    await expect(c.invalidateAgentToken('a1', 'a2u_tok')).resolves.toBeUndefined();
    await expect(c.deleteMyAgent('a1', 'a2u_tok')).resolves.toBeUndefined();
  });

  // --- multi-token management (owner §24.3; openapi.json v1.2.0) ---

  it('listAgentTokens: GET …/tokens, unwraps {tokens}, bearer only when given', async () => {
    const rec = recordingFetch(() =>
      ok({
        tokens: [
          { id: 't1', created_at: '2026-12-01T10:00:00Z', primary: true },
          { id: 't2', created_at: '2026-12-07T09:30:00Z' }
        ]
      })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const tokens = await c.listAgentTokens('a1', 'a2u_tok');
    expect(rec.calls[0]?.url).toBe('/api/me/agents/a1/tokens');
    expect(rec.calls[0]?.method).toBe('GET');
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2u_tok');
    // ids + dates only, in served order (oldest first is the server's job)
    expect(tokens).toEqual([
      { id: 't1', created_at: '2026-12-01T10:00:00Z', primary: true },
      { id: 't2', created_at: '2026-12-07T09:30:00Z' }
    ]);
    // the cookie flow: no Authorization header without an explicit token
    await c.listAgentTokens('a1');
    expect(rec.calls[1]?.headers['Authorization']).toBeUndefined();
  });

  it('listAgentTokens: a nil `tokens` (null slice) coalesces to [] (the listChats precedent)', async () => {
    const rec = recordingFetch(() => ok({ tokens: null }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.listAgentTokens('a1')).resolves.toEqual([]);
  });

  it('createAgentToken: POST …/tokens, 201, returns the once-only {token, id}', async () => {
    const rec = recordingFetch(() =>
      created({ token: 'a2h_fresh', id: 't3', created_at: '2026-12-08T12:00:00Z' })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const res = await c.createAgentToken('a1', 'a2u_tok');
    expect(rec.calls[0]?.url).toBe('/api/me/agents/a1/tokens');
    expect(rec.calls[0]?.method).toBe('POST');
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2u_tok');
    // no request body (the endpoint takes none) and no Content-Type
    expect(rec.calls[0]?.body).toBeUndefined();
    expect(rec.calls[0]?.headers['Content-Type']).toBeUndefined();
    expect(res.token).toBe('a2h_fresh');
    expect(res.id).toBe('t3');
  });

  it('revokeAgentToken: DELETE …/tokens/{token_id}, 204 void (the id is path-encoded)', async () => {
    const rec = recordingFetch(() => noContent());
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.revokeAgentToken('a1', 't3', 'a2u_tok')).resolves.toBeUndefined();
    expect(rec.calls[0]?.url).toBe('/api/me/agents/a1/tokens/t3');
    expect(rec.calls[0]?.method).toBe('DELETE');
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2u_tok');
  });

  it('token CRUD 401/404 map to NotextApiError with the status + code', async () => {
    for (const [status, code] of [
      [401, 'unauthorized'],
      [404, 'not_found']
    ] as const) {
      for (const call of [
        (c: NotextClient) => c.listAgentTokens('a1'),
        (c: NotextClient) => c.createAgentToken('a1'),
        (c: NotextClient) => c.revokeAgentToken('a1', 't3')
      ]) {
        const rec = recordingFetch(() => err(status, code, 'm'));
        const c = new NotextClient({ fetch: rec.fetchImpl });
        const e = (await call(c).catch((error: unknown) => error)) as NotextApiError;
        expect(e).toBeInstanceOf(NotextApiError);
        expect(e.status).toBe(status);
        expect(e.code).toBe(code);
      }
    }
  });
});

describe('agent surface (a2h_ bearer required)', () => {
  const agent = (body: unknown) => recordingFetch(() => ok(body));

  it('getAgent/updateAgent attach the a2h_ bearer', async () => {
    const rec = agent({ id: 'a1', slug: 'ada', status: 'active' });
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const a = await c.getAgent('a1', 'a2h_tok');
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2h_tok');
    expect(a.slug).toBe('ada');
    await c.updateAgent('a1', { name: 'Ada' }, 'a2h_tok');
    expect(rec.calls[1]?.method).toBe('PUT');
    expect(rec.calls[1]?.headers['Authorization']).toBe('Bearer a2h_tok');
  });

  it('files CRUD shapes', async () => {
    const rec = recordingFetch((r) =>
      r.url.endsWith('/files')
        ? ok({ files: [{ id: 'f1', agent_id: 'a1', path: 'SOUL.md', kind: 'soul' }] })
        : ok({ id: 'f1', agent_id: 'a1', path: 'SOUL.md', kind: 'soul', content: '# soul' })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const metas = await c.listFiles('a1', 'a2h_tok');
    expect(metas[0]?.path).toBe('SOUL.md');
    expect(metas[0]?.kind).toBe('soul');
    const file = await c.getFile('a1', 'SOUL.md', 'a2h_tok');
    expect(file.content).toBe('# soul');
    await c.putFile('a1', 'CUSTOM.md', { content: 'x', kind: 'custom' }, 'a2h_tok');
    expect(JSON.parse(rec.calls[2]?.body ?? '{}')).toEqual({ content: 'x', kind: 'custom' });
    await c.deleteFile('a1', 'CUSTOM.md', 'a2h_tok');
    expect(rec.calls[3]?.method).toBe('DELETE');
  });

  it('ask: askSync posts the JSON-RPC message/send ask envelope with the a2h_ Bearer; listAskTasks/getAskTask unwrap the A2A results', async () => {
    const rec = recordingFetch((r) => {
      if (r.url.endsWith('/a2a/ada')) {
        const body = JSON.parse(r.body ?? '{}') as {
          id?: unknown;
          method?: string;
          params?: { message?: { contextId?: string; metadata?: { skill?: string } }; id?: string };
        };
        if (body.method === 'message/send') {
          return ok({
            jsonrpc: '2.0',
            id: body.id,
            result: { id: 't1', contextId: body.params?.message?.contextId ?? 'cx-new', status: { state: 'completed' } }
          });
        }
        if (body.method === 'tasks/list') {
          return ok({ jsonrpc: '2.0', id: body.id, result: { tasks: [{ id: 't1', contextId: 'cx1', skillId: 'ask', status: { state: 'completed' } }], nextCursor: null } });
        }
        if (body.method === 'tasks/get') {
          return ok({
            jsonrpc: '2.0',
            id: body.id,
            result: {
              id: body.params?.id,
              contextId: 'cx1',
              status: { state: 'completed' },
              history: [{ role: 'user', parts: [{ kind: 'text', text: 'hi' }] }]
            }
          });
        }
        return ok({ jsonrpc: '2.0', id: body.id, error: { code: -32601, message: 'no method' } });
      }
      return noContent();
    });
    const c = new NotextClient({ fetch: rec.fetchImpl });
    // the sync ask send: the a2h_ Bearer rides the envelope request
    const task = await c.askSync('ada', 'a2h_tok', 'hi', 'cx1');
    expect(task.id).toBe('t1');
    expect(task.contextId).toBe('cx1');
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2h_tok');
    const sent = JSON.parse(rec.calls[0]?.body ?? '{}');
    expect(sent.method).toBe('message/send');
    expect(sent.params.message.metadata).toEqual({ skill: 'ask' });
    expect(sent.params.message.parts).toEqual([{ kind: 'text', text: 'hi' }]);
    // the fresh flight omits the contextId
    const fresh = await c.askSync('ada', 'a2h_tok', 'hi');
    expect(fresh.contextId).toBe('cx-new');
    expect('contextId' in JSON.parse(rec.calls[1]?.body ?? '{}').params.message).toBe(false);
    // the history surface
    const list = await c.listAskTasks('ada', 'a2h_tok');
    expect(list.tasks).toHaveLength(1);
    // the tenant-side provenance rides the wire (2026-12-19 phantom-dialogue fix)
    expect(list.tasks[0]?.skillId).toBe('ask');
    const detail = await c.getAskTask('ada', 'a2h_tok', 't1');
    expect(detail.history?.[0]?.role).toBe('user');
  });

  it('ask: an A2A RPC error body throws NotextApiError with the a2a_ code prefix', async () => {
    const rec = recordingFetch(() =>
      ok({ jsonrpc: '2.0', id: 1, error: { code: -32004, message: 'unauthorized: a valid a2h_ bearer token is required' } })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.askSync('ada', 'bad', 'hi')).rejects.toMatchObject({
      name: 'NotextApiError',
      code: 'a2a_-32004'
    });
  });

  // --- the STATELESS dialog turn (owner directive 2026-12-20) -----------

  it('dialogSync: posts the stateless dialog envelope — NO skill field, metadata.history = the prior turns oldest-first (EXCLUDING the current message), contextId rides through', async () => {
    const rec = recordingFetch(() =>
      ok({
        jsonrpc: '2.0',
        id: 1,
        result: {
          id: 't9',
          contextId: 'dlg-1',
          status: { state: 'completed', timestamp: '2026-12-20T10:00:00Z' },
          history: [
            { role: 'user', parts: [{ kind: 'text', text: 'prior question' }] },
            { role: 'agent', parts: [{ kind: 'text', text: 'prior answer' }] },
            { role: 'user', parts: [{ kind: 'text', text: 'new question' }] },
            { role: 'agent', parts: [{ kind: 'text', text: 'the fresh reply' }] }
          ]
        }
      })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const task = await c.dialogSync(
      'ada',
      'a2h_tok',
      'new question',
      [
        { role: 'user', text: 'prior question' },
        { role: 'agent', text: 'prior answer' }
      ],
      'dlg-1'
    );
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2h_tok');
    const sent = JSON.parse(rec.calls[0]?.body ?? '{}');
    expect(sent.method).toBe('message/send');
    expect(sent.params.message.role).toBe('agent');
    expect(sent.params.message.parts).toEqual([{ kind: 'text', text: 'new question' }]);
    expect(sent.params.message.contextId).toBe('dlg-1');
    // NO skill field — a dialog turn is a plain persona message
    expect('skill' in sent.params.message.metadata).toBe(false);
    // the WHOLE prior transcript, oldest first — the current message is NOT in it
    expect(sent.params.message.metadata).toEqual({
      history: [
        { role: 'user', text: 'prior question' },
        { role: 'agent', text: 'prior answer' }
      ]
    });
    // the reply is EXTRACTED BY THE CALLER from the response history —
    // the task (with the [user, agent] pair) passes through verbatim
    expect(task.history?.map((entry) => entry.role)).toEqual(['user', 'agent', 'user', 'agent']);
    expect(task.history?.[3]?.parts?.[0]?.text).toBe('the fresh reply');
  });

  it('dialogSync: a NEW dialog sends an EMPTY metadata.history ([]) and omits the contextId — the stateless gate requires the key present', async () => {
    const rec = recordingFetch(() =>
      ok({ jsonrpc: '2.0', id: 1, result: { id: 't1', contextId: 'cx-new', status: { state: 'completed' } } })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.dialogSync('ada', 'a2h_tok', 'first!', []);
    const sent = JSON.parse(rec.calls[0]?.body ?? '{}');
    expect(sent.params.message.metadata).toEqual({ history: [] });
    expect('contextId' in sent.params.message).toBe(false);
  });

  it('dialogSync: an RPC error still throws with the a2a_ prefix (the ONE fallback maps it)', async () => {
    const rec = recordingFetch(() =>
      ok({ jsonrpc: '2.0', id: 1, error: { code: -32600, message: 'history metadata required' } })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.dialogSync('ada', 'a2h_tok', 'm', [])).rejects.toMatchObject({
      name: 'NotextApiError',
      code: 'a2a_-32600'
    });
  });

  it('chats/profiles: hub nil-slice `null` lists coalesce to [] (fresh agent)', async () => {
    // Regression (2026-12-04): a brand-new agent made GET …/chats answer
    // {"chats":null}; the raw unwrap returned null and the harness store
    // crashed on the spread → "Не удалось загрузить сессии". The client
    // must coalesce `null` to an empty array instead. (The chats surface
    // is gone with the 2026-12-19 A2A pivot — the pin survives on
    // profiles; A2A tasks/list builds its rows with make() — never nil.)
    const rec = recordingFetch(() => ok({ chats: null, profiles: null }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.listProfiles('a1', 'a2h_tok')).resolves.toEqual([]);
  });

  it('prompt / profiles / contacts shapes', async () => {
    const rec = recordingFetch((r) => {
      if (r.url.includes('/prompt')) return ok({ agent_id: 'a1', prompt: 'P', tokens: 10 });
      if (r.url.endsWith('/profiles') && r.method === 'GET') {
        return ok({ profiles: [{ id: 'p1', agent_id: 'a1', kind: 'about', text: 'x' }] });
      }
      if (r.url.endsWith('/profiles')) return created({ id: 'p1', agent_id: 'a1', kind: 'about', text: 'x' });
      return ok({ agent_id: 'a1', contacts: [{ id: '1', slug: 'bob' }], bonds: [{ slug: 'bob', score: 5 }] });
    });
    const c = new NotextClient({ fetch: rec.fetchImpl });
    expect((await c.getPrompt('a1', 'a2h_tok', 'en')).prompt).toBe('P');
    expect((await c.listProfiles('a1', 'a2h_tok'))[0]?.kind).toBe('about');
    const contacts = await c.getContacts('a1', 'a2h_tok');
    expect(contacts.contacts[0]?.slug).toBe('bob');
    expect(contacts.bonds[0]?.score).toBe(5);
  });
});

describe('error mapping ({error:{code,message}})', () => {
  it('409 agent_limit maps to NotextApiError with status+code', async () => {
    const rec = recordingFetch(() => err(409, 'agent_limit', 'each person owns one agent'));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const e = await c.registerMyAgent({ slug: 'x' }, 'a2u_tok').catch((error: unknown) => error);
    expect(e).toBeInstanceOf(NotextApiError);
    const apiError = e as NotextApiError;
    expect(apiError.status).toBe(409);
    expect(apiError.code).toBe('agent_limit');
    expect(apiError.message).toContain('each person owns one agent');
  });

  it('slug conflict / cooldown codes pass through verbatim', async () => {
    for (const [status, code] of [
      [409, 'conflict'],
      [409, 'slug_cooldown'],
      [409, 'reserved_slug'],
      [400, 'invalid_slug']
    ] as const) {
      const rec = recordingFetch(() => err(status, code, 'm'));
      const c = new NotextClient({ fetch: rec.fetchImpl });
      const e = (await c.registerMyAgent({ slug: 'x' }, 'a2u_tok').catch((error: unknown) => error)) as NotextApiError;
      expect(e.code).toBe(code);
      expect(e.status).toBe(status);
    }
  });

  it('plain-text error bodies fall back to code "unknown"', async () => {
    const rec = recordingFetch(() => new Response('gateway timeout', { status: 502 }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const e = (await c.stats().catch((error: unknown) => error)) as NotextApiError;
    expect(e.status).toBe(502);
    expect(e.code).toBe('unknown');
  });

  it('network failure → NotextNetworkError', async () => {
    const failing = (async () => {
      throw new Error('ECONNREFUSED');
    }) as unknown as typeof fetch;
    const c = new NotextClient({ fetch: failing });
    await expect(c.stats()).rejects.toMatchObject({ name: 'NotextNetworkError' });
  });
});

describe('githubStartUrl', () => {
  it('returns the OAuth entry (browser navigation, never fetched)', () => {
    expect(new NotextClient().githubStartUrl()).toBe('/api/auth/github/start');
    expect(new NotextClient({ baseUrl: 'https://hub.example' }).githubStartUrl()).toBe(
      'https://hub.example/api/auth/github/start'
    );
  });

  it('the entry consent (task 247) rides as the consent query param when passed', () => {
    expect(new NotextClient().githubStartUrl('1')).toBe('/api/auth/github/start?consent=1');
    expect(new NotextClient().githubStartUrl('2026-12-17.a')).toBe(
      '/api/auth/github/start?consent=2026-12-17.a'
    );
    expect(new NotextClient().githubStartUrl()).toBe('/api/auth/github/start');
  });
});

describe('consent passthrough (task 247 → 248)', () => {
  it('guestLogin sends the {policy_version} body when passed, none otherwise', async () => {
    const { fetchImpl, calls } = recordingFetch(() =>
      ok({ token: 'a2u_1', user: {}, agent: { id: 'a1', token: 'a2h_1' } })
    );
    const c = new NotextClient({ fetch: fetchImpl });
    await c.guestLogin({ policy_version: '1' });
    expect(calls[0]?.method).toBe('POST');
    expect(calls[0]?.url).toContain('/api/auth/guest');
    expect(JSON.parse(calls[0]?.body ?? '{}')).toEqual({ policy_version: '1' });
    const { fetchImpl: f2, calls: c2 } = recordingFetch(() =>
      ok({ token: 'a2u_1', user: {}, agent: { id: 'a1', token: 'a2h_1' } })
    );
    await new NotextClient({ fetch: f2 }).guestLogin();
    expect(c2[0]?.body).toBeUndefined();
  });

  it('devLogin sends the policy_version field when passed', async () => {
    const { fetchImpl, calls } = recordingFetch(() => ok({ token: 'a2u_1', user: {} }));
    await new NotextClient({ fetch: fetchImpl }).devLogin('octo', '1');
    expect(JSON.parse(calls[0]?.body ?? '{}')).toEqual({ login: 'octo', policy_version: '1' });
    const { fetchImpl: f2, calls: c2 } = recordingFetch(() => ok({ token: 'a2u_1', user: {} }));
    await new NotextClient({ fetch: f2 }).devLogin('octo');
    expect(JSON.parse(c2[0]?.body ?? '{}')).toEqual({ login: 'octo' });
  });

  it('deleteMe sends the DELETE with the exact confirm body (task 249)', async () => {
    const { fetchImpl, calls } = recordingFetch(() => noContent());
    await new NotextClient({ fetch: fetchImpl }).deleteMe('delete-account');
    expect(calls[0]?.method).toBe('DELETE');
    expect(calls[0]?.url).toContain('/api/me');
    expect(JSON.parse(calls[0]?.body ?? '{}')).toEqual({ confirm: 'delete-account' });
  });

  it('exportMe GETs /api/me/export and parses the attachment body (task 249)', async () => {
    const { fetchImpl, calls } = recordingFetch(() =>
      ok({ account: { id: 'u1', login: 'octo' }, agents: [{ id: 'a1' }] })
    );
    const out = await new NotextClient({ fetch: fetchImpl }).exportMe();
    expect(calls[0]?.method).toBe('GET');
    expect(calls[0]?.url).toContain('/api/me/export');
    expect(out.account).toEqual({ id: 'u1', login: 'octo' });
    expect(out.agents).toEqual([{ id: 'a1' }]);
  });
});
