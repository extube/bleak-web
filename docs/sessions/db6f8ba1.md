hash: db6f8ba1
role: worker
opencode-session: ses_dc588f051ffeBSNqDNFd2Lfzdn
parent: process
task: 178
branch: feat/db6f8ba1-mock-github-login
status: done
started: 2026-12-03T05:52:56Z
finished: 2026-12-03T06:19:11Z

## Report

mock-github-login (task 178) — DONE on sub/db6f8ba1-mock-github-login (commits daacee0 + 219ac99). Implemented the §12.p in-app mock GitHub authorize flow: api-client mock transport honors the entered GitHub login with deterministic id/name/avatar (mockAvatarUrl); #lib/notext/mockLogin is the build-time-gated loader (import.meta.env.DEV || PUBLIC_API_MOCKS==='1' — gate + dynamic-import edge in ONE module; a cross-module const does not fold, verified by rolldown probe); /login opens the in-app screen in dev/flag builds instead of the popup, consent issues the session exactly like the real flow (adoptSession -> GET /api/me from mock data -> validated safeNext routing), logout via the normal path; real OAuth popup flow byte-untouched; MockAuthScreen unmistakable (dashed muted card + 'MOCK - development only' badge, prefilled editable login, deterministic avatar); nt.login.mock.* keys in both dictionaries (parity green). Gates: make test 1890 green, make lint green, make build green. Flag-mode verification via node runner (/tmp/opencode/mock-login-verify/verify.cjs): default prod build has ZERO component markers (chunk dead-code-eliminated); PUBLIC_API_MOCKS=1 build includes the chunk + scoped CSS. No advice needed; no out-of-scope changes (docs/Concept.md working-tree mod pre-existing, untouched).
