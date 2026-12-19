# verification v51 — pass 10 (Concept §24+§25 / DESIGN §23)

**Process:** 7ccbca3f · **Date:** 2026-12-08 · **Verdict:** 24/24 §23.8 items PASS (+ bug round 1: sweep-exclusion fix)

## Round record (lineage)

| Task | Worker | Landing (dev) |
|---|---|---|
| 221 bleak-node sweep + rename | 535b5b80 | 87b2e28 |
| 222 address-mode matrix | 6870f247 | 195f5c6 |
| 223 Security block + Subdomain removal | 1a0975bc | 62c8732 |
| 224 centered content + sessions icon | ebb0ce9d | 088fc09 |
| 225 verification sweep v51 + docs landing | 5a66f643 | (this landing) |

## CI line

`make lint` clean · `make test` green — **2325 tests / 106 files**
(api-client 80/2 + web 2245/104) · `make build` 0 errors
(svelte-check 0 errors / 10 pre-existing `state_referenced_locally`
warnings in JoinFlow/TokenGate — byte-unchanged baselines).

## Red CI — bug round 1 (this landing)

The feat-branch CI round failed on the zero-occurrence sweep pin:
`docs/verification-v51.md` (created by THIS task's docs landing)
legitimately references the legacy name in its §25 residue list and
verification record — the audit-trail category. Fixed on
`bug/5a66f643-v51-sweep-exclusion` (bug 4): the sweep pin's exclusion
list extended with `docs/verification-v*.md` + `docs/bugs/*.md`
(historical audit records, same category as Concept §24/DESIGN §23's
own historical lines). Non-vacuity proven in-test (386 files scanned;
at least one audit record exists, is excluded, and carries the name).
Green after the fix (2245 web + 80 api-client).

## §25 devops-owned residue (re-verified at this tip)

Still pending devops cleanup at the owner's direction:
- `AGENTS.md` — 2 occurrences (:3, :150)
- `Makefile` — 3 (:1, :4, :13)
- `.opencode/opencode.jsonc` — 3 (:29–31)
- `.opencode/agents/` — root.md:2 · devops.md:64 · concept.md:2,25–27,74
  · design.md:21 · architect.md:12,28 · worker.md:201
- `scripts/session.sh` — 1 (:2)
- Runtime artifacts: `bleak-node.db`, `bleak-node.db-wal`,
  `bleak-node.db-shm` (shows modified in the worktree — untouched),
  `data/logs/activity.log`

Plus: `docs/DESIGN.md` historical lines :15, :3783, :4965, :6494 carry
the legacy name (design-owner residue, outside the §25 devops list —
the 221 worker's edit was denied; sanctioned in-place substitution still
pending).



### Bleak-node sweep (§23.1 — items 1–5)

| Item | Verdict | Evidence (landed pass-10 state at the v51 landing) |
| --- | --- | --- |
| 1. The pinned repo-wide search returns ZERO occurrences outside the devops-owned files, Concept.md and DESIGN.md's §23 self-references; every residual listed with file:line | **PASS** | Re-run this round (case-insensitive, all spellings; gitignored dirs excluded): **60 content hits, all classified** — devops-owned **20** (§2 below), Concept.md **9** (excluded per §23.1(ii-b): `:859, 1690, 1692, 1694, 1707, 1712, 1782, 1797, 1800` — the spec's self-references), DESIGN.md **24** (4 historical lines `:15, :3783, :4965, :6494` + 20 §23 self-references, excluded per §23.1 rule 4), process-owned session records (see §2). **Worker-editable scope: ZERO hits** — the worker sweep of 221 is still complete at the current tip, and the concurrent DOCS-INDEX edits introduced no drift (`docs/DOCS-INDEX.md`: zero occurrences). Test pin (green, this run): `sweep.test.ts` "zero occurrences repo-wide in the sweepable scope (§24.1.1, exclusions per §23.1)" |
| 2. All tests stay green (no dangling imports/config) | **PASS** | Full suite green this run (§4) |
| 3. No legacy bleak functionality ported; the §7-gated legacy product stays; the `ApiError` prefix reads `api <status> …` | **PASS** | The §7 flag is intact: `lib/notext/flags.ts:40–41` (`PUBLIC_PRODUCT=bleak` → `PRODUCT='bleak'`) + the `LEGACY_ROUTES` gate (`:58`) with the `nt.gate.*` notice keys untouched. `packages/api-client/src/errors.ts:7,32` compose the neutral `api ${status} on ${endpoint}` / `api unreachable on ${endpoint}`; the sweep test "the ApiError/NetworkError prefixes are the service-neutral `api …` forms" is green |
| 4. The env vars are renamed consistently (`NOTEXT_NODE_URL` / `VITE_NOTEXT_NODE_URL`) | **PASS** | Source: `lib/config.ts:8` (`VITE_NOTEXT_NODE_URL`), `vite.config.ts` (`process.env.NOTEXT_NODE_URL \|\| 'http://localhost:8080'`, 2 occurrences), `.env.example` rows; the sweep test "the neutral renames survive" + "no dangling references: no source file reads the old identifiers" pin all of it (green, this run) |
| 5. The runtime artifacts were reported, not deleted or renamed | **PASS** | All four still present this round: `bleak-node.db`, `bleak-node.db-wal`, `bleak-node.db-shm` (repo root; `-shm` shows as modified in the worktree — runtime state, never staged) and `data/logs/activity.log` |

### Address matrix (§23.2 — items 6–10)

| Item | Verdict | Evidence |
| --- | --- | --- |
| 6. `agentAddressUrl`: DEV → `http://localhost:8080/a2a/<s>`; STAGE → `http://0.0.0.0:8080/a2a/<s>`; PROD → `https://<slug>.notext.me/` (trailing `/`); no `:5173` address compose remains | **PASS** | `lib/config.ts:50–58` — the exact three rows over `NOTEXT_NODE_PORT = 8080` (`:28`) + `A2A_BASE_DOMAIN` (`:19`), `encodeURIComponent(slug)`; unit table green (`notext-agent-address.test.ts` describe "the §23.2 resolver unit table"). The only `:5173` literals left are `config.ts:25`'s retired-constant comment and the legacy gated product's QR origin fallback (`profile/qr.ts:25` — a separate product surface, sanctioned by the test's disclosure at `notext-agent-address.test.ts` "no :5173 address compose remains") |
| 7. `agentCardUrl`: DEV/STAGE → the hub card on 8080; PROD → `https://<slug>.notext.me/.well-known/agent-card.json` (https pinned) | **PASS** | `lib/config.ts:67–79` — the same matrix + the pinned card path; unit table green (DEV/STAGE/PROD rows) |
| 8. The three consumer sites compose through the resolvers | **PASS** | Site 1 the Sessions header link — `harness/+page.svelte:297` (`headerUrl = agentAddressUrl(currentAgent.slug, MODE)`); site 2 the IdentityCard address link + copy — `IdentityCard.svelte:86` (`domainUrl`) with the copy value = the same composed URL; site 3 the IdentityCard "Agent Card" link — `IdentityCard.svelte:98` (`cardUrl = agentCardUrl(agent.slug, MODE)`). No other consumers exist (verified by search: `agentAddressUrl|agentCardUrl` appear only in `config.ts` + these two files). Source pins + unit green (`notext-agent-address.test.ts` describe "the three compose sites consume the resolvers") |
| 9. The three modes verified per the NODE_ENV mapping | **PASS** | `flags.ts:43–47` — `MODE = resolveMode(PUBLIC_NODE_ENV, VITE_NODE_ENV, import.meta.env.DEV)` (source pin green); the per-environment unit rows (dev default → DEV/LOCAL row; `PUBLIC_NODE_ENV=STAGE` → STAGE/DEVELOP row; no-var build → PROD row) are green in `notext-agent-address.test.ts` describe "NODE_ENV → MODE → the matrix row". The manual three-run acceptance step is the owner's (recorded in §23.8.9) |
| 10. The JsonModal JSON view still renders the fetched card; no composed address in the modal | **PASS** | The data path is unchanged (`agents/+page.svelte` wires `loadCard={() => notext.agentCard(agentSlug)}` — a same-origin client fetch); the pins "the View JSON data path stays the same-origin client fetch" + "JsonModal composes no address" are green |

### Security block (§23.3 — items 11–17)

| Item | Verdict | Evidence |
| --- | --- | --- |
| 11. The block order token → connection → security → language → log out; Subdomain panel + its four keys gone; i18n parity passes | **PASS** | `SettingsView.svelte` render order `TokenPanel → ConnectionPanel → SecurityPanel → LanguageSetting → .logout-row` (`:386–418`); `SubdomainPanel.svelte` does not exist (file gone, no references — the sweep pin "the SubdomainPanel is DELETED" is green); the four `nt.settings.subdomain.*` keys are gone from both dictionaries (search: only the landing's different `landing.sim.*` keys mention the word); the six `nt.settings.security.*` keys carry the verbatim EN/RU copy (`en.ts:939–945`, `ru.ts:932–938`); the i18n parity test is green with the reduced union |
| 12. The block lists ALL server-side tokens oldest first with the `YYYY-MM-DD HH:MM` stamp (full ISO in the title) + the PRIMARY chip | **PASS** | `SecurityPanel.svelte` — rows render the served order (`:177–202`), `createdLabel` composes `iso.slice(0,10) + ' ' + iso.slice(11,16)` with the full ISO in `title` (`:179, :83–86`), the chip renders only when `token.primary === true` (`:180–182`); test green |
| 13. Mint: POST → the plaintext shown ONCE in the inline reveal (warn line + click-to-copy + green check + announce); Done/unmount removes it; afterwards NO UI path displays it; the refreshed list gains the row, deletable via its id | **PASS** | `SettingsView.mintToken` (`:246–258`) — `minted` is memory-only component state (no custody write, nothing persisted, no custody `saveAgentToken` in the Security path) + the list re-fetch; `SecurityPanel` renders the reveal (`:128–165`: `nt.reveal.warn` line, the whole-field `<button>` copy row, the copy glyph → green check, the `role="status"` announce, no masking) and the Done dismiss; tests "mint: click → POST (no bearer) → the plaintext shown ONCE … NO custody write" and "Done dismisses the reveal — afterwards NO UI path displays the plaintext again" are green |
| 14. Revoke: DIRECT (no confirm); after the 204 the list re-fetches + the connection re-checks; idempotent 204 for an already-revoked/unknown id | **PASS** | `SettingsView.revokeToken` (`:264–277`) — no ConfirmDialog in the Security path, `tokenVersion += 1` (the ConnectionPanel re-checks) + `loadAgentTokens` re-fetch; `SecurityPanel` renders the 28px trash icon button per row with the interpolated `revoke_row` accessible name; tests "revoke: DIRECT … refresh-on-delete + the connection re-checks" and "idempotent 204" are green |
| 15. States: loading note; 401 → session cleared + `/login?next=…`; 404 → gone copy + `me` refresh; empty → the pinned empty copy with Mint reachable; network/unexpected → ErrorCard with the server's human message | **PASS** | `SettingsView.mapSecurityError` (`:223–237`) maps 401 → `redirectToLogin()` (`session.set(null)` + `goto('/login?next=/harness/settings')`), 404 → `nt.agents.danger.gone` + `refreshSession()`, else `humanMessage` (network → `nt.common.error.generic`); `SecurityPanel` renders the loading note / the empty copy / the ErrorCard; the loading note shows only on the FIRST fetch (`securityLoadedOnce`); tests green |
| 16. The block is unreachable without a web session; the three calls carry no `a2h_` material | **PASS** | The block renders only inside the session-guarded `SettingsView` (`$session === null` and `agents.length === 0` branches render the note/register CTA instead — `:377–384`); the three calls go out with NO explicit bearer (the httpOnly cookie session flows — `SettingsView` never passes a token; source pin green: "SecurityPanel wiring passes no custody/agent-token material — the panel imports no agentTokens module and the SettingsView calls are bearer-less") + the behavioral sweep test "every call … carries NO Authorization header" |
| 17. The api-client exposes the three methods + types per the contract; the UI hand-builds no request | **PASS** | `packages/api-client/src/notext/client.ts:257–296` — `listAgentTokens` (GET, envelope unwrap, nil-tolerant `?? []`), `createAgentToken` (POST → `TokenCreated`), `revokeAgentToken` (DELETE → `requestVoid`, both path params encoded), all in the session-surface pattern (optional `sessionToken?`); `types.ts:106–123` — `AgentToken {id, created_at, primary?}` / `TokenCreated {token, id, created_at?}`; the recording-fetch client tests pin URL/method/bearer/shape for all three + the 401/404 error mapping (`notext-client.test.ts` `:174–248`) |

### Centered content (§23.4 — items 18–19)

| Item | Verdict | Evidence |
| --- | --- | --- |
| 18. At ≥768px the Agents, Settings and /record columns are centered within the content area; the title stays flush; the visual content width is unchanged | **PASS** | The pinned rule on all three pages, inside the `@media (min-width: 768px)` block: `agents/+page.svelte:425–436` (`max-width: calc(760px + 2 * var(--nt-space-8)); margin-inline: auto`), `harness/settings/+page.svelte:34–45` (640px cap), `record/+page.svelte:374–386` (560px cap) — the whole `.page` column (title + content) capped and centered as one unit, the 64px side padding stays inside the cap (the width math `min(pane − 128px, cap)` is byte-identical; only the position changed). `/record` has no left panel — the same rule centers it in the viewport |
| 19. Below 768px nothing changed; the pass-2/5 margins, the no-page-scroll pane rule and the §18.4a closed-toggle clearance still hold | **PASS** | The centering rule lives ONLY inside the ≥768px MQ (below it the pages keep the §14.2.1 full-width + 16px padding — source-verified); the pass-2/5 margin and no-scroll pins are green in the full suite (`session-scroll.test.ts`, `app-height.test.ts`, `notext-shell.test.ts`, `keyboard-viewport.test.ts`) — the full suite ran green this round |

### Sessions icon (§23.5 — item 20)

| Item | Verdict | Evidence |
| --- | --- | --- |
| 20. The header icon (both branches) and the agent-turn avatar render the pixel agent; the gradient disc/ring is gone; `GradientLogo` has zero Sessions occurrences; /login + the empty-state mascot unchanged | **PASS** | `AgentHeader.svelte:37` and `:42` — `<span class="icon"><BleakMascot size={20} idle={false} /></span>` in the link and plain branches (the `GradientLogo` import is gone); `MessageTurn.svelte:65` — `<BleakMascot size={20} idle={false} />` in the agent-turn avatar. Search: `GradientLogo` has ZERO occurrences under `lib/components/notext/sessions/` and `routes/harness/` (the intro page mounts BleakMascot, not GradientLogo); `/login` still renders `GradientLogo` (unchanged, outside Sessions); the empty-state mascot stays the 96px `BleakMascot` (`ChatEmptyState.svelte:260`) |

### Regression guards (§23.8 items 21–24)

| Item | Verdict | Evidence |
| --- | --- | --- |
| 21. The pass-8 resolver consumers re-point cleanly (header machinery, the IdentityCard display text + trailing-`/`, the sanctioned-rewrite tests updated) | **PASS** | `AgentHeader.svelte:36` keeps the §18.5a machinery (`target="_blank" rel="external" title={url} aria-label`); `IdentityCard.svelte:85` keeps the canonical display text `domain = ${agent.slug}.${A2A_BASE_DOMAIN}` (§22.1.2 — only the href/copy are mode-resolved) and the PROD address keeps the explicit trailing `/` (`config.ts:57`, the §21.1.2 composition); the sanctioned-rewrite expectations are pinned in `notext-agent-address.test.ts` + `notext-sessions-page.test.ts` (green) |
| 22. The Subdomain removal does not break the `/harness/token` deep-link nor any `#token`/`#connection` anchor | **PASS** | The deep-link machinery is untouched: `/harness/token` renders `SettingsView` with `focusToken` → the `#token` scrollIntoView on mount (`SettingsView.svelte:364–367`) + the Restore-button focus (`focusRenew` on `TokenPanel`, `:395`); the `#token` anchors survive (`AgentHeader.svelte:50`, `harness/+page.svelte:66`, `agents/+page.svelte:62`); the block-order change does not move the token panel (it is still first) |
| 23. The Security block's styles follow the §13.0 icon-button contract and the §6 token guard | **PASS** | `SecurityPanel.svelte` styles — the 28px icon button on a 16px SVG (`:400–427`, hover bg + brighter text, opacity .6 disabled, §7 focus ring on every control), the panel shell = the TokenPanel construction (`--bg-surface`, 1px `--border-default`, `--nt-radius-card`, `--nt-space-5` padding), the warning line = `--danger` 14px (§13.5.3), the chip = the StatusChip neutral family; ZERO raw hex (the §2.4 token-discipline sweep tests are green over all of `src/`) |
| 24. The §22.11 intro-disable pins, the §21/§22 question/glue/rewording content and the pass-7/8 rotation remain intact | **PASS** | The sweep and centering touched none of those surfaces (source-verified: no diffs to the intro/empty-state/question modules); the §22.11 unreachability pins (`notext-intro-page.test.ts`), the 48-question rotation + glue pins (`notext-questions.test.ts`, `notext-empty-state-copy.test.ts`) and the rewording pins are green in the full suite |

## 2. The §25 devops-owned residue list — RE-VERIFIED against the current repo state

The re-run of the pinned repo-wide search confirms the devops-owned list
**exactly as reported by the 221 sweep (`535b5b80`) and expected by
§23.1(ii)** — 20 occurrences in 5 files, unchanged since the sweep
(nothing added, nothing cleaned yet — the devops cleanup is still
pending at the owner's direction):

| File | Occurrences | Lines |
| --- | --- | --- |
| `AGENTS.md` | 2 | 3, 150 |
| `Makefile` | 3 | 1, 4, 13 |
| `.opencode/opencode.jsonc` | 3 | 29, 30, 31 |
| `.opencode/agents/root.md` | 1 | 2 |
| `.opencode/agents/devops.md` | 1 | 64 |
| `.opencode/agents/concept.md` | 5 | 2, 25, 26, 27, 74 |
| `.opencode/agents/design.md` | 1 | 21 |
| `.opencode/agents/architect.md` | 2 | 12, 28 |
| `.opencode/agents/worker.md` | 1 | 201 |
| `scripts/session.sh` | 1 | 2 |
| **Total** | **20** | |

**Runtime artifacts (report-only, never touched by workers):**
`/workspace/bleak-node.db`, `/workspace/bleak-node.db-wal`,
`/workspace/bleak-node.db-shm` (repo root; `-shm` shows as modified in
the worktree — runtime state, never staged by any commit) and
`/workspace/data/logs/activity.log` (present).

**Concept-owned (report-only, excluded from the zero-count per
§23.1(ii-b)):** `docs/Concept.md` — 9 occurrences (`:859, 1690, 1692,
1694, 1707, 1712, 1782, 1797, 1800` — the pass-9 spec text's
self-references).

**Design-owned residue beyond the §23 self-reference exclusion
(disclosed, see §3):** `docs/DESIGN.md` — 4 historical lines (`:15,
:3783, :4965, :6494`) still carry the legacy references; the §23
amendment's own 20 self-references are excluded by rule.

**Process-owned (new since the sweep, expected — committed session
records):** `docs/sessions/3647f949.md:13`, `docs/sessions/98375dd3.md:13`,
`docs/sessions/e5057764.md:16`, `docs/sessions/9e6a5f3e.md:16`,
`docs/sessions/535b5b80.md:6,13`, `docs/sessions/10c8b797.md:13` —
historical session reports that name the legacy repo/sweep; never in the
worker's edit scope.

## 3. Deviations / notes found

1. **The §24.7-vs-§24.6 quirk remains as written** (disclosed): the
   Concept §24 preamble points at "§24.7", the acceptance section is
   §24.6. DESIGN §23's header records the same quirk with §24.6 as
   authoritative. Per this task's constraint the owner text is committed
   verbatim — no authored change was made.
2. **DESIGN.md's four historical bleak-node lines were never
   substituted** (§23.1(i) sanctioned the in-place identifier
   substitution for `:15, :3783, :4965, :6494`): the 221 worker reported
   the edit as denied (process marked DESIGN.md not-mine), so the four
   lines ride into this landing unchanged. They are residue in
   design/docs territory — NOT part of the devops §25 list; the §23
   self-reference exclusion does not cover them. Flagged here for the
   process/concept to route (a later docs pass or a devops/owner cleanup).
3. **The `:5173` literal in `profile/qr.ts:25` is NOT an agent-address
   compose**: it is the legacy gated product's persona-QR origin
   fallback (a separate §7-flagged product surface, pre-pass-10,
   untouched) — sanctioned by the test's disclosure in
   `notext-agent-address.test.ts`. Criterion 6 ("no `:5173` compose")
   holds for the address/card surface.
4. **svelte-check warnings unchanged from the baseline**: 10
   `state_referenced_locally` warnings in `JoinFlow.svelte` +
   `TokenGate.svelte` — pre-existing, byte-unchanged from the v49/v50
   baseline, unrelated to pass 10.
5. **DOCS-INDEX drift check (criterion's explicit concern): clean** —
   the concurrent DOCS-INDEX edits introduced zero legacy-name
   occurrences (the 221 re-pointing holds).
6. **The §23.1 items 1–5 table was restored in this close-out commit**: the curated process landing (1f36f7b + cb59ebf) replaced the original verbose header and dropped the items 1–5 checklist with it (disclosure: docs/bugs/v51-items15-loss.md); the section above is the worker's recorded evidence, tip reference adapted to the landed state. Record-keeping only — the substance is pinned by the sweep test.

## 4. Gate record (TZ §8.8)

Full run on this branch: `make lint && make test && make build`.

| Check | Result |
| --- | --- |
| `make lint` | **clean** (eslint . — no output) |
| `make test` (full suite) | **green — 2325 tests**: api-client 2 files / **80 tests** + web **104 files / 2245 tests** |
| `make build` | **green — 0 errors** (svelte-check **0 errors / 10 warnings** — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, byte-unchanged from the v49/v50 baseline; tsc --noEmit 0 errors; vite server+client builds 0 errors, adapter-static wrote `build`) |
| CI line vs the task-225 context baseline (80 + 2245 = 2325 / 104 web files + 2 api-client files) | **+0 tests / +0 files — identical** — verification-only: no product code, no tests added or modified |
| No product-code delta (verification-only) | **green** — this branch's tip equals `dev` tip `088fc09` in code; the working tree carries ONLY the uncommitted docs (Concept.md §24+§25, DESIGN.md §23) and session records, which this task lands |

## 5. Docs landing (this task's commit)

`git add docs/Concept.md docs/DESIGN.md docs/verification-v51.md` —
exactly three files, staged explicitly (never `git add -A`; the runtime
artifact `bleak-node.db-shm` is never staged): the owner's
**Concept.md** text as it existed uncommitted — its full uncommitted
diff is (a) the §0 pivot-summary reword ("live event networking on
bleak-node" → "on the legacy bleak backend", part of the §24.1 sweep's
owner-side prose), (b) the §12 decision-log entry **§12.aa** (pass 9,
with the §24/§25 pointers), (c) the full **§24** pass-9 spec (incl. the
§24.6 acceptance notes) and (d) **§25** (the devops-owned residue
decision); the design instance's **DESIGN.md** §23 pass-10 amendment as
it existed uncommitted (910 insertions, §23.0–§23.9, nothing else); and
this file. No authored changes to either doc (deviation 1 disclosed in
§3).

