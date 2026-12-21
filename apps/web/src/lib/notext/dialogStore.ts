/**
 * The client-owned dialog registry + transcript store (owner directive
 * 2026-12-20 — the TWO-OWNER SPLIT): the dialog list and the transcripts
 * live in localStorage per agent; the server task store is NEVER the
 * source of chat content again. The server (notext-node, stateless
 * tasks) keeps no message content for dialog turns — the client sends
 * the whole prior transcript with every send (api-client dialogParams)
 * and owns the rest.
 *
 * Two keys, per agent id:
 * - `notext.ask.dialogs.v1.<agentId>` — the REGISTRY:
 *   `{version:1, dialogs:{[contextId]:{id, createdAt, lastActivity,
 *   lastTaskId?, title?, preview?}}, deleted:{[contextId]:deletedAt}}`.
 *   Tombstones make deletion REAL: a deleted dialog never reappears
 *   across reloads/polls (the old local-hide hack is gone). Exception —
 *   a context whose activity is NEWER than its `deletedAt` resurrects
 *   (the tombstone expires; e.g. the migration observing fresh server
 *   activity for a context deleted on another device).
 * - `notext.ask.transcripts.v1.<agentId>` — the TRANSCRIPTS:
 *   `{version:1, transcripts:{[dialogId]:[{role:'user'|'agent', text,
 *   at}]}}`. The ONLY content source: titles derive from the last user
 *   message (truncated 48 chars), previews from the last agent message
 *   — ZERO preview fetches.
 *
 * Robustness: a JSON parse error or a quota error on read reads as an
 * empty store (the page keeps working); write failures are non-fatal —
 * the in-memory mirror keeps the session working, persistence retries
 * on the next write. Log discipline: no console output, message text
 * and tokens are never logged (the transcript text stays in storage).
 *
 * Pure module: no transport, no Svelte stores, no i18n (TZ §I4 — the
 * owning module is the ONLY writer of this key family).
 */
import type { AskSessionSummary } from '@bleak/api-client/notext';

/** The agent reference the keys are namespaced by (id) and the A2A
 * surface is routed by (slug) — same shape as chatState's AgentRef. */
export interface DialogAgentRef {
  id: string;
  slug: string;
}

/** One registry row — one dialog (an A2A contextId is the id). */
export interface DialogEntry {
  /** The dialog id == the A2A contextId (the trace id / deep link). */
  id: string;
  /** Epoch ms — the dialog's opening (migration: the oldest task). */
  createdAt: number;
  /** Epoch ms — the newest message's `at` (the list's recency). */
  lastActivity: number;
  /** The newest server task id (the migration's transcript handle). */
  lastTaskId?: string;
  /** Derived at read time from the transcript — never a fetch. */
  title?: string;
  preview?: string;
}

/** The registry file shape (v1 — versioned forever; a foreign version
 * reads as an empty store). */
export interface DialogRegistry {
  version: 1;
  dialogs: Record<string, DialogEntry>;
  /** The deletion tombstones: contextId → deletedAt (epoch ms). */
  deleted: Record<string, number>;
}

/** One transcript message — the client-owned content row. */
export interface TranscriptEntry {
  role: 'user' | 'agent';
  text: string;
  /** Epoch ms — the message's local timestamp. */
  at: number;
}

/** The transcripts file shape (v1). */
export interface TranscriptStore {
  version: 1;
  transcripts: Record<string, TranscriptEntry[]>;
}

/** One migration seed row (chatState builds them from the server
 * grouping): the dialog's existence + recency, no content. */
export interface DialogSeedRow {
  contextId: string;
  createdAt: number;
  lastActivity: number;
  lastTaskId?: string;
}

const DIALOGS_PREFIX = 'notext.ask.dialogs.v1.';
const TRANSCRIPTS_PREFIX = 'notext.ask.transcripts.v1.';

/** The title truncation (the sidebar row is single-line anyway). */
export const TITLE_LIMIT = 48;

export function dialogsKey(agentId: string): string {
  return `${DIALOGS_PREFIX}${agentId}`;
}

export function transcriptsKey(agentId: string): string {
  return `${TRANSCRIPTS_PREFIX}${agentId}`;
}

// --- the in-memory mirror (write failures are non-fatal) ---------------

const memoryRegistry = new Map<string, DialogRegistry>();
const memoryTranscripts = new Map<string, TranscriptStore>();

const emptyRegistry = (): DialogRegistry => ({ version: 1, dialogs: {}, deleted: {} });
const emptyTranscripts = (): TranscriptStore => ({ version: 1, transcripts: {} });

/** Read the registry: the in-memory mirror first (it survives a failed
 * write within the session), then localStorage. Corrupt/absent → empty. */
function readRegistry(agentId: string): DialogRegistry {
  const key = dialogsKey(agentId);
  const cached = memoryRegistry.get(key);
  if (cached !== undefined) return cached;
  let registry = emptyRegistry();
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<DialogRegistry> | null;
      if (
        parsed !== null &&
        typeof parsed === 'object' &&
        parsed.version === 1 &&
        typeof parsed.dialogs === 'object' &&
        parsed.dialogs !== null &&
        typeof parsed.deleted === 'object' &&
        parsed.deleted !== null
      ) {
        registry = {
          version: 1,
          dialogs: parsed.dialogs,
          deleted: parsed.deleted
        };
      }
    }
  } catch {
    registry = emptyRegistry(); // parse/quota error → empty store, keep going
  }
  memoryRegistry.set(key, registry);
  return registry;
}

/** Persist the registry — the mirror is updated FIRST (a failed write
 * never breaks the running session; the next write retries). */
function writeRegistry(agentId: string, registry: DialogRegistry): void {
  const key = dialogsKey(agentId);
  memoryRegistry.set(key, registry);
  try {
    localStorage.setItem(key, JSON.stringify(registry));
  } catch {
    /* quota / blocked storage — non-fatal (in-memory still works) */
  }
}

/** Read the transcript store — same mirror-then-localStorage pattern. */
function readTranscripts(agentId: string): TranscriptStore {
  const key = transcriptsKey(agentId);
  const cached = memoryTranscripts.get(key);
  if (cached !== undefined) return cached;
  let store = emptyTranscripts();
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<TranscriptStore> | null;
      if (
        parsed !== null &&
        typeof parsed === 'object' &&
        parsed.version === 1 &&
        typeof parsed.transcripts === 'object' &&
        parsed.transcripts !== null
      ) {
        store = { version: 1, transcripts: parsed.transcripts };
      }
    }
  } catch {
    store = emptyTranscripts();
  }
  memoryTranscripts.set(key, store);
  return store;
}

function writeTranscripts(agentId: string, store: TranscriptStore): void {
  const key = transcriptsKey(agentId);
  memoryTranscripts.set(key, store);
  try {
    localStorage.setItem(key, JSON.stringify(store));
  } catch {
    /* non-fatal — see writeRegistry */
  }
}

// --- the registry API ---------------------------------------------------

/** True when the agent's registry file exists (v1) in localStorage —
 * the one-time migration gate (chatState seeds it when absent). */
export function hasRegistry(agent: DialogAgentRef): boolean {
  try {
    const raw = localStorage.getItem(dialogsKey(agent.id));
    if (raw === null) return false;
    const parsed = JSON.parse(raw) as Partial<DialogRegistry> | null;
    return (
      parsed !== null &&
      typeof parsed === 'object' &&
      parsed.version === 1 &&
      typeof parsed.dialogs === 'object' &&
      parsed.dialogs !== null &&
      typeof parsed.deleted === 'object' &&
      parsed.deleted !== null
    );
  } catch {
    return false;
  }
}

/**
 * Upsert one registry row + apply the RESURRECTION rule: a tombstoned
 * context whose activity is NEWER than its `deletedAt` loses the
 * tombstone (the dialog comes back). Used by the sends (lastActivity =
 * the message time) and by the migration seed.
 */
export function noteDialog(
  agent: DialogAgentRef,
  contextId: string,
  patch: { createdAt?: number; lastActivity: number; lastTaskId?: string }
): void {
  if (contextId === '') return;
  const registry = readRegistry(agent.id);
  const tombstone = registry.deleted[contextId];
  if (tombstone !== undefined) {
    if (patch.lastActivity <= tombstone) {
      return; // stale activity — the dialog STAYS deleted (never re-added)
    }
    delete registry.deleted[contextId]; // the tombstone expired (resurrection)
  }
  const existing = registry.dialogs[contextId];
  registry.dialogs[contextId] = {
    id: contextId,
    createdAt: patch.createdAt ?? existing?.createdAt ?? patch.lastActivity,
    lastActivity: Math.max(patch.lastActivity, existing?.lastActivity ?? 0),
    ...(patch.lastTaskId !== undefined ? { lastTaskId: patch.lastTaskId } : {}),
    ...(existing?.lastTaskId !== undefined && patch.lastTaskId === undefined
      ? { lastTaskId: existing.lastTaskId }
      : {})
  };
  writeRegistry(agent.id, registry);
}

/** Create a fresh dialog: the id is CLIENT-generated (crypto.randomUUID)
 * and doubles as the A2A contextId. Returns the id. */
export function createDialog(agent: DialogAgentRef): string {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `dlg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  noteDialog(agent, id, { createdAt: Date.now(), lastActivity: Date.now() });
  return id;
}

/** The one-time migration seed: build the registry from the server
 * grouping (no content). Called ONLY when the registry file is absent. */
export function seedRegistry(agent: DialogAgentRef, rows: DialogSeedRow[]): void {
  const registry = emptyRegistry();
  for (const row of rows) {
    if (row.contextId === '') continue;
    registry.dialogs[row.contextId] = {
      id: row.contextId,
      createdAt: row.createdAt,
      lastActivity: row.lastActivity,
      ...(row.lastTaskId !== undefined ? { lastTaskId: row.lastTaskId } : {})
    };
  }
  writeRegistry(agent.id, registry);
}

/** Seed ONE dialog's transcript (the migration's one getAskTask per
 * context) — overwrites; entries arrive chronological (oldest first). */
export function seedTranscript(
  agent: DialogAgentRef,
  dialogId: string,
  entries: TranscriptEntry[]
): void {
  if (dialogId === '') return;
  const store = readTranscripts(agent.id);
  store.transcripts[dialogId] = entries.filter(
    (entry) => (entry.role === 'user' || entry.role === 'agent') && typeof entry.text === 'string'
  );
  writeTranscripts(agent.id, store);
}

/**
 * Delete a dialog FOR REAL (tombstones replace the old local-hide hack):
 * the registry row goes, `deleted[dialogId] = now` is written, and the
 * transcript is removed. A reload/poll never resurrects it (exception —
 * the resurrection rule in noteDialog: NEWER activity than the
 * tombstone, e.g. the same dialog live on another device).
 */
export function deleteDialog(agent: DialogAgentRef, dialogId: string): void {
  const registry = readRegistry(agent.id);
  delete registry.dialogs[dialogId];
  registry.deleted[dialogId] = Date.now();
  writeRegistry(agent.id, registry);
  const store = readTranscripts(agent.id);
  delete store.transcripts[dialogId];
  writeTranscripts(agent.id, store);
}

// --- the transcript API -------------------------------------------------

/** Append one message to a dialog's transcript + bump the registry's
 * lastActivity (the append IS the dialog's activity). A tombstoned id
 * with a NEWER `at` resurrects (the same rule as noteDialog). */
export function appendMessage(
  agent: DialogAgentRef,
  dialogId: string,
  message: { role: 'user' | 'agent'; text: string; at: number }
): void {
  if (dialogId === '') return;
  noteDialog(agent, dialogId, { lastActivity: message.at });
  const store = readTranscripts(agent.id);
  const list = store.transcripts[dialogId] ?? [];
  list.push({
    role: message.role === 'agent' ? 'agent' : 'user',
    text: typeof message.text === 'string' ? message.text : '',
    at: message.at
  });
  store.transcripts[dialogId] = list;
  writeTranscripts(agent.id, store);
}

/** Roll the LAST message of a role back (a failed send: the optimistic
 * user append is undone so the retry re-appends cleanly). No-op when
 * the transcript doesn't end with that role. */
export function removeLastMessage(
  agent: DialogAgentRef,
  dialogId: string,
  role: 'user' | 'agent'
): void {
  const store = readTranscripts(agent.id);
  const list = store.transcripts[dialogId];
  if (list === undefined || list.length === 0) return;
  const last = list[list.length - 1];
  if (last === undefined || last.role !== role) return;
  list.pop();
  if (list.length === 0) delete store.transcripts[dialogId];
  writeTranscripts(agent.id, store);
}

/** One dialog's transcript, chronological (oldest first). */
export function getTranscript(agent: DialogAgentRef, dialogId: string): TranscriptEntry[] {
  const list = readTranscripts(agent.id).transcripts[dialogId];
  return list !== undefined ? [...list] : [];
}

// --- the list projection ------------------------------------------------

/** Derive the title from the transcript: the LAST user message,
 * truncated to 48 chars (the sidebar row is single-line). */
export function deriveTitle(entries: TranscriptEntry[]): string {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const entry = entries[i];
    if (entry !== undefined && entry.role === 'user' && entry.text !== '') {
      return entry.text.length > TITLE_LIMIT ? entry.text.slice(0, TITLE_LIMIT) : entry.text;
    }
  }
  return '';
}

/** Derive the preview from the transcript: the LAST agent message. */
export function derivePreview(entries: TranscriptEntry[]): string {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const entry = entries[i];
    if (entry !== undefined && entry.role === 'agent' && entry.text !== '') return entry.text;
  }
  return '';
}

/** The dialog list, newest lastActivity first, projected into the
 * AskSessionSummary shape the sidebar already renders (titles/previews
 * derive from the transcript — ZERO preview fetches). */
export function listDialogs(agent: DialogAgentRef): AskSessionSummary[] {
  const registry = readRegistry(agent.id);
  const transcripts = readTranscripts(agent.id).transcripts;
  // the tombstones are skipped defensively (a stale-activity write can
  // never re-add a deleted dialog — the noteDialog gate above — but the
  // projection double-checks: a tombstoned id never renders)
  const entries = Object.values(registry.dialogs).filter(
    (entry) => registry.deleted[entry.id] === undefined
  );
  entries.sort((a, b) => {
    if (b.lastActivity !== a.lastActivity) return b.lastActivity - a.lastActivity;
    if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return entries.map((entry) => {
    const dialogTranscript = transcripts[entry.id] ?? [];
    const title = deriveTitle(dialogTranscript);
    const preview = derivePreview(dialogTranscript);
    const stamp = new Date(entry.lastActivity);
    const userTurns = dialogTranscript.filter((message) => message.role === 'user').length;
    return {
      id: entry.id,
      ...(title !== '' ? { title } : {}),
      ...(preview !== '' ? { last_message: preview } : {}),
      ...(Number.isNaN(stamp.getTime())
        ? {}
        : { updated_at: stamp.toISOString() }),
      task_count: userTurns,
      ...(entry.lastTaskId !== undefined ? { newest_task_id: entry.lastTaskId } : {})
    } satisfies AskSessionSummary;
  });
}

// --- the teardown ---------------------------------------------------------

/** Wipe the whole client-owned dialog custody (EVERY agent's registry +
 * transcripts — the account-deletion path; per-agent namespacing makes a
 * logout unnecessary). Clears the in-memory mirrors too. */
export function clearDialogStore(): void {
  memoryRegistry.clear();
  memoryTranscripts.clear();
  try {
    const doomed: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key !== null && (key.startsWith(DIALOGS_PREFIX) || key.startsWith(TRANSCRIPTS_PREFIX))) {
        doomed.push(key);
      }
    }
    for (const key of doomed) localStorage.removeItem(key);
  } catch {
    /* storage unavailable — nothing to clear */
  }
}
