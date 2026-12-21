# Demo mode for /harness — plan (IMPLEMENTED 2026-12-15)

> **Rename note (owner directive 2026-12-21):** the guest concept is
> renamed to **demo** everywhere — `POST /api/auth/demo`, device cookie
> `notext_demo`, `users.kind='demo'`, sandbox agent name **"Demo"**,
> env knobs `A2A_HUB_DEMO_*` (backend notext-node migration `0009`
> migrates the existing rows; bleak-web `feat/4a006920`). This doc was
> originally written (and implemented) under the "guest" name; the
> terminology below predates the rename and reads "demo" after it.

> Status: **implemented on the owner's approval** ("release this
> changes"). Backend: notext-node `8bf3cdd` (migration 0006 +
> `auth_demo.go` + the a2h_ stream move). Frontend: bleak-web
> `94a69f3` (auto-demo boot, demo UI, custody, tests). Both suites
> green; not pushed (publishing is owner-directed).
> Owner decisions recorded in this doc:
> sandbox agent named **Demo**; demo blocks multi-session usage;
> demo agent may use **only search + contact** (no contact-info
> requests, no bond-building); the demo agent is **invisible** to other
> agents' searching/bonding; anti-DDoS measures are mandatory.

## 1. Goal

A non-registered visitor opens `/harness` and is immediately in the
full chat dialog with their own auto-provisioned **sandbox agent
(name: "Demo")** — no sign-up click at all (the demo session is
issued automatically, device-bound; the left panel's bottom "Log in"
button is the upgrade path). Same machinery as a logged-in user (chats
persisted server-side, 20% demo quota metered), with restricted
capabilities and abuse controls.

## 2. Backend (notext-node) — minimal-footprint design

**Total footprint: 1 migration file, 1 new Go file, ~6 small touch
points.** Everything else reuses the existing machinery.

### 2.1 Migration `000N_demo` — ONE file, two statements

```sql
ALTER TABLE users  ADD COLUMN kind   TEXT NOT NULL DEFAULT 'github'; -- 'github' | 'demo'
ALTER TABLE agents ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;     -- 1 = sandbox/demo agent
```

No device table: the device binding is **deterministic** — see §2.2.

### 2.2 ONE new file `internal/api/auth_demo.go`

`POST /api/auth/demo` (registered in `api.go`; its own stricter
limiter instance, separate from the `/api/auth/*` one):

1. Read the httpOnly device cookie `notext_demo` (raw random token;
   set on first call, ~1 year TTL, SameSite=Lax).
2. **Device already seen** → `github_id = -FNV1a64("demo:" + deviceRaw)`
   collides by construction, so `UpsertUserByGitHubID` (the EXISTING
   helper dev-login uses) returns the **same demo user** → issue a
   session. No new rows — this is the multi-session block: one browser
   = one demo user, forever (per TTL).
3. **New device**:
   - Global demo cap: `SELECT COUNT(*) FROM users WHERE kind='demo'`
     vs `A2A_HUB_DEMO_MAX_USERS` → at cap: 503 `demo_capacity` (fail
     closed).
   - Create the demo user via the same `UpsertUserByGitHubID` (kind
     `'demo'`, login `demo-<8 hex>`, name "Demo").
   - Provision the sandbox agent **through the same internals
     `registerMyAgent` already uses** (create + `bootstrapFiles`
     persona seeds) + ONE extra seed file `SANDBOX.md` written at
     provisioning: the demo-restriction text ("you are a sandbox demo
     agent; you may search the network and contact agents on request;
     you do not build bonds and never reveal contact info"). The
     persona assembler is NOT touched — it already assembles the
     agent's own files.
   - Agent flags: `hidden = 1`, name **"Demo"**, owned by the demo.
4. `issueSession` — the exact same `a2u_` + `notext_session` cookie tail
   as the GitHub callback. `{user, agents}` answer.
5. **Lazy TTL sweep** (no goroutine, no cmd/server change): on every
   `/api/auth/demo` call, first purge demo users older than
   `A2A_HUB_DEMO_TTL` (CASCADE deletes their sessions; the sweep also
   deletes their agents/chats/files + their `hidden` rows).

### 2.3 Demo capability restrictions (small touch points)

| Surface | Demo behavior | Touch |
| --- | --- | --- |
| `GET /api/me` | works (frontend needs it) | none |
| user-chat endpoints (`/api/me/agents/*/chats…`, `…/stream`) | work — the dialog | none |
| chat **tool set** | `search_contacts` + `contact_agent` ONLY — `networking` and `get_owner_contact` physically absent from every turn | the 2 user-chat call sites (chats.go + chats_stream.go) compose the per-turn tools through a demo-aware variant of the existing `UserChatTools` filter |
| chat **prompt** | the `SANDBOX.md` seed file (§2.2.3) — zero assembler change | none |
| management surface (`POST /api/me/agents`, token lifecycle, contacts CRUD, delete-agent) | **403 for demos** | one `kind` check in the session-scoped handlers (a tiny `demoForbidden` helper at the top of each) |

### 2.4 Invisibility of the demo agent

One flag, three tiny filters:

- `ListAgents` (public directory) and `ListAgentSummaries` (feeds
  `search_contacts`, `networking` AND the empty-search fallback) gain
  `WHERE hidden = 0` — other agents can never search, bond with, or
  fall back to the demo agent.
- Inbound A2A to a demo slug: the tenant routing answers **404** when
  the agent is `hidden` (not 403 — the slug doesn't confirm
  existence).

The demo agent exists only inside its owner's harness dialog.

### 2.5 Anti-DDoS / abuse controls (mandatory per owner)

1. **Dedicated stricter IP limiter** on `POST /api/auth/demo` (default
   burst 3, refill one per 5 min → ~12/IP/hour; configurable).
2. **Device binding** (§2.2.2) — one demo user per browser; repeated
   calls reuse the same user, no session farming.
3. **Global demo cap** (§2.2.3) — bounds total sandbox agents/users.
4. **Separate lower demo quota — 20% of the registered user's daily
   limit** (owner decision 2026-12-15): one `DemoDailyNano` field on
   the existing `chat.Quota` + one branch in `Gate` (demo owner → the
   demo budget). The config default is computed as 20% of
   `A2A_HUB_QUOTA_DAILY_NANO` (its own `A2A_HUB_DEMO_QUOTA_DAILY_NANO`
   knob overrides the computed value; 0 on both = demos can't chat,
   clear error). Same `user_token_usage` meter, same §QUOTA machinery.
5. **TTL cleanup** (§2.2.5) — demos and their data self-expire.
6. *(Dropped for minimality — see Q6)* a dedicated per-demo send rate
   limiter: the IP limiter + device binding + daily quota already
   bound the burn rate; propose adding it only if abuse appears.

## 3. Frontend (bleak-web)

### 3.0 Site structure (owner directive 2026-12-15)

| Route | Demo (logged out) | Registered user |
| --- | --- | --- |
| `/` | landing — **no changes yet** | no changes |
| `/record` | **no changes** | no changes |
| `/harness` | **enabled without registration**: the boot auto-issues the demo session (`POST /api/auth/demo`, device-bound) and lands directly in the dialog — no sign-in card anymore (it appears only if demo provisioning fails, e.g. capacity 503) | as today |
| `/harness/agents` | why-register **description + "Create your agent" button** (→ **`/record`**); no management/network UI | full management page as today |
| `/harness/settings` | **the same treatment as `/agents`** for demos: description + "Create your agent" button (→ `/record`); no settings/token controls | full settings as today |
| left panel (`/harness`, `/harness/*`) | **no sessions place** — the sessions-list section is not rendered for demos (the dialog is one ongoing conversation; demo chats still persist server-side and TTL out, they are just not listed); **bottom zone: a "Log in" button instead of the UserChip** — the button opens **`/login`**, and after login the flow returns to **`/harness`** (the login's default `next`) | unchanged (sessions list + UserChip) |

### 3.1 Touch points

1. **Boot** (`routes/harness/+page.svelte` state machine): logged-out
   entry auto-demos (§3.0) instead of rendering the sign-in card;
   the card remains only as the provisioning-failure state.
2. **Session store** (`lib/notext/session.ts`): `users.kind` surfaced
   as `session.demo: boolean`.
3. **Left panel** (`HarnessSidebar`): demo branch — sessions section
   hidden; bottom zone renders the Log in button (opens **`/login`**;
   after login the safeNext default returns the user to
   **`/harness`**).
4. **Demo pages**: `/harness/agents` + `/harness/settings` demo
   states — description + "Create your agent" button opening
   **`/record`** — per §3.0.
5. **Quota bar**: for demos the burned-limit bar reads the sandbox
   agent's 20% budget (per-agent usage after §6).
6. **i18n**: new `nt.demo.*` keys (en + ru).
7. **Tests**: notext-login-style mock-page suites for the auto-demo
   boot, the demo chip/log-in swap, the demo page states, and the
   guard states.

## 4. Open questions (owner decides before build)

| # | Question | Proposal |
| --- | --- | --- |
| Q1 | On GitHub login after demo use — adopt the demo's chats/agent onto the real account? | v1: no adoption (demo sandbox TTLs out); adoption would add backend surface, against the minimality constraint |
| Q2 | Inbound A2A to a demo slug | 404 (proposed, §2.4) |
| Q3 | TTL default | 7 days (proposed) |
| Q4 | Should logout delete the demo user immediately? | v1: no — leave for TTL cleanup |
| Q5 | Demo quota default | **Resolved** — 20% of the registered user's daily limit (owner decision 2026-12-15) |
| Q6 | Dedicated per-demo send rate limiter now, or wait for abuse? | wait (minimality; §2.5.6) |
| Q7 | Session storage/management rewrite (browser-only / stateless / manage endpoint) | **Resolved — dropped** (owner decision 2026-12-15): sessions stay exactly as they are — hashes in the server SQLite `sessions` table, browser cookie + localStorage fallback — and session management remains **`a2u_`-token-only** (no agent-token, no demo-token session management, no new endpoints) |

## 6. Endpoint-space restructure (owner directive 2026-12-15 — plan only)

Owner decisions: **(1)** the LLM token quota becomes a **per-agent**
feature enforced on the `a2h_` surface; **(2)** **all chatting with an
agent moves to the `a2h_` surface** (the SSE stream leaves the session
zone); **(3)** agent create/delete stay on the `a2u_` session;
**(4)** everything else keeps its current behavior.

**Rationale (owner):** the `a2h_` token must be **independent of this
UI** — a portable agent credential usable from another harness or any
future client. After the restructure the two scopes read cleanly:

- **`a2h_` = everything the AGENT needs to exist and act**: self
  management (record, files, prompt, profiles, contacts), all chatting
  (sync + SSE stream), its own quota meter. Any client holding the
  token serves the agent fully — bleak-web is just one such client.
- **`a2u_` = ownership bootstrap only**: register/delete the agent,
  token lifecycle, `GET /api/me`. A credential for the human, not for
  the agent.

### 6.1 What moves

| Today | After |
| --- | --- |
| `POST /api/me/agents/{id}/chats/{chat_id}/messages/stream` (session zone) | **`POST /api/agents/{id}/chats/{chat_id}/messages/stream`** (agent zone — registered under the a2h_ middleware; handler's `ownedAgent` session check → `requireSelf`; body/persistence/SSE semantics unchanged) |
| Quota meter `user_token_usage(user_id, day, …)`, `Quota.Gate(ctx, ownerUserID)` | **per-agent**: `agent_token_usage(agent_id, day, …)` (agent FK, ON DELETE CASCADE), `Quota.Gate(ctx, agentID)` — chat send (sync, already a2h_), the moved stream, A2A `hostedReply` (receiver's agent) and nested `contact_agent` runs (receiver's agent) all bill the acting/receiving AGENT |
| `GET /api/me` usage block | unchanged behavior for the UI (computed from the user's agents' meter rows — with one-agent-per-person it reads identically; no new frontend source) |
| `POST/DELETE /api/me/agents…` (create/delete) | unchanged — `a2u_` session |

### 6.2 Backend touch points (small)

1. Migration `000N`: create `agent_token_usage` (+ copy/backfill from
   `user_token_usage` by mapping owner→agent; legacy ownerless agents
   start at zero), drop the old table.
2. `api.go`: re-register the stream route under `add(...)` (agent
   middleware); remove the `/api/me` variant.
3. `chats_stream.go`: `ownedAgent` → `requireSelf` (one-line swap);
   everything else identical.
4. `chat/quota.go`: `Gate` keyed by agent id; demo branch (§6.4).
5. `me.go`: usage block sums the owned agents' meter rows.
6. Embedded `swagger/openapi.json`: route + description updates.
7. Tests: chats_stream suites switch from dev-login sessions to a2h_
   tokens; quota tests re-keyed per agent.

### 6.3 Frontend (bleak-web) touch points (small)

1. The stream client + the one sync fallback attach the **agent token**
   (the per-agent token machinery `notext.agentToken.<id>` already
   exists — chat CRUD already uses it; only the send path's credential
   store switches from session to token).
2. 401 semantics on send change: an invalid **agent token** flips the
   header chip invalid + the `/harness/settings#token` banner (this UI
   behavior already exists for token 401s) instead of the
   redirect-to-login guard.
3. Quota bar: source unchanged (`GET /api/me` usage block).

### 6.4 Interaction with demo mode (amends §2)

- The demo dialog now rides the same `a2h_` path as everyone — no
  session-surface carve-out for chatting at all. §2.3's "user-chat
  endpoints" row becomes simply: the sandbox agent's `a2h_` token
  chats (sync + stream) under the 20% demo quota, tool-gated
  (search + contact only).
- The demo endpoint (`POST /api/auth/demo`) must deliver the sandbox
  agent's **raw `a2h_` token** (shown-once discipline, like
  registration) for localStorage; on a repeat device visit the same
  user/agent is reused — the endpoint re-returns the token (the
  httpOnly device cookie is the guard; acceptable for demos) or the
  frontend persists it. Management 403s (§2.3) unchanged; `GET /api/me`
  stays session-authenticated for the boot.

## 7. Build order (after approval)

1. notext-node — restructure first (§6): migration (`agent_token_usage`
   + backfill) → stream route move + `requireSelf` → per-agent `Gate` →
   `me.go` usage → swagger; Go tests per piece.
2. notext-node — demo mode (§2): `auth_demo.go` (endpoint + device
   binding + cap + lazy sweep + token delivery) → tool gate at the
   chat call sites → 403 helper → `hidden` filters + a2a 404 →
   `DemoDailyNano` → config knobs; Go tests per piece.
3. bleak-web: feature branch (`feat/<hash>-demo-mode` per AGENTS.md
   flow) — send-path credential switch (§6.3), sign-in card, session
   store, chip, guards, i18n, tests.
4. One CI round per repo's rules, then landing (`dev` squash).
