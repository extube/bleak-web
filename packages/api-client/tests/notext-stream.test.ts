/**
 * notext-client STREAM tests (DESIGN §26.1, openapi.json v1.5.0) — the SSE
 * chat-send surface: the hand-rolled SseParser (all four frame kinds,
 * heartbeat-only chunks, CRLF/LF splits across chunk boundaries, error
 * frames) and the postChatStream sender (START-failure status codes +
 * content-type guard, the a2u_ Authorization attachment, the drop-before-
 * done NetworkError, `{message}` body). The sync sender and its tests
 * (notext-client.test.ts) stay byte-identical — this is a separate file.
 *
 * Log hygiene: the sender has no console output and never logs bodies or
 * tokens — pinned at source level below (the §5/§2.3 discipline extended
 * to the stream path).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NotextClient, NotextNetworkError, SseParser } from '../src/notext/client.js';
import type { SseFrame } from '../src/notext/types.js';

const HERE = dirname(fileURLToPath(import.meta.url));

// --- the parser -------------------------------------------------------------

const frames = (chunks: string[]): SseFrame[] => {
  const parser = new SseParser();
  const out: SseFrame[] = [];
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

  it('done carries the full ConversationMessage row', () => {
    const row = { id: 'm4', conversation_id: 'c1', seq: 4, role: 'agent', content: 'Hi', metadata: '' };
    expect(frames([`event: done\ndata: ${JSON.stringify({ message: row })}\n\n`])).toEqual([
      { kind: 'done', message: row }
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

const DELTA_OK = [
  'event: phase\ndata: {"tool":"search_contacts"}\n\n',
  ': ping\n\n',
  'event: delta\ndata: {"text":"Hi"}\n\n',
  'event: done\ndata: {"message":{"id":"m4","seq":4,"role":"agent","content":"Hi"}}\n\n'
];

describe('postChatStream — the sender', () => {
  it('POSTs {message} to /api/me/agents/{id}/chats/{chat_id}/messages/stream and dispatches every frame kind', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const seen: SseFrame[] = [];
    await c.postChatStream('a1', 'c1', 'hello', undefined, {
      onPhase: (tool) => seen.push({ kind: 'phase', tool }),
      onDelta: (text) => seen.push({ kind: 'delta', text }),
      onDone: (message) => seen.push({ kind: 'done', message })
    });
    expect(rec.calls[0]?.url).toBe('/api/me/agents/a1/chats/c1/messages/stream');
    expect(rec.calls[0]?.method).toBe('POST');
    expect(rec.calls[0]?.body).toBe('{"message":"hello"}');
    expect(seen).toEqual([
      { kind: 'phase', tool: 'search_contacts' },
      { kind: 'delta', text: 'Hi' },
      { kind: 'done', message: { id: 'm4', seq: 4, role: 'agent', content: 'Hi' } }
    ]);
  });

  it('attaches the a2u_ Bearer ONLY when a session token is given (cookie flow otherwise)', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.postChatStream('a1', 'c1', 'm', 'a2u_sess', {});
    expect(rec.calls[0]?.headers['Authorization']).toBe('Bearer a2u_sess');
    await c.postChatStream('a1', 'c1', 'm', undefined, {});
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
    await expect(c.postChatStream('a1', 'c1', 'm', undefined, {})).rejects.toMatchObject({
      name: 'NotextApiError',
      status: 401,
      code: 'unauthorized'
    });
  });

  it('START failure — 2xx WITHOUT the SSE content type throws not_event_stream (the fallback signal)', async () => {
    const rec = recordingFetch(
      () =>
        new Response(JSON.stringify({ chat_id: 'c1', reply: 'blob' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await expect(c.postChatStream('a1', 'c1', 'm', undefined, {})).rejects.toMatchObject({
      name: 'NotextApiError',
      status: 200,
      code: 'not_event_stream'
    });
  });

  it('a connection drop before done throws NotextNetworkError (frames delivered so far stay dispatched)', async () => {
    const rec = recordingFetch(() => sseResponse([DELTA_OK[0] as string], { errorAfter: true }));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const seen: SseFrame[] = [];
    await expect(
      c.postChatStream('a1', 'c1', 'm', undefined, {
        onPhase: (tool) => seen.push({ kind: 'phase', tool })
      })
    ).rejects.toBeInstanceOf(NotextNetworkError);
    expect(seen).toEqual([{ kind: 'phase', tool: 'search_contacts' }]);
  });

  it('an error frame is APPLICATION data — the promise resolves, onError carries code+message', async () => {
    const rec = recordingFetch(() =>
      sseResponse(['event: error\ndata: {"error":{"code":"llm_error","message":"empty"}}\n\n'])
    );
    const c = new NotextClient({ fetch: rec.fetchImpl });
    const errors: Array<{ code: string; message: string }> = [];
    let doneSeen = false;
    await c.postChatStream('a1', 'c1', 'm', undefined, {
      onDone: () => {
        doneSeen = true;
      },
      onError: (code, message) => errors.push({ code, message })
    });
    expect(errors).toEqual([{ code: 'llm_error', message: 'empty' }]);
    expect(doneSeen).toBe(false);
  });

  it('URL-encodes the agent id and chat id in the stream path', async () => {
    const rec = recordingFetch(() => sseResponse(DELTA_OK));
    const c = new NotextClient({ fetch: rec.fetchImpl });
    await c.postChatStream('a b', 'c/d', 'm', undefined, {});
    expect(rec.calls[0]?.url).toBe('/api/me/agents/a%20b/chats/c%2Fd/messages/stream');
  });
});

// --- log hygiene ---------------------------------------------------------------

describe('stream sender log hygiene (Concept §5/§2.3 — extended to the stream path)', () => {
  it('the notext client module has NO console output anywhere (tokens/bodies are never logged)', () => {
    const src = readFileSync(join(HERE, '../src/notext/client.ts'), 'utf8');
    expect(src).not.toMatch(/console\.(log|debug|info|warn|error|trace|dir)\(/);
    // the stream sender's handlers dispatch frames — they never stringify
    // the session token or the request body into any logging path
    const streamSection = src.slice(src.indexOf('async postChatStream'));
    expect(streamSection).not.toMatch(/console\./);
  });
});
