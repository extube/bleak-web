hash: a670bfcf
role: worker
opencode-session: PENDING
parent: process
task: 255
branch: feat/a670bfcf-client-dialog-registry
status: done
started: 2026-12-20T20:07:29Z
finished: 2026-12-20T20:38:17Z

## Report

Task 255 client dialog registry complete on sub/a670bfcf-client-dialog-registry (commits f2c0e5d, 6aed5a1, ed84180, c097e23). Two-owner split delivered: api-client dialogParams/dialogSync/dialogStream (stateless whole-history envelope, no skill, ask-skill one-shots preserved, SSE machine shared via streamEnvelope); apps/web dialogStore.ts (notext.ask.dialogs.v1.<agentId> registry + tombstones with the resurrection rule, notext.ask.transcripts.v1.<agentId> transcripts, title/preview derivation, corrupt/quota degradation, in-memory write-failure mirror); chatState rewritten as a facade with the one-time migration (ask-only server grouping seeds the registry, <=20 recent contexts get one full-history tasks/get each); harness page rewired (local-first append, whole-prior-history sends, reply-from-response append, client-generated fresh dialog id, optimistic-append rollback, registry delete tombstones, 15s poller + flicker guard removed, ?chat= validated against the registry); delete copy made honest in all 8 dictionaries; account deletion wipes the dialog custody. Tests: new notext-dialog-store suite (15), api-client envelope pins (client + stream suites), ask-page suite rewritten against the registry, harness-template/sweep/storage-inventory/guest pins updated; also fixed the pre-existing legacy-name sweep red (.gitignore exclusion). Gates: make lint clean, make test 1051 green, make build 0 errors. Limitations: legacy multi-task contexts seed only their newest task's turns; cross-tab deletion is not live-propagated (no storage-event listener).
