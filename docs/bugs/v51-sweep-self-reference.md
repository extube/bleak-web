# CI red — UI23-05 verification sweep (task 225, feat/5a66f643-ui23-05-verify-sweep)

**Date:** 2026-12-08 · **Process:** 7ccbca3f · **Worker:** 5a66f643
**Round:** pass 10 (Concept §24), feat-branch pre-merge CI
**Failure:** `make test` — 1 failed / 2244 passed

## Failure

```
FAIL tests/sweep.test.ts > sweep: the legacy-name removal (Concept §24.1+§25, DESIGN §23.1) > zero occurrences repo-wide in the sweepable scope (§24.1.1, exclusions per §23.1)
AssertionError: legacy-name occurrences: ../../docs/verification-v51.md: expected [] to deeply equal ['../../docs/verification-v51.md']
```

## Root cause

The zero-occurrence sweep pin (from task 221) scans `docs/` including
`docs/verification-v*.md`. Task 225's own docs landing creates
`docs/verification-v51.md`, which **legitimately references
"bleak-node"** — in its §25 devops-owned residue list, its lineage and
its verification record. This is the audit-trail category (same as
Concept §24's own spec text and DESIGN §23's historical lines, both
already excluded): verification records documenting the removal
necessarily mention the removed name.

The self-reference was invisible to task 225's worker because their
gates ran **before** the docs landing created v51.

## Sanctioned fix

Extend the sweep pin's exclusion list with `docs/verification-v*.md`
(historical audit records). The pin's intent — no code/config/doc
reference uses the legacy name **going forward** — is preserved; audit
records are the exception, same as Concept §24 and DESIGN §23's own
historical lines. Disclosed in verification-v51's supersession record.
