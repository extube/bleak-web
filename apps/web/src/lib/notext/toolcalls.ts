/**
 * Pure transcript metadata parser (TZ §8.2 — pinned against
 * `/mount/notext-node/internal/chat/chat.go`, verified in source):
 *
 * - an `agent` turn's `metadata` is JSON
 *   `{"tool_calls":[{"id":"…","type":"function","function":{"name":"…","arguments":"<json string>"}}]}`
 *   (OpenAI-style NESTED `function` object) → one collapsible row per tool
 *   call, summary = the arguments string truncated to ~64 chars, raw panel
 *   carries the full arguments JSON;
 * - each following `tool` turn's `metadata` is `{"tool_call_id":"…"}` →
 *   grouped under the matching call's row as the result panel;
 * - unparseable/non-parsing agent metadata, and unparseable/absent tool
 *   metadata → fallback rows carrying the raw string (a plain agent turn —
 *   no metadata at all — is a normal text turn, not a fallback).
 *
 * Pure module: no transport, no i18n, no stores — the component layer
 * renders the turns (collapsed by default, ToolCallRow).
 */
import type { ChatMessage } from '@bleak/api-client/notext';

/** One parsed tool call + the results grouped under it (turn order). */
export interface ToolCallItem {
  id: string;
  name: string;
  /** The raw arguments JSON string (full — the raw panel shows it all). */
  arguments: string;
  /** `{name} · {arguments, truncated to ~64 chars}` — the one-line summary. */
  summary: string;
  /** Tool-turn contents grouped by `tool_call_id`. */
  results: string[];
}

/** A transcript turn ready for rendering. */
export type TranscriptTurn =
  | { kind: 'user'; id: string; content: string }
  | { kind: 'agent'; id: string; content: string }
  | { kind: 'tool'; id: string; calls: ToolCallItem[] }
  | { kind: 'fallback'; id: string; role: 'agent' | 'tool'; raw: string };

interface ParsedToolCall {
  id: string;
  type: string;
  function: { name: string; arguments: string };
}

/** Arguments-string limit for the one-line summary (TZ §8.2: ~64 chars). */
const SUMMARY_ARGUMENTS_LIMIT = 64;

/** Parse one tool_call object leniently; null when the shape doesn't fit. */
function parseToolCall(value: unknown): ParsedToolCall | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as { id?: unknown; type?: unknown; function?: unknown };
  if (typeof candidate.id !== 'string' || candidate.id === '') return null;
  if (typeof candidate.function !== 'object' || candidate.function === null) return null;
  const fn = candidate.function as { name?: unknown; arguments?: unknown };
  if (typeof fn.name !== 'string' || typeof fn.arguments !== 'string') return null;
  return {
    id: candidate.id,
    type: typeof candidate.type === 'string' ? candidate.type : 'function',
    function: { name: fn.name, arguments: fn.arguments }
  };
}

/** `{"tool_calls":[…]}` → the valid calls (empty when unparseable/absent). */
function parseAgentCalls(metadata: string | undefined): ParsedToolCall[] {
  if (metadata === undefined || metadata === '') return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(metadata);
  } catch {
    return [];
  }
  if (typeof parsed !== 'object' || parsed === null) return [];
  const calls = (parsed as { tool_calls?: unknown }).tool_calls;
  if (!Array.isArray(calls)) return [];
  const out: ParsedToolCall[] = [];
  for (const raw of calls) {
    const call = parseToolCall(raw);
    if (call !== null) out.push(call);
  }
  return out;
}

/** `{"tool_call_id":"…"}` → the id, or null when unparseable/absent. */
function parseToolCallId(metadata: string | undefined): string | null {
  if (metadata === undefined || metadata === '') return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(metadata);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const id = (parsed as { tool_call_id?: unknown }).tool_call_id;
  return typeof id === 'string' && id !== '' ? id : null;
}

/** The one-line summary's arguments truncation (~64 chars + ellipsis). */
export function truncateSummary(value: string, limit: number = SUMMARY_ARGUMENTS_LIMIT): string {
  if (value.length <= limit) return value;
  return value.slice(0, limit) + '…';
}

/**
 * Build the render turns from the chat history. Tool results group under
 * the matching call's row by `tool_call_id` (ids are unique per call); a
 * tool turn whose metadata doesn't yield an id lands as a fallback row.
 */
export function buildTranscript(messages: ChatMessage[]): TranscriptTurn[] {
  const turns: TranscriptTurn[] = [];
  const byCallId = new Map<string, ToolCallItem>();
  for (const message of messages) {
    if (message.role === 'user') {
      turns.push({ kind: 'user', id: message.id, content: message.content ?? '' });
      continue;
    }
    if (message.role === 'agent') {
      const calls = parseAgentCalls(message.metadata);
      if (calls.length > 0) {
        const items: ToolCallItem[] = calls.map((call) => ({
          id: call.id,
          name: call.function.name,
          arguments: call.function.arguments,
          summary: `${call.function.name} · ${truncateSummary(call.function.arguments)}`,
          results: []
        }));
        for (const item of items) byCallId.set(item.id, item);
        turns.push({ kind: 'tool', id: message.id, calls: items });
        continue;
      }
      if (message.metadata !== undefined && message.metadata !== '') {
        // metadata present but not a tool_calls payload → fallback row
        turns.push({ kind: 'fallback', id: message.id, role: 'agent', raw: message.metadata });
        continue;
      }
      turns.push({ kind: 'agent', id: message.id, content: message.content ?? '' });
      continue;
    }
    if (message.role === 'tool') {
      const callId = parseToolCallId(message.metadata);
      const target = callId !== null ? byCallId.get(callId) : undefined;
      if (target !== undefined) {
        target.results.push(message.content ?? '');
        continue;
      }
      // unparseable/absent (or unmatched) metadata → fallback row
      turns.push({
        kind: 'fallback',
        id: message.id,
        role: 'tool',
        raw: message.metadata ?? ''
      });
    }
  }
  return turns;
}
