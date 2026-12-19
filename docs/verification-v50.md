# bleak-web — UI22 verification note v50 (UI22-02, verification-only)

Worker instance `96425f8f` · 2026-12-07 · branch
`sub/96425f8f-ui22-02-verify-note` (created from
`feat/96425f8f-ui22-02-verify-note`, which the process branched from `dev`
tip `79be983`). This is the **SHORT disclosed verification note for the
§23 intro-disable** (owner §12.z, "disable /harness/intro"): it verifies
the disable against the landed code from task 219, records the round's CI
line, and lands the round's docs. **No product code and no test files
touched** — one-shot source reads, diffs and gate runs are recorded here,
per the verification-only constraint of task card 220.

Lineage:

| Task | Worker | Landing commit | Scope |
| --- | --- | --- | --- |
| 219 | `5c4d11bf` | `79be983` | UI22-01: the intro funnel DISABLED — the pass-8 layout-boot/introSeen redirect removed from `+layout.svelte` (no navigation to `/harness/intro` ever fires on harness open or registration); the route unreachable via the new `routes/harness/intro/+page.ts` universal load `redirect(307, resolve('/harness'))` (the `/harness/register` stub pattern, SSR/SPA-safe); intro code kept inert (page/steps/confetti/`introSeen.ts`/24 `nt.intro.*` keys untouched); provable-unreachability tests in `notext-intro-page.test.ts` |

**Provenance disclosure:** the DESIGN §22.11 disable note (and the
§22.6/§22.7 DISABLED markers) was written by the **process agent**, not a
design instance — per the Concept §23 provision that "a dated DESIGN §22
disable note replaces a full design pass". The Concept.md §23 text is the
owner's decision recorded verbatim. Both existed uncommitted in the
checkout and are committed **exactly as written** in THIS task's landing
(no rewrite) — together with this file. No other doc edits.

---

## 1. Disable verification — per-item PASS list

**Verdict: 4/4 PASS. No FAIL items.**

| §22.11 item | Verdict | Evidence (landed code at `79be983`) |
| --- | --- | --- |
| 1. The flow is OFF — the layout-boot/introSeen redirect removed entirely; no navigation to `/harness/intro` ever fires on harness open or registration | **PASS** | `git show 79be983 -- apps/web/src/routes/harness/+layout.svelte`: the `import { hasSeenIntro }` and the whole §22.6 trigger block (`hasSeenIntro` read + `goto(resolve('/harness/intro'))`) are REMOVED; only the §22.11 disclosure comment remains. `src/routes/harness/+layout.svelte` contains no `introSeen` reference and no intro navigation (source-read). Test pins (green, this run): `notext-intro-page.test.ts` "harness open with the flag ABSENT/PRESENT → NO navigation to /harness/intro ever fires" through the REAL layout composition (`HarnessIntroFixture`), "the layout-boot redirect is a source pin: REMOVED entirely", and "no navigation writer targets /harness/intro anywhere in src (registration and harness open never navigate there)" |
| 2. The route is unreachable — any direct visit redirects 307 → `/harness`; `/record` + the harness shell guards unregressed | **PASS** | `routes/harness/intro/+page.ts` present: universal `load(): never` throwing `redirect(307, resolve('/harness'))` (the `/record` stub pattern). Pins (green, this run): the stub source-pin + executed `introLoad()` (status 307, location `/harness`); `notext-record.test.ts` (the /record round), `notext-session.test.ts` "harness guard + return path" (`requireSessionOrRedirect`), `notext-shell.test.ts` (the shell guards) |
| 3. The code stays, inert — page, steps, confetti, `introSeen.ts` custody, 24 `nt.intro.*` keys untouched; no dead-code deletion | **PASS** | Zero-functional-delta checks: `git diff 5c67cbe..79be983` touches NEITHER `routes/harness/intro/+page.svelte` (page/steps/confetti inline) NOR `lib/i18n/**` (the 24 `nt.intro.*` keys) NOR any other `lib/` file except `introSeen.ts`; the `introSeen.ts` delta is comment-block-only (the §22.11 inert-custody disclosure — the exported API `INTRO_SEEN_KEY_PREFIX`/`introSeenKey`/`hasSeenIntro`/`markIntroSeen` is byte-unchanged). Pins (green, this run): the inert-custody walk (`introSeen.ts` + the intro page are the ONLY mentions; `hasSeenIntro` has ZERO consumers in src), the §22.7 page/steps/confetti/finale suites, the "EXACTLY 24 nt.intro.* keys, full parity" suite |
| 4. Provable unreachability — tests pin the redirect, the removed layout-boot navigation, the inert custody | **PASS** | `notext-intro-page.test.ts` §22.11 describe block: 8 dedicated tests (the two no-navigation fixtures, the 307 stub source-pin + execution, the layout source-pin, the inert-custody walk, the no-navigation-writer walk, the inert skip exit path) — all green in this run. `notext-intro-seen.test.ts` (write custody unchanged, reader gone) + `sweep.test.ts` (the custody rule reworded for §22.11) + `notext-storage-inventory.test.ts` green |

Targeted pre-gate run (TZ §8.8): `vitest run` on the seven
disable-adjacent suites — `notext-intro-page` / `notext-intro-seen` /
`notext-shell` / `notext-session` / `notext-record` / `sweep` /
`notext-storage-inventory` — **7 files / 162 tests, green**.

## 2. Gate record (TZ §8.8)

Full run on this branch: `make lint && make test && make build`.

| Check | Result |
| --- | --- |
| `make lint` | **clean** (eslint . — no output) |
| `make test` (full suite) | **green — 2273 tests**: api-client 2 files / **75 tests** + web **102 files / 2198 tests** |
| `make build` | **green — 0 errors** (svelte-check **0 errors / 10 warnings** — the pre-existing `state_referenced_locally` notes in `JoinFlow.svelte` + `TokenGate.svelte`, byte-unchanged from the v49 baseline, unrelated to the intro disable; vite server+client builds 0 errors, adapter-static wrote `build`) |
| CI line vs the v49 baseline (75 + 2196 = 2271 / 102 web files) | **+2 web tests / +0 files** — the §22.11 disable-pin block added by 219; zero failures |
| No product-code delta (verification-only) | **green** — this branch's tip equals `dev` tip `79be983` in code; the working tree carries ONLY the uncommitted docs (Concept.md §23, DESIGN.md §22.11) and session records, which this task lands |

No test was added or modified by this note. No product code touched.

## 3. Docs landing (this task's commit)

`git add docs/Concept.md docs/DESIGN.md docs/verification-v50.md` —
exactly three files: the owner's **Concept.md** text as it existed
uncommitted (the §12.z decision-log entry, the §21.7 DISABLED marker, the
full §23), the process-written **DESIGN.md** §22 amendment as it existed
uncommitted (the §22.6 + §22.7 DISABLED markers, the §22.11 disable
note), and this file. No authored changes to either doc.
