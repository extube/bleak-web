# bleak-web — UI21 verification sweep v49 (UI21-05, verification-only)

Worker instance `22088e66` · 2026-12-07 · branch
`sub/22088e66-ui21-05-verify-sweep` (created from
`feat/22088e66-ui21-05-verify-sweep`, which the process branched from `dev`
tip `5c67cbe`). This sweep closes the **UI21 §21 pass-8 round**
(Concept §21 owner polish + Intro flow + subdomain round + DESIGN §22
amendment): it verifies the seven §21 frontend areas 1:1 against the
landed dev state and the **22 §22.9 acceptance items**
(tester-verifiable), re-checks the regression guards (pass-7 click path
incl. the native click through the rotation; pass-5 scroll rules incl.
the intro page; pass-4/6/7 items), confirms the **§22 backend
escalation** (no front-end implementation of the subdomain root landing
exists — the not-implemented pin green), records the round's CI line,
and lands the round's docs. **No product code and no test files
touched** — one-shot source reads, greps and gate runs are recorded
here, per the verification-only constraint of task card 218.

Method legend (as v45–v48): **S** = source inspection / landed-code
read, **T** = merged automated test (file — title, green in the sweep's
full run), **G** = one-shot grep/source check recorded here (not
committed as a test file).

Lineage (the pass-8 landing, four tasks squash-landed into `dev` on top
of the UI20-02 tip `adc7858`):

| Task | Worker | Landing commit | Scope |
| --- | --- | --- | --- |
| 214 | `3e179aa9` | `5018c2d` | §22.1–§22.3: the agents caption re-key + the address becomes a LINK through the §22.5.2 resolver; the Connection "Last check" corner (§22.2); the favicon = the BLEAK pixel agent (§22.3, both static SVGs, var()-literal `<style>`) |
| 215 | `38b9171b` | `d4b8230` | §22.4: the 3D cube question rotation (10 s Poller, visibility-skip, two-face grid solid — the sign pair MIRRORED per the §22.4.1 sanction); the structural glue (`.glue` nowrap, U+2060 retired); the Sessions→Chats rename (6 keys); the §22.4.4 rewording ({name} reinstated) |
| 216 | `ffe2de51` | `44c4bb9` | §22.5: the `agentAddressUrl(slug, mode)` resolver in `config.ts`, adopted at all THREE compose sites; the DEV→LOCAL copy rename; the STAGE→DEVELOP standing rule (recorded, zero occurrences); the Concept §22 backend NOT-implemented pin |
| 217 | `e326b964` | `5c67cbe` | §22.6–§22.7: the `/harness/intro` route + the `introSeen` custody module + the layout-boot first-run redirect; 3 interactive steps (chips→brief, A2A match demo, typewriter mock composer) + the 3px progress bar + skip-first + the hand-rolled confetti/fireworks finale; zero API calls |

The design pass `a7c33f95` produced DESIGN §22 against the live dev tip
`adc7858`; tasks 214–217 implemented it (as split by the process, not
the §22.10 single-task recommendation — disclosed below); this sweep
re-verified the landed state against the same §22.9 items (details §2).

Docs landing in THIS task's commit: the owner's **Concept.md §21** text
(the pass-8 round: the §12.y decision-log entry, §21.1–§21.7, §21.8
acceptance notes, and **§22** the escalated backend TODO) and the
design's **DESIGN.md §22 pass-8 amendment (§22.0–§22.10, incl. the
§13.1/§18.5/§21.2/§21.5/§21.6 supersession pointers)** — both existed
uncommitted in the checkout and are committed **exactly as written**
(owner-authored / design-authored text; no rewrite) — together with this
file. No other doc edits.

---

## 1. Gate record (TZ §8.8 discipline)

Full sweep on this branch: `make lint && make test && make build`.

| Check | Result | Source |
| --- | --- | --- |
| `make lint` (this branch) | **clean** (eslint . — no output) | this session |
| `make test` (full suite, this branch) | **green — 2271 tests / 104 files**: api-client 2 files / **75 tests** + web **102 files / 2196 tests** | this session |
| `make build` (this branch) | **green — 0 errors** (api-client `tsc --noEmit` clean; svelte-check **0 errors / 10 warnings** — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, byte-unchanged from the v48 baseline, unrelated to §21; vite server+client builds 0 errors, adapter-static wrote `build`) | this session |
| CI line vs the v48 baseline (75 + 2122 = 2197 / 101 web files) | **+74 tests / +1 web file** — exactly the pass-8 work (the intro page suite + the resolver/address/glue/rotation/rename/favicon suites added by 214–217); zero failures | this session |
| No product-code delta (verification-only) | **green** — this branch's tip equals `dev` tip `5c67cbe` in code; the sweep's working tree carries ONLY the uncommitted docs (Concept.md §21+§22, DESIGN.md §22) this task lands | G |

No test was added or modified by this sweep. No product code touched.

---

## 2. AC sweep — DESIGN §22.9 acceptance criteria 1–22

**Verdict: 22/22 PASS** (items 20–21 are the documented manual smokes —
the structural/source guarantees are machine-verified, the live
geometric truths are the pre-event manual smoke, §4; item 21's
direction read additionally leans on the §22.4.1 sanctioned sign-pair
mirror, §3 D1). No FAIL items. §3 records the disclosed
interpretations and notes found.

Evidence base:
`apps/web/src/lib/config.ts`, `apps/web/src/lib/notext/emptyStateCopy.ts`,
`apps/web/src/lib/notext/introSeen.ts`, `apps/web/src/lib/notext/flags.ts`,
`apps/web/src/lib/components/notext/sessions/ChatEmptyState.svelte`,
`apps/web/src/lib/components/notext/agents/IdentityCard.svelte`,
`apps/web/src/lib/components/notext/settings/{ConnectionPanel,SubdomainPanel}.svelte`,
`apps/web/src/routes/harness/{+layout,+page}.svelte`,
`apps/web/src/routes/harness/intro/+page.svelte`,
`apps/web/static/{favicon.svg,icons/icon.svg,manifest.webmanifest}`,
`apps/web/src/app.html`; tests `notext-agent-address.test.ts`,
`notext-agents-page.test.ts`, `notext-settings.test.ts`,
`notext-sessions-page.test.ts`, `notext-shell.test.ts`,
`notext-dev-login.test.ts`, `notext-intro-page.test.ts`,
`notext-intro-seen.test.ts`, `notext-storage-inventory.test.ts`,
`sweep.test.ts`, `notext-tokens.test.ts` — all green in the sweep's
full run.

### A — Agents caption + link (§22.1, items 1–3)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 1 | `nt.agents.domain.caption` reads "The public address of your agent" / «Публичный адрес твоего агента»; the nginx sentence is gone everywhere | **PASS** | S: en.ts:871 / ru.ts:863 — the exact §22.1 values; G: zero `nginx`/`public home` occurrences in any harness-facing copy (the settings `nt.settings.subdomain.caption` is the PRE-EXISTING settings-panel caption, a different surface, byte-unchanged by pass 8). T: notext-agents-page `pass 8 §22.1 — the domain caption + the address link` describe green |
| 2 | The IdentityCard's address is a real `<a>` (target=_blank rel=external, title = the composed URL, aria-label = `nt.agents.domain.open`); copy copies the SAME URL; the href resolves via §22.5.2 — `https://<slug>.notext.me/` in STAGE/PROD, the localhost form in DEV | **PASS** | S: IdentityCard.svelte:247–255 — `<a class="mono domain-text" href={domainUrl} target="_blank" rel="external" title={domainUrl} aria-label={domainOpenLabel}>{domain}</a>` + `<IconCopyButton value={domainUrl} …>` (the copy button carries the RESOLVER URL, the §22.1.2 "same composed URL"); :82–83 — the display keeps the canonical `${slug}.${A2A_BASE_DOMAIN}` text, the href is `agentAddressUrl(agent.slug, MODE)`. T: notext-agents-page :245–255 + :993 (the LOCAL href + the copy-equals-resolver pins) green |
| 3 | The `notext.me` literal exists ONLY in `lib/config.ts` (the IdentityCard literal converted; the sweep pin updated) | **PASS** | S: config.ts:18 `A2A_BASE_DOMAIN = 'notext.me'` — the ONE construction literal; IdentityCard composes `${agent.slug}.${A2A_BASE_DOMAIN}` (:82, the shared source, no inlined domain). G: the remaining `notext.me` strings in src are (a) i18n COPY templates (`{slug}.notext.me` inside translation values — translation copy, not construction, per the §18.5a rule) and (b) the pre-existing landing art comments; zero construction templates outside config.ts. T: sweep.test.ts:690 — `the domain literal lives in EXACTLY ONE source file` (the §22.1.3 agents/ exclusion LIFTED) green; :718 — the three compose sites consume the resolver green |

### B — Connection last-check (§22.2, item 4)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 4 | The timestamp sits at the section's TOP-RIGHT corner (title's line; wrapped right-aligned below at ~320px), 13px tertiary, title = the full timestamp; the chip + "Check again" row unchanged beneath; no layout shift when absent | **PASS** | S: ConnectionPanel.svelte:84–89 — the `.panel-head` flex row (title + the conditional `.checked` span) above the unchanged `.row`; :112–118 — `display: flex; align-items: baseline; justify-content: space-between; gap; flex-wrap: wrap` (the head wraps at ~320px: title first, the timestamp right-aligned below); :132–137 — `.checked` 13px / `--text-tertiary` / `overflow-wrap: normal` (never mid-value); the conditional kind unchanged (`checkedAt !== null && status !== 'loading'` :86); `.row` keeps the chip + the `margin-left: auto` check button (:138–141). T: notext-settings `pass 8 §22.2 — the Connection last-check corner` describe green (:793–810 — the header-row position pin, the loading-absent pin, the no-ghost-slot pin) |

### C — Favicon (§22.3, items 5–6)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 5 | `favicon.svg` + `icons/icon.svg` render the BLEAK pixel agent on the `#1A1C20` plate — NOT the caret; the rect data mirrors `BLEAK_FIGURE`; the internal `<style>` resolves every `var()` | **PASS** | S: both static SVGs carry the 7 BLEAK_FIGURE fill-groups with BYTE-EQUAL rect coordinates to `bleakFigure.ts:29–82` (verified group-by-group: hair 3, face+monocle-interior 2, eye+mouth 2, visor ring 4, torso/lapels 4, collar/shirt 2, tie 1 — 18 rects on the `#1A1C20` plate, viewBox 0 0 32 32, crispEdges); the internal `<style>` declares the five token variables with the LITERAL values of §22.3.2 (`--color-art-skin-1:#EEECB4` — the re-derived `color-mix(in srgb, #E8E000 25%, #f0f0f0)`); the "update both together" source-coupling comment is in BOTH files. T: sweep.test.ts `sweep: the favicon assets (DESIGN §22.3)` describe green (the mirror + the literal-values pins) |
| 6 | `app.html`'s three link tags + `manifest.webmanifest` path-unchanged; no PNG assets, no new dependencies | **PASS** | S: app.html:7–9 — the three `<link>` tags carry the SAME hrefs; manifest.webmanifest:11–24 — the two entries still point at `/icons/icon.svg`. G: no PNG icon asset under `static/`; the landing diff of 214 touched NO dependency manifest. T: sweep.test.ts:851 (the no-PNG pin) green; the full run's lockfile/manifest sweeps green |

### D — Sessions empty state (§22.4, items 7–12)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 7 | The caption reads per §22.4.4 with `{name}` (name, else slug) in BOTH locales; the three owner deltas in effect; questions/capitals/`?`/double-quotes unchanged | **PASS** | S: emptyStateCopy.ts:48–52 — CAPTION_EN `Hi! I'm {name}. I can help you quickly find useful contacts, new acquaintances or suitable business partners! For example: "{question}"` / CAPTION_RU verbatim («партнеров» spelling preserved); :80–97 — the two-arg `emptyStateCaptionParts(locale, agentName)`, the name slot filled BEFORE the split, head/lead/outro; +page.svelte:73–75 — `agent?.name && agent.name !== '' ? agent.name : agent?.slug` (the IdentityCard fallback rule) fed at :161. T: notext-sessions-page :1420–1466 — the EN and RU verbatim render tests green (both locales verified); the pass-7 capitals/`?`/double-quote carries-over green in notext-questions |
| 8 | The glue is structural: a `white-space: nowrap` element wraps the lead AND the question element; NO U+2060 anywhere in src; the invariant is head + lead + q + outro | **PASS** | S: ChatEmptyState.svelte:263–280 — `{head}<span class="glue">{lead}<span class="rotator">…<button class="empty-question face">{faceA}</button>…</span></span>{outro}` (the glue span wraps lead + rotator, the buttons inside); :329–331 — `.glue { white-space: nowrap; }`; the question resets via `.rotator`/`.face { white-space: normal }` (:338, :373); emptyStateCopy.ts:65–66 — LEAD_EN/LEAD_RU (`For example: "` / `Например: "`), the colon AND the opening quote inside the lead; :104–111 — the invariant `head + lead + q + outro`. G: zero U+2060 / zero `QUOTE_GLUE` anywhere in src. T: notext-sessions-page `§22.4.2 — the structural glue (source pins)` describe green (:1895+, incl. `NO U+2060 and NO QUOTE_GLUE remain` :1918); the markup-adjacency pin :1453 green |
| 9 | The question button remains the ONLY interactive element; the §21.1 stacking pins intact; the pass-7 native-click tests green with the button inside the rotating face | **PASS** | S: ChatEmptyState.svelte:292–299 — `.empty-overlay` z-index 2 / pointer-events none (the §21.1 fix intact); :386–397 — `.empty-question { pointer-events: auto; … }` (the ONLY auto); :271–279 — both faces are real `<button>`s with `onclick={() => onask(faceA/faceB)}`; +page.svelte `.transcript-area { isolation: isolate }` carried over. T: notext-sessions-page — the §21.1 numeric z-index pins, the `the overlay hosts the question button ONLY` structural pin (:755), and the NATIVE `button.click()` live-wiring tests (the pass-7 pins, now targeting the rendered face button) all green in the full run |
| 10 | The question changes every 10 s while visible (two intervals → two changes); hidden ticks SKIP (no queue); the interval stops on unmount | **PASS** | S: ChatEmptyState.svelte:227–243 — `new Poller({ intervalMs: 10_000, tick })`, the tick returns early when `document.visibilityState !== 'visible'` (NO visibilitychange refresh — hidden tabs accumulate nothing; two face slots only, so no queue); :245–252 — `poller.start()` on mount, `poller.stop()` + timer cleanup in the effect teardown. T: notext-sessions-page `§22.4.1 — the 3D cube question rotation (10 s Poller, visibility-skip, role swap)` describe green (fake-timer two-changes, hidden-skip, unmount-stop) |
| 11 | CSS 3D flip on a `preserve-3d` solid with `backface-visibility: hidden` faces; only the question element animates; no mid-flip layout shift; exactly one face at rest | **PASS** | S: :346–351 — `.faces { display: grid; transform-style: preserve-3d; transition: transform 600ms cubic-bezier(0.4,0,0.2,1) }`; :370–378 — `.face { grid-area: 1/1; backface-visibility: hidden; transform: rotateX(0deg) translateZ(var(--face-d)) }` / `:not(.front) → rotateX(90deg) translateZ(...)`; the head/lead/outro are static siblings in the caption (the rotator holds only the question text); `--face-d` = half the measured `offsetHeight`, re-measured per pair change (:180–190). T: notext-sessions-page — the mid-flip mechanics test (:1726), the DOM-identity/no-re-render pins for head/lead/outro (:1090), the shared-cell no-layout-shift pins green |
| 12 | `prefers-reduced-motion: reduce` → instant swap + static celebration particles | **PASS** | S: ChatEmptyState.svelte:406–410 — the explicit `@media (prefers-reduced-motion: reduce) { .faces { transition: none } }` companion (the base.css catch-all covers keyframes); intro/+page.svelte — `prefersReducedMotion()` collapses the typewriter to an instant fill + reply (:129–137) and the celebration runs once, bounded. T: notext-intro-page + notext-sessions-page reduced-motion pins green; base.css catch-all suite green |

### E — Chats rename (§22.4.3, item 13)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 13 | All six keys read Chats/Чаты derivatives; the title is "Chats · notext" («Чаты · notext»); "New chat" UNCHANGED; the excluded auth-session strings byte-unchanged; key NAMES unchanged (the parity set gains only the intro keys) | **PASS** | S: en.ts:691/699/701/702/766/785 + ru.ts:683/691/693/694/760/778 — the six §22.4.3 keys re-valued exactly per the table; en.ts:695 'nt.shell.nav.newchat': 'New chat' / ru.ts:687 'Новый чат' byte-unchanged; the exclusions (`nt.login.dev.working` 'Issuing the session…', `nt.errors.unauthorized`, `landing.steps.find.desc`, the token-note) byte-unchanged (G: verified against the §22.4.3 exclusion list). T: notext-shell :769/:779 (the no-collision + the list-label pins) green; i18n.test.ts parity green (the same key sets both locales; the delta = the 24 intro keys + `nt.agents.domain.open`) |

### F — Modes + LOCAL resolve (§22.5, items 14–15)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 14 | The DevAuthScreen badge/hint read LOCAL; no DEV/STAGE user-visible string remains; code identifiers unchanged | **PASS** | S: en.ts:730 'LOCAL — simulated GitHub login', :732–733 'Local mode — the hub issues a real session for this login without GitHub (POST /api/auth/dev-login).'; ru.ts:723 'LOCAL — симуляция входа GitHub', :725–726 'LOCAL-режим — хаб выдаёт настоящую сессию…' (the §22.5.1 values verbatim, EN "Local mode" wording per the design table). G: zero user-visible DEV/STAGE strings remain (the dictionaries are the complete user-visible surface); flags.ts `Mode`/`MODE`/`modeUrlMode` and the `nt.login.dev.*` key NAMES byte-unchanged. T: notext-dev-login :207/:352 (the LOCAL badge pins) + notext-agent-address :154–191 (the rename + no-DEV/STAGE-remainder sweep) green |
| 15 | The header link, IdentityCard link and SubdomainPanel all resolve per mode; unit tests pin the resolver; no subdomain template outside config.ts; the Agent Card sites untouched | **PASS** | S: config.ts:48–53 — DEV → `http://localhost:5173/a2a/${encodeURIComponent(slug)}` (the pinned dev-server port, no env var), STAGE/PROD → `https://${slug}.${A2A_BASE_DOMAIN}/` (the explicit trailing `/`); the three consumers: +page.svelte:295 (header), IdentityCard.svelte:83, SubdomainPanel.svelte:41 (display+copy — the scheme-free resolver form, `localhost:5173/a2a/<slug>` in LOCAL); the card URLs (`/a2a/{slug}/.well-known/agent-card.json`, SubdomainPanel:45, IdentityCard:89–91) byte-untouched. T: notext-agent-address — the resolver unit table (:64+, incl. `PROD → byte-identical to STAGE — the production links are UNTOUCHED` :81), the three-compose-sites source pins (:98), the config.ts-only pin (:88) green |

### G — Intro (§22.6/§22.7, items 16–19)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 16 | `/harness/intro` renders inside the harness shell with the step/3 progress bar and the skip button visible + FIRST in tab order from step 1 | **PASS** | S: routes/harness/intro/+page.svelte exists (a child of the harness layout — the guard + sidebar chrome stay); :193–211 — the `header.top` holds the progress bar (`role="progressbar"`, aria-valuemin/max/now, the fill = `(step+1)/3 × 100%`, 300ms ease) and the skip button FIRST in the DOM (the first tab stop, from step 1); login.ts:41–47 — `/harness/intro` joined the typed `HarnessRoute` union (not a login next-path). T: notext-intro-page `§22.7 the progress bar + skip (from step 1)` describe green |
| 17 | No flag → redirected on ANY harness entry; skip/finish write the flag (introSeen.ts the ONLY writer) → `/harness`; with the flag the redirect never fires | **PASS** | S: introSeen.ts:30–45 — `hasSeenIntro`/`markIntroSeen` (per-user `notext.introSeen.<userId>`, best-effort try/catch, reads-as-not-seen on failure); +layout.svelte:225–242 — after `ready = true`: flag absent AND path ≠ /harness/intro → `goto(resolve('/harness/intro'), { replaceState: true })` (fires on every harness entry, post-registration landing included; the layout never touches storage directly); intro/+page.svelte:156–167 — skip and finish both `markIntroSeen(userId)` → `/harness`. T: notext-intro-page `§22.6 the layout-boot redirect` describe green (absent-flag redirect, flag-present no-redirect, the exit paths); notext-intro-seen (the custody unit suite) + notext-storage-inventory (introSeen.ts named the only writer of the family) + sweep.test.ts:315 (the six-writer inventory incl. introSeen) green |
| 18 | Step 1 chips toggle + feed the brief, Next enables on ≥1 pick; step 2 three cards one at a time + the two buttons + the result line; step 3 typewriter fill + mock reply — ZERO network calls on the route | **PASS** | S: intro/+page.svelte — :58–68 (toggleChip, `aria-pressed`, the brief list assembles), :180–185 (nextFromStep1 guards `picked.length === 0` with `aria-disabled` :247), :74–93 (matchIndex advances card-by-card, `interesting` stack, the result line :272), :129–148 (the 30ms/char typewriter into the `aria-hidden` mock composer div, the reply bubble on completion, NOTHING sent); the page performs zero fetch/API calls (all copy is `nt.intro.*`, the samples hardcoded, the flag localStorage). T: notext-intro-page `§22.7 step 1/2/3` describes green, incl. the fetch-spy no-`fetch` assertion |
| 19 | The step `<h2>` receives focus on step change; the progress bar exposes the step aria-label; all controls are real buttons | **PASS** | S: :169–178 — `advance()` → `tick()` → `headingEl?.focus()` on every step change (the initial render does NOT steal focus — the skip button stays the first tab stop); :198–205 — the progressbar aria-label = `nt.intro.progress.label` ("Intro step {step} of {total}"/«Шаг интро {step} из {total}»); every interactive control is a `<button>` (chips `aria-pressed`, match buttons, skip, next, start). T: notext-intro-page a11y pins green |

### H — Regression guards (items 20–22)

| AC | Check | Result | Evidence |
| --- | --- | --- | --- |
| 20 | The 320px smoke (documented, not automated): BOTH locales, the longest entries, the quote never alone, the colon never alone, lead + quote + first word as one unit | **PASS (structural; live truth = the manual smoke, §4)** | The guarantee is now STRUCTURAL: the `.glue` nowrap span removes the break opportunities inside lead + rotator for ALL engines (the §22.4.2 argument — there IS no text-node↔inline-element boundary outside the span), and the unit is far shorter than the ~272px content width at 320px, so an `overflow-wrap` escape hatch can never fire on it. The happy-dom limitation (no real line-break computation) keeps the LIVE verification the documented manual smoke — unchanged from v45–v48 |
| 21 | The rotation smoke: the flip reads DOWNWARD on device; the sign pair mirrored if needed, recorded | **PASS (pending the on-device read; the sanctioned mirror recorded, §3 D1)** | The implementation ships the §22.4.1-MIRRORED pair (ChatEmptyState.svelte:32–42 + :352–356 — the component comment pins the reasoning: the design's literal reference pair reads UPWARD per the CSS rotateX matrix, so the mirrored pair `rotateX(+90deg)` child / `rotateX(-90deg)` parent ships; the acceptance is behavioral). The final direction confirmation is the pre-event manual smoke (§4) |
| 22 | Pass-5/4/6/7 items intact EXCEPT the sanctioned rewrites; no API/dependency changes; the backend landing NOT implemented | **PASS** | T (full run): notext-sessions-page the pass-5 describes (the `.md` `overflow-wrap: anywhere` pins, the bounded chain, the appHeight trio) + the §18.5a–d pass-4 describes (the header-link override now pinned in its NEW §22.5.2 root-path/LOCAL form :461–479, drawer geometry) + the pass-6/7 items green except the §22 sanctioned rewrites (the caption templates, the glue pins, the parts signature, the IdentityCard literal, the 9 re-valued keys); the pass-5 scroll rules hold on the NEW intro page too (the intro renders in the harness `.pane` — the existing scroll container; the page adds no second scroll, intro/+page.svelte:351–362 comment + `.page` min-height: 100%). G: the 214–217 landing diffs touch zero `packages/` API surfaces and zero dependency manifests; the send path uses the exact existing endpoints. T: notext-agent-address :214–232 — `Concept §22 — the backend root landing is ESCALATED, NOT implemented (pin)` green (§3 E1) |

---

## 3. §21.8 acceptance notes + disclosed interpretations/notes

**§21.8 notes — each addressed (all PASS):**

- **The 10-second rotation pauses on a hidden tab (no queue buildup)
  and does not re-render the rest of the caption:** PASS — the Poller
  tick is a no-op while `visibilityState !== 'visible'` (hidden tabs
  accumulate NOTHING; only two face slots exist, so a skipped tick can
  never stack a queue; on return the next change fires at the first
  tick ≤10 s later), and only the rotating solid's question faces
  re-render — the intro head, lead and outro are static siblings
  (machine-pinned by the DOM-identity tests).
- **The cube-flip is smooth (CSS 3D transform, no layout shift):**
  PASS — `preserve-3d` + a 600ms cubic-bezier transition on the
  transform; both faces share one grid cell whose height is the MAX of
  the two questions' natural heights, so nothing shifts mid-flip or
  across swaps.
- **The caption line-breaking rules hold at the narrowest phone
  widths:** PASS structurally (the `.glue` nowrap unit — the colon and
  the opening quote live INSIDE it with the question's first word; the
  unit cannot exceed the 320px line); the live confirmation is the
  manual smoke (§4), per the established happy-dom limitation.
- **The intro steps are keyboard-accessible and skippable at any
  point:** PASS — every control is a real `<button>`; the skip ghost is
  the FIRST tab stop and visible from step 1 (the dedicated escape
  hatch; Esc intentionally does nothing per §22.7 a11y); each step's
  `<h2>` receives focus on change.
- **The LOCAL-mode redirect does not affect production subdomain
  links:** PASS — the resolver's STAGE/PROD branch is byte-identical to
  the pre-pass-8 links modulo the explicit trailing `/`
  (`https://<slug>.notext.me/`), unit-pinned per mode; only the DEV
  runtime resolves to the localhost form.
- **No backend/API changes:** PASS — zero `packages/` or API-client
  changes in the 214–217 landings; the intro performs zero network
  calls (fetch-spy pinned); the parity test shows the i18n delta is
  exactly the §22.8 table (9 re-valued + 25 new + 0 removed).

**Disclosed interpretations / deviations (all sanctioned — no
product-code changes in this sweep):**

- **D1 — the rotation sign pair is MIRRORED (task 215, sanctioned by
  §22.4.1 itself):** the design's literal reference pair
  (`rotateX(-90deg)` incoming child / `rotateX(+90deg)` flipping
  parent) resolves — per the CSS rotateX matrix and the canonical cube
  top-face recipe — to the UPWARD read (outgoing exits above, incoming
  from below). §22.4.1 pinned the acceptance as BEHAVIORAL ("the
  outgoing exits downward, the incoming enters from above") and
  pre-sanctioned mirroring BOTH signs; the implementation ships the
  mirrored pair (ChatEmptyState.svelte:32–42, :376–378
  `.face:not(.front) → rotateX(90deg) translateZ(…)`, :354–356
  `.faces.flipping → rotateX(-90deg)`) with the reasoning in the
  component comment. The §22.9 AC 21 on-device smoke re-verifies the
  downward read (§4).
- **D2 — the SubdomainPanel display carries the scheme-free resolver
  form (task 216):** in LOCAL the panel shows
  `localhost:5173/a2a/<slug>` (the address the user can actually open
  locally; the canonical `slug.notext.me` form returns in STAGE/PROD) —
  exactly the §22.5.2 wording; the IdentityCard display conversely
  keeps the canonical `{slug}.notext.me` text while only the href is
  mode-resolved (§22.1.2). Both readings are the design's own, recorded
  here because the two surfaces deliberately differ.
- **D3 — the intro's "Next" buttons reuse the `nt.intro.step2.skip`
  key (task 217):** the §22.8 table defines no separate step-1/step-3
  "Next" key; the page renders every non-finale advance button from
  `nt.intro.step2.skip` ("Next"/«Дальше»). Copy-equivalent, one key
  fewer than a maximal reading — no behavioral difference; the step-1
  Next additionally carries `aria-disabled` while 0 picks.
- **D4 — the slicing deviated from the §22.10 recommendation:** the
  design recommended ONE worker task for §22.1–§22.7; the process split
  it into four (214 polish trio → 215 empty state → 216 modes/resolver
  → 217 intro), each with its own squash landing, staged so no broken
  i18n state ever existed on `dev` (the dictionary deltas landed within
  their consuming tasks). End state identical; recorded for lineage.
- **N1 — the pre-existing svelte-check warnings are unchanged:** 10
  `state_referenced_locally` notes (JoinFlow + TokenGate), byte-equal
  to the v48 baseline; pass 8 added none (the ChatEmptyState
  `state_referenced_locally` carry-over at :136–138 keeps its
  svelte-ignore).

**The §22 ESCALATION record (the backend TODO):**

- **Status: ESCALATED — confirmed NOT implemented on the front end.**
  The subdomain root landing (the light static HTML page served by the
  Go backend per the owner architecture decision 2026-12-07) is
  recorded verbatim as **Concept §22** and hand-off is the OWNER's (via
  the notext-node project, `/mount/notext-node` — read-only for this
  repo). No front-end worker picks it up (DESIGN §22.5.3).
- **The not-implemented pin is GREEN:** `notext-agent-address.test.ts`
  `Concept §22 — the backend root landing is ESCALATED, NOT implemented
  (pin)` asserts (a) the owner's verbatim landing copy appears NOWHERE
  in the front-end source ("intended for AI agents", "Agent JSON map",
  "create their own card here") and (b) no static-template machinery
  was added to any route file — green in the sweep's full run.
  Source-verified additionally: the three subdomain compose sites open
  whatever the backend serves (no new front-end consumption; in LOCAL
  the proxied `/a2a/<slug>` path returns notext-node's current response
  until the backend lands the template — expected and acceptable per
  §22.5.3).
- **Owner hand-off action (out of this repo's scope):** bring Concept
  §22 to the notext-node project's own agent (swagger/README update +
  template route + tests, per §22 item 3) once the owner directs it.

---

## 4. Pre-event manual smoke (the §22.9 AC 20/21 item + §21.8)

The live geometric/animation truths behind items 20–21 (and the favicon
rendering) remain the established happy-dom limitation (no media
queries, no computed layout, no real line breaks, no composited
transforms). The merged tests pin the structural/source truths; the
LIVE verification is the pre-event manual smoke, now extended by pass 8:

- **The rotation-direction smoke (AC 21, THE sign-pair mirror):** in a
  real browser, watch the empty-state question flip on a 10 s tick —
  the outgoing question must exit BELOW and the incoming arrive from
  ABOVE (the mirrored pair's intent). If a device/engine reads it
  upward, that is a FAIL of the behavioral acceptance and goes back as
  a bug (the fix is re-mirroring both signs).
- **The 320px glue smoke (AC 20):** at a ~320px viewport, BOTH locales,
  the longest entries (RU #21 «С кем обсудить карьеру в
  продакт-менеджменте?», EN #21) — the lead `For example: "` /
  `Например: "` + the quote + the question's first word move as ONE
  unit; the colon never wraps alone; the question keeps wrapping
  internally inside the rotator.
- **The favicon smoke (§22.3):** the tab icon and the installed-app
  icon render the BLEAK pixel agent (the monocled figure on the
  charcoal plate) at 16px → 512px — NOT the old `^` caret; crispEdges
  hold at whole-rect multiples.
- **The intro-on-device smoke (§22.6/§22.7):** first harness entry
  redirects to `/harness/intro` inside the shell; the progress bar
  advances 1/3 → 3/3; the skip button is reachable by keyboard from
  step 1; the chips/brief, the match demo and the typewriter all work
  on touch; the finale celebration runs ONCE (~2.5 s) and "Start
  chatting" returns to the harness and never re-traps; RU + EN.
- The carried live-truth items from v45–v48 (the question click
  actually reaches the button on device THROUGH the 3D transform; the
  Connection corner at ~320px) stay in the checklist.

The smoke is recorded here and in the design (§22.9), not automated.

---

## 5. Docs landing (this commit)

- `docs/Concept.md` — the owner's §21 pass-8 text committed EXACTLY as
  written (uncommitted in the checkout): the §12.y decision-log entry,
  §21.1–§21.7 (incl. the §21.5 BACKEND escalation block and the §21.8
  acceptance notes), and **§22** (the backend TODO, status: recorded,
  awaiting the owner's hand-off).
- `docs/DESIGN.md` — the design §22 pass-8 amendment committed EXACTLY
  as written: the §13.1/§18.5/§21.2/§21.5/§21.6 supersession pointers,
  §22.0 (the verification record at `adc7858`), §22.1–§22.7 (the fix
  sets + the intro design), §22.8 (the i18n delta), §22.9 (the 22
  acceptance items), §22.10 (the summary + slicing).
- `docs/verification-v49.md` — this file.

No other doc or code edits; the product code and the test suite are
byte-identical to `dev` tip `5c67cbe` on this branch.
