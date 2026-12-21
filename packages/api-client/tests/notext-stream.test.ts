/**
 * notext-client STREAM tests (DESIGN §26.1 + the A2A surface) — the SSE
 * ask-send surface: the hand-rolled SseParser (all four frame kinds,
 * heartbeat-only chunks, CRLF/LF splits across chunk boundaries, error
 * frames) and the askStream sender (START-failure status codes +
 * content-type guard, the a2h_ Authorization attachment, the drop-before-
 * done NetworkError, the JSON-RPC `message/stream` envelope with the
 * ask-skill message). The sync sender and its tests
 * (notext-client.test.ts) are separate — the ONE-fallback pair.
 *
 * Log hygiene: the sender has no console output and never logs bodies or
 * tokens — pinned at source level below (the §5/§2.3 discipline extended
 * to the stream path).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abortActiveStreams, NotextClient, NotextNetworkError, SseParser } from '../src/notext/client.js';
import type { AskStreamFrame } from '../src/notext/types.js';

const HERE = dirname(fileURLToPath(import.meta.url));

// --- the parser -------------------------------------------------------------

const frames = (chunks: string[]): AskStreamFrame[] => {
  const parser = new SseParser();
  const out: AskStreamFrame[] = [];
  for (const chunk of chunks) out.push(...parser.push(chunk));
  out.push(...parser.end());
  return out;
};

describe('SseParser — the four frame kinds', () => {
  it('delta', () => {
    expect(frames(['event: delta\ndata: {"text":"Hel"}\n\nevent: delta\ndata: {"text":"lo"}\n\n'])).toEqual([
      { kind: 'delta', text: 'Hel' },
      { kind: 'delta', text: 'lo' }
    ]);
  });

  it('phase', () => {
    expect(frames(['event: phase\ndata: {"tool":"search_contacts"}\n\n'])).toEqual([
      { kind: 'phase', tool: 'search_contacts' }
    ]);
  });

  it('done carries the full A2A Task (id + status; the contextId rides it)', () => {
    const task = { id: 't9', contextId: 'c1', status: { state: 'completed', timestamp: 't' } };
    expect(frames([`event: done\ndata: ${JSON.stringify(task)}\n\n`])).toEqual([
      { kind: 'done', task }
    ]);
  });

  it('error', () => {
    expect(frames(['event: error\ndata: {"error":{"code":"llm_unavailable","message":"down"}}\n\n'])).toEqual([
      { kind: 'error', code: 'llm_unavailable', message: 'down' }
    ]);
  });

  it('unknown event names and malformed payloads are skipped', () => {
    expect(frames(['event: future\ndata: {"x":1}\n\nevent: delta\ndata: not-json\n\n'])).toEqual([]);
  });

  it('a trailing event without its terminating blank line still flushes at end()', () => {
    expect(frames(['event: delta\ndata: {"text":"tail"}'])).toEqual([{ kind: 'delta', text: 'tail' }]);
  });
});

describe('SseParser — heartbeats + line terminators', () => {
  it('heartbeat-only chunks (`: ping`) produce ZERO frames', () => {
    expect(frames([': ping\n\n', ': ping\r\n\r\n', ': keep-alive\n\n'])).toEqual([]);
  });

  it('a heartbeat BETWEEN events is ignored; events still parse', () => {
    expect(
      frames([': ping\n\nevent: phase\ndata: {"tool":"networking"}\n\n: ping\n\n'])
    ).toEqual([{ kind: 'phase', tool: 'networking' }]);
  });

  it('LF events split across arbitrary chunk boundaries', () => {
    expect(frames(['event: del', 'ta\nda', 'ta: {"text":"a"}\n', '\nevent: ph', 'ase\ndata: {"tool":"t"}', '\n\n'])).toEqual([
      { kind: 'delta', text: 'a' },
      { kind: 'phase', tool: 't' }
    ]);
  });

  it('CRLF events split across chunk boundaries — the CR held back until the LF arrives', () => {
    // the first chunk ends mid-terminator ("\r" only): the parser must NOT
    // treat it as a lone-CR terminator before seeing the next chunk
    expect(frames(['event: delta\r', '\ndata: {"text":"x"}\r\n\r', '\n'])).toEqual([
      { kind: 'delta', text: 'x' }
    ]);
  });

  it('lone CR terminators parse (the SSE grammar allows them)', () => {
    expect(frames(['event: delta\rdata: {"text":"x"}\r\r'])).toEqual([{ kind: 'delta', text: 'x' }]);
  });

  it('a lone CR at the END of the final chunk flushes at end()', () => {
    expect(frames(['event: delta\rdata: {"text":"x"}\r\r'])).toEqual([{ kind: 'delta', text: 'x' }]);
  });

  it('multi-line data is joined with \\n — JSON-parsable when the split is between tokens', () => {
    // `{"text":` + "\n" + `"x"}` is one valid JSON document (whitespace
    // between tokens): the delta parses
    expect(frames(['event: delta\r\ndata: {"text":\r\ndata: "x"}\r\n\r\n'])).toEqual([
      { kind: 'delta', text: 'x' }
    ]);
  });

  it('multi-line data joined with \\n fails JSON for non-document payloads — skipped, not crashed', () => {
    expect(frames(['event: delta\ndata: line1\ndata: line2\n\n'])).toEqual([]);
  });
});

// --- the sender ---------------------------------------------------------------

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

const SSE = 'text/event-stream';

const sseResponse = (chunks: string[], opts?: { errorAfter?: boolean }): Response => {
  const encoder = new TextEncoder();
  let i = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < chunks.length) controller.enqueue(encoder.encode(chunks[i++] as string));
      else if (opts?.errorAfter === true) controller.error(new Error('connection reset'));
      else controller.close();
    }
  });
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': SSE }
  });
};

const DONE_TASK = { id: 't9', contextId: 'cx1', status: { state: 'completed', timestamp: 't' } };

const DELTA_OK = [
  'event: phase\ndata: {"tool":"search_contacts"}\n\n',
  ': ping\n\n',
  'event: delta\ndata: {"text":"Hi"}\n\n',
  `event: done\ndata: ${JSON.stringify(DONE_TASK)}\n\n`
];

describe('askStream — the sender', () => {
  it('POSTs the JSON-RPC message/stream envelope to /a2a/{slug} (the ask-skill message, metadata skill:"ask") and dispatches every frame kind', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const seen: AskStreamFrame[] = [];
    await c.askStream('ada', 'a2h_tok', 'hello', undefined, {
      onPhase: (tool) => seen.push({ kind: 'phase', tool }),
      onDelta: (text) => seen.push({ kind: 'delta', text }),
      onDone: (task) => seen.push({ kind: 'done', task })
    });
    expect(rec.calls[0]?.url).toBe('/a2a/ada');
    expect(rec.calls[0]?.method).toBe('POST');
    expect(JSON.parse(rec.calls[0]?.body ?? '{}')).toEqual({
      jsonrpc: '2.0',
      id: 1,
      method: 'message/stream',
      params: {
        message: {
          role: 'agent',
          parts: [{ kind: 'text', text: 'hello' }],
          metadata: { skill: 'ask' }
        }
      }
    });
    expect(seen).toEqual([
      { kind: 'phase', tool: 'search_contacts' },
      { kind: 'delta', text: 'Hi' },
      { kind: 'done', task: DONE_TASK }
    ]);
  });

  it('a contextId continues the dialogue (rides params.message.contextId); a fresh flight omits it', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.askStream('ada', 'a2h_tok', 'm', 'cx7', {});
    const withContext = JSON.parse(rec.calls[0]?.body ?? '{}');
    expect(withContext.params.message.contextId).toBe('cx7');
    await c.askStream('ada', 'a2h_tok', 'm', undefined, {});
    const fresh = JSON.parse(rec.calls[1]?.body ?? '{}');
    expect('contextId' in fresh.params.message).toBe(false);
  });

  it('attaches the a2h_ Bearer and omits the header for an empty token', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.askStream('ada', 'a2h_agent', 'm', undefined, {});
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2h_agent');
    await c.askStream('ada', '', 'm', undefined, {});
    expect(rec.calls[1]?.headers['Authorization']).toBeUndefined();
  });

  it('START failure — non-2xx plain JSON throws NotextApiError with the status + code', async () => {
    const rec = recordingFetch(() =>
      new Response(JSON.stringify({ error: { code: 'unauthorized', message: 'no session' } }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.askStream('ada', 'a2h_tok', 'm', undefined, {})).rejects.toMatchObject({
      name: 'NotextApiError',
      status: 401,
      code: 'unauthorized'
    });
  });

  it('START failure — 2xx WITHOUT the SSE content type throws not_event_stream (the fallback signal)', async () => {
    const rec = recordingFetch(
      () =>
        new Response(JSON.stringify({ jsonrpc: '2.0', id: 1, error: { code: -32003, message: 'internal' } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.askStream('ada', 'a2h_tok', 'm', undefined, {})).rejects.toMatchObject({
      name: 'NotextApiError',
      status: 200,
      code: 'not_event_stream'
    });
  });

  it('a connection drop before done throws NotextNetworkError (frames delivered so far stay dispatched)', async () => {
    const rec = recordingFetch(() => sseResponse([DELTA_OK[0] as string], { errorAfter: true }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const seen: AskStreamFrame[] = [];
    await expect(
      c.askStream('ada', 'a2h_tok', 'm', undefined, {
        onPhase: (tool) => seen.push({ kind: 'phase', tool })
      })
    ).rejects.toBeInstanceOf(NotextNetworkError);
    expect(seen).toEqual([{ kind: 'phase', tool: 'search_contacts' }]);
  });

  it('an error frame is APPLICATION data — the promise resolves, onError carries code+message', async () => {
    const rec = recordingFetch(() =>
      sseResponse(['event: error\ndata: {"error":{"code":"internal","message":"LLM reply failed"}}\n\n'])
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const errors: Array<{ code: string; message: string }> = [];
    let doneSeen = false;
    await c.askStream('ada', 'a2h_tok', 'm', undefined, {
      onDone: () => {
        doneSeen = true;
      },
      onError: (code, message) => errors.push({ code, message })
    });
    expect(errors).toEqual([{ code: 'internal', message: 'LLM reply failed' }]);
    expect(doneSeen).toBe(false);
  });

  it('URL-encodes the agent slug in the A2A path', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.askStream('a b', 'a2h_tok', 'm', undefined, {});
    expect(rec.calls[0]?.url).toBe('/a2a/a%20b');
  });
});

// --- the stateless dialog stream (owner directive 2026-12-20) ------------

describe('dialogStream — the stateless dialog send rides the SAME stream machine', () => {
  it('POSTs the message/stream envelope WITHOUT a skill field; metadata.history = the prior turns, contextId rides through; frames dispatch identically', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const seen: AskStreamFrame[] = [];
    await c.dialogStream(
      'ada',
      'a2h_tok',
      'follow-up',
      [
        { role: 'user', text: 'prior question' },
        { role: 'agent', text: 'prior answer' }
      ],
      'dlg-9',
      { onDelta: (text) => seen.push({ kind: 'delta', text }) }
    );
    expect(JSON.parse(rec.calls[0]?.body ?? '{}')).toEqual({
      jsonrpc: '2.0',
      id: 1,
      method: 'message/stream',
      params: {
        message: {
          role: 'agent',
          parts: [{ kind: 'text', text: 'follow-up' }],
          contextId: 'dlg-9',
          metadata: {
            history: [
              { role: 'user', text: 'prior question' },
              { role: 'agent', text: 'prior answer' }
            ]
          }
        }
      }
    });
    expect('skill' in JSON.parse(rec.calls[0]?.body ?? '{}').params.message.metadata).toBe(false);
    expect(seen).toEqual([{ kind: 'delta', text: 'Hi' }]);
  });

  it('a fresh dialog: metadata.history [] and no contextId', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.dialogStream('ada', 'a2h_tok', 'first', [], undefined, {});
    const sent = JSON.parse(rec.calls[0]?.body ?? '{}');
    expect(sent.params.message.metadata).toEqual({ history: [] });
    expect('contextId' in sent.params.message).toBe(false);
  });

  it('the START-failure / drop semantics are identical (the ONE sync fallback signals)', async () => {
    const rec = recordingFetch(() => sseResponse([DELTA_OK[0] as string], { errorAfter: true }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(
      c.dialogStream('ada', 'a2h_tok', 'm', [], undefined, {})
    ).rejects.toBeInstanceOf(NotextNetworkError);
  });

  it('the done task carries the response history ([user, agent]) — the caller extracts the reply from it', async () => {
    const doneTask = {
      id: 't2',
      contextId: 'dlg-9',
      status: { state: 'completed', timestamp: 't' },
      history: [
        { role: 'user', parts: [{ kind: 'text', text: 'q' }] },
        { role: 'agent', parts: [{ kind: 'text', text: 'a' }] }
      ]
    };
    const rec = recordingFetch(() =>
      sseResponse([`event: done\ndata: ${JSON.stringify(doneTask)}\n\n`])
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    let reply: string | null = null;
    await c.dialogStream('ada', 'a2h_tok', 'q', [], 'dlg-9', {
      onDone: (task) => {
        const last = task.history?.[task.history.length - 1];
        reply =
          last?.role === 'agent'
            ? (last.parts ?? []).filter((p) => p.kind === 'text').map((p) => p.text ?? '').join('\n')
            : null;
      }
    });
    expect(reply).toBe('a');
  });
});

// --- log hygiene ---------------------------------------------------------------

describe('stream sender log hygiene (Concept §5/§2.3 — extended to the stream path)', () => {
  it('the notext client module has NO console output anywhere (tokens/bodies are never logged)', () => {
    const src = readFileSync(join(HERE, '../src/notext/client.ts'), 'utf8');
    expect(src).not.toMatch(/console\.(log|debug|info|warn|error|trace|dir)\(/);
    // the stream sender's handlers dispatch frames — they never stringify
    // the session token or the request body into any logging path
    const streamSection = src.slice(src.indexOf('async askStream'));
    expect(streamSection).not.toMatch(/console\./);
  });
});

// --- the teardown hook (owner directive 2026-12-21 — the logout bug) -----

describe('abortActiveStreams — no stream survives a session teardown', () => {
  /** A response whose body delivers ONE delta and then HANGS forever
   * (the generation is still running); the fake honors the fetch
   * signal — an abort errors the body, like a real connection cut. */
  const hangingResponse = (signal?: AbortSignal | null): Response => {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('event: delta\ndata: {"text":"Hel"}\n\n'));
        signal?.addEventListener('abort', () => controller.error(new Error('aborted')));
        // ...and never closes — the in-flight generation
      }
    });
    return new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };

  it('abortActiveStreams kills the in-flight stream (the read loop rejects NetworkError)', async () => {
    const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) =>
      hangingResponse(init?.signal ?? null)) as typeof fetch;
    const c = new NotextClient({ fetch: fetchImpl });
    const seen: string[] = [];
    const flight = c
      .dialogStream('ada', 'a2h_tok', 'm', [], undefined, {
        onDelta: (text) => seen.push(text)
      })
      .then(() => {
        throw new Error('the stream must NOT complete after the abort');
      });
    await new Promise((r) => setTimeout(r, 10)); // the first delta lands
    expect(seen).toEqual(['Hel']);
    abortActiveStreams();
    await expect(flight).rejects.toBeInstanceOf(NotextNetworkError);
    // idempotent: a second abort over the empty registry is a no-op
    expect(() => abortActiveStreams()).not.toThrow();
  });

  it('abortActiveStreams with nothing in flight is a no-op', () => {
    expect(() => abortActiveStreams()).not.toThrow();
  });
});
