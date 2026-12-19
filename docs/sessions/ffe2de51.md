hash: ffe2de51
role: worker
opencode-session: PENDING
parent: process
task: 216
branch: feat/ffe2de51-ui21-03-subdomain-modes
status: done
started: 2026-12-07T17:04:57Z
finished: 2026-12-07T17:21:51Z

## Report

task 216 (UI21-03 subdomain frontend) done on sub/ffe2de51-ui21-03-subdomain-modes: agentAddressUrl(slug, mode) resolver in lib/config.ts (DEV→http://localhost:5173/a2a/<slug>, STAGE/PROD→https://<slug>.notext.me/); all three compose sites adopt it (harness header link via MODE, SubdomainPanel display+copy, IdentityCard link — task-214 in-component compose removed); nt.login.dev.badge/hint re-valued DEV→LOCAL EN+RU (key names kept); STAGE→DEVELOP standing mapping rule recorded + pinned (zero occurrences); new tests/notext-agent-address.test.ts (14 tests: resolver unit table, 3-site source pins, no-compose-outside-config sweep, backend-root-landing NOT-implemented pin); sanctioned pass-4/7 pin rewrites (sweep, sessions, settings, agents, dev-login); fixed pre-existing random-pick flake in sessions create-first test (seeded pick). Gates: lint green, test green (2165/2165, 100 files), build green (pre-existing JoinFlow warnings only). Deviations: SubdomainPanel display = resolver URL minus scheme per §22.5.2 prose; IdentityCard display keeps canonical slug.notext.me (§22.1.2); the flake fix touches one sessions-cluster test (test-only).
