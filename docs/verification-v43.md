# bleak-web — UI15 verification sweep (UI15-02, verification-only)

Worker instance `5f0fe9f6` · 2026-12-05 · branch
`sub/5f0fe9f6-ui15-02-verify-note` (created from
`feat/5f0fe9f6-ui15-02-verify-note`, which the process branched from `dev`
tip `4a68ab0`). This sweep closes the **UI15 §15 follow-up round**
(Concept §15 owner decision, 2026-12-05 + DESIGN §15 amendment): it
re-verifies the §15.4 acceptance items 1:1 against the landed dev state
(the §14.4.1 in-thread greeting retired; the empty-state caption carries
the interaction info) and records the round's CI line. **No product code
and no test files touched** — one-shot source reads, greps and gate runs
are recorded here, per the verification-only constraint of task card 193.

Method legend (as v42): **S** = source inspection / landed-code read,
**T** = merged automated test (file — title, green in the sweep's full
run), **G** = one-shot grep/source check recorded here (not committed as
a test file).

Lineage: the verified scope landed in **task 192 → commit `4a68ab0`**
(merge: squash `feat/b897fc52-ui15-01-greeting-to-caption`), on top of the
UI14 round's tip `6432165`. Both design passes (UI14-05 `c073365f`, UI15
design instance `d3be32d9`) verified against the live tips in sequence.

Docs landing in THIS task's commit: the owner's **Concept.md §15** text
(with the §12.s pointer and the §14.4 supersession note) and the design's
**DESIGN.md §15 amendment (§15.0–§15.5)** — both existed uncommitted in
the checkout and are committed **exactly as written** — together with
this file. No other doc edits.

---

## 1. Gate record (TZ §8.8 discipline)

Full sweep on this branch: `make lint && make test && make build`.

| Check | Result | Source |
| --- | --- | --- |
| `make test` (full suite, this branch) | **green — 2005 tests / 96 files**: api-client 2 files / **75 tests** + web **94 files / 1930 tests** | this session |
| `make lint` (this branch) | **clean** (eslint . — no output; svelte-check 0 errors / 10 warnings, all pre-existing `state_referenced_locally` in `JoinFlow.svelte` + `TokenGate.svelte`, unrelated to §15) | this session |
| `make build` (this branch) | **green — 0 errors** (vite build + svelte-check clean of errors; adapter-static wrote `build`) | this session |
| i18n parity (`nt.chat.empty.caption` removed from BOTH dictionaries, §15.3: 0 new · 1 removed) | **green** — `tests/i18n.test.ts` "the caption copy is NOT an nt.* key" in the full run | T |
| Greeting-retirement sweep (zero matches over every `src` file) | **green** — `tests/notext-sessions-page.test.ts` "the retirement is dead-code-free" | T |

Test count delta vs the task 192 baseline (75 + 1930 = 2005 / 94 web
files): **identical** — the pass-2 greeting tests were rewritten, not
added; this sweep adds no tests.

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §15.4 acceptance criteria 1–8

**Verdict: 8/8 PASS.** Deviations found: none (§3 records two non-failing
notes).

Evidence base: `lib/notext/emptyStateCopy.ts`,
`routes/harness/+page.svelte`,
`lib/components/notext/sessions/ChatEmptyState.svelte`,
`lib/components/notext/sessions/Transcript.svelte`,
`lib/i18n/en.ts` / `ru.ts`; tests `notext-empty-state-copy.test.ts`,
`notext-sessions-page.test.ts`, `i18n.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | A session with existing messages renders exactly as before; `local-greeting` / `GREETING_EN` / `GREETING_RU` / `agentGreeting` / `greetingVisible` appear NOWHERE in `src` (sweep test pins zero matches); no transcript with turns contains any synthetic greeting turn | **PASS** | S: full `apps/web/src` sweep — zero matches for all five symbols (the only remaining "greeting" hits are the UNRELATED profile-greeting feature: `lib/components/profile/greeting.ts` validation, `GreetingEditor.svelte`, `profile.greeting.*` keys, the A2A API's `getUserGreeting`/`putUserGreeting` — pre-existing, not the chat greeting). T: notext-sessions-page "the retirement is dead-code-free" (walks every src file against all five patterns) + "a session with EXISTING messages renders exactly as before" (turns render, no `.empty-overlay`, no caption) |
| 2 | A fresh empty session (persisted-empty, or just-created through its loading window) renders ZERO turns; the ONLY onboarding content is the backdrop (mascot + caption) | **PASS** | S: `+page.svelte` `visibleTurns` = exactly `turns` + the `pending-user` optimistic bubble (merge rules unchanged — lines 154–165); the §14.4.1 base-merge is deleted (comment pins lines 147–152). T: notext-sessions-page "a fresh empty session renders ZERO turns" (role="log" carries zero `.turn`, caption + `.empty-overlay` present, no chips/buttons) |
| 3 | Backdrop mechanics unchanged from §14.4.2/task 190: `position: absolute; inset: 0; pointer-events: none; z-index: 0`, centered; visible whenever the active session is known-empty (incl. the just-created loading window via `knownEmpty`); hidden the moment any persisted or optimistic turn exists; header/composer/turns pixel-identical | **PASS** | S: `ChatEmptyState.svelte` `.empty-overlay` = absolute / inset 0 / z-index 0 / grid place-items center / pointer-events none (unchanged); `+page.svelte` `emptyStateVisible` gate (lines 229–238) = stage C · agent present · no transcript error · `pendingUser === null` · `turns.length === 0` · (no active chat ∨ ready ∨ `knownEmpty.has(chat)`) — untouched from task 190; rendered BEFORE `Transcript` inside `.transcript-area` (under-transcript z-order intact). T: notext-sessions-page §14.4.2 describes + the §15 describes in the full run |
| 4 | The caption renders the §15.2 copy VERBATIM for the active locale with `{name}` replaced, as three centered lines (14px, `--text-secondary`, line-height 1.6, `pre-line`), ~16px below the 56px mascot, inside the pointer-events-none overlay; readable by screen readers (not aria-hidden) | **PASS** | S: `emptyStateCopy.ts` CAPTION_EN/CAPTION_RU byte-compare verbatim to the DESIGN §15.2 strings (three `\n` lines, mid-dot example line, one `{name}`); `ChatEmptyState.svelte` — BleakMascot `size={56} idle`, caption `<p class="empty-caption">` real text (no aria-hidden); `.empty-caption` = 14px / weight 400 / line-height 1.6 / `var(--text-secondary)` / `text-align: center` / `white-space: pre-line` / `margin: 0`; `.empty-inner` gap `var(--nt-space-4)` (16px). T: notext-sessions-page "caption renders VERBATIM with {name} interpolated" + the typography source pins (font-size/weight/line-height/color/pre-line/gap); notext-empty-state-copy pins the constants verbatim |
| 5 | The caption copy lives in ONE module (`lib/notext/emptyStateCopy.ts` — `CAPTION_EN`/`CAPTION_RU`/`emptyStateCaption`) whose only consumer is the backdrop's `caption` prop; replacing the constants' source requires NO rendering-path change | **PASS** | S: the module exports exactly `CAPTION_EN`/`CAPTION_RU`/`EmptyStateLocale`/`emptyStateCaption` ({name} interpolation kept); the page computes `caption={emptyStateCaption(agentName, $locale)}` (line 551) — the module's ONLY consumer; `ChatEmptyState` has the required `caption: string` prop and no `translate` call for the caption. T: notext-sessions-page "the caption copy lives in ONE module" (source-pins the prop + the page call-site + no `empty.caption` in the component); notext-empty-state-copy pins the module surface |
| 6 | The first sent message (state-B create flow included) still renders immediately as the top-right user bubble — no skeleton ever replaces it; "thinking…" beneath it; on failure the bubble drops and the retry path keeps the text in the composer | **PASS** | S: `pendingUser`/`pendingChatId` driver + the skeleton gate (`loading && turns.length === 0 && !knownEmpty` — Transcript.svelte line 44) and `knownEmpty` mechanism untouched; `visibleTurns` merges the pending bubble with the same rules. T: notext-sessions-page §14.4.3 describes (optimistic render, create-flight, failure → retry keeps composer text) green in the full run |
| 7 | The retirement is dead-code-free: `lib/notext/greeting.ts` no longer exists; `tests/notext-greeting.test.ts` becomes the `emptyStateCopy` module test; the §14.4.1 describe block in `notext-sessions-page.test.ts` rewritten to §15 behavior | **PASS** | S: file read of `src/lib/notext/greeting.ts` throws (glob: no such file); `emptyStateCopy.ts` header comment rewritten to §15.1–15.2/§15.3 with the parity-test exemption carried over. T: `tests/notext-empty-state-copy.test.ts` (constants + `{name}` interpolation + locale selection, replacing `notext-greeting.test.ts` — file-for-file rename); notext-sessions-page's rewritten §15 describe (empty session → zero turns + backdrop + caption; non-empty → no greeting; caption NOT POSTed, `notext.onboarded.*` never written) |
| 8 | `nt.chat.empty.caption` absent from BOTH dictionaries; no other key added/removed/changed; no API endpoint added/changed/removed; no new dependency | **PASS** | G: `grep "'nt.chat.empty.caption':" src/lib/i18n` — zero matches in `en.ts` / `ru.ts` (only the dated removal comments remain); `package.json` workspaces unchanged this round. T: `tests/i18n.test.ts` parity (both dictionaries, 0 new · 1 removed) green in the full run; the §15 describes pin no POST and no API call from the caption path |

---

## 3. Notes (non-failing)

1. **`nt.chat.empty.caption` was RENAMED-file, not re-valued** — the
   caption key removal landed with the module rename in task 192's single
   squash commit (`4a68ab0`), exactly as §15.3 pinned (one commit, parity
   green). The old `tests/notext-greeting.test.ts` filename became
   `tests/notext-empty-state-copy.test.ts` — §15.4 item 7's "becomes the
   emptyStateCopy module test" is satisfied by the rename; test count
   unchanged (module describe covers the same contract surface).
2. **`Transcript.svelte` comment wording only** — the §14.4.1-era comment
   references aged out to §15 wording (line 24); no logic change, per the
   §15.5 file list item 4.
