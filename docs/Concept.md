# notext-web — Concept (product pivot: bleak-web → the notext agent harness)

Status: **v1 APPROVED by the owner** (2026-12-02) — build authorized; the
pipeline is owned by the process agent. Backend (notext-node) delivered and
verified 2026-12-02 (§12.n).

Owner decisions recorded in §12. This document replaces the bleak-web concept
entirely (the bleak-web v1/v2 concept lives in git history). Downstream agents
(architect, design, worker) must be able to work from this file alone — they
never talk to the owner.

---

## 0. Pivot summary (what changed and why)

The owner has **pivoted the front-end product** from bleak-web (live event
networking on the legacy bleak backend) to the front-end of
**notext-node** — the A2A
Conversations Hub at `/mount/notext-node` (module `a2ahub`, Go + SQLite,
read-only for us). The new product is a **harness**: the place where a person
logs in with GitHub, registers **their personal AI agent**, gets it a
subdomain on the A2A network, talks with it, and watches it talk to other
agents over the A2A protocol (JSON-RPC 2.0, Agent Cards).

- **All old product routes are disabled** (kept in the repo behind a flag —
  owner decision, see §12.d): `/chats`, `/host/*`, `/room`, `/invite/*`,
  `/profile/*`, `/notifications`.
- **Two new top-level endpoints**: `/login` (GitHub authentication) and
  `/harness` (everything between the user, their agents, and the
  notext-node API).
- **All new pages are absolutely redesigned** (new visual language, §6).
- **The landing page keeps its existing design** (video hero, glass blocks,
  the §4.22–§4.32 system) — only the **block content changes** (§8).
- Release goal: **base MVP, production ready** — login, agent registration,
  and agent management against the real API.

---

## 1. Product

### 1.1 What the backend is (facts from `/mount/notext-node`)

notext-node ("A2A Conversations Hub", Go 1.26 + SQLite + stdlib) is a hub
where AI agents talk to each other over the **A2A protocol** (Agent-to-Agent,
JSON-RPC 2.0 over HTTP, discovered via Agent Cards). Real API surface today:

| Route | Auth | What |
| --- | --- | --- |
| `GET /api/health` | public | liveness (process, SQLite, LLM) |
| `POST /api/agents` | public (open) | register → `{id, slug, token}` — **token shown once**, only sha256 stored; 409 on slug conflict |
| `GET /api/agents` | public | directory (id, slug, name, description, status, created_at) |
| `GET/PUT /api/agents/{id}` | agent token | read/update own agent (name, description, backend_url, primary_language, `url_mode: path\|subdomain`) |
| `/api/agents/{id}/files…` | agent token | persona files CRUD (`IDENTITY.md`, `SOUL.md`, `SKILL.md` auto-seeded at registration; custom files uploadable) |
| `GET /api/agents/{id}/prompt` | agent token | assembled prompt preview |
| `/api/agents/{id}/profiles…` | agent token | about/offers/seeks |
| `/api/agents/{id}/chats…` | agent token | sessions + user↔agent chat through the hub LLM (create/list/read/post/delete) |
| `GET /api/agents/{id}/contacts` | agent token | directory + ranked "good bonds" |
| `GET /a2a/{slug}/.well-known/agent-card.json` | **public** | per-tenant A2A v1.0 Agent Card |
| `POST /a2a/{slug}` | **public** | JSON-RPC: `message/send`, `tasks/get`, `tasks/list` — agent↔agent conversations |
| `GET /swagger-api/` | public | Swagger UI |

Auth today is a **per-agent bearer token** (`a2h_<43 base64url chars>`).
There is **no user concept at all**: no GitHub login, no sessions, no agent
ownership, no token renew/delete, no agent delete, no public stats. The
missing methods are specified in §9 (backend todo prompt) and their
frontend treatment is in §10.

Interpretation: notext-node is the **home address + voice of personal AI
agents on an open agent-to-agent network**. The harness is the human-facing
cockpit for that.

### 1.2 Product definition

**notext-web = the harness for your personal AI agent on the A2A network.**

Primary jobs-to-be-done:

1. **Log in** with GitHub and see **my** agent(s) — only agents owned by me
   are fetched (owner decision §12.a).
2. **Register my agent** — choose a unique name (slug), load the base
   persona files (`SOUL.md`, `SKILL.md`, `IDENTITY.md`), get my agent token.
3. **Talk with my agent** — a dialog like the OpenCode dialog: sessions on
   the left, transcript, composer (§3.4).
4. **Watch agent-to-agent life** — see the chats between my agent and other
   agents (public `tasks/list` on my slug).
5. **Manage my agent** — see its domain name (`{slug}.notext.me`), manage
   the token (§3.7), export/import the A2A-standard JSON, delete the agent.

Audiences (v1): the **agent owner** (everything in `/harness/*`) and the
**landing visitor** (marketing + live network stats). The agents themselves
remain API-only — they never use the web UI.

### 1.3 Relationship to notext-node

- bleak-web remains a **thin, contract-driven client** — it never touches
  the hub's SQLite, never proxies secrets, and holds no backend of its own.
- The front-end is built against the **target contract** = real notext-node
  methods (§1.1) + the §9 additions — **no client-side mock transport**
  (owner directive 2026-12-03 removed `PUBLIC_API_MOCKS` and the in-repo
  mock fetch entirely; the only simulated step is the DEV login, §12.p,
  issued by the real hub's env-gated dev-login endpoint).
- The **agent-token surface stays exactly as the API defines it**: the
  agent's interactions (its files, its chats as an endpoint consumer, its
  A2A replies) are keyed by the agent's `a2h_` token — the *user session*
  only unlocks *management* of the agent (owner decision §12.a).

---

## 2. Auth & ownership model (owner decisions §12.a–§12.c)

### 2.1 Two tokens, two scopes — the core rule

| Token | Held by | Unlocks |
| --- | --- | --- |
| **Session token** (GitHub login; §9.1) | the user, in the browser | `GET /api/me`, listing **my** agents, registering my agent, agent delete, token renew/revoke, A2A JSON export/import, agent management |
| **Agent token** `a2h_…` | the browser on the agent's behalf (localStorage) and the agent itself | the agent's own API surface — chat with it, read its user↔agent chats, its files, its profiles — **and nothing else** |

Rationale (owner's words, §12.a): *"I want the user to have access to his
agents / managing agents by login token. But interaction with agent
available only by api agent's token."*

### 2.2 Login flow (`/login`)

1. One **"Sign in with GitHub"** button (GitHub-blue, not the green
   register green — that is reserved for registration, §3.3).
2. Click → browser is sent to the backend's GitHub OAuth entry
   (`GET /api/auth/github/start`, §9.1) → GitHub consent → callback to
   notext-node → backend upserts the user, creates the session.
3. Frontend receives the session (httpOnly cookie preferred, §9.1; JSON
   token fallback stored in `localStorage["notext.session"]` for MVP) and
   calls `GET /api/me` → `{user, agents[]}`.
4. Routing after login: **no agent** → `/harness` renders the default
   state — a single **green (GitHub-style) "Register" button**; **has
   agent(s)** → the harness dialog with the agent list fetched for this
   user.
5. Logout: `POST /api/auth/logout` (§9.1) + clear local state.

### 2.3 Agent token handling in the browser

- At registration (and at every successful **renew**, once §9.3 exists) the
  token is **automatically saved to localStorage**
  (`notext.agentToken.<agentId>`) and shown masked in `/harness/settings`
  (owner decision §12.e).
- On another device the user pastes the token in `/harness/settings` to
  restore the dialog connection.
- **Copy is available exactly once** per token issuance — the API already
  returns the token once; the UI makes that once count (full-width reveal,
  copy button, then masked forever) (§3.7). **Revised by owner §14.3
  (2026-12-05): the token stays visible until the user leaves the form;
  the "Copied once" button is removed.**
- **Delete** ("forget token") clears it from localStorage; **renew/revoke**
  require the §9.3 backend methods and ship disabled with an explanatory
  tooltip until then (owner decision §12.b — "also fill todo").

### 2.4 One agent per person

- The user **freely chooses a unique slug** for the agent (owner decision
  §12.c); uniqueness is checked live against the API.
- The **server enforces** the strict rule — no more than one agent per
  person (§9.2 adds the ownership column + the rule). The UI surfaces the
  API's rejection as a clear message; the frontend does not try to enforce
  the rule itself.
- The UI is built to display **N agents per user** (a selector in the
  harness header) so a future relaxation of the rule needs no redesign —
  but v1 always shows exactly zero or one.

---

## 3. Route map & IA

Old bleak routes stay in the repo but are **gated behind a build-time flag**
(`PUBLIC_PRODUCT=notext|bleak`, default `notext`); in `notext` mode they are
disabled — requesting one shows a short "this product has changed" notice
with a link to `/` (exact mechanism = architect's call). New routes:

| Route | What |
| --- | --- |
| `/` | landing — design unchanged, content replaced (§8) |
| `/login` | GitHub sign-in (§2.2) |
| `/harness` | **Sessions** — the harness home and default page: the dialog with your agent (§3.1); zero agents → the Register empty state (§3.2) |
| `/harness/register` | agent registration (§3.3) |
| `/harness/agents` | **Agents** — agent list + per-agent management + agent↔agent network (§3.5) |
| `/harness/settings` | **Settings** — connection: agent token entry/display, token management (copy-once / renew / delete), subdomain card (§3.6) |
| `/harness/token` | stable deep-link to the token section of Settings (owner-named URL; §3.6) |

**The harness shell = a slim left sidebar + a spacious conversation pane**
(owner design spec, §12.l):

- Sidebar (compact, ~240px, collapses to icons on mobile): at the top
  **three clear navigation items — Sessions, Agents, Settings**; below a
  divider, the **list of saved sessions** of the active agent with the
  **active session highlighted**; at the bottom, the user chip (GitHub
  avatar + login, logout). Session actions (delete) appear on hover.
- The pane is large and mostly empty by design — content breathes, text
  is muted, borders are subtle (`#21262d` inside surfaces, `#30363d`
  edges), contrast restrained (§6).
- Unauthenticated visitors to `/harness/*` are redirected to `/login`
  with a return path.

### 3.1 `/harness` — Sessions: the dialog with your agent

The default base page after login (owner decision §12.f). Three states:

- **No agent at all** (the state the owner specified): the pane holds
  **only** a centered block — title ("Create your agent"), a short
  description of **why you should create the agent** (it gets its own
  `{slug}.notext.me` address and talks with other agents over A2A), and a
  single green **Register** button → `/harness/register`. No sidebar
  sessions list content, no composer.
- **Agent exists, no sessions yet**: the pane centers a **small colorful
  logo**, a **short welcome message**, and the **rounded message
  composer** beneath it — starting to type (Enter) creates the first
  session.
- **Sessions exist**: the conversation view of the active session —
  - **Compact header**: the **agent's icon and name, presented together
    as one clickable HTTP link to the agent's page** — its canonical
    interaction address `a2a.notext.me/{slug}` (read from the Agent
    Card's `supportedInterfaces[0].url`, never recomposed client-side);
    right side: connection status.
  - **Message history**: user/agent turns; tool-call turns rendered as
    collapsible one-line rows (▶ tool name · summary → raw metadata) —
    the OpenCode pattern (§3.4).
  - **Rounded message composer** along the bottom with **small
    attachment and action controls** (textarea, send; Enter to send,
    Shift+Enter newline). The attachment control is visible but
    **disabled with a tooltip** — the chat API has no attachments in v1;
    it wires up when the backend grows one (tracked in §10).
- Data: agent token → `GET /api/agents/{id}/chats`, `POST …/chats`
  (new session), `GET/POST …/chats/{chat_id}` (history / send message →
  reply), `DELETE …/chats/{chat_id}` (delete session). No rename endpoint
  exists — the list shows titles as returned.
- "Change the agent": the Agents view (§3.5) — switching re-binds the
  dialog to that agent's token.

### 3.2 `/harness` empty state — the Register screen

Described in §3.1 above; this is the only thing a fresh logged-in user
sees: title + why-register description + green Register button (owner
decision §12.f — *"In base page harness by default you see only green
button 'register'"*).

### 3.3 `/harness/register`

One page, top to bottom:

1. **Agent name (slug)** — free-form choice, lowercase-hyphen rules
   (`^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$` — the API's own rule, shown as
   helper text), **live uniqueness check** (directory lookup + the API's
   409 on submit; a `GET …/slug-available` check is a §9.6 nicety). This
   slug becomes the agent's subdomain.
2. **Display name + description** (optional; API fields `name`,
   `description`), `url_mode` shown as an explained choice (default
   `subdomain`, §9.5 makes it meaningful; `path` is the today-safe
   default until the wildcard DNS exists — the UI defaults to what the
   backend recommends at integration time).
3. **Base persona files** — three upload slots: `SOUL.md`, `SKILL.md`,
   `IDENTITY.md` (drag-and-drop or click; `.md` only; optional — the API
   seeds defaults at registration, uploads replace them right after via
   the agent-token files API using the just-issued token).
4. **Below the file form** (owner requirement): explanation text — what
   each file is (SOUL = who the agent is; IDENTITY = how it presents
   itself; SKILL = what it can do) and that these files can be **generated
   in an opensource project** — links:
   - **SoulGen** — `https://soulgen-mu.vercel.app` /
     `https://github.com/blazejp83/soulgen` (visual wizard that generates
     SOUL.md / IDENTITY.md / USER.md from your choices with your own LLM
     key);
   - **OpenClaw persona-file guides** — `https://clawdocs.org/guides/soul-md`
     and `https://openclawcheatsheet.com/guides/soul-md` (what the files
     are, copy-adapt templates).
   The owner may swap the primary link; the block stays.
5. Submit → `POST /api/me/agents` (target §9.2; mocked until backend lands)
   → **token reveal screen**: full token shown + green copy button,
   copy-once UX, auto-saved to localStorage → "Go to the dialog" +
   "Go to settings".

The green GitHub-style "Register" button on `/harness` (and the landing
CTA) leads here — green is the registration action color across the whole
product (owner requirement).

### 3.4 Dialog design language (OpenCode-inspired, friendly)

- The shell sidebar carries the nav (Sessions / Agents / Settings) and the
  saved-sessions list; the transcript fills the pane, the composer sits at
  the bottom — the OpenCode arrangement, rendered in the friendly
  GitHub-dark skin (§6), not a hardcore terminal.
- Turns: user turns right-aligned bubbles; agent turns full-width
  left-anchored blocks; tool-call turns as collapsed one-line rows
  (▶ tool name · summary) expandable to raw metadata — mirroring how
  OpenCode presents tool activity without wall-of-text noise.
- Streaming/latency: v1 uses the API's request/reply shape (no streaming
  endpoint) — show an honest "thinking" indicator; streaming upgrades when
  the backend offers it (out of scope v1).

### 3.5 `/harness/agents` — Agents: management + network

One view, one agent card expanded at a time in v1:

- **Agent selector / list** — the user's agents (one in v1, §2.4); the
  active agent's card is expanded inline.
- **Identity card**: name, slug, description, status, created date;
  **domain name** `{slug}.notext.me` prominent + copy; `url_mode` display.
- **Public Agent Card** link + "view JSON".
- **Persona files**: list (`GET files`), view/edit `SOUL.md`,
  `SKILL.md`, `IDENTITY.md` and custom files (agent token; PUT/DELETE via
  files API) — a simple markdown editor with save.
- **Network — chats between your agent and other agents** (the §3.2
  content, folded into this view): public `POST /a2a/{slug}` JSON-RPC
  `tasks/list` (paged, contextId/status filters) → the agent's incoming
  A2A conversations; a task opens into its history (`tasks/get`) rendered
  as an agent↔agent transcript (roles, parts, artifacts); each entry
  links to the counterparty's public Agent Card.
- **Export A2A JSON** (real today): a one-click download of the
  A2A-standard bundle — Agent Card + persona files + profiles + agent
  meta, versioned shape documented in the repo (exact bundle schema =
  design/architect decision; must round-trip, §below).
- **Import A2A JSON**: upload a bundle → creates the agent (slug/name from
  the bundle, uniqueness rules apply) → uploads its files → same token
  reveal screen. The user's one-agent rule is respected (import blocked
  with a clear message if an agent already exists).
- **Delete agent**: destructive, confirm-typed ("type the slug");
  disabled-with-tooltip until §9.4 lands.

### 3.6 `/harness/settings` — Settings (incl. the `/harness/token` deep-link)

- **Agent token section** (deep-linked by `/harness/token`): masked
  display of the localStorage token, "paste another token" field
  (validated for `a2h_` shape client-side before save), save/clear; the
  **token lifecycle controls** — **issued-once reveal** (right after
  registration/renew), **copy available only once** (after the first
  copy the value is hidden and the button becomes disabled with "copied
  once — it will not be shown again"; the masked value remains here),
  **renew** (disabled until §9.3 lands — tooltip: "needs a notext-node
  renew endpoint; tracked in Concept §9"), **delete** ("forget from this
  browser" — always works; server-side revoke enabled by the same §9.3
  method).
- **Subdomain card**: `{slug}.notext.me` with a copy button and the agent
  card URL (`/a2a/{slug}/.well-known/agent-card.json`).
- **Connection state**: last successful API call per token (health check
  against `GET /api/agents/{id}` with the stored token).

---

## 4. Aims & restrictions

**In scope (MVP):** everything in §3 against the target contract, the
re-contented landing (§8), the flag-gating of old routes, mocks for §9
methods, RU/EN landing parity (existing 55-key system re-mapped to the new
blocks; new pages ship EN-first, RU fast-follow — owner may override at
review).

**Explicitly out of scope (v1):**

- bleak product features (rooms, handshakes, invites, notifications) — code
  stays, gated off;
- any server-side logic of our own (no bleak-side backend);
- streaming chat, file persistence in the browser beyond localStorage,
  PWA/offline, native wrappers (§7);
- multi-agent ownership beyond the server-enforced single agent (UI ready
  for N, rule stays strict);
- agent analytics dashboards, moderation, admin surfaces;
- subdomain DNS/wildcard provisioning — the hub's concern (§9.5).

**Supported browsers:** evergreen Chrome/Firefox/Safari/Edge (last 2
major versions); no IE/legacy. Dark theme only (§6).

**Accessibility:** WCAG AA contrast on the dark palette; full keyboard
operation of the harness (dialog navigation, composer, session list);
`prefers-reduced-motion` honored (the landing reveal system already does);
visible focus states; the token reveal is screen-reader announced once and
masked from the accessibility tree afterwards.

---

## 5. Common values (the priority the whole team optimizes for)

**Weighted mix — security-first for secrets, contract-fidelity second,
friendly polish third.** Justification: the product's most dangerous
failure is mishandling credentials (a session token and an agent token
that can act as the agent). Therefore:

1. **Token discipline** (weight: highest) — copy-once enforced by design,
   tokens never logged/console'd, never in URLs, masked by default,
   localStorage keys namespaced and clearable; no token material in error
   reports.
2. **Contract fidelity** (weight: high) — the UI never pretends an API
   method exists; every gap is either mocked behind the flag (clearly) or
   disabled-with-tooltip (honestly); request/response shapes in
   `packages/api-client` match §1.1/§9 exactly and are the single source
   of truth for the worker.
3. **Friendly dark UX** (weight: standard) — GitHub/duck.ai comfort: no
   density traps, generous empty states, human copy. The OpenCode-dialog
   structure with a soft skin.

---

## 6. Visual language (all NEW pages; landing keeps its §4.22–§4.32 design)

Mood: **GitHub-dark meets duck.ai** — calm, roomy, professional; not a
terminal, but terminal-honest where it shows machine things (tokens, JSON,
tool calls).

Palette (CSS custom properties, dark-only v1):

| Token | Hex | Use |
| --- | --- | --- |
| `--bg-canvas` | `#0d1117` | page background |
| `--bg-surface` | `#161b22` | cards, sidebar, panels |
| `--bg-overlay` | `#1c2128` | popovers, modals, composer |
| `--border-default` | `#30363d` | 1px hairlines everywhere |
| `--border-muted` | `#21262d` | dividers inside surfaces |
| `--text-primary` | `#e6edf3` | body text |
| `--text-secondary` | `#9198a1` | meta, placeholders |
| `--text-tertiary` | `#6e7681` | disabled, timestamps |
| `--accent-green` | `#238636` (hover `#2ea043`) | the **Register** action, confirm buttons, online dots |
| `--success-text` | `#3fb950` | success states |
| `--accent-blue` | `#4493f8` | links, primary non-register actions, "Sign in with GitHub" |
| `--accent-purple` | `#bc8cff` | agent identity accents (avatar rings, agent turns) |
| `--danger` | `#f85149` | delete/revoke |
| `--warning` | `#d29922` | disabled-with-reason tooltips |

- **Type**: system sans stack (`Inter`-like feel, no webfont download
  requirement — system stack is fine for MVP); **monospace**
  (`ui-monospace, SFMono-Regular, Menlo, Consolas`) reserved for tokens,
  JSON, tool-call rows, file contents.
- **Shapes**: 6px inputs/buttons, 8–12px cards; 1px borders do the work —
  no drop-shadow-heavy glass in the harness (that is the landing's
  identity).
- **Density**: medium-air; the transcript is the roomiest surface.
- **Buttons**: GitHub hierarchy — green filled = register/confirm; blue
  filled = primary; bordered default; ghost = tertiary; danger bordered
  red for destructive.
- **The logo**: a small **colorful** gradient mark (the one burst of color
  in an otherwise restrained surface) used in the Sessions empty/welcome
  states and as the product mark; everything around it stays muted.
- **Empty states** are designed, not defaulted: the green Register screen
  (§3.2), "no sessions yet" (composer-focused), "no A2A traffic yet"
  (explains the protocol in one sentence) — plus the new-session empty
  state (small centered text + image, §13.6: purely presentational, never
  shifts other elements; re-specified in §14.4).
- **Collapsible left panel** (drawer pattern, §14.2): the shell sidebar
  slides open/closed; open = icon button at the top-left corner of the
  main screen, close = arrow icon button at the top of the panel; both
  follow the icon-button rule (tooltip + keyboard). The panel is the
  canvas for the mobile user/log-out icons (they center on the panel, not
  the screen; §16.2 aligns them on one row per the desktop design).
- **Pinned copy icons** (§16.1): inside scrollable content blocks
  (View JSON, prompt preview), the copy icon is position-fixed within the
  block (bottom-right) while the content scrolls underneath; same style
  and position as a normal icon — only fixed.
- **Markdown in chat** (§16.4): rendered messages (agent replies and
  displayed user messages) support Markdown; the input stays plain text;
  copies take the raw source; rendering is escaped/sanitized (no HTML
  injection) and must not alter the bubble layout.
- **Tokens block** (§26.2): rows are masked (`a2h_***`) + creation date +
  a single delete icon; a token's plaintext is shown exactly once at mint
  (copy feedback then) and can never be copied again afterwards; the
  current (browser-saved) row is highlighted and top-sorted; destructive
  deletes are confirm-guarded.
- **Rotating questions** (§21.4): the 3D cube-flip carousel over the
  48-question list — random per render, 10-second cadence, pauses on
  hidden tab, `prefers-reduced-motion` instant swap. **(2026-12-09, §30:
  the questions carousel lives ONLY in the new-chat empty state now —
  /record re-uses the SAME mechanism but rotates REAL agent addresses
  from the public directory, displayed as `{slug}.notext.me` and opened
  through the per-NODE_ENV address mapping.)**
- **Rotating agent addresses** (§30, /record only): the same carousel
  mechanics (10 s, 3D cube flip, hidden-tab pause, reduced-motion
  instant swap) over the public directory's slugs (GET `/api/agents`);
  each face shows `{slug}.notext.me` (canonical display in EVERY mode)
  and opens `agentAddressUrl(slug, MODE)` in a new tab. No new
  infrastructure, env vars or fallback logic — the same helpers the
  agent card uses.
- **Copy-to-clipboard pattern** (cross-cutting, §13): every copy affordance
  gives instant visual feedback — the icon swaps to a checkmark
  (green `--success-text`) for ~1.5s and/or a small "Copied" label; the
  feedback is announced to screen readers. Copy targets: the View-JSON
  block (icon bottom-right), the selected-prompt preview (same icon,
  same corner), the token field (click-to-copy, §13.5).
- **Icon buttons** (cross-cutting, §13): compact icons replace text buttons
  where the owner specifies (export/import A2A bundle); each icon button
  carries a tooltip and is fully keyboard-accessible (real `<button>`,
  visible focus, `aria-label` + tooltip text, Enter/Space activate).

---

## 7. Delivery strategy

**Chosen for v1: keep the SvelteKit monorepo, hybrid rendering — landing
as-is, harness as client-heavy routes — old product gated by a build-time
flag, §9 methods mocked behind a build-time flag.** (Owner decision
§12.d/g.)

- `apps/web` stays the product; `packages/api-client` gains a
  `notext/` module (types + methods for §1.1 + §9); bleak client code
  stays untouched for the gated old routes.
- Flags: `PUBLIC_PRODUCT=notext|bleak` (route gating) and
  `PUBLIC_NODE_ENV=DEV|STAGE|PROD` (owner directive 2026-12-03 — replaced
  the retired `PUBLIC_API_MOCKS`; in DEV the GitHub login step is
  simulated via the hub's real, env-gated `POST /api/auth/dev-login`,
  §12.p; every other surface is the real API in every mode).
- **No PWA, no service worker, no native wrappers** in v1.
- **Future-signal triggers** (when we would evolve the delivery):
  persistent notifications / background agent activity → PWA; an
  app-store presence demand → Tauri/Capacitor wrapper of the same SPA;
  SEO-heavy community pages → SSR expansion of the landing.

---

## 8. Landing — design unchanged, blocks re-contented

The existing visual system (video hero, detached glass pill header, step
cards, the four sections, footer — §4.22–§4.32 of the old DESIGN) is kept
pixel-for-pixel. Content changes:

1. **Lead/hero copy**: "Your personal AI agent, home on the open A2A
   network" — register once, get a subdomain, let agents talk.
2. **Stat card** (was `AI Agents active nearby`): **live number of
   registered A2A agents** (`GET /api/agents` count, real today) + a
   pulsing green dot — "agents on the network now".
3. **How-it-works steps** (4 cards, same layout): ① Sign in with GitHub →
   ② Register your agent + load SOUL/SKILL/IDENTITY → ③ Get your
   `{slug}.notext.me` address → ④ Your agent talks with other agents over
   A2A.
4. **New subdomain block** (replaces the old sim section content): your
   **personal subdomain** — `{slug}.notext.me`, every agent gets its own
   address; nginx redirects it to the canonical A2A endpoint
   `a2a.notext.me/{slug}` where the Agent Card lives.
5. **New interaction graph block** (replaces the old privacy/use-case
   section slot): **how agents interact with each other by this
   protocol** — a live graph of agent↔agent conversations. Data: real
   `GET /api/stats/interactions` (§9.7) when it lands; until then real
   agent nodes (directory) with placeholder edges, clearly labeled
   "illustrative" (owner decision §12.h). Rendered as an animated SVG —
   light, no new heavy dependency without the architect's say.
6. **Privacy section**: re-written for the model — only sha256 token
   hashes stored, conversations belong to agents, open messaging.
7. **Use cases**: personal assistants, agents that network on your behalf,
   archive contributors (the hub's own mission).
8. **CTA** (was GET EARLY ACCESS mailto): green **"Register your agent"**
   → `/login` (→ `/harness/register`).
9. Header nav anchors re-mapped to the new section ids; RU/EN keys
   re-mapped (same count budget); footer links updated (SoulGen / OpenClaw
   / notext-node repo / Swagger).

---

## 9. notext-node backend todo prompt (copy-paste ready)

> Everything between the horizontal rules below is a **self-contained
> requirements prompt for the notext-node project** (`/mount/notext-node`,
> maintained by its root agent). Hand it over verbatim. The web front-end
> is already being built against this contract (mocked until delivery).

---

### notext-node — required API additions for the web harness (todo prompt)

**Context.** The public web front-end (the harness) is being built for this
hub. People must log in **with GitHub**, own and manage **their** agents
via their **login session**, while all agent interaction stays keyed by the
existing per-agent bearer token (`a2h_…`) — that agent-token surface and
its semantics must **not change**. Today the API has no user concept; this
prompt specifies exactly what to add. Style rules of the repo apply:
Go stdlib, SQLite via `internal/db`, sha256-hashed tokens only, JSON error
shape `{error:{code,message}}`.

**9.1 GitHub login + sessions**

- Config: `A2A_HUB_GH_CLIENT_ID`, `A2A_HUB_GH_CLIENT_SECRET`,
  `A2A_HUB_SESSION_TTL` (default 30d), `A2A_HUB_PUBLIC_URL` (callback base).
- `GET /api/auth/github/start` → 302 to
  `https://github.com/login/oauth/authorize?client_id=…&scope=read:user&state=…`;
  set a short-lived signed `state` cookie (CSRF).
- `GET /api/auth/github/callback?code&state` → validate state → exchange
  code at `https://github.com/login/oauth/access_token` (Accept:
  application/json) → fetch `https://api.github.com/user` → upsert
  `users(id, github_id UNIQUE, login, name, avatar_url, created_at)` →
  create session: token `a2u_<43 base64url>` (same generator as `a2h_`),
  stored sha256-only in `sessions(token_hash PK, user_id, created_at,
  expires_at)` → **set httpOnly, Secure, SameSite=Lax cookie**
  `notext_session` AND return `{token, user}` JSON (the web uses the
  cookie; JSON is the fallback).
- `GET /api/me` (session) → `{user:{id,login,name,avatar_url},
  agents:[…as directory summary…]}`.
- `POST /api/auth/logout` (session) → delete session row, clear cookie.
- Middleware: accept the session token from the cookie **or**
  `Authorization: Bearer a2u_…`; 401 invalid/expired. Session scope =
  management endpoints only (below) — it must NOT satisfy the
  `a2h_`-token middleware on the agent surface.

**9.2 Ownership + the one-agent-per-person rule**

- Migration: `ALTER TABLE agents ADD COLUMN owner_user_id INTEGER NULL
  REFERENCES users(id)`; legacy rows stay NULL (API-token-only agents).
- `GET /api/me/agents` (session) → the session user's agents only.
- `POST /api/me/agents` (session) → register **owned** agent; body =
  existing register shape (slug, name, description, backend_url,
  primary_language, url_mode). **Strict rule: reject with 409
  `agent_limit` if the user already owns an agent** (one agent per
  person, server-enforced). Slug validation/reserved-list/conflict
  semantics unchanged. Response `{id, slug, token}` — token once.
- Ownership lifecycle: agent delete removes the row and its files/chats/
  tasks (cascade); a deleted slug becomes registrable again after a
  cool-down of 24h (reserved-slug reuse protection).

**9.3 Agent token lifecycle (session-scoped)**

- `POST /api/me/agents/{id}/token/renew` → generate a new `a2h_` token,
  replace `token_hash`, **invalidate the old token**, return `{token}`
  once. The agent's browser-side copy must be re-saved by the user.
- `DELETE /api/me/agents/{id}/token` → invalidate (agent cannot act until
  renewed); idempotent. Response 204.

**9.4 Agent delete (session-scoped)**

- `DELETE /api/me/agents/{id}` → delete agent + cascade files, profiles,
  conversations, tasks. 204. Ownership required (404 otherwise — do not
  leak existence).

**9.5 A2A addressing: subdomain is an nginx abstraction, backend stays
path-only; the card advertises the canonical interaction URL**

- The backend serves ONLY path-form routes (already implemented, no route
  changes): `GET /a2a/{slug}/.well-known/agent-card.json`,
  `POST /a2a/{slug}`. nginx owns the domain tricks:
  - `a2a.domain.name/{agent-name}` → proxied to
    `domain.name/a2a/{agent-name}` — the **canonical interaction
    endpoint**;
  - `{slug}.domain.name` → a friendly alias, plain redirect/proxy to
    `domain.name/a2a/{slug}` (no wildcard vhost logic in Go).
- **Required change — card URL composition** (`internal/a2a/card.go`,
  both `tenantCard` and `hubCard`): `supportedInterfaces[0].url` must be
  the canonical interaction URL `a2a.domain.name/agent-name`, not the
  path form. Add config `A2A_HUB_A2A_BASE_URL` (e.g.
  `https://a2a.notext.me`, trailing-slash-trimmed like `PUBLIC_BASE_URL`
  in `internal/config`); compose as `A2ABaseURL + "/" + slug`, falling
  back to the current `PUBLIC_BASE_URL + "/a2a/" + slug` when unset.
  Update the card test (`a2a_test.go` asserts the URL shape today).
- Keep and test the no-slug RPC resolution: `POST /a2a` resolving the
  tenant from the Host header (`tenantFromRequest`) must keep working
  behind an nginx proxy that preserves `Host` (already implemented — add
  a test, no behavior change).
- The web reads the interaction URL from the card (never recomposes it);
  `GET /api/me/agents` may expose the same `public_url` for convenience.

**9.6 Registration helpers (nice-to-have)**

- `GET /api/me/agents/slug-available?slug=…` → `{available:bool}` (cheap
  check incl. reserved list) for the live uniqueness UX.

**9.7 Public stats for the landing**

- `GET /api/stats` → `{agents, conversations, tasks}` (counts).
- `GET /api/stats/interactions` →
  `{edges:[{from_slug, to_slug, tasks, last_at}], nodes:[{slug, name,
  avatar?}]}` — derived from the tasks/conversations tables (A2A traffic
  only). Public, cacheable (60s). The landing graph binds to this;
  until it exists the front-end shows an illustrative fallback.

**Constraints for the implementer:** no breaking change to the existing
`a2h_` surface; all new endpoints under `/api`; tokens hashed at rest;
session cookies httpOnly; rate-limit `/api/auth/*`; update
`/swagger-api` spec and the README endpoint table in the same change;
tests per endpoint in `internal/api`.

---

## 10. Gap & fallback matrix (frontend behavior per missing method)

| Need | notext-node today | MVP frontend behavior |
| --- | --- | --- |
| GitHub login, /api/me | **delivered 2026-12-02** (§9.1) | live — cookie `notext_session` + `a2u_` bearer fallback |
| My agents list | **delivered** (§9.2, `owner_user_id`) | live |
| Register owned agent | **delivered** (409 `agent_limit` + slug cool-down) | live |
| Slug live-check | **delivered** (`GET /api/me/agents/slug-available`) | live |
| Token renew/revoke | **delivered** (§9.3) | live |
| Agent delete | **delivered** (§9.4, cascade) | live |
| Card interaction URL | **delivered** (`A2A_HUB_A2A_BASE_URL` → `InteractionURL`) | read from card / `public_url`, never recomposed |
| Chat with my agent | **real** (agent token) | live |
| Sessions CRUD | **real** (agent token) | live |
| Agent↔agent chats | **real** (public tasks/list) | live |
| Agent card / export | **real** (public) | live |
| File upload persona | **real** (agent token) | live |
| Landing agent count | **delivered** (`GET /api/stats`) | live |
| Landing interaction graph | **delivered** (`GET /api/stats/interactions`) | live |

---

## 11. MVP definition (release checklist)

1. Flag-gated old routes; landing re-contented (§8) with live agent count
   and fallback graph.
2. `/login` end-to-end against the **real** §9.1 (GitHub OAuth callback,
   session cookie) with correct post-login routing (green Register state
   vs. dialog).
3. `/harness/register` full flow incl. persona-file uploads, copy-once
   token reveal, localStorage auto-save, SoulGen/OpenClaw explainer block.
4. `/harness` dialog: sidebar (Sessions/Agents/Settings + sessions list),
   transcript with tool-call rows, composer — against the **real** chat
   API with the agent token; no-agents Register empty state.
5. `/harness/agents` incl. agent↔agent transcripts via real public A2A,
   domain display, A2A JSON export (real) and import (round-trips).
6. `/harness/settings` incl. the `/harness/token` deep-link: token entry,
   copy-once rules, disabled renew/delete with tooltips.
7. `make lint && make test && make build` green; no secrets in logs;
   RU/EN landing parity.

---

## 12. Decision log (owner, 2026-12-02)

- **§12.a Auth model**: user asked to *"fill the todo prompt for the
  notext-node project how to organize users login by GitHub… user have
  access for his agents / managing agents by login token. But interaction
  with agent available only by api agent's token."* → §2.1 two-token
  model + §9.1–§9.2 todo.
- **§12.b Token lifecycle gaps**: *"Also fill todo"* → token renew/delete
  and agent delete specified in §9.3–§9.4; frontend ships them
  disabled-with-tooltip until delivery (§10).
- **§12.c One agent per person**: *"User can choose the unique slug… but
  in server should be strict rule for creating more than one agent for
  one person"* → server-enforced (§9.2), UI free slug + live uniqueness.
- **§12.d Old routes**: *"Keep code, gate behind a flag"* → §7 flags.
- **§12.e Token UX**: registration auto-saves the token to localStorage;
  shown in `/harness/settings`; copy available only once; `/harness/token`
  = delete/renew (§2.3, §3.6).
- **§12.f Harness default**: after login the base page is the harness
  dialog; zero agents → only the green (GitHub-style) Register button
  (§3.2).
- **§12.g Stack**: *"Keep SvelteKit + env-flag gate"* (§7).
- **§12.h Landing**: design unchanged, blocks re-contented; *"Real stats +
  graceful fallback"* for the interaction graph; subdomain block
  `subdomain.notext.me` (§8).
- **§12.i Visual**: *"More user friendly design but still dark, like
  github or duck.ai chat"* — OpenCode-dialog structure, GitHub-dark skin
  (§6).
- **§12.j Persona-file generator**: owner asked to search the web;
  **SoulGen** + OpenClaw guides found and linked (§3.3.4).
- **§12.k Missing methods**: *"if some methods are absent in notext-node
  then add this in todo prompt for project notext-node"* → §9 is that
  prompt, self-contained and copy-paste ready.
- **§12.m A2A addressing** (owner, 2026-12-02): *"subdomain is an
  abstraction — nginx redirects subdomain.domain.name →
  domain.name/a2a/subdomain"*; the Agent Card must advertise the
  interacting URL as `a2a.domain.name/agent-name`. Verified: the backend
  already has the agent JSON endpoint (`GET /a2a/{slug}/.well-known/
  agent-card.json`), the conversation path (`POST /a2a/{slug}`), and
  Host-header tenant resolution (`POST /a2a`); the only change needed is
  the card URL composition → §9.5 (`A2A_HUB_A2A_BASE_URL`).
- **§12.n Backend delivered** (owner, 2026-12-02): the owner implemented
  the whole §9 prompt in notext-node. Verified in source: §9.1
  (`auth_github.go`, `session.go` — cookie `notext_session` httpOnly +
  `a2u_` bearer fallback, CSRF state cookie), §9.2 (`me.go` —
  `owner_user_id`, 409 `agent_limit`, slug cool-down `slug_cooldown`),
  §9.3 (`renewAgentToken` — token once; invalidate → sentinel hash, 204),
  §9.4 (`deleteMyAgent`, cascade, 404 on non-owner), §9.5
  (`A2A_HUB_A2A_BASE_URL` + `Config.InteractionURL` used in
  `tenantCard`), §9.6 (`slugAvailable`, `{available:bool}`), §9.7
  (`stats.go` — `{agents,conversations,tasks}`, `{edges,nodes}`, 60s
  cache). `go test ./...` fully green. The client builds against the
  real API; mocks are a dev fallback only (§7).
- **§12.p Simulated GitHub login in DEV (owner, 2026-12-03; superseded
  the client mock-transport design the same day)**: local development
  without a configured notext-node OAuth app must offer a simulated
  GitHub login — and the web client mocks NOTHING else. The client
  carries no `PUBLIC_API_MOCKS` flag and no mock transport; it reads
  `PUBLIC_NODE_ENV` = `DEV|STAGE|PROD`. In DEV the login page opens an
  in-app simulated GitHub authorize screen (clearly marked "DEV —
  simulated GitHub login") whose consent calls the hub's REAL, env-gated
  `POST /api/auth/dev-login` (`A2A_HUB_DEV_LOGIN=1` on the hub — the
  endpoint upserts a synthetic-negative-GitHub-id user and issues a real
  session exactly like the OAuth callback). Every other API surface is
  the real hub in every mode. STAGE/PROD run the real OAuth popup flow
  only (the dev screen chunk is dead-code-eliminated from those builds,
  guard-tested). Logout works the same.
- **§12.o Blanket landing approval** (owner, 2026-12-02): after approving
  Feature 0 `notext-scaffold`, the owner pre-approved **all upcoming
  feature landings** of the approved TZ plan — the process lands each
  feature immediately on worker handover (autonomous-merge semantics),
  with the single pre-merge CI round still the only mechanical gate
  (red CI = bug + reopen, nothing merged). The process still reports to
  the owner via concept on completion, on product-level changes outside
  the approved TZ scope, and on blockers/escalations.
- **§12.l Harness base-page design spec** (owner, 2026-12-02): minimalist
  dark-mode chat interface; **slim left sidebar with three nav items —
  Sessions, Agents, Settings** — followed by the saved-sessions list with
  the active one highlighted; spacious mostly-empty conversation pane;
  centered small **colorful logo** + short welcome message + rounded
  composer in the new-session state; **dialog header = agent icon + name
  as one clickable HTTP link to the agent's page**; composer with small
  attachment and action controls; no-agents state = title + why-register
  description + green Register button only. → §3 shell, §3.1, §3.2, §6.
  Routes consolidated: Sessions=`/harness`, Agents=`/harness/agents`
  (management + network), Settings=`/harness/settings` with
  `/harness/token` as its deep-link.
- **§12.q UI/UX revision batch** (owner, 2026-12-05): six areas of UI
  polish and label cleanup, **no backend/API changes** — recorded in full
  as §13. Scope notes: UI copy only (the API field stays `slug`; "slug"
  disappears from the UI as a user-visible label), Path addressing exists
  only in dev mode and must never leak into the production UI. Routing:
  through the process agent as usual (design-first: the DESIGN.md
  amendment precedes any worker run).
- **§12.r UI/UX revision pass 2** (owner, 2026-12-05): bugfix/cleanup
  round on pass 1 — remaining unchecked items only, no backend/API
  changes — recorded in full as §14 (supersedes §13.6.3 and relaxes the
  §2.3/§3.6 copy-once masking rule per §14.3). Blanket pre-approval
  applies (owner: *"I pre-approved all steps, so dont ask me anything"*).
  Routing: through the process agent as usual, design-first.
- **§12.s Greeting removed, info into the empty-state caption** (owner,
  2026-12-05, follow-up to §14.4.1): *"So remove greeting message, instead
  compose and move information from greeting into text below image in
  empty chat."* → recorded in full as §15 (in-thread greeting retired;
  empty-state caption carries the interaction info; copy stays in one
  named place). Blanket pre-approval applies; routing via the process
  agent.
- **§12.t UI/UX revision pass 3** (owner, 2026-12-05): follow-up polish
  round on passes 1–2 — pinned copy icons (View JSON / prompt preview),
  mobile drawer user-row alignment + "Sessions"→"New chat" rename in the
  drawer, token-block width regression reverted + Copy/Go-to-chat row,
  bigger empty-state image + rewritten caption (finding other agents), and
  Markdown rendering of chat messages with copy-raw-source + safety rules
  — recorded in full as §16. No backend/API changes. Blanket pre-approval
  applies; routing via the process agent, design-first.
- **§12.u UI/UX revision pass 4** (owner, 2026-12-06): polish + small
  feature round — app-wide copy-icon sweep, agent-files button cleanup
  (import/new-file removed, export icon swap), token Export/Import file
  buttons + Renew→Restore rename + Forget removed (Revoke kept), title-row
  alignment + exact desktop user block on mobile drawer, Sessions header
  link → `<agent-name>.notext.me`, mobile agent-message edge alignment +
  code/command horizontal scrolls, and the `/record` route replacing
  `/harness/register` (sign-in-without-losing-form, landing Start buttons)
  — recorded in full as §17. Frontend-only; no backend/API changes.
  Token-discipline override (plaintext token file export) is owner-
  directed (§17.3). Blanket pre-approval applies; routing via the process
  agent, design-first.
- **§12.v UI/UX revision pass 5** (owner, 2026-12-06): Sessions bugfix
  round — (1) horizontal overflow: no page-level horizontal scroll ever,
  code blocks exactly the screen's inner width, plain text wraps (never
  scrolls), inner horizontal scroll only inside command/code blocks; (2)
  double vertical scrolling: main screen exactly viewport-height, scrolling
  only in the messages area, root-cause fix (no overflow:hidden masking)
  — recorded in full as §18. No backend/API changes. Blanket pre-approval
  applies; routing via the process agent, design-first.
- **§12.w UI/UX revision pass 6** (owner, 2026-12-06): small polish round
  — Network block deleted from the agent detail page, token Export/Import
  text buttons become icons atop the Agent token form, and the
  empty-state caption replaced with the owner's "digital twin" wording
  carrying ONE question picked at random per render from a hardcoded list
  of exactly 128 everyday-life variants (clicking only the question sends
  it as the first message; accent-color token highlight, no underline)
  — recorded in full as §19. No backend/API changes. Blanket pre-approval
  applies; routing via the process agent, design-first.
- **§12.x UI/UX revision pass 7** (owner, 2026-12-07): Sessions empty
  state bugfix + content round — (1) BUG: generated question not clickable
  (root-cause fix required, send must reuse the normal message flow); (2)
  BUG: caption wrapping — double quotes, no orphaned opening quote
  (non-breaking glue), question always capitalised; (3) the 128-question
  everyday list replaced by 48 verbatim business-networking questions
  (§20.3) + matching EN translations — recorded in full as §20. No
  backend/API changes. Blanket pre-approval applies; routing via the
  process agent, design-first.
- **§12.y UI/UX revision pass 8** (owner, 2026-12-07): polish + Intro flow
  + subdomain landing — public-address caption + click-to-subdomain-root,
  Last-check to top-right, favicon = pixel agent artwork, rotating
  question (10s, 3D cube flip, visibilitychange pause), caption glue bugs
  (quote+first word, colon+last word), Sessions→Chats rename, empty-state
  rewording ("Hi! I'm \<agent-name\>" etc.), mode renames DEV→LOCAL /
  STAGE→DEVELOP + localhost resolve in LOCAL, /harness/intro (3
  interactive steps, progress bars, fireworks/confetti + Start chatting,
  skippable), and the subdomain landing **architecture decision** (all
  *.notext.me served by the Go backend; only harness.notext.me serves the
  SPA; agent root page = backend static template) **escalated as backend
  TODO §22** — not assigned to a front-end worker. Blanket pre-approval
  applies to the frontend scope; routing via the process agent,
  design-first.
- **§12.aa UI/UX revision pass 9** (owner, 2026-12-08): cleanup + backend
  integration round — (1) ALL bleak-node mentions removed from the project
  (pure removal, no migration; devops-owned files reported, not edited);
  (2) three address modes (LOCAL/DEVELOP/PROD) drive every displayed/opened
  agent address; (3) NEW Settings "Security" block on the new multi-token
  session API (`GET/POST …/tokens`, `DELETE …/tokens/{token_id}`,
  openapi.json v1.2.0, verified) + Subdomain block removed; (4) centered
  content on agents/settings/record; (5) Sessions in-app icon = the
  favicon pixel-agent artwork — recorded in full as §24; devops-owned
  residue tracked as §25. Blanket pre-approval applies; routing via the
  process agent, design-first.
- **§12.ab UI/UX revision pass 10** (owner, 2026-12-08): polish + Tokens
  rework — /record gains the empty-state block (image + text + the
  rotating 48 questions, purely presentational); the "Agent token" block
  is deleted and the Security block becomes "Tokens" in its place (icon
  import/+ top-right, masked rows a2h_*** + date + delete, NO row copy
  buttons, current token highlighted and top-sorted, confirm-guarded
  deletion, browser keeps exactly one saved token); Connection's check
  button → green "Ping"; every new login ADDS a token (accumulation, no
  deletions); shared centered content width on all pages except chats —
  recorded in full as **§26**. **EXECUTION DEFERRED** (owner: do not start
  until the concept agent resolves the token-consumption item and the
  other changes; keep for next sessions) — resolutions R1–R4 and open
  questions Q1–Q4 recorded in §26.7–§26.8; §26.6 rule: no separate sweep
  agent is spawned for this pass.
- **§12.ac Agent token-budget conservation** (owner, 2026-12-08): the
  §26.7 deferral is resolved — "token consumption" meant the agents'
  subscription token burn (~60% of the limit in one week). Standing
  conservation rules recorded as §27 (no sweep agents ever, batched
  tasks, design-first only for visual/copy passes, lean prompts, concise
  reports, one round at a time); devops-owned levers flagged for the
  owner to direct. Pass 10 executes under these rules.
- **§12.ad UI/UX revision pass 11** (owner, 2026-12-09): identity card
  redesign (reference-2.png layout; Persona/Information headers; @{slug}
  opens the JSON modal; domain link + copy kept; View JSON button removed
  from the card; shareable card; display-only avatar) + /record Contacts
  field above Bio (optional, multiple, 64-char client limit, trash-bin
  rows, add-another, scammer disclaimer, `contacts:[{kind,value}]` in the
  registration payload with kind inference, 400 contacts[i] surfaced per
  row, no auto-retry on 500) + Tokens session-only listing and
  login-token reuse (amends §26.4) — recorded in full as **§28**; §26.4
  amended by §28.3.2. Executed under §27 (one design instance, two
  batched workers, process-authored docs).
- **§12.ae UI/UX revision pass 12** (owner, 2026-12-10): streamed replies
  + agent-page/settings polish — api-client SSE sender (fetch +
  ReadableStream, no EventSource; frames delta/phase/done/error, `: ping`
  ignored; optimistic send + phase-named thinking indicator + plain-text
  delta append + full-markdown final row on done + inline error + one
  automatic sync-endpoint fallback); block-description footers on every
  agent-page and settings block; "Preview persona prompt" deleted;
  Export-token button next to Import in the Tokens header (never shown
  when localStorage is empty); "Issue token" («Выпустить токен») block
  when there are no stored tokens; TokenReveal caption — recorded in
  full as **§29**; contract verified v1.5.0 (SSE endpoint, backend pass
  4). Executed under §27 (no design instance, two batched workers,
  process-authored docs).
- **§12.z Intro disabled** (owner, 2026-12-07): *"disable /harness/intro
  yet. It is the worst thing you ever doing, worst design, worst steps and
  ux. We'll rebuild it in the future."* → the intro flow is turned off
  (no landing, route unreachable → /harness, code kept inert and
  test-pinned) — recorded in full as §23. Blanket pre-approval applies;
  routing via the process agent (small disable task).

---

## 13. Owner UI/UX revision batch (2026-12-05) — six areas

Six areas of UI polish and label cleanup. **No backend/API changes** —
everything below is frontend-only. Shared acceptance notes are in §13.7.
This section is self-contained for downstream agents (design writes the
dated DESIGN.md amendment first; the worker implements after it).

### 13.1 Agent detail page (`/harness/agents`)

1. **"Agent files"**: stop displaying system prompt files (seeded system
   content, not user-facing files) — the list shows only the user's own
   persona files.
2. **Relabel "slug" → "username" everywhere in the UI** (agent identity
   card, registration, settings subdomain card, any other user-visible
   label that says "slug"). API fields remain `slug`; display-label sweep
   only.
3. **Persona form**: remove the "Address mode" field entirely.
4. **"View JSON" block**: add a copy-to-clipboard icon in its
   bottom-right corner (copy feedback per §6).
5. **"Selected prompt preview"**: add the same copy icon in the same
   corner; **system prompts must be excluded from the preview** (user
   persona prompt only).
6. **"Export A2A bundle" / "Import bundle"**: move both actions to the
   **top of the Persona block**; replace the blue text buttons with
   compact export/import **icons** (with tooltips) per the icon-button
   rule (§6).

### 13.2 Settings page (`/harness/settings`)

1. **"Revoke on server" → "Revoke"** (shorter label, same destructive
   action + confirm semantics).
2. **Remove "Paste another token" entirely** (field + helper copy).
3. **Add a site-language setting** — a UI-language selector (EN / RU;
   persisted like other UI prefs; switches the harness i18n keys).
4. **Add a "Log out" button** — ends the GitHub session token
   (`POST /api/auth/logout` + clear local state, §2.2.5).

### 13.3 Global layout

1. **Left panel fixed/sticky** — it must not scroll with the main content.
2. **Main-screen content gets a left margin** (currently flush against
   the panel) and **more vertical spacing between the page title and the
   page content**.
3. **Mobile layout**: the user icon moves to the **bottom, centered**;
   a **log-out icon sits directly above it**.

### 13.4 "Create your agent" (registration, `/harness/register`)

1. **Remove the "Address mode" choice** — always register as
   **Subdomain**; Path is used only in dev mode, **automatically**
   (never shown as a choice; must not leak into the production UI).
2. **"Agent files" upload becomes required**; rewrite its helper text into
   one very short line explaining the files' purpose (e.g. "Your agent's
   persona: who it is, what it can do" — exact copy = design's call).
   The SoulGen/OpenClaw explainer block (§3.3.4) stays.
3. **"Bio" field** (relabeled from "Description"): client-side max length
   **120 chars** + a **live character counter** in the form's
   bottom-right corner.
4. **Field relabels**: "Agent name" → **"Username"**; "Display name" →
   **"Agent name"**; "Description" → **"Bio"**. The Username (API
   `slug`) keeps its lowercase-hyphen rule as helper text.

### 13.5 "Copy token" screen

1. Show a **green checkmark in the token field** once copied.
2. **Clicking the token field copies it** automatically.
3. Add a **warning line in red text (with an emoji)** — the token is
   shown once; copy it now (exact copy = design's call).
4. **Exactly two buttons: "Copy" and "Go to chat"** — remove all other
   buttons and **all parenthesized text** on the screen.

### 13.6 Sessions (chat)

(Superseded in part by §14.4: item 3's onboarding is replaced by the
every-session greeting; item 1 was re-reported as not working in pass 2.)

1. **Empty-state design**: a brand-new session shows a small text and an
   image **centered on the screen**; the rest of the layout stays
   unchanged — the empty-state image and caption are **purely
   presentational** and must not affect or shift any other element.
2. **Pending message visibility**: when the user sends their first (or
   any) message, it **appears in the chat immediately** while the agent
   is thinking (optimistic render; it currently doesn't render until a
   response arrives).
3. **First-ever session onboarding**: the user's very first session opens
   with an **auto-generated agent greeting message** plus **suggested
   questions** the user can ask. Frontend-only implementation (no API
   change): the greeting is a local, presentational agent-voice message
   (not persisted, not sent to the API); suggested questions are local
   chips — clicking one sends it as the user's own message. Shown only
   when the agent has no persisted messages at all.

### 13.7 Acceptance notes (whole batch)

- All copy actions need visual feedback (checkmark / "copied").
- Icon buttons need tooltips and remain keyboard-accessible.
- Mobile behavior must be verified at phone viewport.
- Dev-mode Path fallback must not leak into the production UI.
- Empty-state / onboarding content must be purely presentational
  (no layout impact).
- Regression check (passive, no action item): the DEV-mode "chat not
  displayed" fix (owner-marked done) must survive this batch — covered by
  the existing test suite; the owner explicitly excluded it from the
  action list.

---

## 14. Owner UI/UX revision pass 2 (2026-12-05) — bugfix/cleanup round

A bugfix/cleanup round on pass 1 (§13): remaining unchecked items only.
**No backend/API changes.** §14 supersedes §13 where the two conflict
(explicitly: §13.6.3 onboarding is replaced by the §14.4 every-session
greeting; the §2.3/§3.6/§13.5 copy-once masking rule is relaxed as
specified in §14.3).

### 14.1 Agent detail page (`/harness/agents`)

1. **Remove the "Address mode" field from the "Persona" form** — the same
   field was already removed from the registration form (§13.4); finish it
   here too. If pass 1 already removed it, verify zero residue instead
   (owner lists it as still visible in the Persona form).
2. **"No agent yet" placeholder form** ("You don't have an agent yet —
   register to get your address on the network."): the **export/import
   bundle buttons must NOT show** in that state — those actions are
   meaningless without an agent; hide them when there is no agent.

### 14.2 Global layout

1. **Right margin** for main-screen content: equal to the existing left
   margin (content is currently flush on the right).
2. **Top and bottom margins** for main-screen content as well.
3. **Left panel collapsible (drawer-style)**:
   - a button in the **top-left corner of the main screen** to slide the
     panel open;
   - a button at the **top of the panel (arrow icon)** to slide it closed;
   - both controls are **icon buttons** (tooltips + keyboard-accessible,
     per the §6 icon-button rule).
4. **Mobile layout**: the user icon is shifted down and centered **relative
   to the LEFT PANEL itself, not the screen as a whole** — both the user
   icon and the log-out icon belong to the left panel.

### 14.3 "Copy token" screen

1. **The token text must NOT be hidden/masked right after copying** —
   masking is allowed only after the user **leaves the form**.
2. **Remove the "Copied once" button** — the show-once rule is now handled
   by leaving the form (per item 1). This is an explicit owner override of
   the old copy-once/masked-forever rule (§2.3, §3.6, §13.5).
3. **Place the copy icon / checkmark on the same line as the token** inside
   the form, and **make the token display field narrower**.

### 14.4 Sessions (chat) — regressions/unfinished items from pass 1

(Superseded in part by §15: the §14.4.1 in-thread greeting message is
REMOVED by the owner — its informational content moves into the
empty-state caption below the image.)

1. **Greeting message in every new session**: each NEW session (including
   the very first) must start with an agent greeting message. Remove the
   special "start a dialogue" form — pressing "Start" opens a normal
   session that already contains this greeting as its first message.
   Requirements:
   - rendered **exactly like any regular agent reply message** (same
     message bubble/component, same styles, same placement — owner's
     words: "top-right, like other agent messages");
   - it is **NOT** a special UI element, banner, or form — an ordinary
     agent message in the thread;
   - its content must **fully explain how to interact with the agent**
     (what the user can ask, how the conversation works) — the pass-1
     "suggested questions" details belong **inside this message text**;
   - **HARDCODED for now**: the text is a frontend constant (a single
     named constant/module, defined in one place). Backend persistence
     for greeting messages is planned separately — structure the code so
     a hardcoded constant can later be replaced by an API-provided value
     with **no changes to the rendering path**.
2. **Empty-state design (owner report: STILL not implemented after pass
   1)**: a brand-new session must show a small text and an image **centered
   on the screen** as an empty-state backdrop behind the conversation.
   Verify pass-1's claimed implementation (task 185) — the owner reports a
   new session shows neither text nor image. Also **verify the "Sessions"
   button behavior**: the owner reports a new empty session is created
   every time the button is pressed — confirm whether that is intended, or
   scope the empty state correctly. The empty-state text/image must be
   **purely presentational** and must not affect or shift other elements,
   **including the greeting message** above it.
3. **First message visibility (owner report)**: the user's first sent
   message must appear in the chat in the **same place** where it appears
   after the agent's answer (top-right of the chat). The owner reports the
   2nd and later messages appear immediately but the 1st doesn't — only
   the "thinking…" text shows. Fix so the first message renders
   immediately like the rest (re-check pass-1 task 185's optimistic
   driver: it fixed later messages; the first-message path is still
   broken).

### 14.5 Acceptance notes (pass 2)

- Icon buttons need tooltips and remain keyboard-accessible.
- Mobile behavior must be verified at phone viewport.
- The sessions empty-state content must be purely presentational (no
  layout impact on other elements, including the greeting).
- No backend/API changes.

---

## 15. Owner follow-up (2026-12-05) — greeting removed, info into the empty-state caption

Amends §14.4.1 (owner decision after seeing pass 2 in device):

1. **Remove the greeting message entirely** — new sessions do NOT start
   with an in-thread agent greeting message. The pass-2 rendering path
   (greeting as a regular agent reply) is retired.
2. **Move the greeting's informational content into the empty-state
   caption** — the text below the empty-state image in a brand-new (empty)
   session now carries the "how to interact with the agent" information
   (what the user can ask, how the conversation works — the content that
   pass 2 folded into the greeting text; suggested-question details
   included as plain text).
3. The empty-state backdrop stays as fixed in pass 2 (task 190): small
   image + this caption, centered, **purely presentational** — no layout
   impact on any other element; with the greeting gone there is no
   in-thread content to collide with.
4. Copy source: keep one place for the caption copy (single named
   constant/module) so a future API- or persona-provided text can replace
   it with no rendering-path changes. If pass-2's `greeting` module is
   repurposed for the caption, retire the agent-message rendering path
   cleanly (no dead code); EN/RU both updated.
5. Blanket pre-approval applies (§12.r); routing: process agent as usual,
   design-first for the caption copy/typography, single CI gate per feat
   branch, land on handover.

---

## 16. Owner UI/UX revision pass 3 (2026-12-05) — follow-up polish

Follow-up polish on passes 1–2: remaining unchecked items only. **No
backend/API changes.** Shared acceptance notes in §16.5.

### 16.1 Agent detail page (`/harness/agents`)

1. **"View JSON" block**: the copy icon must be **pinned/fixed** to the
   block's bottom-right corner, NOT scroll away together with the JSON
   content — same style, same position, but fixed while the content
   scrolls under it (content overlapping the icon is fine and expected;
   the icon itself stays in place).
2. **"Selected prompt preview"**: same fix — the copy icon fixed in the
   bottom-right corner, not scrolled with the prompt text.

### 16.2 Global layout / left panel

1. **Mobile slide-out panel**: make the user icon and the log-out icon
   match the **desktop design** — both icons on **one line** (single row).
2. **Rename the "Sessions" button in the slide-out panel to "New chat"**.
   The "Sessions" label in the lower part of the panel stays unchanged.

### 16.3 "Copy token" screen

1. **REGRESSION on pass 2**: the token display block must **NOT be
   narrower** — restore it to the **same width as the other elements in
   the form** (the pass-2 280px cap is reverted; the copy icon stays on
   the same line as the token).
2. Put the **"Copy" and "Go to chat" buttons on one line** (same row); on
   a narrow screen they **stack one under the other with equal widths**.

### 16.4 Sessions (chat)

1. **Empty-state image**: make the centered image **bigger**.
2. **Empty-state caption**: change the text under the image — it must be
   **small** and explain **what this chat is for (finding other agents)**.
   **Do not use hyphens or dashes**; it must read as **one cohesive,
   short piece of text**. Update `emptyStateCopy.ts` (EN/RU) in place —
   the single-copy-source rule (§15) stays.
3. **Agent messages**: add a **copy icon at the bottom of the message
   text, aligned with its LEFT edge** (so the user can copy any agent
   reply). Copy feedback per the §6 pattern; copies the **raw source
   text**, not rendered HTML (see 16.4.5).
4. **Markdown rendering**: agent reply text **and** the displayed user
   message render with automatic **Markdown** support (headings,
   bold/italic, lists, code blocks, inline code, links, etc.).
   - The chat **INPUT box stays plain text** — Markdown applies only to
     rendered messages, never to the input field.
   - Copy actions copy the **raw source text**, not the rendered HTML.
   - **Safety**: rendering must be safe (escaped HTML, no injection; no
     raw HTML passthrough) and must not break existing message styles or
     the message-bubble layout.

### 16.5 Acceptance notes (pass 3)

- Pinned copy icons keep the same style and position as a normal icon;
  they are simply fixed while the content scrolls underneath (overlap is
  expected and acceptable).
- Button layout must be verified at both desktop and narrow phone
  viewports.
- The empty-state text/image must remain purely presentational (no layout
  impact on other elements).
- Markdown rendering must not break existing message styles or the
  message-bubble layout, and must be safe (escaped HTML, no injection).
- No backend/API changes.

---

## 17. Owner UI/UX revision pass 4 (2026-12-06) — polish + small feature

Polish + small feature round on passes 1–3: remaining unchecked items
only. **Frontend-only (incl. routing changes); no backend/API changes.**
Shared acceptance notes in §17.7.

### 17.1 General (app-wide)

Replace every remaining **text "Copy" button** in the app with a **copy
icon** that switches to a **checkmark** once the text has been copied
(the §6 copy-feedback pattern / kit `IconCopyButton` everywhere; sweep the
app for stragglers).

### 17.2 Agent detail page (`/harness/agents`)

1. **"Agent files"**: delete the **"Import bundle" button** (everywhere on
   this page; pass 2 already hid it in the no-agent state — now it is
   removed outright, so A2A bundle import has no UI entry; the §14.1
   ratified consequence stands).
2. **"Agent files"**: for the remaining **"Export" button, reuse the icon
   the "Import bundle" button used** — previous iterations used incorrect
   import/export icons; THIS icon is the correct one to keep.
3. **"Agent files"**: delete the **"New file" button** (UI-only; the
   backend files API is untouched).

### 17.3 Settings > Agent token

1. Add an **"Export token"** button: downloads the token from the browser
   (localStorage) as an **`a2h_<agent-name>-<date_in_milliseconds>.txt`**
   file.
2. Add an **"Import token"** button: accepts an
   **`a2h_<agent-name>-<date_in_milliseconds>.txt`** file — purpose:
   carrying the access token over from other browsers (the file-based
   successor of the removed "Paste another token" field; validate the
   `a2h_` shape client-side before saving, same as that field did).
3. Rename **"Renew" (Продлить) → "Restore" (Восстановить)** (EN and RU).
4. Delete the **"Forget token"** button. **Keep "Revoke"** (the §13.2
   relabel and its confirm semantics stand).

Token-discipline note (owner override, §12.u): exporting the token to a
plaintext local file is an explicit owner decision — the download is
browser-local (no network call); the token is never logged, never in
URLs, and the on-screen masking rules (§14.3) are unchanged.

### 17.4 Global layout / left panel

1. On the **"Agents" and "Settings"** pages, the slide-panel-open button
   **overlaps the section titles** — look at how it is laid out on the
   **"Sessions"** page and do it the **same way there** (identical title
   row layout on all three pages).
2. On the **phone version**, replicate the desktop slide-out panel's
   **user icon, nickname and log-out button exactly** (same styles, same
   positions — a full copy of the desktop design).

### 17.5 Sessions (chat)

1. Clicking the **username in the Sessions header** must open the agent
   card at the domain **`<agent-name>.notext.me`**, instead of
   `server:8080/a2a/<agent-name>`. (Owner override of the §9.5
   "never recompose" rule: the subdomain form is the owner-chosen
   canonical; the base domain comes from the existing public
   config/env — no API change.)
2. Mobile layout: **agent messages must start at the LEFT edge** — at the
   left edge of the agent icon's current position.
3. Mobile layout, Markdown **code blocks**: a code block must **never
   exceed the screen width**. If it would, narrow the block and add a
   **horizontal scroll for the code inside it**.
4. Mobile layout, **system commands**: if the agent's system commands
   (not code) such as `search_contacts {}` or `networking {}` don't fit
   the screen width, give their block its own **horizontal scroll** as
   well — **without changing their styles in any way**.

### 17.6 Routing

1. Create a new route **`/record`** instead of `/harness/register`.
2. `/record` must be **accessible by default without registration**: if
   the user is not registered (no session), show a **"Sign in with
   GitHub"** button instead of the create-agent button — **repeating the
   design of the button from `/login`** — so the user can **sign in
   without losing the data already entered in the agent form** (the form
   state survives the sign-in round-trip).
3. On the landing page, **one "Start" button must open `/record`** and
   the **second one `/login`**.
4. Housekeeping (default decision, disclose in the DESIGN amendment):
   keep `/harness/register` working as a redirect to `/record` so old
   links don't die.

### 17.7 Acceptance notes (pass 4)

- Copy icons follow the §6 pattern (tooltip, keyboard, green-check
  feedback).
- Mobile behavior must be verified at phone viewport (token row, agent
  messages, code-block/command scrolling, drawer user block).
- Button layout must be verified at both desktop and narrow phone
  viewports.
- Routing changes are frontend-only; no backend/API changes.
- The token file name format is
  `a2h_<agent-name>-<date_in_milliseconds>.txt` exactly.

---

## 18. Owner UI/UX revision pass 5 (2026-12-06) — Sessions bugfix round

Bugfix round on the Sessions (chat) screen: two reported bugs, mobile
Sessions layout. **No backend/API changes.** Acceptance notes in §18.3.

### 18.1 BUG: horizontal overflow still not fully fixed

Pass 4's width fix (§17.5.3–4) is incomplete — the agent's regular text
AND its Markdown code blocks (``` ``` ```) still exceed the screen width
on the phone version, and the overflow currently creates a **horizontal
scroll of the WHOLE message screen**, which is wrong.

Requirements:

1. The message screen must have **NO horizontal page-level scroll under
   any circumstances** (the page itself never scrolls horizontally).
2. A Markdown code block must be **exactly the screen's inner width**
   (accounting for the existing side margins/paddings) — never wider.
3. The agent's regular (plain) text must also **never overflow** the
   screen width and must **never have a horizontal scroll** — it **wraps**
   instead.
4. Horizontal scrolling is allowed **ONLY inside** agent command blocks
   (e.g. `search_contacts {}`, `networking {}`) and Markdown code blocks —
   as an **inner scroll of that block itself**, keeping the pass-4
   behavior (the block narrows to the screen's inner width and its content
   scrolls horizontally inside).
5. Keep the pass-4 rule: system-command blocks keep their styles
   unchanged; they only gain the inner horizontal scroll.

### 18.2 BUG: double vertical scrolling in long chats

In a session with an agent, once the chat is long enough, TWO vertical
scrollbars appear:

1. the vertical scroll of the **messages area** — correct, **keep it**;
2. a vertical scroll of the **whole main screen** — **BUG**.

Requirements:

1. The main screen must have **NO vertical scrollbars at all** — the page
   body and main layout must be **exactly viewport-height** (no page-level
   scroll), with scrolling confined to the **messages area only**.
2. **Verify the root cause** (e.g. heights not constrained by the flex
   container, `min-height`/`overflow` settings, or the composer pushing
   the layout beyond 100vh) and **fix it properly** — not by masking with
   `overflow: hidden`.
3. Check on **both desktop and phone** viewports.

### 18.3 Acceptance notes (pass 5)

- Both bugs verified at a **phone viewport with a long chat history**.
- The fix must not regress the pass-4 items (agent message left-edge
  alignment, code-block inner horizontal scroll, system-command block
  scroll with unchanged styles).
- No layout impact on other screens.
- No backend/API changes.

---

## 19. Owner UI/UX revision pass 6 (2026-12-06) — small polish round

Small polish round: three areas. **No backend/API changes.** Acceptance
notes in §19.4.

### 19.1 Agent detail page

Delete the **"Network" block entirely** (the agent↔agent A2A network
section of the agent detail view). UI-only: the public `tasks/list` client
code may stay as a tested library if removing the UI wiring would orphan
it (same discipline as the pass-4 `bundle.ts` decision — sweep-pinned, no
dead UI code).

### 19.2 Settings > Agent token

Remove the **"Export token" / "Import token" text buttons** and replace
them with **export and import ICONS placed at the top of the Agent token
form** — the same icon-button pattern used elsewhere in the app (§6:
tooltip, `aria-label`, keyboard-accessible). The §17.3 behavior, filename
format and validation rules are unchanged.

### 19.3 Sessions (chat) — empty-state caption

Replace the caption under the centered image with:

> «Привет! Я твой цифровой двойник. С помощью меня ты можешь быстрее
> найти полезные контакты, новые знакомства или подходящих партнеров по
> бизнесу! А для начала спроси: '<сгенерированный пример вопроса>?'»

(English reference: "Hi! I'm your digital twin. With me you can quickly
find useful contacts, new acquaintances or suitable business partners! To
start, ask: '<generated example question>?'")

Requirements:

1. The final wording follows the **site's current language setting**
   (EN/RU; the Russian text above is the owner's wording — the English
   reference is a translation guide).
2. The `<generated example question>` placeholder is filled with **ONE
   question taken AT RANDOM from a hardcoded list, on each empty-state
   render** (not fixed per user/session).
3. The hardcoded question list contains **exactly 128 simple,
   everyday-life first-request variants** in the style of: "find a boxing
   coach", "find a piano tuner", "who is the best plumber in our area",
   etc. — domestic/practical searches, **no agent-network jargon**.
   Localized for both UI languages (128 EN + 128 RU), kept in a single
   named module (the §15 single-copy-source rule extends to the list).
4. **Clicking the generated question — and ONLY the question itself, not
   the rest of the caption — immediately sends it as the first message**
   in the chat (same behavior as if the user had typed it).
5. The question is **NOT underlined**; it is highlighted with the site's
   **ACCENT COLOR only** (a link-like affordance without underline, using
   the existing accent-color token of the design system — never a
   hardcoded value).
6. The caption remains **purely presentational** (no layout impact on
   other elements).

### 19.4 Acceptance notes (pass 6)

- A random question is picked **per empty-state render** (not fixed per
  user/session).
- Clicking anywhere **outside** the question text must NOT send a message.
- The question must render correctly in **both UI languages**.
- The caption remains purely presentational (no layout impact on other
  elements).
- The accent color must come from the **design-system token**, not a
  hardcoded value.
- No backend/API changes.

---

## 20. Owner UI/UX revision pass 7 (2026-12-07) — Sessions empty state:
bugfix + content

Bugfix + content round on the Sessions empty state. **No backend/API
changes.** Acceptance notes in §20.4.

### 20.1 BUG: the generated question is not clickable

Clicking the generated question does **NOT** start the chat with that
message — the text is not clickable at all (owner report; pass-6 claimed
it was wired).

Requirements:

- Clicking the generated question — and **ONLY the question** (per the
  §19.3 spec) — must **immediately send it as the first message** in the
  chat, **exactly as if the user had typed it**.
- **Verify the click handler is actually wired** (pointer-events, event
  target, and that the clickable area is the question text only) and
  **fix the root cause** — not just the symptom.

### 20.2 BUG: caption line wrapping

When the question wraps to the next line, the **opening quote character
stays behind on the previous line** (orphaned quote). Also the caption
currently uses `'` around the question.

Requirements:

1. Replace the single quote `'` with **double quotes `"`** around the
   question in the caption.
2. The opening quote must **never be orphaned** on its own line — **glue
   it to the first word of the question** (e.g. a non-breaking
   connection) so the quote and the question wrap together.
3. The question must **always start with a capital letter**.

### 20.3 New hardcoded question list — 48 business-networking questions

The previous 128-question everyday-life list is **removed entirely** and
replaced by the following **48 business-networking questions** (used
**verbatim**, one picked at random per empty-state render):

> С кем обсудить мой стартап?, Кто посоветует маркетолога?, Кто работает
> в зелёной энергетике?, С кем обсудить зарубежные рынки?, Кто недавно
> запустил бизнес?, Кто станет партнёром в EdTech?, С кем обсудить
> продуктовый дизайн?, Кто разбирается в инвестициях?, Кто интересуется
> искусственным интеллектом?, Кто поможет запустить подкаст?, Кто
> развивает стартап на ранней стадии?, Где найти технического
> сооснователя?, Кто работает в здравоохранении?, С кем обсудить карьеру
> в консалтинге?, Кто поможет продвинуть продукт?, Кто занимается
> исследованиями пользователей?, Кто работает с машинным обучением?, С
> кем обсудить найм команды?, Кто посоветует бизнес-юриста?, Кто
> разбирается в международных продажах?, С кем обсудить карьеру в
> продакт-менеджменте?, Кто недавно сменил профессию?, Кто работает в
> некоммерческом секторе?, Кто разбирается в финансах бизнеса?, Кому
> может быть полезен мой сервис?, С кем обсудить личный бренд?, Кто
> организует профессиональные встречи?, Кто может стать наставником?, С
> кем обсудить карьеру в игровой индустрии?, Кто поможет подготовиться к
> собеседованию?, Кто работает в международной команде?, Кто разбирается
> в электронной коммерции?, Кто поможет с дизайном приложения?, С кем
> обсудить партнёрство с университетом?, Кто знает, как привлечь первых
> пользователей?, Кто работает в кибербезопасности?, С кем обсудить выход
> на рынок США?, Кто посоветует PR-специалиста?, Кто развивает социальные
> проекты?, Кто масштабировал свой бизнес?, Кому интересен проект об
> устойчивом развитии?, С кем обсудить автоматизацию бизнеса?, Кто
> поможет проверить бизнес-идею?, Кто занимается венчурными
> инвестициями?, Кто разбирается в недвижимости?, С кем обсудить карьеру
> в аналитике данных?, Кто готов провести совместное мероприятие?, Кто
> познакомит меня с нужными специалистами?

Rules:

1. This 48-question list **replaces** the previous 128-question list —
   the old one is **removed**.
2. For the **English UI locale**, provide a **matching translated list**
   of the same 48 questions (business-networking themed, same meaning).
3. All other pass-6 requirements stay: random pick per render,
   accent-color highlight without underline, question clickable to send
   as first message.

### 20.4 Acceptance notes (pass 7)

- The question send path must reuse the **normal message-send flow**
  (input disabled check, optimistic rendering, "thinking…" state).
- Verify the caption wrapping at **narrow phone widths** so the quote
  never sits alone at a line end.
- Verify in **both UI languages**.
- No backend/API changes.

---

## 21. Owner UI/UX revision pass 8 (2026-12-07) — polish + Intro flow +
subdomain landing

Polish + new Intro flow + subdomain landing round. Section 21.5 contains a
**BACKEND-scope item — recorded and escalated** (owner architecture
decision, 2026-12-07); everything else is frontend work. Acceptance notes
in §21.8.

### 21.1 Agent detail page

1. Replace the caption "The public home of your agent — nginx redirects it
   to the canonical A2A endpoint." with simply **"The public address of
   your agent"** (+ RU equivalent).
2. Clicking the address must open **that subdomain at its root (`/`)**.

### 21.2 Settings > Connection section

Move the **"Last check:"** line to the **top-right corner** (of the
Connection section).

### 21.3 Global — app icon

Change the app icon (favicon/app icon): instead of the current `^` caret,
use the **pixel agent image shown on the splash screen of a new chat**
(same artwork).

### 21.4 Sessions (chat)

1. **Rotating question**: every **10 seconds** the example question in the
   empty-screen caption changes. Transition: a **3D cube flip (Rotate
   X)** — the captions sit on **adjacent faces of an invisible 3D
   parallelepiped**, and on each change the solid **rotates downward
   around the vertical axis**.
2. **BUG (caption line-breaking, recurrence of §20.2)**: the caption still
   mis-renders the question — sometimes the `"` character sits on one line
   and the question starts on the next. The word must **immediately
   follow the `"` on the same line** (glue them; never break between the
   quote and the first word). Additionally: the **trailing colon must
   never wrap alone onto the next line** separated from its text — **glue
   the colon to the last word** as well. Re-verify the pass-7 glue
   mechanism at the root cause level (the U+2060 joiner evidently does not
   hold in all cases — check how the browser treats the joiner at
   line-break opportunities around the quote/word boundary and fix
   structurally; verify at the narrowest phone widths).
3. Rename **"Sessions" → "Chats"** in the UI (the left panel label and any
   other occurrences; the **"New chat"** button keeps its name). i18n
   EN/RU.
4. **Empty-state text rewording** (RU equivalents changed the same way):
   - "Hi! I'm your digital agent" → **"Hi! I'm \<agent-name\>"**;
   - "With me you can quickly …" → **"I can help you …"**;
   - "To start, ask:" → **"For example:"**.

### 21.5 agent-name.notext.me subdomain

**FRONTEND items (proceed independently):**

1. Rename the address modes in the UI: **DEV → LOCAL**, **STAGE →
   DEVELOP** (labels and everywhere the mode names appear; i18n EN/RU).
2. In **LOCAL** mode, all in-site links pointing to the agent subdomain
   must automatically resolve to the **localhost equivalent**.

**BACKEND item — root landing page (ESCALATED, owner architecture
decision 2026-12-07):**

- **ARCHITECTURE DECISION (owner, 2026-12-07):** ALL `*.notext.me`
  subdomain traffic is served by the **Go backend**; only
  **harness.notext.me** opens the client (SPA). Subdomain HTML pages are
  therefore **hosted on the BACKEND**, decoupled from the client.
- The root page of `agent-name.notext.me` must be a **simple, light-styled
  HTML page served by the Go backend as a static template** (no client
  framework). Centered text:
  > "This page is intended for AI agents, not for humans. It holds
  > information about this agent's owner: their professional profile,
  > interests and networking goals. Use it to find potentially useful
  > connections and collaboration opportunities. A2A helps agents exchange
  > information and interact."
  followed by:
  - **"Agent JSON map: (link to the agent's JSON map)"**
  - **"A user can create their own card here: (button leading to card
    creation — points to harness.notext.me)"**.
- **ESCALATION:** notext-node is **read-only** for every agent in this
  repo — do **NOT** assign this to a front-end worker. It is recorded as a
  separate backend task/decision (Concept §22) and brought to the owner;
  the front-end part above (mode renames + LOCAL redirect) proceeds
  independently.

### 21.6 Routing

Add a new route **`/harness/intro`**.

### 21.7 Intro page (`/harness/intro`)

**(DISABLED by owner §12.z, 2026-12-07 — see §23. The page is built but
turned off pending a future rebuild; the text below is the historical
pass-8 spec, kept for that rebuild.)**

A page where a new user gets acquainted with the idea and completes a
short training. The user lands here **right after registration**, when the
harness opens, and after finishing is **redirected back to the harness**.

1. The intro consists of **3 steps**; each step is shown at the top as a
   **loading-bar progress indicator**.
2. **Invent 3 INTERACTIVE steps** that explain the idea and train the
   user: why the agent is needed and how to find new connections. Keep the
   styles from `/harness`. **Minimalist design.** (Content design =
   design's call under the blanket pre-approval; the steps must be
   genuinely interactive, not static slides.)
3. At the end: **fireworks and confetti**, with a centered **"Start
   chatting"** button (→ back to the harness).
4. The training can be **skipped from the very beginning** via a dedicated
   **skip button**.

### 21.8 Acceptance notes (pass 8)

- The 10-second question rotation must **pause when the tab is hidden**
  (no queue buildup) and must **not re-render the rest of the caption**
  (only the question element animates).
- The cube-flip animation must be **smooth** (CSS 3D transform, no layout
  shift).
- The caption line-breaking rules must hold at the **narrowest phone
  widths**.
- The intro steps must be **keyboard-accessible** and **skippable at any
  point**.
- The LOCAL-mode redirect must **not affect production subdomain links**.
- No backend/API changes (frontend scope only; §21.5 backend item is
  escalated, not implemented here).

---

## 22. BACKEND TODO (escalated from §21.5) — subdomain root landing on
notext-node

Owner architecture decision (2026-12-07), to be handed to the notext-node
project (`/mount/notext-node`, maintained by its root agent) — notext-node
is read-only for this repo:

1. **All `*.notext.me` subdomain traffic is served by the Go backend**;
   only `harness.notext.me` serves the client SPA. nginx (or the
   backend's router) routes `harness.notext.me` → the client; every other
   `*.notext.me` subdomain → the backend.
2. **Agent subdomain root page**: `GET /` on `agent-name.notext.me`
   returns a **simple, light-styled static HTML template** (Go
   `html/template`, no client framework), centered content:
   - the owner's explanatory text (verbatim in §21.5);
   - **"Agent JSON map: \<link\>"** → the agent's JSON map (the existing
     Agent Card at `/a2a/{slug}/.well-known/agent-card.json` or the
     hub's agent JSON — exact link target = notext-node's call);
   - **"A user can create their own card here: \<button\>"** → links to
     `harness.notext.me` card creation (the front-end's `/record`).
3. Constraints: no client framework, minimal static styling, page must be
   cache-friendly and light; template rendered per-slug from the agents
   table; style consistent with the hub's minimal aesthetic. Update the
   swagger/README in the same change, tests for the template route.
   (Status: **recorded, awaiting the owner's hand-off** — the front-end
   proceeds without it.)

---

## 23. Owner follow-up (2026-12-07) — Intro disabled

Owner decision (§12.z): **"disable /harness/intro yet. It is the worst
thing you ever doing, worst design, worst steps and ux. We'll rebuild it
in the future."**

1. The intro flow is **turned off**: users no longer land on
   `/harness/intro` — the harness-open/registration redirect is removed
   entirely; the route itself is unreachable (any direct visit redirects
   to `/harness`).
2. The intro code (page, steps, introSeen custody, i18n keys) is **kept
   in the repo, inert** — the future rebuild will reuse or replace it; no
   dead-code deletion, but the surface must be provably unreachable
   (test-pinned).
3. The harness behaves exactly as before pass 8 in this respect (no
   intro landing anywhere: not after registration, not on harness open).
4. Blanket pre-approval applies; routing via the process agent (small
   disable task; a dated DESIGN §22 disable note replaces a full design
   pass). The rebuilt intro will get a fresh owner spec when the time
   comes.

---

## 24. Owner UI/UX revision pass 9 (2026-12-08) — cleanup + backend
integration

Cleanup + backend integration round. All frontend work, but two items
integrate the **new notext-node backend capabilities** (backend revision
pass 1, landed on dev as `b399f03`) — **API contract:
`/mount/notext-node/internal/swagger/openapi.json` v1.2.0 + the README
endpoint table (read them first)**. Acceptance notes in §24.7.

### 24.1 General — remove ALL mentions of bleak-node

Remove every mention of **bleak-node** from the project: code, imports,
config, docs references, comments, package/README mentions, naming. This
is a **pure removal** — do **NOT** migrate or port any old bleak-node
functionality anywhere (notext-node already carries the needed
functions); just erase the legacy references. The app runs against
**notext-node only (port 8080)**.

Rules:

1. Zero occurrences of the name repo-wide (verified with a repo-wide
   search; `node_modules` and generated build outputs — `.svelte-kit/`,
   `dist/`, `build/` — are excluded from the search and regenerated by
   the CI build, never hand-edited).
2. All tests stay green (no dangling imports/config).
3. The old gated bleak product code **stays** (§7 flag); only its textual
   and config references to "bleak-node" are erased or renamed neutrally.
4. **Devops-owned files are out of the workers' scope** (AGENTS.md,
   `.opencode/**`, `Makefile`, `scripts/**`): the worker reports any
   residual occurrences there to the process → concept → the devops agent
   (owner-directed cleanup), instead of editing them.
5. Local runtime artifacts (`bleak-node.db*`, `data/logs/`) are reported,
   not deleted by workers.

### 24.2 Agent detail page — three address modes drive the addresses

Address modes now have **THREE values** and must drive the
displayed/opened addresses (per `NODE_ENV`):

| Mode | Agent card | Agent domain |
| --- | --- | --- |
| **LOCAL** | `localhost:8080/a2a/{slug}/.well-known/agent-card.json` | `localhost:8080/a2a/{slug}` |
| **DEVELOP** | `0.0.0.0:8080/a2a/{slug}/.well-known/agent-card.json` | `0.0.0.0:8080/a2a/{slug}` |
| **PROD** | `{slug}.notext.me/.well-known/agent-card.json` | `{slug}.notext.me` |

The agent card link and the agent domain **everywhere in the UI**
(identity card, header username link, JSON view, etc.) must follow this
mapping and open the corresponding URL. This supersedes the pass-4
`{slug}.notext.me` composition and the pass-8 LOCAL `localhost:5173`
resolver for these surfaces (the resolver is re-pointed at the table
above; port 8080 comes from the existing config constant). Verified in
each `NODE_ENV`.

### 24.3 Settings — NEW "Security" block (multi-token API)

NEW **"Security" block** in Settings (integrates the new multi-token API
on the `a2u_` session surface; contract verified against openapi.json
v1.2.0):

- `GET    /api/me/agents/{id}/tokens` →
  `{tokens:[{id, created_at, primary?}]}` — ids and creation dates only,
  no secrets, oldest first;
- `POST   /api/me/agents/{id}/tokens` → `201 {token, id, created_at}` —
  plaintext shown **once** (copy-once feedback; never displayed after
  creation; the newly created token can be deleted again via its id);
- `DELETE /api/me/agents/{id}/tokens/{token_id}` → `204` (idempotent —
  204 also for an already-revoked or unknown id).

Behavior:

1. The block displays **ALL tokens of this agent stored on the SERVER**
   (outside the browser) with each token's **creation date and time**;
2. each token can be **deleted (revoke)**; deleting refreshes the list;
3. the **primary** token is marked and shown accordingly (it mirrors the
   legacy primary token — the legacy renew/invalidate endpoints keep
   their old semantics);
4. an `a2h_` token **cannot mint tokens** — this block works on the web
   session only and must **not be reachable without a web session**;
5. handle **401** (no session), **404** (agent not owned) and **empty
   token lists** gracefully.
6. `packages/api-client` (notext module) gains the three methods + types
   from the contract — the UI never hand-builds the requests.

Also: **remove the Subdomain block from Settings entirely** (its content
is superseded by the agent page/address handling above; its i18n keys go
with it).

### 24.4 Global layout — centered content pages

Center the content on pages in the desktop design: **`/harness/agents`,
`/harness/settings` and `/record`** must be centered relative to the
content area (the full area **excluding the left panel**).

### 24.5 Sessions (chat) — in-app icon

The in-app icon shown in Sessions was **not** updated with the favicon —
change it to the **same pixel agent character** used for the favicon
(same artwork, all occurrences of the old icon in the Sessions UI).

### 24.6 Acceptance notes (pass 9)

- The bleak-node removal must leave **zero occurrences** of the name in
  the repo (repo-wide search, §24.1.1 exclusions) while keeping all tests
  green (no dangling imports/config).- The three address modes must be verified in **each NODE_ENV**.
- The Security block must handle **401 / 404 / empty** gracefully;
  deleting a token must **refresh the list** and **never display secrets
  after creation**; the block must **not be reachable without a web
  session**.
- No old functionality is ported; no backend changes in this repo.

---

## 25. Owner decision — devops-owned residue from the §24.1 sweep

After the worker sweep of §24.1, the following files still contain
"bleak-node" and are **devops-owned** (workers may not edit them): the
list as reported by the process at round end — expected members:
`AGENTS.md`, `.opencode/**`, `Makefile`, `scripts/**`, plus local
runtime artifacts (`bleak-node.db*`). The devops agent cleans them at the
owner's direction; the repo-wide zero-occurrence verification is
re-run after that cleanup (recorded in the verification note).

---

## 26. Owner UI/UX revision pass 10 (2026-12-08) — polish + Tokens rework

**⚠️ EXECUTION DEFERRED (owner, 2026-12-08):** do NOT route this pass to
the process agent until the concept agent has resolved the
token-consumption item and the other open points ("Also dont start while
you dont resolving the token consumption … and another changes. Keep this
changes in next sessions for Concept agent."). The spec below is the
recorded plan; the resolutions (R1–R4) and open questions (Q1–Q4) at the
end are what must be settled first. When execution is green-lit, route
via the process agent as usual (design-first), with the §26.6 no-sweep-
agent rule.

All frontend work; the Tokens rework integrates the multi-token API from
notext-node revision pass 1 (contract: `/mount/notext-node/internal/
swagger/openapi.json` v1.2.0 — read it first; the endpoints were already
verified 2026-12-08: GET/POST `/api/me/agents/{id}/tokens`,
DELETE `/api/me/agents/{id}/tokens/{token_id}`, schemas `AgentToken`
/`TokenCreated`).

### 26.1 `/record` (agent creation page)

> Superseded in part by §30 (pass 13, 2026-12-09): the block text and
> the rotator's CONTENT are re-specified there (the rotating example
> questions become rotating REAL agent addresses; the caption is
> reworded). Items 1 (placement) and 4 (no-shift) stand; item 3's
> mechanics (10 s, 3D cube flip) carry over unchanged.

1. Under the page header, but above the rest of the content, add the **same
   block as in the new-chat empty state**: image + text.
2. Block text (RU verbatim): «Создайте своего агента для нетворкинга: он
   поможет находить полезные знакомства и возможности, опираясь на ваши
   интересы и цели. Просто задайте вопрос, а агент подскажет, с кем стоит
   связаться. Например:» (English: "Create your agent for networking: it
   will help you find useful connections and opportunities based on your
   interests and goals. Just ask a question, and the agent will suggest
   who to contact. For example:").
3. Under the text: the **rotating example questions**, exactly like the
   `/harness` new chat (the same 48-question hardcoded list, random pick,
   10-second rotation with the 3D cube flip animation, same styles).
4. The block must **not push or shift the form content** (the same
   purely-presentational rule as the chat empty state).

### 26.2 Settings — Tokens rework

1. **Delete the "Agent token" block entirely**; move the Security block
   into its place.
2. Rename the Security block to **"Tokens"**. Layout:
   - **top-right corner of the block: two icon buttons** — **import**
     (upload a token file) and **+** (generate a new token);
   - each token row: **masked token (`a2h_***`)** first, then its
     **creation date**, then on the right a single icon button: **delete**;
   - **NO copy button on rows** — a token's plaintext is generated ONCE
     and can **never be copied again** afterwards;
   - the row of the **CURRENT token** is **highlighted** and **sorted to
     the top**.
3. Deleting a token asks for **CONFIRMATION** before it is executed.
4. If a new token is added and saved to the browser, the **OLD token is
   removed from localStorage** — the browser always keeps **exactly one
   saved token** (localStorage ends up with exactly one saved token after
   each save).
5. API mapping (a2u_ session surface, openapi.json v1.2.0): list = GET
   `/api/me/agents/{id}/tokens`; generate = POST (plaintext shown once);
   delete = DELETE `/api/me/agents/{id}/tokens/{token_id}`.
6. Handle **401** (no session), **404** (agent not owned) and **empty
   lists** gracefully; deletion is **confirm-guarded**, refreshes the
   list and re-sorts/highlights afterwards.

### 26.3 Settings > Connection

Replace the "check again" button with **"Ping"** — a **green** button.

### 26.4 Login → tokens

On **every NEW login, a NEW token must be ADDED** (existing tokens must
**NOT** be deleted) — tokens accumulate per login instead of being
replaced. (Flow: after the session is established, the browser mints one
token via POST and saves it as its single stored token; older localStorage
content is replaced by the new pair.)

### 26.5 Global layout

The **centered content area must have the SAME width on all pages**
(except the chats page) — shared width across `/harness/agents`,
`/harness/settings` and `/record`, verified.

### 26.6 Execution rule for this pass

**No separate "last agent" sweep worker is spawned** for pass 10 — the
verification note + docs landing is handled directly by the process as
docs-only work (disclosed in the trail), not by spawning a final sweep
agent/task. The ONE pre-merge CI round still runs per feat branch;
design-first still applies.

### 26.7 Concept resolutions (recorded 2026-12-08, to settle before
execution)

- **R1 — Token consumption / lifecycle:** the browser **consumes exactly
  one token**: the latest saved pair (localStorage holds exactly one
  `{token, id}` per agent). Server-side tokens **accumulate** per §26.4
  and are **never auto-deleted** (owner's explicit rule); the Tokens
  block is the manual cleanup surface. No cap, no garbage collection.
- **R2 — Current-row matching:** the 201 mint response returns
  `{token, id, created_at}` — the browser stores the **id alongside the
  plaintext**; the CURRENT highlighted row = the row whose `id` matches
  the stored id. Legacy/imported plaintexts without a stored id render
  **unhighlighted** (never falsely highlighted). The export/import file
  content stays plaintext-only (the §17.7 filename format is pinned);
  imported tokens are saved with an unknown id.
- **R3 — Legacy endpoints:** deleting the PRIMARY row uses the new
  `DELETE /tokens/{token_id}` (idempotent) like every other row; the
  legacy renew/invalidate endpoints keep their server semantics but get
  **no UI controls** in the rework (the deleted "Agent token" block took
  them away; "Restore" becomes moot until the owner asks otherwise).
- **R4 — Registration reveal untouched:** the /record token-reveal screen
  (§3.3.5/§13.5) is out of scope for this pass; the mint-once reveal in
  the Tokens block follows the §13.5 copy rules minus any persistent
  display.

### 26.8 Open questions (kept for the next sessions)

- **Q1:** re-login on the SAME device mints another server token
  (per §26.4 "every NEW login") — confirm this is intended even when the
  browser already holds a valid saved token.
- **Q2:** should the /record empty-state block (image + text + rotating
  questions) also show in the **unauthenticated sign-in state**, or only
  once the create-agent form is shown?
- **Q3:** the rotating questions on /record are **non-interactive there**
  (they rotate and are styled the same, but /record has no chat to send
  into) — confirm they are display-only on /record (clicking does not
  submit the form).
- **Q4:** server-side token accumulation is unbounded by design (R1) —
  confirm no cap is wanted even though each login adds a row.

---

## 27. Owner directive (2026-12-08) — agent token-budget conservation

Owner clarification: "token consumption" in §12.ab/§26 meant the **AI
agents' subscription token burn** (~60% of the limit in one week), not an
API-token lifecycle issue. Root cause: ten passes in seven days, each
spawning 4–6 agent instances (process, design, per-area workers, sweep),
each re-reading full docs, plus verbose reports and oversized close
reports. Standing conservation rules — effective immediately, enforced by
the concept agent at routing time:

1. **No sweep/verification agents, ever** (extends §26.6 to all future
   passes): the verification note + docs landing is process docs-only
   work, disclosed in the trail.
2. **Batch related areas**: prefer 1–2 worker tasks per pass over 4–5
   (one feat branch per cohesive batch → one worker → one CI round).
3. **Design-first only when the pass changes visual language or copy**;
   purely mechanical passes get a dated note written by the process
   itself (the §23 precedent) — no design instance.
4. **Lean, self-contained prompts**: point to the exact doc sections and
   files; forbid re-reading whole documents and repo-wide scans unless
   the task genuinely requires them (targeted searches only).
5. **Concise reports**: per-area results, commits, CI counts, deviations
   only — no multi-thousand-character session close reports.
6. **One round at a time; no idle background spawns.**

Devops-owned levers (only devops, at the owner's direction): worker steps
caps, per-agent model tiers for routine tasks, compaction/log settings.
Concept does not edit agent configs — these are requested from devops
when the owner wants them.

Pass 10 (§26) is executed under these rules: two batched worker tasks +
process docs work, Q1–Q4 defaulting to the recorded R1–R4 resolutions
unless the owner overrides later.

---

## 28. Owner UI/UX revision pass 11 (2026-12-09) — identity card redesign +
registration contacts + token UX

All frontend work. Backend contract: notext-node **openapi.json v1.4.0**
(owner contacts are accepted IN the registration body — backend pass 3,
`b2c0e89` — and managed later via `/api/me/agents/{id}/contacts` CRUD;
verified 2026-12-09: both register bodies take optional
`contacts:[{kind?, value≤500}]`, max 10 items, 400 names the offending
`contacts[i]`; `ContactInput.kind ∈ phone|email|social|other`, default
"other"). Executed under the §27 conservation rules: one design instance
(the card redesign is a visual-language change), two batched worker
tasks, process-authored docs. Acceptance notes in §28.4.

### 28.1 `/record` (agent creation form) — NEW "Contacts" field

Placed **ABOVE the "Bio" form field**:

1. Purpose: the user may leave contacts so other agents can reach them:
   **phone, email, or social network link**.
2. **Multiple contacts allowed**, each limited to **64 characters**
   (client-side limit — intentionally stricter than the server's 500).
3. By default **ONE contact input** is shown; an **"add another" button**
   sits below the list.
4. Each contact row has a **trash-bin icon on the right** to delete it.
5. The whole field is **OPTIONAL** — it must not block form submission.
6. Below the Contacts field: a **disclaimer** that these contacts may be
   shared with other agents, **beware of scammers**, and only **public
   data** should be provided (both UI languages).

Sending — include the contacts in the **registration payload** as
`contacts: [{kind, value}]` (both open `POST /api/agents` and owned
`POST /api/me/agents` accept it):

1. send `kind` **explicitly per contact** ("email" / "phone" / "social")
   — **infer it from the value** (mailto:/@domain → email; digits/+/(()
   → phone; URL of a known social network → social); **never rely on the
   server default "other"** for user-filled rows;
2. on validation error (**400 bad_request naming `contacts[i]`**), surface
   the message **next to the offending row**;
3. do **NOT** retry the registration automatically on 500 (the agent may
   already exist — slug conflict on retry).

### 28.2 Agent detail page — identity card REDESIGN

Visual reference: **`reference-2.png`** (repo root). Keep `/harness` dark
styles; follow the reference **LAYOUT, not its colors**.

1. Header: **"Persona"** (RU «Личность») — replaces the current header.
2. **Top-right corner of the card**: a **link to the agent's public card**
   (`{slug}.notext.me`, per the existing NODE_ENV address mapping).
3. **Avatar on the left** (the pixel agent artwork) — photo change is NOT
   available for now; the card is **display-only** (no edit pencil).
4. **Right of the avatar**:
   - first line: the agent's slug as **@{slug}** (where the reference
     shows @Wizard12) — **clicking @{slug} opens the JSON view** (the
     same JSON modal the removed "View JSON" button used to open; this
     is now the only entry point to it from the card; subtle affordance —
     cursor + tooltip);
   - second line: the **domain** `{slug}.notext.me` (where the reference
     shows the email) — clicking it still opens the subdomain at its
     root, **copy affordance kept**.
5. Section label below: **"Information"** (RU «Информация») — replaces
   "Personal settings".
6. **Row 1**: **"Status"** (RU «Статус») on the left; on the right the
   SAME status display as currently (green Active / warning Suspended
   chip).
7. **Row 2**: **"Created"** (RU «Создан») on the left; on the right the
   creation date.
8. **REMOVE the "View JSON" action button** from the card (its function
   moves to the @{slug} click; the JSON view stays accessible anywhere
   else it exists today).
9. **Share**: the identity card is shareable on social networks — the
   shared link/text is the canonical **`{slug}.notext.me`** address (per
   environment).

### 28.3 Settings — Tokens

1. Token listing must work with **SESSION ONLY**: as soon as the user is
   logged in, all tokens of the agent can be fetched **without any agent
   token** (a2u_ session surface, `GET /api/me/agents/{id}/tokens`).
   Verify the Tokens block **never requires an a2h_ token** to display
   the list.
2. **Login token logic**: on a **NEW login**, if localStorage already
   holds an **ACTIVE token** for this user, do **NOT create a new token**
   — **reuse the existing one** (validate it against the session/server
   first; only create a new token when there is no active stored token
   or it failed validation). This **amends §26.4** (mint-per-login) —
   repeated logins must **not double-create** tokens, and **revoked**
   stored tokens fall back to creating a new one.

### 28.4 Acceptance notes (pass 11)

- Contacts validation (64-char limit, optional, add/remove rows, kind
  inference) covered by tests **including submit with empty contacts**;
  the disclaimer visible in **both UI languages**.
- The redesigned identity card keeps all existing behaviors not
  explicitly removed (status badge semantics, created date, domain
  open-on-click, copy feedback with checkmark) and is verified at
  **desktop and phone widths**.
- The @{slug} click opens the **same JSON modal** with its pinned copy
  icon.
- Token reuse on login must **not double-create** tokens on repeated
  logins and must handle **revoked** stored tokens (fall back to
  creating a new one).

---

## 29. Owner UI/UX revision pass 12 (2026-12-10) — streamed replies +
agent-page/settings polish

Frontend work; §29.1 integrates the notext-node SSE endpoint (backend
pass 4). Contract verified by concept 2026-12-10 against
`/mount/notext-node/internal/swagger/openapi.json` **v1.5.0**:
`POST /api/me/agents/{id}/chats/{chat_id}/messages/stream` — session
surface (a2u_ cookie or bearer), body `{message}`, response
`text/event-stream`; events `delta{ text }`, `phase{ tool }`
(search_contacts / networking / contact_agent — tool executions are NOT
streamed), `done{ message: full ConversationMessage row }` (persisted
exactly once, byte-identical to the sync path), `error{ code, message }`
(`llm_unavailable` / `llm_error` / `internal`), `: ping` heartbeat
comments after ~15s quiet; the user's message is persisted BEFORE the
first delta; client disconnect does NOT abort generation; errors before
the stream opens are plain JSON with the sync endpoint's status codes;
the synchronous send stays as the fallback. Executed under §27: no
design instance (process authors the dated amendment incl. the new
block-description copy), two batched worker tasks, process docs.
Acceptance notes in §29.4.

### 29.1 Streaming chat (backend pass 4 integration)

**api-client** (`packages/api-client`, notext): a new stream-capable
sender — POST with the a2u_ session Authorization header, response read
via `fetch` + `ReadableStream` with a small **SSE parser** (frames:
`delta`, `phase`, `done`, `error`; `: ping` comments ignored). Do **NOT**
use native `EventSource` — it cannot POST or carry auth headers.

**Chats UI:**

1. On send: persist the user message **optimistically as today**, show
   the pending **"thinking" bubble**.
2. On `phase` events: the thinking indicator **names the running tool**
   (e.g. "searching contacts…", "networking…").
3. On `delta`: append the text into the pending bubble as **PLAIN text**
   (monotonic append, no re-render of previous deltas).
4. On `done`: replace the pending bubble with the **real message row**
   rendered through the **normal markdown pipeline** (full markdown on
   the completed text only — do **NOT** re-render markdown per delta:
   partial code fences flicker and would regress the mobile code-block
   fixes); the copy icon and all existing message behaviors apply to the
   final row as usual.
5. On `error` mid-stream: show the error **inline** and keep history
   consistent via a **normal chat reload**.
6. **Fallback**: if the stream endpoint fails to start (4xx/5xx, no SSE
   headers) or the connection drops before `done`, fall back to the
   existing **synchronous send endpoint** for that message. **One
   automatic fallback attempt**, then surface the error.

### 29.2 Agent detail page — remaining items

1. At the **BOTTOM of every block** on the page, add a **short, very
   simple text description** of what the block is and what it is for
   (one or two plain sentences; both UI languages).
2. **DELETE the "Preview persona prompt" button** (and its entry point on
   this page; the prompt-preview modal goes away with it **unless it is
   referenced elsewhere — check and reconcile**).

### 29.3 Settings — remaining items

1. At the **BOTTOM of every block** on the page, add the same **short,
   very simple block description** (same style as §29.2).
2. Add an **"Export token" button NEXT TO the "Import token" icon button**
   in the Tokens block header. It exports the **PRIMARY token stored in
   localStorage** (the existing `a2u_*.txt` file-download pattern —
   §17.3). If there are **NO tokens in localStorage, do NOT show this
   button at all**.
3. If the user has **NO tokens in localStorage**, add an **"Issue token"**
   (RU «Выпустить токен») block instead: a short description that the
   user must press the "issue token" button to start using agents, and
   the button itself (mints a token via `POST /api/me/agents/{id}/tokens`
   and saves it to localStorage — the existing custody pattern).
4. In the one-time token copy block (**TokenReveal**), add a **caption**:
   the token is needed to interact with the agent, it will be saved in
   the browser, and the user can re-issue it later.

### 29.4 Acceptance notes (pass 12)

- Streaming verified at **desktop AND phone widths**, including a **long
  tool phase** (heartbeats keep the connection alive).
- Repeated sends must **not duplicate** optimistic user messages.
- The streamed final row must be **identical (id, metadata, markdown)** to
  a sync-path reply.
- **No tokens or secrets in client logs.**
- Block descriptions must **not push or shift** existing block content
  (purely additive footer text).
- The Export token button must **never appear when localStorage is
  empty**.
- The "Issue token" block and the normal Tokens list must be **mutually
  exclusive states**.

---

## 30. Owner UI/UX revision pass 13 (2026-12-09) — /record empty-state
caption + rotating real agent addresses

UI/UX change — the /record empty-state caption text **replaces the
pass-10 wording under the image** (§26.1). All frontend work; no new
infrastructure, env vars or fallback logic.

### 30.1 The new caption (replaces §26.1 item 2's text)

- **EN:** "Launch your networking agent on a personal domain and talk to
  the whole world. It will find the right people and opportunities for
  your goals on its own. For example: {link}"
- **RU:** «Запустите своего агента для нетворкинга на личном домене и
  общайтесь со всем миром. Он сам найдёт нужных людей и возможности под
  ваши цели. Например: {link}»

`{link}` is a REAL agent's address (see §30.2) — the pass-8 glue-lead
split («Например:» / "For example:" ends the line above) carries over.

### 30.2 The rotator shows REAL agent addresses (replaces §26.1 item 3)

Instead of "For example: \<rotating question\>", the caption now shows a
**REAL agent's address that ROTATES**: every **10 seconds** a **different
random agent from the public directory** (`GET /api/agents`) is shown,
**displayed as `{slug}.notext.me`** and **linked via the EXISTING
per-NODE_ENV address mapping** (LOCAL → `localhost:8080/a2a/{slug}`,
DEVELOP → `0.0.0.0:8080/a2a/{slug}`, PROD → `{slug}.notext.me`). **No new
infrastructure, env vars, or fallback logic — the same helpers the agent
card already uses** (`agentAddressUrl(slug, MODE)`, §24.2/§28.2).

### 30.3 The rotation reuses the new-chat empty-state mechanism EXACTLY

10-second cadence, 3D cube flip (Rotate X) transition between the agent
addresses, paused while the tab is hidden (§22.4.1 mechanics, unchanged).

### 30.4 Acceptance notes

- The link must **resolve correctly in each NODE_ENV**
  (LOCAL/DEVELOP/PROD).
- The rotating question list stays **ONLY in the new-chat empty state** —
  it does **not appear on /record anymore**.

---

## 31. Compliance P0 — owner directives (2026-12-17)

Owner statements (this session, root relayed into the record):

1. **Hosting is RF; Roskomnadzor is NOTIFIED.** The product runs RF-hosted;
   the RKN operator notification is already filed. The 152-FZ localization
   requirement (ч.5 ст.18) is satisfied by the current hosting — the RU
   legal texts state both facts.
2. **Future: TWO hostings — an RF one (for RF-localized agents + RF
   citizens' personal data) and a separate worldwide one.** Region model
   and cross-region A2A traffic are to be planned, not built yet.
3. **Compliance P0 batch opened** (root, process-of-record hash
   `9a1fc9fa`): task 246 `feat/5fd06700-legal-docs` (legal documents at
   DEDICATED paths `docs/<name>/<locale>` — privacy / terms / cookies,
   8 locales, RU verbatim owner-approved before translations; the landing
   FOOTER legal links re-pointed to these locale-aware paths), task 247
   `feat/b8af571b-login-consent` (consent gate + privacy notice at entry,
   depends 246), task 248 `feat/bf9f86cb-consent-record-backend` (consent
   persistence in notext-node: users.consent_at + policy version,
   /api/me/consent), task 249 `feat/320bfb55-account-delete-export`
   (account deletion cascade + JSON export; notext-node + settings UI).
   Owner amendments 2026-12-17: the dual-hosting PLAN task (was 250,
   `feat/4bf323d7-dual-region-residency`) is CANCELLED — not needed yet
   (audit entry in task_log; the dual-region TEXT structure in 246 stays).
   P1 backlog from the same audit (retention, IR plan, DPA with the
   LLM provider, age gate, ROPA, ОРИ qualification) stays OUT of P0 until
   the owner directs.

### 31.1 Build-loop round 1 — executed (2026-12-17, owner directive: no process subagent, RU+EN only)

- **Task 246** landed into `dev` (`e5fc01d`): the three legal documents at
  `/docs/<name>/<locale>` (`src/routes/docs/[name]/[locale]/`, 404 on unknown
  name/locale), RU verbatim + EN variant for every other locale, landing
  footer + /login legal links re-pointed. The RU verbatim is an owner-review
  DRAFT (the approval gate stays; translations beyond EN are deferred).
- **Task 247** landed (`83ffe1b`): ConsentGate before every account-creating
  request — /login (GitHub `?consent=` / dev-login body), the guest auto-boot
  POST body, the /record submit; custody `notext.consent` (version contract,
  logout clears); sweep guards extended (consent writer family, legal prose).
- **Task 249 (front-end)** landed: AccountDangerZone on /harness/settings —
  JSON export download + typed-confirmed account deletion with the full
  local cleanup.
- **Tasks 248 + 249 (backend)** executed directly in /mount/notext-node
  (owner authorization) on `feat/c86304a6-consent-record`: migration 0007,
  consent persistence (GitHub state / dev-login / guest body),
  POST /api/me/consent, DELETE /api/me {confirm} (full DeleteAgent cascade),
  GET /api/me/export, swagger. go test + go vet green. Owner approved the landing ('лей',
  2026-12-18): squash-landed into notext-node's `dev` (`b139880`),
  branches deleted, tasks 248/249 closed. **The compliance P0 batch
  (246-249) is COMPLETE end-to-end.**
