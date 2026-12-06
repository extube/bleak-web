/**
 * The A2A view models (TZ §8.4, DESIGN §4.5 §4) — PURE: an A2A Task →
 * list rows + agent↔agent transcript turns. i18n-free: raw states flow
 * through; a UI layer would map them to copy.
 *
 * RETAINED-LIBRARY NOTE (Concept §19.1, DESIGN §20.1): the network panel
 * UI was deleted in pass 6 — this module stays as tested pure library
 * code (the pass-4 bundle.ts discipline: zero UI importers, sweep-pinned;
 * tests/notext-a2a-view.test.ts keeps it green). If the network surface
 * returns, only components are rebuilt on top of it.
 *
 * The COUNTERPARTY PIN: list rows carry NO sender metadata (the
 * server's list Task = {id, contextId, status, artifacts?} only), so a
 * row's counterparty label fills only AFTER expansion — from the
 * fetched task history's inbound (role "user") message metadata `from`
 * (the declared sender slug). Before expansion rows show the
 * unknown/tertiary label. Card links are computed from that slug —
 * `/a2a/{from}/.well-known/agent-card.json` — and never recomposed beyond
 * that pinned shape.
 */
import type { A2aArtifact, A2aMessage, A2aPart, A2aTask } from '@bleak/api-client/notext';

// --- the list row -----------------------------------------------------------------

export interface A2aListRow {
  id: string;
  /** The row's truncated monospace id label. */
  idLabel: string;
  contextId: string;
  /** The raw A2A state (working/completed/failed/…). */
  status: string;
  /** The full status timestamp (title attr). */
  statusAt: string;
}

/** The truncated mono id for a task row: 10 chars + … beyond that. */
export function truncateTaskId(id: string, max = 10): string {
  return id.length > max ? `${id.slice(0, max)}…` : id;
}

export function taskRows(tasks: readonly A2aTask[]): A2aListRow[] {
  return tasks.map((task) => ({
    id: task.id,
    idLabel: truncateTaskId(task.id),
    contextId: task.contextId,
    status: task.status?.state ?? '',
    statusAt: task.status?.timestamp ?? ''
  }));
}

// --- the counterparty (fills only after expansion) ---------------------------------

/**
 * The declared sender slug from the history's inbound (role "user")
 * message metadata `from` — null when no inbound message declares one
 * (the row keeps the unknown label). Also used AFTER expansion to fill
 * the row's label.
 */
export function counterpartyFromHistory(history: readonly A2aMessage[] | undefined): string | null {
  if (history === undefined) return null;
  for (const message of history) {
    if (message.role !== 'user') continue;
    const from = message.metadata?.['from'];
    if (typeof from === 'string' && from !== '') return from;
  }
  return null;
}

/** The counterparty's Agent Card URL — the pinned shape, nothing recomposed. */
export function counterpartyCardUrl(slug: string): string {
  return `/a2a/${encodeURIComponent(slug)}/.well-known/agent-card.json`;
}

// --- the transcript ----------------------------------------------------------------

export type A2aTranscriptBlock =
  | { kind: 'text'; text: string }
  | { kind: 'data'; json: string };

export interface A2aTranscriptTurn {
  /** The raw A2A role ("agent" = the local agent, "user" = the remote). */
  role: string;
  /** True for the local agent's turns (role "agent") — the purple chip. */
  local: boolean;
  blocks: A2aTranscriptBlock[];
}

export interface A2aArtifactView {
  name: string;
  description?: string;
  blocks: A2aTranscriptBlock[];
}

export interface A2aTranscript {
  turns: A2aTranscriptTurn[];
  artifacts: A2aArtifactView[];
}

/** Text/data parts → transcript blocks: text parts as paragraphs, data
 * parts as collapsed monospace JSON (JSON.stringify(v, null, 2) — no new
 * dependencies, TZ §8.4). */
function partBlocks(parts: readonly A2aPart[] | undefined): A2aTranscriptBlock[] {
  const blocks: A2aTranscriptBlock[] = [];
  for (const part of parts ?? []) {
    if (part.kind === 'text' && typeof part.text === 'string') {
      blocks.push({ kind: 'text', text: part.text });
    } else if (part.kind === 'data' && part.data !== undefined) {
      blocks.push({ kind: 'data', json: JSON.stringify(part.data, null, 2) });
    }
  }
  return blocks;
}

function artifactBlocks(artifact: A2aArtifact): A2aTranscriptBlock[] {
  return partBlocks(artifact.parts);
}

/**
 * The fetched task detail → the agent↔agent transcript: each history
 * message as a turn (role "agent" = local/purple, "user" = remote/
 * neutral), text parts as paragraphs, data parts as collapsed JSON,
 * artifacts under the sub-header (name + collapsed content).
 */
export function buildA2aTranscript(task: A2aTask): A2aTranscript {
  const turns: A2aTranscriptTurn[] = (task.history ?? []).map((message) => ({
    role: message.role,
    local: message.role === 'agent',
    blocks: partBlocks(message.parts)
  }));
  const artifacts: A2aArtifactView[] = (task.artifacts ?? []).map((artifact) => ({
    name: artifact.name,
    ...(artifact.description !== undefined ? { description: artifact.description } : {}),
    blocks: artifactBlocks(artifact)
  }));
  return { turns, artifacts };
}
