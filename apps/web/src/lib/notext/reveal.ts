/**
 * The copy-once token reveal machine (DESIGN §4.4, TZ §8.3) — PURE and
 * PAGE-AGNOSTIC: the shared component for registration (§8.3), bundle
 * import (§8.4) and token renew (§8.5) drives it; it imports nothing
 * page-specific. Clipboard and timers are injected for unit tests.
 *
 * Copy-once is strict: the token lives ONLY in this instance's memory
 * (the API returned it once; nothing persists it except the owning
 * module's saveAgentToken at registration/renew time — before any copy).
 * States (DESIGN §4.4):
 * - `revealed` — the token selectable monospace text, green "Copy token";
 * - `copied-flash` — the clipboard write succeeded, the button flips to
 *   "Copied" with a green check for ~1.2 s (the token is still on screen);
 * - `masked` — the token text is replaced by a2h_•••••••••• and removed
 *   from the accessibility tree; the button is disabled, warning-styled
 *   ("Copied once — it will not be shown again").
 * `destroy()` drops the token from memory (unmount) — a refresh mid-reveal
 * never re-shows it: a fresh mount simply has no token to construct with.
 */
import { writable } from 'svelte/store';

/** The masked placeholder (a2h_ prefix + dots) shown after the first copy. */
export const MASKED_TOKEN_TEXT = 'a2h_••••••••••';

/** The "Copied" flash before the mask takes over (DESIGN §4.4 — ~1.2 s). */
export const REVEAL_COPIED_FLASH_MS = 1200;

export type RevealState =
  | { kind: 'revealed' }
  | { kind: 'copied-flash' }
  | { kind: 'masked' };

export interface RevealDeps {
  /** navigator.clipboard.writeText analogue (injectable in tests). */
  copyText(text: string): Promise<void>;
  /** setTimeout analogue; returns the cancel fn (injectable in tests). */
  schedule(fn: () => void, ms: number): () => void;
}

export class TokenRevealMachine {
  readonly state = writable<RevealState>({ kind: 'revealed' });

  /** The raw token — memory only; nulled by the mask and by destroy(). */
  private token: string | null;
  private cancelTimer: (() => void) | null = null;

  constructor(
    private readonly deps: RevealDeps,
    token: string
  ) {
    this.token = token;
  }

  /** The token while it is still shown (the component renders it); null
   * after the mask (the placeholder is MASKED_TOKEN_TEXT). */
  tokenValue(): string | null {
    return this.token;
  }

  /** The green "Copy token" click → clipboard → "Copied" flash ~1.2 s →
   * mask + a11y removal + disabled button. No-op once masked. */
  async copy(): Promise<void> {
    if (this.token === null) return;
    const snapshot = this.token;
    try {
      await this.deps.copyText(snapshot);
    } catch {
      // Clipboard unavailable (denied/non-secure context): the token stays
      // shown — copy-once is not violated (nothing was masked yet). The
      // user can still select the text manually.
      return;
    }
    if (this.token === null || this.token !== snapshot) return; // destroyed meanwhile
    this.state.set({ kind: 'copied-flash' });
    this.cancelTimer?.(); // a re-click during the flash re-arms one flash only
    this.cancelTimer = this.deps.schedule(() => this.mask(), REVEAL_COPIED_FLASH_MS);
  }

  /** Unmount: cancel the flash timer and drop the token from memory. */
  destroy(): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
    this.token = null;
    this.state.set({ kind: 'masked' });
  }

  private mask(): void {
    this.cancelTimer = null;
    this.token = null;
    this.state.set({ kind: 'masked' });
  }
}
