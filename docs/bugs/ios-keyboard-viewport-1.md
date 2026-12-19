# Bug: iOS keyboard viewport fix ineffective (iPhone/iPad) — task 134

- **Reported:** owner, 2026-11-23 (via concept)
- **Shipped in:** `fcc66be` (task 134, worker `5de72e33`, DESIGN §4.31.1)
- **Severity:** high (core creation flow broken on iOS Safari)
- **Surface:** `/income/[income_code]/create` — the creation chat (persona step)

## Symptom

When the on-screen keyboard opens on the creation chat (iPhone/iPad, Safari):
the screen does NOT shrink; the whole page pans up out of view (sometimes
stays panned after the keyboard closes).

## Root cause (deterministic, CSS — diagnosis complete, do not re-investigate)

`routes/+layout.svelte:64` declares the shell as `.app-shell { min-height:
100dvh; … }`. The two §44.4.2 shell gates in
`apps/web/src/lib/components/join/JoinFlow.svelte`
(`:global(.app-shell:has(> .join > .persona-step))` ~line 640,
`:global(.app-shell:has(> .join > .form-step))` ~line 672) set
`height: var(--app-height, 100dvh)` but **never override `min-height`**.

CSS computes height = max(min-height, height): on iOS the keyboard does NOT
resize the layout viewport (unlike Chrome/Android), so `100dvh` stays
full-height while the visualViewport listener correctly writes a shrunk
`--app-height` — `min-height: 100dvh` pins the shell to the un-shrunk
height, the composer stays behind the keyboard, and iOS pans the document
up to reveal the focused input. The wrapper gates already carry
`min-height: 0` — only the two `.app-shell` gates miss it.

## Fix (accepted)

1. `min-height: 0` on BOTH `.app-shell` gates (lines ~640 and ~672).
2. In the same persona-step `$effect` (~lines 404–424): also lock
   **documentElement** overflow (body-only lock does not stop iOS keyboard
   panning) and pin the window during keyboard pan —
   `viewport.addEventListener('scroll', () => window.scrollTo(0, 0))` —
   restored fully on teardown (same no-leaks contract).
3. Untouched: the `--app-height` write/restore logic, the fallback chain
   `100vh → 100dvh → var(--app-height, 100dvh)`, the §24–§29 two-fixed-
   areas layout, every other join step/surface (behavior-neutral outside
   the persona step).

## Round 2 — the residual pan on the harness Sessions composer (2026-12-08)

- **Reported:** owner, 2026-12-08 (device recording `bug-record.mov`,
  iPhone/iPad Safari, `/harness` Sessions screen).
- **Fixed in:** `feat/90d44d19-ios-keyboard-pan` (owner-directed, root).
- **Surface:** the same driver (`lib/notext/appHeight.ts`) — harness +
  join both benefit.

### Symptom (recording phases)

Keyboard opens → the WHOLE page flies up at once (the header flies off
the top); over the next ~4 s the content slowly settles back down — but
the final state keeps a residual offset: the header stays panned off.

### Root cause of the residual (the 2026-11-23 fix did not cover it)

The focus-time pan cannot be pre-empted: iOS decides the pan AT FOCUS,
before the first visualViewport event (the keyboard is not open yet →
`--app-height` is still full). Then the shell shrink lands and Safari
relaxes its pan — the slow settle. The residual offset stays because the
round-1 counter (`window.scrollTo(0, 0)` on every visualViewport SCROLL)
is a no-op: with the shell shrunk to `--app-height` the locked document
has no overflow, and the pan lives on the visualViewport offset (iOS can
also re-pan after the last scroll event — the pin loses the race).

### Fix (§PAN-COMPENSATION, in the shared driver)

1. **Offset compensation** — every visualViewport scroll/resize applies
   `translateY(window.scrollY + viewport.offsetTop)` on the BODY (the
   pan shows the layout region starting at that offset; the translation
   pins the rendered page to the top of the visible area — the header
   never flies off; fixed descendants follow the translated body box).
   Zero offset clears the transform: the no-keyboard rendering is
   byte-identical.
2. **Focus burst** — a document-level `focusin` on an editable target
   pins the window immediately and for ~700ms of rAF, out-racing the
   pans that land between/after the viewport events.
3. Teardown unchanged: the body transform joins the no-clobber restore
   contract (prior value restored, rAF canceled, focusin listener
   removed).
4. Tests: the driver suites gained the pan-compensation behavior pins
   (tests/app-height.test.ts — scroll/resize compensation, focus burst,
   transform restore); the keyboard-viewport teardown pin moved to the
   new resize handler name.
