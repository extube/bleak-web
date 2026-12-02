/**
 * The saved-sessions list state (TZ §8.2 — the sidebar shows it on every
 * harness route, the /harness page switches between the sessions; the
 * 15 s Poller lives in the route file only, this module only owns the
 * store + the agent-token fetches).
 *
 * Token discipline: every call reads the stored `notext.agentToken.<id>`
 * via the owning module (agentTokens.ts); tokens are never logged, never
 * in URLs, never in error copy. No polling primitive here (TZ §I7).
 */
import { writable } from 'svelte/store';
import type { ChatSummary, CreateChatResponse } from '@bleak/api-client/notext';
import { notext } from './api';
import { getAgentToken } from './agentTokens';

export type ChatsStatus = 'idle' | 'loading' | 'ready' | 'error';

export const chats = writable<ChatSummary[]>([]);
export const chatsStatus = writable<ChatsStatus>('idle');

let currentAgentId: string | null = null;

/** Newest first (updated_at, then created_at, then list order). */
export function newestFirst(list: ChatSummary[]): ChatSummary[] {
  const stamp = (chat: ChatSummary): number => {
    const time = chat.updated_at ?? chat.created_at;
    const parsed = time !== undefined ? Date.parse(time) : NaN;
    return Number.isNaN(parsed) ? 0 : parsed;
  };
  return [...list].sort((a, b) => stamp(b) - stamp(a));
}

/** Load the list for one agent (silent = a poll refresh, no loading flip). */
export async function loadChats(
  agentId: string,
  options: { silent?: boolean } = {}
): Promise<void> {
  currentAgentId = agentId;
  if (!options.silent) chatsStatus.set('loading');
  const token = getAgentToken(agentId);
  if (token === null) {
    // No stored token: the agent surface is unreachable — the list is
    // empty; the header's "No token" chip is the surface that explains it.
    chats.set([]);
    chatsStatus.set('ready');
    return;
  }
  try {
    const list = await notext.listChats(agentId, token);
    if (currentAgentId !== agentId) return; // the agent switched mid-flight
    chats.set(newestFirst(list));
    chatsStatus.set('ready');
  } catch {
    if (currentAgentId !== agentId) return;
    chats.set([]);
    chatsStatus.set('error');
  }
}

/** Refresh the current agent's list (the route Poller's tick). */
export async function refreshChats(): Promise<void> {
  const agentId = currentAgentId;
  if (agentId !== null) await loadChats(agentId, { silent: true });
}

/** Create a session: POST /api/agents/{id}/chats with {title} → 201. */
export async function createChatSession(
  agentId: string,
  title: string
): Promise<CreateChatResponse> {
  const token = getAgentToken(agentId);
  if (token === null) throw new Error('no agent token');
  return notext.createChat(agentId, title, token);
}

/** Delete a session: DELETE …/chats/{chat_id} → 204, then refresh. */
export async function deleteChatSession(agentId: string, chatId: string): Promise<void> {
  const token = getAgentToken(agentId);
  if (token === null) throw new Error('no agent token');
  await notext.deleteChat(agentId, chatId, token);
  await refreshChats();
}

/** Drop the list state (logout, teardown). */
export function clearChats(): void {
  currentAgentId = null;
  chats.set([]);
  chatsStatus.set('idle');
}
