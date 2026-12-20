/**
 * The saved-ask-dialogues list state — a thin facade over the CLIENT-OWNED
 * dialog registry (dialogStore.ts; owner directive 2026-12-20, the
 * TWO-OWNER SPLIT): the dialog list + transcripts live in localStorage
 * per agent; the server task store is NEVER the source of chat content.
 *
 * The facade keeps the store names the harness page/layout import
 * (`sessions` / `sessionsStatus`) and owns the ONE-TIME MIGRATION: when
 * the registry file is absent, the existing server grouping logic
 * (tasks/list, up to 3 pages of 100, ask-skill rows only) seeds the
 * registry — createdAt from the oldest task, lastActivity from the
 * newest — and, for at most the 20 most recent contexts, seeds the
 * transcript by ONE tasks/get (full history) per context. After that
 * the client owns everything: tasks/list is never fetched for the list
 * again (the 15 s list poller is obsolete — the registry is the store).
 *
 * Deleting: the tombstone delete (dialogStore.deleteDialog) — a deleted
 * dialog NEVER reappears across reloads/polls; the server data is
 * untouched (the stateless server keeps no content anyway).
 *
 * Token discipline: every call reads the stored `notext.agentToken.<id>`
 * via the owning module (agentTokens.ts); tokens are never logged, never
 * in URLs, never in error copy. No polling primitive here (TZ §I7).
 */
import { writable, get } from 'svelte/store';
import type { AskSessionSummary, A2aTask } from '@bleak/api-client/notext';
import { notext } from './api';
import { getAgentToken } from './agentTokens';
import {
  deleteDialog as deleteDialogStored,
  hasRegistry,
  listDialogs,
  seedRegistry,
  seedTranscript,
  type DialogAgentRef,
  type DialogSeedRow,
  type TranscriptEntry
} from './dialogStore';

export type SessionsStatus = 'idle' | 'loading' | 'ready' | 'error';

/** The agent reference the A2A surface needs: the token is stored per
 * agent ID, the tenant route is keyed by SLUG. */
export type AgentRef = DialogAgentRef;

export const sessions = writable<AskSessionSummary[]>([]);
export const sessionsStatus = writable<SessionsStatus>('idle');

let currentAgentId: string | null = null;

/** tasks/list pagination of the migration pass (the existing logic). */
const MIGRATION_PAGE_SIZE = 100;
const MIGRATION_PAGES = 3;
/** The transcript seed cap per migration (a runaway list degrades). */
const TRANSCRIPT_SEED_LIMIT = 20;

/** Join an A2A message's text parts (the wire Part.kind === 'text'). */
function partsText(parts: Array<{ kind?: string; text?: string }> | undefined): string {
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((part) => part.kind === 'text' && typeof part.text === 'string')
    .map((part) => part.text ?? '')
    .join('\n')
    .trim();
}

/**
 * The EXISTING grouping logic (2026-12-19): group tasks/list rows by
 * contextId — rows are newest-first, so the FIRST row of a context is
 * its newest task (the recency + the transcript-seed handle) and the
 * LAST is its oldest (the createdAt). ASK-ONLY: every inbound skill call
 * from another agent (about / get_bonds / get_contacts) is a task too —
 * without the skillId filter the machine traffic would surface as
 * phantom dialogues (the 2026-12-19 owner bug report).
 */
function groupTasksByContext(
  rows: A2aTask[]
): DialogSeedRow[] {
  const byContext = new Map<
    string,
    { createdAt: number; lastActivity: number; lastTaskId: string }
  >();
  for (const task of rows) {
    if (task.skillId !== 'ask') continue;
    const contextId = task.contextId;
    if (contextId === undefined || contextId === '') continue;
    const parsed = Date.parse(task.status?.timestamp ?? '');
    const stamp = Number.isNaN(parsed) ? 0 : parsed;
    const existing = byContext.get(contextId);
    if (existing === undefined) {
      byContext.set(contextId, {
        createdAt: stamp,
        lastActivity: stamp,
        lastTaskId: task.id
      });
    } else {
      existing.createdAt = stamp; // the last seen row is the OLDEST task
    }
  }
  const seeds: DialogSeedRow[] = [];
  for (const [contextId, group] of byContext) {
    seeds.push({
      contextId,
      createdAt: group.createdAt,
      lastActivity: group.lastActivity,
      lastTaskId: group.lastTaskId
    });
  }
  return seeds;
}

/**
 * The ONE-TIME migration (the registry file is absent): seed the
 * registry from the server grouping, then seed the transcripts — at
 * most the 20 most recent contexts, ONE tasks/get (FULL history) each,
 * mapped to chronological user→user / agent→agent rows. After this the
 * client owns everything and the server is never consulted for content
 * again. Returns false on failure (the registry stays absent — a later
 * run retries); false also means "nothing to migrate" for a tokenless
 * agent (the caller distinguishes via the token check).
 */
async function migrateFromServer(agent: AgentRef, token: string): Promise<boolean> {
  try {
    const rows: A2aTask[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < MIGRATION_PAGES; page += 1) {
      const list = await notext.listAskTasks(
        agent.slug,
        token,
        undefined,
        MIGRATION_PAGE_SIZE,
        cursor
      );
      rows.push(...(list.tasks ?? []));
      cursor = list.nextCursor ?? undefined;
      if (cursor === undefined || cursor === '') break;
    }
    if (currentAgentId !== agent.id) return false; // the agent switched mid-flight
    const seeds = groupTasksByContext(rows);
    seedRegistry(agent, seeds);
    // The transcripts: one tasks/get per context, capped at the 20 most
    // recent — a context beyond the cap lists with its title/preview
    // derived from an empty transcript (the id shows, like the old
    // fetchPreview failures) until the first new send populates it.
    const recent = [...seeds]
      .sort((a, b) => b.lastActivity - a.lastActivity)
      .slice(0, TRANSCRIPT_SEED_LIMIT);
    await Promise.all(
      recent.map(async (seedRow) => {
        try {
          const task = await notext.getAskTask(agent.slug, token, seedRow.lastTaskId ?? '');
          const parsed = Date.parse(task.status?.timestamp ?? '');
          const at = Number.isNaN(parsed) ? 0 : parsed;
          const entries: TranscriptEntry[] = (task.history ?? [])
            .filter(
              (entry) =>
                (entry.role === 'user' || entry.role === 'agent') &&
                partsText(entry.parts) !== ''
            )
            .map((entry) => ({
              role: entry.role === 'agent' ? 'agent' : 'user',
              text: partsText(entry.parts),
              at
            }));
          if (currentAgentId !== agent.id) return; // switched away mid-flight
          seedTranscript(agent, seedRow.contextId, entries);
        } catch {
          /* the row still lists (id + stamp) — the transcript seeds later */
        }
      })
    );
    if (currentAgentId !== agent.id) return false;
    return true;
  } catch {
    return false; // the registry stays absent — a later run retries
  }
}

/**
 * Load the dialogue list for one agent — the REGISTRY is the store: a
 * local read when the registry file exists, the one-time migration when
 * it doesn't. `silent` (a poll-style refresh) keeps the last-known list
 * when the migration fails (the old flicker guard's spirit; with the
 * registry present the read cannot fail).
 */
export async function loadSessions(
  agent: AgentRef,
  options: { silent?: boolean } = {}
): Promise<void> {
  currentAgentId = agent.id;
  if (!options.silent) sessionsStatus.set('loading');
  const token = getAgentToken(agent.id);
  if (token === null && !hasRegistry(agent)) {
    // No stored token and nothing local: the agent surface is
    // unreachable — the list is empty; the header's "No token" chip is
    // the surface that explains it. (A registry present lists locally.)
    sessions.set([]);
    sessionsStatus.set('ready');
    return;
  }
  if (!hasRegistry(agent)) {
    const migrated = await migrateFromServer(agent, token ?? '');
    if (currentAgentId !== agent.id) return; // the agent switched mid-flight
    if (!migrated) {
      // the migration failed (the hub unreachable): the same surface as
      // the old server-error state — a silent refresh keeps the
      // last-known list, a fresh load surfaces the error
      if (options.silent === true && get(sessions).length > 0) {
        sessionsStatus.set('ready');
        return;
      }
      sessions.set([]);
      sessionsStatus.set('error');
      return;
    }
  }
  if (currentAgentId !== agent.id) return;
  sessions.set(listDialogs(agent));
  sessionsStatus.set('ready');
}

/** Re-read the registry into the list (the append/delete side effects;
 * the registry IS the store — no refetch exists). */
export function refreshSessions(agent: AgentRef): void {
  if (currentAgentId !== agent.id) return;
  sessions.set(listDialogs(agent));
  sessionsStatus.set('ready');
}

/**
 * Delete a dialogue FOR REAL (the tombstone delete): the registry row +
 * the transcript go, `deleted[dialogId]` is written — a reload/poll
 * never resurrects the dialog. Server data untouched.
 */
export function deleteDialog(agent: AgentRef, contextId: string): void {
  deleteDialogStored(agent, contextId);
  if (currentAgentId === agent.id) {
    sessions.update((list) => list.filter((session) => session.id !== contextId));
  }
}

/** Drop the list state (logout, teardown): the stores only — the
 * client-owned dialog custody (registry + transcripts) is per-agent
 * keyspaced device data and survives a logout by design. */
export function clearSessions(): void {
  currentAgentId = null;
  sessions.set([]);
  sessionsStatus.set('idle');
}
