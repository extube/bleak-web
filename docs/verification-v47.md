# bleak-web — UI19 verification sweep v47 (UI19-04, verification-only)

Worker instance `826ff192` · 2026-12-06 · branch
`sub/826ff192-ui19-04-verify-sweep` (created from
`feat/826ff192-ui19-04-verify-sweep`, which the process branched from `dev`
tip `5b7bc84`). This sweep closes the **UI19 §19 pass-6 round**
(Concept §19 owner polish round + DESIGN §20 amendment): it verifies the
three §19 areas 1:1 against the landed dev state and the **22 §20.6
acceptance items** (tester-verifiable), re-checks the regression guards
(pass-5 scroll fixes, pass-4 items, the §14.4.3/§15.4 first-message
optimistic render, the §17.3/§18.3/§20.2 token pins), records the round's
CI line, and lands the round's docs. **No product code and no test files
touched** — one-shot source reads, greps and gate runs are recorded here,
per the verification-only constraint of task card 211.

Method legend (as v45/v46): **S** = source inspection / landed-code read,
**T** = merged automated test (file — title, green in the sweep's full
run), **G** = one-shot grep/diff check recorded here (not committed as a
test file).

Lineage (the three pass-6 landings, squash-landed into `dev` on top of the
UI18-02 tip `850b005`):

| Task | Worker | Landing commit | Scope |
| --- | --- | --- | --- |
| 208 | `42d28062` | `e3d67d2` | §19.1/§20.1 — the Network block deleted: `NetworkPanel.svelte` (389 lines), `TaskRow.svelte` (150), `TaskTranscript.svelte` (153) deleted; the page's import / `networkListTasks` / `networkGetTask` / `<NetworkPanel …/>` render / header-comment sentence removed; the 19 `nt.agents.network.*` keys removed from BOTH dictionaries; `a2aView.ts` header comment re-pointed (retained-library note); the agents-page tests rewritten with the negative pins; the sweep's Network-boundary describe + the `BACKEND_LINK_SURFACES` list drop |
| 209 | `ad48d175` | `0841767` | §19.2/§20.2 — TokenPanel: the `.token-head` row (title left, the two §13.0-pattern 28px ghost icon buttons right — Export first, §18.2b up-tray glyph + its down-tray mirror, title + aria-label from the surviving `nt.settings.token.export/import` keys), the lifecycle row reduced to Restore · Revoke; the §18.3 behavior pins re-asserted in `tests/notext-settings.test.ts` |
| 210 | `6e1a9d1d` | `5b7bc84` | §19.3/§20.3 — `emptyStateCopy.ts` re-shaped (owner-verbatim `{question}` templates, `{name}` retired, `emptyStateCaption(question, locale)` + `emptyStateCaptionParts(locale)`), NEW `lib/notext/questions.ts` (128 EN + 128 RU pairs, injectable-rng `randomQuestion`), ChatEmptyState rewritten (the inline question `<button>`, one pick per mount, locale re-pick effect), the page wiring (`emptyParts` derived, `{#key activeChatId ?? 'none'}`, `onask={(q) => void send(q)}`); the §20.6 C-criteria test pins |

The design pass `1d306e20` produced DESIGN §20 against the live tip
`850b005`; tasks 208–210 implemented it; this sweep re-verified the landed
state against the same §20.6 items (details §2).

Docs landing in THIS task's commit: the owner's **Concept.md §19** text
(the pass-6 round, §19.1–§19.4, incl. the §12.w decision-log entry) and
the design's **DESIGN.md §20 amendment (§20.0–§20.7, incl. the §17.4 →
§20.3 and §18.3(e) → §20.2 supersession pointers)** — both existed
uncommitted in the checkout and are committed **exactly as written**
(owner-authored / design-authored text; no rewrite) — together with this
file. No other doc edits.

---

## 1. Gate record (TZ §8.8 discipline)

Full sweep on this branch: `make lint && make test && make build`.

| Check | Result | Source |
| --- | --- | --- |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make test` (full suite, this branch) | **green — 2185 tests / 98 files**: api-client 2 files / **75 tests** + web **98 files / 2110 tests** | this session |
| `make build` (this branch) | **green — 0 errors** (api-client `tsc --noEmit` clean; svelte-check **0 errors / 10 warnings** — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, unchanged from the v46 baseline, unrelated to §19; vite server+client builds 0 errors, adapter-static wrote `build`) | this session |
| No new dependency / no API change sweep (§20.6 D) | **green** — `git diff 850b005..5b7bc84 -- packages` is EMPTY and `git diff 850b005..5b7bc84 -- apps/web/package.json packages/api-client/package.json package.json` is EMPTY (no dependency additions, no package edit of any kind — the `packages/api-client` A2A surface and its tests are untouched, §20.6 AC 4) | G |
| Test count delta vs the last full CI (75 + 2110 = 2185 / 98 files, the task-210 CI) | **identical** — this sweep adds no tests | this session |

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §20.6 acceptance criteria 1–22

**Verdict: 22/22 PASS** (items 1, 6, 8–10, 15–17 PASS as source/structural
pins per the established happy-dom limitation — the live geometric truths
are the pre-event manual smoke, §4). No FAIL items. §3 records the
sanctioned deviations and notes found.

Evidence base: `apps/web/src/lib/components/notext/agents/*` (the agents
directory now carries exactly AgentSelector, IdentityCard, PersonaFiles,
PromptPreviewModal, FileRow, FileEditor, DangerZone, PortabilityPanel —
NO NetworkPanel/TaskRow/TaskTranscript),
`apps/web/src/lib/notext/a2aView.ts`, `questions.ts`, `emptyStateCopy.ts`,
`tokenFiles.ts`, `agentTokens.ts`,
`apps/web/src/lib/components/notext/settings/TokenPanel.svelte`,
`SettingsView.svelte`,
`apps/web/src/lib/components/notext/sessions/ChatEmptyState.svelte`,
`apps/web/src/routes/harness/agents/+page.svelte`,
`apps/web/src/routes/harness/+page.svelte`; tests `sweep.test.ts`,
`notext-agents-page.test.ts`, `notext-a2a-view.test.ts`,
`notext-settings.test.ts`, `notext-token-deeplink.test.ts`,
`notext-questions.test.ts`, `notext-empty-state-copy.test.ts`,
`notext-sessions-page.test.ts`, `i18n.test.ts`, plus the regression suites
of §20.6 D — all green in the sweep's full run.

### A — Network block removal (§20.1, items 1–5)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | The with-agent page renders NO "Network" block; `nt.agents.network` and `tasks/list` appear NOWHERE in `apps/web/src`; the panel order is selector → identity → persona files → danger zone | **PASS** | S: the agents directory listing carries no Network/Task components (G: glob); `routes/harness/agents/+page.svelte` renders `<AgentSelector → <IdentityCard → <PersonaFiles → <DangerZone` with no network slot. T: sweep.test.ts "the network i18n family and the tasks/list transport tokens appear NOWHERE in src (§20.6 AC 1)" green (ALL_SOURCE sweep for `nt\.agents\.network` / `tasks\/list` + both dictionaries) + notext-agents-page "the with-agent page renders NO Network section: no network copy, no panel between persona files and the danger zone" green (queryByText pins + the rendered-order index pin). My own G grep over src: 0 matches for `nt\.agents\.network`, `NetworkPanel`, `TaskTranscript`, `tasks/list`, `a2aListTasks`, `a2aGetTask`, `a2aSendMessage` |
| 2 | NetworkPanel/TaskRow/TaskTranscript do not exist; the agents-page test has no NetworkPanel describe and a negative pin instead | **PASS** | S: all three files absent from `src/lib/components/notext/agents/`. T: sweep.test.ts "the three Network components do not exist and nothing references them (no dead imports)" green (existsSync pins + an ALL_SOURCE reference sweep); notext-agents-page "page — network deleted (Concept §19.1, DESIGN §20.1 — negative pin)" describe green with its three tests (render negative + transport negative + the 19-key absence) |
| 3 | `a2aView.ts` still exists and `tests/notext-a2a-view.test.ts` is green; a sweep pins ZERO files under `src` importing it | **PASS** | S: the module is present with its full pinned surface, its header comment carrying the retained-library note (§19.1/§20.1). T: sweep.test.ts "lib/notext/a2aView.ts is retained as tested pure library code with ZERO UI importers (the §18.2 bundle.ts pattern)" green (the six export-shape pins make the sweep non-vacuous + the ALL_SOURCE importer sweep = `[]`); notext-a2a-view.test.ts green in the full run |
| 4 | `packages/api-client` untouched: the four A2A methods and `tests/notext-client.test.ts` unchanged and green | **PASS** | G: `git diff 850b005..5b7bc84 -- packages` EMPTY (gate table). T: notext-client.test.ts green (75/75 api-client) |
| 5 | The 19 `nt.agents.network.*` keys are absent from BOTH dictionaries; no other key added/removed/changed | **PASS** | T: notext-agents-page "the 19 nt.agents.network.* keys are absent from BOTH dictionaries (§20.5 — 0 new · 0 re-valued · 19 removed)" green (all 19 keys × en + ru via `not.toHaveProperty`); sweep.test.ts re-sweeps both dictionaries for the family; i18n.test.ts green. G: `git show --stat e3d67d2` — the only i18n files touched are en.ts/ru.ts at −20 lines each (exactly the 19 keys' lines + spacing) |

### B — Token icon buttons (§20.2, items 6–10)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 6 | The title line carries TWO 28px ghost icon buttons top-right — Export (arrow-up-out-of-tray) then Import (arrow-down-into-tray) — title + aria-label from the surviving keys, real `<button>`s with the §7 focus ring | **PASS** | S: TokenPanel.svelte:137–187 — the `.token-head` flex row (`justify-content: space-between`, styles :270–279) wraps the left-aligned `h2` + `.token-icons` (`gap: var(--nt-space-1)`); Export button :145–163 (`title={exportLabel} aria-label={exportLabel}`, the EXACT §18.2b path `M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3`), Import :167–185 (the EXACT mirror `M8 7V14M5 11.5l3 3 3-3M2.5 2.5v3h11v-3`); the `.icon-btn` contract is the PortabilityPanel metrics verbatim (28×28 on a 16×16 `stroke="currentColor" stroke-width="1.3"` SVG, transparent bg, hover bg `--bg-overlay` + text `--text-primary`, radius `--nt-radius-input`, `:focus-visible` = 2px `--accent-blue` outline + `--nt-focus-ring`, :283–309). T: notext-settings "TokenPanel renders the §20.2 head row: the two §13.0 icon buttons (Export then Import) at the title line top-right" green |
| 7 | The lifecycle row renders exactly Restore · Revoke (the old text styles); the text Export/Import buttons are gone from the row | **PASS** | S: TokenPanel `.lifecycle` :209–225 — exactly the `#nt-settings-renew` green confirm button + the danger button, the `.btn`/`.renew`/`.danger` styles byte-preserved (:332–383 incl. the ≤480px column stack :384–389, which does NOT apply to the head). T: notext-settings "TokenPanel renders the lifecycle row as Restore · Revoke ONLY (the text Export/Import buttons are gone)" green (the row holds EXACTLY 2 buttons; the export/import keys survive only as the icons' title/aria-label) |
| 8 | Export icon: downloads the RAW token as a Blob named EXACTLY `a2h_<slug>-<Date.now() ms>.txt`, browser-local, NO network call, no `saving` flip; disabled while `saving` or with no token | **PASS** | S: TokenPanel :151 `disabled={saving || !tokenPresent}`, `onclick={onexport}` (the parent owns custody); SettingsView :190 `anchor.download = tokenFileName(agent.slug)` with tokenFiles.ts:23–25 `a2h_${slug}-${nowMs}.txt` (the §17.3a/§18.3a format verbatim). T: notext-settings "…the icon buttons keep the §18.3 disabled pins and fire the parent handlers" green; the §17.3 filename/valdation suite green in the full run |
| 9 | Import icon: opens the hidden `.txt` picker; trim → `AGENT_TOKEN_RE` — invalid renders `nt.settings.token.import_invalid` via `role="alert"` and writes nothing; valid saves through `saveAgentToken`, bumps `tokenVersion`, shows NO reveal | **PASS** | S: TokenPanel :164–172 (`onclick={() => fileInput?.click()}`, `disabled={saving}`), the hidden input :228–235 (`accept=".txt,text/plain"`, value reset :94), the inline alert :236–238 (`role="alert"`, `importInvalid = onimport(text) === 'invalid'` :96–98); SettingsView :197–206 (readImportedToken → AGENT_TOKEN_RE → saveAgentToken → `tokenVersion += 1`, no reveal). T: notext-settings §18.3b describe green; notext-agent-tokens (the regex + saveAgentToken + masked-display suite) green |
| 10 | The `/harness/token` deep-link focus still lands on the Restore button (once), not on the icon row | **PASS** | S: TokenPanel :119–129 — the focus effect targets `renewBtn` (the `#nt-settings-renew` restore button; `focusedOnce` guard), the header comment pins "the icon row does not take the focus". T: notext-token-deeplink "/harness/token renders Settings … focuses the Renew button (§13.2.2 retarget)" + "…the Renew button is NOT auto-focused" (the settings URL) green |

### C — Empty state caption + questions (§20.3, items 11–18)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 11 | The caption renders the §20.3.1 copy VERBATIM for the active locale, the slot filled by a random question + `?` inside the closing quote — both languages | **PASS** | S: emptyStateCopy.ts:29–33 — CAPTION_EN/CAPTION_RU are the owner templates character-for-character (incl. the `'` around the slot; the `?` belongs to the template and the parts split :46–58). T: notext-empty-state-copy "CAPTION_EN / CAPTION_RU carry the exact DESIGN §20.3.1 copy verbatim" + the no-`\n`/single-slot + zero-dash + `{name}`-gone pins green; notext-sessions-page "§20.6 AC 11 (EN)" + "§20.6 AC 11 (RU)" green (both render verbatim with a question from the locale's list) |
| 12 | `questions.ts` exists with EXACTLY 128 + 128 entries (length assertions), the module test pins `randomQuestion` with an injected rng (always-0 → first; →last), the pinned mapping | **PASS** | S: questions.ts — QUESTIONS_EN :25–154 and QUESTIONS_RU :156–285 (128 each), `randomQuestion(locale, rng = Math.random)` :291–300 = `floor(rng() * questions.length)` (plus a defensive clamp + empty-list throw beyond the pinned formula — see §3 note N3). T: notext-questions "QUESTIONS_EN and QUESTIONS_RU each carry EXACTLY 128 entries" + "rng always 0 → the FIRST question; rng always →0.999… → the LAST question" + the mid-range sample mapping + the non-RU→EN fallback + the default-Math.random + the purity source pins green |
| 13 | A random question is picked PER MOUNT, not per user/session: two mounts with different mock returns render different questions; the pick does NOT change while mounted; switching empty sessions re-mounts (the `#key` pin) and re-rolls | **PASS** | S: ChatEmptyState :49–62 — the pick is captured at INIT (`let question = $state(questionOverride ?? randomQuestion($locale))`), a `$effect` re-picks ONLY when `$locale` changes while mounted; the page keys the backdrop `{#key activeChatId ?? 'none'}` wrapping `{#if emptyStateVisible}` (harness/+page.svelte:557–565). T: notext-sessions-page "§20.6 AC 13: each ChatEmptyState MOUNT picks FRESH (mocked rng) … and the pick does NOT change while the backdrop stays mounted" (the controllable-module-mock describe, :195–211) + "§20.6 AC 13 (the #key pin): the page keys the backdrop instance on the active session" green |
| 14 | Clicking the question sends its FULL rendered text (incl. the trailing `?`) through the normal send flow (create-first / the optimistic `pendingUser` bubble); the composer stays empty; the question is NOT persisted anywhere except as the sent message | **PASS** | S: ChatEmptyState :71–74 — the button text is `{question}?` and `onclick={() => onask(question + '?')}` (the payload EQUALS the rendered text — see §3 deviation D1); the page `onask={(q) => void send(q)}` (:562) → `send` :329–370 (createFirst :331–333 when no session; the `pendingUser` driver :349–350 otherwise; the composer value untouched). T: notext-sessions-page "§20.6 AC 14: clicking the question sends its FULL rendered text INCLUDING the trailing ? through the normal send flow (the POST payload pin); the composer textarea stays empty" + "§20.6 AC 14 (create-first): with NO session active the click runs the SAME createFirst flight a typed message would" green |
| 15 | Clicking OUTSIDE the question does NOT send — the overlay keeps `pointer-events: none` and the button is the only `pointer-events: auto` element | **PASS** | S: ChatEmptyState `.empty-overlay { pointer-events: none }` (:83–90) and `.empty-question { pointer-events: auto }` (:120–131) — the ONLY re-enabled element; the intro/outro text and mascot are plain nodes with no handlers. T: notext-sessions-page "§20.6 AC 15: clicking anywhere OUTSIDE the question … does NOT send a message — the overlay keeps pointer-events:none and the question button is the only pointer-events:auto element" green (the §20.4 pattern, one interactive element in the overlay) |
| 16 | The question is a real `<button>` styled with the ACCENT TOKEN ONLY (`var(--accent-blue)`, source-pinned no raw hex / no other color token), NO `text-decoration` in any state, inline with inherited 14px/1.6 metrics, §7 focus ring, cursor pointer | **PASS** | S: ChatEmptyState :113–135 — `color: var(--accent-blue)` (the §2.1 LINKS token, the ONLY color declaration), `text-decoration: none`, `display: inline`, `font: inherit`, `padding/margin: 0`, `cursor: pointer`, `:focus-visible` = 2px `--accent-blue` outline + `--nt-focus-ring` (no hover style change). T: notext-sessions-page "§20.6 AC 16: the question is a real <button> styled with the ACCENT TOKEN ONLY …" green (source-level style pins, the happy-dom no-computed-layout limitation asserted in the test) |
| 17 | The caption remains purely presentational: the overlay geometry, the 96px mascot and the caption typography byte-unchanged from §17.4; nothing else moves with the backdrop present or absent; the sent question never appears as a synthetic turn | **PASS** | S: `.empty-overlay` (absolute/inset 0/z-index 0/grid place-items center/pointer-events none, :83–90), `.empty-inner` (gap `--nt-space-4`, max-width 480px, :93–99), `.empty-caption` (14px/400/1.6/`--text-secondary`/centered/`pre-line`, :103–112) and `<BleakMascot size={96} idle />` (:67) are the §17.4 bytes with the button added inside the `<p>`; the transcript renders AFTER the backdrop with its own z-index 1 (the page :566–570). T: notext-sessions-page the §15.1-seam re-shape + "the backdrop hides the moment any turn exists — persisted or optimistic" describes green; the optimistic pendingUser suite green (the question renders only through the normal turn flow) |
| 18 | The module seam: the caption lives only in `emptyStateCopy.ts` (`CAPTION_*` templates + `emptyStateCaption(question, locale)` + `emptyStateCaptionParts(locale)`; the `{name}` signature gone) and the questions only in `questions.ts`; replacing either constant source needs NO rendering-path change; neither module fetches, persists or POSTs | **PASS** | S: the page imports ONLY `emptyStateCaptionParts` (+ the component), and the component only `randomQuestion`; emptyStateCopy.ts:19–26 and questions.ts:15–19 pin the seam in their header comments. T: notext-sessions-page "§20.6 AC 18 (the module seam): the caption lives only in emptyStateCopy.ts and the questions only in questions.ts — neither module fetches, persists or POSTs; the rendering path consumes only the pinned signatures" green (incl. the page-source sweep `not.toMatch(/randomQuestion|QUESTIONS_/)`); notext-empty-state-copy "the module is the rendering path's only dependency …" green; notext-questions "the module is PURE — no fetch, no storage access, no POST" green |

### D — Regression guards (items 19–22)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 19 | Pass-5 scroll fixes intact: MessageTurn `.agent .text.md` `width: 100%` + `overflow-wrap: anywhere` on both `.md` containers; the appHeight driver sweep (exactly ONE `--app-height` site) and the `.app-shell:has(> .shell)` height trio stay green | **PASS** | T (full run): notext-sessions-page the §19 pass-5 describe (the width/anywhere pin, the no-masking chain sweep, the per-link chain pin, the structural DOM chain, the long-content fixtures) + app-height.test.ts (12 tests: the single-writer sweep "exactly one file app-wide contains setProperty('--app-height'", the consumers-only sweep, the JoinFlow delegation, the harness mount + the ordered-trio gate pins, the SSR-safety guard, the teardown contract) + keyboard-viewport.test.ts green |
| 20 | Pass-4 items intact: agent-message left-edge alignment, code-block inner scroll, system-command block scroll; the §18.5 header-link override and drawer geometry pins | **PASS** | T (full run): notext-sessions-page the §18.5a–d describes (the mobile avatar drop + gap 0, the desktop avatar + gap, the copy icon, the ToolCallRow byte-preserved mobile scroll/clamp, the pre cap) + notext-shell (the drawer focus trap/scrim/Esc/persistence/UserChip, the title-row clearance) green |
| 21 | First-message optimistic render intact: the pendingUser driver, the skeleton gate and `knownEmpty` untouched; the question button exercises the same flight as a typed message | **PASS** | S: the page's `send` is byte-untouched by 210 except nothing — `onask` routes into the SAME `send` (§2 item 14 evidence); the `emptyStateVisible` gate (:235–247) still keys on `knownEmpty`. T: notext-sessions-page the optimistic-render describes ("the backdrop hides the moment any turn exists — persisted or optimistic", "…while an optimistic pending turn exists", the pendingUser flight pins) green |
| 22 | §17.3/§18.3 token pins intact: the export filename format, the import validation, the no-reveal rule, the `agentTokens` sole-writer custody; §18.2 export-only portability and the bundle.ts sweep stay green | **PASS** | T (full run): notext-agent-tokens + notext-token-files/token-deeplink + notext-settings (the §18.3 filename/validation/no-reveal/custody suite re-asserted through the icon buttons) + notext-storage-inventory (the sole-writer custody sweep) + sweep.test.ts (the §18.2 export-only portability sweep :560–588 + the bundle.ts boundary + the §19.1 Network boundary) green |

---

## 3. §19.4 acceptance notes — each addressed + deviations/notes

**The §19.4 notes (task-card checklist):**

- **A random question is picked per empty-state render (mocked-rng):**
  PASS — the pick is one-per-MOUNT (§20.3's pinned mechanism: "each MOUNT
  is a fresh random pick"); the page keys the backdrop on the active
  session so every empty-state appearance re-mounts and re-rolls; the
  mocked-rng module-mock test proves two mounts with different mock
  returns render different questions and the pick is stable while
  mounted (AC 13, T).
- **Clicking outside does not send:** PASS — the overlay stays
  `pointer-events: none` and the question `<button>` is its sole
  `pointer-events: auto` descendant (AC 15, S+T; the §20.4 pattern).
- **Both languages render:** PASS — AC 11 (EN) + AC 11 (RU) tests green;
  the CAPTION_RU is the owner's wording verbatim; the locale-change
  re-pick effect is pinned in the component and the module fallback
  (non-RU → EN) is tested in both module suites.
- **The caption is purely presentational:** PASS — AC 17 (the overlay
  geometry/mascot/typography byte-unchanged; nothing else moves; no
  synthetic turn; NOT persisted, NOT POSTed).
- **The accent comes from the token, not hardcoded:** PASS — the button's
  only color declaration is `var(--accent-blue)`; the §2 raw-hex sweep
  (sweep.test.ts) stays green app-wide; no other color token and no
  `text-decoration` in any state (AC 16, S+T).
- **The count assertion is exactly 128 per locale:** PASS — the module
  test asserts `QUESTIONS_EN.length === 128` and `QUESTIONS_RU.length ===
  128` (the length is the module contract).
- **No-underline / accent-token assertion:** PASS — AC 16's merged test.
- **No API change:** PASS — the packages diff is empty (gate table); the
  A2A JSON-RPC endpoints keep existing on the node, the pass removed only
  their UI consumer.

**Deviations (recorded, all sanctioned — no product-code changes in this
sweep):**

- **D1 — the question payload is built at the component instead of being
  the raw pick (the task-210 flagged deviation, confirmed in the landed
  code):** DESIGN §20.3 pins the markup as
  `onclick={() => onask(question)}` with "the `?` is part of the button's
  clickable text" — read literally, that would send the question WITHOUT
  the trailing `?`, contradicting the tester-verifiable AC 14 ("the FULL
  rendered text (including the trailing `?`) is what is sent") and the
  §20.3 bullet "the question arrives … INCLUDING the trailing `?`". Task
  210 resolved the conflict in favor of the AC (the tester-verifiable
  criterion wins over the literal onclick pin) and landed
  `onclick={() => onask(question + '?')}` with the button text
  `{question}?` — so the payload EQUALS the full rendered text exactly.
  The merged tests pin the AC side (the POST payload includes the `?`).
  Documented intent, not a behavioral bug: nothing observable differs
  from what §20.6 requires. Recorded here so the next design pass can
  re-word the §20.3 markup pin to `onask(question + '?')`.
- **D2 — the retained a2aView library (the §19.1 exception, per the
  task-208 report):** `lib/notext/a2aView.ts` is RETAINED as tested pure
  library code with zero UI importers (the pass-4 `bundle.ts`
  discipline) — it is NOT dead UI code: it is the view-model layer for
  the public `tasks/list`/`tasks/get` data shape, its header comment now
  carries the retained-library note, a sweep test pins the boundary (no
  file under `src` imports it; `tests/notext-a2a-view.test.ts` green),
  and the `packages/api-client` A2A surface (the owner's §19.1 exception)
  is untouched (empty packages diff, AC 4).
- **N3 — a defensive clamp in `randomQuestion`:** the landed function
  adds `Math.max(0, Math.min(idx, questions.length - 1))` + an
  empty-list throw on top of the pinned `floor(rng() × QUESTIONS.length)`
  mapping — unreachable for any `rng() ∈ [0,1)` (the pinned contract),
  behavior-neutral; the mapping itself is what the module test pins
  (always-0 → first, always-≈1 → last, the mid-range samples).
- **N4 — the question's `state_referenced_locally` svelte-ignore:** the
  component deliberately captures the locale and the override at INIT
  (the §20.3 one-pick-per-mount mechanism) and marks the local reference
  with a targeted `svelte-ignore` comment; svelte-check stays at the
  pre-existing 10 warnings (JoinFlow + TokenGate), none added.

---

## 4. Pre-event manual smoke (carried note, as v45/v46)

The live geometric/interaction truths behind items 1, 6, 8–10, 15–17 are
the established happy-dom limitation (no media queries, no computed
layout, no real pointer-events resolution): the merged tests pin the
structural source/DOM truths and the LIVE verification of the pass-6
surfaces (the agents page without the Network block, the token icon row,
the caption with a clickable accent question at phone + desktop) remains
the pre-event manual smoke item, as documented in the design (§20
preamble) and carried from v45/v46.

---

## 5. Docs landing (this commit)

- `docs/Concept.md` — the owner's §19 pass-6 text committed EXACTLY as
  written (uncommitted in the checkout): §12.w (the decision-log entry),
  §19.1 (Network deleted), §19.2 (Export/Import icons), §19.3 (the
  caption + the 128-question list), §19.4 (acceptance notes).
- `docs/DESIGN.md` — the design §20 pass-6 amendment committed EXACTLY as
  written: the §17.4 → §20.3 and §18.3(e) → §20.2 supersession pointers,
  §20.0–§20.7 (the verification record, the three areas, §20.4's
  cross-cutting pattern, §20.5's i18n delta table, §20.6's 22 acceptance
  items, §20.7's slicing).
- `docs/verification-v47.md` — this file.

No other doc or code edits; the product code and the test suite are
byte-identical to `dev` tip `5b7bc84` on this branch.
