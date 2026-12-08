# verification v54 — pass 12 (Concept §29 + §12.ae / DESIGN §26)

**Process:** 891ec059 · **Date:** 2026-12-10 · **Verdict:** both §29 areas delivered, all acceptance items green.
Executed under §27: no design instance (the process authored the dated DESIGN §26 amendment incl. the block-description copy), TWO serial workers, no sweep agent — this note + the docs landing are process docs-only work (disclosed).

## Round record (lineage)

| Task | Worker | Landing (dev) |
|---|---|---|
| 230 streaming chat (§29.1) | 42f72a7f | 2606338 |
| 231 agent-page + settings polish (§29.2+§29.3) | 07264ba8 | (this landing) |

## CI lines

| Feat branch | Round | Result |
|---|---|---|
| feat/42f72a7f-ui26-01-streaming-chat | ONE pre-merge round (a88e9d1) | **green — 2404 tests / 109 files** (api-client 102/3 + web 2302/106) · lint clean · build 0 errors |
| feat/07264ba8-ui26-02-polish-tokens | round 1 (49a723a) | **RED — lint: 1 eslint error** (unused `blob` binding in the new export test) — context `docs/bugs/ci-ui26-02-1.log`; bug 5 filed; nothing landed |
| feat/07264ba8-ui26-02-polish-tokens | re-run after the bug-5 fix (3096d2e) | **green — 2415 tests / 109 files** (api-client 102/3 + web 2313/106) · lint clean · build 0 errors |

Baseline was 2372/108. Delta: api-client +22 tests +1 file (the SSE parser suite), web +21 net (10 streaming tests; the polish rewrites: security +31 net incl. export/issue, agents-page, reveal +21 net incl. caption, settings; prompt-preview tests retired). svelte-check warnings: the pre-existing 10 `state_referenced_locally` notes (JoinFlow/TokenGate), byte-unchanged, all rounds.

## Per-area verification

**§29.1 (task 230):** api-client `postChatStream` — fetch POST `/api/me/agents/{id}/chats/{chat_id}/messages/stream`, a2u_ session header (optional `sessionToken` arg, cookie otherwise), body `{message}`; hand-rolled `SseParser` + typed `SseFrame` union (delta/phase/done/error — `done` carries the persisted ConversationMessage row); `: ping` comments ignored; CRLF/LF/lone-CR splits incl. CRLF split across chunk boundaries; SSE accepted ONLY with the `text/event-stream` content-type (otherwise a typed start-failure); NO EventSource; no-secrets log-hygiene source pin extended. UI: the optimistic user message persists as today (repeated sends pinned to never duplicate); `phase` names the running tool (3 new EN/RU keys, unknown → generic "thinking…"); `delta` appends PLAIN text monotonically; `done` swaps the pending bubble for the real row through the normal markdown pipeline (markdown on completed text only; `pre-wrap` now pinned to exist only on the streaming `.plain` rule — sanctioned §26.6 supersession); copy icon + all message behaviors on the final row; `error` → inline + normal chat reload; **fallback-once** pinned (START failure or drop before `done` → exactly ONE sync `postChatMessage` attempt via the custody token, then surface); streamed final row identical (id/metadata/markdown) to a sync-path reply (pinned); pass-5 no-page-scroll + viewport-height, mobile left-edge, markdown-width and first-message-visibility pins hold while streaming; desktop AND phone verified incl. a long tool phase with 5 heartbeats.

**§29.2 (task 231):** block-description footers at the bottom of every `/harness/agents` block (AgentSelector, IdentityCard, PersonaFiles, DangerZone) with the §26.2 verbatim EN/RU copy; the "Preview persona prompt" button + entry point deleted, `PromptPreviewModal.svelte` removed (only importer = PersonaFiles, verified by grep; load-File machinery kept); pass-1 prompt-preview copy-icon tests retired cleanly; footers purely additive (last-child/no push-shift geometry pins).

**§29.3 (task 231):** the same footers on the Settings blocks (Tokens, Connection, Language, logout row) with the §26.3 verbatim copy; **Export token** icon button next to Import in the Tokens header — exports the block's agent's stored custody pair via the `URL.createObjectURL` pattern, filename `a2u_<slug>.txt` (§17.3), **never rendered without a stored pair** (pinned); **Issue-token («Выпустить токен») state**: no stored pair → the body shows the Issue block instead of the list (verbatim description + button → POST mint → custody save → the §24.1 mint-once reveal); header (title+Import+"+") in both states; body **list XOR Issue** pinned in both directions; **TokenReveal caption** added verbatim (needed-to-interact / saved-in-browser / re-issue later). i18n parity green.

## Deviations / notes

1. Footer color: `--text-secondary` 13px instead of the §26.2 muted-tertiary sketch — `--text-tertiary` is declared non-reading-copy-only (fails AA); the footer is reading copy. Disclosed; readable contrast kept.
2. Two button labels composed by the worker (§26.3 gave no verbatim): EN "Export token"→«Экспортировать токен» and the EN "Issue token" label; the RU Issue label IS the verbatim «Выпустить токен».
3. Bug round 1 (task 231): one eslint error (unused `blob` binding in the export test) — fixed one-line on `bug/07264ba8-fix-export-test-lint` (`ac8dbb9`), squash-landed into the feat branch, CI re-run green. Recorded in the DB (bug 5, ci red + green).
4. The legacy "no Export token button anywhere" settings pin was updated (the name now belongs to the §26.3 header button); the deleted `nt.settings.token.*` family stays pinned dead.
5. The landing rides: Concept §29 + §12.ae (owner text, verbatim), DESIGN §26 (process amendment + the §26.6 pointers + dated one-liners at §17.3/§24.1), this file, session records `42f72a7f`/`07264ba8`/`891ec059`.
