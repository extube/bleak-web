/**
 * The client-owned dialog registry + transcript store (owner directive
 * 2026-12-20): registry persistence across a simulated reload, the
 * tombstone delete + the resurrection rule, transcript append/reload,
 * title/preview derivation, and the hostile-storage degradation (a
 * corrupt/quota read reads as empty, a failed write is non-fatal).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  appendMessage,
  clearDialogStore,
  createDialog,
  deleteDialog,
  derivePreview,
  deriveTitle,
  dialogsKey,
  getTranscript,
  hasRegistry,
  listDialogs,
  noteDialog,
  removeLastMessage,
  seedRegistry,
  seedTranscript,
  transcriptsKey
} from '../src/lib/notext/dialogStore';

const AGENT = { id: 'a1', slug: 'ada' };

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  clearDialogStore();
});

describe('the dialog registry — persistence across a simulated reload', () => {
  it('createDialog writes the registry file (v1) under the agent-namespaced key; the id is the contextId', () => {
    const id = createDialog(AGENT);
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(hasRegistry(AGENT)).toBe(true);
    const raw = JSON.parse(localStorage.getItem(dialogsKey('a1')) ?? '{}') as {
      version: number;
      dialogs: Record<string, { id: string; createdAt: number; lastActivity: number }>;
      deleted: Record<string, number>;
    };
    expect(raw.version).toBe(1);
    expect(raw.dialogs[id]?.id).toBe(id);
    expect(raw.dialogs[id]?.createdAt).toBeGreaterThan(0);
    expect(raw.deleted).toEqual({});
  });

  it('listDialogs survives a fresh module load (the reload simulation): the data lives in localStorage, not in the module', async () => {
    const id = createDialog(AGENT);
    appendMessage(AGENT, id, { role: 'user', text: 'hello there', at: 1000 });
    appendMessage(AGENT, id, { role: 'agent', text: 'hi!', at: 2000 });
    // simulate a reload: drop every in-memory module state and re-import
    vi.resetModules();
    const fresh = await import('../src/lib/notext/dialogStore');
    const list = fresh.listDialogs(AGENT);
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe(id);
    expect(list[0]?.title).toBe('hello there');
    expect(list[0]?.last_message).toBe('hi!');
    expect(fresh.hasRegistry(AGENT)).toBe(true);
  });

  it('listDialogs sorts newest lastActivity first and projects the AskSessionSummary shape', () => {
    seedRegistry(AGENT, [
      { contextId: 'old', createdAt: 100, lastActivity: 200 },
      { contextId: 'new', createdAt: 300, lastActivity: 900 }
    ]);
    seedTranscript(AGENT, 'old', [
      { role: 'user', text: 'old question', at: 100 },
      { role: 'agent', text: 'old answer', at: 200 }
    ]);
    const list = listDialogs(AGENT);
    expect(list.map((row) => row.id)).toEqual(['new', 'old']);
    expect(list[0]?.updated_at).toBe(new Date(900).toISOString());
    expect(list[1]?.title).toBe('old question');
    expect(list[1]?.last_message).toBe('old answer');
    expect(list[1]?.task_count).toBe(1);
  });
});

describe('the tombstone delete + the resurrection rule', () => {
  it('deleteDialog removes the row, writes the tombstone and drops the transcript — the dialog never reappears on a later read', async () => {
    const id = createDialog(AGENT);
    appendMessage(AGENT, id, { role: 'user', text: 'to be removed', at: 1000 });
    deleteDialog(AGENT, id);
    expect(listDialogs(AGENT).map((row) => row.id)).not.toContain(id);
    expect(getTranscript(AGENT, id)).toEqual([]);
    const raw = JSON.parse(localStorage.getItem(dialogsKey('a1')) ?? '{}') as {
      deleted: Record<string, number>;
    };
    expect(raw.deleted[id]).toBeGreaterThan(0);
    // across a simulated reload it STAYS deleted
    vi.resetModules();
    const fresh = await import('../src/lib/notext/dialogStore');
    expect(fresh.listDialogs(AGENT).map((row) => row.id)).not.toContain(id);
  });

  it('a context whose activity is NEWER than its deletedAt RESURRECTS (the tombstone expires); an older activity does not', () => {
    const id = 'ctx-1';
    seedRegistry(AGENT, [{ contextId: id, createdAt: 100, lastActivity: 500 }]);
    deleteDialog(AGENT, id);
    expect(listDialogs(AGENT)).toHaveLength(0);
    // STALE activity (older than the tombstone): stays deleted
    const tombstoneAt = (JSON.parse(localStorage.getItem(dialogsKey('a1')) ?? '{}') as {
      deleted: Record<string, number>;
    }).deleted[id] as number;
    expect(tombstoneAt).toBeGreaterThan(0);
    noteDialog(AGENT, id, { lastActivity: tombstoneAt - 1 });
    expect(listDialogs(AGENT)).toHaveLength(0);
    // FRESH activity (newer than the tombstone): the dialog returns
    noteDialog(AGENT, id, { lastActivity: tombstoneAt + 1 });
    const rows = listDialogs(AGENT);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe(id);
    // and the tombstone is gone from the file
    const raw = JSON.parse(localStorage.getItem(dialogsKey('a1')) ?? '{}') as {
      deleted: Record<string, number>;
    };
    expect(raw.deleted[id]).toBeUndefined();
  });

  it('appendMessage applies the same resurrection rule (a message newer than the tombstone brings the dialog back)', () => {
    const id = 'ctx-2';
    seedRegistry(AGENT, [{ contextId: id, createdAt: 100, lastActivity: 500 }]);
    deleteDialog(AGENT, id);
    appendMessage(AGENT, id, { role: 'user', text: 'back from the dead', at: Date.now() + 10_000 });
    expect(listDialogs(AGENT).map((row) => row.id)).toContain(id);
    expect(getTranscript(AGENT, id)).toHaveLength(1);
  });
});

describe('the transcript store — append/reload/rollback', () => {
  it('appendMessage appends chronologically under the per-agent transcript key; getTranscript reads it back', () => {
    const id = createDialog(AGENT);
    appendMessage(AGENT, id, { role: 'user', text: 'q1', at: 10 });
    appendMessage(AGENT, id, { role: 'agent', text: 'a1', at: 20 });
    appendMessage(AGENT, id, { role: 'user', text: 'q2', at: 30 });
    expect(getTranscript(AGENT, id)).toEqual([
      { role: 'user', text: 'q1', at: 10 },
      { role: 'agent', text: 'a1', at: 20 },
      { role: 'user', text: 'q2', at: 30 }
    ]);
    const raw = JSON.parse(localStorage.getItem(transcriptsKey('a1')) ?? '{}') as {
      version: number;
      transcripts: Record<string, Array<{ role: string; text: string; at: number }>>;
    };
    expect(raw.version).toBe(1);
    expect(raw.transcripts[id]).toHaveLength(3);
  });

  it('removeLastMessage rolls the last user append back (the failed-send undo) and is a no-op when the last row is another role', () => {
    const id = createDialog(AGENT);
    appendMessage(AGENT, id, { role: 'user', text: 'q1', at: 10 });
    appendMessage(AGENT, id, { role: 'agent', text: 'a1', at: 20 });
    removeLastMessage(AGENT, id, 'user'); // the last row is the agent reply — untouched
    expect(getTranscript(AGENT, id)).toHaveLength(2);
    appendMessage(AGENT, id, { role: 'user', text: 'q2', at: 30 });
    removeLastMessage(AGENT, id, 'user');
    expect(getTranscript(AGENT, id)).toEqual([
      { role: 'user', text: 'q1', at: 10 },
      { role: 'agent', text: 'a1', at: 20 }
    ]);
  });

  it('deleteDialog removes the transcript file row too (the only content source dies with the dialog)', () => {
    const id = createDialog(AGENT);
    appendMessage(AGENT, id, { role: 'user', text: 'gone', at: 10 });
    deleteDialog(AGENT, id);
    const raw = JSON.parse(localStorage.getItem(transcriptsKey('a1')) ?? '{}') as {
      transcripts: Record<string, unknown>;
    };
    expect(raw.transcripts[id]).toBeUndefined();
  });

  it('an unknown dialog reads as an empty transcript', () => {
    expect(getTranscript(AGENT, 'never-created')).toEqual([]);
  });
});

describe('the title/preview derivation (zero fetches)', () => {
  it('title = the LAST user message truncated to 48 chars; preview = the LAST agent message', () => {
    const entries = [
      { role: 'user' as const, text: 'first question', at: 1 },
      { role: 'agent' as const, text: 'first answer', at: 2 },
      { role: 'user' as const, text: 'x'.repeat(60), at: 3 },
      { role: 'agent' as const, text: 'final answer', at: 4 }
    ];
    expect(deriveTitle(entries)).toBe('x'.repeat(48));
    expect(derivePreview(entries)).toBe('final answer');
  });

  it('an empty/agent-only transcript derives an empty title (the row shows the id, like the old fetch-failure rows)', () => {
    expect(deriveTitle([])).toBe('');
    expect(derivePreview([])).toBe('');
    expect(deriveTitle([{ role: 'agent', text: 'only agent', at: 1 }])).toBe('');
    expect(derivePreview([{ role: 'agent', text: 'only agent', at: 1 }])).toBe('only agent');
  });
});

describe('hostile storage — the page never crashes', () => {
  it('a corrupt registry/transcript file reads as an EMPTY store (and the next write replaces it)', () => {
    localStorage.setItem(dialogsKey('a1'), '{not json');
    localStorage.setItem(transcriptsKey('a1'), 'garbage');
    expect(hasRegistry(AGENT)).toBe(false);
    expect(listDialogs(AGENT)).toEqual([]);
    expect(getTranscript(AGENT, 'x')).toEqual([]);
    // the module keeps working: a create rewrites a valid file
    const id = createDialog(AGENT);
    expect(listDialogs(AGENT).map((row) => row.id)).toContain(id);
    expect(hasRegistry(AGENT)).toBe(true);
  });

  it('a foreign version / wrong shape reads as an empty store', () => {
    localStorage.setItem(dialogsKey('a1'), JSON.stringify({ version: 2, dialogs: {} }));
    expect(hasRegistry(AGENT)).toBe(false);
    expect(listDialogs(AGENT)).toEqual([]);
  });

  it('a failed write is non-fatal: the in-memory mirror keeps the session working', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');
    try {
      // happy-dom's localStorage doesn't ride Storage.prototype — swap the
      // whole storage object for a quota-blocked stub (reads: empty)
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          return {
            getItem: () => null,
            setItem: () => {
              throw new DOMException('quota', 'QuotaExceededError');
            },
            removeItem: () => undefined,
            key: () => null,
            length: 0
          };
        }
      });
      const id = createDialog(AGENT);
      appendMessage(AGENT, id, { role: 'user', text: 'in memory only', at: 5 });
      // the store still answers from the mirror…
      expect(listDialogs(AGENT).map((row) => row.id)).toContain(id);
      expect(getTranscript(AGENT, id)).toHaveLength(1);
      // …while persistence honestly stayed absent (the next write retries)
      expect(hasRegistry(AGENT)).toBe(false);
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original);
      clearDialogStore();
    }
  });
});
