# notext-web — Architecture

Architect instance: `9cff90d7` (2026-12-02). Foundation: `docs/Concept.md`
(**v1 APPROVED** — the product pivot bleak-web → notext-web). API contract:
`/mount/notext-node/internal/swagger/openapi.json` (OpenAPI 3.0.3) + the
handler sources under `/mount/notext-node/internal/api/*` — **all §9 methods
DELIVERED 2026-12-02** (Concept §12.n), so the client builds against the real
API and the mock flag is a dev/offline fallback only. Downstream agents
(design, process, workers) must be able to work from this document without
asking the user anything.

> **Pivot note:** the previous ARCHITECTURE content described the bleak-web
> product. That document is superseded wholesale by this one; the bleak
> *code* is kept untouched and gated (§2). `docs/DESIGN.md` / `docs/TZ.md`
> are still the old bleak passes — the notext DESIGN and TZ are produced
> later in the pipeline and will derive from Concept.md + this document.

---

## 1. Stack decision

| Concern | Choice | Why (tied to Concept §0/§5/§7, §12.g/§12.i) |
| --- | --- | --- |
| Framework | **SvelteKit 3 (Svelte 5), SPA mode** — `adapter-static` + `index.html` fallback, `ssr = false` | Owner decision §12.g: *"Keep SvelteKit + env-flag gate."* The repo is a working SvelteKit monorepo with 74 green test files; the pivot changes the product, not the stack. Client-heavy harness routes (dialog, forms, token UX) need no SSR; the landing keeps its existing design and ships in the same bundle. |
| Build tool | **Vite 8** (bundled with SvelteKit) | Unchanged. Fast iteration for workers; first-class Svelte support. |
| State | **Svelte 5 runes in components + `svelte/store` writables for cross-page state** | The notext state surface is small (session/user, agents, active agent, per-agent tokens — §7). No state library; the same pattern the bleak code already uses, so one codebase has one idiom. |
| Data layer | **`@bleak/api-client/notext` — a hand-written typed client** (§5) | Contract is ~30 endpoints, pinned from the OpenAPI spec + Go handler sources. Codegen adds toolchain risk and a runtime for little value; hand-written keeps the client tree-shakeable, unit-testable with an injected `fetch`, and is the same proven pattern as the bleak client. |
| Live data | **Request/reply + polling** (`lib/polling/poller.ts` — reused) | The chat API is request/reply (`POST …/chats/{chat_id}` → `{reply}`); no streaming endpoint exists (Concept §3.4). Polling cadences are a DESIGN decision. |
| Styling | **Vanilla CSS with design tokens**; the harness introduces the **GitHub-dark token set** (Concept §6) alongside the landing's existing bleak tokens | Zero runtime cost; tokens give design/worker agents a single palette source. The two token sets must stay namespaced — see §8 (open question). |
| i18n | **Hand-rolled typed dictionaries** (`lib/i18n/{ru,en}.ts`) — RU/EN parity enforced by test | Landing parity is an MVP requirement (Concept §4). New harness pages ship EN-first (hardcoded copy in the scaffold stubs), RU fast-follow; keys are added in the DESIGN pass — both dictionaries at once, or the parity test fails CI. |
| PWA | **None** | Concept §7: no PWA, no service worker, no native wrappers in v1. |
| Unit tests | **Vitest 5** (all workspaces) | Existing setup; the notext client + web stores are pure and injectable. |
| Component tests | **`@testing-library/svelte` + Vitest (happy-dom)** | Existing setup; harness pages/components get the same treatment (mount + assert states). |
| E2E tests | Not wired. Planned: **Playwright** (login → register → dialog against a local notext-node) | Same evolution path as before; the MVP CI gate is `make lint && make test && make build`. |
| Lint | **ESLint 10 flat config** (root, all workspaces) + typescript-eslint + eslint-plugin-svelte | Unchanged. `svelte/no-navigation-without-resolve` keeps route navigation honest; backend-path links use `rel="external"` (see §4). |
| Package management | **npm workspaces** | Unchanged. |

**Explicitly not chosen:** codegen from OpenAPI (shaky toolchain, runtime or
build-step weight for a contract we pin by hand and test); React/Vue (no
benefit over the existing Svelte 5 app); Tailwind (the GitHub-dark skin is
token-driven custom CSS; utility classes add friction); a state library
(Pinia/XState — the store surface is 5 small writables, §7).

### Monorepo layout (pivot view)

```
bleak-web/                              # repo name stays; product = notext-web
├── Makefile                            # setup/dev/build/test/lint + coordination
├── package.json                        # npm workspaces root
├── eslint.config.js                    # one flat config for the monorepo
├── .env / .env.example                 # identity block + flags + bases
├── packages/
│   └── api-client/
│       ├── src/{types,client,errors,index}.ts        # BLEAK client — untouched
│       ├── tests/…                                   # bleak tests — untouched
│       └── src/notext/                 # ★ NEW module entry (@bleak/api-client/notext)
│           ├── types.ts                # every request/response shape (pinned, §5)
│           ├── errors.ts               # NotextApiError {status, code}, NotextNetworkError
│           ├── client.ts               # NotextClient — one method per endpoint
│           ├── mocks.ts               # PUBLIC_API_MOCKS=1 fallback (§9 methods only)
│           └── index.ts
└── apps/
    └── web/
        ├── vite.config.ts              # + envPrefix ['VITE_','PUBLIC_'] (flag plumbing)
        └── src/
            ├── routes/                 # see the route map, §4
            │   ├── +layout.svelte      # ★ flag gate lives HERE (root layout)
            │   ├── +page.svelte        # landing — design unchanged, content later
            │   ├── login/+page.svelte              # ★ NEW
            │   ├── harness/+layout.svelte          # ★ NEW (guard + shell skeleton)
            │   ├── harness/+page.svelte            # ★ NEW (Sessions)
            │   ├── harness/register/+page.svelte   # ★ NEW
            │   ├── harness/agents/+page.svelte     # ★ NEW
            │   ├── harness/settings/+page.svelte   # ★ NEW
            │   └── harness/token/+page.svelte      # ★ NEW (deep-link → settings#token)
            ├── lib/
            │   ├── api/client.ts       # legacy REST client singleton — untouched
            │   ├── notext/             # ★ NEW web-side notext layer
            │   │   ├── flags.ts        # PRODUCT / API_MOCKS / isLegacyRoute
            │   │   ├── api.ts          # NotextClient singleton (mock-aware)
            │   │   ├── session.ts      # session store + guard (§6)
            │   │   ├── agentTokens.ts  # token custody (§6, §7.4)
            │   │   └── login.ts        # popup+poll GitHub login (§3.2)
            │   ├── components/notext/  # ★ ProductChangedNotice.svelte (scaffold)
            │   └── …                   # bleak libs (stores, components, i18n…) — untouched
            └── …
```

**Module boundaries (hard rules for workers):**

- `packages/api-client` stays dependency-free (no svelte, no DOM assumptions,
  never reads localStorage). The **notext module** obeys the same rules and
  additionally **never logs token material** — no `console.*` anywhere in it.
- `packages/api-client` root (`@bleak/api-client`) exports the **bleak**
  contract only; the notext contract is a separate module entry,
  `@bleak/api-client/notext` (both define `User`, `Contact`… — separate
  scopes prevent accidental cross-wiring).
- Components never call `fetch` — pages/stores go through `#lib/notext/api`
  (notext) or `#lib/api/client` (bleak, gated code only).
- The bleak tree (`lib/stores/*`, `lib/components/*` bleak folders, bleak
  routes, `apps/helper`) is **frozen**: notext work does not import from it
  and does not modify it (the only shared edits were the root layout gate
  and the vite env prefix — both one-time, this scaffold).
- Design tokens are the only color/typography source. Hardcoded hex in
  components is a CI error (the sweep test) — this holds for the new
  notext components too; the GitHub-dark palette lands as CSS custom
  properties (§8 open question).

## 2. Product flags — the exact mechanism

Both flags are **build-time** Vite public env vars, read via
`import.meta.env` (exposed by adding `envPrefix: ['VITE_', 'PUBLIC_']` to
`apps/web/vite.config.ts`; the Concept's exact `PUBLIC_*` names are
preserved). Defaults live in `.env.example` and in code:

| Flag | Values | Default | Read by |
| --- | --- | --- | --- |
| `PUBLIC_PRODUCT` | `notext` \| `bleak` | `notext` | `apps/web/src/lib/notext/flags.ts` → `PRODUCT` |
| `PUBLIC_API_MOCKS` | `0` \| `1` | `0` | same file → `API_MOCKS` |

**Route gating (`PUBLIC_PRODUCT=notext`, default):** the ROOT
`routes/+layout.svelte` checks
`PRODUCT === 'notext' && isLegacyRoute(page.url.pathname)`; for a gated path
it renders `<ProductChangedNotice />` ("This product has changed." + link to
`/`) **instead of** the routed page. `isLegacyRoute` matches exactly or
slash-prefixed: `/chats`, `/host`, `/room`, `/invite`, `/profile`,
`/notifications` (so `/room` does not swallow a hypothetical `/rooms`). The
TabBar — bleak-product chrome — renders only when `PRODUCT === 'bleak' && !isJoin`.

Why the root layout and not per-route `+layout.ts` guards: (a) one edit
instead of six, (b) the bleak routes stay byte-identical (owner decision
§12.d — keep the code, gate it), (c) in `bleak` mode the check compiles to a
no-op so the old behavior is fully restored. Because the app is a static SPA
(every path serves `index.html`), the gate is client-side by construction —
no server config is touched. The gate short-circuits rendering only; route
code for gated paths is still bundled (lazy per-route chunks) — accepted
dead weight of keeping the code (§12.d).

**API mocks (`PUBLIC_API_MOCKS=1`):** a dev/offline fallback for the **§9
(session-scoped) methods only** — default `0`, because all §9 methods are
delivered (§12.n). Mechanism: `createMockNotextFetch()` (in
`packages/api-client/src/notext/mocks.ts`) is a `fetch`-shaped function with
in-memory state; `lib/notext/api.ts` passes it as the transport to the
`NotextClient` singleton when `API_MOCKS` is on. Non-§9 surfaces (agent
token surface, A2A, health) are honestly `501 not_mocked` through the mock.
GitHub OAuth itself cannot be served by a fetch-mock — the mock module also
exposes `mockGithubLogin(fetch)` (fabricates the `{token, user}` the real
callback would return), and the login page uses it when `API_MOCKS` is on.

## 3. Auth & session architecture

### 3.1 Two tokens, two scopes (Concept §2.1 — restated as architecture)

| Token | Issued by | Browser storage | Unlocks |
| --- | --- | --- | --- |
| **Session** `a2u_<43 base64url>` | notext-node at the OAuth callback (sha256-at-rest) | the httpOnly `notext_session` cookie (primary, same-origin; `Secure`, `SameSite=Lax`) + the localStorage fallback `notext.session` (written only when the JSON `{token,user}` path is used) | management scope: `GET /api/me`, `GET/POST /api/me/agents`, `slug-available`, token renew/invalidate, agent delete, logout |
| **Agent** `a2h_<43 base64url>` | notext-node at registration/renew (shown once; sha256-at-rest) | `localStorage["notext.agentToken.<agentId>"]` | the agent's OWN surface only: agent get/put, files, prompt, profiles, chats, contacts — **and nothing else** (the session never satisfies the `a2h_` middleware and vice versa) |

### 3.2 Login flow (`/login`)

1. One **"Sign in with GitHub"** button → `NotextClient.githubStartUrl()`
   (`/api/auth/github/start`, same-origin) opened in a **popup**
   (`window.open`).
2. The backend 302s to GitHub (scope `read:user`) with a signed CSRF state
   cookie (`notext_oauth_state`); the callback validates state, upserts the
   user, mints the session, **sets the `notext_session` cookie AND returns
   JSON `{token, user}`** in the popup.
3. The opener polls `GET /api/me` (cookie-based) every 1.5 s (≤ 3 min); on
   success the popup closes, the session store is set, and the user routes
   to the validated `?next=` path (default `/harness`).
4. **Degradation (popup blocked):** same-window navigation to the start URL;
   the user lands on the backend's JSON callback response and must navigate
   back — the harness re-inits the session from the cookie on arrival.
   Accepted v1 degradation; flagged to DESIGN (§9).
5. Logout: `POST /api/auth/logout` (204, cookie cleared) + drop the
   localStorage fallback + reset the store.

Why popup+poll: the backend's callback answers JSON, it does not redirect
back into the SPA — a plain redirect flow would strand the user on a raw
JSON page. The popup flow keeps the redirect dance intact (cookies are set
on the same origin) while the SPA regains control. If notext-node later adds
a `redirect_to` on the callback, the flow simplifies to a top-level
navigation — one function (`loginWithGitHub`) isolates this (§9).

### 3.3 Token discipline (Concept §5 — the highest-weight value)

- **Copy-once is enforced by the API contract** (token returned only at
  registration/renew) and by the UI (full-width reveal + copy, then masked
  forever).
- Tokens are stored ONLY in the two `notext.*` localStorage key families
  (§3.1), validated against the `a2u_`/`a2h_` shapes before any write.
- Tokens never appear in URLs, logs, error reports, or `console.*` — the
  api-client has zero logging; the web layer mirrors this.
- "Forget token" (delete from this browser) always works locally; the
  server-side invalidate is the §9.3 endpoint, now delivered.
- Shape validation lives in one module (`agentTokens.ts`): `AGENT_TOKEN_RE`
  (`^a2h_[A-Za-z0-9_-]{8,}$` — production tokens are 43 chars; the floor is
  relaxed so mock-transport tokens validate) and `SESSION_TOKEN_RE`.

## 4. Route map (Concept §3)

| Route | Status | Content |
| --- | --- | --- |
| `/` | kept | landing — design unchanged, block content re-contented (Concept §8) — later pass |
| `/login` | ★ scaffolded | GitHub sign-in card + the popup flow (§3.2); honors `?next=` |
| `/harness` | ★ scaffolded | **Sessions** — dialog home; zero agents → the Register empty state (§3.2) |
| `/harness/register` | ★ scaffolded | registration + once-only token reveal |
| `/harness/agents` | ★ scaffolded | **Agents** — management + agent↔agent network |
| `/harness/settings` | ★ scaffolded | **Settings** — token section (`#token` anchor), subdomain card |
| `/harness/token` | ★ scaffolded | deep-link → routes to `/harness/settings` + scrolls to `#token` |
| `/chats`, `/host/*`, `/room`, `/invite/*`, `/profile/*`, `/notifications` | gated | "This product has changed." notice (§2) |

- Unauthenticated `/harness/*`: the `harness/+layout.svelte` guard
  (`requireSessionOrRedirect`) redirects to `/login?next=<path>` (whitelist-
  validated) after running `initSession()` once per harness entry.
- Routing is file-based (SvelteKit), SPA fallback, `ssr=false` — unchanged.
  All navigation uses `resolve()` (lint-enforced); backend URLs (agent
  cards) are computed strings with `rel="external"`.
- `/harness/token` is kept as its own URL (owner-named, §3.6) — it currently
  redirects client-side; DESIGN may instead render the token section
  directly there (§9).

## 5. Data layer — `@bleak/api-client/notext`

**Decision: hand-written, not generated** — same justification as the bleak
client: a stable ~30-endpoint contract pinned once from the OpenAPI spec and
the Go handlers; codegen would add a toolchain + runtime for nothing. The
hand-written client is ~450 lines, fully typed, and every endpoint mapping
is under test (`tests/notext-client.test.ts` — URL, method, Bearer
attachment, body/response shapes, error mapping).

### 5.1 Structure

- `notext/types.ts` — every request/response shape (§5.2). Pinned from
  `/mount/notext-node/internal/swagger/openapi.json` + the handler sources
  (`agents.go`, `auth_github.go`, `session.go`, `me.go`, `chats.go`,
  `files.go`, `profiles.go`, `contacts.go`, `stats.go`, `a2a/*`). This file
  is the single source of truth for workers.
- `notext/errors.ts` — `NotextApiError {status, code, endpoint}` (parsed
  from the server's `{error:{code,message}}`) and `NotextNetworkError`.
  Error codes that pages must handle: `unauthorized` (401), `not_found`
  (404, non-owner agent), `agent_limit` (409 — one per person),
  `conflict` (409 slug taken), `reserved_slug` (409), `slug_cooldown`
  (409 — 24 h after delete), `invalid_slug` (400), `llm_unavailable` /
  `llm_error` (502), `not_configured` (503 — GitHub app unset),
  `invalid_state` (400 — CSRF), rate limits (429 on `/api/auth/*`).
- `notext/client.ts` — `NotextClient({baseUrl?, fetch?})`: pure transport,
  injectable fetch, no store/localStorage access, no logging. Tokens are
  explicit per-call arguments; the transport sends
  `Authorization: Bearer <token>` when a token is present and sends none
  otherwise (the cookie flows automatically, same-origin).

### 5.2 Endpoint map (one client method each)

**Public / browser-navigation:**

| Method | Endpoint | Notes |
| --- | --- | --- |
| `health()` | `GET /api/health` | `{status, service, time, sqlite, llm{state}}`; 503 = degraded |
| `githubStartUrl()` | `GET /api/auth/github/start` | returns the URL — the browser navigates, never fetched |
| `listAgents()` | `GET /api/agents` | unwraps `{agents: AgentSummary[]}` |
| `registerAgent(body)` | `POST /api/agents` | open register (API-only agents); the harness uses `registerMyAgent` |
| `stats()` | `GET /api/stats` | `{agents, conversations, tasks}` (60 s cache) |
| `statsInteractions()` | `GET /api/stats/interactions` | `{edges[{from_slug,to_slug,tasks,last_at}], nodes[{slug,name,avatar}]}` |
| `agentCard(slug)` | `GET /a2a/{slug}/.well-known/agent-card.json` | A2A v1.0 card; `supportedInterfaces[0].url` = canonical interaction URL |
| `a2aRequest(slug, method, params?, id?)` | `POST /a2a/{slug}` | raw JSON-RPC 2.0 envelope (`message/send` / `tasks/get` / `tasks/list`); RPC errors are returned, not thrown |
| `a2aSendMessage` / `a2aGetTask` / `a2aListTasks` | — | typed conveniences; `tasks/list` params `{contextId?, status?, pageSize?≤100, cursor?}` → `{tasks: A2aTask[], nextCursor: string\|null}` |

**Session scope (management) — `sessionToken?` argument (undefined ⇒ cookie):**

| Method | Endpoint | Notes |
| --- | --- | --- |
| `me(sessionToken?)` | `GET /api/me` | `{user{id,login,name?,avatar_url?}, agents: OwnedAgent[]}` (`public_url` = canonical A2A URL) |
| `logout(sessionToken?)` | `POST /api/auth/logout` | 204; deletes the session, clears the cookie |
| `listMyAgents(sessionToken?)` | `GET /api/me/agents` | owned agents only |
| `registerMyAgent(body, sessionToken?)` | `POST /api/me/agents` | 201 `{id, slug, token}` — token ONCE; 409 `agent_limit` / `conflict` / `reserved_slug` / `slug_cooldown`; body = `RegisterRequest` (`slug`, `name?`, `description?`, `backend_url?`, `primary_language?`, `url_mode?: 'path'\|'subdomain'`) |
| `slugAvailable(slug, sessionToken?)` | `GET /api/me/agents/slug-available?slug=…` | `{available: boolean}` |
| `renewAgentToken(agentId, sessionToken?)` | `POST /api/me/agents/{id}/token/renew` | `{token}` — new `a2h_`, old invalidated |
| `invalidateAgentToken(agentId, sessionToken?)` | `DELETE /api/me/agents/{id}/token` | 204, idempotent |
| `deleteMyAgent(agentId, sessionToken?)` | `DELETE /api/me/agents/{id}` | 204 + cascade; 404 on non-owner (no existence leak) |

**Agent scope — `agentToken` REQUIRED (`a2h_` bearer):**

| Method | Endpoint | Notes |
| --- | --- | --- |
| `getAgent(id, token)` / `updateAgent(id, patch, token)` | `GET/PUT /api/agents/{id}` | `NotextAgent` (name, description, backend_url, primary_language, url_mode, status) |
| `listFiles(id, token)` | `GET /api/agents/{id}/files` | `{files: AgentFileMeta[]}` (kind: identity/soul/skill/system/custom) |
| `getFile(id, path, token)` | `GET /api/agents/{id}/files/{path}` | `AgentFile` (+`content`) |
| `putFile(id, path, {content, kind?, language?}, token)` | `PUT /api/agents/{id}/files/{path}` | create/replace |
| `deleteFile(id, path, token)` | `DELETE /api/agents/{id}/files/{path}` | custom-kind only; 204 |
| `getPrompt(id, token, lang?)` | `GET /api/agents/{id}/prompt` | `{prompt, tokens}` preview |
| `listProfiles(id, token)` / `upsertProfile(id, body, token)` | `GET/POST /api/agents/{id}/profiles` | kinds `about`/`offers`/`seeks` (singletons) |
| `listChats(id, token)` | `GET /api/agents/{id}/chats` | `{chats: ChatSummary[]}` + `last_message` preview |
| `createChat(id, title?, token)` | `POST /api/agents/{id}/chats` | 201 `{chat_id, title, created_at}` |
| `getChat(id, chatId, token)` | `GET /api/agents/{id}/chats/{chat_id}` | `{messages: ChatMessage[]}` (role user/agent/tool, `metadata` = raw tool rows) |
| `postChatMessage(id, chatId, message, token)` | `POST /api/agents/{id}/chats/{chat_id}` | `{chat_id, reply}`; tool turns persisted server-side — refetch the history; 502 `llm_unavailable`/`llm_error` |
| `deleteChat(id, chatId, token)` | `DELETE /api/agents/{id}/chats/{chat_id}` | 204 |
| `getContacts(id, token)` | `GET /api/agents/{id}/contacts` | `{agent_id, contacts[], bonds[]}` |

### 5.3 Web-side singleton + CORS note

`lib/notext/api.ts` exports the `notext` singleton: `baseUrl = API_BASE`
(same-origin `''` by default — the Vite dev proxy forwards `/api` and
`/a2a` to notext-node; production is same-origin behind the reverse proxy).
This is the same proxy story as the bleak client — **dev note:** the proxy
target is `NOTEXT_NODE_URL` (default `http://localhost:8080`), which is now
the notext-node address when you work on the harness (notext-node's default
listen addr is also `:8080` — don't run both backends at once in dev, or
repoint the env var). For a split deployment, bake a base and enable CORS on
the proxy — the client code never changes.

**Where mocks plug in:** the same singleton — `API_MOCKS ? {fetch:
createMockNotextFetch()} : {}` (§2). Pages are flag-blind.

## 6. State stores (minimal by design)

| Store | File | Shape | Persistence |
| --- | --- | --- | --- |
| `session` | `lib/notext/session.ts` | `{user: NotextUser, agents: OwnedAgent[], viaFallbackToken: boolean} \| null` | `localStorage["notext.session"]` holds ONLY the `a2u_` fallback token (never the user blob — `GET /api/me` is re-fetched on entry) |
| agent tokens | `lib/notext/agentTokens.ts` | one key per agent: `notext.agentToken.<agentId>` → the raw `a2h_` token | localStorage (custody module, §3.3) |
| active agent | (planned, build loop) `lib/notext/activeAgent.ts` | the selected agent's id (v1: the only agent) | `localStorage["notext.activeAgent"]` |
| chat sessions view | (planned) per-page via the existing `Poller` | chats list / transcript snapshots | none |

Planned, not scaffolded (the build loop adds them when the pages need them):
`activeAgent`, and the sessions list is page-owned (no store). Rules:
no new global singletons beyond these; every store write goes through its
module (the storage-inventory pattern); `initSession()` runs once per
harness entry; a session 401 clears the fallback token + store.

## 7. Build/test integration

- `packages/api-client`: the notext module lives in `src/notext/`; the
  package manifest gains the subpath export `"./notext"` (both entries point
  at TS sources — no build step, same as today). `tsc --noEmit` covers the
  new files; new tests join the existing vitest run.
- `apps/web`: the new lib modules (`lib/notext/*`) and routes are covered by
  the same `svelte-check` + vitest + eslint pipeline. New test files:
  `tests/notext-flags.test.ts`, `tests/notext-agent-tokens.test.ts`,
  `tests/notext-session.test.ts`; api-client:
  `tests/notext-client.test.ts`, `tests/notext-mocks.test.ts`.
- No Makefile change was needed — the three CI gates are unchanged:
  `make lint` (eslint, whole monorepo), `make test` (vitest, both
  workspaces), `make build` (`tsc --noEmit` + `svelte-check` + `vite build`).
  All three are green at scaffold time (1605 tests).
- Storage-key inventory: the notext key family is `notext.*` — disjoint from
  the bleak `bleak.*` keys; both families' inventories are pinned by tests.
  Pass 2 (Concept §14, 2026-12-05) ADDED `localStorage["notext.sidebar"]`
  (`lib/notext/sidebar.ts` — the collapsible drawer’s desktop open/closed
  preference, desktop-only; the family is exactly `notext.session` /
  `notext.agentToken.<agentId>` / `notext.activeAgent` / `notext.sidebar`)
  and RETIRED the pass-1 `localStorage["notext.onboarded.<agentId>"]`
  onboarding flag (the module is deleted with the §14.4 every-session
  greeting; no reader/writer remains).

## 8. What is NOT decided here (for the DESIGN and TZ passes)

1. **Token set for the harness skin** (Concept §6 palette → CSS custom
   properties). The scaffold stubs reuse the existing bleak tokens
   (`--color-*`) for structure only; DESIGN must add the notext token set
   (`--bg-canvas #0d1117` … per Concept §6) — namespaced, e.g. `--nt-*` or a
   scope class — so the gated bleak pages and the landing are unaffected.
   Component code must keep referencing tokens only (the sweep test).
2. **i18n keys for the new pages** — the scaffold stubs hardcode EN copy.
   DESIGN defines the key map (EN-first, RU fast-follow per Concept §4);
   adding keys requires BOTH dictionaries in one change (parity test).
3. **`/harness/token`** — the owner-named deep-link currently redirects to
   `/harness/settings#token`. DESIGN may prefer rendering the token section
   as its own view at that URL; either is compatible with the route map.
4. **Login flow refinement** — if notext-node grows a `redirect_to` on the
   OAuth callback, the popup+poll flow collapses to a top-level redirect;
   DESIGN decides the visible states (waiting card, popup-block fallback).
5. **Polling cadences** for the dialog/agents views (the existing `Poller`
   primitive is reused; cadence table is DESIGN's).
6. **Landing re-content** — block copy + the stats/interaction-graph data
   wiring (`stats()`, `statsInteractions()`) are the landing build task; the
   landing design itself is unchanged (Concept §8).
7. **A2A JSON export/import bundle schema** (Concept §3.5 says
   "design/architect decision") — proposed for the DESIGN pass: bundle =
   `{version, agent: {slug, name, description, primary_language, url_mode},
   files: [{path, content}], profiles: [{kind, text, tags?}], exported_at}`;
   import = `registerMyAgent` + `putFile` × files + `upsertProfile` ×
   profiles, then the standard token reveal. Must round-trip.
8. **Tool-call row rendering** — `ChatMessage.metadata` is an opaque string
   (server-encoded tool-call/tool-result JSON); DESIGN/TZ should specify the
   parse + collapse rules (▶ name · summary → raw) against the actual
   metadata encoding in `internal/chat` (`MetadataForToolCalls`).

## 9. Risks & notes for the build loop

- **OAuth popup + third-party cookie posture:** the flow depends on the
  callback being same-origin with the app (the deployment's reverse proxy).
  A split-origin deployment breaks the cookie flow — the `a2u_` JSON
  fallback (popup `postMessage` or the storage write) becomes mandatory
  then. Flag for the deployment notes.
- **Both backends in dev:** the legacy backend and notext-node both default to
  `:8080`; the dev proxy points at one. Harness work needs notext-node
  running (its own repo, read-only for us).
- **`slug_cooldown` (24 h)** after agent delete — the register UI must
  surface this 409 distinctly (the error map is in §5.2).
- **The bleak tree is frozen:** if a bleak test ever needs to change because
  of the root-layout gate, that's a bug in the gate — report to the process
  agent, don't edit bleak code.
