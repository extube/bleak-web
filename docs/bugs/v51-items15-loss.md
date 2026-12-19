# v51 close-out — the §23.1 items 1–5 checklist was lost in the curated landing

**Date:** 2026-12-08 · **Discovered by:** process 891ec059 (takeover from 7ccbca3f)
**Affected:** `docs/verification-v51.md` on `dev` (landings 1f36f7b + cb59ebf, task 225)

## What happened

The previous process (7ccbca3f) hit its context limit mid-landing and
curated the dev landing of `docs/verification-v51.md` in two squash
commits (1f36f7b wrote a concise process header; cb59ebf appended the
body from the bug branch). The curated header **replaced the worker's
verbose header AND the §23.1 "Bleak-node sweep — items 1–5" checklist
section**: dev's landed file jumps from the header's §25-residue section
straight to `### Address matrix (§23.2 — items 6–10)`. Items 1 (the
zero-occurrence sweep re-run with classifications), 3 (the §7 flag
intact + the neutral `api <status>` ApiError prefix) and 4 (the
`NOTEXT_NODE_URL` / `VITE_NOTEXT_NODE_URL` rename evidence) have no
item-level record in the landed doc, although the verdict line claims
"24/24 PASS".

The complete version (verbose header + items 1–5) survives on the
branch tips `feat/5a66f643-ui23-05-verify-sweep` /
`bug/5a66f643-v51-sweep-exclusion`.

## Impact

Record-keeping only. The substance is permanently pinned by
`apps/web/tests/sweep.test.ts` (repo-wide zero-occurrence pin with the
§24.1.1 exclusions, the rename pins, the no-dangling-identifier pin and
the neutral api-prefix pins — all green in the recorded 2325-test run).

## Sanctioned fix

A continuation worker restores the `### Bleak-node sweep (§23.1 — items
1–5)` section (adapted to the landed state) onto the existing
`bug/5a66f643-v51-sweep-exclusion` branch (task 225 is still
`ready-for-merge` with open MR #226 on that branch — the restoration
rides the same MR). The process then runs the ONE pre-merge CI round on
`feat/5a66f643-ui23-05-verify-sweep`, squash-lands it into dev, and
closes task 225 (`merged` → `ci green` → `done`).

## No DB bug record

Deliberately not filed as a `task.py bug` row: task 225 stays
`ready-for-merge` with MR #226 open on the existing bug branch, and the
bug command would repoint `task.branch` at a non-existent
`bug/5a66f643-v51-items15-loss` branch. This note is the disclosure
record; the restoration is disclosed in the doc's §3 deviations as well.
