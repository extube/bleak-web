/**
 * The shared visualViewport driver (DESIGN §19.2, Concept §18.2 — hoisted
 * from JoinFlow.svelte's persona-step viewport machinery, §44.4.2 /
 * DESIGN §4.31.1 + the §4.31.2 iOS correction, 2026-11-23).
 *
 * §CHAT VIEW MIRROR (2026-12-09, owner directive "simplify the chat
 * logic per the established patterns" — the pattern Telegram Web /
 * ChatGPT mobile web and the production guides use): the app view is a
 * `position: fixed` surface that MIRRORS the visual viewport directly —
 *
 *   height: var(--app-height)   ← visualViewport.height (the visible px)
 *   top:    var(--app-top)      ← scrollY + offsetTop   (the visible top)
 *
 * so the shell ALWAYS covers exactly the visible area: the composer
 * rides above the keyboard and the header pins to the visible top — the
 * same outcomes the old §PAN-COMPENSATION body transform delivered, but
 * as first-class CSS on the shell. The BODY TRANSFORM IS GONE for the
 * chat: a stale `translateY` on the body was the "content jumps out of
 * the screen" mechanism (bug-record-2.mp4 — Safari 26 settles its
 * viewport without a final event, the transform never cleared).
 * The self-heal loop (below) makes ANY staleness impossible: while an
 * editable element is focused, a continuous rAF loop re-reads and
 * re-writes the mirror every frame, converging after every settle timing
 * (iOS ≤ 18's late re-pans AND iOS 26's silent settles) within one frame.
 *
 * TWO modes:
 *   - `panCompensation: false` (the HARNESS chat — the fixed-shell
 *     pattern): writes `--app-height` + `--app-top`, NEVER a body
 *     transform.
 *   - default (the legacy bleak JoinFlow, byte-identical to its
 *     verified §PAN-COMPENSATION contract): writes `--app-height` +
 *     `--app-top` AND keeps the body `translateY` compensation.
 *
 * Consumers: the join flow's persona/form-step gates (JoinFlow.svelte
 * §24–§30, --app-height), the harness shell gate
 * (`.app-shell:has(> .shell)` — height + the fixed top, --app-height +
 * --app-top) and the keyboard-state attribute (below).
 *
 * §KEYBOARD STATE (2026-12-09, bug-record-3.mov): expose the on-screen
 * keyboard state as `html[data-keyboard-open]` — the chat empty-state
 * backdrop hides while the keyboard is open (the shell shrink makes the
 * transcript region shorter than the centered mascot + caption, which
 * then overflows the composer). On iOS the keyboard shrinks
 * visualViewport.height while the layout viewport (clientHeight) stays
 * full — a 100px margin separates the two states; on Android both shrink
 * together (no detection, unchanged behavior).
 *
 * The DOCUMENT scroll is locked (body AND documentElement overflow
 * hidden) while the driver runs, and the window is pinned during the pan
 * (every visualViewport scroll event scrolls the window back to the
 * top). The lock is NOT the structural fix and never does layout work —
 * the structural fix is the mirror (no document overflow exists to pan);
 * it only suppresses iOS's transient pan jitter.
 *
 * SSR-safe: no window/document access at module init — everything is
 * wired inside startAppHeight(); the listeners, the locks and the
 * variables are fully restored by the returned stop function (no leaks).
 */

export interface AppHeightOptions {
  /**
   * The legacy §PAN-COMPENSATION body `translateY` (the bleak JoinFlow's
   * verified contract — default TRUE). The harness chat passes FALSE:
   * the fixed shell mirrors the visual viewport via `--app-top` instead,
   * and the body stays transform-free (the stale-transform jump).
   */
  panCompensation?: boolean;
}

/** Start the visualViewport mirror driver. Returns the stop function
 * (the full teardown — remove the listeners, restore the previous
 * variable values, restore the overflow locks). Idempotent per call:
 * every start pairs with exactly one stop. */
export function startAppHeight(options: AppHeightOptions = {}): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  const panCompensation = options.panCompensation !== false;
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const body = document.body;
  const prevOverflow = body.style.overflow;
  const prevRootOverflow = root.style.overflow;
  const prevBodyOverscroll = body.style.overscrollBehavior;
  const prevRootOverscroll = root.style.overscrollBehavior;
  const prevAppHeight = root.style.getPropertyValue('--app-height');
  const prevAppTop = root.style.getPropertyValue('--app-top');
  const prevAppKb = root.style.getPropertyValue('--app-kb');
  const prevBodyTransform = body.style.transform;

  /** One write per property per flush, SKIPPED when the value is
   * unchanged (the self-heal loop runs every frame — the guard keeps a
   * no-change frame write-free). */
  const setRootVar = (name: string, value: string): void => {
    if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
  };

  const KEYBOARD_THRESHOLD_PX = 100;
  /** The visible-area mirror — --app-height + --app-top + --app-kb + the
   * keyboard state, all from ONE read of the visualViewport. `offset` is
   * the visible area's top edge in layout coordinates (scrollY +
   * offsetTop): 0px whenever there is no pan, so the no-keyboard
   * rendering is byte-identical to the plain (unmirrored) page.
   *
   * §APP-KB (2026-12-10, the owner's two-level chat): the KEYBOARD'S
   * OVERLAP of the layout viewport = clientHeight - visualViewport
   * .height (≥ 0; covers the keyboard + the bottom safe-area). The level
   * 2 composer pins its `bottom` to it — PAN- AND SCROLL-INDEPENDENT (a
   * fixed element is screen-stable, so the composer stays glued to the
   * keyboard's top edge no matter how iOS pans or scrolls underneath).
   * The old `top = --app-top + --app-height` formula JUMPED the composer
   * up: iOS transiently pans at focus (the offsetTop spike lands in the
   * sum, then Safari settles it back) and Safari 26 reports vv.height
   * excluding the bottom safe-area. */
  const applyViewport = (): void => {
    if (!viewport) return;
    setRootVar('--app-height', `${viewport.height}px`);
    const offset = (window.scrollY || 0) + (Number(viewport.offsetTop) || 0);
    setRootVar('--app-top', `${offset}px`);
    const kb = Math.max(0, root.clientHeight - viewport.height);
    setRootVar('--app-kb', `${kb}px`);
    if (viewport.height < root.clientHeight - KEYBOARD_THRESHOLD_PX) {
      root.dataset.keyboardOpen = 'true';
    } else {
      delete root.dataset.keyboardOpen;
    }
    // the legacy body compensation — JoinFlow only (see AppHeightOptions)
    if (panCompensation) {
      const transform = offset !== 0 ? `translateY(${offset}px)` : '';
      if (body.style.transform !== transform) body.style.transform = transform;
    }
  };
  const pinWindow = (): void => {
    window.scrollTo(0, 0);
    applyViewport();
  };

  applyViewport();
  viewport?.addEventListener('resize', pinWindow);
  body.style.overflow = 'hidden';
  // §44.4.2 iOS correction (2026-11-23 bug round): the BODY lock alone
  // does not stop iOS keyboard panning — the documentElement is locked
  // too, and the window is pinned during the pan (every visualViewport
  // scroll event scrolls the window back to the top). Both restored on
  // teardown, same no-leaks contract.
  root.style.overflow = 'hidden';
  // §OVERSCROLL LOCK (2026-12-10, the /viewchat probe round): the user's
  // swipe rubber-bands the page (overscroll chaining) even with no
  // overflow — the pan moves the visual viewport and every layout-
  // anchored fixed layer visibly slides. overscroll-behavior: none on
  // BOTH the body and the documentElement stops the chaining (iOS 16+).
  body.style.overscrollBehavior = 'none';
  root.style.overscrollBehavior = 'none';
  viewport?.addEventListener('scroll', pinWindow);

  /**
   * §SELF-HEAL (2026-12-09, bug-record-2.mp4): the old bounded ~700ms
   * focus burst could lose the race against Safari 26's settle — the last
   * pan lands after the burst ends and no further event ever fires, so a
   * stale value survives (the reported jump). The replacement is a
   * CONTINUOUS rAF loop while an editable element is focused: every frame
   * re-reads the visualViewport and re-writes the mirror — the values
   * converge to the truth within one frame of ANY settle, no matter when
   * it lands. On focusout the loop runs a ~700ms grace (the keyboard
   * close animation pans too), then stops.
   */
  const isEditable = (target: HTMLElement | null): boolean =>
    target !== null &&
    (target.matches(
      'textarea, input, select, [contenteditable], [contenteditable="true"], [contenteditable=""]'
    ) ||
      target.isContentEditable);
  let panRaf = 0;
  let loopUntil = 0; // +Infinity while an editable is focused
  const panStep = (now: number): void => {
    pinWindow();
    const el = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (el !== null && isEditable(el)) loopUntil = Number.POSITIVE_INFINITY;
    if (now < loopUntil) panRaf = requestAnimationFrame(panStep);
    else panRaf = 0;
  };
  const onFocusIn = (event: FocusEvent): void => {
    if (!isEditable(event.target instanceof HTMLElement ? event.target : null)) return;
    pinWindow(); // the sync pin (the focus-time pan precedes every event)
    loopUntil = Number.POSITIVE_INFINITY;
    if (panRaf === 0) panRaf = requestAnimationFrame(panStep);
  };
  const onFocusOut = (event: FocusEvent): void => {
    if (!isEditable(event.target instanceof HTMLElement ? event.target : null)) return;
    loopUntil = performance.now() + 700; // the close-animation grace
    if (panRaf === 0) panRaf = requestAnimationFrame(panStep);
  };
  document.addEventListener('focusin', onFocusIn);
  document.addEventListener('focusout', onFocusOut);

  return () => {
    viewport?.removeEventListener('resize', pinWindow);
    viewport?.removeEventListener('scroll', pinWindow);
    document.removeEventListener('focusin', onFocusIn);
    document.removeEventListener('focusout', onFocusOut);
    cancelAnimationFrame(panRaf);
    if (prevAppHeight === '') root.style.removeProperty('--app-height');
    else root.style.setProperty('--app-height', prevAppHeight);
    if (prevAppTop === '') root.style.removeProperty('--app-top');
    else root.style.setProperty('--app-top', prevAppTop);
    if (prevAppKb === '') root.style.removeProperty('--app-kb');
    else root.style.setProperty('--app-kb', prevAppKb);
    delete root.dataset.keyboardOpen; // §KEYBOARD STATE teardown
    body.style.overflow = prevOverflow;
    root.style.overflow = prevRootOverflow;
    body.style.overscrollBehavior = prevBodyOverscroll;
    root.style.overscrollBehavior = prevRootOverscroll;
    body.style.transform = prevBodyTransform;
  };
}

/**
 * The document-lock invariant (owner bug report 2026-12-15: /harness →
 * /record left /record vertically unscrollable until a reload). The
 * harness owns these document-level writes; after a navigation OUT of
 * /harness/*, whatever the outgoing harness tree left behind is
 * cleared here — a no-op when the teardown ran cleanly, a repair when
 * the live SPA flush leaked it. Lives in the driver module because it
 * clears exactly the driver's surface (the ONE document writer).
 * Never call this while a harness route is active — it would fight
 * the running driver.
 */
export function clearDocumentLocks(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const body = document.body;
  root.style.removeProperty('--app-height');
  root.style.removeProperty('--app-top');
  root.style.removeProperty('--app-kb');
  delete root.dataset.keyboardOpen;
  body.style.overflow = '';
  root.style.overflow = '';
  body.style.overscrollBehavior = '';
  root.style.overscrollBehavior = '';
  body.style.transform = '';
  root.style.height = '';
  body.style.height = '';
  body.style.minHeight = '';
}
