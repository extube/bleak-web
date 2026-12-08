# verification v53 — pass 11 (Concept §28 + §12.ad / DESIGN §25)

**Process:** 891ec059 · **Date:** 2026-12-09 · **Verdict:** both §28 areas delivered, all acceptance items green.
Executed under §27 (conservation): ONE design instance (`299827ba` — visual-language change, justified), TWO serial workers, **no sweep agent** — this note + the docs landing are process docs-only work (disclosed, §26.6/§27 rule 1).

## Block disclosure

The pass started under a wiped `safe.directory` git exception (environment reset): every git operation failed until the concept agent re-applied the documented per-machine remedy (owner's standing directive). The design amendment was written during the block and survived uncommitted; nothing was lost or redone.

## Round record (lineage)

| Task | Worker | Landing (dev) |
|---|---|---|
| 228 /record Contacts + registration payload (§28.1) | b7759c42 | a27019e |
| 229 identity card redesign + Tokens login-reuse (§28.2+§28.3) | aa3755b2 | (this landing) |

## CI lines

| Feat branch | Round | Result |
|---|---|---|
| feat/b7759c42-ui25-01-record-contacts | ONE pre-merge round (2b1640f) | **green — 2361 tests / 108 files** (api-client 80/2 + web 2281/106) · lint clean · build 0 errors |
| feat/aa3755b2-ui25-02-identity-card-tokens | ONE pre-merge round (d73786f) | **green — 2372 tests / 108 files** (api-client 80/2 + web 2292/106) · lint clean · build 0 errors |

Baseline was 2329/107. Delta: +32 (contacts suite), +11 net (card/login rewrites: 8 card + 8 login-reuse + 2 dev-login vs removed suites), 0 api-client tests (types only). svelte-check warnings: the pre-existing 10 `state_referenced_locally` notes (JoinFlow/TokenGate), byte-unchanged, both rounds.

## Per-area verification

**§28.1 (task 228):** Contacts field above Bio in the unified shell — optional/never-gating, ONE default row, add-another (cap 10 = server maxItems), trash-bin per row, 64-char `maxlength` + `{n}/64` counter, verbatim §25.4 disclaimers in EN+RU; payload `contacts:[{kind,value}]` with the ordered inference table (mailto:/email-shape → email; phone-shape with optional leading `(` → phone — the §25.2 regex/test conflict resolved toward the pinned test; known-social URL with the 17-suffix list → social; unclassifiable → explicit `"other"`); untouched field omits the key (old behavior pinned); 400 `contacts[i]` mapped to the offending row via remembered UI indices (role="alert"; unparsable/out-of-range → general area); NO auto-retry on 5xx; draft survival (lenient read, capped 10×64). Contract re-verified first-hand against openapi.json v1.4.0 (ContactInput; never echoed back). i18n parity green.

**§28.2 (task 229):** card rebuilt per §25.1/reference-2.png with /harness dark styles kept: Persona/«Личность» header; top-right public-card link (`agentAddressUrl(slug, MODE)`, title = full URL); 56×56 pixel-agent avatar display-only; `@{slug}` button → the SAME JsonModal (unchanged `openJson()`, `view_json` tooltip/aria, modal copy icon untouched); domain `{slug}.notext.me` → subdomain root + kept copy checkmark; Information/«Информация» label; Row 1 Status + unchanged StatusChip; Row 2 Created + date; View-JSON button, inline edit + PUT wiring, Username row + bare-slug copy chip, boxed domain block removed; Agent Card link kept; ≤600px head stays a row. Sanctioned test-side amends: the persona word-ban sweep exempts `nt.agents.identity.title` (owner-verbatim title); the IdentityCard copy-site pin lost the bare-slug site (removed with the Username row).

**§28.3 (task 229):** session-only listing pinned by a NEW test — an EMPTY custody store (zero `notext.agentToken.*` keys) still lists every served token, bearer-less; pass-9/10 no-custody pins kept. Login-reuse per §25.3: helper `reuseOrMintLoginToken` on BOTH call sites (poll + dev-login adopt): active pair id present in the session-only `GET /api/me/agents/{id}/tokens` → REUSE (no POST); absent/id-null/unvalidatable → mint; list call failing → NO mint that login (no-double-create invariant pinned); revoked stored token → mint fallback; server tokens never deleted. Amends §26.4/DESIGN §24.1(4) (pointer recorded).

## Deviations / notes

1. §25.2's phone regex vs its own pinned test: implemented with an optional leading `(` so `(999) 1234567` classifies phone (test expectation honored; the regex conflict disclosed in the worker's report).
2. A defensive 64-char row clamp (`slice(0,64)` on over-set) makes the paste-truncation expectation enforceable in jsdom (`maxlength` covers real browsers).
3. The design instance's §25.5 A/B lettering differs from the owner's task order (A=card per design, A=contacts per owner) — the content split is identical; the execution record in §25.5 documents the actual order.
4. `reference-2.png` sits at the repo root, untracked (visual refs are gitignored local-only per DOCS-INDEX) — left uncommitted; owner/devops may relocate it to `docs/refs/`.
5. The landing rides: Concept §28 + §12.ad (owner text, verbatim as found uncommitted), DESIGN §25 (design-authored + process execution-record), this file, session records `299827ba`/`b7759c42`/`aa3755b2`/`891ec059`.
