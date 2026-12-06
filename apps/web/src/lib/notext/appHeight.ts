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
  const applyAppHeight = (): void => {
    if (viewport) root.style.setProperty('--app-height', `${viewport.height}px`);
  };
  applyAppHeight();
  viewport?.addEventListener('resize', applyAppHeight);
  body.style.overflow = 'hidden';
  // §44.4.2 iOS correction (2026-11-23 bug round): the BODY lock alone
  // does not stop iOS keyboard panning — the documentElement is locked
  // too, and the window is pinned during the pan (every visualViewport
  // scroll event scrolls the window back to the top; iOS pans the
  // document up to reveal the focused input instead of resizing the
  // layout viewport). Both restored on teardown, same no-leaks contract.
  root.style.overflow = 'hidden';
  const pinWindow = (): void => window.scrollTo(0, 0);
  viewport?.addEventListener('scroll', pinWindow);
  return () => {
    viewport?.removeEventListener('resize', applyAppHeight);
    viewport?.removeEventListener('scroll', pinWindow);
    if (prevAppHeight === '') root.style.removeProperty('--app-height');
    else root.style.setProperty('--app-height', prevAppHeight);
    body.style.overflow = prevOverflow;
    root.style.overflow = prevRootOverflow;
  };
}
