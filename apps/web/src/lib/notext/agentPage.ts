/**
 * /a2a/{slug} — the public agent-representative page data layer (owner
 * brief 2026-12-23, refs temp/reference-agent-card-preview.jpg /
 * reference-agent-card-chat.jpg). PURE + i18n-free: fetch the per-tenant
 * A2A v1.0 card, pick the public `about` skill, ask it over JSON-RPC —
 * the page renders the states.
 *
 * Contract (notext-node README, internal/a2a): the card lives at
 * `GET /a2a/{slug}/.well-known/agent-card.json`; a dialog turn is
 * `POST /a2a/{slug}` `message/send` with
 * `metadata: {skill: 'about', history: [{role, text}…]}` — the
 * caller-supplied history makes the turn STATELESS (no message content
 * is persisted server-side; the caller owns the transcript). The reply
 * rides the task: the `about` artifact's text parts first, the last
 * agent-role history message as the fallback.
 *
 * The chips are the page's FOUR fixed questions (owner round
 * 2026-12-23 — the card examples are dropped); every question still
 * runs through the `about` skill. Answers are CACHED in-memory per
 * slug+question (reset re-asks hit the cache — no second RPC), and
 * every turn after the first carries a SYSTEM NOTE prefix telling the
 * agent it already greeted, so it skips "Hello/Hi" and answers directly
 * (the hub's about prompt otherwise forces a self-introduction on EVERY
 * turn; metadata.history cannot carry system roles — the note rides in
 * the message text, while the user bubble shows the plain question).
 */
import { tenantCardPath } from '#lib/config';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** One public skill entry of the agent card (subset the page needs). */
export interface AgentSkill {
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  examples?: string[];
  deprecated?: boolean;
}

/** The per-tenant A2A v1.0 Agent Card (subset the page needs). */
export interface AgentCard {
  protocolVersion?: string;
  name: string;
  description?: string;
  skills: AgentSkill[];
}

/** One transcript turn as sent in `metadata.history` (OLDEST first). */
export interface AgentPageTurn {
  role: 'user' | 'agent';
  text: string;
}

/** The raw A2A task of a message/send result (reply-extraction input). */
export interface AgentPageTask {
  status?: { state?: string; message?: string };
  artifacts?: Array<{ name?: string; parts?: Array<{ kind?: string; text?: string }> }>;
  history?: Array<{ role?: string; parts?: Array<{ kind?: string; text?: string }> }>;
}

/** Why the page cannot start: classified card-load failures. */
export type AgentPageError = 'not-found' | 'unavailable' | 'no-about';

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

/** The per-tenant JSON map URL (the compose lives pinned in config.ts). */
export const cardUrl = tenantCardPath;

/** The card's public `about` skill — by id or name, case-insensitive. */
export function aboutSkill(card: AgentCard): AgentSkill | null {
  const skills = Array.isArray(card.skills) ? card.skills : [];
  return (
    skills.find((s) => (s.id ?? '').toLowerCase() === 'about') ??
    skills.find((s) => (s.name ?? '').toLowerCase() === 'about') ??
    null
  );
}

/**
 * The question chips: ONLY the `about` skill's non-empty `examples[]`
 * (trimmed, deduplicated). A card without examples falls back to the
 * skill description as the single question; no `about` skill → no chips
 * (the page shows the no-about error state instead of a dead dialog).
 */
export function aboutQuestions(card: AgentCard): string[] {
  const skill = aboutSkill(card);
  if (skill === null) return [];
  const examples = (skill.examples ?? [])
    .map((q) => (q ?? '').trim())
    .filter((q) => q !== '');
  const unique = [...new Set(examples)];
  if (unique.length > 0) return unique;
  const description = (skill.description ?? '').trim();
  return description === '' ? [] : [description];
}

/** Fetch + validate the per-tenant card; classify the failure. */
export async function fetchAgentCard(
  slug: string,
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: true; card: AgentCard } | { ok: false; reason: AgentPageError }> {
  try {
    const res = await fetchImpl(tenantCardPath(slug), { headers: { Accept: 'application/json' } });
    if (res.status === 404) return { ok: false, reason: 'not-found' };
    if (!res.ok) return { ok: false, reason: 'unavailable' };
    const body: unknown = await res.json();
    if (isCard(body)) return { ok: true, card: body };
    return { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** Minimal shape check: a name + a skills array (loose item shape). */
function isCard(body: unknown): body is AgentCard {
  if (typeof body !== 'object' || body === null) return false;
  const card = body as Record<string, unknown>;
  if (typeof card.name !== 'string' || card.name.trim() === '') return false;
  return Array.isArray(card.skills);
}

/* ------------------------------------------------------------------ */
/* The dialog turn                                                     */
/* ------------------------------------------------------------------ */

/** How many transcript turns ride along as stateless history. */
const MAX_HISTORY_TURNS = 20;

/**
 * The SYSTEM NOTE (owner round 2026-12-23): every turn after the first
 * tells the agent it already greeted — the hub's about prompt forces a
 * self-introduction on every message/send, and metadata.history cannot
 * carry system roles (unknown roles are dropped server-side), so the
 * note rides at the front of the message text. The user bubble shows
 * the PLAIN question; only the outbound text carries the note.
 */
export const SEEN_HI_NOTE =
  '[Служебное примечание: это продолжение диалога — собеседник уже получил ваше приветствие и самопредставление в предыдущем ответе. Не здоровайтесь и не представляйтесь повторно, отвечайте сразу по существу.]';

/** The outbound message text: plain on the first turn, note-prefixed
 * after (the agent has already said hi by then). */
export function outboundText(question: string, isFirstTurn: boolean): string {
  return isFirstTurn ? question : `${SEEN_HI_NOTE}\n\n${question}`;
}

/* ------------------------------------------------------------------ */
/* The reply cache (in-memory, per slug+question)                      */
/* ------------------------------------------------------------------ */

/** The cache cap (FIFO eviction — the four fixed questions per slug
 * never come close). */
const REPLY_CACHE_MAX = 100;

/** slug + \u0000 + question → the last successful reply. */
const replyCache = new Map<string, string>();

/** The cache key (a NUL separator — questions cannot contain it). */
function cacheKey(slug: string, question: string): string {
  return `${slug}\u0000${question}`;
}

/** Peek the cached reply for a slug+question (null on a miss). */
export function cachedReply(slug: string, question: string): string | null {
  return replyCache.get(cacheKey(slug, question)) ?? null;
}

/** Test seam: wipe the in-memory cache. */
export function clearReplyCache(): void {
  replyCache.clear();
}

/** FIFO-cap the cache after an insert. */
function trimReplyCache(): void {
  while (replyCache.size > REPLY_CACHE_MAX) {
    const oldest = replyCache.keys().next().value;
    if (oldest === undefined) break;
    replyCache.delete(oldest);
  }
}

/**
 * One dialog turn: `POST /a2a/{slug}` message/send with
 * `metadata.skill = 'about'` and the caller's transcript as
 * `metadata.history` (stateless — the hub persists NO content).
 * Resolves the reply text; throws on JSON-RPC / transport errors.
 * Successful replies are cached per slug+question (a re-ask — e.g.
 * after the page reset — returns the cached reply with NO second RPC).
 */
export async function askAbout(
  slug: string,
  question: string,
  history: AgentPageTurn[],
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  const key = cacheKey(slug, question);
  const hit = replyCache.get(key);
  if (hit !== undefined) return hit;
  const turns = history.slice(-MAX_HISTORY_TURNS);
  let res: Response;
  try {
    res = await fetchImpl(`/a2a/${encodeURIComponent(slug)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'message/send',
        params: {
          message: {
            role: 'user',
            metadata: { skill: 'about', history: turns },
            parts: [{ kind: 'text', text: question }]
          }
        }
      })
    });
  } catch {
    throw new Error('network error');
  }
  let body: { result?: AgentPageTask; error?: { message?: string } };
  try {
    body = (await res.json()) as typeof body;
  } catch {
    throw new Error('bad response');
  }
  if (body.error !== undefined && body.error !== null) {
    throw new Error(body.error.message ?? 'rpc error');
  }
  const task = body.result;
  if (task === undefined || task === null) throw new Error('no result');
  const reply = replyFromTask(task);
  if (reply === '') throw new Error('empty reply');
  replyCache.set(key, reply);
  trimReplyCache();
  return reply;
}

/**
 * Reply extraction: the `about` artifact's text parts joined first, the
 * LAST agent-role history message as the fallback. Empty when neither
 * carries text.
 */
export function replyFromTask(task: AgentPageTask): string {
  const artifact = (task.artifacts ?? []).find((a) => (a.name ?? '') === 'about');
  const fromArtifact = textOf(artifact?.parts ?? []);
  if (fromArtifact !== '') return fromArtifact;
  const agentMessages = (task.history ?? []).filter((m) => m.role === 'agent');
  const last = agentMessages[agentMessages.length - 1];
  return textOf(last?.parts ?? []);
}

/** Joined text of an A2A part array (text parts only, trimmed). */
function textOf(parts: Array<{ kind?: string; text?: string }>): string {
  return parts
    .filter((p) => p.kind === 'text')
    .map((p) => p.text ?? '')
    .join('')
    .trim();
}
