/**
 * The module-scoped chat-stream state (DESIGN §26.1 machinery, the
 * 2026-12-08 "switch away mid-stream" bug fix).
 *
 * THE BUG: the streaming state (`streaming`, `streamText`, `busy`) lived
 * in the sessions-page component instance. Switching to another TAB
 * (Agents / Settings) UNMOUNTS the page: the pending bubble and the
 * completion refetch died with the instance while the hub kept
 * generating — and persisting — the reply (the detached generation);
 * the live page never learned the answer arrived ("the message
 * interrupts and I can't fetch the answer"). Switching to another CHAT
 * kept the instance alive but hid the bubble by design.
 *
 * THE FIX: the state lives HERE, at module scope — it survives every
 * unmount/remount:
 *  - `streamState` — the in-flight send (sending / the chat the reply
 *    streams into / the running tool phase / the accumulated text).
 *    A remounted page reattaches its pending bubble from it when the
 *    stream targets the active chat, and `sending` doubles as the
 *    module-scoped busy (no double-send after a remount).
 *  - `streamFinished` — the completion marker, set by the send
 *    machinery for EVERY outcome (done / error-frame / fallback-ok /
 *    failed). The LIVE sessions page consumes it: refetching the
 *    transcript when the finished chat is the active one (or when the
 *    user switches to it) and surfacing inline errors. Consumed → null.
 *
 * The hub's generation is detached from the request (the reply persists
 * on a client disconnect), so a survival-based UI is always consistent
 * with the server truth — this module only carries the VIEW state.
 */
import { writable } from 'svelte/store';

export interface StreamState {
  /** A send (or create-first flight) is in flight — the module-scoped busy. */
  sending: boolean;
  /** The dialogue (A2A context) the reply streams into; null until the
   * context exists (the fresh-dialogue flight) / when not streaming. */
  contextId: string | null;
  /** The running hub tool (the pending indicator's label source). */
  phase: string | null;
  /** The streamed plain text so far (monotonic append). */
  text: string;
}

const initial = (): StreamState => ({ sending: false, contextId: null, phase: null, text: '' });

export const streamState = writable<StreamState>(initial());

/** The send machinery finished for a dialogue (every outcome; see above).
 * `contextId: null` = the fresh-dialogue flight (the context only exists
 * once `done` arrives — the flight handles its own reload; the marker is
 * consumed without a transcript refetch). */
export interface StreamFinished {
  contextId: string | null;
  outcome: 'done' | 'error-frame' | 'fallback-ok' | 'failed';
  /** The application error code (error-frame only). */
  code?: string;
  /** The application error message (error-frame only). */
  message?: string;
  /** The mapped inline error kind (failed only — the fallback's error
   * object does not cross the marker; the mapping rides instead). */
  kind?: 'llm' | 'token' | 'quota' | 'generic';
}

export const streamFinished = writable<StreamFinished | null>(null);

/** A send begins (the composer's send or the create-first flow). */
export function streamBegin(): void {
  streamState.set({ sending: true, contextId: null, phase: null, text: '' });
}

/** The stream target is known (the fresh context from `done` / the
 * active dialogue). */
export function streamStart(contextId: string): void {
  streamState.update((s) => ({ ...s, contextId, phase: null, text: '' }));
}

/** A hub tool phase event (the delta clears it when text arrives). */
export function streamPhase(tool: string): void {
  streamState.update((s) => ({ ...s, phase: tool }));
}

/** A text delta — monotonic plain append. */
export function streamDelta(text: string): void {
  streamState.update((s) => ({ ...s, phase: null, text: s.text + text }));
}

/** The streaming view state is done (the outcome rode `streamFinished`). */
export function streamEnd(): void {
  streamState.set(initial());
}

/**
 * The FULL teardown (owner directive 2026-12-21, the logout bug): the
 * pending bubble + the completion marker die WITH the session — a
 * logged-out in-flight stream must never reattach its bubble into the
 * NEXT session's chat (the demo placeholder that showed a previous
 * user's reply). The stream RESET must be paired with
 * `abortActiveStreams()` (the api-client) — the view reset alone would
 * leave the connection feeding deltas into the cleared state.
 */
export function streamReset(): void {
  streamState.set(initial());
  streamFinished.set(null);
}
