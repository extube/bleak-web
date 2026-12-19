/**
 * The active-agent store (ARCHITECTURE §6, DESIGN §1.2, TZ §I4): the
 * selected agent's id (v1: the only agent), persisted to
 * `localStorage["notext.activeAgent"]`.
 *
 * Written on agent selection, cleared on logout (session.ts calls
 * clearActiveAgent) and on agent delete (the Agents page calls it after
 * DELETE /api/me/agents/{id}). This module is the ONLY writer of the key —
 * the storage-inventory rule: the notext.* key family is exactly
 * `notext.session`, `notext.agentToken.*`, `notext.activeAgent`.
 */
import { writable } from 'svelte/store';

const ACTIVE_AGENT_KEY = 'notext.activeAgent';

/** The active agent's id, or null (no selection / freshly cleared). */
export const activeAgent = writable<string | null>(null);

/** Adopt the persisted id (call once per harness entry, next to initSession). */
export function initActiveAgent(): void {
  try {
    const value = localStorage.getItem(ACTIVE_AGENT_KEY);
    activeAgent.set(value !== null && value !== '' ? value : null);
  } catch {
    /* storage unavailable — no persisted selection */
    activeAgent.set(null);
  }
}

/** Select an agent (persisted). */
export function setActiveAgent(agentId: string): void {
  try {
    localStorage.setItem(ACTIVE_AGENT_KEY, agentId);
  } catch {
    /* storage unavailable — the store still holds the in-memory choice */
  }
  activeAgent.set(agentId);
}

/** Clear the selection: logout, agent delete. */
export function clearActiveAgent(): void {
  try {
    localStorage.removeItem(ACTIVE_AGENT_KEY);
  } catch {
    /* nothing to forget */
  }
  activeAgent.set(null);
}
