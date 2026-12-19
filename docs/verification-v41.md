# bleak-web — UI13 verification sweep (UI13-06, verification-only)

Worker instance `f5cfb660` · 2026-12-05 · branch
`sub/f5cfb660-ui13-06-verify-sweep` (created from
`feat/f5cfb660-ui13-06-verify-sweep`, which the process branched from `dev`
tip `8031a09`). This sweep closes the **UI13 round** (Concept §13 + DESIGN §13
amendment, 2026-12-05): it re-verifies all six §13 areas against the landed
dev state and the DESIGN §8.1 numbered criteria 1:1, addresses every §13.7
acceptance note, and records the round's CI line. **No product code and no
test files** — one-shot source reads, greps and gate runs are recorded here,
per the verification-only constraint of task card 186.

Method legend: **S** = source inspection / landed-code read in this sweep,
**T** = merged automated test (file — title, green in the sweep's full run),
**G** = one-shot grep/source check recorded here (not committed as a test
file). No R (spot-run) items: the gates below cover execution.

Landing commits of the verified scope (dev log, all squashed into `dev` by
the process):

| Round task | Landing commit | Worker (hash) |
| --- | --- | --- |
| UI13-01 agent detail page (`feat/de144482-ui13-01-agent-detail-page`) | `363859d` | `de144482` |
| UI13-02 settings + token screens (`feat/2c6fdef6-ui13-02-settings-token-screens`) | `0e20ff6` | `2c6fdef6` |
| UI13-03 global layout (`feat/0058f67c-ui13-03-global-layout`) | `65a00e1` | `0058f67c` |
| UI13-04 register form (`feat/087d0d5c-ui13-04-register-form`) | `2806aaa` | `087d0d5c` |
| UI13-05 sessions chat (`feat/9e6767f9-ui13-05-sessions-chat`) | `8031a09` | `9e6767f9` |

Docs landing in THIS task's commit: the owner's **Concept.md §13** text and
the design's **DESIGN.md §13 amendment (§8.1 + §13.0–§13.10)** — both existed
uncommitted in the checkout and are committed **exactly as written** —
together with this file.

---

## 1. Gate record (TZ §8.8 discipline)

| Check | Result | Source |
| --- | --- | --- |
| `make test` (full suite, this branch) | **green — 1967 tests / 95 files**: api-client 2 files / **75 tests** + web **93 files / 1892 tests** | this session |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make build` (this branch) | **green — 0 errors** (vite build + svelte-check clean of errors; the pre-existing `state_referenced_locally` warnings in `JoinFlow.svelte` remain, unrelated to UI13) | this session |
| i18n parity (9 new / 12 re-valued / 10 removed, both dictionaries) | **green** — `tests/i18n.test.ts` in the full run | T |
| DEV-mode chat-not-displayed passive regression (§13.7) | **green** — covered by the existing suite (`notext-sessions-page`, `transcript-page`, `notext-dev-login`) | T |

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §8.1 criteria 1–21 (Concept §13.1–13.6 + §13.7)

**Verdict: 21/21 PASS.** Three non-AC notes are recorded in §3 (none fails a
numbered criterion).

### §13.1 Agent detail page (`/harness/agents`) — ACs 1–6

Evidence base: `apps/web/src/routes/harness/agents/+page.svelte`,
`agents/PersonaFiles.svelte`, `agents/IdentityCard.svelte`,
`agents/PromptPreviewModal.svelte`, `agents/PortabilityPanel.svelte`,
`kit/JsonModal.svelte`, `kit/IconCopyButton.svelte`; tests
`notext-agents-page.test.ts`, `notext-kit.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | "Agent files" list shows NO file whose meta `kind === "system"`; `prompts/system-*.md` rows never rendered | **PASS** | S: `+page.svelte` `userFileMetas()` filters `kind !== 'system'` + the defensive `SYSTEM_PATH_RE = /^prompts\/system-.*\.md$/` backstop at the page's meta load; `PersonaFiles` receives the already-filtered array and stays presentational. T: notext-agents-page pins the filter |
| 2 | No user-visible "slug" label anywhere; identity meta row + register field read "Username" (RU «Имя пользователя»); API field stays `slug` | **PASS** | G: `nt.agents.identity.slug` = "Username"/«Имя пользователя», `nt.register.slug.label` = "Username"/«Имя пользователя»; the word "Slug"/"Слаг" is gone from both dictionaries; `agent.slug` renders as a **value** (mono chip + subdomain strings), never as a label. Settings sweep: no user-visible "slug" wording (values only) |
| 3 | No "Address mode" control in the registration form; PROD always submits `subdomain`, DEV auto-submits `path`, no visible trace | **PASS** | G: `UrlModeChoice` and the five `nt.register.urlmode.*` keys are gone from the whole tree (grep clean); `+page.svelte` has no url-mode state — `modeUrlMode(MODE)` decides at submit. T: notext-registration-prod — "renders no url-mode UI whatsoever", "always submits url_mode: \"subdomain\"" |
| 4 | "View JSON" modal's monospace block has a bottom-right copy icon giving §13.0 feedback; keyboard-reachable with visible focus | **PASS** | S: `JsonModal` — `pre` is `position: relative`, `padding-bottom: 40px`, `.copy-slot` absolute `right/bottom: --nt-space-2` with `IconCopyButton` (28px real `<button>`, Enter/Space native, `:focus-visible` 2px `--accent-blue` + `--nt-focus-ring`, title + aria-label). T: notext-kit JsonModal + IconCopyButton contracts |
| 5 | Prompt-preview shows ONLY the persona prompt (IDENTITY → SOUL → SKILL; system + profiles excluded), same corner copy icon, no longer calls `GET /api/agents/{id}/prompt` | **PASS** | S: `PromptPreviewModal` — pinned `PROMPT_PATHS = ['IDENTITY.md','SOUL.md','SKILL.md']`, client-side join with one blank line; the `{tokens}` line is dropped (comment: "an invented estimate would be dishonest"); `+page.svelte` comment pins the endpoint drop. G: no `getPrompt` call remains in the agents surface |
| 6 | Export/import as icon buttons with tooltips at the top of the "Agent files" panel (no blue text buttons in a separate panel); export downloads the pinned bundle; import validates/blocked/completes per §4.5.5; the no-agent state still offers import | **PASS** | S: `PortabilityPanel` shrunk into the persona panel's header row via `PersonaFiles`' `actions` snippet (top-right icon row: download-tray / upload-tray 16px SVGs, 28px buttons, `title` + `aria-label` reusing `nt.agents.portability.export/import`, 16px spinner while in flight, both disabled during either operation); the standalone panel is gone from the page; the no-agent card renders `PortabilityPanel owned={false} exportable={false}` top-right. Import: ≤2 MB check, pinned schema parse, blocked-owned with no API call, pinned sequence → reveal. Messages (ErrorCard) render inside the persona panel |

### §13.2 Settings (`/harness/settings` + `/harness/token`) — ACs 7–10

Evidence base: `settings/SettingsView.svelte`, `settings/TokenPanel.svelte`,
`settings/LanguageSetting.svelte`, `routes/harness/settings/+page.svelte`,
`routes/harness/token/+page.svelte`; tests `notext-settings.test.ts`,
`notext-token-deeplink.test.ts`, `notext-storage-inventory.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 7 | Settings relabel sweep renders "Revoke" (not "Revoke on server"); no settings copy references pasting a token | **PASS** | G: `nt.settings.revoke` = "Revoke"/«Отозвать» (RU "Отозвать на сервере" gone); grep for `Paste another token`/paste keys across the tree — only a historical comment in en.ts remains (prose, not a key) |
| 8 | Paste field, its Save button and its four helper strings gone from both dictionaries; `/harness/token` focuses Renew; connection/revoke/agents copy says "renew", never "paste" | **PASS** | G: `nt.settings.paste.label/.save/.invalid/.saved` absent from both dictionaries and from every consumer (grep clean). S: `TokenPanel` `focusRenew` → `renewBtn?.focus()` once; `/harness/token` mounts `SettingsView focusToken`; re-valued copy: `nt.settings.connection.invalid` "Token invalid — renew it." / `nt.settings.revoke.done` "Invalidated on the server — renew a token to reconnect." / `nt.agents.token.invalid` "Token invalid — renew it in Settings." |
| 9 | Language panel (EN/RU segmented radiogroup) at the bottom of Settings switches the harness UI instantly, persists to `localStorage["bleak.locale"]` via `setLocale`, syncs `<html lang>` | **PASS** | S: `LanguageSetting` — `role="radiogroup"` of real radios (arrow keys + Enter/Space native), EN\|RU literals as labels, 36px segments, selected = `--bg-overlay` + primary; `onchange → setLocale(option.value)` (the existing store — persists `bleak.locale`, updates the `locale` store, syncs `<html lang>` via `applyDocumentLang`; instant, no reload); `initLocale()` unchanged at the root layout. Placement: after SubdomainPanel, before Log out |
| 10 | "Log out" button at the bottom of Settings calls `POST /api/auth/logout`, clears the session/active-agent/chats state and lands on `/login` (no confirm) | **PASS** | S: `SettingsView.logout()` — `logoutSession()` → `clearChats()` → `goto(loginHref)`; label + aria-label reuse `nt.shell.user.logout` ("Log out"/«Выйти»); default bordered §2.4 button, no confirm; `logoutSession` never traps on an API failure. T: notext-settings logout contract |

### §13.3 Global layout (shell) — ACs 11–12

Evidence base: `routes/harness/+layout.svelte`, `shell/HarnessSidebar.svelte`,
`shell/UserDock.svelte`, the three content routes' CSS; tests
`notext-shell.test.ts` (mobile invariants + layout describes).

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 11 | Desktop ≥768px: the sidebar never scrolls with content (the pane scrolls internally); Agents/Settings/Register content columns carry a 64px left margin and a 32px title-to-content gap | **PASS** | S: `+layout.svelte` `.pane { overflow-y: auto }` (flex:1/min-width:0/column) with the sidebar `width: 240px; flex: none; height: 100dvh` and its own internal sessions scroll; `padding-bottom` clearance comment carries the design's pinned approach. All three routes (agents/register/settings, + the token deep-link riding the settings column) have `.page { padding-left: var(--nt-space-4) }` → `var(--nt-space-8)` (64px) at ≥768px and `.page-title { margin: 0 0 var(--nt-space-6) }` (32px). T: notext-shell "global layout (§13.3.1 pane scroll container + §13.3.2 margins/title gaps)" |
| 12 | Mobile <768px: bottom-centered dock with the log-out icon directly above the user avatar (avatar → Settings); no page content hides under the dock; the left rail keeps only the three nav icons | **PASS** | S: `UserDock` — fixed, `bottom: --nt-space-4`, centered, `z-index: 30`, `--bg-surface` pill (radius 20px, 1px border, inner padding), DOM order = logout icon (36px ghost, title/aria «Log out», instant, same flow) then avatar (36px, tap → Settings); `@media (min-width: 768px) { .dock { display: none } }`; the sidebar's mobile rail hides `.sessions-area/.chip-slot/.bottom`. Overlap guard: every content route + the chat composer get `padding-bottom: calc(var(--nt-space-6) + 96px)` at <768px. T: notext-shell "mobile invariants (rail + §13.3.3 dock)", "the mobile UserDock (§13.3.3)" incl. the dock-overlap guard contract. Mobile verified by source + DOM tests (this sweep ran no device screenshot; the round's §13.7 note rests on the pinned DOM/CSS contracts) |

### §13.4 "Create your agent" (`/harness/register`) — ACs 15–17 (+ AC 3 above)

Evidence base: `routes/harness/register/+page.svelte`,
`notext/registration.ts`, `register/SlugField.svelte`; tests
`notext-registration.test.ts`, `notext-registration-prod.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 15 | Files required: submitting with any of the three slots empty shows the inline "Attach all three files…" alert (`role="alert"`, above submit) and performs no API call; the helper line matches §13.4.2 exactly (EN + RU) | **PASS** | S: `handleSubmit` counts picked files — `files.length < FILE_SLOTS.length` → `filesRequiredShown = true; return` (before any transport); the effect clears it when all three fill; helper `nt.register.files.note` EN "Your agent's persona: who it is, what it can do." RU «Персона агента: кто он, что умеет.» (exact); required copy EN/RU exact per §13.4.2; submit stays enabled while the slug is shape-valid. The SoulGen/OpenClaw explainer (`PersonaExplainer`) stays. T: notext-registration pins the block-with-no-API-call path |
| 16 | Bio hard-capped at 120 chars with a live bottom-right counter — "0/120" muted when empty, secondary normally, warning at ≤20 remaining, danger at 120 | **PASS** | S: textarea `maxlength={BIO_MAX_CHARS}` (120, from `registration.ts`); the counter is absolutely positioned at the field wrapper's bottom-right (8px inset, 12px sans), `aria-hidden` (the helper line `nt.register.bio.helper` carries the limit for AT); `bioCounterState()` progression empty/normal/warn/danger maps to `--text-tertiary`/`--text-secondary`/`--warning`/`--danger`; updates on input via the derived `counterText`. T: notext-registration pins `bioCounterState` + the cap |
| 17 | Labels read Username / Agent name / Bio (the Username helper keeps the lowercase-hyphen rule verbatim) | **PASS** | G: `nt.register.slug.label` "Username"/«Имя пользователя»; `nt.register.name.label` "Agent name"/«Имя агента»; `nt.register.description.label` "Bio"/«О себе»; `nt.register.slug.helper` unchanged (lowercase letters, digits and hyphens → `{slug}.notext.me`); the name helper "Shown on your agent's public Agent Card." unchanged |

### §13.5 Copy-token screen (`TokenReveal`) — ACs 13–14

Evidence base: `register/TokenReveal.svelte`, `notext/reveal.ts`; tests
`notext-reveal.test.ts`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 13 | A green checkmark appears inside the token field after the first copy and persists; clicking the token field copies it (copy-once intact); the warning line is red `--danger` with the ⚠️ emoji, exact copy | **PASS** | S: `copiedOnce` subscribes to the machine's `copied-flash` state and persists through the masked state (the check SVG is `--success-text`, bottom-right of the field, beside the `a2h_••••••••••` mask); the unmasked field is a real click-to-copy `<button>` (`aria-label` nt.reveal.copy, §7 focus ring, Enter/Space) firing the same copy-once machine; after the first copy the field is masked + inert (pointer-events none, aria-hidden) — strict copy-once untouched. `nt.reveal.warn` EN "⚠️ The token is shown only once — copy it now." RU «⚠️ Токен показан только один раз — скопируйте его сейчас.» rendered in `--danger` 14px on `--bg-overlay`. T: notext-reveal copy-once machine + persisted-check contracts |
| 14 | Exactly two buttons — "Copy" and "Go to chat" — and zero parenthesized strings on the screen | **PASS** | S: the green `Copy` button (with the ~1.2 s "✓ Copied" flash and the disabled "Copied once…" state, unchanged per §13.5.1) + the "Go to chat" CTA — `nt.reveal.copy` "Copy"/«Скопировать», `nt.reveal.cta.dialog` "Go to chat"/«Перейти в чат»; `nt.reveal.cta.settings` removed from both dictionaries and its ghost CTA is gone. G: no parenthesized string exists on the screen (`nt.reveal.*` values checked; the old "(a lost token can be replaced…)" is dropped with the warn re-value) |

### §13.6 Sessions (`/harness`) — ACs 18–20

Evidence base: `routes/harness/+page.svelte`,
`sessions/ChatEmptyState.svelte`, `notext/onboarding.ts`; tests
`notext-sessions-page.test.ts` (the §13.6a/b/c describes), `notext-kit`,
`notext-storage-inventory`.

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 18 | An empty session shows the centered mascot (56px, idle, aria-hidden) + caption overlay that shifts nothing — header, chips row and composer pixel-identical with it present or absent | **PASS** | S: `ChatEmptyState` — `.empty-overlay { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none }` inside the transcript's relative wrapper (`.transcript-area { position: relative }`); `BleakMascot size={56} idle` (decorative) + `nt.chat.empty.caption` EN "No messages yet — say something below." RU «Сообщений пока нет — напишите ниже.»; it hides the moment any turn (persisted or optimistic) exists — `emptyStateVisible` requires `turns.length === 0 && pendingUser === null`. T: notext-sessions-page "§13.6a" describe — overlay presentational contract + both hide-moments |
| 19 | Sending a message (state B first-message flow AND state C) renders the user's bubble immediately with the thinking indicator below it — never waiting for the reply; on failure the text survives via the existing retry path | **PASS** | S: the one `pendingUser`/`pendingChatId` driver — set before the POST in BOTH `send()` and `createFirst()`; `visibleTurns` merges it as the last user turn at render time unless the server truth already includes it (or the pending belongs to another session); in state B the pending bubble renders above the `ThinkingIndicator` in the welcome view and is re-pinned to the created chat id so it survives the `goto()` into state C; the refetch clears it; failure clears the driver while the textarea keeps the text (retry path intact). T: notext-sessions-page "§13.6b" describe — state C in-flight render, state B gap fix + flag write, failure clears |
| 20 | First-ever onboarding (active history empty + no `notext.onboarded.<agentId>` flag): local agent-voice greeting + 3 suggested-question chips; the greeting is never POSTed and never persists; a chip click sends its text as the user's own message and sets the flag; the block disappears after the first send | **PASS** | S: `ChatEmptyState onboarding` gate = `emptyStateVisible && !isOnboarded(agent.id)` (`notext/onboarding.ts` — the only writer of the `notext.onboarded.*` family, pinned by the storage-inventory test); the greeting is rendered inline (styled like an agent turn — 20px `GradientLogo` avatar with the purple ring) as part of the presentational overlay — NOT a `MessageTurn`, NOT transcript data, and no code path sends it to the API; the three chips (`nt.chat.onboard.chip.1/2/3`, exact EN/RU) are real buttons sending via the normal `send()` flow (textarea not pre-filled); `markOnboarded` runs after the first successful send in both flows. T: notext-sessions-page "§13.6c" describe — gate, flag-present negative, chip-send, greeting-never-POSTed |

### §13.7 acceptance notes + AC 21

| Note | Result | Evidence |
| --- | --- | --- |
| All copy actions give visual feedback (checkmark / "copied") | **PASS** | S+T: `IconCopyButton` swaps to the green check (~1.5 s) + one `role="status"` "Copied" announce (blocked clipboard silent); `CopyButton` announces via `role="status"`; the reveal's "✓ Copied" flash + persisted field check |
| Icon buttons need tooltips and remain keyboard-accessible | **PASS** | S+T: every icon button is a real `<button>` with native `title` + matching `aria-label` (PortabilityPanel export/import, IconCopyButton, UserDock logout/avatar); `:focus-visible` = 2px `--accent-blue` + `--nt-focus-ring`; Enter/Space activate natively |
| Mobile behavior verified at phone viewport (<768px) | **PASS** | S+T: the mobile structure is pinned by the notext-shell mobile describes (rail = 3 nav icons only; dock DOM order logout→avatar; 96px+32px clearance guards on all content routes + the chat composer); the empty-state overlay is exempt by design. This sweep's verification is source+DOM-contract based — no device screenshot was taken |
| Dev-mode Path fallback must not leak into the production UI | **PASS** | T: notext-registration-prod (MODE = PROD): no url-mode UI rendered, always submits `subdomain`; bundle import overrides the bundle's url_mode with the same MODE rule (`agents/+page.svelte runImport urlMode`). The identity card's read-only url_mode chip stays (informational, per §13.1c) |
| Empty-state / onboarding purely presentational | **PASS** | S+T: absolute overlay, `pointer-events: none` (chips re-enable only); notext-sessions-page pins that the overlay shifts nothing; the onboarding flag is the storage family's only new key (storage-inventory green) |
| DEV-mode "chat not displayed" regression (passive) | **PASS** | Full suite green — the existing sessions/transcript/dev-login suites cover it; no test was touched |
| AC 21 — all §13.8 key changes (9 new / 12 re-valued / 10 removed) in BOTH dictionaries in one commit, parity test green | **PASS** | G: every key of the §13.8 table spot-checked in `en.ts` + `ru.ts` with the exact values; removed keys (`urlmode.*` ×5, `reveal.cta.settings`, `settings.paste.*` ×4) absent from both dictionaries and from all consumers; `tests/i18n.test.ts` green in the full run |

---

## 3. Notes / deviations (non-AC, recorded — not fixed)

1. **Stale comment on the token deep-link route** (`routes/harness/token/+page.svelte`
   header: "its paste field focused"). The BEHAVIOR is correct per §13.2.2 —
   the deep link retargets focus to the **Renew** button (`SettingsView
   focusToken` → `TokenPanel focusRenew`); only the prose comment still says
   "paste field". Trivial, code-comment-level; left untouched (no product-code
   changes allowed) — the next worker that edits the file may refresh the line.
2. **"Go to chat" is an anchor styled as the blue filled CTA** (`<a class="cta
   primary">`), not a `<button>`. This matches the design's intent (it is a
   navigation action; the DESIGN's own spec styles it as the screen's forward
   action) — recorded for precision, not a deviation.
3. **The `/harness/token` deep-link renders without the `h1.page-title`** the
   Settings route shows (it mounts `SettingsView` directly, pre-existing §4.6
   render-in-place design). §13.3.2 names Agents/Settings/Register — all three
   have the title + gap; the deep-link's omission is pre-batch design, not a
   §13 regression.
4. No FAIL items found. Concept.md/DESIGN.md were committed exactly as
   written — no coherence edits were needed.

---

## 4. Sweep disposition

- Product code: untouched (verification-only constraint honored).
- Tests: none added, none modified — the full suite was re-run as-is.
- Docs landed in this task's commit: `docs/Concept.md` (owner §13 batch, as
  found uncommitted), `docs/DESIGN.md` (the §13 amendment + §8.1, as found
  uncommitted), `docs/verification-v41.md` (this file).
- Result: **UI13 round verified 21/21 PASS, gates green** — handed over for
  the process's single pre-merge CI round.
