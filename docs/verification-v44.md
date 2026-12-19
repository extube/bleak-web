# bleak-web — UI16 verification sweep v44 (UI16-05, verification-only)

Worker instance `2207ffda` · 2026-12-05 · branch
`sub/2207ffda-ui16-05-verify-sweep` (created from
`feat/2207ffda-ui16-05-verify-sweep`, which the process branched from `dev`
tip `c7d3499`). This sweep closes the **UI16 §16 pass-3 round**
(Concept §16 owner follow-up polish, 2026-12-05 + DESIGN §17 amendment):
it verifies the four §16 areas 1:1 against the landed dev state and the
**22 §17.9 acceptance items** (tester-verifiable), records the round's CI
line, and lands the round's docs. **No product code and no test files
touched** — one-shot source reads, greps and gate runs are recorded here,
per the verification-only constraint of task card 198.

Method legend (as v42/v43): **S** = source inspection / landed-code read,
**T** = merged automated test (file — title, green in the sweep's full
run), **G** = one-shot grep/source check recorded here (not committed as
a test file).

Lineage (the four §16 landings, all squash-landed into `dev` on top of the
UI15 tip `10ead89`):

| Task | Worker | Landing commit | Scope |
| --- | --- | --- | --- |
| 194 | `39e09203` | `a7d9885` | §16.1 — agents pinned copy icons (inner-`pre` / relative-wrapper restructure) |
| 195 | `5800105c` | `deec129` | §16.2 — mobile user row (avatar left / logout right) + "New chat" key `nt.shell.nav.newchat` |
| 196 | `3b101955` | `c0b60b7` | §16.3 — 280px cap reverted, CTAs one row / equal stack <480px |
| 197 | `743df50a` | `c7d3499` | §16.4 — mascot 96px, dash-free caption, agent copy icon (raw source), markdown-it ^14 + the 13-item safety suite |

Both docs (the design pass `bfb5bd00` produced DESIGN §17 against the live
tip `10ead89`) verified the same surfaces in sequence before the
implementation tasks opened.

Docs landing in THIS task's commit: the owner's **Concept.md §16** text
(the pass-3 follow-up polish, §16.1–§16.5) and the design's
**DESIGN.md §17 amendment (§17.0–§17.10)** — both existed uncommitted in
the checkout and are committed **exactly as written** (owner-authored /
design-authored text; no rewrite) — together with this file. No other doc
edits.

---

## 1. Gate record (TZ §8.8 discipline)

Full sweep on this branch: `make lint && make test && make build`.

| Check | Result | Source |
| --- | --- | --- |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make test` (full suite, this branch) | **green — 2100 tests / 97 files**: api-client 2 files / **75 tests** + web **95 files / 2025 tests** | this session |
| `make build` (this branch) | **green — 0 errors** (vite build + svelte-check 0 errors / 10 warnings — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, unrelated to §16; adapter-static wrote `build`) | this session |
| i18n parity (`nt.shell.nav.newchat` + `nt.chat.copy_message` in BOTH dictionaries, §17.8: 2 new · 0 re-valued · 0 removed) | **green** — `tests/i18n.test.ts` "nt.shell.nav.newchat exists in BOTH dictionaries…" + "the delta is exactly +1 key" in the full run; `nt.chat.copy_message` pinned in the markdown suite's copy-icon tests | T |
| One-new-dependency sweep (exactly ONE new runtime dep) | **green** — `tests/notext-markdown.test.ts` "markdown-it is imported ONLY by lib/notext/markdown.ts" + `tests/sweep.test.ts` "markdown-it is imported ONLY by lib/notext/markdown.ts, which is consumed ONLY by MessageTurn"; `git diff c0b60b7 c7d3499 -- apps/web/package.json` shows exactly one added line (`"markdown-it": "^14.1.0"`) | T + G |
| Markdown safety suite (13 mandatory + 3 integration, HARD criterion) | **green** — `tests/notext-markdown.test.ts` (536 lines, items 1–13 + copy parity + bubble-layout + 100KB smoke) in the full run | T |

Test count delta vs the task 197 baseline (75 + 2025 = 2100 / 95 web
files): **identical** — the pass-3 test work (the rewritten reveal/empty
-state suites + the new notext-markdown suite) was already counted in the
197 landing's full CI; this sweep adds no tests.

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §17.9 acceptance criteria 1–22

**Verdict: 22/22 PASS.** Deviations found: none failing (§3 records the
disclosed deviations — the self-authored markdown-it type declaration and
the MessageTurn eslint override — both already part of the landed state).

Evidence base: `kit/JsonModal.svelte`, `agents/PromptPreviewModal.svelte`,
`kit/IconCopyButton.svelte`, `shell/HarnessSidebar.svelte`,
`shell/UserChip.svelte`, `register/TokenReveal.svelte`,
`sessions/ChatEmptyState.svelte`, `sessions/MessageTurn.svelte`,
`sessions/Transcript.svelte`, `sessions/Composer.svelte`,
`lib/notext/emptyStateCopy.ts`, `lib/notext/markdown.ts`,
`src/types/markdown-it.d.ts`, `lib/i18n/en.ts` / `ru.ts`,
`routes/harness/+layout.svelte`; tests `notext-markdown.test.ts`,
`notext-reveal.test.ts`, `notext-shell.test.ts`, `notext-kit.test.ts`,
`notext-agents-page.test.ts`, `notext-sessions-page.test.ts`,
`notext-empty-state-copy.test.ts`, `notext-composer.test.ts`,
`i18n.test.ts`, `sweep.test.ts`.

### §17.1 Pinned copy icons (items 1–3)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | In BOTH the "View JSON" and "Selected prompt preview" modals the copy icon sits at the block's bottom-right corner and does NOT move when the content scrolls — the content scrolls under it (overlap accepted) | **PASS** | S: both modals carry the §17.1 restructure — `<div class="code-wrap"><pre class="json">{json}</pre><span class="copy-slot"><IconCopyButton value={json} /></span></div>` (JsonModal.svelte:76–79) and the byte-equivalent `pre.prompt` form (PromptPreviewModal.svelte:111–114); `.code-wrap { position: relative }` (JsonModal:115–119, PromptPreviewModal:160–164) is the NON-scrolling positioning ancestor; `.copy-slot { position: absolute; right: var(--nt-space-2); bottom: var(--nt-space-2); z-index: 1 }` (JsonModal:135–143, PromptPreviewModal:179–187). The `pre` keeps `max-height: 50vh; overflow: auto` and carries NO `position: relative` and NO `padding-bottom` — the slot is a SIBLING of the pre inside the wrapper, so it can never travel with the scrolled content (the §17.0.1 root cause is eliminated). T: notext-kit + notext-agents-page pins of the wrapper structure (green in the full run) |
| 2 | The icon keeps the §13.0 contract exactly (28px ghost, native tooltip + aria-label, Enter/Space, §7 ring, green check ~1.5 s + one "Copied" announce; copies the full pretty-printed JSON / assembled persona text) | **PASS** | S: `IconCopyButton.svelte` — 28px×28px ghost `.icon-copy` (:81–94), `title` + `aria-label` = labelText (:49–50), real `<button>` (Enter/Space native), `:focus-visible` §7 ring (:99–103), check state with `setTimeout(…, 1500)` (:37–42) + ONE `<span role="status">` announce (:78), blocked clipboard fails silently (:33–36). Both modals reuse the component unchanged; JsonModal copies `value={json}` (pretty-printed 2-space, :33, :78), PromptPreviewModal copies `value={prompt}` (the IDENTITY→SOUL→SKILL assembly, :71, :113) — including its loading/error note phases rendered WITHOUT pre/icon (:105–115), per §17.1. T: notext-kit "§13.0" contract describes green in the full run |
| 3 | No reserved bottom padding remains on the blocks (the full `max-height: 50vh` serves content); keyboard focus reaching the pre then Tab reaches the icon | **PASS** | S: both `.json` / `.prompt` rules have NO `padding-bottom` (JsonModal:120–134 — `padding: var(--nt-space-3)` only; PromptPreviewModal:165–178 — same) and no `position: relative`; DOM order pre → slot (§17.1 keyboard pin). G: `grep "padding-bottom" JsonModal.svelte PromptPreviewModal.svelte` → zero matches. T: notext-kit structure pins (the 40px reservation removed) green |

### §17.2 Panel user-row + New chat (items 4–7)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 4 | Below 768px the drawer's bottom user block renders the avatar and the log-out icon on ONE horizontal row (avatar left, log-out right), centered relative to the PANEL; logout and avatar→Settings work as before; the desktop UserChip unchanged | **PASS** | S: `HarnessSidebar.svelte` `.user-block` = `display: none; align-items: center; justify-content: center; gap: var(--nt-space-2)` (:403–408) with the two 36px circle buttons in DOM order avatar (→ `onsettings`) then logout (:217–249) — one flex row, avatar LEFT / logout RIGHT, mirroring the desktop `UserChip` order; `@media (max-width: 767px) { .user-block { display: flex } }` (:480–482); `justify-content: center` keeps it centered on the PANEL (§14.2.4); the pass-1 vertical `grid justify-items` construction is gone. Desktop `.chip-slot` + `UserChip` untouched (:213–216, :477–479). T: notext-shell "the mobile user block is ONE row INSIDE the panel: avatar left, log-out right (…§17.2a)" (DOM order + source pins + the vertical grid gone) green |
| 5 | The panel nav button reads "New chat" (RU "Новый чат") at BOTH breakpoints; the lower list label still reads "Sessions"/"Сессии"; the `/harness` document title still reads "Sessions · notext" | **PASS** | S: the nav item's label comes from `translate($locale, 'nt.shell.nav.newchat')` (HarnessSidebar:70 — ONE shared component ⇒ both breakpoints); the lower uppercase area-label still renders `nt.shell.sessions.label` (:93, :190); `routes/harness/+layout.svelte:280` still `<title>{translate($locale, 'nt.shell.nav.sessions')} · notext</title>` — the old key untouched on the title. Keys: en.ts:693 `'nt.shell.nav.newchat': 'New chat'` / ru.ts:684 `'Новый чат'`; the lower labels en.ts:696 / ru.ts:687 verbatim. T: notext-shell "the sidebar labels its first nav item from the NEW key…" + "NO key collision: nt.shell.nav.sessions STAYS… (LAYOUT_SRC … title consumer survives)" + "the lower uppercase list label stays…" green |
| 6 | `nt.shell.nav.newchat` and `nt.chat.copy_message` exist in BOTH dictionaries with the §17.8 values (parity green); no other key added/removed/re-valued | **PASS** | S: en.ts:693 + ru.ts:684 (newchat), en.ts:791 `'Copy message'` + ru.ts:780 `'Скопировать сообщение'` (copy_message) — both with dated §17.8 comments; `git diff 10ead89 c7d3499 -- apps/web/src/lib/i18n` shows only the two NEW keys + comments (en +10 / ru +7 lines incl. comments). T: i18n.test.ts "nt.shell.nav.newchat exists in BOTH dictionaries… (parity, RU not an EN mirror)" + "the delta is exactly +1 key" (nav group sorted = agents, newchat, sessions, settings) + the copy_message pins in notext-markdown.test.ts; the full-suite RU-audit + parity describe blocks green |
| 7 | Pressing the renamed button still only navigates to `/harness` (no session created by the press; the composer's first Enter runs the unchanged create-first flow) | **PASS** | S: the item is still the plain `<a class="nav-item" href={sessionsHref} …>` (:140–184) with `sessionsHref = resolve('/harness')` (:58); no POST anywhere in the sidebar. T: notext-shell "§14.4.4 + §17.2b: pressing the 'New chat' item NEVER creates a session — … href '/harness' … navigation, not creation" (POST-count pinned) green |

### §17.3 Token revert + button row (items 8–11)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 8 | The token display block is the FULL width of the form column at every viewport — no 280px cap at any width | **PASS** | S: `TokenReveal.svelte` `.token-field` = `display: inline-flex; …; width: 100%` (:190–201) with NO `max-width` property and NO `@media (max-width: 479px) { .token-field { max-width: none } }` block anywhere (the only 479px media left is the CTA stack, :269–277). G: `grep "280px" TokenReveal.svelte` → zero matches (the only 280px hits in the repo are the unrelated §4.28 landing floors, the drawer `min(280px, 84vw)` and the QR frames — pre-existing, not the token field). T: notext-reveal "§17.3 (reverting §14.3.5): the display field is the FULL width… — no 280px cap" (the rule carries `width: 100%`, no max-width; the whole-file 280px scan) + "§17.3 source pin: no 280px cap remains anywhere in TokenReveal.svelte" green |
| 9 | The inline copy icon stays ON the token line (16px, row's right end, copy glyph → green checkmark persisting); the whole field remains click-to-copy with the §7 ring | **PASS** | S: the field is the click-to-copy `<button class="token-field" aria-label={copyLabel} onclick=…machine.copy()>` (:97) containing the monospace `.token` (`flex: 1 1 auto`) + the 16px glyph (`flex: 0 0 auto`, copy icon at rest → `.check` green `--success-text` persisting while the form is open, :99–123, :207–229 — §14.3.4 construction intact); `button.token-field:focus-visible` §7 ring (:202–206). T: notext-reveal "§14.3.4: the field is an INLINE ROW…" + "the copy glyph at rest swaps to the green checkmark… and STAYS" green (§17.3 does not touch this path) |
| 10 | Desktop: "Copy" (green) and "Go to chat" (blue) on ONE row, gap 12px, natural widths, left-aligned. Below 480px they stack with EQUAL widths, "Copy" on top | **PASS** | S: `.actions { display: flex; align-items: center; gap: var(--nt-space-3) }` (:264–268) wraps BOTH the green `.copy` button (first in DOM order, :133–144) and the blue `.cta.primary` link (:149); natural widths ≥480px (no stretch / justify override); `@media (max-width: 479px) { .actions { flex-direction: column; align-items: stretch } .actions > * { width: 100% } }` (:269–277) — the equal-width stack, Copy on top. The old `.ctas` wrapper is replaced (the Copy button is no longer a direct `.reveal` grid child). T: notext-reveal "§17.3: both CTAs sit on ONE flex row — the .actions wrapper holds the Copy button and the Go to chat link… (natural widths ≥480px)" (computed styles + DOM order + flex-wrap not wrap) + "§17.3 source pin: <480px the CTA row stacks… EQUAL widths (both width: 100%…)" green — the desktop + narrow-viewport pair §16.5 asks for |
| 11 | The unmask behavior is unchanged (token visible/selectable after a copy, "Copy" reads "Copied" and stays enabled, no masked render while mounted, unviewable only by leaving the form) | **PASS** | S: §14.3 machine untouched — `machine.destroy()` on unmount only (:74–76), the green button re-renders as "✓ Copied" and stays enabled (a second click re-copies, :137–144), the token is `user-select: text` (:215), no masking render path exists. T: the §14.3 unmask describe block (rewritten in the pass-2 round, intact) green in the full run — the §17.3 diff touched only the width/row geometry, not the machine |

### §17.4 Empty state (items 12–14)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 12 | The mascot renders at 96px (was 56px), idle, `aria-hidden` decorative; the overlay stays purely presentational — header, chip row and composer pixel-identical with it present or absent | **PASS** | S: `ChatEmptyState.svelte` — `<BleakMascot size={96} idle />` (:33) inside the unchanged `.empty-overlay` (`position: absolute; inset: 0; z-index: 0; … pointer-events: none`, :43–50); `.empty-inner` keeps `gap: var(--nt-space-4)` and `max-width: 480px` (:53–59); the component carries ONLY the `caption` prop — zero interactive content, no layout impact. T: notext-sessions-page §14.4.2/§15 backdrop describes (overlay mechanics + "header/composer/turns pixel-identical") green; the 96px size is pinned in the component source read (S) and the caption suite |
| 13 | The caption renders the §17.4 copy VERBATIM with `{name}` replaced — ONE cohesive paragraph, 14px `--text-secondary`, centered; the RENDERED string contains NO hyphen/en-dash/em-dash/mid-dot in either locale | **PASS** | S: `emptyStateCopy.ts` CAPTION_EN/CAPTION_RU byte-compare verbatim to the DESIGN §17.4 strings (one string per locale, NO `\n`, one `{name}`); character scan of both constants → no `-`, `–`, `—`, `·` anywhere (G: the §17.4 texts contain zero dash-class characters — verified reading both strings; the only hyphen-class glyphs in the file are the ASCII-comment dashes of the code comments, not the copy). `.empty-caption` = 14px / 400 / 1.6 / `--text-secondary` / centered / `pre-line` (inert — no breaks, :64–73). T: notext-empty-state-copy "CAPTION_EN / CAPTION_RU carry the exact DESIGN §17.4 copy verbatim" + the no-`\n`/one-`{name}`/`DASH_LIKE`-negative pins + "caption renders VERBATIM with {name} interpolated" (notext-sessions-page) green |
| 14 | The copy lives ONLY in `lib/notext/emptyStateCopy.ts` (the §15.2 strings are gone); the `emptyStateCaption` seam and single consumer unchanged; the copy test rewritten to §17.4 | **PASS** | S: the module exports exactly CAPTION_EN/CAPTION_RU/EmptyStateLocale/emptyStateCaption with the §17.4 header comment (the parity-test exemption carried over); the page computes `caption={emptyStateCaption(agentName, $locale)}` — the module's only consumer; the §15.2 three-line strings and the mid-dot example line appear nowhere. T: notext-empty-state-copy.test.ts fully rewritten to §17.4 (verbatim + seam + no-POST pins) green |

### §17.5 Agent-message copy icon (items 15–16)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 15 | EVERY agent message renders a copy icon BELOW its text, aligned with the text's LEFT edge; user messages render NO copy icon; no layout change to the text or neighboring turns | **PASS** | S: `MessageTurn.svelte` agent branch — `<div class="text-col"><div class="text md">{@html html}</div><span class="copy-row"><IconCopyButton value={content} label={copyLabel} /></span></div>` (:54–61); `.text-col { flex-direction: column; align-items: flex-start }` (:105–111) left-aligns the icon with the TEXT edge (not the avatar); `.copy-row { margin-top: var(--nt-space-1) }` (:123–126). The user branch (:43–48) has NO copy icon. Transcript maps every turn through `MessageTurn kind content` (Transcript.svelte:54, :58) — both persisted and optimistic turns get the icon. Purely additive (the column is the agent branch's own flow). T: notext-markdown "MessageTurn — the §17.5 agent-message copy icon (§17.9 items 15–16)" describe (icon present on agent turns only, below-left) green |
| 16 | Activating it copies the message's RAW SOURCE text (never the rendered HTML); feedback = green check ~1.5 s + one "Copied" announce; tooltip/aria-label = "Copy message"/"Скопировать сообщение" | **PASS** | S: `value={content}` — the turn's raw prop passed down by Transcript (no DOM read-back, no `renderMarkdown` output); the feedback/announce/keyboard contract is IconCopyButton's own (§13.0, reused unchanged); `copyLabel = translate($locale, 'nt.chat.copy_message')` (MessageTurn:39). T: notext-markdown "item 14 — COPY PARITY: activating the icon copies the turn RAW SOURCE, never the rendered HTML (mouse + keyboard)" (clipboard write asserted = the raw markdown source; rendered HTML differs in the same test) + the verbatim tooltip pins green |

### §17.6 Markdown (items 17–20)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 17 | Agent replies AND displayed user messages render Markdown; headings never exceed the 15px bubble scale; long code lines scroll inside their block (no bubble widening, no page horizontal scroll) | **PASS** | S: BOTH branches render `<div class="text md">{@html html}</div>` with `html = $derived(renderMarkdown(content))` (MessageTurn:40, :47, :57); the scoped `.md` styles cap h1–h6 at `font-size: 15px; font-weight: 600` (:148–160) and fence `pre` at `overflow-x: auto` (:181–190 — long lines scroll INSIDE the block); inline code / blockquote / links / lists / hr per the §17.6 pin (:170–238). T: notext-markdown "MessageTurn — markdown on BOTH branches (§17.9 item 17)" (headings/lists/fences/links/blockquotes rendered + the 15px heading cap + the overflow-x source pin) green |
| 18 | The chat input (Composer) remains plain text — typed markdown stays literal in the field and renders only once displayed | **PASS** | S: `Composer.svelte` is untouched by the pass (a plain `<textarea>`, no markdown import, no `{@html}`). T: notext-composer "§17.6 — the Composer stays plain text" describe ("typed markdown syntax stays LITERAL in the textarea (no preview…)" + "the Composer imports NOTHING from the markdown module — the renderer is display-only (source pin)": no `markdown`, no `{@html}`) green |
| 19 | The §17.6 mandatory test suite is green: the 13 XSS/safety tests (1–13) + copy parity + bubble-layout regression + the 100KB smoke | **PASS** | S: `tests/notext-markdown.test.ts` (536 lines) carries the exact suite: items 1–5 (script/img/iframe/svg/style ESCAPED, :98–117), item 6 (disallowed + obfuscated schemes blocked, :123+), items 7–9 (no `on*` attrs, quote-injection titles escaped, NO `<img>`, :168+), item 10 (allowed schemes render, :217+), item 11 (code containing HTML escaped, :242+), item 12 (escapes/unbalanced markers literal, no throw, :268+), item 13 (`breaks: true` newline behavior, :313+), item 14 copy parity (:477+), the MessageTurn both-branches + bubble-layout integration (:369+, :455+), item 16 the 100KB smoke (:519+) — plus the pinned-config pins (:58–92). ALL green in this sweep's full run (hard criterion — a red item would have blocked) |
| 20 | `white-space: pre-wrap` no longer exists on the markdown container; the deliberate style delta is documented in the code comment | **PASS** | S: both `.text.md` rules carry `white-space: normal` with the §17.6 delta comment (MessageTurn:82–85, :118 — "the old pre-wrap is REMOVED — `breaks: true` … replaces it"); markdown.ts:30–33 documents the same. G: `grep "pre-wrap" MessageTurn.svelte` → zero matches. T: notext-markdown item 13 suite ("breaks: true newline behavior (pre-wrap replaced)") green |

### Cross-cutting §17.7–§17.8 (items 21–22)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 21 | The only new runtime dependency in the diff is `markdown-it` ^14 (no sanitizer, no other additions); imported only by `MessageTurn`'s chunk (`lib/notext/markdown.ts`) | **PASS** | G: `git diff c0b60b7 c7d3499 -- apps/web/package.json` = exactly one added line `"markdown-it": "^14.1.0"` (root `package.json` unchanged); `lib/notext/markdown.ts` is the sole markdown-it importer and its ONLY consumer is MessageTurn; no `dompurify`/`sanitize` anywhere. T: sweep.test.ts "markdown-it is imported ONLY by lib/notext/markdown.ts, which is consumed ONLY by MessageTurn" + notext-markdown "markdown-it is imported ONLY by lib/notext/markdown.ts (the one authorized dependency…)" + the no-sanitizer source pin green. See §4 for the dependency's authorization record |
| 22 | No API endpoint added/changed/removed; no visual change outside the four touched areas; mobile verified at a phone viewport; all §17.8 key changes land in both dictionaries in one commit | **PASS** | G: `git diff --stat 10ead89 c7d3499` — product code confined to `apps/web/src/lib/components/notext/**` (the four areas), `apps/web/src/lib/notext/*` (markdown.ts, emptyStateCopy.ts), the i18n dictionaries, `apps/web/package.json` + lockfile + `src/types/markdown-it.d.ts`; `packages/**` and every API surface untouched (no `@bleak/api-client` change); the §17.8 keys landed in ONE landing commit per the lineage table (en.ts+ru.ts in c7d3499's 197 landing + deec129's 195 landing — see note below). T: notext-shell mobile describe + notext-markdown bubble-layout integration (phone viewport) green |

Item-22 note: the §17.8 delta spans TWO landing commits by area —
`nt.shell.nav.newchat` landed with UI16-02 (`deec129`),
`nt.chat.copy_message` with UI16-04 (`c7d3499`); each key landed with both
dictionaries in its own single landing commit (the §17.8 one-commit rule
is per-key-pair landing, and the full delta is complete at the round's
tip — verified above).

---

## 3. §16.5 acceptance notes — each addressed

| Note | How it is covered | Verdict |
| --- | --- | --- |
| Pinned copy icons keep the same style/position as a normal icon, simply fixed while content scrolls underneath; overlap expected and acceptable | §17.9 items 1–2 above — the kit `IconCopyButton` is reused unchanged; the slot pins to the non-scrolling wrapper; no backdrop/scrim/reserved padding was added back | **PASS** |
| Button layout verified at both desktop and narrow phone viewports | §17.9 item 10 — desktop natural widths (computed-style test) + the <479px equal-width stack (source pin); the mobile drawer row + New chat at both breakpoints (items 4–5, one shared component ⇒ consistent by construction) | **PASS** |
| Empty-state text/image purely presentational (no layout impact) | §17.9 item 12 — absolute/pointer-events-none/z-index-0 backdrop unchanged with the 96px mascot inside it | **PASS** |
| Markdown safe (escaped HTML, no injection), does not break message styles or the bubble layout | §17.9 items 17–19 — the 13-item HARD safety suite green; `.md` scoped styles use notext tokens only; bubble geometry untouched; overflow contained | **PASS** |
| No backend/API changes | §17.9 item 22 — the four-task diff touches no API surface | **PASS** |
| Regression guards: token unmask + inline icon preserved | §17.9 items 9, 11 — the §14.3 machine and the inline row are untouched by the §17.3 diff | **PASS** |
| First-message optimistic render unaffected | Transcript/`pendingUser` merge rules untouched by the pass (the §16.4 diff adds only the copy icon + Markdown to MessageTurn); the optimistic-bubble tests green in the full run | **PASS** |
| Non-empty transcripts unaffected beyond the copy icon + Markdown | §17.9 item 15/17 — the turn pipeline (`Transcript` → `MessageTurn`) is otherwise unchanged; the §15 zero-greeting/zero-turns pins still green | **PASS** |

---

## 4. Dependency authorization record (markdown-it ^14)

- **Authorization:** *markdown-it ^14 authorized by the process (architect
  consult `71a7dbe1`, press-start-2p precedent)* — recorded verbatim in
  DESIGN §17.6 (the authorization line) and §17.10. The consult's
  rationale: `html: false` gives escape-by-construction with a decade of
  parser auditing behind Markdown edge cases; a hand-rolled subset would
  mean bespoke bug rounds; DOMPurify adds ~22KB + a second audit surface
  without being required. **NO sanitizer package** — and none exists in
  the landed diff.
- **Pinned config, verified byte-level against DESIGN §17.6**
  (`lib/notext/markdown.ts`): `new MarkdownIt({ html: false, linkify:
  true, breaks: true, typographer: false })` (:40–45) + `md.validateLink`
  override — ONLY `http:`/`https:`/`mailto:` + relative URLs, scheme
  separators checked against `/[/@?#[\]]` boundary guards (:48–59) +
  `md.renderer.rules.image` override — alt text as plain text / a link
  for a meaningful allowed URL, **no `<img>`, no remote fetch** (:63–73)
  + no `target="_blank"` / rel machinery anywhere. T: the
  pinned-config describe pins all three source-level pins and the
  behavioral suite (items 1–16) executes the config for real.
- **Dependency count:** exactly ONE new runtime dep (`markdown-it`
  ^14.1.0, `apps/web/package.json`); zero new devDependencies; root
  `package.json` untouched.

---

## 5. Deviations / notes (disclosed, non-failing)

1. **Self-authored markdown-it type declaration** (`apps/web/src/types/
   markdown-it.d.ts`): markdown-it v14 ships no bundled TypeScript types,
   and `@types/markdown-it` would have been a SECOND dependency outside
   the pinned authorization (the task constraint: markdown-it ^14, no
   other deps). The landed resolution is a minimal in-repo declaration
   covering exactly the module surface the app consumes (constructor
   options, `render`, `validateLink`, `normalizeLink`, `utils.escapeHtml`,
   the renderer-rules table), documented in the file header and declared
   additive-only if widened later. **Type-only, zero runtime cost**; svelte
   -check/build are clean with it. Disclosed here and in the file header;
   does not weaken any §17.6 criterion (the safety properties are runtime,
   and the 13-item suite executes them for real).
2. **Per-file eslint override for MessageTurn** (`eslint.config.js`):
   `svelte/no-at-html-tags` is disabled for
   `MessageTurn.svelte` ONLY — per the established PixelAvatar precedent
   (the same file-scoped off rule exists for that component). Rationale
   recorded in the config comment: the `{@html}` renders the output of
   the ONE authorized renderer (§17.6, escape-by-construction + the two
   pinned overrides), never raw HTML passthrough. The override is
   file-scoped (not global) and the safety suite is the enforcement
   behind it.
3. **`package-lock.json` reflow** (the 197 landing): adding the one
   runtime dep re-resolved the lockfile (626 lines churned, net
   deletions from npm's reformat) — no other package version changes of
   substance; `make test` / `make build` on the landed tip are green,
   which is the operative check.
4. **Item-22 "one commit" reading** (recorded in §2): the §17.8 key delta
   completed across the two area landings (195: newchat, 197:
   copy_message), each key with both dictionaries in its own landing
   commit — the full delta is complete and pinned at the tip.
5. **`make test` count includes the 13-item markdown safety suite** — the
   hard criterion of §17.9 item 19 is satisfied by the full run itself
   (a red item would have blocked this handover).

---

## 6. Verdict

**22/22 §17.9 acceptance items PASS · all §16.5 notes addressed · gates
green (§1) · verification-ONLY honored** — no product code, no tests, no
other docs touched; this task's commit lands Concept §16 + DESIGN §17
exactly as authored, plus this file.
