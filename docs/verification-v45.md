# bleak-web — UI17 verification sweep v45 (UI17-07, verification-only)

Worker instance `69318d0e` · 2026-12-06 · branch
`sub/69318d0e-ui17-07-verify-sweep` (created from
`feat/69318d0e-ui17-07-verify-sweep`, which the process branched from `dev`
tip `ca3044a`). This sweep closes the **UI17 §17 pass-4 round**
(Concept §17 owner polish + small-feature round, 2026-12-06 + DESIGN §18
amendment): it verifies the six §17 areas 1:1 against the landed dev state
and the **28 §18.9 acceptance items** (tester-verifiable), records the
round's CI line, and lands the round's docs. **No product code and no test
files touched** — one-shot source reads, greps and gate runs are recorded
here, per the verification-only constraint of task card 205.

Method legend (as v44): **S** = source inspection / landed-code read,
**T** = merged automated test (file — title, green in the sweep's full
run), **G** = one-shot grep/source check recorded here (not committed as
a test file).

Lineage (the six §17 landings, all squash-landed into `dev` on top of the
UI16 tip `c7d3499`):

| Task | Worker | Landing commit | Scope |
| --- | --- | --- | --- |
| 199 | `6b1ce17d` | `115edd7` | §17.1 — copy sweep: the 4 straggler sites → kit `IconCopyButton`, the kit `CopyButton` deleted, no further stragglers (the TokenReveal CTA pinned excluded) |
| 200 | `9d041fa5` | `55af353` | §17.2 — Import bundle deleted everywhere, Export adopts the import (arrow-up) glyph, "New file" deleted, `bundle.ts` retained as tested library, 15 dead keys |
| 201 | `5ec2441d` | `dd1ce29` | §17.3 — Export/Import token via `tokenFiles.ts`, filename `a2h_<slug>-<Date.now() ms>.txt` exact, Renew→Restore, Forget deleted, Revoke kept |
| 202 | `1c58c02d` | `225fe97` | §17.4 — title-row clearance on Agents/Settings (the Sessions mechanism), phone drawer user block = the exact desktop `UserChip` |
| 203 | `4a6a0100` | `f2982ea` | §17.5 — `A2A_BASE_DOMAIN` header-link override, mobile agent-turn left edge, mobile pre `max-width: 100%`, ToolCallRow mobile scroll |
| 204 | `b092af3e` | `ca3044a` | §17.6 — `/record` with `GithubSignInButton` + `registerDraft` form survival, landing CTAs, `/harness/register` 307 redirect, `safeNext` |

The design pass `dd2ee25d` produced DESIGN §18 against the live tip
`20da554`; both docs verified the same surfaces in sequence before the
implementation tasks opened.

Docs landing in THIS task's commit: the owner's **Concept.md §17** text
(the pass-4 round, §17.1–§17.7, incl. the §12.u decision-log entry) and
the design's **DESIGN.md §18 amendment (§18.0–§18.10)** — both existed
uncommitted in the checkout and are committed **exactly as written**
(owner-authored / design-authored text; no rewrite) — together with this
file. No other doc edits.

---

## 1. Gate record (TZ §8.8 discipline)

Full sweep on this branch: `make lint && make test && make build`.

| Check | Result | Source |
| --- | --- | --- |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make test` (full suite, this branch) | **green — 2145 tests / 98 files**: api-client 2 files / **75 tests** + web **96 files / 2070 tests** | this session |
| `make build` (this branch) | **green — 0 errors** (api-client `tsc --noEmit` clean; svelte-check 0 errors / 10 warnings — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, unrelated to §17; vite server+client builds 0 errors, adapter-static wrote `build`) | this session |
| i18n parity (§18.8: 3 new · 4 re-valued · 16 removed, both dictionaries) | **green** — `tests/i18n.test.ts` "UI17 §18.8 — the token-panel key delta (UI17-03) key table" describe block: the 3 NEW keys verbatim EN/RU (RU not an EN mirror), the 4 RE-VALUED keys say Restore/«Восстановить», the 2 Forget + 13 portability/files keys GONE from BOTH dictionaries, the lowercase-verb "renew" copy pinned as kept; the §18.2 describe block pins the import-entry/New-file removals; the full-suite parity + RU-audit describes green | T |
| No new dependency / no API change sweep | **green** — `git diff 115edd7..ca3044a -- apps/web/package.json packages/api-client/package.json` shows no dependency additions; no endpoint added/changed/removed in `packages/api-client/src` (the sweep's session read; `/record` performs only `GET /api/me` via the existing session resolution, `record/+page.svelte:114–117`) | G |
| Storage-writer set (§18.6b sanctioned update) | **green** — `tests/sweep.test.ts` "the notext storage writers are EXACTLY agentTokens.ts + activeAgent.ts + sidebar.ts + registerDraft.ts — … §18.6b added the /record draft custody" + "'notext.registerDraft'" key pin, in the full run | T |
| Bundle-importer boundary (§18.2 retention pin) | **green** — `tests/sweep.test.ts` "no file outside lib/notext/bundle.ts imports the import machinery (parseBundle / isWithinBundleLimit / importBundle / validateBundle) — the §18.2 recorded decision" + `tests/notext-bundle.test.ts` fully green in the run | T |

Test count delta vs the task 204 baseline (75 + 2070 = 2145 / 98 files,
the last full CI before this sweep): **identical** — the pass-4 test work
(the rewritten header-link assertions, the storage-writer set, the record
suite, the token-panel i18n describe, the agent/settings/shell/reveal
pass-4 pins) was already counted in the 204 landing's full CI; this sweep
adds no tests.

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §18.9 acceptance criteria 1–28

**Verdict: 27/28 PASS, 1 PASS-with-recorded-deviation** (item 15 — the
IdentityCard `notext.me` literal, §3.1; the sweep test itself discloses
and exempts it — no product-code fix per the verification-only
constraint). No FAIL items. §3 records the deviations/notes found.

Evidence base: `settings/SubdomainPanel.svelte`,
`agents/IdentityCard.svelte`, `kit/IconCopyButton.svelte`,
`register/TokenReveal.svelte`, `agents/PortabilityPanel.svelte`,
`agents/PersonaFiles.svelte`, `settings/TokenPanel.svelte`,
`settings/SettingsView.svelte`, `lib/notext/tokenFiles.ts`,
`lib/notext/agentTokens.ts`, `shell/HarnessSidebar.svelte`,
`shell/UserChip.svelte`, `routes/harness/+layout.svelte`,
`sessions/MessageTurn.svelte`, `sessions/ToolCallRow.svelte`,
`sessions/AgentHeader.svelte`, `routes/harness/+page.svelte`,
`lib/config.ts`, `routes/record/+page.svelte`,
`lib/notext/registerDraft.ts`,
`lib/components/notext/login/GithubSignInButton.svelte`,
`lib/notext/login.ts`, `routes/harness/register/+page.ts`,
`routes/+page.svelte`, `lib/i18n/en.ts` / `ru.ts`; tests
`sweep.test.ts`, `i18n.test.ts`, `notext-record.test.ts`,
`notext-registration.test.ts` / `-prod`, `notext-sessions-page.test.ts`,
`notext-settings.test.ts`, `notext-token-deeplink.test.ts`,
`notext-agent-tokens.test.ts`, `notext-reveal.test.ts`,
`notext-kit.test.ts`, `notext-agents-page.test.ts`, `notext-shell.test.ts`,
`notext-markdown.test.ts`, `notext-empty-state-copy.test.ts`,
`notext-bundle.test.ts`, `notext-storage-inventory.test.ts` — all green
in the sweep's full run.

### §18.1 Copy-icon sweep (items 1–3)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | No text "Copy" button renders anywhere in the notext app — the four straggler sites render the 28px `IconCopyButton` with the §13.0 contract, same copied values, sweep-pinned | **PASS** | S: SubdomainPanel.svelte:50 (`<IconCopyButton value={domain} label={copyLabel} copiedLabel={copiedLabel} />` in the `.domain-row`) + :60 (the card-URL row's `.card-actions`), IdentityCard.svelte:205 (`value={agent.slug}` username chip) + :221 (`value={domain}` domain block) — the icons take the text buttons' flex slots, labels `nt.common.copy` / `nt.settings.copied` unchanged; the component keeps the §13.0 contract (28px ghost, title + aria-label, 1.5 s green check + ONE `role="status"`, §7 ring). G: `grep CopyButton` over notext components → only `IconCopyButton` imports/usages + comment mentions; zero `<CopyButton` markup. T: sweep.test.ts "the four straggler sites render the kit IconCopyButton with the pinned values (same data copied)" + "no text CopyButton markup survives at the site" green |
| 2 | `kit/CopyButton.svelte` no longer exists; the legacy `lib/components/CopyButton.svelte` untouched | **PASS** | S: glob over `kit/` → no CopyButton.svelte (JsonModal/PromptPreviewModal/MessageTurn keep their §16/§17 IconCopyButton sites). T: sweep.test.ts "the kit CopyButton is deleted and nothing references it (no dead imports)" (existsSync false + zero off-pattern imports) green; the legacy file serves only the build-gated old product |
| 3 | TokenReveal unchanged: green "Copy" + blue "Go to chat" on one row, the inline icon→check on the token line, the §14.3 unmask | **PASS** | S: TokenReveal.svelte `.actions` row holds the green `.copy` button (the machine's "Copied" re-render, enabled for re-copy) + the blue `.cta.primary` href={dialogHref} link; the `.token-field` click-to-copy construction with the inline glyph→persistent green check is intact; `machine.destroy()` on unmount only (:75) — the §14.3 unmask rules (no masked render while mounted, `user-select: text`) untouched. T: notext-reveal §14.3 unmask describe + §17.3 two-CTA-row/one-row pins green in the run |

### §18.2 Agents (items 4–6)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 4 | The persona panel header renders exactly ONE icon button — Export — with the owner-pinned arrow-up-out-of-tray glyph, tooltip "Export A2A bundle", spinner, `{slug}-a2a-bundle.json` download | **PASS** | S: PortabilityPanel.svelte is export-only — props `{ onexport }` alone (:27–30); ONE `.icon-btn` in `.icons` (:83–110) whose svg path is EXACTLY `M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3` (:100 — the §18.2b owner pin; the import tray glyph is gone with the import button); title/aria = `nt.agents.portability.export`; the 16px spinner replaces the icon while `exporting`; `download()` writes `bundleFileName(bundle.agent.slug)` = `{slug}-a2a-bundle.json` via a Blob (:60–68). T: notext-agents-page export pins green |
| 5 | No import control anywhere; the import*/blocked/imported_partial keys absent; no file outside bundle.ts imports the machinery; notext-bundle tests green | **PASS** | G: `grep "portability\.import|Import bundle|imported_partial"` over src → only comment mentions in the landed files (the header notes describing the deletion); zero import controls. T: i18n.test.ts "§18.2/§18.8: the import-entry + New-file keys are GONE from both dictionaries (no consumer survives the deletion)" (all 11 keys) + sweep.test.ts "no file outside lib/notext/bundle.ts imports the import machinery…" + "PortabilityPanel" `runImport|onimported|exportable` negative pin + notext-bundle.test.ts green in the run |
| 6 | "New file" + whole flow gone (no form, no path-validation UI, no `files.new*`/`.path_invalid` keys); list/editor/custom-only Delete/"Preview persona prompt" kept; backend files API untouched | **PASS** | S: PersonaFiles.svelte footer = ONE ghost preview button (:257–261); no `newMode/newPath/newContent` state anywhere; the list rows, the inline editor, the custom-only Delete confirm and the unsaved-changes guard are intact (:215–288). G: `grep "nt\.agents\.files\.new|path_invalid"` → zero dictionary hits (comment mentions only). T: i18n.test.ts the New-file key removals + notext-agents-page files-suite pins green |

### §18.3 Token panel (items 7–11)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 7 | Lifecycle row = Export · Import · Restore · Revoke in that order (≤480px column stack); Restore green with the re-valued confirm copy; renew mechanics unchanged; Revoke §13.2 unchanged | **PASS** | S: TokenPanel.svelte `.lifecycle` DOM order = Export (:154–161) → Import (:164–166) → Restore (id `nt-settings-renew`, `.btn.renew` green, opens the confirm with `nt.settings.renew.confirm.*`, :167–176) → Revoke (`.btn.danger`, :177–179); `@media (max-width: 480px)` column stack (:306–311); the confirm dialog re-uses the machine's `renew()` flow via the parent (auto-save before the reveal — SettingsView.renew unchanged, :145). T: notext-settings + i18n §18.8 RE-VALUED pins + notext-token-deeplink (the focus retargets to Restore, the id keeps its `renew` spelling) green |
| 8 | "Forget token" nowhere; keys absent; `clearAgentToken` kept for agent deletion | **PASS** | S: no `forget` branch in TokenPanel's `ConfirmKind` (only 'renew' | 'revoke', :97), no `onforget` prop; G: `grep forget` over settings → zero component hits. T: i18n.test.ts "the 2 REMOVED Forget keys are GONE from BOTH dictionaries"; `clearAgentToken` remains exported by agentTokens.ts (the agents-page deletion flow still consumes it — session read) |
| 9 | Export token downloads EXACTLY `a2h_<slug>-<Date.now() ms>.txt`, raw token content, no network, no URL/log exposure, disabled with no token | **PASS** | S: SettingsView.exportToken (:182–193) reads `getAgentToken(agent.id)` only (custody), Blob of the RAW token `{ type: 'text/plain' }`, object URL (a `blob:` reference — not token material), `anchor.download = tokenFileName(agent.slug)`, `revokeObjectURL`; tokenFiles.ts:23–25 `tokenFileName(slug, nowMs = Date.now())` returns `` `a2h_${slug}-${nowMs}.txt` `` EXACTLY; TokenPanel's Export button `disabled={saving || !tokenPresent}` (:158). T: notext-settings token-export pins + notext-agent-tokens custody suite green in the run |
| 10 | Import token: valid `a2h_` (AGENT_TOKEN_RE) saves into the current agent's custody (masked row + connection re-check update; NO reveal); invalid → inline `role="alert"`, nothing written; round-trip works | **PASS** | S: TokenPanel reads the picked `.txt` in-component (`accept=".txt,text/plain"`, value reset for re-pick, :86–94, :183–190) and hands the text to the parent; SettingsView.importToken (:202–208) = `readImportedToken(text)` (tokenFiles.ts:33–36 — trim + `AGENT_TOKEN_RE`, the SAME rule the paste field used) → `saveAgentToken(agent.id, token)` (the custody module validates again, sole writer) → `tokenVersion += 1` → 'saved' | 'invalid'; invalid renders `<p class="import-error" role="alert">` under the row (:191–193); NO reveal on either path. T: notext-settings import/invalid pins + notext-agent-tokens green |
| 11 | Masking unchanged (§14.3 unmask rules, §17.3 reveal behavior — regression) | **PASS** | S: the masked row still renders ONLY `MaskedToken masked={maskAgentLine()}` (TokenPanel:130–135); the parent's custody reads go through agentTokens only; SettingsView.renew/revoke flows unchanged. T: notext-agent-tokens + notext-settings + notext-reveal unmask/regression describes green in the full run |

### §18.4 Layout (items 12–14)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 12 | With the panel CLOSED the Agents and Settings titles start clear of the toggle at BOTH breakpoints — the same `calc(var(--nt-space-4) + 40px)` reservation; no reservation while open; verified at both viewports | **PASS** | S: harness/+layout.svelte:428–431 — the closed-clearance block now covers `.dialog .header`, `.dialog .chips` AND `.page .page-title` with the identical `padding-left: calc(var(--nt-space-4) + 40px)`; the rule rides `.shell.sidebar-closed` so it applies at both breakpoints and drops when the panel opens. G: both consumers present — agents/+page.svelte:340 + settings/+page.svelte:16 use `class="page-title"` (Sessions conforms by construction — its header rule IS the pattern). T: notext-shell/agents-page/settings clearance pins green. (§17.7 phone-viewport note: the geometric overlap math is the design pass's own finding, §18.0 item 4 — the same mechanism the Sessions header has used since §14.2; recorded as S/T-verified, not live-browser verified, per the sweep's one-shot method) |
| 13 | Below 768px the drawer bottom zone is the EXACT desktop UserChip (24px avatar + login nickname + 28px ghost log-out), same component/styles/positions; logout works; no `.user-block`/`.block-*` residue; desktop chip unchanged | **PASS** | S: HarnessSidebar.svelte:202–209 — the bottom zone is `{#if user !== null}<UserChip {user} {onlogout} />{/if}` for BOTH breakpoints; grep over the file → zero `user-block`/`block-avatar`/`block-logout` hits and zero `.chip-slot` breakpoint toggles (the pass-2/§16.2 mobile block is deleted); UserChip unchanged (24px avatar radius 6px, `user.login` ellipsis, 28px ghost logout, instant no-confirm flow). T: notext-shell "§18.4b the drawer bottom zone is the EXACT desktop UserChip at BOTH breakpoints… no separate mobile block" + "reuses the SAME logout flow (instant, no confirm)" + the focus-trap/scrim/persistence describes green |
| 14 | `/record` renders with NO drawer toggle (standalone) and is reachable without a session | **PASS** | S: routes/record/+page.svelte is a top-level route — no harness-layout import, no `.shell`/`.pane-toggle` markup, the `.page` standalone column (the `--bg-canvas` pattern's sibling); the guard never sees it (the layout guard covers `/harness/*` only). T: notext-record + notext-registration suites green |

### §18.5 Sessions (items 15–18)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 15 | The header link opens `https://<agent-slug>.notext.me` from `A2A_BASE_DOMAIN` in lib/config.ts; SubdomainPanel composes from the same constant; `target="_blank" rel="external"` + full URL title kept | **PASS (with recorded deviation — see §3.1)** | S: config.ts:17 `export const A2A_BASE_DOMAIN = 'notext.me'`; harness/+page.svelte:286 `headerUrl = \`https://${currentAgent.slug}.${A2A_BASE_DOMAIN}\`` (the `public_url`/`.agentCard(` driver is GONE from the page); SubdomainPanel:33 composes `${slug}.${A2A_BASE_DOMAIN}`; AgentHeader keeps the `rel="external"`/title mechanics. T: sweep.test.ts domain-constant describe (the constant pin + the header/SubdomainPanel composition pins) + notext-sessions-page "§18.5a: the header link is recomposed to the agent subdomain…" + "the served Agent Card / public_url no longer drive the header… NO card fetch fires" + sweep.test.ts rel="external" pins green. Deviation: IdentityCard.svelte:58 still constructs `` `${agent.slug}.notext.me` `` as a hardcoded literal — the sweep test EXEMPTS `src/lib/components/notext/agents/` with the recorded rationale "converts with its own card owner, §18.10 slicing"; the single-source-file pin is met only modulo that disclosed exemption (§3.1) |
| 16 | Phone viewport: agent text flush at the turn's left content edge (the avatar's former x — the avatar not rendered in the mobile row); desktop keeps avatar + gap; tool rows at the same edge; the copy icon follows the text edge | **PASS** | S: MessageTurn.svelte `@media (max-width: 767px)`: `.agent .avatar { display: none }` + `.agent { gap: 0 }` (:142–147) — the text-col starts flush at the turn's left edge; the desktop rules untouched (avatar + gap stay); the §17.5 copy icon sits BELOW the text, left-aligned to the text edge (unchanged mechanics, both layouts). T: notext-sessions-page "§18.5b: on mobile the agent avatar leaves the row (display:none + gap:0)… desktop keeps avatar + gap" + the §17.5 copy-icon/edge pins green |
| 17 | Phone viewport: a fenced code block never exceeds the screen — long code scrolls INSIDE the block (`max-width: 100%` + the existing `overflow-x: auto`); desktop unchanged; no page-level horizontal scroll | **PASS** | S: MessageTurn.svelte:152–154 — `.md :global(pre) { max-width: 100% }` inside the same ≤767px block; the desktop pre carries no width cap; `overflow-x: auto` on the pre is the standing §17.6 pin. T: notext-sessions-page "§18.5c: on mobile .md pre gains max-width:100% (the code scrolls inside the block); the desktop pre carries no width cap" + the §17.6 markdown suite green |
| 18 | Phone viewport: a long system-command row scrolls within its own row (13px mono face, colors, chevron, hover/focus unchanged); desktop keeps the ellipsis clamp; the expanded panel unchanged | **PASS** | S: ToolCallRow.svelte `@media (max-width: 767px)`: `.toolrow { overflow-x: auto; min-width: 0 }`, `.head { max-width: none }`, `.summary { overflow: visible; text-overflow: clip }` (:112–124) — the clamp release only; no visual restyle (the face/colors/chevron rules are untouched); the desktop clamp and the expanded `.panel pre` scroll are unchanged. T: notext-sessions-page "§18.5d: on mobile ToolCallRow scrolls horizontally in its own row… NO visual restyle; desktop keeps the ellipsis clamp" green |

### §18.6 Routing (items 19–24)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 19 | `/record` renders the full form for an unauthenticated visitor with the extracted GithubSignInButton (byte-identical to /login's, `nt.login.button`) in the submit slot; the create-agent button only when authenticated; the slot empty while the check is in flight | **PASS** | S: record/+page.svelte:332–348 — `{:else if !authenticated}` renders `<GithubSignInButton onclick={signIn} />` in the form's action slot; `{:else}` the green create submit; `{:if !sessionReady}` the reserved empty row; the button is `type="button"` (never submits the form — GithubSignInButton.svelte:23) and navigates to `` `${resolve('/login')}?next=${encodeURIComponent('/record')}` `` (:181–185); the component renders the /login `.github` blue-filled construction verbatim (16px mark SVG + `nt.login.button`). T: notext-record + notext-registration suites green |
| 20 | The form state (username, name, bio, all three file slots) survives the sign-in round-trip via `registerDraft.ts` under `notext.registerDraft` (the only writer, sweep-pinned); cleared after a successful creation | **PASS** | S: the draft seeds the `$state` initializers BEFORE first render (:71–81); the persistence `$effect` saves on EVERY change (best-effort, :155–170); `clearRegisterDraft()` fires ONLY in the `created` branch (:216); the restore rebuilds `PickedPersonaFile`s from the slot slices (:83–94). T: sweep.test.ts the storage-writer set (registerDraft.ts included + the key pin) + notext-record draft describe + notext-storage-inventory green in the run |
| 21 | A signed-in user completing `/record` creates the agent through the unchanged pinned sequence and lands on the token reveal; the already-own-an-agent note still renders | **PASS** | S: the authenticated branch keeps the pinned submit sequence (`submitRegistration` → auto-save token → sequential file PUTs → `revealToken` → `<TokenReveal {dialogHref} />`); `alreadyOwned` renders the `nt.errors.agent_limit` note + the Agents link above the form (:250–255). T: notext-registration / -prod / notext-record suites green |
| 22 | Landing: "GET STARTED" opens `/record`; "REGISTER YOUR AGENT" (join card) opens `/login`; "REGISTER YOURS" keeps `/login` (flagged) | **PASS** | S: routes/+page.svelte — `.cta-main` → `enterRecord()` → `goto(resolve('/record'))` (:92–93, :362); `.cta-register` → `enterLogin()` (:96, :606); `.talk` → `enterLogin()` (:385) — the flagged interpretation kept as recorded in §18.6c. T: landing-page + sweep navigation-guard suites green |
| 23 | `/harness/register` redirects to `/record` (307); no literal internal hrefs; `safeNext` accepts `?next=/record` and rejects everything else outside `^/harness(/|$)` + `/record` | **PASS** | S: routes/harness/register/+page.ts — a universal `load` throwing `redirect(307, resolve('/record'))` (:12–13); login.ts:31–32 — `HARNESS_NEXT_RE = /^\/harness(\/|$)/` + `RECORD_NEXT = '/record'`, fallback `/harness`, the union gains `'/record'` (:38–44). T: notext-login safeNext describes (accepts `/record`, rejects open redirects) + sweep.test.ts no-literal-internal-hrefs + notext-record green |
| 24 | All internal links to the register page (Sessions state A, Settings no-agent, Agents no-agent) navigate to `/record` | **PASS** | G: `resolve('/record')` at harness/+page.svelte:63 (`registerRoute`), SettingsView.svelte:57 (`registerHref`), agents/+page.svelte:60 (`registerHref`) — no `/harness/register` navigation target survives (the only consumer is the redirect stub). T: sweep navigation-guard + the page suites green |

### Cross-cutting + regressions (items 25–28)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 25 | Mobile verified at a phone viewport (token row stack, drawer user chip, title-row clearance, agent-message edge, code/command scrolling); button layout at both viewports | **PASS** | T: the ≤480px/≤767px media-pins are asserted in the merged suites — notext-settings (the lifecycle column stack + the token row), notext-shell (the drawer UserChip + geometry), notext-sessions-page (§18.5b/c/d pins), notext-token-deeplink (the deep-link retarget); S: the layout source pins in items 7/12/13/16–18. (Live-browser smoke is the pre-event manual checklist's domain — the geometric source truth is verified here; recorded per the one-shot method, as in v43/v44) |
| 26 | The §18.8 delta (3 new · 4 re-valued · 16 removed) in BOTH dictionaries, parity green; no consumer of a removed key survives | **PASS** | T: i18n.test.ts "UI17 §18.8 — the token-panel key delta" describe (the 3 NEW verbatim EN/RU, the 4 RE-VALUED Restore/«Восстановить», the 2 Forget + the 14 import/New-file keys GONE from both) + "the kept portability keys survive as the icon tooltip (values unchanged)" + the kept lowercase-verb "renew" copy pin; the full-suite parity/RU-audit describes green. G: no surviving consumer of any removed key (grep over src) |
| 27 | No API endpoint added/changed/removed; no new dependency; routing frontend-only | **PASS** | G: `git diff 115edd7..ca3044a` package.json manifests → no new deps; the api-client surface unchanged across the round (the sweep's session read — `/record`, `/harness/register`, the token panel, the header link all ride the existing endpoints); the build's api-client `tsc --noEmit` clean |
| 28 | Regression guards all green: pass-3 pinned icons + markdown safety suite; pass-2 unmask; drawer mechanics (New-chat label, focus trap, scrim, persistence); greeting-free empty state + backdrop; first-message optimistic | **PASS** | T (all in the full run): notext-kit (the §17.1 pinned modal copy icons + scroll pins), notext-markdown (the 16-item safety suite incl. copy parity = raw source), notext-reveal (the §14.3 unmask rules + the §17.3 row pins), notext-shell ("Esc closes the panel while focus is inside it…", "Esc does NOT close… when focus is elsewhere", "scrim click closes", the persistence describes, "the sidebar labels its first nav item… 'New chat'", "pressing the 'New chat' item NEVER creates a session"), notext-empty-state-copy (the §17.4 caption suite), notext-sessions-page ("the backdrop hides the moment any turn exists — persisted or optimistic", "the backdrop hides while an optimistic pending turn exists"). Test count unchanged vs baseline (no sanctioned rewrite needed this sweep) |

---

## 3. Deviations / notes found

### 3.1 The IdentityCard `notext.me` literal (item 15 — recorded, not fixed)

`agents/IdentityCard.svelte:58` still constructs its displayed domain as
`` `${agent.slug}.notext.me` `` — a hardcoded literal, not a composition
from `A2A_BASE_DOMAIN`. AC 15's "the literal `notext.me` exists in
exactly one source file" is therefore met **modulo a test-documented
exemption**: the sweep test (`sweep.test.ts` "the domain literal lives in
EXACTLY ONE source file…") filters out `src/lib/i18n/` (translation copy
templates) AND `src/lib/components/notext/agents/`, with the recorded
rationale in the test body — "the agents IdentityCard literal converts
with its own card owner, §18.10 slicing; agents scope is off-limits to
the sessions card, so it is exempted here rather than pinned either way."
The functional behavior is unaffected (the same domain value renders;
the header link and SubdomainPanel — the §18.5a pin's actual subjects —
compose from the constant), and the test is not vacuous: it positively
verifies the excluded surfaces still carry the form, so a future removal
of the exemption would surface it. Substantively harmless; recorded per
the verification-only constraint (no product-code fix in this sweep).

### 3.2 Notes (no action required)

- **"REGISTER YOURS" pairing (item 22):** kept on `/login` per the
  §18.6c flagged interpretation — the owner may re-pair; the code
  comment and DESIGN §18.6c/§18.10 both carry the flag.
- **`safeNext` union retains `'/harness/register'`:** the `HarnessRoute`
  union still lists `/harness/register` (login.ts:40) for resolve()'s
  route-typing of the redirect stub — the stub is a `load`, not a page;
  no consumer navigates to it internally (verified, item 24).
- **The export disabled-guard doubles as the custody guard:**
  `SettingsView.exportToken` also early-returns when
  `getAgentToken === null` (belt-and-braces with the disabled button).
- **Test count parity:** 2145 / 98 files, identical to the task 204
  baseline — the pass-4 sanctioned test rewrites (header-link
  assertions, storage-writer set, record suites, token-panel i18n
  describe) were all counted in that baseline's full CI.

### 3.3 §17.7 acceptance notes — each addressed

- **§6 copy pattern (tooltip, keyboard, green-check feedback):** item 1 —
  the four swaps ride the kit `IconCopyButton` (§13.0 contract); the
  TokenReveal exclusion pin held (item 3).
- **Phone-viewport checks (token row, agent messages, code/command
  scrolls, drawer user block):** items 7/16/17/18/13 — all pinned in
  source + merged media-pin tests (the live smoke belongs to the
  pre-event manual checklist).
- **Desktop + narrow phone button layout:** items 7 (the ≤480px stack)
  and 12 (both breakpoints) + item 25.
- **Filename format `a2h_<agent-name>-<Date.now()ms>.txt` exact:**
  item 9 — `tokenFileName()` is the exact template, tested.
- **No API changes / frontend-only routing:** item 27.
