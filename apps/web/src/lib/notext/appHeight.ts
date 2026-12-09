/**
 * The shared `--app-height` driver (DESIGN §19.2, Concept §18.2 — hoisted
 * VERBATIM from JoinFlow.svelte's persona-step viewport machinery, which
 * was §44.4.2 / DESIGN §4.31.1 + the §4.31.2 iOS correction, 2026-11-23).
 *
 * ONE writer of the `--app-height` custom property app-wide: a
 * `window.visualViewport` RESIZE listener tracks the on-screen keyboard —
 * every visualViewport.height change (keyboard opens/closes) writes the
 * remaining visible px into `--app-height` on the document root, which
 * the viewport height gates consume as `height: var(--app-height, 100dvh)`
 * (the fallback-then-dvh pair stays; the later supported declaration
 * wins). Consumers today:
 *   - the join flow's persona/form-step gates (JoinFlow.svelte §24–§30),
 *   - the harness shell gate (`.app-shell:has(> .shell)`,
 *     routes/harness/+layout.svelte §19.2 — the shell is EXACTLY the
 *     currently visible viewport: when the composer keyboard opens the
 *     shell shrinks to the remaining height, the composer stays visible
 *     above the keyboard, and the document has no overflow to pan).
 *
 * The DOCUMENT scroll is locked (body AND documentElement overflow
 * hidden — the body-only lock does not stop iOS keyboard panning) while
 * the driver runs, and the window is pinned during the pan (every
 * visualViewport scroll event scrolls the window back to the top; iOS
 * pans the document up to reveal the focused input instead of resizing
 * the layout viewport). The lock is NOT the structural fix and never
 * does layout work — the structural fix is the consuming height gate
 * (no document overflow exists to pan); it only suppresses iOS's
 * transient pan jitter (the accepted task-134 pattern,
 * ios-keyboard-viewport-1.md fix items 2–3).
 *
 * §PAN-COMPENSATION (2026-12-08 round, owner device recording
 * bug-record.mov — the harness Sessions composer on iPhone/iPad Safari):
 * the focus-time pan CANNOT be pre-empted. iOS decides the pan at focus,
 * before the first visualViewport event (the keyboard is not open yet —
 * --app-height is still full), so the page visibly jumps up; then the
 * shell shrink + Safari's own settle read as a slow drift back down, and
 * the residual offset stays (the header remains panned off the top) —
 * the old window-pin is a no-op there, because with the shell shrunk to
 * --app-height the locked document has NO overflow: scrollTo(0,0)
 * cannot undo a pan that lives on the visualViewport offset (and iOS
 * re-pans after the last scroll event fires, losing the race). The
 * counter is two-fold, both in this driver:
 *   1. OFFSET COMPENSATION — every visualViewport scroll/resize applies
 *      `translateY(window.scrollY + viewport.offsetTop)` on the BODY
 *      (the pan shows the layout region starting at that offset; the
 *      translation pins the rendered page to the top of the visible
 *      area, so the header never flies off). Zero offset clears the
 *      transform — the no-keyboard rendering stays byte-identical
 *      (no transform → fixed descendants keep their viewport anchoring).
 *   2. FOCUS BURST — a document-level `focusin` on an editable target
 *      pins the window immediately and for ~700ms of rAF (the focus-time
 *      pan precedes every viewport event; the burst out-races iOS's
 *      repeated pans during the keyboard animation, which the plain
 *      scroll listener alone loses — the last pan lands after the last
 *      event).
 *
 * SSR-safe: no window/document access at module init — everything is
 * wired inside startAppHeight(); the listeners, the locks and the
 * variable are fully restored by the returned stop function (no leaks).
 */

/** Start the visualViewport → `--app-height` driver. Returns the stop
 * function (the full teardown — remove both listeners, restore the
 * previous `--app-height` value, restore both overflow locks). Idempotent
 * per call: every start pairs with exactly one stop. */
export function startAppHeight(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const body = document.body;
  const prevOverflow = body.style.overflow;
  const prevRootOverflow = root.style.overflow;
  const prevAppHeight = root.style.getPropertyValue('--app-height');
  const prevBodyTransform = body.style.transform;
  /**
   * §KEYBOARD STATE (2026-12-09, bug-record-3.mov): expose the on-screen
   * keyboard state as `html[data-keyboard-open]` — the chat empty-state
   * backdrop hides while the keyboard is open (the §19.2 shell shrink
   * makes the transcript region shorter than the centered mascot +
   * caption, which then overflows the composer; a full-screen fixed
   * backdrop is NOT an option — it flips Safari 26 into its solid-chrome
   * mode and breaks the pan, see the reverted 6e90a6e/84a8e85). On iOS
   * the keyboard shrinks visualViewport.height while the layout viewport
   * (clientHeight) stays full — a 100px margin separates the two states;
   * on Android both shrink together (no detection, unchanged behavior).
   */
  const KEYBOARD_THRESHOLD_PX = 100;
  const applyKeyboardState = (): void => {
    if (!viewport) return;
    if (viewport.height < root.clientHeight - KEYBOARD_THRESHOLD_PX) {
      root.dataset.keyboardOpen = 'true';
    } else {
      delete root.dataset.keyboardOpen;
    }
  };
  const applyAppHeight = (): void => {
    if (viewport) root.style.setProperty('--app-height', `${viewport.height}px`);
    applyKeyboardState();
  };
  applyAppHeight();
  /**
   * §PAN-COMPENSATION (2026-12-08): the visualViewport pan shows the
   * layout region starting at `scrollY + offsetTop` — the rendered page
   * appears shifted UP by that amount. Translating the BODY down by the
   * same offset pins the visible page to the top of the visible area
   * (the header never flies off); `position: fixed` descendants of body
   * follow the translated box (the transform makes body their containing
   * block) — the whole app render, in-flow and fixed, stays
   * screen-stable. Zero offset clears the transform: the no-keyboard
   * rendering is byte-identical to the plain (untransformed) page.
   */
  const applyPan = (): void => {
    if (!viewport) return;
    const offset = (window.scrollY || 0) + (Number(viewport.offsetTop) || 0);
    body.style.transform = offset !== 0 ? `translateY(${offset}px)` : '';
  };
  const pinWindow = (): void => {
    window.scrollTo(0, 0);
    applyPan();
  };
  /** The resize handler pins too: iOS pans repeatedly while the keyboard
   * animates, and a pan can land between two scroll events. */
  const onViewportResize = (): void => {
    applyAppHeight();
    pinWindow();
  };
  applyPan();
  viewport?.addEventListener('resize', onViewportResize);
  body.style.overflow = 'hidden';
  // §44.4.2 iOS correction (2026-11-23 bug round): the BODY lock alone
  // does not stop iOS keyboard panning — the documentElement is locked
  // too, and the window is pinned during the pan (every visualViewport
  // scroll event scrolls the window back to the top; iOS pans the
  // document up to reveal the focused input instead of resizing the
  // layout viewport). Both restored on teardown, same no-leaks contract.
  root.style.overflow = 'hidden';
  viewport?.addEventListener('scroll', pinWindow);
  /**
   * §PAN-COMPENSATION focus burst (2026-12-08): iOS decides the pan at
   * FOCUS — before any visualViewport event fires — and re-pans during
   * the whole keyboard animation, possibly after the last scroll event.
   * A document-level focusin on an editable target pins the window
   * immediately and for ~700ms of rAF (the keyboard animation is
   * ~300ms; the window pin is idempotent and never touches the inner
   * scrollers — the transcript/pane scroll containers are unaffected).
   */
  let panRaf = 0;
  const isEditable = (target: HTMLElement | null): boolean =>
    target !== null &&
    (target.matches(
      'textarea, input, select, [contenteditable], [contenteditable="true"], [contenteditable=""]'
    ) ||
      target.isContentEditable);
  const onFocusIn = (event: FocusEvent): void => {
    if (!isEditable(event.target instanceof HTMLElement ? event.target : null)) return;
    pinWindow();
    cancelAnimationFrame(panRaf);
    const startedAt = performance.now();
    const burst = (now: number): void => {
      pinWindow();
      if (now - startedAt < 700) panRaf = requestAnimationFrame(burst);
    };
    panRaf = requestAnimationFrame(burst);
  };
  document.addEventListener('focusin', onFocusIn);
  return () => {
    viewport?.removeEventListener('resize', onViewportResize);
    viewport?.removeEventListener('scroll', pinWindow);
    document.removeEventListener('focusin', onFocusIn);
    cancelAnimationFrame(panRaf);
    if (prevAppHeight === '') root.style.removeProperty('--app-height');
    else root.style.setProperty('--app-height', prevAppHeight);
    delete root.dataset.keyboardOpen; // §KEYBOARD STATE teardown
    body.style.overflow = prevOverflow;
    root.style.overflow = prevRootOverflow;
    body.style.transform = prevBodyTransform;
  };
}
