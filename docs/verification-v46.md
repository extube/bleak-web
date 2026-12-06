# bleak-web — UI18 verification sweep v46 (UI18-02, verification-only)

Worker instance `9e632e37` · 2026-12-06 · branch
`sub/9e632e37-ui18-02-verify-sweep` (created from
`feat/9e632e37-ui18-02-verify-sweep`, which the process branched from `dev`
tip `8173042`). This sweep closes the **UI18 §18 pass-5 round**
(Concept §18 owner Sessions-bugfix round + DESIGN §19 amendment): it
verifies the two §18 bug fixes 1:1 against the landed dev state and the
**11 §19.3 acceptance items** (tester-verifiable), re-verifies the
§19.0 root-cause statements against the landed fix, records the round's
CI line, and lands the round's docs. **No product code and no test files
touched** — one-shot source reads, greps and gate runs are recorded here,
per the verification-only constraint of task card 207.

Method legend (as v45): **S** = source inspection / landed-code read,
**T** = merged automated test (file — title, green in the sweep's full
run), **G** = one-shot grep/diff check recorded here (not committed as a
test file).

Lineage (the §18 landing, squash-landed into `dev` on top of the UI17-07
tip `dbafec6`):

| Task | Worker | Landing commit | Scope |
| --- | --- | --- | --- |
| 206 | `966bf6e1` | `8173042` | §18 both bugs — BUG 1: `width: 100%` on `.agent .text.md` + `overflow-wrap: anywhere` on both `.md` containers (MessageTurn only); BUG 2: the `--app-height` driver hoisted to `lib/notext/appHeight.ts` (single writer, JoinFlow delegates) + the `.app-shell:has(> .shell)` height-trio gate with `min-height: 0` + `.shell` consuming the same trio + the task-134 pan-suppression locks; the §19.4 pin set (app-height.test.ts 12 tests + the §19 pass-5 describe in notext-sessions-page.test.ts + keyboard-viewport re-pointing) |

The design pass `b77cd464` produced DESIGN §19 against the live tip
`dbafec6`; the implementation task (206) re-verified both §19.0 root-cause
chains link-for-link before fixing; this sweep re-verified the landed
state against the same chains (details §2, items 0a/0b).

Docs landing in THIS task's commit: the owner's **Concept.md §18** text
(the pass-5 round, §18.1–§18.3, incl. the §12.v decision-log entry) and
the design's **DESIGN.md §19 amendment (§19.0–§19.5)** — both existed
uncommitted in the checkout and are committed **exactly as written**
(owner-authored / design-authored text; no rewrite) — together with this
file. No other doc edits.

---

## 1. Gate record (TZ §8.8 discipline)

Full sweep on this branch: `make lint && make test && make build`.

| Check | Result | Source |
| --- | --- | --- |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make test` (full suite, this branch) | **green — 2163 tests / 99 files**: api-client 2 files / **75 tests** + web **97 files / 2088 tests** | this session |
| `make build` (this branch) | **green — 0 errors** (api-client `tsc --noEmit` clean; svelte-check **0 errors / 10 warnings** — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, unchanged from the v45 baseline, unrelated to §18; vite server+client builds 0 errors, adapter-static wrote `build`) | this session |
| No new dependency / no API change sweep (§19.3 AC 9) | **green** — `git diff dbafec6..8173042 -- apps/web/package.json packages/api-client/package.json package.json` is EMPTY (no dependency additions); `git diff dbafec6..8173042 -- packages` is EMPTY (no endpoint added/changed/removed in `packages/api-client/src` — the sessions surfaces keep the notext-node A2A Conversations Hub API 1.1.0 contract; the round's input swagger `/mount/bleak-node/docs/swagger.json` is the legacy bleak API, not the SPA contract) | G |
| ToolCallRow byte-preservation (§19.1 preamble) | **green** — `ToolCallRow.svelte` is absent from the 8173042 file list (`git show --stat 8173042`): the §18.5d pins are preserved byte-for-byte | G |
| Test count delta vs the task 206 baseline (75 + 2088 = 2163 / 97 web files, the last full CI) | **identical** — this sweep adds no tests | this session |

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §19.3 acceptance criteria 1–11

**Verdict: 11/11 PASS** (items 1, 2, 3, 6 and 7 PASS as source/structural
pins per the §19.4 documented happy-dom limitation — the live geometric
truths are the pre-event manual smoke, §5). No FAIL items.
§3 records the three task-206 disclosed deviations (all confirmed in the
landed code, all sanctioned/recorded) and the notes found.

Evidence base: `apps/web/src/lib/components/notext/sessions/MessageTurn.svelte`,
`sessions/ToolCallRow.svelte`, `sessions/Transcript.svelte`,
`sessions/AgentHeader.svelte`, `sessions/SessionChipRow.svelte`,
`sessions/Composer.svelte`, `apps/web/src/lib/notext/appHeight.ts`,
`apps/web/src/lib/components/join/JoinFlow.svelte`,
`apps/web/src/routes/harness/+layout.svelte`,
`apps/web/src/routes/harness/+page.svelte`,
`apps/web/src/routes/+layout.svelte`; tests `app-height.test.ts` (12),
`notext-sessions-page.test.ts` (the §19 pass-5 describe, 6 new),
`keyboard-viewport.test.ts` (re-pointed), plus the regression suites of
item 10 — all green in the sweep's full run.

### Root causes re-verified (the §19.0 statements, against the landed fix)

| # | Check | Result | Evidence |
| --- | --- | --- | --- |
| 0a | **BUG 1 root cause (§19.0.1) re-verified:** the mechanism is `.text-col`'s `align-items: flex-start` (MessageTurn.svelte:121) sizing `.agent .text.md` to fit-content, flooring at the min-content width — inflated by the fenced `pre`'s longest line (`white-space: pre` UA default) and by any unbreakable string (`break-word` does not reduce min-content) — with the overflow reaching the computed-`auto` `.scroller`/`.pane` as the screen-level horizontal scroll. The landed fix addresses EXACTLY this mechanism and nothing else: the definite `width: 100%` kills the fit-content flooring at the source; `overflow-wrap: anywhere` (not `break-word`) is the min-content reduction | **PASS** | S: MessageTurn.svelte:123–151 — `.agent .text.md` carries `width: 100%` (:141, comment :125–140 quoting the mechanism) + `overflow-wrap: anywhere` (:149); `.user .text.md` carries `overflow-wrap: anywhere` (:97); `min-width: 0` kept on both (:98/:150); `.text-col` keeps `align-items: flex-start` (:121, now harmless per §19.1 item 4); the `pre` keeps `overflow-x: auto` (:237). T: notext-sessions-page "§19.1: the agent .md container carries the DEFINITE width:100% … and BOTH .md containers wrap anywhere (break-word gone)" green — break-word has zero surviving occurrences in the component source |
| 0b | **BUG 2 root cause (§19.0.2) re-verified:** the sessions bounded column is STATICALLY complete — `.dialog`/`.transcript-area`/`.transcript`/`.scroller` all `flex: 1; min-height: 0` + `.composer-area { flex: none }` (the owner's §18.2 hypotheses 1–3 all not-reproducible at dev tip); the surviving live root cause is the shell chain's dynamic-viewport keying with no keyboard handling (`height: 100dvh` shell + `min-height: 100dvh` document pin) — the repo-documented iOS keyboard family (ios-keyboard-viewport-1.md:14–29: iOS does NOT resize the layout viewport on keyboard; the document pans) | **PASS** | S: harness/+page.svelte:665–667 (`.dialog { flex: 1; min-height: 0 }`), :674–677 (`.transcript-area` + `min-height: 0`), :759–760 (`.composer-area { flex: none }`); Transcript.svelte `.transcript`/`.scroller` both `flex: 1; min-height: 0` (scroller + `overflow-y: auto`, :91); routes/+layout.svelte:110–111 `.app-shell { min-height: 100dvh }` — the pin the landed gate lifts (min-height: 0, harness/+layout.svelte:398); ios-keyboard-viewport-1.md re-read: the identical `.app-shell { min-height: 100dvh }` root cause + the fix items 2–3 pattern now applied harness-side. T: notext-sessions-page "§19.2: the bounded column chain is pinned PER LINK … and the pane keeps its scroll" green |

### BUG 1 (§18.1) — horizontal overflow (items 1–5)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | At phone AND desktop, with a 200-char unbroken string AND a 200-column fenced line: no horizontal page-level scroll; horizontal scrollbars ONLY on the sanctioned inner scrollers | **PASS** (source pins + fixtures; the geometry itself is the manual smoke, §5) | S: the §19.1 set is the structural containment — `width: 100%` + `overflow-wrap: anywhere` (MessageTurn:141/:97/:149) wrap the content inside the bounded container; NO `overflow-x: hidden` masking anywhere in the sessions chain (G: the only literal `overflow-x: hidden` matches app-wide are JoinFlow.svelte:816/:866 — the join flow's own PRE-EXISTING §44.4.2/§30 wrapper gates, not the sessions chain, untouched by 206). T: notext-sessions-page "§19.1/§19.3 AC 1: NO overflow-x:hidden masking anywhere in the sessions chain — the ONLY horizontal scrolls are the sanctioned inner ones…, all overflow-x:auto" (10-file chain sweep) green; the long-content fixtures "§19.4 item 6a" (200-char string renders inside the pinned `.agent .text.md`) + "§19.4 item 6b" (200-col fenced line renders inside the pinned pre) green |
| 2 | The code block's box is exactly the screen's inner width; the code scrolls horizontally INSIDE the block; the block never scrolls the page or the transcript | **PASS** (S+T; geometry = manual smoke) | S: `.agent .text.md` width: 100% makes the fenced pre (a `width: auto` block) exactly the container's inner width — the scroller's 16px paddings each side — with the standing `overflow-x: auto` (MessageTurn:237) as the inner scroll; the mobile `max-width: 100%` cap (§18.5c) RETAINED (:176–178), now relative to a bounded container. T: the §19.1 width pin + the §18.5c mobile-pre-cap pin + item 6b green |
| 3 | Plain agent text (incl. long URLs/tokens) wraps — never overflows, never scrolls horizontally | **PASS** (S+T; geometry = manual smoke) | S: `overflow-wrap: anywhere` reduces the min-content intrinsic size (CSS Text 3) — no string can inflate widths up the chain; normal-word wrapping unchanged (`white-space: normal`, breaks: true). T: the BOTH-containers anywhere pin + item 6a fixture green |
| 4 | ToolCallRow unchanged: mobile inner row scroll with NO visual restyle; desktop keeps the ellipsis clamp; the expanded panel unchanged (§18.5d byte-preserved) | **PASS** | S: ToolCallRow.svelte untouched by the round (G: not in the 8173042 stat); its mobile block (overflow-x: auto, clamp release only) and desktop clamp are the pass-4 bytes. T: notext-sessions-page "§18.5d: on mobile ToolCallRow scrolls horizontally in its own row… NO visual restyle; desktop keeps the ellipsis clamp" green in the run |
| 5 | Pass-4 items preserved: mobile agent text flush at the turn's left edge (avatar dropped, gap 0); desktop keeps avatar + gap; the copy icon under the text at its left edge | **PASS** | S: MessageTurn `@media (max-width: 767px)` — `.agent .avatar { display: none }` + `.agent { gap: 0 }` (:166–171) byte-unchanged; desktop rules untouched; `.copy-row` fit-content unaffected (:153–156). T: notext-sessions-page "§18.5b: on mobile the agent avatar leaves the row (display:none + gap:0)… desktop keeps avatar + gap" + the copy-icon pins green |

### BUG 2 (§18.2) — vertical scrolling (items 6–8)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 6 | With a long chat history: the document is NOT scrollable and the `.pane` has no vertical overflow on /harness — at BOTH viewports | **PASS** (S+T; the live geometry = manual smoke) | S: the bounded chain is pinned per link (item 0b evidence) and the shell is EXACTLY the visible viewport: `.app-shell:has(> .shell) { min-height: 0; height: 100vh; height: 100dvh; height: var(--app-height, 100dvh) }` (harness/+layout.svelte:397–402) + `.shell` consuming the same trio (:415–417) — on a phone the shell shrinks to the remaining visible height, so the document has no overflow to scroll/pan (the §18.2 "no masking" requirement: the containment is structural height keying, NOT an overflow clip — the shell and gate rules carry no overflow declarations, test-pinned). T: app-height.test.ts "the :has gate carries min-height: 0 + the ORDERED height trio" + "the .shell rule consumes the same ordered trio" green; the §19.2 per-link chain pin green |
| 7 | The ONLY vertical scroll on the sessions page is the messages `.scroller`; the composer stays pinned at the bottom — visible above the on-screen keyboard (no pan) | **PASS** (S+T; the keyboard behavior = manual smoke) | S: `.scroller { flex: 1; min-height: 0; overflow-y: auto }` is the one inner vertical scroll (Transcript:91); `.composer-area { flex: none }` pins the composer as the column's last row (AgentHeader/SessionChipRow content-sized above); the driver writes the keyboard-shrunk px (`visualViewport.height`) and the gate consumes it — the composer stays above the keyboard. T: notext-sessions-page "§19.4 item 5 (structural DOM pin): … the composer area is the dialog's LAST flow child" green; app-height.test.ts the behavior describe (start writes/resize updates/stop restores, the locks, the pin) green; keyboard-viewport.test.ts the join-side delegation + geometry describes green (the driver refactor behavior-neutral there) |
| 8 | Other screens unaffected: Agents and Settings still scroll the pane; landing/join/legacy untouched; the drawer unchanged | **PASS** | S: `.pane` keeps `overflow-y: auto` (harness/+layout.svelte:429 — §13.3.1 pin intact, T: the §19.2 chain pin asserts it); the gate keys on `> .shell` only — the join flow (`.app-shell > .join`) does not match it (JoinFlow's four gates unchanged); the landing and gated legacy routes untouched by the round (G: the 8173042 file list — apps/web files only: JoinFlow, MessageTurn, appHeight.ts, harness/+layout.svelte + tests). T: notext-shell drawer describes (focus trap, scrim, Esc, persistence, UserChip) + notext-agents-page/notext-settings suites green in the run |

### Cross-cutting (items 9–11)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 9 | No API endpoint added/changed/removed; no new dependency | **PASS** | G: `git diff dbafec6..8173042 -- packages` EMPTY + the three package.json manifests unchanged (gate table); the api-client `tsc --noEmit` clean in the build |
| 10 | Regression guards all green: pass-3 markdown/XSS suite; pass-2 optimistic render + empty-state gates; pass-4 drawer/title-row/UserChip suite; the §18.5a–d pins | **PASS** | T (all in the full run): notext-markdown (the 16-item safety suite incl. copy parity = raw source), notext-sessions-page (the §18.5a–d describes + "the backdrop hides the moment any turn exists — persisted or optimistic" + "…while an optimistic pending turn exists"), notext-empty-state-copy (the §17.4 caption suite), notext-shell (the drawer mechanics + title-row clearance + UserChip + New-chat), notext-kit, notext-reveal, notext-settings, notext-agents-page, notext-record, notext-registration/-prod, notext-login, sweep.test.ts, i18n.test.ts — green |
| 11 | The §19.4 pins landed with the round: the MessageTurn width/overflow-wrap + bounded-chain and app-height gate pins, the single-writer sweep, JoinFlow's pinned suites green byte-for-byte | **PASS** | T: app-height.test.ts (12 tests — the single-writer sweep "exactly one file app-wide contains setProperty('--app-height'" = the driver, the consumers-only-var sweep, the JoinFlow delegation pins, the harness mount + gate pins, the SSR-safety guard, the verbatim behavior contract incl. teardown), notext-sessions-page §19 pass-5 describe (6 tests: width/anywhere, the no-masking chain sweep, the per-link chain pin, the structural DOM chain, the two long-content fixtures), keyboard-viewport.test.ts (the SSR-safety/scope source pins RE-POINTED to the driver — §19.4 item 4 sanctioned; the join gates' trio/min-height pins unchanged; the geometry describe green) |

### §18.3 acceptance notes — each addressed

- **Both bugs verified at a phone viewport with a long chat history:**
  the verification APPROACH is documented and merged — the §19.4
  source-pin + structural-DOM-pin strategy (the happy-dom limitation is
  asserted in the merged suite's header comment: no media queries, no
  layout, `scrollWidth`/`scrollHeight` not derivable) with the live
  geometric/keyboard verification as the PRE-EVENT MANUAL SMOKE item
  (§5 below — the design's stated testing limitation, §19.4 + §19.5).
- **No regression of the pass-4 items:** AC 4–5 (byte-preservation +
  avatar/edge pins) + item 10 (all pass-3/pass-2/pass-4 suites green).
- **No layout impact on other screens:** AC 8 (the gate keys on
  `> .shell`; the pane scroll untouched; the drawer/join/landing suites
  green).
- **No backend/API changes:** AC 9 (empty package + api-client diffs).

---

## 3. Deviations / notes found

### 3.1 The three task-206 disclosed deviations — all confirmed in the landed code

1. **keyboard-viewport.test.ts scope/SSR-safety source pins re-pointed
   to `appHeight.ts`.** The §19.2 hoist MOVED the visualViewport
   machinery; §19.4 item 4 sanctioned the re-point ("the driver pins:
   … JoinFlow's persona machinery delegates to it (grep pins) — its
   suites green"). Confirmed: the SSR-safety test reads the DRIVER source
   (the guard before any visualViewport touch) and asserts JoinFlow
   delegates behind its own guards; the scope test pins ONE writer
   app-wide; the join-side behavior/geometry describes are unchanged and
   green. Sanctioned; recorded.
2. **The `.shell` rule consumes the height trio in addition to the
   design's ONE `:has(> .shell)` gate.** DESIGN §19.2 named the gate on
   `.app-shell`; the landed fix ALSO put the ordered trio on `.shell`
   itself (harness/+layout.svelte:415–417). Required for the design's
   stated effect: the shell's own plain `100dvh` would stay full-height
   on iOS (the layout viewport does not resize on keyboard — the exact
   mechanism the `min-height: 0` correction addresses) and a shrunk
   `.app-shell` could not shrink an un-keyed shell (min-height: auto
   floors it at content). The in-code rationale comment records this;
   the app-height suite pins the trio on BOTH rules. Disclosed by 206;
   confirmed correct; recorded.
3. **The pan-suppression overflow locks are INCLUDED by default in the
   harness driver mount.** The driver (shared with the join flow,
   verbatim) locks body AND documentElement overflow + pins the window
   during a pan while it runs — the design's task-134 pattern (§19.2
   item 2, last bullet: "applied while the harness shell is mounted"),
   which the design itself mandates as the default and allows to be
   OMITTED only if the live re-test shows the height gate alone cures
   the pan ("record the outcome either way"). The structural fix remains
   the height keying — the locks "never do layout work" and are fully
   restored on teardown (test-pinned). NOT a §19.2 violation: the locks
   are the design-mandated transient pattern, not layout masking (the
   §19.2 "no overflow:hidden masking" prohibition targets the structural
   fix — and the shell/gate rules themselves carry no overflow
   declarations, test-pinned). The lock-included outcome is recorded for
   the PRE-EVENT MANUAL SMOKE (§5): if the smoke shows the gate alone
   suffices, the locks may be dropped in a later round.

### 3.2 Notes (no action required)

- **The sanctioned inner-scroll set is three, not two (AC 1 wording):**
  the merged §19.4 pin names `.md pre`, the ToolCallRow toolrow AND the
  §14.4 SessionChipRow (`overflow-x: auto`, :63) as the sanctioned inner
  scrolls, while the §19.3 AC 1 text says "ONLY on the `.md pre` and
  (mobile) the ToolCallRow". The chips row is the pre-existing
  session-switcher header row ABOVE the transcript (landed §14.4,
  untouched by the round — not in the 8173042 stat), so the owner's
  §18.1.4 "only inside command/code blocks" (about message CONTENT) is
  not affected; the design AC's "only two" phrasing predates that
  scroller's recognition in the §19.4 pin. Behavior-neutral; recorded
  here (verification-only — no product/test edit).
- **Element-level `overflow: hidden` sites in the sessions components**
  (ToolCallRow:99 + AgentHeader:93 + SessionChipRow:91 — the desktop
  ellipsis clamps; Composer:220 — the textarea container clip): all
  pre-existing text-level clips from earlier passes, none a page-level
  mask; the no-masking chain test sweeps for `overflow-x: hidden`
  specifically and passes.
- **`state_referenced_locally` build warnings:** 10, in JoinFlow.svelte +
  TokenGate.svelte — identical to the v45 baseline, pre-existing,
  unrelated to §18.
- **Test count parity:** 2163 / 99 files, identical to the task 206
  baseline — this sweep adds no tests (the §19.4 pin set was counted in
  the 206 landing's full CI).

---

## 4. §18.2.2 root-cause verification — status

The owner's §18.2.2 ("verify the root cause and fix it properly") was
executed in two stages, both now verified:

1. **Static chain (design pass b77cd464 → implementation 206 → this
   sweep):** the sessions bounded column is complete — per-link pins
   merged (§19.4 item 3) so a regression cannot reappear silently. The
   owner's three §18.2 hypotheses are each not-reproducible at dev tip
   (§19.0.2 disposition, re-verified at item 0b).
2. **The live keyboard mechanism:** the surviving root cause is the
   iOS dynamic-viewport family (ios-keyboard-viewport-1.md — the SAME
   `.app-shell { min-height: 100dvh }` root cause the creation chat
   already exhibited, fix items 2–3 pattern reused). The fix is the
   structural height keying (`--app-height` driver + the `:has(> .shell)`
   gate + `min-height: 0` + the `.shell` trio), NOT a mask. The live
   device confirmation is the pre-event manual smoke (§5) — the design's
   stated testing limitation (§19.4: happy-dom cannot compute layout;
   §19.5: "the live phone/desktop re-verification (AC 1–7) is the
   pre-event manual smoke item").

The §19.2 worker-note contingency (a PANE scroll where no keyboard is
involved → a regressed chain link) did NOT materialize: the per-link
chain pins are green at dev tip 8173042.

---

## 5. PRE-EVENT MANUAL SMOKE (the design's stated testing limitation)

To execute before the event, on REAL devices (the automated suite pins
the source/structural truth; only a real device resolves the
dynamic-viewport keyboard behavior — §19.4, §19.5, §18.3):

- **[ ] iOS Safari (iPhone) — the §18.2 keyboard item:** open a session
  with a LONG chat history (the messages area scrolled deep), focus the
  composer so the on-screen keyboard opens → the shell shrinks to the
  remaining visible height, the composer stays visible above the
  keyboard, the document does NOT pan and there is NO second (page-level)
  vertical scroll; closing the keyboard restores the full-height shell.
- **[ ] Android Chrome — the same keyboard item** (the layout viewport
  DOES resize there — verify the shell follows and nothing double-scrolls).
- **[ ] iOS Safari — the §18.1 worst-case fixtures at the phone
  viewport, keyboard open AND closed:** an agent message with a
  200-character unbreakable string AND a fenced code block with a
  200-column line → no horizontal page-level scroll anywhere; the code
  block is exactly the screen's inner width with the code scrolling
  INSIDE it; plain text wraps; ToolCallRow rows scroll within their own
  row (styles unchanged).
- **[ ] Desktop spot-check:** no visible rendering delta (the fix is
  identity when no keyboard is present); the messages scroller is the
  only vertical scroll; Agents/Settings still scroll the pane.
- **[ ] Record the pan-suppression outcome (task-206 deviation 3):** if
  the keyboard item is fully cured by the height gate alone, the
  body/documentElement overflow locks may be dropped from the harness
  driver mount in a later round (the design's §19.2 allowance — "record
  the outcome either way").
