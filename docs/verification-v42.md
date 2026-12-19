# bleak-web — UI14 verification sweep (UI14-05, verification-only)

Worker instance `c073365f` · 2026-12-05 · branch
`sub/c073365f-ui14-05-verify-sweep` (created from
`feat/c073365f-ui14-05-verify-sweep`, which the process branched from `dev`
tip `8bff3c3`). This sweep closes the **UI14 round** (Concept §14 + DESIGN §14
amendment, 2026-12-05): it re-verifies all four §14 areas against the landed
dev state and the DESIGN §14.8 numbered criteria 1:1, addresses every §14.5
acceptance note, verifies the two owner-report §14.4 fixes and the
Sessions-button verdict, and records the round's CI line. **No product code
and no test files** — one-shot source reads, greps and gate runs are recorded
here, per the verification-only constraint of task card 191.

Method legend: **S** = source inspection / landed-code read in this sweep,
**T** = merged automated test (file — title, green in the sweep's full run),
**G** = one-shot grep/source check recorded here (not committed as a test
file). No R (spot-run) items: the gates below cover execution.

Landing commits of the verified scope (dev log, all squashed into `dev` by
the process):

| Round task | Landing commit | Worker (hash) |
| --- | --- | --- |
| UI14-01 agents detail cleanup (`feat/5d6c844f-ui14-01-agents-cleanup`) | `30a9b86` | `5d6c844f` |
| UI14-02 token unmask (`feat/26e8378d-ui14-02-token-unmask`) | `ae107c1` | `26e8378d` |
| UI14-03 shell drawer (`feat/33fd6af2-ui14-03-shell-drawer`) | `d15b495` | `33fd6af2` |
| UI14-04 sessions greeting (`feat/3b37dcf2-ui14-04-sessions-greeting`) | `8bff3c3` | `3b37dcf2` |

Docs landing in THIS task's commit: the owner's **Concept.md §14** text and
the design's **DESIGN.md §14 pass-2 amendment (§14.0–§14.8)** — both existed
uncommitted in the checkout and are committed **exactly as written** —
together with this file and the ONE-EDIT **ARCHITECTURE.md §7**
storage-inventory amendment (add `notext.sidebar`, retire
`notext.onboarded.*`).

---

## 1. Gate record (TZ §8.8 discipline)

| Check | Result | Source |
| --- | --- | --- |
| `make test` (full suite, this branch) | **green — 2001 tests / 96 files**: api-client 2 files / **75 tests** + web **94 files / 1926 tests** | this session |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make build` (this branch) | **green — 0 errors** (vite build + svelte-check clean of errors; the pre-existing `state_referenced_locally` warnings in `JoinFlow.svelte` remain, unrelated to UI14) | this session |
| i18n parity (2 new / 7 removed, both dictionaries, §14.5) | **green** — `tests/i18n.test.ts` in the full run | T |
| Storage inventory (4-key family + retired onboarding flag) | **green** — `tests/notext-storage-inventory.test.ts` + `tests/sweep.test.ts` writer-set pin | T |

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §14.8 criteria 1–20 (Concept §14.1–14.4 + §14.5)

**Verdict: 20/20 PASS.** Three non-AC notes are recorded in §3 (none fails a
numbered criterion).

### §14.1 Agents detail page (`/harness/agents`) — ACs 1–3

Evidence base: `agents/IdentityCard.svelte`,
`agents/PortabilityPanel.svelte`, `routes/harness/agents/+page.svelte`;
tests `notext-agents-page.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | The identity card renders NO "Address mode" row — the meta list is Username (+copy) · Status · Created only; `nt.agents.identity.url_mode` absent from both dictionaries; no `chip-urlmode` render anywhere; the edit form still has only Agent name + Bio | **PASS** | S: `IdentityCard.svelte` — the `<dl class="meta">` renders exactly three rows (slug chip + CopyButton, StatusChip, created date); no `url_mode` reference remains in the component (grep clean, both the field and the `chip-urlmode` class); the edit form (lines 165–196) holds only the name input + bio textarea. G: `nt.agents.identity.url_mode`, `UrlModeChoice` and `chip-urlmode` are gone from the whole tree; no "Address mode"/«Режим адреса» copy remains (one historical code comment in the register route only — prose, not a key). T: notext-agents-page pins the sweep |
| 2 | The no-agent card renders ONLY the "You don't have an agent yet…" note + the Register link — no export icon, no import icon, no file input | **PASS** | S: `agents/+page.svelte` no-agent branch (lines 400–404) renders `.no-agent` = the `nt.agents.no_agent` note + the `register-link` anchor — nothing else; the `PortabilityPanel` instance exists ONLY inside `PersonaFiles`' actions snippet in the with-agent branch (line 445), and the `owned={false}` no-agent usage is gone entirely (no import icon button, no hidden file input in that state). T: notext-agents-page pins the no-agent branch |
| 3 | For an existing agent the export/import icon buttons still render in the persona panel header with tooltips; export downloads the pinned bundle; import is blocked-if-owned exactly as §13.1(f) | **PASS** | S: `PortabilityPanel` stays in the persona header via the `PersonaFiles` actions snippet (`owned` / `exportable={agent !== null}` props; `title`+`aria-label` = `nt.agents.portability.export/import`; both disable during either operation); the import blocked-owned path and the bundle sequence are unchanged (runImport carries the MODE url_mode override, page line 304). T: notext-agents-page + notext-bundle keep the §13.1(f) contracts green in the full run |

### §14.2 Global layout — margins + the collapsible drawer — ACs 4–8

Evidence base: `routes/harness/+layout.svelte`,
`shell/HarnessSidebar.svelte`, `notext/sidebar.ts`, the three content
routes' CSS; tests `notext-shell.test.ts` (the §14.2 describes),
`notext-storage-inventory.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 4 | ≥768px: the Agents/Settings/Register content columns carry 64px left AND right + 32px top/bottom (`--nt-space-8`/`--nt-space-6`); 16px all round below 768px; content never touches the pane's right edge | **PASS** | S: all three routes (+ the `/harness/token` deep-link riding the settings column) share `.page { padding: var(--nt-space-4) }` → `@media (min-width: 768px) { padding: var(--nt-space-6) var(--nt-space-8) }` (32/64 — right = left, symmetric, so no flush-right content); the §13.3.2 `page-title` 32px gap stays on top. The chat view keeps its own internal padding scheme (test-pinned). T: notext-shell "§14.2.1 margins" |
| 5 | Desktop: the panel's top arrow slides it closed; the open toggle appears at the main screen's top-left and slides it open; both §13.0-pattern icon buttons with `title` + `aria-label`, visible focus, Enter/Space; focus moves to the panel on open and returns on close; Esc closes when focus is inside; the closed panel is inert | **PASS** | S: `HarnessSidebar` — `<aside id="nt-sidebar" inert={!open}>` + the 40px `.panel-head` row hosting `#nt-sidebar-close` (left-arrow 16px SVG, `title`/`aria-label` = `nt.shell.drawer.close`, `aria-controls`/`aria-expanded`); the layout renders the absolute `.pane-toggle` at `top/left: --nt-space-3` ONLY while closed (`aria-controls="nt-sidebar"`, `aria-expanded="false"`, 28px ghost); `openDrawer()` → `tick()` → focuses the close button; `closeDrawer()` → focuses the open toggle; Esc closes only when focus is inside the panel on desktop (and from anywhere on mobile). T: notext-shell — the drawer describe (start-open, close/open a11y + focus moves, Esc-in-panel, Esc-elsewhere negative, inert flip, geometry pins) |
| 6 | Desktop open/closed persists across reloads via `localStorage["notext.sidebar"]` (default open); the slide is ~200ms and instant under `prefers-reduced-motion` | **PASS** | S: `sidebar.ts` is the single writer of `notext.sidebar` (`readSidebarPref`/`writeSidebarPref`, silent-failure custody); the layout inits `sidebarOpen = isDesktop() && readSidebarPref() !== 'closed'` (default open) and writes on every toggle — desktop only; the sidebar CSS carries `margin-left 200ms ease-out` (desktop) with `visibility` delayed 200ms, and `@media (prefers-reduced-motion: reduce) { transition: none }` declared last. T: notext-shell — persist-closed / persist-open / default-open + the slide-geometry source pin |
| 7 | <768px: no 64px icon rail; the drawer opens over a scrim (scrim click, Esc and the arrow all close; focus trapped while open); always starts closed; full nav with labels + sessions list | **PASS** | S: the mobile media query turns the same panel into `position: fixed; left/top/bottom: 0; width: min(280px, 84vw); transform: translateX(-100%)` → `0` open, z-index 40 over the `.scrim` (fixed inset-0 rgba(0,0,0,.5), z-index 30, `display: none` ≥768px); the layout's `sidebarOpen` init ignores the stored pref on mobile and mobile never writes it; scrim click → `closeDrawer()`; Esc closes from anywhere on mobile; `trapTab` cycles focusables inside the panel; the panel renders nav items WITH labels + divider + sessions list + close button at both breakpoints. T: notext-shell — the mobile describe (starts-closed + ignored pref, geometry pin, full content, scrim click, focus trap, no-reflow pin) |
| 8 | <768px: the user avatar + log-out icons sit at the BOTTOM of the panel, centered relative to the PANEL; logout and avatar→Settings work as before; `UserDock` renders nowhere and its 96px clearance paddings are gone; the desktop user chip is unchanged | **PASS** | S: `HarnessSidebar`'s `.bottom` hosts the desktop `UserChip` (`.chip-slot`, hidden <768px) AND the mobile `.user-block` (`display: grid; justify-items: center` — centered on the panel's width; logout icon button above the avatar button, both 36px, `title`/`aria-label` reusing `nt.shell.user.logout` / `nt.shell.nav.settings`, instant `onlogout`/`onsettings`); `shell/UserDock.svelte` does not exist (glob clean) and the layout no longer renders it; no 96px dock-clearance padding remains in any harness route. T: notext-shell — the dissolved-dock describe + the mobile user-block describes (structure, same logout flow, avatar→Settings) |

### §14.3 Copy-token screen — no in-view masking — ACs 9–11

Evidence base: `register/TokenReveal.svelte`, `notext/reveal.ts`; tests
`notext-reveal.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 9 | After the first copy the token stays fully visible, selectable and screen-reader-readable; the Copy button reads "Copied" (green check) and stays ENABLED (re-copy allowed); no masked dots render while mounted; the "Copied once" button no longer exists and `nt.reveal.copied_once` is absent from both dictionaries | **PASS** | S: `reveal.ts` — the machine's states are `revealed` → `copied-flash` (~1.2s) → the RESTING `copied`; there is NO `mask()` and NO masked state (grep clean; `MASKED_TOKEN_TEXT` has no consumer); `copy()` always re-copies while the form is open; `TokenReveal` renders `machine.tokenValue()` unconditionally in a `user-select: text` span, and the post-copy CTA is an ENABLED button (green check + "Copied" label) — no disabled state, no masked template. G: `nt.reveal.copied_once` absent from en.ts + ru.ts (only the retirement comment remains) and from all consumers. T: notext-reveal — "§12.r override" describes (re-copy, no in-view masking, key-removal pin) |
| 10 | The copy icon / green checkmark sits on the SAME LINE as the token (inline row, right end, vertically centered); the field is capped at 280px and the token wraps inside it; the whole field remains click-to-copy with the §7 focus ring | **PASS** | S: `.token-field` = the click-to-copy `<button>` with `display: inline-flex; align-items: center; gap: --nt-space-2; max-width: 280px` (full width <480px); the token span is `flex: 1 1 auto; overflow-wrap: anywhere` (12.5px mono) and the 16px icon is the row's last flex item (copy glyph at rest → `.check` green `--success-text` after the first successful copy, persisting while open); the 40px bottom padding + the absolute bottom-corner check are gone; `:focus-visible` = 2px `--accent-blue` + `--nt-focus-ring`. T: notext-reveal — "§14.3.4 inline row", "§14.3.5 280px cap", the glyph→check swap |
| 11 | The token becomes unviewable only by leaving the reveal; a refresh mid-reveal never re-shows it; the localStorage auto-save at issuance is unchanged; the copy-once test suite is rewritten (no in-view masking assertions) | **PASS** | S: the token lives only in the machine instance's memory; `onDestroy → machine.destroy()` (the "Go to chat" CTA, any route change, the caller's view swap) cancels the pending flash and nulls the token — no view ever renders it again; a fresh mount constructs from the once-only API response (a refresh cannot re-show); the register/import/renew flows still `saveAgentToken` BEFORE any copy. T: notext-reveal — "LEAVING the form (destroy())…", the memory-only pin, the auto-save-BEFORE-copy flow tests; the old masking/timing assertions are replaced (file grep: no masked-state assertions remain) |

### §14.4 Sessions (`/harness`) — the greeting, the backdrop, the first message — ACs 12–17

Evidence base: `routes/harness/+page.svelte`,
`sessions/Transcript.svelte`, `sessions/ChatEmptyState.svelte`,
`notext/greeting.ts`, `notext/chatState.ts`; tests
`notext-sessions-page.test.ts`, `notext-greeting.test.ts`, `notext-shell.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 12 | EVERY new/empty session — including the very first — renders the greeting as its first message through the regular agent-turn path; never POSTed or persisted; disappears when the first persisted turn arrives | **PASS** | S: `visibleTurns` prepends `{ kind: 'agent', id: 'local-greeting', content: greeting }` whenever `greetingVisible` — which is true with NO active session (the dissolved state-B view) and whenever the active session's history is empty (`turns.length === 0` and `transcriptStatus === 'ready'` or `knownEmpty.has(activeChatId)`) — so it flows through the SAME `Transcript → MessageTurn kind="agent"` path as every agent reply; no code path POSTs the greeting (`agentGreeting` has exactly one consumer — the page's `greeting` derived); the refetch fills `turns` and `greetingVisible` goes false (the greeting leaves the thread the moment server truth arrives). T: notext-sessions-page — the greeting describes (renders through MessageTurn, first-session, never-POSTed/not-persisted pin) |
| 13 | The greeting text comes from ONE module (`lib/notext/greeting.ts`) whose only consumer is the transcript merge; the EN/RU copy matches §14.4.1 verbatim; replacing the constants' source would not touch the rendering path | **PASS** | S: `greeting.ts` exports `GREETING_EN`/`GREETING_RU`/`agentGreeting(name, locale)` (the `{name}` interpolation seam) with the §14.4.1 copy verbatim (char-checked against the design text, incl. the RU «Сессии» quoting); the module is deliberately outside the `nt.*` table and performs NO fetch. T: notext-greeting — the verbatim-copy, folded-chips-content and seam describes |
| 14 | The pass-1 onboarding is gone: `nt.chat.onboard.*` keys absent; `notext.onboarded.<agentId>` never written; chips render nowhere; the state-B welcome screen (64px logo + `nt.harness.welcome`) is gone — with an agent and no sessions the normal dialog view renders with the greeting, and Enter creates the session via the unchanged create-first API sequence | **PASS** | S: `lib/notext/onboarding.ts` does not exist (glob clean); no `onboard*`/`isOnboarded`/`markOnboarded` reference remains in the tree (grep clean); `stage` has no 'B' — with an agent the normal dialog layout is the only conversation view (state-A keeps only the centered register card); `nt.chat.onboard.*` and `nt.harness.welcome` are absent from both dictionaries (G); the create-first sequence is unchanged (`POST /chats` {title ~48} → `POST /chats/{chat_id}` {message} → refetch → `goto(?chat=…)`). T: notext-sessions-page — "the pass-1 onboarding is GONE" + the create-first describes |
| 15 | The empty-state backdrop (BleakMascot 56px + caption) renders centered BEHIND the conversation whenever the active session has no persisted and no optimistic turns — including a just-created session's loading window — and paints UNDER the greeting/turns; header, chip row and composer are pixel-identical with it present or absent | **PASS** | S: the page's `emptyStateVisible` gate = stage C ∧ no error ∧ `pendingUser === null` ∧ `turns.length === 0` ∧ (no session ∨ ready ∨ `knownEmpty.has(activeChatId)`) — the knownEmpty mechanism (createFirst adds the created id; loadTranscript adds/removes on the fetched emptiness; cleared on agent switch) makes it visible through a just-created session's loading window, INCLUDING on a brand-new session (the owner's report); `ChatEmptyState` renders BEFORE `<Transcript>` inside `.transcript-area` at `z-index: 0` (`position: absolute; inset: 0; pointer-events: none`) under the transcript's `position: relative; z-index: 1` — the greeting and every turn paint above it and nothing reflows (the owner-report fix verified). T: notext-sessions-page — the backdrop describes (visible on a new session, under the transcript, hide-moments, purely-presentational pin) |
| 16 | The FIRST sent message renders immediately as the user bubble in the same place it occupies after the answer — no skeleton ever replaces it during the create/post/refetch flight; "thinking…" sits directly beneath it; on failure the bubble drops and the text stays in the composer | **PASS** | S: `createFirst` sets `pendingUser` BEFORE any API call and re-pins `pendingChatId = created.chat_id` so the bubble rides the `goto()`; the skeleton gate (`Transcript` renders the skeleton only when `loading && turns.length === 0 && !knownEmpty`, and the page passes `transcriptKnownEmpty`) keeps the turn list (greeting + pending bubble) rendering through the whole create→post→refetch flight — no skeleton swap, no layout jump (the single dialog view is the same view throughout); the ThinkingIndicator stays directly beneath the transcript while `busy`; a failed post clears the driver while the textarea keeps the text (the retry path is untouched). T: notext-sessions-page — the §14.4.3 first-message describes (bubble from the first frame, no skeleton swap, failure path) |
| 17 | Pressing the sidebar "Sessions" item never creates a session — it navigates to `/harness` and auto-selects the newest existing session | **PASS** | S: `nt.shell.nav.sessions` is a plain `<a href="/harness">` in `HarnessSidebar` (no click handler beyond the mobile drawer close); `createChatSession` has exactly ONE caller in the tree — the page's `createFirst` (line 411, composer Enter with no active session); pressing Sessions navigates and the page's auto-select effect picks the newest chat via `replaceState`. T: notext-shell — "§14.4.4: pressing the 'Sessions' item NEVER creates a session" |

### §14.5 acceptance notes (pass 2)

| Note | Result | Evidence |
| --- | --- | --- |
| Icon buttons need tooltips and remain keyboard-accessible (incl. the drawer pair) | **PASS** | S+T: the drawer open toggle and the panel close arrow are real `<button>`s with native `title` + matching `aria-label` (`nt.shell.drawer.open/close`), `aria-controls`/`aria-expanded`, Enter/Space native, `:focus-visible` = 2px `--accent-blue` + `--nt-focus-ring`; the mobile user block's logout/avatar pair carries the reused labels; T: notext-shell pins all of it (incl. the a11y-attribute describes and the key spot-check with the verbatim owner copy) |
| Mobile behavior must be verified at phone viewport | **PASS** | S+T: the mobile structure is pinned by the notext-shell mobile describes (drawer always starts closed, geometry `min(280px, 84vw)`/z-40/scrim z-30, focus trap, the panel user block centered on the panel, no dock residue, no-reflow pin) + the §14.2.1 16px mobile margins. This sweep's verification is source+DOM-contract based — no device screenshot was taken (same discipline as v41) |
| The empty-state content must be purely presentational (no layout impact, including the greeting) | **PASS** | S+T: absolute `inset: 0; pointer-events: none` backdrop at z-index 0 under the transcript — layering only; T: notext-sessions-page pins that nothing shifts (header/chips/composer pixel-identical; the greeting paints above) |
| No backend/API changes | **PASS** | G: the sweep touched no endpoint surface — `createChatSession`/`postChatMessage`/`getChat` usage is unchanged (single create-first caller; the §14.4 greeting performs NO fetch); no new dependency in package manifests; the build lockfiles are untouched |

### Cross-cutting ACs 18–20

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 18 | All §14.5 key changes (2 new / 7 removed) in BOTH dictionaries in one commit, parity green, greeting module exempted | **PASS** | G: `nt.shell.drawer.open` "Open panel"/«Открыть панель» + `nt.shell.drawer.close` "Close panel"/«Закрыть панель» present in en.ts AND ru.ts; the seven removed keys (`nt.agents.identity.url_mode`, `nt.reveal.copied_once`, `nt.chat.onboard.greeting`, `nt.chat.onboard.chip.1/2/3`, `nt.harness.welcome`) absent from both dictionaries and from every consumer; `tests/i18n.test.ts` green in the full run; `GREETING_EN`/`GREETING_RU` carry the RU at once (notext-greeting pins it) |
| 19 | Mobile verified at a phone viewport per §14.6 | **PASS** | The notext-shell mobile describes (AC 7/8 above) + the 16px margins — source+DOM contracts, same discipline note as §14.5 |
| 20 | No API endpoint added/changed/removed; no new dependency; tokens never appear in URLs/logs/console | **PASS** | The §14.5 no-API note above + the unchanged custody rules (the reveal token stays memory-only — notext-reveal pins the no-storage write; the full suite's token-custody tests stay green) |

---

## 3. Notes / deviations (non-AC, recorded — not fixed)

1. **ARCHITECTURE.md §7 is the inventory's single amended place; §6's store
   table was left untouched.** The task card constrains the amendment to ONE
   §7 storage-inventory edit (add `notext.sidebar`, retire
   `notext.onboarded.*`) — done verbatim. §6's state-store table (session /
   agent tokens / active agent) still does not list the sidebar preference;
   that is coherent (the drawer state is a UI preference module,
   `lib/notext/sidebar.ts`, not a state store) and the §7 bullet now names
   the file explicitly. Disclosed for precision, not a defect.
2. **The "Go to chat" CTA remains an anchor styled as the blue filled CTA**
   (`<a class="cta primary">`) — the §13 round's recorded precision note
   (v41 §3 note 2) carries over unchanged; the design styles it as the
   screen's forward navigation action.
3. **The closed-panel clearance selectors are global** (`:global(.dialog
   .header)` / `:global(.dialog .chips)` from the layout, applied only while
   `sidebar-closed`) — an intentional consequence of the layout owning the
   closed-state class while the header/chip row live in the page subtree;
   test-pinned (notext-shell "the closed-panel clearance is pinned"). Not a
   deviation — recorded so the next editor of the chat header knows the
   class contract.

No FAIL items found. Concept.md/DESIGN.md were committed exactly as written —
no coherence edits were needed (disclosed: none applied).

---

## 4. Sweep disposition

- Product code: untouched (verification-only constraint honored).
- Tests: none added, none modified — the full suite was re-run as-is.
- Docs landed in this task's commit: `docs/Concept.md` (owner §14 batch, as
  found uncommitted), `docs/DESIGN.md` (the §14 pass-2 amendment, as found
  uncommitted), `docs/verification-v42.md` (this file),
  `docs/ARCHITECTURE.md` (the ONE §7 storage-inventory amendment).
- Result: **UI14 round verified 20/20 PASS, gates green** — handed over for
  the process's single pre-merge CI round.
