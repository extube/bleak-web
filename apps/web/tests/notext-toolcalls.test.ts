/**
 * Tool-call metadata parser tests (TZ §8.2 — the pinned OpenAI-nested
 * encoding from /mount/notext-node/internal/chat/chat.go): agent turn
 * metadata {"tool_calls":[{id,type,function:{name,arguments}}]} → one row
 * per call with the arguments truncated to ~64 chars; tool turns
 * {"tool_call_id"} group under the matching row; unparseable/absent →
 * fallback rows. Pure module — no transport, no i18n.
 */
import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '@bleak/api-client/notext';
import { buildTranscript, truncateSummary, type TranscriptTurn } from '../src/lib/notext/toolcalls';

function msg(overrides: Partial<ChatMessage>): ChatMessage {
  return {
    id: `m${Math.random().toString(36).slice(2, 8)}`,
    role: 'user',
    content: '',
    ...overrides
  };
}

/** The pinned agent-turn encoding (chat.go MetadataForToolCalls). */
const TOOL_CALLS_METADATA = JSON.stringify({
  tool_calls: [
    {
      id: 'call_1',
      type: 'function',
      function: { name: 'get_weather', arguments: '{"city":"Prague"}' }
    },
    {
      id: 'call_2',
      type: 'function',
      function: { name: 'search_notes', arguments: '{"query":"a very long query string that goes well past the sixty four character truncation limit for sure"}' }
    }
  ]
});

/** The pinned tool-turn encoding (chat.go MetadataForToolResult). */
const TOOL_RESULT_METADATA = (id: string): string => JSON.stringify({ tool_call_id: id });

function turnOf(result: TranscriptTurn[], index: number): TranscriptTurn {
  const turn = result[index];
  expect(turn).toBeDefined();
  return turn as TranscriptTurn;
}

describe('agent tool_calls metadata → one row per call', () => {
  it('parses the nested function object into name + truncated-arguments summaries', () => {
    const turns = buildTranscript([
      msg({ role: 'agent', content: '', metadata: TOOL_CALLS_METADATA })
    ]);
    expect(turns).toHaveLength(1);
    const turn = turnOf(turns, 0);
    expect(turn.kind).toBe('tool');
    if (turn.kind !== 'tool') return;
    expect(turn.calls).toHaveLength(2);
    expect(turn.calls[0]?.id).toBe('call_1');
    expect(turn.calls[0]?.name).toBe('get_weather');
    expect(turn.calls[0]?.arguments).toBe('{"city":"Prague"}');
    expect(turn.calls[0]?.summary).toBe('get_weather · {"city":"Prague"}');
    expect(turn.calls[0]?.results).toEqual([]);
  });

  it('truncates long arguments to ~64 chars (plus ellipsis) in the summary, keeps the full string for the raw panel', () => {
    const turns = buildTranscript([
      msg({ role: 'agent', metadata: TOOL_CALLS_METADATA })
    ]);
    const turn = turnOf(turns, 0);
    if (turn.kind !== 'tool') return;
    const long = turn.calls[1];
    expect(long?.arguments.length).toBeGreaterThan(64);
    expect(long?.summary.startsWith('search_notes · ')).toBe(true);
    expect(long?.summary.length).toBeLessThan(long!.arguments.length);
    expect(long?.summary.endsWith('…')).toBe(true);
  });

  it('does NOT truncate at the boundary (64 chars verbatim, 65 chars → 64 + …)', () => {
    const exactly64 = 'a'.repeat(64);
    expect(truncateSummary(exactly64)).toBe(exactly64);
    expect(truncateSummary('a'.repeat(65))).toBe('a'.repeat(64) + '…');
    expect(truncateSummary('short')).toBe('short');
  });
});

describe('tool turns group by tool_call_id', () => {
  it('a following tool turn groups its content under the matching call row', () => {
    const turns = buildTranscript([
      msg({ role: 'agent', metadata: TOOL_CALLS_METADATA }),
      msg({
        role: 'tool',
        metadata: TOOL_RESULT_METADATA('call_1'),
        content: '{"tempC":21}'
      })
    ]);
    expect(turns).toHaveLength(1); // grouped — no extra turn emitted
    const turn = turnOf(turns, 0);
    if (turn.kind !== 'tool') return;
    expect(turn.calls[0]?.results).toEqual(['{"tempC":21}']);
    expect(turn.calls[1]?.results).toEqual([]);
  });

  it('multiple results and out-of-order ids all land on the matching rows', () => {
    const turns = buildTranscript([
      msg({ role: 'agent', metadata: TOOL_CALLS_METADATA }),
      msg({ role: 'tool', metadata: TOOL_RESULT_METADATA('call_2'), content: 'r2a' }),
      msg({ role: 'tool', metadata: TOOL_RESULT_METADATA('call_1'), content: 'r1' }),
      msg({ role: 'tool', metadata: TOOL_RESULT_METADATA('call_2'), content: 'r2b' })
    ]);
    const turn = turnOf(turns, 0);
    if (turn.kind !== 'tool') return;
    expect(turn.calls[0]?.results).toEqual(['r1']);
    expect(turn.calls[1]?.results).toEqual(['r2a', 'r2b']);
  });
});

describe('fallback rows (unparseable/absent metadata)', () => {
  it('a tool turn with garbage metadata → fallback row carrying the raw string', () => {
    const turns = buildTranscript([
      msg({ role: 'tool', metadata: 'not json at all', content: 'orphan result' })
    ]);
    expect(turns).toHaveLength(1);
    const turn = turnOf(turns, 0);
    expect(turn.kind).toBe('fallback');
    if (turn.kind !== 'fallback') return;
    expect(turn.role).toBe('tool');
    expect(turn.raw).toBe('not json at all');
  });

  it('a tool turn with NO metadata → fallback row (empty raw)', () => {
    const turns = buildTranscript([msg({ role: 'tool', metadata: undefined })]);
    const turn = turnOf(turns, 0);
    expect(turn.kind).toBe('fallback');
    if (turn.kind !== 'fallback') return;
    expect(turn.raw).toBe('');
  });

  it('a tool turn whose id matches no call → fallback row (not silently dropped)', () => {
    const turns = buildTranscript([
      msg({ role: 'agent', metadata: TOOL_CALLS_METADATA }),
      msg({ role: 'tool', metadata: TOOL_RESULT_METADATA('call_unknown'), content: 'lost' })
    ]);
    expect(turns).toHaveLength(2);
    expect(turnOf(turns, 1).kind).toBe('fallback');
  });

  it('an agent turn with metadata that is NOT tool_calls → fallback row', () => {
    const turns = buildTranscript([
      msg({ role: 'agent', metadata: '{"something":"else"}', content: '' })
    ]);
    const turn = turnOf(turns, 0);
    expect(turn.kind).toBe('fallback');
    if (turn.kind !== 'fallback') return;
    expect(turn.role).toBe('agent');
    expect(turn.raw).toBe('{"something":"else"}');
  });
});

describe('plain turns pass through', () => {
  it('user turns → user bubbles; agent turns without metadata → agent blocks', () => {
    const turns = buildTranscript([
      msg({ id: 'u1', role: 'user', content: 'hi' }),
      msg({ id: 'a1', role: 'agent', content: 'hello — no tools here' })
    ]);
    expect(turns).toHaveLength(2);
    expect(turns[0]).toMatchObject({ kind: 'user', id: 'u1', content: 'hi' });
    expect(turns[1]).toMatchObject({ kind: 'agent', id: 'a1', content: 'hello — no tools here' });
  });

  it('a full round-trip: user → agent calls → tool results → agent reply, in order', () => {
    const turns = buildTranscript([
      msg({ id: 'u1', role: 'user', content: 'what is the weather?' }),
      msg({ id: 'a1', role: 'agent', content: '', metadata: TOOL_CALLS_METADATA }),
      msg({ id: 't1', role: 'tool', metadata: TOOL_RESULT_METADATA('call_1'), content: '{"tempC":21}' }),
      msg({ id: 'a2', role: 'agent', content: 'It is 21°C in Prague.' })
    ]);
    expect(turns.map((t) => t.kind)).toEqual(['user', 'tool', 'agent']);
    const callTurn = turnOf(turns, 1);
    if (callTurn.kind === 'tool') {
      expect(callTurn.id).toBe('a1'); // the row belongs to the agent turn
      expect(callTurn.calls).toHaveLength(2);
    }
  });

  it('empty history → empty transcript', () => {
    expect(buildTranscript([])).toEqual([]);
  });
});
