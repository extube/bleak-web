# bleak-web — UI20 verification sweep v48 (UI20-02, verification-only)

Worker instance `0ab23991` · 2026-12-07 · branch
`sub/0ab23991-ui20-02-verify-sweep` (created from
`feat/0ab23991-ui20-02-verify-sweep`, which the process branched from `dev`
tip `b743d3a`). This sweep closes the **UI20 §20 pass-7 round**
(Concept §20 owner bugfix+content round + DESIGN §21 amendment): it
verifies the three §20 areas 1:1 against the landed dev state and the
**15 §21.5 acceptance items** (tester-verifiable), re-checks the
regression guards (pass-5 scroll fixes, pass-4 items, the pass-6 items
intact EXCEPT the replaced 48-question list and the two fixes), records
the round's CI line, and lands the round's docs. **No product code and no
test files touched** — one-shot source reads, greps and gate runs are
recorded here, per the verification-only constraint of task card 213.

Method legend (as v45–v47): **S** = source inspection / landed-code read,
**T** = merged automated test (file — title, green in the sweep's full
run), **M** = machine-diff script re-run recorded here (the §21.3
throwaway node diff, NOT committed as a test file), **G** = one-shot
grep/diff check recorded here (not committed as a test file).

Lineage (the pass-7 landing, squash-landed into `dev` on top of the
UI19-04 tip `6c773ff`):

| Task | Worker | Landing commit | Scope |
| --- | --- | --- | --- |
| 212 | `c4b48db4` | `b743d3a` | §21.1/§21.2/§21.3 (all three §20 areas in ONE task per §21.7 slicing): BUG 1 root-cause fix — `.empty-overlay` z-index 0→2 + `isolation: isolate` on `.transcript-area`; the live-wiring NATIVE `button.click()` tests (send-path + create-first) rewrite the pass-6 dispatch-only pins; the `elementFromPoint` probe recorded as UNSUPPORTED (below); BUG 2 — double quotes, the U+2060 word-joiner quote-glue, the capitalized-list test, the no-double-`?` template re-word; CONTENT — 48 RU verbatim (machine-diffed) + 48 EN, the 128 list deleted, the 128-count assertions rewritten to 48 (sanctioned) |

The design pass `303da270` produced DESIGN §21 against the live dev tip
`6c773ff` (working tree read fresh — the owner device report is GROUND
TRUTH over any prior pass's claim); task 212 implemented it; this sweep
re-verified the landed state against the same §21.5 items (details §2).

Docs landing in THIS task's commit: the owner's **Concept.md §20** text
(the pass-7 round, §12.x decision-log entry + §20.1–§20.4, incl. the
48-question blockquote) and the design's **DESIGN.md §21 pass-7
amendment (§21.0–§21.7, incl. the §14.4.2.3/§17.4/§20.3/§20.6 supersession
pointers)** — both existed uncommitted in the checkout and are committed
**exactly as written** (owner-authored / design-authored text; no
rewrite) — together with this file. No other doc edits.

---

## 1. Gate record (TZ §8.8 discipline)

Full sweep on this branch: `make lint && make test && make build`.

| Check | Result | Source |
| --- | --- | --- |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make test` (full suite, this branch) | **green — 2197 tests / 101 files**: api-client 2 files / **75 tests** + web **99 files / 2122 tests** | this session |
| `make build` (this branch) | **green — 0 errors** (api-client `tsc --noEmit` clean; svelte-check **0 errors / 10 warnings** — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, unchanged from the v47 baseline, unrelated to §20; vite server+client builds 0 errors, adapter-static wrote `build`) | this session |
| CI line vs the task-212 full CI (75 + 2122 = 2197 / 99 web files) | **identical** — this sweep adds no tests | this session |
| No product-code delta (verification-only) | **green** — `git diff b743d3a..HEAD` is EMPTY on this branch's tip before the docs landing: the sweep's working tree carries ONLY the uncommitted docs (Concept.md §20, DESIGN.md §21) this task lands | G |
| §21.5 AC 15 sweep (no `nt.*` key change, no dependency change, no API change) | **green** — the task-212 landing diff `git show --stat b743d3a` touches ONLY `ChatEmptyState.svelte`, `emptyStateCopy.ts`, `questions.ts`, `+page.svelte` and the three test files (+ the session record): zero `packages/` files, zero dictionary files, zero dependency manifests; `Transcript.svelte` is UNTOUCHED (the pass-5 `z-index: 1` ordering carried through) | G |
| §21.3 machine-diff re-run (the §21.3 requirement — "the worker must reproduce this green before handing over") | **PASS** — throwaway node script (`/tmp/opencode/diff48.mjs`): the Concept §20.3 blockquote stripped of `> ` markers and re-joined across doc-line wraps splits into exactly 48 items; `QUESTIONS_RU` matches the Concept list **48/48 per-item VERBATIM**; `QUESTIONS_EN` = 48 entries; all entries in BOTH locales capitalized (`^[A-ZА-ЯЁ]`), `?`-terminated, zero duplicates, same count per locale | M |

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §21.5 acceptance criteria 1–15

**Verdict: 15/15 PASS** (items 1, 5, 8 PASS as source/structural pins per
the established happy-dom limitation — the live geometric truths are the
pre-event manual smoke, §5). No FAIL items. §4 records the sanctioned
deviations and notes found.

Evidence base:
`apps/web/src/lib/components/notext/sessions/ChatEmptyState.svelte`,
`apps/web/src/lib/notext/emptyStateCopy.ts`, `apps/web/src/lib/notext/questions.ts`,
`apps/web/src/routes/harness/+page.svelte`; tests
`notext-sessions-page.test.ts`, `notext-empty-state-copy.test.ts`,
`notext-questions.test.ts`, plus the regression suites of §21.5 D — all
green in the sweep's full run.

### A — BUG 1, the question is really clickable (§21.1, items 1–5)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | The stacking is fixed at the source: `.empty-overlay` declares `z-index: 2`, `.transcript` keeps `position: relative` + `z-index: 1`, `.transcript-area` declares `isolation: isolate`, and the test asserts NUMERICALLY overlay z-index > transcript z-index | **PASS** | S: ChatEmptyState.svelte :101–108 — `position: absolute; inset: 0; z-index: 2; … pointer-events: none` (the §21.1 fix line, with the root-cause comment); Transcript.svelte `.transcript` keeps `position: relative; z-index: 1` (UNTOUCHED by the landing — `git show --stat b743d3a` lists no Transcript.svelte); +page.svelte :699–707 — `.transcript-area { position: relative; isolation: isolate; … }` with the §21.1 belt-and-braces comment. T: notext-sessions-page :720–743 — the source pins (`z-index: 2` regex, `position: relative` + `z-index: 1` regex) + the NUMERIC comparison (`overlayZ === 2`, `transcriptZ === 1`, `overlayZ > transcriptZ`) + :751 the `isolation: isolate` pin. The old `z-index: 0` pin is REWRITTEN (the pass-6 pin no longer exists) |
| 2 | A NATIVE `button.click()` on the rendered `.empty-question` fires the send: the POST carries `message` (create-first: `title`) EXACTLY equal to the clicked question text verbatim — ending with `?` | **PASS** | T: notext-sessions-page :1468–1493 — `§21.1 AC 2 (the LIVE-WIRING test): a NATIVE button.click() … the POST payload equals the clicked question VERBATIM (its own trailing ?); the composer textarea stays empty` green (`(queryQuestionButton() as HTMLButtonElement).click()` — HTMLElement.click() through the real DOM event path; `post.body.message === question` verbatim; the question ends with `?` per the list); :1495–1514 — the create-first variant green (`POST /chats` `title === question` verbatim + `POST /chats/c-new` `message === question` + the `goto('/harness?chat=c-new')` re-pin). The dispatch-level `fireEvent.click` pin is RETAINED as supplementary (:1516–1530) — it pins the handler chain, the native click pins the live wiring |
| 3 | The send path is the NORMAL flow: the busy/disabled gate is respected, the optimistic `pendingUser` bubble renders immediately, the thinking indicator shows while busy, the composer textarea stays empty, the overlay unmounts on send | **PASS** | S: +page.svelte :329–370 — `send` is BYTE-UNTOUCHED by pass 7 (the landing diff touches only the component/module files + the §21.1 comments and `emptyParts` wiring on this page): `if (agent === null \|\| busy) return` :330, `createFirst` :331–333 when no session, `pendingUser = message` :349–350 → `postChatMessage` :352 → the refetch :353; the thinking indicator :575–579 (`{#if busy}<div class="thinking"><ThinkingIndicator/></div>`); the `onask` wiring :564 `onask={(q) => void send(q)}` routes into the SAME `send` a typed message uses. T: the live-wiring test asserts the composer `.value === ''` and the optimistic pending bubble + `document.querySelector('.empty-overlay') === null` after the click (:1487–1492); the §14.4.3/§20.4 optimistic-flight describes stay green in the full run |
| 4 | The click-outside guard is INTACT: clicking the mascot, the intro/outro text or the overlay sends nothing (`pointer-events: none` overlay, `pointer-events: auto` button); the question is still the ONLY interactive element | **PASS** | S: ChatEmptyState.svelte `.empty-overlay { … pointer-events: none }` :107 and `.empty-question { pointer-events: auto; … }` :139 — the §20.4 pattern byte-identical; the intro/outro text and mascot are plain nodes with no handlers; the overlay hosts EXACTLY ONE `<button>` (the test's structural pin :762). T: notext-sessions-page :1531–1569 — `§20.6 AC 15: clicking anywhere OUTSIDE the question … does NOT send a message — the overlay keeps pointer-events:none and the question button is the only pointer-events:auto element` green (with the :1547–1548 source pins re-asserted) |
| 5 | Keyboard + a11y carried over: a real `<button>`, the §7 focus ring on `:focus-visible`, accessible name = the question text, accent token `--accent-blue` only, NO underline in any state | **PASS** | S: ChatEmptyState.svelte :82–85 — `<button type="button" class="empty-question" onclick={() => onask(question)}>{question}</button>` (the accessible name IS the question text, which ends with its own `?`); `.empty-question` :138–149 — `color: var(--accent-blue)` (the ONLY color declaration), `text-decoration: none`, `font: inherit`, `display: inline`; `:focus-visible` :150–153 — `outline: 2px solid var(--accent-blue)` + `box-shadow: var(--nt-focus-ring)`. T: notext-sessions-page :1551–1588 — `§20.6 AC 16: the question is a real <button> styled with the ACCENT TOKEN ONLY … NO underline in any state … the §7 focus ring, cursor pointer` green (incl. the no-other-text-decoration sweep :1585) |

### B — BUG 2, the caption (§21.2, items 6–9)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 6 | The caption wraps the question in DOUBLE quotes `"` in BOTH locales; no single-quote rendering remains | **PASS** | S: emptyStateCopy.ts :32–36 — CAPTION_EN `…To start, ask: "{question}"` and CAPTION_RU `…А для начала спроси: "{question}"` (the §21.2a re-worded templates verbatim, the pass-6 `'` quotes gone). T: notext-empty-state-copy :52 — `DOUBLE quotes around the question in BOTH locales — no single-quote rendering remains around the slot (the pass-6 ' quotes are superseded)` green; notext-sessions-page :1417–1449 (EN) + :1451–1466 (RU) render the caption verbatim with the double quotes |
| 7 | The template does NOT append a `?`: the rendered caption contains exactly the question's own one `?`; the module invariant is `emptyStateCaption(q, locale) === intro + q + outro` | **PASS** | S: emptyStateCopy.ts :40–76 — `emptyStateCaptionParts` splits at the `{question}` slot ONLY (`intro` = everything through the opening `"` + the glue, `outro` = the closing `"`); the pass-6 `tail.startsWith('?')` strip hack is RETIRED (absent from the module); the component's handler sends `question` VERBATIM with NO appended `?` (ChatEmptyState.svelte :85 `onclick={() => onask(question)}` — the pass-6 `question + '?'` formula is gone; G: zero `question + ` sites in src except the module invariant line itself). T: notext-empty-state-copy :62 — `the template does NOT append a `?` … the rendered caption contains exactly the question's own one ?` green; :105 — `the module invariant is intro + question + outro (the old …+ '?' +… invariant is rewritten, §21.2a)` green; notext-sessions-page :1462 — the RU caption equals `'А для начала спроси: "' + '\u2060' + question + '"'` (exactly one `?`, the question's own) |
| 8 | The glue is present and structural: for BOTH locales the intro part ends with `"` + U+2060, the caption's leading text node ends with quote + WJ immediately before the button, and the markup has no whitespace interpolation between `{intro}` and the `<button` tag | **PASS** | S: emptyStateCopy.ts :55 `const QUOTE_GLUE = '\u2060'` (the explicit escape + the §21.2b comment: WJ line-break class per UAX #14, zero-width, dynamic-safe, not collapsed by `pre-line`), :73 `intro: template.slice(0, slot) + QUOTE_GLUE` — the glue lives in the module seam so it covers every consumer. T: notext-empty-state-copy :113 — `emptyStateCaptionParts(locale) splits at the {question} slot: intro through the opening " PLUS the U+2060 word-joiner glue … the module invariant holds` green (BOTH locales); :133 — the glue is IDENTICAL in both locales and dynamic-safe green; notext-sessions-page :1436–1439 — `§21.4.3(ii): the caption's leading text node ends with quote + WJ immediately before the button` green (`.endsWith('"\u2060')` asserted through the codepoint); :1440–1446 — `§21.4.3(iii)` the markup pin `class="empty-caption">\{intro\}<button` green (an adjacent boundary, no whitespace interpolation) |
| 9 | Every question in BOTH lists starts with a capital letter | **PASS** | T: notext-questions :94 — `every entry is CAPITALIZED and ends with its own trailing ?` green (list-wide over `QUESTIONS_EN` + `QUESTIONS_RU`); M: the sweep's machine-diff re-run asserts `^[A-ZА-ЯЁ]` per entry, both locales, 48/48 each |

### C — Content (§21.3, items 10–11)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 10 | `QUESTIONS_RU` equals the Concept §20.3 list VERBATIM (48/48 per-item machine diff), `QUESTIONS_EN` is the matching 48-item translated list — all capitalized, all `?`-terminated, zero duplicates, same count per locale | **PASS** | M: the §21.3 machine-diff re-run — PASS on every check (48/48 per-item RU verbatim vs the Concept blockquote re-joined; 48/48 counts both locales; capitals; `?`-endings; zero duplicates). T: notext-questions :85–87 — `QUESTIONS_EN and QUESTIONS_RU each carry EXACTLY 48 entries (the length is the module contract; the pass-6 128 pins are rewritten, sanctioned)` green; :90 — `QUESTIONS_RU equals the Concept §20.3 owner list VERBATIM, item-by-item (the §21.3 machine diff made permanent — the wrapped doc lines re-joined)` green (the verbatim 48-item array is EMBEDDED in the test file, making the design-time diff a permanent source pin); :104–107 — `no duplicates within a locale and the 48 EN/RU slots pair 1:1 by index` green |
| 11 | The old 128-question list is FULLY removed: no 128-length or `floor(rng() × 128)` assertions remain, no dead strings in `src`, and the random mechanism + injectable-rng pins carry over (rng 0 → first, →0.999… → last, per-mount re-roll via the `#key`) | **PASS** | S: questions.ts is a full REWRITE (the landing diff: −373/… net — the 128-item arrays deleted ENTIRELY, the 48-item arrays in); G: no `128` length/count occurrences anywhere under `src` (the only hits are unrelated layout comments and a mascot size note); the module header pins "EXACTLY 48 business-networking questions … the OWNER'S Concept §20.3 list VERBATIM in RU + the matching 48-item EN reference translation". T: notext-questions :119–136 — the mapping pins `floor(rng() × 48)` green (rng always 0 → FIRST, →0.999… → LAST, mid-range samples verifiable against the array); the non-RU→EN fallback + default-Math.random + the purity source pins green; notext-sessions-page :1385–1415 — `§20.6 AC 13` per-mount fresh pick (mocked rng) + the `#key` re-roll pins green (the §20.3 mechanism carried over byte-identical) |

### D — Regression guards (items 12–15)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 12 | Pass-5 scroll fixes intact: MessageTurn `.agent .text.md` `width: 100%` + `overflow-wrap: anywhere` on both `.md` containers; the appHeight driver sweep and the `.app-shell` height trio stay green | **PASS** | T (full run): notext-sessions-page the §19 pass-5 describe (:1219+ — `§19 pass-5 pins (DESIGN §19.4) — overflow root causes + the bounded chain`: the width/anywhere pins on BOTH containers, the §18.5c pre-cap retention, the structural DOM chain, the long-content fixtures) + app-height.test.ts (the single-writer sweep, the consumers-only sweep, the JoinFlow delegation, the harness mount + the ordered-trio gate pins, the SSR-safety guard, the teardown contract) + keyboard-viewport.test.ts green; `Transcript.svelte` untouched by the landing (the pass-5 `z-index: 1` ordering explicitly re-asserted by the new numeric pin :742) |
| 13 | Pass-4 items intact: agent-message left-edge alignment, code-block inner horizontal scroll, system-command block scroll with unchanged styles; the §18.5 header-link override and drawer geometry pins | **PASS** | T (full run): notext-sessions-page the §18.5a–d describes (:467, :484, :1131, :1150, :1169 — the mobile avatar drop + gap 0, the `.md pre` mobile width cap with the desktop uncapped, the ToolCallRow mobile scroll + desktop ellipsis clamp) + notext-shell (the drawer focus trap/scrim/Esc/persistence/UserChip, the title-row clearance) green |
| 14 | Pass-6 items intact EXCEPT the replaced list and the two fixes: the 96px mascot, the overlay geometry (absolute; inset: 0; grid-centered), the caption typography (14px / 1.6 / `--text-secondary` / centered / `pre-line`), the `#key` remount re-roll, the module seam, the create-first/optimistic drivers and the `knownEmpty` gates byte-unchanged; the §20.6 AC 11 quote characters, AC 12's 128 counts, AC 14's `question + '?'` formula and AC 17's z-index pin REWRITTEN per §21 (sanctioned), all other pass-6 pins green | **PASS** | S: ChatEmptyState.svelte `.empty-inner` :111–117 (gap `--nt-space-4`, max-width 480px), `.empty-caption` :121–130 (14px/400/1.6/`--text-secondary`/centered/`pre-line`) and `<BleakMascot size={96} idle />` :78 — the §17.4 geometry/typography bytes unchanged; +page.svelte `{#key activeChatId ?? 'none'}` :559 wrapping `{#if emptyStateVisible}` :560 and `emptyStateVisible` :235–244 (`pendingUser === null && turns.length === 0` + the knownEmpty gates) — byte-identical semantics. T: the geometry/typography pins (the §15.1-seam describe, the 96px mascot pins :754–757), the module-seam describe :1592 (`emptyStateCopy.ts` + `questions.ts` as the ONLY copy sources, neither fetches/persists/POSTs), the knownEmpty-gate describes, the optimistic-flight describes — all green in the full run; the four sanctioned rewrites (AC 11 quotes → `"`+WJ, AC 12 counts → 48, AC 14 payload → verbatim, AC 17 z-index → 2) are exactly the §21 items above |
| 15 | §13–§19 pins unaffected: no `nt.*` key changes (§21.6), no dependency changes, no backend/API calls added or altered (the question send uses the exact existing `send`/`createFirst` flows) | **PASS** | T (full run): i18n.test.ts (the parity test — 0 new / 0 re-valued / 0 removed keys; §21.6) + the full `nt.*` suites green. G: the landing diff `git show --stat b743d3a` touches NO dictionary file and NO `packages/` file; the send path (`+page.svelte` `send`/`createFirst`) carries zero new API calls — the live-wiring tests POST to the SAME `/api/agents/{id}/chats[/{id}]` endpoints |

---

## 3. The ROOT-CAUSE statement re-verified + the test-vs-live divergence

The §21.0 root-cause record, re-verified 1:1 against the LANDED code
(every file:line checked in this sweep):

> In the live stacking the transcript pane painted AND hit-tested ABOVE
> the empty-state overlay: `.transcript`
> (Transcript.svelte, `position: relative; z-index: 1`, `flex: 1` = the
> full region) is a sibling of `.empty-overlay`
> (ChatEmptyState.svelte, pass-6 `z-index: 0`) inside the
> non-stacking-context wrapper (`.transcript-area`, `position: relative`,
> z-index auto), and since a positioned element captures pointer events
> over its entire box regardless of background transparency, every real
> user click in the empty state landed on `.transcript`/`.scroller` and
> never reached the `pointer-events: auto` question button.

The landed fix repairs exactly that mechanism (S, this sweep):

- `.empty-overlay` z-index **0 → 2** (ChatEmptyState.svelte :104) — the
  overlay now paints and hit-tests ABOVE the transcript (2 > 1, asserted
  numerically, §2 item 1); it keeps `position: absolute; inset: 0;
  pointer-events: none; display: grid; place-items: center` unchanged.
- `.transcript-area` gains **`isolation: isolate`** (+page.svelte :701) —
  the wrapper is now a real stacking context, so the raised overlay
  z-index can never escape the transcript region and paint above
  page-level chrome (header, composer, thinking indicator) under future
  edits.
- Safety (the §21.1 argument, re-checked in the source): the overlay
  mounts ONLY while `emptyStateVisible` (:235–244 — `turns.length === 0
  && pendingUser === null`) so it is unmounted the moment any turn
  (persisted or optimistic) exists — it can never cover a turn; it has
  no background and is pointer-events-none everywhere but the button —
  the raise changes no visuals.
- The transcript ordering itself is UNTOUCHED (Transcript.svelte absent
  from the landing diff) — the pass-5/pass-2 z-index 1 stays, only the
  overlay's relative order changed.

**The test-vs-live divergence (recorded per §21.0, the pass-6 lesson):**
the pass-6 CI was green while the device was dead because
`fireEvent.click(button)` dispatches the event DIRECTLY on the target
(`element.dispatchEvent(new MouseEvent('click', {bubbles: true}))`) —
`dispatchEvent` does NOT consult the browser's hit-testing (it invokes
listeners on the target chain regardless of `pointer-events`, `z-index`,
stacking order or what is painted at the coordinates; those properties
belong to the HIT TESTER, the machinery that turns a real pointer
position into an event target). So the pass-6 test proved the HANDLER
CHAIN (click → onask → send → POST) while a real device click — resolved
by hit-testing, topmost box first — was captured by `.transcript`
(z-index 1) before the losing overlay (z-index 0) was ever considered.
Both observations were "true" in their own model. The pass-7 test upgrade
(below) closes the model gap.

**The pass-7 test upgrade (the §21.4.1 requirement, verified landed):**
every interactive pin for this surface now combines (a) a dispatch-level
behavioral test AND (b) the native `HTMLElement.click()` live-wiring test
(:1468–1514) plus (c) the source-level stacking pins asserted
numerically (:720–751) that make the real hit-test resolve to the button.

**The elementFromPoint limitation (recorded per §21.1/§21.4.2):**
happy-dom's `document.elementFromPoint` was PROBED at implementation
time and ALWAYS returns null (the happy-dom Document.js source: "Always
returns null since Happy DOM does not render elements") — hit-testing
cannot be simulated in this environment. The opportunistic
`elementFromPoint(center) === button` pin of §21.1 was therefore NOT
added; instead the test comment records the probe result
(notext-sessions-page.test.ts :705–715) and the NUMERIC source pins
(z-index 2 > z-index 1 read from both style blocks + the
`isolation: isolate` pin) are the machine-checkable guarantee. The live
hit-test truth is the pre-event manual smoke (§5).

---

## 4. §20.4 acceptance notes — each addressed

- **The send path reuses the NORMAL message-send flow (input disabled
  check, optimistic rendering, "thinking…" state):** PASS — `onask`
  routes into the page's byte-untouched `send` (the `busy`/disabled gate
  :330, `createFirst` :331–333 when no session, otherwise
  `postChatMessage` + the optimistic `pendingUser` bubble :349–350, the
  thinking indicator `{#if busy}` :575–579); the live-wiring test pins
  the composer stays empty and the overlay unmounts on send (§2 item 3).
- **Verify the caption wrapping at NARROW PHONE WIDTHS so the quote
  never sits alone at a line end:** PASS structurally + the manual smoke
  — the guarantee is the U+2060 word-joiner glue at the exact seam
  (intro ends `"` + WJ in BOTH locales, machine-asserted; the markup has
  no whitespace interpolation between `{intro}` and the button, so the
  quote + first word render as ONE unbreakable unit that wraps to the
  next line as a whole); happy-dom computes no real line breaks, so the
  ~320px live verification is the documented manual smoke (§5, BOTH
  locales, the longest entries RU #21 / EN #21).
- **Verify in BOTH UI languages:** PASS — AC 11 (EN) + AC 11 (RU) render
  tests green (the RU caption equals the module's full-string rendering
  character-for-character, :1451–1466); the CAPTION_RU template is the
  owner's wording verbatim; the glue is identical in both locales; the
  locale re-pick effect and the non-RU→EN fallback stay pinned.
- **No backend/API changes:** PASS — the landing diff touches zero
  `packages/` files and zero dictionaries; the question send POSTs to
  the exact existing `send`/`createFirst` endpoints; the i18n parity
  test stays green (0 new / 0 re-valued / 0 removed `nt.*` keys, §21.6).

**Deviations / notes (recorded, all sanctioned — no product-code changes
in this sweep):**

- **D1 — the v47 deviation is RESOLVED by pass 7 (not superseded):
  the question payload formula.** v47 flagged that the pass-6 component
  appended `?` (`onask(question + '?')`) against the then-literal §20.3
  markup pin. Pass 7 re-worded the template so the QUESTIONS carry their
  own trailing `?` and the template appends NONE — the landed handler is
  `onclick={() => onask(question)}` with the payload the question
  VERBATIM (the button's accessible name is the question text, ending
  with its own `?`). The §21.2a reconciliation is exactly the fix v47
  asked the next design pass to word; no residual deviation.
- **D2 — the `elementFromPoint` pin is NOT present (sanctioned):** the
  §21.1 "opportunistic" pin was conditional on the probe passing; the
  probe established happy-dom always returns null, so the numeric source
  pins + the recorded probe comment stand as the machine guarantee
  (§3 above). This is the §21.4.2 "recorded as unsupported" branch, not
  a silent omission.
- **N1 — the svelte-ignore `state_referenced_locally` on the question
  pick carries over** (ChatEmptyState.svelte :62): the one-pick-per-mount
  mechanism deliberately captures the locale/override at INIT; no NEW
  warnings — svelte-check stays at the pre-existing 10 warnings
  (JoinFlow + TokenGate), none added by pass 7.
- **N2 — the 128-count assertions superseded (sanctioned):** the v47
  checklist's 128-count item (§20.6 AC 12) is REWRITTEN to 48 by task
  212 per §21.3 ("every 128-count assertion … all sanctioned rewrites");
  the sweep verifies the 48-pins, not the 128-pins.

---

## 5. Pre-event manual smoke (the §20.4/§21.4.3 item)

The live geometric/interaction truths behind items 1, 2, 5, 8 are the
established happy-dom limitation (no media queries, no computed layout,
no real line-break computation, `elementFromPoint` always null — §3).
The merged tests pin the structural/source truths; the LIVE verification
remains the pre-event manual smoke, now extended by pass 7:

- **The 320px quote-glue smoke (NEW, §21.4.3(iv)):** at a ~320px-wide
  phone viewport, in BOTH locales, using the longest entries
  (RU #21 «С кем обсудить карьеру в продакт-менеджменте?» and EN #21
  "Who can I discuss a product management career with?") — the opening
  quote must NEVER sit alone at a line end; the quote+first-word pair
  moves to the next line TOGETHER (the U+2060 glue), while the rest of
  the question keeps wrapping normally inside the button.
- The carried live-truth items from v45–v47 (the click actually reaches
  the button on device — now expected green after the z-order fix; the
  caption with a clickable accent question at phone + desktop; the
  agents page / token icon row surfaces) stay in the pre-event manual
  smoke checklist.

The smoke is recorded here and in the design (§21.4), not automated.

---

## 6. Docs landing (this commit)

- `docs/Concept.md` — the owner's §20 pass-7 text committed EXACTLY as
  written (uncommitted in the checkout): §12.x (the pass-7 decision-log
  entry), §20.1 (the click bug), §20.2 (the caption wrapping + double
  quotes), §20.3 (the 48-question verbatim list), §20.4 (the acceptance
  notes).
- `docs/DESIGN.md` — the design §21 pass-7 amendment committed EXACTLY
  as written: the §14.4.2.3/§17.4/§20.3/§20.6 supersession pointers,
  §21.0 (the root-cause verification record incl. the divergence),
  §21.1–§21.3 (the fix sets + the 48-question table), §21.4 (the test
  strategy), §21.5 (the 15 acceptance items), §21.6 (the i18n delta),
  §21.7 (the summary + slicing).
- `docs/verification-v48.md` — this file.

No other doc or code edits; the product code and the test suite are
byte-identical to `dev` tip `b743d3a` on this branch.
