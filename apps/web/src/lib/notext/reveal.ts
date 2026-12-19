/**
 * The token reveal machine (DESIGN §4.4, §14.3, TZ §8.3) — PURE and
 * PAGE-AGNOSTIC: the shared component for registration (§8.3), bundle
 * import (§8.4) and token renew (§8.5) drives it; it imports nothing
 * page-specific. Clipboard and timers are injected for unit tests.
 *
 * Security posture (unchanged, memory-only): the token lives ONLY in
 * this instance's memory (the API returned it once; nothing persists it
 * except the owning module's saveAgentToken at registration/renew
 * time — before any copy). There is NO in-view masking: after a
 * successful copy the token stays fully visible and selectable (the
 * §14.3 owner override of the old copy-once/masked-forever rule) —
 * masking happens ONLY by leaving the form: `destroy()` (unmount — the
 * "Go to chat" CTA, a route change or the caller's view swap) drops the
 * token from memory, and a fresh mount has no token to construct with
 * (a refresh mid-reveal never re-shows it).
 * States (DESIGN §14.3):
 * - `revealed` — the token selectable monospace text, green "Copy token";
 * - `copied-flash` — the clipboard write succeeded, the button flips to
 *   "Copied" with a green check for ~1.2 s (the token is still on screen);
 * - `copied` — the NEW resting state: the token text stays fully visible,
 *   selectable and in the accessibility tree; the Copy button reads
 *   "Copied" and STAYS ENABLED — a second click re-copies the same value.
 */
import { writable } from 'svelte/store';

/** The "Copied" flash before the resting `copied` state (DESIGN §14.3 — ~1.2 s). */
export const REVEAL_COPIED_FLASH_MS = 1200;

export type RevealState =
  | { kind: 'revealed' }
  | { kind: 'copied-flash' }
  | { kind: 'copied' };

export interface RevealDeps {
  /** navigator.clipboard.writeText analogue (injectable in tests). */
  copyText(text: string): Promise<void>;
  /** setTimeout analogue; returns the cancel fn (injectable in tests). */
  schedule(fn: () => void, ms: number): () => void;
}

export class TokenRevealMachine {
  readonly state = writable<RevealState>({ kind: 'revealed' });

  /** The raw token — memory only; dropped by destroy() (leaving the form). */
  private token: string | null;
  private cancelTimer: (() => void) | null = null;

  constructor(
    private readonly deps: RevealDeps,
    token: string
  ) {
    this.token = token;
  }

  /** The token while the form is open (the component renders it); null
   * only after destroy() — leaving the form dropped it from memory. */
  tokenValue(): string | null {
    return this.token;
  }

  /** The green "Copy token" click → clipboard → "Copied" flash ~1.2 s →
   * the resting `copied` state. Always allowed while the form is open —
   * re-copying the same value is harmless (memory-only token). */
  async copy(): Promise<void> {
    if (this.token === null) return;
    const snapshot = this.token;
    try {
      await this.deps.copyText(snapshot);
    } catch {
      // Clipboard unavailable (denied/non-secure context): the token stays
      // shown and selectable — the user can still select the text manually.
      return;
    }
    if (this.token === null || this.token !== snapshot) return; // destroyed meanwhile
    this.state.set({ kind: 'copied-flash' });
    this.cancelTimer?.(); // a re-click during the flash re-arms one flash only
    this.cancelTimer = this.deps.schedule(() => {
      this.cancelTimer = null;
      this.state.set({ kind: 'copied' });
    }, REVEAL_COPIED_FLASH_MS);
  }

  /** Leaving the form (unmount — CTA / route change / view swap): cancel
   * the flash timer and drop the token from memory. No view renders the
   * token again (a fresh mount constructs a fresh machine from the
   * once-only API response — a refresh mid-reveal never re-shows it). */
  destroy(): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
    this.token = null;
  }
}
