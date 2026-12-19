/**
 * The saved-ask-dialogues list state (TZ §8.2 — the sidebar shows it on
 * every harness route, the /harness page switches between the dialogues;
 * the 15 s Poller lives in the route file only).
 *
 * A2A (2026-12-19): there is NO server session object anymore — the
 * /api chat surface is gone (migration 0008). A "session" is an A2A
 * CONTEXT: tasks/list (the agent's ask tasks, newest first) is grouped
 * by contextId client-side; the newest task of a context carries the
 * row's recency (status.timestamp) and, via one tasks/get
 * (historyLength 2), the title (the user's last question) + the preview
 * (the agent's last reply). Preview fetches are cached per newest task
 * id — an unchanged dialogue costs zero extra requests on a poll.
 *
 * Deleting: tasks are archived (no DELETE surface) — hideSession is a
 * LOCAL hide (in-memory, the row disappears until reload; the poller's
 * refetch respects it for the page's lifetime).
 *
 * Token discipline: every call reads the stored `notext.agentToken.<id>`
 * via the owning module (agentTokens.ts); tokens are never logged, never
 * in URLs, never in error copy. No polling primitive here (TZ §I7).
 */
import { writable, get } from 'svelte/store';
import type { AskSessionSummary, A2aTask } from '@bleak/api-client/notext';
import { notext } from './api';
import { getAgentToken } from './agentTokens';

export type SessionsStatus = 'idle' | 'loading' | 'ready' | 'error';

/** The agent reference the A2A surface needs: the token is stored per
 * agent ID, the tenant route is keyed by SLUG. */
export interface AgentRef {
  id: string;
  slug: string;
}

export const sessions = writable<AskSessionSummary[]>([]);
export const sessionsStatus = writable<SessionsStatus>('idle');

let currentSlug: string | null = null;

/** The newest task id → (title, preview) cache (across polls). */
const previewCache = new Map<string, { title: string; preview: string }>();

/** The locally hidden contexts per agent slug (in-memory only). */
const hidden = new Map<string, Set<string>>();

/** The preview fetch cap per load (a runaway list degrades gracefully). */
const PREVIEW_FETCH_LIMIT = 40;
/** The title truncation (the sidebar row is single-line anyway). */
const TITLE_LIMIT = 48;

/** Newest first (updated_at, then list order). */
export function newestFirst(list: AskSessionSummary[]): AskSessionSummary[] {
  const stamp = (session: AskSessionSummary): number => {
    const parsed =
      session.updated_at !== undefined ? Date.parse(session.updated_at) : NaN;
    return Number.isNaN(parsed) ? 0 : parsed;
  };
  return [...list].sort((a, b) => stamp(b) - stamp(a));
}

/** Join an A2A message's text parts (the wire Part.kind === 'text'). */
function partsText(parts: Array<{ kind?: string; text?: string }> | undefined): string {
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((part) => part.kind === 'text' && typeof part.text === 'string')
    .map((part) => part.text ?? '')
    .join('\n')
    .trim();
}

/** Derive (title, preview) from the newest task's last two history rows. */
function summarizeTask(task: A2aTask): { title: string; preview: string } {
  const history = task.history ?? [];
  // historyLength 2 → the last two rows [user question, agent reply]; a
  // short task (only the user turn — a failed generation) degrades: the
  // title carries the question, the preview stays empty.
  const last = history[history.length - 1];
  const prev = history.length > 1 ? history[history.length - 2] : undefined;
  const agentText = partsText(last?.parts);
  const userText = agentText === '' ? partsText(last?.parts) : partsText(prev?.parts);
  const preview = agentText;
  const raw = userText !== '' ? userText : preview;
  const title = raw.length > TITLE_LIMIT ? raw.slice(0, TITLE_LIMIT) : raw;
  return { title, preview };
}

/** Fetch one context's title + preview through its newest task (cached). */
async function fetchPreview(
  slug: string,
  token: string,
  newestTaskId: string
): Promise<{ title: string; preview: string }> {
  const cached = previewCache.get(newestTaskId);
  if (cached !== undefined) return cached;
  try {
    const task = await notext.getAskTask(slug, token, newestTaskId, 2);
    const summary = summarizeTask(task);
    previewCache.set(newestTaskId, summary);
    if (previewCache.size > 500) previewCache.clear();
    return summary;
  } catch {
    return { title: '', preview: '' }; // the row still lists (id + stamp)
  }
}

/** Load the dialogue list for one agent (silent = a poll refresh). */
export async function loadSessions(
  agent: AgentRef,
  options: { silent?: boolean } = {}
): Promise<void> {
  currentSlug = agent.slug;
  if (!options.silent) sessionsStatus.set('loading');
  const token = getAgentToken(agent.id);
  if (token === null) {
    // No stored token: the agent surface is unreachable — the list is
    // empty; the header's "No token" chip is the surface that explains it.
    sessions.set([]);
    sessionsStatus.set('ready');
    return;
  }
  try {
    // tasks/list, cursor pagination — up to 3 pages of 100 rows.
    const rows: A2aTask[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 3; page += 1) {
      const list = await notext.listAskTasks(
        agent.slug,
        token,
        undefined,
        100,
        cursor
      );
      rows.push(...(list.tasks ?? []));
      cursor = list.nextCursor ?? undefined;
      if (cursor === undefined || cursor === '') break;
    }
    if (currentSlug !== agent.slug) return; // the agent switched mid-flight
    // Group by contextId — rows are newest-first, so the FIRST row of a
    // context is its newest task (the row's handle + stamp). ASK-ONLY:
    // every inbound skill call from another agent (about / get_bonds /
    // get_contacts) is a task too — without the skillId filter the
    // machine traffic would surface as phantom dialogues that keep
    // re-appearing on every poll (the 2026-12-19 owner bug report).
    const byContext = new Map<string, AskSessionSummary>();
    for (const task of rows) {
      if (task.skillId !== 'ask') continue;
      const contextId = task.contextId;
      if (contextId === undefined || contextId === '') continue;
      const existing = byContext.get(contextId);
      if (existing !== undefined) {
        existing.task_count = (existing.task_count ?? 1) + 1;
        continue;
      }
      byContext.set(contextId, {
        id: contextId,
        updated_at: task.status?.timestamp,
        task_count: 1,
        newest_task_id: task.id
      });
    }
    const agentHidden = hidden.get(agent.slug) ?? new Set<string>();
    const grouped = [...byContext.values()].filter(
      (session) => !agentHidden.has(session.id)
    );
    // The previews: one tasks/get per context (historyLength 2), capped —
    // rows beyond the cap list bare (id + stamp) until a later poll.
    const withPreviews = grouped.slice(0, PREVIEW_FETCH_LIMIT);
    await Promise.all(
      withPreviews.map(async (session) => {
        const taskId = session.newest_task_id;
        if (taskId === undefined) return;
        const { title, preview } = await fetchPreview(agent.slug, token, taskId);
        if (title !== '') session.title = title;
        if (preview !== '') session.last_message = preview;
      })
    );
    if (currentSlug !== agent.slug) return;
    // THE FLICKER GUARD (2026-12-19 owner report): a silent refresh that
    // comes back EMPTY (a hub hiccup / restart / a lagging replica —
    // dialogues are archived, they don't vanish server-side) must not
    // wipe an open list: the empty store would flip the ?chat= deep link
    // to the intro for one poll cycle. Keep the last-known list; the
    // next poll re-syncs. A FRESH load still renders the truth.
    if (options.silent === true && grouped.length === 0 && get(sessions).length > 0) {
      sessionsStatus.set('ready');
      return;
    }
    sessions.set(newestFirst(grouped));
    sessionsStatus.set('ready');
  } catch {
    if (currentSlug !== agent.slug) return;
    // the same guard for a THROWN silent poll (a transient network /
    // RPC failure): keep the last-known list, surface the error status
    if (options.silent === true && get(sessions).length > 0) {
      sessionsStatus.set('error');
      return;
    }
    sessions.set([]);
    sessionsStatus.set('error');
  }
}

/** Refresh the current agent's list (the route Poller's tick). The
 * callers (page / layout) hold the AgentRef — the silent loadSessions
 * IS the refresh; the store keeps only the slug for the race guards. */
export function currentSessionsSlug(): string | null {
  return currentSlug;
}

/** Hide a dialogue locally (tasks are archived — no DELETE surface). */
export function hideSession(agent: AgentRef, contextId: string): void {
  let agentHidden = hidden.get(agent.slug);
  if (agentHidden === undefined) {
    agentHidden = new Set<string>();
    hidden.set(agent.slug, agentHidden);
  }
  agentHidden.add(contextId);
  sessions.update((list) => list.filter((session) => session.id !== contextId));
}

/** Drop the list state (logout, teardown): the stores + the module's
 * per-agent caches (the preview cache, the local-hide sets). */
export function clearSessions(): void {
  currentSlug = null;
  previewCache.clear();
  hidden.clear();
  sessions.set([]);
  sessionsStatus.set('idle');
}
