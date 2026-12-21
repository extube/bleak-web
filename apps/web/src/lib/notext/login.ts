/**
 * The GitHub login state machine (Concept §2.2, DESIGN §4.2, TZ §8.1).
 *
 * Mechanism (pinned — ARCHITECTURE §3.2): click → the OAuth entry opens in
 * a POPUP (`window.open`); the opener polls `GET /api/me` (cookie-based,
 * NO token argument) every 1.5 s for up to 180 s; on success the popup
 * closes, the session store is set, and the app routes to the validated
 * `next`. If `window.open` returns null (popup blocked), the flow degrades
 * to the same-window path (the "Open GitHub" default button navigates; the
 * arrival re-inits the session from the cookie).
 *
 * The machine is PURE: window, timers and the poll are injected, so the
 * states are unit-testable without a popup or fake browsers. Error
 * detection pragmatics (TZ §8.1): after the popup closes without a session,
 * the opener makes ONE same-origin read of the popup's final body
 * (`{error:{code}}` → the mapped card); cross-origin or unreadable → the
 * generic card. Never blocking — the poll is the source of truth for
 * success.
 */
import { writable } from 'svelte/store';

const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 180_000;

/** The return-path rule (DESIGN §1.1/§3.4, TZ §I6 + §18.6d): `next` is
 * accepted iff its path part matches `^/harness(/|$)`, `^/profile(/|$)`
 * (the 2026-12-21 /profile hub — the settings/agents successor) OR is
 * the exact literal `/record` (the §18.6 widening — one more validated
 * literal, still no open redirect) — query strings on the return path
 * are dropped (`/harness?chat=x` falls back to `/harness`), anything
 * else defaults to `/harness`. The legacy `/harness-old` alternative is
 * GONE (owner directive 2026-12-19 — the route was deleted, not
 * migrated). */
const HARNESS_NEXT_RE = /^\/harness(\/|$)/;
const PROFILE_NEXT_RE = /^\/profile(\/|$)/;
const RECORD_NEXT = '/record';

/** The harness/profile route ids (no dynamic segments — the v1 route
 * tree). safeNext's regex-validated output is always one of these; the
 * union keeps resolve()'s route-typing without widening it.
 * `/harness/register` is the §18.6f redirect stub; `/record` is the
 * §18.6 validated return target. `/harness/intro` joins as the §22.6
 * intro route — NOT a login `next` target (safeNext never returns it;
 * the union only keeps the route-tree typing closed). The profile tree
 * joins as the 2026-12-21 hub (the /harness/settings+agents
 * successor). */
export type HarnessRoute =
  | '/harness'
  | '/harness/intro'
  | '/harness/register'
  | '/harness/agents'
  | '/harness/settings'
  | '/harness/token'
  | '/profile'
  | '/profile/account'
  | '/profile/account/tokens'
  | '/profile/account/passkeys'
  | '/profile/account/more'
  | '/profile/agent'
  | '/profile/data'
  | '/profile/share'
  | '/profile/help'
  | '/profile/help/faq'
  | '/record';

export function safeNext(value: string | null): string {
  const path = (value ?? '').split('?')[0] ?? '';
  if (HARNESS_NEXT_RE.test(path)) return path;
  if (PROFILE_NEXT_RE.test(path)) return path;
  return path === RECORD_NEXT ? RECORD_NEXT : '/harness';
}

/** True when the RAW `?next=` value is ACCEPTED by safeNext — a harness
 * path, a /profile path (query dropped) or /record. The login page's
 * agent-aware default
 * (owner directive 2026-12-15: an unregistered user lands on /record)
 * applies only to ABSENT or out-of-scope values — safeNext's /harness
 * fallback for those must not mask the default. */
export function acceptsNext(value: string | null): boolean {
  if (value === null) return false;
  const path = value.split('?')[0] ?? '';
  return HARNESS_NEXT_RE.test(path) || path === RECORD_NEXT;
}

/** The mapped error reasons (DESIGN §4.2's error table): the HTTP status
 * the start/callback surfaces (`429` rate_limited / `503` not_configured /
 * `502` exchange failures) + `network` for everything generic — including
 * the 180 s poll timeout (the session never appeared: user abandoned the
 * popup or the hub was unreachable). */
export type LoginErrorReason = '429' | '503' | '502' | 'network';

/** The copy key per reason (DESIGN §6.2 — nt.login.error.*; keys typed in
 * lib/i18n). The page translates; the machine stays i18n-free. */
export const LOGIN_ERROR_COPY: Record<LoginErrorReason, string> = {
  '429': 'nt.login.error.429',
  '503': 'nt.login.error.503',
  '502': 'nt.login.error.502',
  network: 'nt.login.error.network'
};

/** Maps a backend error code from the popup's final body (`writeErr`'s
 * `{error:{code}}` — auth_github.go) to a reason; unknown/absent → the
 * generic card. Pure, unit-tested (TZ §8.1 test (b) friends). */
export function loginErrorReason(code: string | null | undefined): LoginErrorReason {
  switch (code) {
    case 'rate_limited':
      return '429';
    case 'not_configured':
      return '503';
    case 'github_exchange_failed':
    case 'github_profile_failed':
      return '502';
    default:
      return 'network';
  }
}

/** The popup handle the machine drives. The DOM (window.open's Window +
 * the one same-origin body read) is encapsulated here so the machine
 * itself never touches the browser. */
export interface LoginPopup {
  /** True once the popup window closed (user action or navigation). */
  readonly closed: boolean;
  close(): void;
  /** ONE same-origin read of the final body → the mapped reason; null when
   * the popup is cross-origin (mid-GitHub) or unreadable (TZ §8.1). */
  probeError(): Promise<LoginErrorReason | null>;
}

/** Machine states (DESIGN §4.2): idle → waiting → done | error(reason),
 * plus the popup-blocked branch. */
export type LoginState =
  | { kind: 'idle' }
  | { kind: 'waiting' }
  | { kind: 'popup-blocked' }
  | { kind: 'done' }
  | { kind: 'error'; reason: LoginErrorReason };

/** Injectable environment (TZ §8.1 — window/timers/poll injectable so the
 * states unit-test without a popup). */
export interface LoginMachineDeps {
  /** The OAuth entry URL (`notext.githubStartUrl()` — browser navigation
   * only, never fetched). */
  startUrl(): string;
  /** Open the popup; null = blocked (the popup-blocked branch). */
  openPopup(): LoginPopup | null;
  /** Navigate the same window (the popup-blocked degradation). */
  navigate(url: string): void;
  /** One cookie-based `GET /api/me` poll; true when a session is present
   * NOW. 401/never-authed → false (keep polling); NO token argument. */
  poll(): Promise<boolean>;
  /** setTimeout analogue; returns the cancel fn (injectable in tests). */
  schedule(fn: () => void, ms: number): () => void;
  /** Date.now analogue (the 180 s deadline). */
  now(): number;
  /** Success: navigate to the validated, pre-resolved target. */
  onDone(target: string): void;
}

/**
 * The login state machine as a readable store. One instance per page
 * mount (`destroy()` on unmount aborts the timers and closes the popup).
 */
export class LoginMachine {
  private readonly store = writable<LoginState>({ kind: 'idle' });
  readonly state = { subscribe: this.store.subscribe };

  private popup: LoginPopup | null = null;
  private target = '';
  private cancelTimer: (() => void) | null = null;
  private deadline = 0;
  /** Re-entrancy guard: a tick's `await poll()` vs the next scheduled tick. */
  private inFlight = false;

  constructor(private readonly deps: LoginMachineDeps) {}

  /** Click (or the error card's "Try again"): open the popup and start
   * polling. `target` is already validated + resolved by the caller. */
  start(target: string): void {
    const current = this.snapshot();
    if (current.kind === 'waiting' || current.kind === 'popup-blocked' || current.kind === 'done') {
      return;
    }
    this.target = target;
    this.popup = this.deps.openPopup();
    if (this.popup === null) {
      // Popup blocked — show the inline notice + the "Open GitHub" default
      // button (same-window navigation; the arrival re-inits the session).
      this.store.set({ kind: 'popup-blocked' });
      return;
    }
    this.deadline = this.deps.now() + POLL_TIMEOUT_MS;
    this.store.set({ kind: 'waiting' });
    this.armNextTick();
  }

  /** Cancel ghost: abort the poll timer, close the popup, back to idle. */
  cancel(): void {
    this.disarm();
    this.closePopup();
    this.store.set({ kind: 'idle' });
  }

  /** The popup-blocked branch's "Open GitHub" default button: same-window
   * navigation (the state stays — the page navigates away). */
  openSameWindow(): void {
    if (this.snapshot().kind !== 'popup-blocked') return;
    this.deps.navigate(this.deps.startUrl());
  }

  /** Page unmount: abort timers + close the popup (no stray polls). */
  destroy(): void {
    this.disarm();
    this.closePopup();
  }

  private snapshot(): LoginState {
    let current: LoginState = { kind: 'idle' };
    this.store.subscribe((s) => (current = s))();
    return current;
  }

  private armNextTick(): void {
    this.cancelTimer = this.deps.schedule(() => void this.tick(), POLL_INTERVAL_MS);
  }

  private disarm(): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
  }

  private closePopup(): void {
    try {
      this.popup?.close();
    } catch {
      /* the popup may already be gone */
    }
    this.popup = null;
  }

  private fail(reason: LoginErrorReason): void {
    this.disarm();
    this.closePopup();
    this.store.set({ kind: 'error', reason });
  }

  private finish(target: string): void {
    this.disarm();
    this.closePopup();
    this.store.set({ kind: 'done' });
    this.deps.onDone(target);
  }

  private async tick(): Promise<void> {
    if (this.snapshot().kind !== 'waiting' || this.inFlight) return;
    this.inFlight = true;
    try {
      // Popup closed without a session (user closed it, or it landed on an
      // error body): the poll stays the source of truth — one final poll,
      // then ONE same-origin body read for the mapped error (TZ §8.1).
      if (this.popup?.closed) {
        await this.detectClosed();
        return;
      }
      // 180 s without a session → close the popup, the generic card.
      if (this.deps.now() >= this.deadline) {
        this.fail('network');
        return;
      }
      const authed = await this.deps.poll();
      if (this.snapshot().kind !== 'waiting') return; // canceled while polling
      if (authed) {
        this.finish(this.target);
        return;
      }
      this.armNextTick();
    } finally {
      this.inFlight = false;
    }
  }

  /** The popup closed: final poll (the source of truth), then the ONE
   * same-origin body read; unreadable → the generic card. Never blocking —
   * both reads are awaited inside the tick, the UI stays responsive. */
  private async detectClosed(): Promise<void> {
    const authed = await this.deps.poll();
    if (this.snapshot().kind !== 'waiting') return;
    if (authed) {
      this.finish(this.target);
      return;
    }
    let reason: LoginErrorReason | null;
    try {
      reason = (await this.popup?.probeError()) ?? null;
    } catch {
      reason = null; // cross-origin / unreadable → the generic card
    }
    if (this.snapshot().kind !== 'waiting') return;
    this.fail(reason ?? 'network');
  }
}
