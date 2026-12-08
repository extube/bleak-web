# verification v52 — pass 10 continued (Concept §26+§27 / DESIGN §24)

**Process:** 891ec059 · **Date:** 2026-12-08 · **Verdict:** both §26 areas delivered, all regression guards green.
Executed under §27 (conservation): **no design instance, no sweep worker** — this note + the docs landing are process docs-only work (disclosed, §26.6/§27 rule 1). Two serial workers.

## Round record (lineage)

| Task | Worker | Landing (dev) |
|---|---|---|
| 226 Tokens rework + Ping (§26.2–§26.4) | 76ded5a8 | f9fdeb3 |
| 227 /record block + shared width (§26.1, §26.5) | 9a196681 | (this landing) |

## CI lines

| Feat branch | Round | Result |
|---|---|---|
| feat/76ded5a8-ui24-01-tokens-rework-ping | ONE pre-merge round (e450b4f) | **green — 2311 tests / 106 files** (api-client 80/2 + web 2231/104) · lint clean · build 0 errors |
| feat/9a196681-ui24-02-record-block-shared-width | ONE pre-merge round (189ee5f) | **green — 2329 tests / 107 files** (api-client 80/2 + web 2249/105) · lint clean · build 0 errors |

Baseline was 2325/106. Delta: −14 web tests (the deleted Agent-token suite rewritten to the Tokens layout), +18 web tests +1 file (the /record block suite), 0 api-client delta. svelte-check warnings: the pre-existing 10 `state_referenced_locally` notes (JoinFlow/TokenGate baseline, byte-unchanged) both rounds.

## Per-area verification

**§26.2–§26.4 (task 226, worker 8197931):** Agent-token block deleted with its `nt.settings.token.*`/`renew.*`/`revoke*` keys (i18n parity green; the prompt's key-family name was corrected by the worker — the actual family was `nt.settings.token.*`); `/harness/token` deep-link repointed to `#tokens` (focus = the Import action; deeplink test green); `TokensPanel` FIRST in the Settings order; import + "+" icon buttons in the head (import = §18.3b file rules, invalid file → alert); rows = constant masked `a2h_***` + `YYYY-MM-DD HH:MM` stamp + ONE delete icon, no copy buttons, no Primary chip; delete ConfirmDialog-guarded → `revokeAgentToken` (204 idempotent, unknown/already-revoked = success) → refresh + re-sort; current row (stored-pair id match) highlighted + top-sorted, id-less rows unhighlighted; mint = plaintext shown ONCE in the inline reveal strip (warn + click-to-copy + green check + `role="status"`), gone on dismiss, never displayed again; 401 → session cleared + `/login?next=…`, 404 → gone copy + me refresh, loading/empty/error kept; bearer-less a2u_ wiring and the pass-9 no-custody-import pins kept green; custody = ONE JSON `{token, id}` pair per agent, every save/import/mint replaces it, legacy plaintexts read as `{token, id: null}`, `saveAgentToken(agentId, token)` signature kept (registration/record/bundle consumers untouched); mint-on-login after `session.set` for the FIRST agent in `me.agents`, best-effort, server tokens never deleted (dev-login adopt path runs the same helper — disclosed); Connection "Check again" → green "Ping" (same re-check). R1/R2/R3 honored (no cap/no GC; legacy renew/invalidate keep server semantics with no UI controls); R4: /record token-reveal untouched.

**§26.1 + §26.5 (task 227, worker ac44124):** /record renders the empty-state block under the page header, above the form content, in BOTH auth states (Q2); ChatEmptyState reused via a new `displayOnly` mode (faces disabled, guarded no-op handler, no focus steal — display-only, Q3; `onask` stays a required prop, /record passes a no-op — disclosed); copy VERBATIM §26.1 (RU verbatim + EN reference, key `nt.record.block.text` split at the glue lead `Например:`/`For example:` per the pass-8 rules); the /harness instance behaviorally untouched (carousel pins green); no layout shift — the block's only added spacing is the constant `0 0 var(--nt-space-6)` margin (constant-height-across-rotation pin green); shared width: `--nt-page-content-max: 760px` (tokens-notext.css) composes the ≥768px cap on agents/settings/record (chats excluded) — process value decision (760px, no page narrows) with the disclosed consequence that settings/record columns are wider than their inner columns; §23.4 centering mechanism, mobile unscoping, pass-2/5 margins and no-page-scroll rules unregressed (full suite green).

## Deviations / notes

1. **Design decisions made by the process** (§27 rule 3, disclosed in DESIGN §24): the shared width value (760px) and the mint-on-login agent choice (FIRST agent in `me.agents`).
2. **Dev-login also mints** (task 226): the mock/dev login path runs the same best-effort mint helper as the poll path — same semantics, disclosed in DESIGN §24.1(4).
3. **Constant-spacing choice (task 227):** the /record block uses an in-flow position with a constant bottom margin instead of the chat overlay's absolutely-positioned construction — the record page has no left panel/pane to overlay; the no-shift contract is pinned by test.
4. The owner's Concept §26+§27 text rode this landing uncommitted (same pattern as pass 10), together with the process-authored DESIGN §24 amendment + supersession pointers (§18.3, §20.2, §23.3, §23.4) and this file.

## Docs landing (this landing's commit)

Explicitly staged: `docs/Concept.md` (owner §26+§27 + §12.ab/ac, verbatim as written by the owner/concept), `docs/DESIGN.md` (§24 amendment + 4 pointers, process-authored), `docs/verification-v52.md`, and the pass session records (`76ded5a8`, `9a196681`, `891ec059`). No product code in the docs commit.
