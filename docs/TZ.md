# notext-web — TZ (implementation breakdown, v1)

Architect instance: `9cff90d7` (2026-12-02, pass 2). Derived from the
**APPROVED** `docs/DESIGN.md` (v1, owner "continue" 2026-12-02 — all six
§11 items stand AS DESIGNED), `docs/Concept.md` (v1 APPROVED) and the
working-tree `docs/ARCHITECTURE.md` (architect pass 1). Contract:
`/mount/notext-node/internal/swagger/openapi.json` (A2A Conversations Hub
API 1.1.0) + the handler sources — **all §9 methods are DELIVERED** (Concept
§12.n): every feature below binds to live endpoints; the mock transport is a
dev/offline fallback only.

This TZ **replaces the old bleak-web TZ entirely**. Workers never talk to the
owner: work strictly from your task card + your tz-section + the DESIGN
sections it references.

---

## 0. Reading map

| Who | Reads |
| --- | --- |
| **worker** starting a task | Your task card (`criteria` + `test_cases` + `constraints`) + **your tz-section** (Part I §I0 for the scaffold feature, §8.N for build features) + the DESIGN sections your section references + Part I sections it names. Nothing else. |
| **process** | §8 (feature table + sections) + §8.8 (token-budget policy) + AGENTS.md |
| **design** | docs/DESIGN.md (its own revisions) |
| API contract | `/mount/notext-node/internal/swagger/openapi.json` + `/mount/notext-node/README.md` (read-only) |

Section references in task cards (`tz_section`) use exactly these ids:
`Part I §I0` (scaffold) and `§8.1` … `§8.7` (build features). `§8.8` is the
token-budget policy — never a task's section.

---

# Part I — Foundation & cross-cutting (implemented by Feature 0)

Everything in Part I is **cross-cutting**: build features reference these
sections instead of re-explaining them. Feature 0 (§I0) is the ONE feature
that lands Part I; later features consume it and never re-implement it.

## I0. Feature 0 — `notext-scaffold` (MANDATORY first feature)

**Branch:** `feat/<hash>-notext-scaffold` (worker work branch
`sub/<hash>-notext-scaffold`). **Depends on:** nothing. **MVP mapping:**
Concept §11 item 1 (the flag-gating half) + item 7 (gates green) + the
foundation for items 2–6.

**Situation:** the architect pass already scaffolded the pivot in the
working tree (uncommitted). This feature **reviews, completes and commits**
that work through the normal feature flow (normal CI + owner merge
approval — the architect's private scaffold-commit plan was CANCELLED; this
feature replaces it).

**Scope A — land the scaffolded files (review, fix if broken, commit; do not
redesign them):**

```
packages/api-client/src/notext/**          (types.ts, errors.ts, client.ts, mocks.ts, index.ts)
packages/api-client/package.json           (the "./notext" subpath export)
packages/api-client/tests/notext-client.test.ts
packages/api-client/tests/notext-mocks.test.ts
apps/web/src/lib/notext/**                 (flags.ts, api.ts, session.ts, agentTokens.ts, login.ts)
apps/web/src/lib/components/notext/ProductChangedNotice.svelte
apps/web/src/routes/login/+page.svelte
apps/web/src/routes/harness/**             (+layout.svelte guard/shell skeleton + 5 page stubs)
apps/web/src/routes/+layout.svelte         (root-layout legacy-route gate + TabBar gating)
apps/web/vite.config.ts                    (envPrefix: ['VITE_','PUBLIC_'])
apps/web/src/vite-env.d.ts                 (ImportMetaEnv flag types)
.env.example                               (PUBLIC_PRODUCT / PUBLIC_API_MOCKS)
```

**Scope B — land the pending docs (commit only, no edits):**
`docs/ARCHITECTURE.md`, `docs/DESIGN.md` (**APPROVED — must land with this
feature**), `docs/DOCS-INDEX.md`, the working-tree state of
`docs/Concept.md`, session records
`docs/sessions/9cff90d7.md` / `docs/sessions/d8d11a0e.md` /
`docs/sessions/e8072df5.md`, and the staged deletion of the tracked
`docs/logs/1640ba9e.log`. If a mechanical permission denies `git add` on any
of these paths, commit everything else and report the exact paths in
"ADVICE NEEDED" form — the process lands them.

**Scope C — complete the Part I foundations (§I1–§I7) that the scaffold
doesn't have yet:** the notext token file + disjointness guard (§I1), the
`nt.*` i18n skeleton for `nt.shell.*` / `nt.common.*` / `nt.errors.*` /
`nt.gate.*` / `nt.login.*` in BOTH dictionaries (§I2, EN values verbatim
from DESIGN §6.2, RU = EN mirrors), wire the gate notice to `nt.gate.*`,
the shared notext kit components (§I3), the `activeAgent` store + inventory
test (§I4), and the `safeNext` DESIGN regex update (§I6).

**Feature 0 acceptance criteria:**
- [ ] `make lint && make test && make build` green; **additionally verified
  with both `PUBLIC_PRODUCT=bleak` and `PUBLIC_API_MOCKS=1` builds** (the
  CI run is the standard gate; the worker verifies flag modes locally once
  and notes it in the report).
- [ ] All scaffold files above are committed; the bleak legacy tree is
  byte-untouched except the root-layout gate.
- [ ] The gated legacy routes render the notice; `/`, `/login`,
  `/harness/*` render; in `bleak` mode the old product behaves as before
  (TabBar logic intact).
- [ ] §I1–§I7 foundations exist with their tests (below).

## I1. Design tokens (DESIGN §2)

- New file `apps/web/src/lib/components/notext/tokens-notext.css`, imported
  by the root `routes/+layout.svelte` (once, global). Declares the **Concept
  §6 palette verbatim on `:root`** — `--bg-canvas #0d1117`, `--bg-surface
  #161b22`, `--bg-overlay #1c2128`, `--border-default #30363d`,
  `--border-muted #21262d`, `--text-primary #e6edf3`, `--text-secondary
  #9198a1`, `--text-tertiary #6e7681`, `--accent-green #238636`,
  `--success-text #3fb950`, `--accent-blue #4493f8`, `--accent-purple
  #bc8cff`, `--danger #f85149`, `--warning #d29922` — plus the `--nt-*`
  derived set from DESIGN §2.2 (`--nt-font-sans`, `--nt-font-mono`,
  `--nt-radius-input|card|panel`, `--nt-space-1…8`, `--nt-focus-ring`,
  `--nt-dot-pulse`) and the §2.4/§2.5 component-metric values as needed.
- **Notext components reference ONLY these tokens — never a raw hex, never
  a bleak `--color-*` token.** (`--text-tertiary` is decorative-only;
  green/blue fills use white labels.)
- Guard test `apps/web/tests/notext-tokens.test.ts`: (a) every Concept §6
  name is declared in the file with its exact value; (b) the declared name
  sets are **disjoint** from the bleak families (`--color-*`, `--space-*`,
  `--radius-*`, `--font-*`, `--touch-target`, `--color-deepa-*`); (c) the
  file is imported by the root layout.

## I2. i18n — the `nt.*` namespace (DESIGN §6.2)

- All harness copy lives under `nt.*` keys in BOTH dictionaries
  (`lib/i18n/{en,ru}.ts`) from the first feature that needs them — the
  existing parity test (exact key-set equality) fails otherwise. EN values
  verbatim from DESIGN §6.2/§3–§4; **RU values ship as EN mirrors initially
  and the full proper RU translation is completed and verified by the
  §8.7 sweep** (owner decision: RU delivered in the same release, not
  post-MVP).
- Key ownership (no duplication): Feature 0 adds `nt.shell.*`, `nt.common.*`,
  `nt.errors.*`, `nt.gate.*`, `nt.login.*`; §8.2 adds `nt.harness.*`,
  `nt.chat.*`; §8.3 adds `nt.register.*`, `nt.reveal.*`; §8.4 adds
  `nt.agents.*`; §8.5 adds `nt.settings.*`. Each feature adds its keys to
  both dictionaries in the same change.
- Interpolation uses the existing `{placeholder}` convention and
  `translate(locale, key)`.

## I3. Shared notext kit (`apps/web/src/lib/components/notext/kit/`)

Per DESIGN §10: `GradientLogo.svelte`, `StatusChip.svelte`,
`CopyButton.svelte`, `MaskedToken.svelte`, `ConfirmDialog.svelte`,
`JsonModal.svelte`, `ErrorCard.svelte`. Deliberately **separate from the
bleak components of the same names** (the bleak tree is gated/frozen —
notext code does not import from it). Each is a small token-driven Svelte 5
component with a smoke test in `tests/notext-kit.test.ts`. Rules: modals
trap focus + Esc + return focus (§7); copy buttons announce "Copied" via
`role="status"`; no component calls `fetch`.

## I4. Session & token custody (ARCHITECTURE §3.3/§6, DESIGN §1.2)

Already scaffolded (`lib/notext/session.ts`, `lib/notext/agentTokens.ts`)
— Feature 0 adds the last store:

- `lib/notext/activeAgent.ts`: `activeAgent` writable (id string or null),
  persisted to `localStorage["notext.activeAgent"]`; written on agent
  selection, cleared on logout and on agent delete. Inventory test: the
  notext key family is exactly `notext.session`, `notext.agentToken.*`,
  `notext.activeAgent` — nothing else (extend the storage-inventory
  pattern).
- Custody discipline (binding, all features): tokens never logged, never in
  URLs, never in error copy; masked by default; the only writes to
  `notext.*` keys happen in their own modules.

## I5. Error-shape contract (ARCHITECTURE §5.2, DESIGN §1.2)

- Every harness page handles `NotextApiError {status, code, endpoint}` (the
  server body is `{error:{code,message}}`) and `NotextNetworkError`:
  - `401 unauthorized` on a **session** call → clear the session store +
    redirect `/login?next=<current harness path>` (guard semantics;
    mid-session expiry identical).
  - `401/403` on an **agent-token** call → inline "token invalid /
    suspended" panel state with a `/harness/settings#token` link — never a
    redirect (the session stays).
  - `NotextNetworkError` → inline error card + Retry ("Can't reach the
    hub." = `nt.common.error.generic`).
  - Unexpected codes → generic state with the server's human `message`
    verbatim + the code in tertiary (`nt.common.error.unexpected`).
- The mapped-code copy table (`nt.errors.agent_limit|conflict|
  reserved_slug|slug_cooldown|invalid_slug|not_found|unauthorized`) is
  DESIGN §4.4's table — reused wherever those codes surface. No
  `alert()`/`confirm()` anywhere; confirms are ConfirmDialog.

## I6. Route guard & `?next` policy (DESIGN §1.1/§3.4/§4.2)

- `harness/+layout.svelte` runs `initSession()` once per harness entry;
  no valid session → redirect `/login?next=<current path>`; all
  `/harness/*` require it. `/login` with a valid session redirects to
  `next`/`/harness` (the card never renders twice).
- **Feature 0 updates the scaffold's `safeNext`** (currently an exact
  5-path whitelist) to the DESIGN rule: accept `next` iff it matches
  `^/harness(/|$)` (query strings on the return path are dropped — e.g.
  `/harness?chat=x` falls back to `/harness`), else `/harness`. Update
  `tests/notext-session.test.ts` accordingly.

## I7. Testing conventions & sweep constraints (binding for all features)

- Gates: `make lint && make test && make build` (one CI round per feature,
  on the feat branch). No new npm dependencies without the owner's explicit
  approval (none are expected — everything is Svelte 5 + existing dev deps).
- CI-enforced repo invariants the notext code must respect:
  - **No raw hex in any `.svelte` file** (the sweep test scans all of
    `src/`) — hexes live only in `tokens-notext.css` / `tokens.css`.
  - **The token `sendMessage` must never appear in `apps/web/src`** (a
    sweep grep denies it — the client method is `postChatMessage`).
  - **`new Poller(...)` only in route files** (never in lib/components).
  - Navigation via `resolve()` (`$app/paths`); backend URLs (agent cards)
    are computed strings on `<a rel="external">`.
  - Storage inventory: only the `notext.*` keys of §I4.
- Test placement: api-client tests in `packages/api-client/tests/notext-*`,
  web tests in `apps/web/tests/notext-*.test.ts`; pure logic (parsers,
  state machines, bundle) is extracted into `lib/notext/*.ts` modules and
  unit-tested there; components get `@testing-library/svelte` smoke/state
  tests with the transport injected/mocked.

---

# Part II — Feature list (build order)

> **§8.8 Token-budget policy (process directive, binding).** One feature =
> one task = one worker instance = one hash. Worker sessions are capped at
> **200 steps** (agent config) with OpenCode's automatic compaction. The
> worker reads **only**: its task card (criteria/test cases/constraints),
> **its own tz-section** (`§8.1`–`§8.7`, or Part I §I0 for the scaffold
> feature), the DESIGN sections that section references, and the Part I
> sections it names — plus the read-only contract sources
> (`/mount/notext-node/internal/swagger/openapi.json`, handler sources,
> README) when pinning shapes. Workers do NOT read other features'
> sections, the whole TZ, or the whole DESIGN. Shared machinery is
> referenced from Part I, never duplicated between sections; if a worker
> finds a needed fact missing from its section, it reports the gap to the
> process (ADVICE NEEDED) instead of guessing.

## §8.0 Feature table (build order)

| # | tz-section | Branch slug | Feature | depends_on | MVP (Concept §11) |
| --- | --- | --- | --- | --- | --- |
| 0 | Part I §I0 | `notext-scaffold` | Land scaffold + flag gating + Part I foundations | — | 1 (gating), 7 |
| 1 | §8.1 | `github-login-flow` | `/login` full flow (real §9.1) | 0 | 2 |
| 2 | §8.2 | `harness-shell-sessions` | Harness shell + `/harness` dialog | 1 | 2 (routing), 4 |
| 3 | §8.3 | `agent-registration` | `/harness/register` + token reveal | 1, 2 | 3 |
| 4 | §8.4 | `agents-management-network` | `/harness/agents` (files, A2A, portability, delete) | 1, 2, 3 | 5 |
| 5 | §8.5 | `settings-token-panel` | `/harness/settings` + `/harness/token` | 1, 2, 3 | 6 |
| 6 | §8.6 | `landing-recontent` | Landing blocks re-content + live stats | 0 | 1 |
| 7 | §8.7 | `parity-a11y-sweep` | RU/EN + a11y + verification sweep | 0–6 | 7 (final gate) |

Parallelism: §8.6 may run concurrently with §8.2–§8.5 (it depends only on
Feature 0). Everything else is strictly ordered. The process opens each
feature with `scripts/open-feature.sh <slug> [depends] --as <processHash>`
and fills criteria/tests/constraints from the section's AC/test/constraint
lists.

---

## §8.1 `/login` — GitHub sign-in, full flow (DESIGN §4.2)

**Read with this section:** DESIGN §4.2 (page spec — the authority),
Part I §I2/§I3/§I5/§I6/§I7. Component inventory: DESIGN §10.

**Files.** `apps/web/src/routes/login/+page.svelte` (rebuild the scaffold
stub into the full page); `apps/web/src/lib/notext/login.ts` (extend the
popup+poll mechanism into an explicit state machine); i18n `nt.login.*`
keys (both dicts); tests `tests/notext-login.test.ts` (+ extend
`tests/notext-session.test.ts` for safeNext).

**Components/state.** Page states: `idle → waiting → done | error(reason)`
+ the popup-blocked branch + the already-authed redirect. Extract the
machine into a pure module (`loginMachine` or exported functions with an
injectable clock/poll) so states are unit-testable without a popup.
Waiting state: disabled button + spinner, Cancel ghost (aborts the poll
timer, closes the popup, back to idle), hint line; `aria-live="polite"`.
Error card: mapped messages for `429` / `503 not_configured` / `502` /
network (`nt.login.error.*`), `role="alert"`, "Try again" default button.
Popup-blocked: inline notice + "Open GitHub" default button (same-window
navigation). Already-authed on mount → immediate redirect to
`next`/`/harness`.

**Mechanism (pinned — ARCHITECTURE §3.2).** Click → `window.open(notext.githubStartUrl())`;
opener polls `notext.me()` (cookie; NO token argument) every **1.5 s, ≤
180 s**; success → close popup, session store set, `goto(resolve(next))`.
Same-window degradation when `window.open` returns null. Error detection
pragmatics (technical refinement of the DESIGN's error table): after the
popup closes **without** a session, the opener attempts one same-origin
read of the popup's final body (`{error:{code}}` → map `not_configured`
and friends); when the popup is cross-origin (mid-GitHub) or the read
fails, fall back to the generic error card. Never block the UI on this —
the poll is the source of truth for success.

**Endpoints (shapes from openapi.json).**
- `GET /api/auth/github/start` — browser navigation only (302 → GitHub;
  429 rate-limit / 503 `not_configured` are what the mapped errors cover).
  Never `fetch`ed.
- `GET /api/me` — the poll: 200 `{user:{id,login,name?,avatar_url?},
  agents:[{id,slug,name?,description?,status?,public_url?,created_at?}]}`
  → success; 401 `{error:{code:"unauthorized",…}}` → keep polling.
- `GET /api/auth/github/callback` — backend-internal passthrough; the SPA
  never calls it.

**Test cases.** (a) pure state machine: idle→waiting→done routes to
`next`; cancel aborts; timeout 180 s → error; (b) mapped-error table
(429/503/502/network → exact copy keys); (c) safeNext regex cases
(`/harness` ✓, `/harness/settings` ✓, `/login` ✗, `//evil` ✗, absent →
`/harness`); (d) already-authed redirect; (e) component smoke: one
GitHub-blue button (never green), waiting state announced politely.

**Acceptance criteria (DESIGN §4.2).** Exactly one GitHub-blue "Sign in
with GitHub" button with the mark; popup opens, waiting state + working
cancel; success lands on validated `next` (default `/harness`) and the
harness shows the right state per `GET /api/me` agent count; 429/503/502/
network render the mapped error card with Try again; a valid session on
arrival redirects without showing the card; out-of-scope `?next=` ignored;
**no token material in URLs, logs, or the DOM** beyond the cookie/
`notext.session` fallback.

**Constraints.** No new dependencies (the GitHub mark is inline SVG);
`window.open`/timers must be injectable/mocked in tests; do-not-touch:
bleak routes, `Makefile`, `AGENTS.md`, `.opencode/**`,
`/mount/notext-node/**`, `docs/Concept.md`, `docs/TZ.md`.

---

## §8.2 Harness shell + `/harness` Sessions dialog (DESIGN §3, §4.3)

**Read with this section:** DESIGN §3 (shell — the authority), §4.3
(Sessions page — the authority), §2 (tokens), Part I §I1–§I7. Inventory:
DESIGN §10 (`HarnessSidebar`, `SessionList`, `SessionListItem`, `UserChip`,
`AgentHeader`, `Transcript`, `MessageTurn`, `ToolCallRow`,
`ThinkingIndicator`, `Composer`, `SessionChipRow`).

**Files.** `routes/harness/+layout.svelte` (replace the skeleton with the
full shell per DESIGN §3: 240px sidebar → 64px icon rail <768px, nav items
with active 2px `--accent-blue` edge, sessions list, user chip, mobile
behavior §3.2); `routes/harness/+page.svelte` (the three states);
`lib/components/notext/shell/*` and `lib/components/notext/sessions/*`;
`lib/notext/toolcalls.ts` (pure metadata parser); page-owned chat state +
the 15 s session-list `Poller` (route file only); i18n `nt.harness.*` +
`nt.chat.*` (both dicts); tests `tests/notext-toolcalls.test.ts`,
`tests/notext-composer.test.ts`, `tests/notext-sessions-page.test.ts`,
`tests/notext-shell.test.ts`.

**The three states** (keyed off `GET /api/me` + `GET …/chats`, DESIGN §4.3):
A no-agent → ONLY the centered "Create your agent" block + why-copy +
single green Register button (loading: one quiet spinner; error: card +
Retry); B agent, no sessions → gradient logo + welcome + composer (Enter
creates the first session); C sessions exist → header / transcript /
composer.

**Tool-call rows — exact metadata encoding (pinned from
`/mount/notext-node/internal/chat/chat.go`; technical refinement of the
DESIGN's simplified shape — parse THIS):**
- an `agent` turn's `metadata` is JSON
  `{"tool_calls":[{"id":"…","type":"function","function":{"name":"…","arguments":"<json string>"}}]}`
  (OpenAI-style **nested `function` object**) → one collapsible row per
  tool call: `▶ {function.name} · {arguments truncated ~64 chars}`, raw
  panel shows the full arguments JSON;
- each following `tool` turn's `metadata` is `{"tool_call_id":"…"}` →
  grouped under the matching call's row as the result panel;
- unparseable/absent metadata → fallback row `nt.chat.toolcall.fallback`
  with the raw string. Rows collapsed by default; `<button aria-expanded>`
  + Enter/Space.

**Composer.** Rounded 12px panel on `--bg-overlay`; textarea autosize ≤6
rows; **Enter sends, Shift+Enter newlines** (IME-composition guarded);
Send (blue) disabled when empty/whitespace or in-flight; attachment
button visible-**disabled** with the v1 tooltip
(`nt.chat.attachment.tooltip`, `aria-disabled` + title + sr-only note);
in-flight → textarea disabled + spinner; "thinking…" placeholder row
(pulsing dots, `aria-live` once) while `POST …/chats/{chat_id}` is in
flight; on success **refetch the transcript once** (tool-turn
reconciliation); `502 llm_unavailable|llm_error` → inline error bubble +
Retry (exact message re-sent, textarea text preserved); agent-surface 401
→ header status flips + one-line banner with a Settings link.

**State B create flow (pinned).** Enter → `POST /api/agents/{id}/chats`
with `{title: <first ~48 chars of the message>}` → 201 `{chat_id,…}` →
`POST /api/agents/{id}/chats/{chat_id}` with `{message}` → refetch →
state C with the new session active.

**Header link (pinned — never recomposed).** URL =
`GET /a2a/{slug}/.well-known/agent-card.json` →
`supportedInterfaces[0].url`, falling back to the OwnedAgent `public_url`
from `GET /api/me`. Rendered as ONE link (icon + name),
`rel="external"` + `target="_blank"` + full-URL `title`.

**Session switching.** Sidebar rows + mobile chip row → `/harness?chat=<id>`
(`replaceState`); deleting the active session → next newest, or state B.

**Endpoints (all agent-token calls use the stored
`notext.agentToken.<agentId>`).**
- `GET /api/me` — guard/user chip/agent resolution
  (`{user, agents:[OwnedAgent]}`).
- `GET /api/agents/{id}/chats` → `{chats:[{id,title?,last_message?,
  created_at?,updated_at?}]}` — on-entry + after create/delete + 15 s
  light poll while visible (hidden tab → pause).
- `POST /api/agents/{id}/chats` body `{title?}` → 201
  `{chat_id, title, created_at}`.
- `GET /api/agents/{id}/chats/{chat_id}` → `{id, title?, created_at?,
  updated_at?, messages:[{id, seq?, role:"user"|"agent"|"tool",
  content?, metadata?}]}`.
- `POST /api/agents/{id}/chats/{chat_id}` body `{message}` → 200
  `{chat_id, reply}`; 502 `{error:{code:"llm_unavailable"|"llm_error",…}}`.
- `DELETE /api/agents/{id}/chats/{chat_id}` → 204.
- `GET /api/agents/{id}` → `Agent` (connection chip: 200 connected /
  401 token invalid / 403 suspended / no-token).
- `GET /a2a/{slug}/.well-known/agent-card.json` → `AgentCard`.

**Test cases.** (a) toolcalls parser: the exact encodings above, grouping
by id, fallback row; (b) composer: Enter/Shift+Enter/IME, disabled-while-
in-flight, attachment disabled, text preserved on 502; (c) transcript
rendering: bubbles/blocks/tool rows, scroll pinned to bottom, polite
announcements; (d) session switch/delete-active fallback + `?chat=` sync;
(e) status chip mapping (200/401/403/none); (f) shell: nav active states,
`/harness/token` highlights Settings, logout clears session +
`notext.session` + `notext.activeAgent` → `/login`; (g) mobile chip row
present, rail 64px.

**Acceptance criteria (DESIGN §4.3 list, mirrored in the task card).**

**Constraints.** `new Poller` only in the route file; no `sendMessage`
token anywhere (client method is `postChatMessage`); no raw hex; no new
dependencies; do-not-touch per Part I §I0 scope A list + bleak tree.

---

## §8.3 `/harness/register` — registration + token reveal (DESIGN §4.4)

**Read with this section:** DESIGN §4.4 (the authority), Part I §I3–§I7.
Inventory: `SlugField`, `UrlModeChoice`, `FileDropSlot`, `PersonaExplainer`,
`TokenReveal`.

**Files.** `routes/harness/register/+page.svelte` (rebuild the stub);
`lib/components/notext/register/*`; `lib/notext/registration.ts` (pure:
slug rule, submit orchestration, partial-upload accounting);
`lib/notext/reveal.ts` (pure copy-once state machine shared with renew —
§8.5 consumes it); i18n `nt.register.*` + `nt.reveal.*`; tests
`tests/notext-registration.test.ts`, `tests/notext-reveal.test.ts`.

**Form scope (DESIGN §11.4 stands):** slug, display name, description,
`url_mode` explained choice (**default `path`**), three optional `.md`
slots, SoulGen/OpenClaw explainer with the four exact links. NO
`backend_url`, NO `primary_language` in the form.

**Live slug check.** Debounce 400 ms after a shape-valid value
(`^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$`) →
`GET /api/me/agents/slug-available?slug=…` → `{available}` →
checking/available/taken inline states (`aria-live="polite"`); submit is
NEVER gated on it (the server is the authority).

**Submit sequence (pinned).** `POST /api/me/agents` (session; body
`{slug, name?, description?, url_mode}`) → 201 `{id, slug, token}`
(**token once**) → **auto-save** `saveAgentToken(id, token)` BEFORE any
copy → for each picked file (sequential): `PUT /api/agents/{id}/files/{path}`
with the issued token, body `{content, kind}` — paths `SOUL.md`/
`SKILL.md`/`IDENTITY.md`, kinds `soul|skill|identity` → then the reveal.
Any file PUT failure after creation: the agent EXISTS — inline warning
"created, but {n} file(s) failed… fix them in Agents"
(`nt.register.upload_partial`) and CONTINUE to the reveal.

**409/400 map (`nt.errors.*`, role="alert" above submit):**
`agent_limit` → one-per-person copy (manage in Agents / delete first,
24 h cool-down); `conflict` → "{slug} was just taken."; `reserved_slug`
→ reserved; `slug_cooldown` → 24 h free-up copy; `invalid_slug` → rules
copy; `401` → session redirect `/login?next=%2Fharness%2Fregister`.

**Token reveal (shared component; §8.4 import and §8.5 renew reuse it).**
Full-width `--bg-overlay` card: warning heading "This is the only time…"
+ replace/lost-token line; the token as selectable monospace text
(`overflow-wrap: anywhere`); green "Copy token" → clipboard → "Copied"
check ~1.2 s → text replaced by `a2h_••••••••••`, node removed from the
a11y tree (`aria-hidden`), button disabled "Copied once — it will not be
shown again" (warning-styled); "Already saved to this browser" note;
CTAs: blue "Go to the dialog" → `/harness`, ghost "Go to settings" →
`/harness/settings`. Enters with `role="status"` announce; refresh
mid-reveal never re-shows (memory-only); skipped-copy path states the
Renew option. Focus moves to the copy button on view swap.

**Endpoints.** `GET /api/me/agents/slug-available?slug=…` →
`{available: boolean}`; `POST /api/me/agents` → 201
`{id, slug, token}` / 409 codes above / 400 `invalid_slug`; `PUT
/api/agents/{id}/files/{path}` body `{content, kind}` (agent token) →
200 `AgentFile`.

**Test cases.** (a) slug regex + debounce; (b) `.md`-only slot validation
(click + drop, rejection copy); (c) 409 map table; (d) reveal machine:
copy → masked + a11y-removed + disabled, no re-show on "reload" (fresh
mount), auto-save wrote `notext.agentToken.<id>` before copy; (e)
partial-upload accounting; (f) component smoke (explainer links exact).

**Acceptance criteria (DESIGN §4.4 list, mirrored in the task card).**

**Constraints.** Files stay in memory only (no IndexedDB); uploads are
sequential; no new dependencies (dropzones = input + DnD events); the
reveal component must not import anything page-specific.

---

## §8.4 `/harness/agents` — management + network (DESIGN §4.5)

**Read with this section:** DESIGN §4.5 (the authority — including the
PINNED bundle schema in §4.5.5), Part I §I3–§I7. Inventory: `AgentSelector`,
`IdentityCard`, `PersonaFiles` (+`FileEditor`, `FileRow`),
`PromptPreviewModal`, `NetworkPanel` (+`TaskRow`, `TaskTranscript`),
`PortabilityPanel`, `DangerZone`.

**Files.** `routes/harness/agents/+page.svelte` (rebuild the stub);
`lib/components/notext/agents/*`; `lib/notext/bundle.ts` (pure: export
assembly + import validation); `lib/notext/a2aView.ts` (pure: A2A Task →
transcript view model); i18n `nt.agents.*`; tests
`tests/notext-bundle.test.ts`, `tests/notext-a2a-view.test.ts`,
`tests/notext-agents-page.test.ts`.

**Panels (order).** selector row (v1 = one chip) → identity (name/slug
chip/status/created/url_mode; domain block `{slug}.notext.me` + copy;
Agent Card link + "View JSON" modal; inline name/description edit →
`PUT /api/agents/{id}`) → persona files (list → inline editor; save
`PUT`, delete custom-only `DELETE`, protected-kind lock hint, "New file"
path rule `^[A-Za-z0-9/_.-]+\.md$` kind `custom`; unsaved-changes guard;
prompt-preview modal `GET …/prompt?lang=` → `{prompt, tokens}`) →
network → portability → danger zone.

**Network (public A2A, no auth).** `POST /a2a/{slug}` JSON-RPC via
`notext.a2aRequest` / `a2aListTasks` / `a2aGetTask`:
- **`tasks/list`** params `{status?, contextId?, pageSize: 20, cursor?}` →
  result `{tasks:[A2aTask], nextCursor: string|null}` ("Load more" when
  `nextCursor != null`); row = id (mono, truncated) + status chip +
  last-update (title attr) + counterparty label.
- **Counterparty pin (technical refinement — read carefully):** the
  `tasks/list` result rows carry **no** sender/counterparty metadata
  (server `Task` in list = `{id, contextId, status, artifacts?}` only).
  The counterparty label therefore fills **after expansion**: the
  `tasks/get` history's inbound message metadata `from` (the declared
  sender slug) → "with {slug}" linking to that slug's card URL
  (`/a2a/{from}/.well-known/agent-card.json`, `rel="external"`). Before
  expansion rows show `nt.agents.network.counterparty.unknown`
  ("counterparty not declared", tertiary). Never recompose URLs.
- **`tasks/get`** params `{id}` — **omit `historyLength`** (server:
  absent/0 → full history; >0 → last N) → `Task{history:[{role,
  parts:[{kind,text?,data?}]}], artifacts?}` rendered as the agent↔agent
  transcript (role chips purple local / neutral remote, text parts as
  paragraphs, data parts as collapsed monospace JSON, artifacts under a
  sub-header). Filters: status select (all/queued/working/completed/
  failed) + contextId input + Refresh; empty state `nt.agents.network.empty`.
- **RPC errors are data** (HTTP 200 + `error.code`): `-32001` task not
  found, `-32002` suspended, `-32003` agent not found, `-32601/-32602`
  invalid → the panel's error state + Refresh. (The client's
  `a2aGetTask/a2aListTasks` throw `NotextApiError` with code
  `a2a_-32001`-style — catch on that.)

**Portability.** **Export** → bundle from `GET /api/agents/{id}` +
`GET /api/agents/{id}/files` + per-file `GET …/files/{path}` +
`GET /api/agents/{id}/profiles` → download `{slug}-a2a-bundle.json`
(Blob). **Bundle schema (PINNED, DESIGN §4.5.5):** `{version: 1, kind:
"notext-a2a-bundle", exported_at, agent:{slug, name, description,
primary_language, url_mode}, files:[{path, kind, language, content}],
profiles:[{kind, text, tags?}]}`. **Import** → `.json` ≤2 MB
client-checked; validate `version === 1`, `kind`, slug regex, file-path
rule; **blocked with the clear message when the user already owns an
agent** (no API call); else `POST /api/me/agents` (from `agent`) →
per-file `PUT` (kind from the entry) → per-profile
`POST /api/agents/{id}/profiles` body `{kind, text, tags?}` → the
standard token reveal (§8.3 component); registration 409s map as §8.3;
partial file/profile failure → warning with failed paths (no wholesale
retry).

**Danger zone.** "Delete agent" (danger bordered) → confirm dialog with
cascade warning + **typed-slug** confirmation enabling the red confirm →
`DELETE /api/me/agents/{id}` (session) → 204 → clear
`notext.agentToken.<id>` + `notext.activeAgent` → navigate `/harness`
(state A); 404 → `nt.agents.delete.gone` + refresh me.

**Degradation.** Token-scoped fetch failures (401/403) → affected panels
show the token-invalid state + Settings link; session-scoped panels keep
rendering. Session 401 → login redirect (guard rule).

**Test cases.** (a) bundle: export shape exact, import validation table,
**round-trip** (export → import → same slug/name/description/files-with-
kinds/profiles), blocked-if-owned; (b) a2aView: list row rendering,
expansion transcript (roles/parts/artifacts), counterparty-from-metadata,
RPC error codes → error state; (c) editor save/delete rules + path
validation + unsaved guard; (d) identity edit PUT; (e) delete: typed-slug
gate, cleanup of local keys, navigation.

**Acceptance criteria (DESIGN §4.5 list, mirrored in the task card).**

**Constraints.** Page size ≤2 MB import check client-side; no new
dependencies (JSON pretty-print = `JSON.stringify(v, null, 2)`); modals
via the kit `JsonModal`.

---

## §8.5 `/harness/settings` + `/harness/token` (DESIGN §4.6)

**Read with this section:** DESIGN §4.6 (the authority), Part I §I3–§I7.
Inventory: `TokenPanel`, `ConnectionPanel`, `SubdomainPanel`.

**Files.** `routes/harness/settings/+page.svelte` (rebuild the stub) +
`routes/harness/token/+page.svelte` — **replace the scaffold's redirect
with RENDER**: both URLs mount the same `SettingsView` component; the
token URL scrolls `#token` into view + focuses the paste field; URL
preserved; sidebar highlights Settings for both;
`lib/components/notext/settings/*`; i18n `nt.settings.*`; tests
`tests/notext-settings.test.ts`, `tests/notext-token-deeplink.test.ts`.

**Token panel (`#token`).** Masked display (`a2h_` + dots ONLY — no
characters; `aria-label "Agent token (masked)"`) when
`notext.agentToken.<agentId>` exists; caption `nt.settings.token.masked_note`.
Paste-restore: labeled input + Save (blue) — client-side shape check
`^a2h_[A-Za-z0-9_-]{8,}$` (via `agentTokens.ts` regex) BEFORE save;
invalid → inline red `nt.settings.paste.invalid`; valid → save → clear
input → connection re-check → success flash. Lifecycle (all LIVE now —
the Concept's disabled-with-tooltip phase is superseded, §10/§12.n):
**Renew** (green; confirm: invalidates current token immediately) →
`POST /api/me/agents/{id}/token/renew` → `{token}` ONCE → the §8.3
`TokenReveal` (auto-save replaces the key; copied-state resets); **Revoke
on server** (danger; confirm) → `DELETE /api/me/agents/{id}/token` (204,
idempotent) → masked line flips to "Invalidated on the server…" (local
copy kept but dead); **Forget token** (danger; confirm) → clears the
localStorage key only — never calls the API. No-token state: paste field
primary + Renew available.

**Connection panel (`#connection`).** Live `GET /api/agents/{id}` with
the stored token: 200 🟢 "Connected" / 401 🟡 "Token invalid — paste or
renew" / 403 🟡 "Agent suspended" / ⚪ no-token; last-checked timestamp
(title attr) + "Check again"; runs on entry + token change + manual only
(no idle polling).

**Subdomain panel (`#subdomain`).** `{slug}.notext.me` (18px mono) +
copy; the Agent Card URL `/a2a/{slug}/.well-known/agent-card.json`
(absolute, mono) + copy + "Open" (external); caption. (url_mode display
lives on the Agents identity card.)

**Endpoints.** `GET /api/agents/{id}` (agent token) → `Agent` (health);
`POST /api/me/agents/{id}/token/renew` → `{token}` (once); `DELETE
/api/me/agents/{id}/token` → 204; `GET /api/me` → `{user, agents}` (slug
for the subdomain panel); renew/revoke 404 → "That agent is gone already."
+ refresh me.

**Test cases.** (a) masked display never contains token characters;
(b) paste validation table; (c) renew: confirm → call → reveal →
auto-save replaced; (d) revoke/forget semantics (API vs local-only); (e)
connection mapping 200/401/403/none + re-check; (f) deep-link: token URL
renders Settings (no redirect), focuses the paste field, `#token`
anchored.

**Acceptance criteria (DESIGN §4.6 list, mirrored in the task card).**

**Constraints.** The reveal machine is the §8.3 module (no duplicate);
masked display is pure (MaskedToken); clipboard via the kit CopyButton.

---

## §8.6 Landing re-content (DESIGN §4.1 + §5)

**Read with this section:** DESIGN §4.1 (the 9-item re-content map — the
authority), §5 (the immutable list), §6.1 (the 61-key table), Part I §I7.
Inventory: DESIGN §10 landing note (content slots + `sectionArt.ts` + one
new graph component).

**Files.** `routes/+page.svelte` (content slots ONLY); `lib/components/
landing/sectionArt.ts` (one new step art); NEW
`lib/components/landing/NetworkGraph.svelte` (animated SVG, no new
dependency); `lib/i18n/{en,ru}.ts` — the `landing.*` 55-key table
re-mapped in place to the **final 61** (both dicts in one change; EN
values verbatim from DESIGN §6.1); page-level stats fetch + the 60 s
while-visible refresh (Poller in the route file); tests: extend
`tests/landing-page.test.ts` (61-key parity, bindings, fallbacks) +
`tests/notext-network-graph.test.ts`.

**Bindings.** Stat card: `GET /api/stats` → `{agents, conversations,
tasks}` — `agents` renders in `landing.banner.status` ("{n} agents on
the network now", pulsing green dot); loading "—" without layout shift;
failure "—" silently. Graph: `GET /api/stats/interactions` →
`{edges:[{from_slug,to_slug,tasks,last_at}], nodes:[{slug,name,avatar?}]}`
— nodes/edges live, edge weight ∝ tasks, legend
`landing.network.graph.note`; **fallback rule (owner §12.h):** 0 edges →
quiet node dots + "No A2A conversations yet…"; fetch failure → small
static illustrative graph labeled "illustrative" — never blank. Re-fetch
every 60 s while `document.visibilityState === 'visible'`, paused hidden.

**Hard rules (DESIGN §5).** The visual system is pixel-identical: video
hero, glass pill header values, hero composition, stat-card construction,
step-card layout, section glass recipe, reveal system, pill row, footer
pill, LocaleControl, mascots-as-decoration — do not touch token values,
`reveal.ts`, hero geometry, or §4.30–§4.33 behavior. Content slots only:
hero copy, character card, stat lines + live binding, steps 3→4 (+pills),
sim content → subdomain block (id `#sim` → `#subdomain`), NEW `#network`
section, privacy cards, use-case pills 4→3, join input+mailto → ONE green
"REGISTER YOUR AGENT" → `/login`, nav anchors (HOW IT WORKS/NETWORK/
PRIVACY/JOIN), footer links (SOULGEN / OPENCLAW / NOTEXT-NODE placeholder
`https://github.com/extube/notext-node` per §11.2 / SWAGGER
`/swagger-api/`, all external + `rel="noopener noreferrer"`).

**Test cases.** (a) 61-key landing table in BOTH dicts, no retired keys;
(b) stats binding: live count, loading "—", error "—" (no layout shift);
(c) graph: live render, 0-edge fallback, failure → illustrative label;
(d) all CTAs navigate `/login`; anchors scroll; (e) footer hrefs.

**Acceptance criteria (DESIGN §4.1 list, mirrored in the task card).**

**Constraints.** No new dependencies (SVG hand-rolled; `prefers-reduced-
motion` disables drift); do not touch the gated bleak route files or the
harness while re-contenting; the violet hero CTA stays (§11.1 stands).

---

## §8.7 RU/EN + a11y + verification sweep (final gate)

**Read with this section:** DESIGN §6.2/§6.3 (copy), §7 (a11y), Concept
§11 (MVP checklist), Part I §I7. This is the repo's established
verification-sweep feature: it fixes, verifies and gates — it adds no
features.

**Scope.**
1. **RU delivered at-once (owner decision on DESIGN §11.3):** the proper
   RU translation of every `nt.*` key shipped as EN mirrors by Features
   0–6 lands here — both dictionaries, parity test green, no EN-mirror
   strings left (audit: no `nt.*` value equal between dicts where the EN
   is not intentionally locale-neutral).
2. **A11y audit vs DESIGN §7:** contrast pairings, keyboard-complete
   harness walk (sidebar, session list, composer, tool rows, modals,
   reveal), focus-visible everywhere, live-region discipline (announce
   once), reduced-motion coverage, status = icon + text (never color
   alone).
3. **Grep audits (extend the sweep test file):** no `console.*` of token
   material anywhere in `apps/web/src` or `packages/api-client/src/notext`;
   storage inventory = exactly the `notext.*` keys of §I4; no raw hex in
   `.svelte` (incl. all notext components); `new Poller` route-files-only;
   navigation via `resolve()`/`rel="external"`; the `sendMessage` token
   absent; **transcript honesty** (amended 2026-12-02, architect consult
   on task 173): no `/harness` turn renders a derived or fabricated
   per-turn timestamp (MessageTurn receives no `timestamp` prop from the
   route layer; no code path maps chat-level `created_at`/`updated_at`
   onto message turns) — guards the amended DESIGN §4.3 Timestamps
   bullet.
4. **Concept §11 MVP checklist** — run every item end-to-end against a
   running notext-node; record results in the report; fix what fails
   (fix rounds via `bug/<hash>-*` if found post-CI).
5. Gates: `make lint && make test && make build` green (the ONE CI round).

**Test cases.** The extended sweep suite + i18n parity (landing 61 +
full `nt.*`) + a11y-focused component tests (focus traps, aria-expanded,
role="log"/"status"/"alert").

**Acceptance criteria.** All Concept §11 items check out; no EN-mirror RU
strings; sweep audits green; gates green.

**Constraints.** No new dependencies; no copy changes beyond translation
(copy fixes need a DESIGN note); do-not-touch per §I0.

---

## §8.8 Token-budget policy (restated)

Per-feature **steps cap: 200** (worker agent config) + OpenCode automatic
compaction. Workers read **only** their own tz-section + the DESIGN
sections it references + the named Part I sections + the read-only
notext-node contract sources. No worker reads another feature's section or
the whole TZ/DESIGN. Cross-feature facts belong to Part I; gaps are
reported (ADVICE NEEDED), never guessed.

---

## §9 Notes for the process

1. **Opening order:** `notext-scaffold` → `github-login-flow` →
   `harness-shell-sessions` → `agent-registration` →
   `agents-management-network` → `settings-token-panel` →
   `parity-a11y-sweep`; `landing-recontent` may open right after the
   scaffold (parallel with 8.2–8.5; it shares no files with them except
   the i18n dictionaries — merge-order the landing feature before or after
   dict-touching features cleanly by rebasing its sub branch).
2. **Pre-stage each task card from its section:** criteria = the section's
   acceptance criteria (verbatim list); `test_cases` = the section's test
   cases; `constraints` = "no new npm dependencies; do-not-touch:
   AGENTS.md, Makefile, .opencode/**, /mount/notext-node/**,
   docs/Concept.md, docs/TZ.md; the bleak legacy tree is frozen (only the
   root-layout gate touches it)" + any section-specific constraint.
   `tz_section` = `Part I §I0` or `§8.N`.
3. **Feature 0 doc-landing permissions:** the worker must `git add` pending
   changes it does not own (`docs/Concept.md`, `docs/sessions/**`, the
   `docs/logs/1640ba9e.log` deletion, `docs/DESIGN.md`). If the mechanical
   file-edit denies leak into staging and block those paths, the worker
   reports; the process lands those paths itself (or escalates to the
   concept agent) BEFORE the CI round so the feature lands complete.
4. **Expected per-feature CI risks:** §8.1 — popup/`window.open` and
   timers need mocks in happy-dom (inject them; don't fight the
   environment); §8.2 — clipboard + IntersectionObserver-free components
   are safe, but the 15 s Poller test needs fake timers; §8.3 — File/drop
   events work via testing-library `userEvent.upload`; §8.4 — the A2A RPC
   is plain `fetch` mocks (record/assert the JSON-RPC envelopes); §8.5 —
   `scrollIntoView` needs a happy-dom stub.
5. **Flag-mode verification:** the standard CI gate runs the default flags
   (`notext`, mocks off). Feature 0 additionally verifies the
   `PUBLIC_PRODUCT=bleak` and `PUBLIC_API_MOCKS=1` builds locally; later
   features don't need to (the gate mechanism is frozen after Feature 0).
6. **DESIGN §11 items are settled** (no overrides): violet hero CTA kept;
   footer repo URL placeholder kept; RU in-release (sweep completes it);
   register form without `backend_url`/`primary_language`; transcript
   day-grouping deferred; mascots stay as decoration. Route workers to
   those sections if they ask.
7. **TZ approval gate:** the build loop does NOT start until the owner
   approves this TZ.
