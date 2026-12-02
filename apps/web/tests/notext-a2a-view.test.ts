/**
 * lib/notext/a2aView tests (TZ §8.4): list rows (truncated mono id, raw
 * status, status timestamp — no counterparty metadata on list rows), the
 * COUNTERPARTY PIN (counterparty-from-metadata only after expansion from
 * the tasks/get history's inbound message), the expansion transcript
 * (local/remote roles, text paragraphs, collapsed data JSON, artifacts)
 * and the pinned card-URL shape.
 */
import { describe, expect, it } from 'vitest';

import type { A2aTask } from '@bleak/api-client/notext';
import {
  buildA2aTranscript,
  counterpartyCardUrl,
  counterpartyFromHistory,
  taskRows,
  truncateTaskId
} from '../src/lib/notext/a2aView';

const task = (over: Partial<A2aTask> = {}): A2aTask => ({
  id: 'task-1234567890abcdef',
  contextId: 'ctx-1',
  status: { state: 'completed', timestamp: '2026-12-02T10:00:00Z' },
  ...over
});

/* ------------------------------------------------------------------ */
/* (a) list rows                                                       */
/* ------------------------------------------------------------------ */

describe('taskRows — list row rendering', () => {
  it('rows carry the truncated mono id, the raw status and the timestamp', () => {
    const rows = taskRows([
      task(),
      task({ id: 'short', status: { state: 'working', timestamp: '2026-12-02T11:00:00Z' } })
    ]);
    expect(rows[0]).toEqual({
      id: 'task-1234567890abcdef',
      idLabel: 'task-12345…',
      contextId: 'ctx-1',
      status: 'completed',
      statusAt: '2026-12-02T10:00:00Z'
    });
    expect(rows[1]?.idLabel).toBe('short'); // short ids render whole
  });

  it('truncated ids stay monospace-friendly: 10 chars + …', () => {
    expect(truncateTaskId('0123456789')).toBe('0123456789');
    expect(truncateTaskId('0123456789x')).toBe('0123456789…');
  });

  it('list rows carry NO counterparty — the pin (no sender metadata exists)', () => {
    const rows = taskRows([task()]);
    expect(Object.hasOwn(rows[0] ?? {}, 'counterpartySlug')).toBe(false);
  });

  it('missing status fields degrade to empty strings', () => {
    const rows = taskRows([{ id: 't', contextId: 'c', status: undefined as never }]);
    expect(rows[0]).toEqual({ id: 't', idLabel: 't', contextId: 'c', status: '', statusAt: '' });
  });
});

/* ------------------------------------------------------------------ */
/* (b) the counterparty pin — fills only after expansion                */
/* ------------------------------------------------------------------ */

describe('counterpartyFromHistory — the COUNTERPARTY PIN', () => {
  it('reads the inbound (role user) message metadata.from slug', () => {
    const from = counterpartyFromHistory([
      { role: 'agent', parts: [{ kind: 'text', text: 'reply' }] },
      {
        role: 'user',
        parts: [{ kind: 'text', text: 'hi' }],
        metadata: { from: 'rex' }
      }
    ]);
    expect(from).toBe('rex');
  });

  it('ignores agent-role metadata (only the INBOUND message declares it)', () => {
    const from = counterpartyFromHistory([
      { role: 'agent', parts: [], metadata: { from: 'self' } }
    ]);
    expect(from).toBeNull();
  });

  it('no metadata / absent history → null (the unknown label stays)', () => {
    expect(counterpartyFromHistory([{ role: 'user', parts: [] }])).toBeNull();
    expect(counterpartyFromHistory([])).toBeNull();
    expect(counterpartyFromHistory(undefined)).toBeNull();
    expect(counterpartyFromHistory([{ role: 'user', parts: [], metadata: { from: 42 } }])).toBeNull();
  });

  it('the card link is the pinned shape /a2a/{from}/.well-known/agent-card.json', () => {
    expect(counterpartyCardUrl('rex')).toBe('/a2a/rex/.well-known/agent-card.json');
    expect(counterpartyCardUrl('odd slug')).toBe(
      '/a2a/odd%20slug/.well-known/agent-card.json'
    );
  });
});

/* ------------------------------------------------------------------ */
/* (c) the expansion transcript                                         */
/* ------------------------------------------------------------------ */

describe('buildA2aTranscript — the agent↔agent transcript', () => {
  it('roles: agent = local (purple chip), user = remote (neutral chip)', () => {
    const transcript = buildA2aTranscript(
      task({
        history: [
          { role: 'user', parts: [{ kind: 'text', text: 'hello agent' }] },
          { role: 'agent', parts: [{ kind: 'text', text: 'hello human' }] }
        ]
      })
    );
    expect(transcript.turns[0]).toMatchObject({ role: 'user', local: false });
    expect(transcript.turns[1]).toMatchObject({ role: 'agent', local: true });
  });

  it('text parts render as paragraphs, data parts as collapsed JSON (2-space stringify)', () => {
    const transcript = buildA2aTranscript(
      task({
        history: [
          {
            role: 'user',
            parts: [
              { kind: 'text', text: 'first paragraph' },
              { kind: 'text', text: 'second paragraph' },
              { kind: 'data', data: { skill: 'summarize', limit: 3 } }
            ]
          }
        ]
      })
    );
    const blocks = transcript.turns[0]?.blocks ?? [];
    expect(blocks[0]).toEqual({ kind: 'text', text: 'first paragraph' });
    expect(blocks[1]).toEqual({ kind: 'text', text: 'second paragraph' });
    expect(blocks[2]).toEqual({
      kind: 'data',
      json: JSON.stringify({ skill: 'summarize', limit: 3 }, null, 2)
    });
  });

  it('artifacts render under the sub-header: name + collapsed content blocks', () => {
    const transcript = buildA2aTranscript(
      task({
        artifacts: [
          {
            name: 'summary',
            description: 'The digest',
            parts: [{ kind: 'data', data: { words: 42 } }]
          }
        ]
      })
    );
    expect(transcript.artifacts[0]).toMatchObject({ name: 'summary', description: 'The digest' });
    expect(transcript.artifacts[0]?.blocks[0]).toEqual({
      kind: 'data',
      json: JSON.stringify({ words: 42 }, null, 2)
    });
  });

  it('empty history/artifacts → empty turn/artifact lists', () => {
    const transcript = buildA2aTranscript(task({ history: undefined, artifacts: undefined }));
    expect(transcript.turns).toEqual([]);
    expect(transcript.artifacts).toEqual([]);
  });

  it('unknown part kinds are skipped (no crash, no garbage)', () => {
    const transcript = buildA2aTranscript(
      task({
        history: [{ role: 'user', parts: [{ kind: 'file' }, { kind: 'text', text: 'ok' }] }]
      })
    );
    expect(transcript.turns[0]?.blocks).toEqual([{ kind: 'text', text: 'ok' }]);
  });
});
