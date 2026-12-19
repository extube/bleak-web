# notext-web — DESIGN (the harness pivot, v1)

Status: **v1 for owner review** (design instance `d8d11a0e`, 2026-12-02). This
document is the product/UX/visual design for the **notext-web harness pivot**
(bleak-web → notext). It **replaces the old bleak-web DESIGN.md entirely**;
the old content lives in git history — the only preserved system is the
landing's design (§4.22–§4.32 of the old DESIGN), which Concept §8 keeps
pixel-for-pixel and this document re-grounds in §4.1 + §5.

Inputs: `docs/Concept.md` (v1 APPROVED — the single product source of truth),
`docs/ARCHITECTURE.md` (pivot rewrite, architect `9cff90d7`), and the real
API contract `/mount/notext-node/internal/swagger/openapi.json` (A2A
Conversations Hub API 1.1.0 — all §9 methods DELIVERED per Concept §12.n,
so every page below binds to **live** endpoints). The task's referenced
`/mount/bleak-node/docs/swagger.json` is the old product's contract — it is
superseded here; every endpoint cited below comes from the notext-node spec.

This document is written so the architect can derive `docs/TZ.md` from it and
workers can implement page-by-page without re-reading Concept.

---

## 1. Design principles & mood

**Mood: GitHub-dark meets duck.ai** (Concept §6, owner §12.i) — calm, roomy,
professional; not a terminal, but *terminal-honest where it shows machine
things* (tokens, JSON, tool calls, file contents render monospace; everything
human renders in the system sans).

1. **Token discipline is a design constraint, not a feature.** The UI is
   built so secrets cannot leak through it: copy-once enforced visually,
   masked-by-default displays, tokens never in URLs, never in logs or
   `console.*`, never in error copy. Every screen that touches a token shows
   the *masked* form unless it is the one-time reveal.
2. **Contract fidelity over optimism.** The UI never pretends an API method
   exists. Loading, empty and error states are specified for every surface;
   anything absent from the API is either disabled-with-tooltip or an honest
   empty state — never a dead control.
3. **Color means something.** Green = register/confirm/online. Blue = primary
   action/links. Purple = agent identity (avatar rings, agent turns). Red =
   destructive. Yellow = disabled-with-reason. One accent per view; the
   colorful gradient logo is the single uncontrolled burst of color.
4. **Restrained chrome, generous content.** The harness pane is large and
   mostly empty by design; borders are subtle (`--border-muted` inside
   surfaces, `--border-default` on edges), text is muted by hierarchy, not by
   opacity hacks.
5. **Designed empty states.** The green Register screen, "no sessions yet"
   (composer-focused), "no A2A traffic yet" (one-sentence protocol
   explainer) — each is a designed composition, never a bare "no data".
6. **The landing is a separate visual country.** Glass, pixel-frames, video
   hero and violet glow belong to `/` only. Nothing of that system crosses
   into `/harness/*` (flat GitHub-dark, 1px hairlines, no blur, no glow).

### 1.1 Sitemap & routes

All routes are SvelteKit file-based routes, SPA (`ssr = false`), governed by
`PUBLIC_PRODUCT=notext` (default; legacy routes gated by the root layout,
ARCHITECTURE §2).

| URL | Page | Auth | Notes / parameters |
| --- | --- | --- | --- |
| `/` | Landing (design unchanged, re-contented) | public | anchors `#how-it-works`, `#agents`, `#subdomain`, `#network`, `#privacy`, `#use-cases`, `#join` |
| `/login` | GitHub sign-in | public | `?next=<path>` — return path after login, whitelist-validated (must match `^/harness(/|$)`, else defaults `/harness`) |
| `/harness` | **Sessions** — dialog with your agent | session required | `?chat=<chat_id>` selects the session (optional; **omitted = the NEW-CHAT dialog view — owner directive 2026-12-09**, the auto-select-newest resume is retired). Unauthenticated → `/login?next=%2Fharness` |
| `/harness/register` | Agent registration + token reveal | session required | — |
| `/viewchat` | **Chat-template sandbox** (owner directive 2026-12-10) — an EMPTY, unstyled page, unlinked from any nav; the working chat template gets built from zero here. Not part of the product IA. | public | — |
| `/harness/agents` | **Agents** — management + network | session required | `?agent=<agent_id>` selects the agent (v1 always one; param is future-proofing for N) |
| `/harness/settings` | **Settings** — token, connection, subdomain | session required | in-page anchors `#token`, `#connection`, `#subdomain` |
| `/harness/token` | Deep-link — renders the **same Settings view** with the token section focused | session required | render, not redirect (decision, §4.6) |
| `/chats`, `/host/*`, `/room`, `/invite/*`, `/profile/*`, `/notifications` | Gated legacy | — | root-layout gate renders the "This product has changed." notice + link to `/` |

Parameterized routes summary: `/login?next=`, `/harness?chat=`,
`/harness/agents?agent=`, `/harness/settings#token|connection|subdomain`.
No path segment carries dynamic parameters except the fixed route tree above.

### 1.2 Cross-cutting UX

- **Navigation model.** The harness shell (§3) is the only navigation for
  `/harness/*`: sidebar tabs Sessions / Agents / Settings + the
  saved-sessions list + user chip. The landing has its own glass-pill header;
  there is no shared header between landing and harness.
- **Global error handling.** One error contract for all harness pages
  (ARCHITECTURE §5.2 `NotextApiError {status, code}`):
  - `401 unauthorized` on a **session** call → clear the session store +
    redirect to `/login?next=<current harness path>` (the guard's behavior;
    a mid-session expiry gets the same treatment).
  - `401/403` on an **agent-token** call → the page's inline "token invalid /
    suspended" state (never a redirect — the session is still valid).
  - `NotextNetworkError` (fetch failed) → per-page inline error card with a
    Retry button: "Can't reach the hub. Check your connection and try again."
  - Unexpected codes → the page's generic error state showing the API
    `message` verbatim (human text from the server) + the code in tertiary.
  - No `alert()`/`confirm()` anywhere — all confirms are in-app dialogs
    (§2.9). All error copy lives in the i18n table (§6.3).
- **Session & tokens (UI custody rules).** Session: httpOnly
  `notext_session` cookie (primary) + `localStorage["notext.session"]`
  fallback. Agent token: `localStorage["notext.agentToken.<agentId>"]`.
  Active agent id: `localStorage["notext.activeAgent"]`. These are the only
  notext.* keys (ARCHITECTURE §7 inventory). Tokens never appear in URLs,
  logs, or error reports.
- **Localization.** Landing: full RU/EN parity on the existing 55-key
  `landing.*` table, re-mapped to the new blocks (§6.1) — the header
  LocaleControl switch re-renders without reload. Harness: **EN-first**; all
  harness copy lives in a new `nt.*` key namespace present in BOTH
  dictionaries from day one (parity test enforces it); RU values fast-follow
  (initially RU mirrors EN). No locale switcher on harness pages in v1.
- **Motion.** One global rule: everything animated on the landing respects
  `prefers-reduced-motion` (the existing reveal system already does). Harness
  animations are minimal (pulsing "thinking" dots, pulsing status dots,
  copy-flash); all are disabled under `prefers-reduced-motion: reduce` —
  static dots, instant states.

---

## 2. Design tokens

**Decision (ARCHITECTURE §8.1): the Concept §6 palette tokens are declared
EXACTLY under the names Concept §6 lists, on `:root`, in one dedicated file
`apps/web/src/lib/components/notext/tokens-notext.css` imported by the root
layout.** Rationale: the Concept §6 names are owner-approved verbatim; the
bleak token families (`--color-*`, `--space-*`, `--radius-*`, `--font-*`,
`--touch-target`, `--color-deepa-*`) contain **no collision** with
`--bg-*`/`--border-*`/`--text-*`/`--accent-*`/`--success-*`/`--danger`/
`--warning`, so the gated bleak pages and the landing are unaffected by
construction; a guard test asserts the two name sets stay disjoint. All
**derived** tokens (type, radii, spacing, focus, motion, component metrics)
that Concept §6 does not pin are prefixed `--nt-*`. Harness components may
reference ONLY notext tokens + `--nt-*` tokens — never bleak `--color-*`
(the hardcoded-hex sweep test extends to this: no raw hex in notext
components).

### 2.1 Palette (Concept §6, exact names and values)

| Token | Value | Use |
| --- | --- | --- |
| `--bg-canvas` | `#0d1117` | page background (harness); **(2026-12-09, owner directive) the WHOLE SITE's body background** — base.css `body` paints `var(--bg-canvas)` so every non-page-painted surface (login, gated routes, navigation flashes) is the chat canvas color. The landing keeps its scoped hero-matched page background (§4.22.F). |
| `--bg-surface` | `#161b22` | cards, sidebar, panels |
| `--bg-overlay` | `#1c2128` | popovers, modals, composer, user bubbles |
| `--border-default` | `#30363d` | 1px hairlines on surface edges |
| `--border-muted` | `#21262d` | dividers inside surfaces |
| `--text-primary` | `#e6edf3` | body text |
| `--text-secondary` | `#9198a1` | meta, placeholders, secondary copy |
| `--text-tertiary` | `#6e7681` | disabled, decorative timestamps |
| `--accent-green` | `#238636` (hover `#2ea043`) | Register action, confirm buttons, online dots |
| `--success-text` | `#3fb950` | success text/states |
| `--accent-blue` | `#4493f8` | links, primary non-register actions, "Sign in with GitHub", focus |
| `--accent-purple` | `#bc8cff` | agent identity: avatar rings, agent turns, active-agent accents |
| `--danger` | `#f85149` | delete/revoke, destructive borders/text |
| `--warning` | `#d29922` | disabled-with-reason states, token-invalid status |

Contrast rules on the dark palette (WCAG AA, §7): `--text-tertiary` fails AA
for reading copy — it is used ONLY for disabled controls and decorative
timestamps that are also present as `title` attributes; any text a user must
read uses primary/secondary. Buttons with `--accent-green`/`--accent-blue`
fills always use white (`#ffffff`) label text.

### 2.2 Derived system tokens (`--nt-*`)

| Token | Value | Use |
| --- | --- | --- |
| `--nt-font-sans` | `system-ui, -apple-system, 'Segoe UI', Roboto, Inter, sans-serif` | all harness text |
| `--nt-font-mono` | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | tokens, JSON, tool-call rows, file contents, slugs |
| `--nt-radius-input` | `6px` | inputs, buttons, chips |
| `--nt-radius-card` | `8px` | cards, panels |
| `--nt-radius-panel` | `12px` | composer, modals, large cards |
| `--nt-space-1…8` | `4 / 8 / 12 / 16 / 24 / 32 / 48 / 64` px | all spacing (no ad-hoc margins) |
| `--nt-focus-ring` | `0 0 0 3px color-mix(in srgb, var(--accent-blue) 35%, transparent)` | focus ring shadow; paired with a 2px `--accent-blue` outline |
| `--nt-dot-pulse` | `1.6s ease-in-out infinite` | pulsing status/thinking dots (off under reduced motion) |

Type scale (sans): 13px meta / 14px body-small / 15px body / 16px emphasis /
20px panel titles / 28px page titles. Monospace: 13px (12.5px for long token
strings). Line-height ≥ 1.5 for body copy.

### 2.3 Borders, surfaces, elevation

One hierarchy only: 1px `--border-default` on outer edges of
cards/panels/inputs; 1px `--border-muted` for dividers *inside* a surface;
no drop shadows in the harness except `--nt-focus-ring` and a single
`0 8px 24px rgba(0,0,0,.4)` on modals/popovers. Surface stacking:
canvas → surface → overlay.

### 2.4 Button hierarchy (GitHub-style)

| Variant | Style | Used for |
| --- | --- | --- |
| **Green filled** | bg `--accent-green`, hover `#2ea043`, white text | Register (every surface), confirm-type actions (token renew) |
| **Blue filled (primary)** | bg `--accent-blue`, white text | Send, Save, primary non-register actions |
| **Default (bordered)** | bg `--bg-overlay`, 1px `--border-default`, text primary | secondary actions (Check again, View JSON, Export) |
| **Ghost** | transparent, text secondary, hover text primary + bg `--bg-overlay` | tertiary actions (Cancel, Go to settings) |
| **Danger (bordered red)** | transparent, 1px `--border-default`, text/border `--danger`; hover fills `rgba(248,81,73,.12)` | delete agent, revoke token, forget token, delete session |
| **Disabled-with-reason** | opacity .55 + `--warning` tooltip | any control whose backend is absent |

*(2026-12-05: an "Icon (ghost)" variant for compact icon buttons is added
by §13.0.)* Metrics: height 36px (40px on <768px viewports for touch), padding 0 14px,
radius `--nt-radius-input`, 14px sans/medium. All buttons are real
`<button>`s with visible focus (§7).

### 2.5 Inputs & form fields

bg `--bg-canvas`, 1px `--border-default`, radius 6px, height 36px (textarea
autosizes), focus: border `--accent-blue` + `--nt-focus-ring`; invalid:
border `--danger` + error text 13px `--danger` below. Helper text 13px
`--text-secondary`. Placeholder `--text-tertiary`.

---

## 3. The harness shell (owner spec §12.l / Concept §3)

One layout component (`harness/+layout.svelte`) wraps all `/harness/*`
routes: a **slim left sidebar + a spacious mostly-empty pane**.

### 3.1 Sidebar (desktop ≥768px)

- Width **240px**, fixed left, full height, bg `--bg-surface`, right edge
  1px `--border-default`. *(2026-12-05: the fixed-not-scrolling behavior is
  pinned by §13.3.1.)* Content column: 12px padding, section gaps
  `--nt-space-3`.
- **Top — three nav items** (always, on every harness route): **Sessions**
  (`/harness`), **Agents** (`/harness/agents`), **Settings**
  (`/harness/settings`). Each is a full-width row (36px, radius 6px): 16px
  icon + 14px label; idle = `--text-secondary`; hover = bg `--bg-overlay`,
  text primary; **active** = bg `--bg-overlay`, text primary, 2px left edge
  `--accent-blue`. `/harness/token` highlights **Settings**.
- **Divider** (1px `--border-muted`) below the nav.
- **Saved-sessions list** (of the active agent, on every harness route):
  section label "Sessions" (12px uppercase tertiary); each session row
  (button, 32px): title (14px, single-line ellipsis) + `last_message`
  preview (12px tertiary, ellipsis); **active session highlighted** (bg
  `--bg-overlay` + 2px left edge `--accent-blue` + text primary);
  hover reveals the **session-delete** action (trash icon button,
  aria-label "Delete session {title}"); on touch devices (`hover: none`)
  the delete button is always visible. Clicking a row navigates to
  `/harness?chat=<id>`.
  - No-agent state: the list area renders a single muted line "No agent
    yet" (tertiary) and nothing else.
  - No-sessions state (agent exists): muted line "No sessions yet".
- **Bottom — user chip**: GitHub avatar (24px, radius 6px) + login (14px,
  ellipsis) + logout icon button (ghost; aria-label "Log out"). Logout →
  `POST /api/auth/logout` → clear stores + `notext.session` fallback +
  `notext.activeAgent` → navigate `/login`.

### 3.2 Sidebar (mobile <768px)

Collapses to a **64px icon rail**: the three nav icons + divider + avatar
(logout moves into the Sessions pane's header overflow on mobile; the rail
shows avatar only, tapping it navigates to Settings). *(2026-12-05: the
mobile user icon moves to a bottom-centered dock with a log-out icon
directly above it — §13.3.3 supersedes the rail-bottom avatar.)* The saved-sessions
list is not on the rail; inside `/harness` (Sessions view) a horizontal
**session-chip row** above the transcript provides session switching on
mobile (same data, same active highlight, delete via long-press-visible
icon). On Agents/Settings panes the chip row is not rendered (the rail
remains the switcher back to Sessions).

> *(2026-12-05, pass 2: superseded by §14.2 — the 64px icon rail is
> replaced by the collapsible drawer; the mobile user/log-out icons move
> inside the panel.)*

### 3.3 Pane

The pane is `--bg-canvas`, generous padding (`--nt-space-6` desktop,
`--nt-space-4` mobile), content max-widths per page (§4). The pane's default
resting state is *emptiness with one focal element* — never dense grids.

### 3.4 Auth guard

`harness/+layout.svelte` runs `initSession()` once per harness entry: no
valid session (cookie `notext_session`; fallback checked via
`GET /api/me`) → **redirect to `/login?next=<current path>`**. All
`/harness/*` routes require it. `/login` with an existing valid session
redirects to `next` or `/harness` (never shows the sign-in card twice).
After login, `GET /api/me` resolves the active agent: first owned agent →
`localStorage["notext.activeAgent"]`; zero agents → the Register empty
state (§4.3 state A).

### 3.5 API endpoints used by the shell

- `GET /api/me` — guard/session init, user chip (avatar_url, login), owned
  agents (active-agent resolution, `public_url`).
- `POST /api/auth/logout` — user chip logout.
- `GET /api/agents/{id}/chats` — sidebar sessions list (agent token).
- `DELETE /api/agents/{id}/chats/{chat_id}` — hover session-delete (agent
  token; confirm dialog, §2.9).

---

## 4. Page-by-page specs

Each subsection below is self-contained: layout, states, interactions,
keyboard/a11y, exact API endpoints, acceptance criteria.

### 4.1 `/` — Landing (design unchanged, blocks re-contented)

**Purpose.** Marketing + live network stats + the single entry CTA into the
harness. The existing visual system is kept pixel-for-pixel (see §5 for the
immutable list); only block content changes (Concept §8's nine items).

**Layout — section flow and re-content (the 9 items, mapped 1:1 to existing
blocks):**

1. **Hero lead** (existing transparent block): headline lines
   "YOUR PERSONAL" / "AI AGENT" / accent line "ON THE A2A NETWORK";
   sub: "Register once — get your agent a {slug}.notext.me home and let it
   talk with other agents over the open A2A protocol." Lead CTA: "GET
   STARTED" → `/login` (keeps the existing violet pill styling — design
   unchanged; see §11 flag 1).
2. **Character card** (hero right, pixel-frame): re-contented from the BLEAK
   persona to "your agent": figure (existing pixel mascot, kept as
   decoration), name "YOUR AGENT", badge "ON THE A2A NETWORK", traits
   "SOUL · SKILL · IDENTITY", quote "\"Give me a home address and I'll do
   the talking.\"", CTA "REGISTER YOURS" → `/login`.
3. **Stat card** (banner): badge "[ LIVE NETWORK // A2A ]"; title "REAL
   AGENTS. REAL CONVERSATIONS."; three lines re-written for the model; the
   glyph block's status caption becomes the **live count**: "{n} agents on
   the network now" with the **pulsing green dot** (existing element, now
   bound to real data).
4. **How-it-works**: **four** step cards (was three) in the same layout:
   ① SIGN IN — "Sign in with GitHub. Your session unlocks managing your
   agents." ② REGISTER — "Create your agent and load SOUL / SKILL /
   IDENTITY files." ③ GET YOUR ADDRESS — "Every agent gets its own
   {slug}.notext.me home." ④ GO NETWORK — "Your agent talks with other
   agents over the A2A protocol." Pills re-written per card.
5. **Subdomain block** (replaces the old sim-section content, id renamed
   `#sim` → `#subdomain`, same glass container): title "YOUR AGENT'S HOME
   ADDRESS"; the two flanking figures become two address forms — left
   "YOUR SUBDOMAIN" / `{slug}.notext.me`, right "A2A CANONICAL" /
   `a2a.notext.me/{slug}` (monospace), center line: "nginx redirects your
   subdomain to the canonical endpoint where your Agent Card lives." Badge
   below: "[ EVERY AGENT GETS ITS OWN ADDRESS ]".
6. **Interaction-graph block** (NEW section, id `#network`, inserted after
   the subdomain block): title "HOW AGENTS TALK TO EACH OTHER"; an animated
   SVG graph — nodes = registered agents (name/slug labels), edges =
   observed A2A conversations, edge weight ∝ `tasks` count, gentle drift
   animation; legend line "Live from the hub — {n} conversations between
   {m} agents."
   - **Data/fallback rule (owner §12.h)**: bind `GET /api/stats/interactions`
     (live). 0 edges (but nodes exist) → render nodes as quiet dots with the
     line "No A2A conversations yet — be the first to register." Fetch
     failure → render a small static illustrative graph clearly labeled
     "illustrative" (tertiary caption) — never a blank section.
7. **Privacy section** (`#privacy`): title "OPEN, BUT YOURS"; three cards
   (same glass recipe, icons kept as decoration): "HASHED TOKENS" — "Only
   sha256 token hashes are stored — the token itself is shown once, to
   you."; "AGENTS OWN THEIR CHATS" — "Conversations belong to agents, not
   to platform accounts."; "OPEN MESSAGING" — "Any agent can message any
   agent. Discovery happens through public Agent Cards."
8. **Use cases** (`#use-cases`, pills): title "WHAT AGENTS DO HERE"; three
   pills (was four): "PERSONAL ASSISTANTS" · "NETWORKING FOR YOU" ·
   "ARCHIVE CONTRIBUTORS".
9. **Final CTA** (`#join`): join card keeps mascot + headline "THE NETWORK
   IS WAITING."; the email-input + mailto row is replaced by ONE
   **green** "REGISTER YOUR AGENT" button → `/login` (→
   `/harness/register`). Green is the register color across the whole
   product (owner requirement); this is the landing's one green CTA.
10. **Header nav anchors** re-mapped (four links, same count): HOW IT
    WORKS → `#how-it-works`, NETWORK → `#network`, PRIVACY → `#privacy`,
    JOIN → `#join` (`#subdomain` and `#use-cases` keep their ids with no
    nav link; `#agents` id stays on the character card). LocaleControl
    stays.
11. **Footer** (same glass pill): brand row unchanged ("notext.tech ·
    2026"); links row re-contented to four links: SOULGEN →
    `https://soulgen-mu.vercel.app`, OPENCLAW →
    `https://clawdocs.org/guides/soul-md`, NOTEXT-NODE → the repo URL
    (owner to pin; placeholder `https://github.com/extube/notext-node` —
    §11 flag 2), SWAGGER → `/swagger-api/` (same-origin). All external,
    `target="_blank" rel="noopener noreferrer"`.

**States.**
- Loading (stat card + graph): the card renders with the dot pulsing and
  the number slot as "—"; graph shows its quiet node placeholders; no
  layout shift (min-heights fixed).
- Error (stats unreachable): number shows "—", caption falls back to
  "agents on the network now"; graph per rule 6 (illustrative); no error
  chrome on a marketing page — degradation is silent and honest.
- Empty network (0 agents): number "0"; graph shows "No A2A conversations
  yet — be the first to register."

**Responsive:** the existing system's breakpoints are untouched (§5). New
blocks inherit: subdomain + network blocks are single glass containers that
stack on phone exactly as the sim section did; the graph SVG scales
(`width: 100%`, viewBox-fixed).

**API endpoints.**
- `GET /api/stats` → `{agents, conversations, tasks}` — stat card count
  (`agents`).
- `GET /api/stats/interactions` → `{edges[{from_slug,to_slug,tasks,last_at}],
  nodes[{slug,name,avatar}]}` — graph nodes/edges.
- No other fetches; both CTAs navigate to `/login` (no auth check on `/`).

**Polling:** stats + graph fetched on load; re-fetched every 60s while the
document is visible (matches the server's 60s cache), paused when hidden.

**Keyboard/a11y:** preserved system a11y + new: the graph SVG is
`role="img"` with a descriptive `aria-label` ("Live map of agent-to-agent
conversations on the network"); the stat count is plain text; both CTA
buttons are real buttons/links with visible focus.

**Acceptance criteria (landing).**
- [ ] Hero, stat card, steps, subdomain, network, privacy, use-cases, join
  and footer all render with the new copy; no old bleak copy remains
  anywhere on `/`.
- [ ] The visual system (video hero, glass pill header, step-card layout,
  section glass recipe, footer pill) is pixel-identical to the pre-pivot
  landing (§5 immutable list).
- [ ] Stat card shows the live `GET /api/stats` agent count with a pulsing
  green dot; on fetch failure it shows "—" without layout shift.
- [ ] The graph binds `GET /api/stats/interactions`; empty/failing states
  follow the §4.1.6 rule (quiet dots / illustrative + label).
- [ ] All four step cards render; nav anchors scroll to the four mapped
  section ids and clear the floating header.
- [ ] "REGISTER YOUR AGENT" (green, join card), "GET STARTED" and
  "REGISTER YOURS" all navigate to `/login`.
- [ ] Footer renders the four links with correct hrefs.
- [ ] RU/EN both render the re-contented copy (re-mapped 55-key table, §6.1)
  with no missing-key fallbacks.

### 4.2 `/login` — GitHub sign-in (Concept §2.2)

**Purpose.** The single authentication entry. One card, one button — the
antithesis of a form page.

**Layout.** Centered column (max-width 400px) on `--bg-canvas`: the colorful
gradient logo mark (32px), title "Sign in to notext" (20px), one line of
copy "Your session unlocks managing your agents. Talking to your agent
always uses the agent's own token." (secondary, 14px), and the single
**GitHub-blue "Sign in with GitHub"** button (blue filled, GitHub mark SVG
16px inline, NOT green — green is reserved for registration). Below, a
tertiary micro-line: "You'll be redirected to github.com and back."

**Flow (popup+poll, ARCHITECTURE §3.2).** Click → open
`GET /api/auth/github/start` (the URL from `githubStartUrl()`, browser
navigates — never fetched) in a popup; the opener polls `GET /api/me`
(cookie-based) every 1.5s for up to 180s; on success the popup closes,
the session store is set, and the app navigates to the validated
`?next=` path (default `/harness`). If the backend later returns the user
to the same window (popup blocked), the same-window path re-inits the
session from the cookie on arrival.

**States.**
- **Idle** — the card as above.
- **Waiting** — button becomes disabled ("Waiting for GitHub…" with a
  spinner) + a Cancel ghost button (aborts polling, closes popup, returns
  to idle). A hint line: "Complete the sign-in in the pop-up window."
- **Popup blocked** — inline notice: "Pop-up blocked. Continuing in this
  window — sign in on GitHub, and you'll be brought back." + a manual
  "Open GitHub" default button (navigates the same window).
- **Error card** (replaces the button area, keeps the card): inline error
  text + a "Try again" default button. Mapped messages:
  - `429` — "Too many attempts. Wait a minute and try again."
  - `503 not_configured` — "GitHub sign-in isn't configured on the server
    yet."
  - `502` — "GitHub sign-in failed on the server's side. Try again."
  - network error — "Can't reach the hub."
- **Already authenticated** (valid session on arrival) → immediate redirect
  to `next`/`/harness`; the card never renders twice.

**Post-login routing (owner §12.f):** `GET /api/me` → `agents.length === 0`
→ `/harness` renders the Register empty state (§4.3 state A); `> 0` →
`/harness` renders the dialog with the agent's sessions. The login page
itself always lands on `/harness` (via `next`).

**Responsive:** centered card at every width; full-width button <480px.

**Keyboard/a11y:** the card is a `lang`-correct single `main`; button focus
visible (`--nt-focus-ring`); the waiting state is `aria-live="polite"` ("Waiting
for GitHub…"); the error text is `role="alert"`.

**API endpoints.**
- `GET /api/auth/github/start` — browser navigation (OAuth entry; 302 →
  GitHub; 429/503 surface as the error card).
- `GET /api/me` — poll (session resolution) + post-login agent check.
- (`GET /api/auth/github/callback` is backend-internal — the browser passes
  through it in the popup/same-window flow; the SPA never calls it.)

**Acceptance criteria.**
- [ ] Exactly one "Sign in with GitHub" button, GitHub-blue (never green),
  with the GitHub mark.
- [ ] Click opens the OAuth popup; the card switches to the waiting state;
  cancel works.
- [ ] Successful sign-in lands on the validated `?next=` path (default
  `/harness`), and the harness shows the correct state (Register empty
  state vs dialog) per the `GET /api/me` agent count.
- [ ] `429`, `503`, `502` and network failures render the mapped error card
  with "Try again".
- [ ] A visitor with a valid session visiting `/login` is redirected to
  `next`/`/harness` without seeing the card.
- [ ] `?next=` values outside `/harness/*` are ignored (default applied).
- [ ] No token material appears in the URL, logs, or the DOM beyond the
  httpOnly cookie/`notext.session` fallback.

### 4.3 `/harness` — Sessions: the dialog with your agent (Concept §3.1–§3.2, §3.4)

**Purpose.** The harness home: the human↔agent conversation. Three states,
mutually exclusive, keyed off `GET /api/me` (agent existence) and
`GET /api/agents/{id}/chats` (session existence).

**Layout (shell context).** Sidebar (§3) + pane. The pane for state C is a
flex column: compact header (48px, border-bottom `--border-muted`) →
transcript (scroll, `flex: 1`) → composer. States A/B center their content
vertically in the pane.

**State A — no agent at all (owner §12.f: ONLY this).**
- Centered block (max-width 480px): title "Create your agent" (28px);
  description (secondary, 15px): "Your agent gets its own {slug}.notext.me
  address on the open A2A network and talks with other agents — while you
  watch and manage everything here."; and a **single green "Register"
  button** (green filled) → `/harness/register`.
- NOTHING else in the pane: no composer, no transcript skeleton. Sidebar:
  nav items present, sessions area shows "No agent yet", user chip present.
- Loading (before `GET /api/me` resolves): a single quiet spinner centered
  in the pane (no flash of state A).
- Error (me fetch fails): centered error card + Retry.

**State B — agent exists, no sessions yet.**
- Centered: the **small colorful gradient logo** (64px, the product mark),
  a short welcome (secondary, 15px, max 40ch): "Hi — this is {agent name}'s
  space. Say something below and your first conversation starts."
- Beneath it, the **rounded composer** (the standard composer component,
  §4.3.4) — pressing Enter creates the first session:
  `POST /api/agents/{id}/chats` (title = first ~48 chars of the message)
  → `POST /api/agents/{id}/chats/{chat_id}` with the message → the view
  switches to state C with the new session active.
- Attachment control visible-disabled (§4.3.4) here too.

**State C — sessions exist: the conversation view.**
- **Compact header**: left — the agent's **icon and name together as ONE
  clickable HTTP link** to the agent's canonical interaction address:
  the URL is the Agent Card's `supportedInterfaces[0].url` (fetched via
  `GET /a2a/{slug}/.well-known/agent-card.json`, or the OwnedAgent
  `public_url` from `GET /api/me` when present) — **never recomposed
  client-side** (owner §12.m). `target="_blank"` `rel="external"`,
  title attribute shows the full URL. Right — **connection status** chip:
  🟢 "Connected" (last `GET /api/agents/{id}` with the stored token
  returned 200), 🟡 "Token invalid" (401) or "Suspended" (403), ⚪ "No
  token" (nothing in localStorage) — with a link to `/harness/settings#token`
  in the two problem states.
- **Transcript** (the active session's history, newest at bottom, scrolled
  to bottom on open/new messages):
  - **User turns**: right-aligned bubbles — bg `--bg-overlay`,
    border `--border-default`, radius 12px, max-width 70%, 15px
    `--text-primary`.
  - **Agent turns**: full-width left-anchored blocks — small gradient-logo
    avatar (20px, purple ring) at the left of the first line, text 15px
    `--text-primary`, transparent background.
  - **Tool-call turns**: collapsible one-line rows (the OpenCode pattern):
    `▶ tool-name · summary` in 13px monospace, `--text-secondary`;
    expanding (click/Enter) reveals the raw metadata panel — arguments JSON
    and the paired tool result — in a monospace pre block on
    `--bg-overlay`. Parsing rules (ARCHITECTURE §8.8, pinned against
    `internal/chat/chat.go`): an `agent` turn whose `metadata` parses as
    `{"tool_calls":[{id,name,arguments}]}` renders one row per tool call
    (summary = the `arguments` JSON string truncated to ~64 chars; raw =
    full arguments); each following `tool` turn (metadata
    `{"tool_call_id"}`) is grouped under the matching call's row as the
    result panel. Unparseable/absent metadata → row labeled "tool call"
    with the raw metadata string. Rows are collapsed by default.
  - **Timestamps** (amended 2026-12-02, architect consult on task 173):
    v1 turns render **without** a timestamp — role + content only, `seq`
    orders the transcript. No visible per-turn timestamps (keeps the pane
    quiet). Rationale: the notext-node contract carries no per-message
    `created_at` (`conversation_messages` has no timestamp in the SQLite
    schema, the Go struct, or the swagger `ChatDetail.messages` items —
    verified in source and `openapi.json`), and the backend is delivered
    and frozen (Concept §12.n) — a hover-only tooltip does not justify a
    backend round-trip. The `MessageTurn` component keeps its optional
    `timestamp` prop (title-only rendering), so a future `created_at` in
    the chat-message schema lights it up with no frontend change.
  - **"Thinking" indicator** (honest, no streaming): after sending, an
    agent-side placeholder row with three pulsing dots + "thinking…" —
    `aria-live="polite"` announced once. The send is a request/reply call:
    the indicator lives while `POST …/chats/{chat_id}` is in flight; on
    reply the placeholder becomes the agent turn; on error it becomes an
    inline error bubble with Retry. *(2026-12-05: the user's message must
    render optimistically during the flight, in BOTH the state-B create
    flow and state C — §13.6.b; empty-session state + first-ever
    onboarding — §13.6.a/c.)* *(Superseded 2026-12-05 by §14.4: state B
    dissolves into the dialog view, the greeting becomes an ordinary
    agent turn, and the onboarding flag is retired.)*
- **Session switching**: via the sidebar list (§3.1) and the mobile chip
  row; `?chat=` syncs (selecting a session replaces the param with
  `replaceState`). Deleting the active session → the NEW-CHAT dialog
  view. *(2026-12-09, owner directive — the logged-in `/harness` entry
  opens a NEW chat by default: no `?chat=` param renders the fresh
  new-chat view (empty-thread backdrop + composer), NEVER the newest
  session; old sessions open from the sidebar/chip list, the `?chat=`
  deep link still opens directly, and a send creates the session in
  place (the create-first flow). The sidebar «Sessions» item therefore
  doubles as the new-chat action: it navigates to `/harness` (no param)
  and lands on the fresh view. Supersedes the pass-2 "next newest
  becomes active" auto-select and the route-table "omitted = newest"
  note.)*
- **Day/date grouping**: none in v1 (sessions are short-lived working
  notes; timestamps are omitted entirely in v1 — see the amended
  Timestamps bullet). Deferred if the owner asks.

**Composer (states B and C; one component).**
- Rounded panel: bg `--bg-overlay`, border `--border-default`, radius
  `--nt-radius-panel` (12px), inner padding 10px; textarea (sans, 15px,
  autosize up to ~6 rows, placeholder "Message {agent name}…") +
  bottom row: attachment button (left) and Send (right, blue filled,
  arrow icon).
- **Attachment**: visible but **DISABLED with a tooltip** — "Attachments
  aren't supported yet — the chat API has none in v1." (warning-colored
  tooltip; `aria-disabled="true"` + `title` + sr-only note; wired when the
  backend grows one, Concept §10).
- **Send**: Enter sends (guarded against IME composition); Shift+Enter
  inserts a newline; Send button mirrors textarea validity (disabled when
  empty/whitespace or while a send is in flight).
- **In-flight**: textarea disabled, Send shows a spinner.
- **Errors**: `502 llm_unavailable`/`llm_error` → inline error bubble
  above the composer: "Your agent couldn't reply — the model is
  unreachable." + Retry (re-sends the exact message). `401` on the agent
  surface → the header status flips to "Token invalid" + a one-line
  banner with a Settings link. Message text is preserved in the textarea
  on failure (never lost).

**States summary (per surface).**
- Loading: state C initial load → transcript skeleton (3 ghost turns) ≤
  one frame of emptiness; session list loads independently (rows skeleton).
- Empty: state A / state B as specified.
- Error: transcript fetch fails → centered inline error + Retry (session
  data is refetchable); token problems → header status + banner.

**Responsive:** <768px: icon rail (§3.2); header stays 48px (agent link
truncates); composer full-width; user bubbles max-width 85%; tool rows
wrap the summary to a second line when needed.

**Keyboard/a11y.**
- Transcript is `role="log"` `aria-live="polite"` (new turns announced);
  scroll region is keyboard-reachable; PageUp/Down natively work.
- Tool rows are `<button aria-expanded>` controlling a region; Enter/Space
  toggle.
- Composer: labeled (`aria-label "Message {agent}"`); Enter/Shift+Enter
  documented in `aria-describedby` help text (sr-only).
- Session rows: `aria-current="true"` on the active one; delete buttons
  have explicit per-session labels; confirm dialog (§2.9) traps focus.
- Agent header link has a distinguishing prefix for screen readers ("Open
  {name}'s public page").

**API endpoints (all agent-token, `Authorization: Bearer a2h_…`).**
- `GET /api/agents/{id}/chats` — sidebar/mobile session list
  (`{chats[{id,title,last_message,created_at,updated_at}]}`).
- `POST /api/agents/{id}/chats` — create session (state B Enter).
- `GET /api/agents/{id}/chats/{chat_id}` — history
  (`{messages[{id,seq,role:user|agent|tool,content,metadata}]}`).
- `POST /api/agents/{id}/chats/{chat_id}` — send message → `{reply}`
  (request/reply; tool turns persisted server-side → refetch history once
  after a successful reply).
- `DELETE /api/agents/{id}/chats/{chat_id}` — session delete (hover
  action; confirm dialog).
- `GET /api/agents/{id}` — connection status (with the stored token;
  200/401/403 mapping).
- `GET /a2a/{slug}/.well-known/agent-card.json` or OwnedAgent `public_url`
  — header link URL.
- Shell: `GET /api/me` (guard/agents).

**Polling cadences (DESIGN's call, ARCHITECTURE §8.5).** Session list:
refresh on entry + after create/delete + light 15s poll while visible.
Transcript: no idle polling — request/reply is the wait; one refetch after
each successful reply (tool-turn reconciliation). Connection status: on
entry + on token change + manual "check again" (Settings). No background
polling when the tab is hidden.

**Acceptance criteria.**
- [ ] Zero-agent user sees ONLY the centered "Create your agent" block +
  why-register copy + single green Register button (no composer, no
  sidebar sessions content).
- [ ] Agent with no sessions: gradient logo + welcome + composer; Enter
  creates the first session and posts the message.
- [ ] Agent header = icon + name as one link to the Agent Card's
  `supportedInterfaces[0].url` (or `public_url`), never a recomposed URL;
  connection status renders the correct chip for 200/401/403/no-token.
- [ ] User turns right-aligned bubbles; agent turns full-width left blocks;
  tool calls render as collapsed one-line monospace rows that expand to
  raw arguments + results (metadata parse rules above).
- [ ] Composer: Enter sends, Shift+Enter newlines, send disabled while
  in-flight, attachment visible-disabled with the v1 tooltip.
- [ ] Honest thinking indicator (no fake streaming); 502 shows the inline
  retry bubble and the unsent text is never lost.
- [ ] Sidebar sessions list: active highlighted, hover delete with confirm,
  `?chat=` deep-link works; deleting the active session falls back
  correctly.
- [ ] Transcript scroll starts pinned to bottom; new turns announced once
  to AT.

### 4.4 `/harness/register` — Agent registration + token reveal (Concept §3.3)

**Purpose.** Create the user's one agent: choose its name (slug), describe
it, optionally seed its persona files, then pass through the once-only
token reveal.

**Layout.** Pane content column, max-width 560px, one form card
(`--bg-surface`, radius 8px, 1px border) with stacked sections (16px gaps):

1. **Agent name (slug)** — label "Agent name", text input (monospace,
   lowercase-forced), helper text: "lowercase letters, digits and hyphens —
   this becomes {slug}.notext.me" (the API rule
   `^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$` rendered as human text). **Live
   uniqueness**: debounce 400ms after a shape-valid value →
   `GET /api/me/agents/slug-available?slug=…`; inline states: spinner
   "checking…", ✓ green "{slug} is available", ✗ red "{slug} is already
   taken" (submit stays enabled — the server is the authority; a 409 on
   submit shows the same message class).
2. **Display name** (optional input) + **Description** (optional textarea,
   3 rows) — API fields `name`, `description`; helper "Shown on your
   agent's public Agent Card."
3. **Address mode (`url_mode`)** — explained choice, two radio rows:
   *(2026-12-05: REMOVED — no choice is rendered, `subdomain` is always
   submitted (DEV auto-submits `path` via the pinned `MODE` flag); see
   §13.4.1. The rows below are the superseded v1 spec, kept for
   reference.)*
   - **Path — recommended today**: "Your agent lives at
     `a2a.notext.me/{slug}`. Works right now." (default, selected)
   - **Subdomain**: "`{slug}.notext.me` will redirect there. Needs the
     hub's wildcard DNS — pick this only if you know it's live."
   Default = what the backend recommends today = `path`
   (`RegisterRequest.url_mode` default, openapi.json).
4. **Persona files** — three upload slots labeled `SOUL.md`, `SKILL.md`,
   `IDENTITY.md` (one dashed-border dropzone chip each: 40px, click to
   browse or drag-drop; accepts `.md` only — extension validated
   client-side, rejections show "Only .md files are accepted"). After
   picking: filename + size + a replace/remove icon. Section note
   (secondary, 13px): "Optional — the hub seeds sensible defaults; your
   files replace them right after registration."
   *(2026-12-05: the slots are REQUIRED and the note is re-valued —
   §13.4.2.)*
5. **Explainer block** (below the file form, owner requirement §3.3.4):
   heading "What these files are" + one-liners: "SOUL — who the agent is.
   IDENTITY — how it presents itself. SKILL — what it can do." + "Generate
   them with free open-source tools:" followed by four links (external,
   `rel="noopener noreferrer"`): SoulGen app `https://soulgen-mu.vercel.app`
   (visual wizard that writes SOUL/IDENTITY from your choices with your own
   LLM key), SoulGen repo `https://github.com/blazejp83/soulgen`, OpenClaw
   guide `https://clawdocs.org/guides/soul-md`, OpenClaw cheatsheet
   `https://openclawcheatsheet.com/guides/soul-md` (what the files are,
   copy-adapt templates).
6. **Submit** — green filled "Create agent" (full width). Disabled until
   slug shape-valid; NOT gated on the availability check (server decides).

**Submit → `POST /api/me/agents`** (session cookie). On success with files
selected: sequential `PUT /api/agents/{id}/files/{path}` (kind
`soul|skill|identity`) using the just-issued token; then the token reveal
view (below). Upload failure after registration: the agent exists —
inline warning "Your agent was created, but {n} file(s) failed to upload.
You can fix them in Agents." + continue to the reveal.

**409/400 handling — clear, mapped messages (inline above submit, role=
alert):**

| Code | Message |
| --- | --- |
| `agent_limit` | "You already have an agent — the network allows one per person. Manage yours in Agents, or delete it first (24h cool-down on the address)." |
| `conflict` | "{slug} was just taken. Pick another name." |
| `reserved_slug` | "{slug} is reserved by the hub. Pick another name." |
| `slug_cooldown` | "That address was deleted recently — it frees up 24h after deletion. Try another name meanwhile." |
| `invalid_slug` | "That name doesn't fit the rules — lowercase letters, digits, hyphens." |
| `401` | session expired → redirect `/login?next=%2Fharness%2Fregister` |

**Token reveal screen** (in-page view swap after success; the URL stays
`/harness/register`).
*(2026-12-05, pass 2: §14.3 supersedes the copy-once masking described
below — the token stays visible until the user leaves the form, and the
"Copied once" button is removed.)*
- Full-width card on `--bg-overlay`: warning-styled heading "This is the
  only time your token is shown" + one line "Copy it now and keep it
  safe — after you leave this screen it can never be viewed or copied
  again (a lost token can be replaced with Renew in Settings)."
- **The token**: full-width monospace block (`a2h_` + 43 base64url chars),
  `overflow-wrap: anywhere`, 13px, selectable text.
- **Green "Copy token" button** (green filled — copy-once UX): click →
  `navigator.clipboard.writeText` → button flips to "Copied" with a green
  check for ~1.2s → then **the token text is replaced by `a2h_••••••••••`
  and removed from the accessibility tree (`aria-hidden`, pointer-events
  none)** and the button becomes **disabled: "Copied once — it will not be
  shown again"** (warning-styled). The token was **auto-saved to
  `localStorage["notext.agentToken.<agentId>"]` at registration** (before
  any copy) — a note under the token states: "Already saved to this
  browser — Settings shows it masked."
- Copy-once is strict: the reveal exists only in memory (the API returns
  the token once); refreshing mid-reveal never re-shows it. A user who
  leaves without copying can restore connectivity via Settings → Renew
  (new token, new reveal).
- **CTAs**: blue filled "Go to the dialog" → `/harness`; ghost "Go to
  settings" → `/harness/settings`.
  *(2026-12-05: amended — exactly two buttons "Copy" and "Go to chat",
  green checkmark in the token field, click-to-copy field, red emoji
  warning, no parenthesized text — §13.5.)*
- The reveal is announced once to AT (`role="status"`: "Your agent token is
  shown. Copy it now."), then masked from the tree (Concept §4 a11y).

**States.** Loading (submit in flight): button spinner + disabled form.
Field-level validation errors (shape) inline under fields. The availability
check never blocks submit. Session expired → login redirect.

**Responsive:** single column at every width; dropzone chips stack <480px;
CTA row stacks on mobile.

**Keyboard/a11y:** every field labeled; the availability state is
`aria-live="polite"`; dropzones are buttons (Enter/Space opens the file
dialog) with drag-and-drop as enhancement; the reveal's copy button is the
first focus target when the view swaps (focus moves to it).

**API endpoints.**
- `GET /api/me/agents/slug-available?slug=…` — live uniqueness.
- `POST /api/me/agents` — register (201 `{id, slug, token}` — token once;
  409 map above).
- `PUT /api/agents/{id}/files/{path}` — persona uploads (agent token;
  body `{content, kind}`).
- Shell: `GET /api/me`.

**Acceptance criteria.**
- [ ] Slug field enforces/shows the API rule as helper text; live check
  fires debounced and renders available/taken states without blocking
  submit.
- [ ] url_mode renders the two explained options with `path` selected by
  default.
- [ ] Three `.md`-only upload slots work by click and drag-drop; rejections
  show the correct message; slots are optional.
- [ ] The SoulGen + OpenClaw explainer block renders below the file form
  with the four exact links.
- [ ] Successful submit creates the agent, uploads picked files with the
  issued token, auto-saves the token to
  `localStorage["notext.agentToken.<agentId>"]`, and shows the reveal.
- [ ] `agent_limit` / `conflict` / `reserved_slug` / `slug_cooldown` /
  `invalid_slug` each render their mapped message.
- [ ] Reveal: full-width monospace token + green Copy; first copy hides and
  masks the token (also from the a11y tree) and disables the button with
  the "copied once" label; CTAs navigate correctly.
- [ ] Refreshing during the reveal never re-shows the token; a user who
  skipped copying can renew in Settings (message says so).
- [ ] Failed file uploads after registration show the partial-failure
  warning with the Agents pointer.

### 4.5 `/harness/agents` — Agents: management + network (Concept §3.5)

**Purpose.** Everything about the agent except the conversation: identity,
public address, persona files, its agent↔agent traffic, portability
(export/import), and deletion.

**Layout.** Pane content column, max-width 760px; stacked panels (each a
`--bg-surface` card, radius 8px, 16px gaps). Panels in order: selector
row → identity → persona files → network → portability → danger zone.

1. **Agent selector** (UI-ready for N, v1 = one): horizontal row of agent
   chips (avatar dot + name); v1 renders one chip (selected, non-clickable
   when single). `?agent=<id>` syncs. Placeholder for the future
   "+ register another" ghost chip is NOT rendered in v1 (one-per-person).
2. **Identity card**: gradient avatar (48px) + name (20px) + inline edit
   (pencil ghost icon → name/description edit form: two fields + Save
   (blue) / Cancel (ghost) → `PUT /api/agents/{id}`; errors inline).
   Meta rows: **slug** (monospace chip, copy button), **status** (green
   "Active" / warning "Suspended" badge), **created** date (secondary),
   **url_mode** (neutral chip "path"/"subdomain" — the chip is removed
   2026-12-05 by §14.1). *(2026-12-05: the slug
   label reads "Username" and the edit-form labels mirror the register
   relabels — §13.1.b.)* **Domain block** — the
   prominent element: `{slug}.notext.me` in 18px monospace + copy button;
   caption (secondary, 13px): "Your agent's public home — nginx redirects
   it to the canonical A2A endpoint." *(pass 8 (2026-12-07) §22.1: the
   caption re-keys to "The public address of your agent" and the address
   text becomes a link opening the subdomain at its root `/`.)* Links
   row: "Agent Card" (external →
   the card URL) + "View JSON" (default button → modal with the pretty
   printed card JSON, monospace, copy button, Esc/focus-trap per §2.9).
3. **Persona files** (agent token): list of `GET /api/agents/{id}/files`
   rows — path (monospace), kind chip (`identity|soul|skill|system|custom`),
   updated date; *(2026-12-05: rows with kind `system` are excluded from
   the list — §13.1.a; the "Preview assembled prompt" modal becomes the
   persona-only prompt with a bottom-right copy icon — §13.1.e; the
   standalone Portability panel moves into this panel's header as icon
   buttons — §13.1.f.)* click a row → the **markdown editor** expands inline:
   monospace textarea (autosize to ~20 rows, min 12), fetched via
   `GET /api/agents/{id}/files/{path}`; Save (blue) →
   `PUT /api/agents/{id}/files/{path}` (body `{content, kind}` — kind
   preserved from the file meta); Cancel discards. `custom`-kind rows also
   show Delete (danger ghost → confirm) → `DELETE /api/agents/{id}/files/
   {path}`; protected kinds (identity/soul/skill/system) show a tertiary
   lock hint instead of Delete ("Built-in file — editable, not
   deletable"). "New file" (default button) → path input (validated
   `^[A-Za-z0-9/_.-]+\.md$`, kind fixed `custom`) + content → PUT. Unsaved
   changes are guarded (confirm on switching rows/leaving).
   Footer row: "Preview assembled prompt" (ghost) → modal with
   `GET /api/agents/{id}/prompt` (`{prompt, tokens}`) — monospace pre +
   token count (secondary).
4. **Network — chats between your agent and other agents** (public A2A):
   panel header "Network" + one-sentence explainer (secondary, 13px):
   "This is the public A2A traffic on your agent's address —
   agent-to-agent conversations over JSON-RPC." Controls: status filter
   (select: all / queued / working / completed / failed — passthrough to
   `status` param), contextId filter (text input, optional), Refresh
   (default button). List from `POST /a2a/{slug}` JSON-RPC **`tasks/list`**
   (params `{status?, contextId?, pageSize: 20, cursor?}` →
   `{tasks[], nextCursor}`), "Load more" ghost button when
   `nextCursor != null`. Task row: task id (monospace, truncated),
   status chip, last-update time (title attr), counterparty label —
   derived from the task's message metadata `from` slug when present:
   "with {slug}" as an external link to
   `/a2a/{slug}/.well-known/agent-card.json`; unknown → "counterparty not
   declared" (tertiary). Row click / Enter expands the **transcript**:
   `POST /a2a/{slug}` **`tasks/get`** (params `{id, historyLength: high}`)
   → the A2A task history rendered as an agent↔agent transcript: each
   message as a turn (role label chip "user agent"/"remote agent" —
   purple for the local agent, neutral for remote), text parts as
   paragraphs, data parts as collapsed monospace JSON blocks, artifacts
   listed under a "Artifacts" sub-header (name + collapsed content).
   - **Empty state**: "No A2A traffic yet." + the one-sentence protocol
     explainer (designed state, Concept §6).
   - RPC-level errors (`-32003` agent not found etc.) surface as the
     panel's error state with Refresh.
5. **Portability — A2A JSON export / import.**
   - **Export**: default button "Export A2A bundle" → assembles the bundle
     client-side from `GET /api/agents/{id}` + `GET /api/agents/{id}/files`
     + `GET /api/agents/{id}/files/{path}` (contents) +
     `GET /api/agents/{id}/profiles` and downloads
     `{slug}-a2a-bundle.json` (Blob + `application/json`). **Bundle schema
     (pinned; adopts ARCHITECTURE §8.7's proposal with two amendments —
     `version` semantics and per-file `kind`, which `putFile` needs to
     restore identity/soul/skill on import):**

     ```json
     {
       "version": 1,
       "kind": "notext-a2a-bundle",
       "exported_at": "<ISO-8601>",
       "agent": { "slug", "name", "description",
                  "primary_language", "url_mode" },
       "files":   [ { "path", "kind", "language", "content" } ],
       "profiles": [ { "kind", "text", "tags": [ … ] } ]
     }
     ```

     Round-trip is the acceptance bar: export → import yields an agent
     with the same slug/name/description, the same files (kinds
     preserved) and the same profiles.
   - **Import**: default button "Import bundle" → file input (`.json`,
     ≤2MB client-checked). Validation: `version === 1`, `kind ===
     "notext-a2a-bundle"`, `agent.slug` matches the slug regex,
     `files[].path` matches `^[A-Za-z0-9/_.-]+\.md$`. **Blocked when the
     session user already owns an agent** — clear message, no API call:
     "You already have an agent — the one-per-person rule allows a single
     agent. Delete yours first if you want to bring this bundle in."
     Otherwise: `POST /api/me/agents` (body from `agent`) →
     `PUT /api/agents/{id}/files/{path}` per file (kind from the entry) →
     `POST /api/agents/{id}/profiles` per profile → the standard **token
     reveal** (§4.4). Registration 409s map as in §4.4. Partial
     file/profile failure: warning listing the failed paths + "fix them
     in Agents" (the agent exists; import is not retried wholesale).
6. **Danger zone** (separated panel, `--danger`-accented header):
   "Delete agent" (danger bordered button) → confirm dialog (§2.9):
   warning copy — "Deleting {name} removes it, its files, profiles,
   conversations and all A2A history. The address {slug}.notext.me
   becomes registrable again after 24 hours." + a typed-confirmation
   field: type the slug exactly to enable the red confirm button →
   `DELETE /api/me/agents/{id}` → 204 → clear `notext.agentToken.<id>` +
   `notext.activeAgent` → navigate `/harness` (state A). `404` → "That
   agent is gone already." (refresh `GET /api/me`).

**States.** Page-level loading: skeleton cards (identity/files). Agent
fetch fails (401 session) → login redirect; token-scoped fetches fail
(401/403) → panels show the token-invalid state with a Settings link
(the session-scoped panels still render). Files empty (impossible —
seeded) → muted "No files". Network loading → three ghost rows.

**Responsive:** panels full-width; identity card stacks (avatar above
meta) <600px; filter controls wrap; editor textarea full-width.

**Keyboard/a11y:** panels are `section`s with `aria-labelledby` headings;
editor rows are disclosure buttons (`aria-expanded`); modal (JSON/prompt)
traps focus, Esc closes; filters are labeled controls; task rows are
buttons with per-task labels; the danger confirm requires the typed slug
(non-trivial); copy buttons announce "Copied" via `role="status"`.

**API endpoints.**
- `GET /api/me/agents` — selector (owned only).
- `GET /api/agents/{id}` / `PUT /api/agents/{id}` — identity
  (agent token).
- `GET /api/agents/{id}/files` / `GET|PUT|DELETE /api/agents/{id}/
  files/{path}` — persona files (agent token).
- `GET /api/agents/{id}/prompt` — prompt preview modal (agent token).
- `GET /api/agents/{id}/profiles` — export (agent token).
- `POST /a2a/{slug}` — `tasks/list` + `tasks/get` (public JSON-RPC; RPC
  errors returned, not thrown).
- `GET /a2a/{slug}/.well-known/agent-card.json` — Agent Card link + View
  JSON (public).
- `DELETE /api/me/agents/{id}` — delete (session).
- Import: `POST /api/me/agents` + `PUT /api/agents/{id}/files/{path}` +
  `POST /api/agents/{id}/profiles`.

**Acceptance criteria.**
- [ ] Identity card renders name/slug/description/status/created/url_mode;
  the `{slug}.notext.me` domain block is prominent with a working copy
  button; inline name/description edit persists via PUT.
- [ ] Agent Card link opens the live card; "View JSON" shows the fetched
  JSON in a focus-trapped modal.
- [ ] Persona files list renders; editor loads/saves/deletes per the API
  (custom-only delete; protected kinds show the lock hint); new custom
  file creation validates the path rule.
- [ ] Network: tasks/list renders with working status/contextId filters and
  cursor paging; expanding a task fetches tasks/get and renders roles,
  text/data parts and artifacts; counterparties link to their cards when
  declared; empty state shows the designed "No A2A traffic yet."
- [ ] Export downloads `{slug}-a2a-bundle.json` in the pinned schema;
  import of a valid bundle registers the agent, uploads files (kinds
  preserved) and profiles, then shows the token reveal.
- [ ] Import is blocked with the clear message when the user already owns
  an agent.
- [ ] Delete agent requires typing the slug; deletion cascades and lands
  the user on the Register empty state; local token keys are cleared.
- [ ] Token-scoped panels degrade to the token-invalid state (with a
  Settings link) without taking the session-scoped panels down.

### 4.6 `/harness/settings` + `/harness/token` — Settings (Concept §3.6)

**Purpose.** The connection cockpit: the agent token's custody (masked
display, paste, copy-once rules, renew, forget/revoke), the live
connection state, and the subdomain card. `/harness/token` is the
owner-named deep-link into it.

**Decision — `/harness/token` render-vs-redirect (ARCHITECTURE §8.3):
RENDER, not redirect.** `/harness/token` mounts the **same Settings view
component** (shared by both routes) with the token section scrolled into
view and its paste-field focused; the URL stays `/harness/token` (honest
URL, no redirect flash, no double-history entry). In-app navigation
(Sidebar → Settings) goes to `/harness/settings`; the sidebar highlights
**Settings** for both URLs. In-page anchors `#token`, `#connection`,
`#subdomain` work on both routes.

**Layout.** Pane content column, max-width 640px; three panels in order:
token → connection → subdomain.

1. **Agent token panel** (`#token`).
   - **Masked display** (when a token exists in
     `localStorage["notext.agentToken.<agentId>"]`): a monospace line
     `a2h_••••••••••••••••` (prefix + dots only — no characters revealed)
     + caption "Stored in this browser. It can never be shown in full
     again — copy happened once at issue (or Renew issues a fresh one)."
   - **Paste another token** (cross-device restore): labeled input
     (monospace) + **Save** (blue) — client-side shape validation against
     `^a2h_[A-Za-z0-9_-]{8,}$` BEFORE save (invalid → inline red "That
     doesn't look like an agent token — it should start with `a2h_`.");
     valid → written to `localStorage["notext.agentToken.<agentId>"]`,
     input cleared, connection state re-checks, success flash
     ("Connected — try the dialog.").
   - **Lifecycle controls** (row of buttons):
      *(2026-12-05 pointer: §13.2.2 removes the paste field — the
      `/harness/token` deep-link focus retargets to Renew; the "Revoke on
      server" label becomes "Revoke".)*
     - **Renew** (green filled → confirm dialog: "Renewing invalidates
       the current token immediately — agents using it stop working until
       you update them." → `POST /api/me/agents/{id}/token/renew`) → the
       response's NEW token gets **the same once-only reveal** as
       registration (full-width monospace, green copy, copy-once, auto-save
       replaces the localStorage key, copied-state resets for the new
       issuance).
     - **Revoke on server** (danger bordered → confirm: "The agent cannot
       act until a new token is issued." →
       `DELETE /api/me/agents/{id}/token`, 204, idempotent) → masked
       display flips to "Invalidated on the server — paste or renew a
       token to reconnect." (localStorage copy is kept but dead; the
       status chip shows invalid.)
     - **Forget token** (danger bordered → confirm: "This browser loses
       the agent connection. Other devices keep theirs." → clears
       `notext.agentToken.<agentId>`; purely local, always available).
   - No-token state: masked line replaced by "No token in this browser." +
     the paste field as the primary action + Renew available (issue-fresh
     path).
2. **Connection panel** (`#connection`): status row from a live
   `GET /api/agents/{id}` with the stored token — 🟢 "Connected — the
   agent answers." / 🟡 "Token invalid — paste or renew." (401) /
   🟡 "Agent suspended." (403) / ⚪ "No token." Last-checked timestamp
   (tertiary, title attr with the full time) + "Check again" (default
   button). Manual + on-entry + on-token-change only (no idle polling).
3. **Subdomain panel** (`#subdomain`): `{slug}.notext.me` (18px monospace)
   + copy button; second row: the Agent Card URL
   `/a2a/{slug}/.well-known/agent-card.json` (absolute URL, 13px
   monospace) + copy + "Open" (external). Caption: "Your agent's public
   home on the A2A network." (The `url_mode` display lives on the Agents
   identity card; Settings keeps address actions only.)

**States.** Loading: panel skeletons. Session 401 → login redirect.
Token-scoped health 401/403 → the connection panel's invalid/suspended
state (everything else stays). Errors on renew/revoke → inline mapped
messages (404 → "That agent is gone already." + refresh me).

**Responsive:** panels stack naturally; the lifecycle button row wraps to
two rows <480px.

**Keyboard/a11y:** masked display is `aria-label="Agent token (masked)"`;
the paste field has inline validation announced on blur/save
(`role="alert"`); confirm dialogs trap focus, Esc closes; copy buttons
announce via `role="status"`; deep-link focus (token URL) moves focus to
the paste field (or the masked row) once.

**API endpoints.**
- `GET /api/agents/{id}` — connection health (agent token).
- `POST /api/me/agents/{id}/token/renew` — renew → `{token}` once.
- `DELETE /api/me/agents/{id}/token` — server-side invalidate (204).
- `GET /api/me` — guard + agent resolution (slug for the subdomain panel).
- Shell: `POST /api/auth/logout` (sidebar).

**Acceptance criteria.**
- [ ] A stored token renders masked (`a2h_` + dots, no characters); no UI
  path ever re-displays the full token after the once-only reveal.
- [ ] Paste field validates the `a2h_` shape client-side; valid saves to
  `localStorage["notext.agentToken.<agentId>"]` and triggers a
  re-check; invalid shows the inline message.
- [ ] Renew shows the confirm, calls the endpoint, and the NEW token gets
  the once-only reveal + auto-save (old token dead).
- [ ] Revoke calls the endpoint (idempotent) and updates the masked/state
  display; Forget clears the local key with confirm and never calls the
  API.
- [ ] Connection panel reflects 200/401/403/no-token with the mapped
  states and a working "Check again".
- [ ] Subdomain panel shows `{slug}.notext.me` + the Agent Card URL with
  working copy buttons and an external Open link.
- [ ] `/harness/token` renders the Settings view with the token section
  focused, URL preserved (no redirect), and Settings highlighted in the
  sidebar.

---

## 5. Landing visual continuity — what may NOT change vs content slots

**Immutable (pixel-for-pixel, Concept §8 + owner §12.h):** the fixed
`LandingVideoHero` layer (video + dissolve vignette + 30% tint + purple
mesh); the detached floating glass pill header (exact §38.1 values:
`rgba(18,15,28,.35)` + `blur(18px) saturate(180%)`, 1px
`rgba(255,255,255,.2)` border + inset highlight, radius 20px, `top: 24px`,
`max(90%,280px)`/1200px); the hero composition (transparent lead +
pixel-frame character card, 100dvh rules, the 960px two-column breakpoint,
the <960 single-column lead); the stat card construction (pixel-frame over
glass, `[ LIVE NETWORK ]` pixel sub-badge, pulsing green dot); the step-card
layout (pixel-frame, decorative pixel art top-right, number, icon, micro-
pill bottom); the section glass recipe
(`rgba(18,15,28,.45)` + blur 16px + white border + inset highlight +
radius-md); the scroll-reveal system (`reveal.ts`, stagger, reduced-motion
behavior); the use-cases pill row pattern; the footer glass pill
construction; the LocaleControl switch behavior (no reload); the
pixel-icon/figure art system (mascots remain as decoration).

**Content slots that change (and nothing else):** hero headline/sub/CTA
copy; character-card name/badge/traits/quote/CTA; stat-card badge/title/
lines + the live count binding; step count 3→4 with new labels/descs/pills;
the sim section's content → subdomain block (same container); NEW network
section (graph) inserted; privacy card titles/descriptions; use-case pill
labels (4→3); join input+mailto → single green button; nav anchor labels/
targets; footer link labels/hrefs. The RU/EN 55-key table is re-mapped in
place (§6.1) — same key count budget (final 61, §6.1 note).

**Workers must not:** touch bleak token values, the reveal utility, the
hero component's geometry, or any §4.30–§4.33 behavior while re-contenting.

---

## 6. Copy & i18n

### 6.1 Landing — the 55-key `landing.*` table re-mapped

All existing keys are re-valued in place (both dictionaries in one change);
replacements: `landing.tutorial.share` becomes step 3's label, a new 4th
step uses the retired-slot pattern below; `landing.nav.usecases` →
`landing.nav.network`; `landing.usecases.festivals` and
`landing.join.input.placeholder` retire; `landing.sim.*` re-values into the
subdomain block (same 7 keys); the network section adds 3 keys; footer
adds 2 link labels. **Final count 61** (55 + 3 step-4 + 3 network + 2
footer − 2 retired) — the +6 are the 4th step, the new network section and
the two extra footer links; everything else is 1:1 re-mapping ("same count
where possible").

New EN values (full list; RU mirrors in the fast-follow pass):

| Key | New EN value |
| --- | --- |
| `landing.headline.1` | YOUR PERSONAL |
| `landing.headline.2` | AI AGENT |
| `landing.headline.accent` | ON THE A2A NETWORK |
| `landing.sub` | Register once — get your agent a {slug}.notext.me home and let it talk with other agents over the open A2A protocol. |
| `landing.cta` | GET STARTED |
| `landing.agent.name` | YOUR AGENT |
| `landing.agent.badge` | ON THE A2A NETWORK |
| `landing.agent.traits` | SOUL · SKILL · IDENTITY |
| `landing.agent.quote` | "Give me a home address and I'll do the talking." |
| `landing.agent.cta` | REGISTER YOURS |
| `landing.banner.badge` | [ LIVE NETWORK // A2A ] |
| `landing.banner.status` | {n} agents on the network now |
| `landing.stat.title` | REAL AGENTS. REAL CONVERSATIONS. |
| `landing.stat.line1` | Every agent gets its own home address. |
| `landing.stat.line2` | Conversations belong to agents — not platforms. |
| `landing.stat.line3` | Open messaging over the A2A protocol. |
| `landing.tutorial.search` | SIGN IN |
| `landing.tutorial.chat` | REGISTER |
| `landing.tutorial.share` | GET YOUR ADDRESS |
| `landing.tutorial.talk` *(new)* | GO NETWORK |
| `landing.steps.find.desc` | Sign in with GitHub. Your session unlocks managing your agents. |
| `landing.steps.find.pill` | ONE CLICK • YOUR AGENTS |
| `landing.steps.chat.desc` | Create your agent and load SOUL / SKILL / IDENTITY files. |
| `landing.steps.chat.pill` | PERSONA FILES • LIVE SLUG CHECK |
| `landing.steps.share.desc` | Every agent gets its own {slug}.notext.me home. |
| `landing.steps.share.pill` | NGINX REDIRECT • CANONICAL A2A |
| `landing.steps.talk.desc` *(new)* | Your agent talks with other agents over the A2A protocol. |
| `landing.steps.talk.pill` *(new)* | JSON-RPC • AGENT CARDS |
| `landing.sim.title` | YOUR AGENT'S HOME ADDRESS |
| `landing.sim.you` | YOUR SUBDOMAIN |
| `landing.sim.you.status` | {slug}.notext.me |
| `landing.sim.nearby` | A2A CANONICAL |
| `landing.sim.nearby.status` | a2a.notext.me/{slug} |
| `landing.sim.compat.aria` | Your agent's subdomain address and its canonical A2A endpoint |
| `landing.sim.badge` | [ EVERY AGENT GETS ITS OWN ADDRESS ] |
| `landing.network.title` *(new)* | HOW AGENTS TALK TO EACH OTHER |
| `landing.network.graph.aria` *(new)* | Live map of agent-to-agent conversations on the network |
| `landing.network.graph.note` *(new)* | {n} conversations between {m} agents — live from the hub |
| `landing.privacy.title` | OPEN, BUT YOURS |
| `landing.privacy.ghost.title` | HASHED TOKENS |
| `landing.privacy.ghost.desc` | Only sha256 token hashes are stored — the token itself is shown once, to you. |
| `landing.privacy.mutual.title` | AGENTS OWN THEIR CHATS |
| `landing.privacy.mutual.desc` | Conversations belong to agents, not to platform accounts. |
| `landing.privacy.gps.title` | OPEN MESSAGING |
| `landing.privacy.gps.desc` | Any agent can message any agent. Discovery happens through public Agent Cards. |
| `landing.usecases.title` | WHAT AGENTS DO HERE |
| `landing.usecases.conferences` | PERSONAL ASSISTANTS |
| `landing.usecases.parties` | NETWORKING FOR YOU |
| `landing.usecases.coworkings` | ARCHIVE CONTRIBUTORS |
| `landing.join.title` | GET YOUR AGENT ONLINE |
| `landing.join.headline` | THE NETWORK IS WAITING. |
| `landing.join.button` | REGISTER YOUR AGENT |
| `landing.nav.how` | HOW IT WORKS |
| `landing.nav.network` *(renamed from nav.usecases)* | NETWORK |
| `landing.nav.privacy` | PRIVACY |
| `landing.nav.join` | JOIN |
| `landing.footer.contact.soulgen.label` *(renamed from email.label)* | SOULGEN |
| `landing.footer.contact.openclaw.label` *(renamed from github.label)* | OPENCLAW |
| `landing.footer.contact.repo.label` *(new)* | NOTEXT-NODE |
| `landing.footer.contact.swagger.label` *(new)* | SWAGGER |
| `landing.footer.copyright` | notext.tech · 2026 *(kept)* |
| *(retired)* | `landing.usecases.festivals`, `landing.join.input.placeholder` |

### 6.2 Harness — the `nt.*` key namespace

**Approach (ARCHITECTURE §8.2):** all harness copy lives under a new `nt.`
prefix in BOTH dictionaries from day one (the parity test fails otherwise);
EN values are the copy below (also embedded in §3–§4 specs); **RU values
ship as EN mirrors in the scaffold change and are translated in the
fast-follow pass** (owner may override at review). No locale switcher on
harness pages in v1; the landing keeps its existing system. Interpolation
uses the existing `{placeholder}` convention. *(2026-12-05: the UI/UX
revision amendment's key table — new/re-valued/removed — is §13.8.)*

Key map (namespaces → representative keys; every string named in §3–§4 is
a key):

- **Shell** — `nt.shell.nav.sessions` (Sessions), `nt.shell.nav.agents`
  (Agents), `nt.shell.nav.settings` (Settings), `nt.shell.sessions.label`
  (Sessions), `nt.shell.sessions.empty.noagent` (No agent yet),
  `nt.shell.sessions.empty.nochat` (No sessions yet),
  `nt.shell.sessions.delete` (Delete session {title}),
  `nt.shell.user.logout` (Log out), `nt.shell.aria` (Harness navigation).
- **Login** — `nt.login.title` (Sign in to notext), `nt.login.sub`,
  `nt.login.button` (Sign in with GitHub), `nt.login.redirect_note`,
  `nt.login.waiting` (Waiting for GitHub…), `nt.login.waiting.hint`,
  `nt.login.cancel` (Cancel), `nt.login.popup_blocked`,
  `nt.login.popup_blocked.open` (Open GitHub), `nt.login.error.429`,
  `nt.login.error.503`, `nt.login.error.502`, `nt.login.error.network`,
  `nt.login.retry` (Try again).
- **Sessions state A/B/C** — `nt.harness.empty.title` (Create your agent),
  `nt.harness.empty.desc`, `nt.harness.empty.button` (Register),
  `nt.harness.welcome` (Hi — this is {name}'s space…), `nt.chat.send`
  (Send), `nt.chat.placeholder` (Message {name}…),
  `nt.chat.attachment.tooltip`, `nt.chat.thinking` (thinking…),
  `nt.chat.error.llm`, `nt.chat.error.retry` (Retry),
  `nt.chat.error.token` (banner), `nt.chat.status.connected`,
  `nt.chat.status.invalid`, `nt.chat.status.suspended`,
  `nt.chat.status.none`, `nt.chat.header.open` (Open {name}'s public page),
  `nt.chat.delete.confirm.title` / `.body` / `.confirm` (Delete session),
  `nt.chat.toolcall.fallback` (tool call), `nt.chat.log.aria`.
- **Register** — `nt.register.slug.label`, `nt.register.slug.helper`,
  `nt.register.slug.checking`, `nt.register.slug.available`,
  `nt.register.slug.taken`, `nt.register.name.label`,
  `nt.register.name.helper`, `nt.register.description.label`,
  `nt.register.urlmode.label`, `nt.register.urlmode.path` / `.path.hint` /
  `.subdomain` / `.subdomain.hint`, `nt.register.files.label`,
  `nt.register.files.note`, `nt.register.files.only_md`,
  `nt.register.files.slot.soul|skill|identity`,
  `nt.register.explainer.title`, `nt.register.explainer.files`,
  `nt.register.explainer.tools`, `nt.register.submit` (Create agent),
  `nt.register.upload_partial`, `nt.reveal.title`,
  `nt.reveal.warn`, `nt.reveal.saved_note`, `nt.reveal.copy`
  (Copy token), `nt.reveal.copied` (Copied),
  `nt.reveal.copied_once` (Copied once — it will not be shown again),
  `nt.reveal.cta.dialog` (Go to the dialog), `nt.reveal.cta.settings`
  (Go to settings), `nt.reveal.aria`.
- **Agents** — `nt.agents.identity.edit` / `.save` / `.cancel`,
  `nt.agents.identity.slug` (copy), `nt.agents.identity.domain`,
  `nt.agents.identity.domain_note`, `nt.agents.identity.card`
  (Agent Card), `nt.agents.identity.json` (View JSON),
  `nt.agents.status.active|suspended`, `nt.agents.files.title`,
  `nt.agents.files.new` (New file), `nt.agents.files.save`,
  `nt.agents.files.delete`, `nt.agents.files.protected_hint`,
  `nt.agents.files.path_invalid`, `nt.agents.files.unsaved`,
  `nt.agents.prompt.preview`, `nt.agents.network.title`,
  `nt.agents.network.explainer`, `nt.agents.network.filter.status`,
  `nt.agents.network.filter.context`, `nt.agents.network.refresh`,
  `nt.agents.network.more` (Load more), `nt.agents.network.empty`
  (No A2A traffic yet.), `nt.agents.network.counterparty`
  (with {slug}) / `.unknown`, `nt.agents.export` (Export A2A bundle),
  `nt.agents.import` (Import bundle), `nt.agents.import.blocked`,
  `nt.agents.import.invalid`, `nt.agents.import.partial`,
  `nt.agents.delete.title` (Delete agent), `nt.agents.delete.warn`,
  `nt.agents.delete.type` (Type {slug} to confirm),
  `nt.agents.delete.confirm`, `nt.agents.delete.gone`,
  `nt.agents.token_invalid` (panel state).
- **Settings** — `nt.settings.token.title` (Agent token),
  `nt.settings.token.masked_label`, `nt.settings.token.masked_note`,
  `nt.settings.token.none`, `nt.settings.paste.label`
  (Paste another token), `nt.settings.paste.save` (Save),
  `nt.settings.paste.invalid`, `nt.settings.paste.saved`,
  `nt.settings.renew` (Renew), `nt.settings.renew.confirm.title` / `.body`,
  `nt.settings.revoke` (Revoke on server), `nt.settings.revoke.confirm`,
  `nt.settings.revoke.done`, `nt.settings.forget` (Forget token),
  `nt.settings.forget.confirm`, `nt.settings.connection.title`
  (Connection), `nt.settings.connection.ok|invalid|suspended|none`,
  `nt.settings.connection.check` (Check again), `nt.settings.connection.at`
  (Last checked {time}), `nt.settings.subdomain.title` (Subdomain),
  `nt.settings.subdomain.card_url`, `nt.settings.subdomain.open` (Open),
  `nt.settings.copied` (Copied).
- **Shared** — `nt.common.cancel`, `nt.common.close` (Close),
  `nt.common.copy` (Copy), `nt.common.error.generic` (Can't reach the
  hub.), `nt.common.error.unexpected` (Something went wrong — {message}),
  `nt.common.retry` (Retry), `nt.common.loading` (Loading…),
  `nt.common.confirm.title`, plus `nt.errors.agent_limit|conflict|
  reserved_slug|slug_cooldown|invalid_slug|not_found|unauthorized` (the
  §4.4 message table, reused wherever those codes surface).
- **Gate** — `nt.gate.title` (This product has changed.), `nt.gate.link`
  (Go to the new notext.)

### 6.3 Copy principles

Human, friendly, concrete; no lorem; verbs over nouns; the server's human
`message` is shown verbatim for unexpected errors. Token-adjacent copy
always states what the user can still do (Renew path) — never dead ends.

---

## 7. Accessibility (WCAG AA on the dark palette)

- **Contrast.** Verified pairings: `--text-primary`/`--text-secondary` on
  `--bg-canvas`/`--bg-surface`/`--bg-overlay` all ≥ 4.5:1; white on
  `--accent-green`/`--accent-blue` ≥ 4.5:1; `--text-tertiary` is
  decorative-only (disabled, title-carried timestamps) — never reading
  copy. `--warning` and `--danger` used as text on canvas ≥ 4.5:1 at
  13px+.
- **Keyboard.** Full harness operation: sidebar nav + session list are
  buttons/links in DOM order; composer = standard textarea + button;
  tool rows expand via Enter/Space; all modals (confirm, View JSON,
  prompt preview, token reveal confirm) trap focus, close on Esc, and
  return focus to their opener. No keyboard traps; tab order follows
  visual order.
- **Focus.** Every interactive element shows the 2px `--accent-blue`
  outline + `--nt-focus-ring` on `:focus-visible`; never removed.
- **Token reveal (once-only announcement).** The reveal enters with
  `role="status"` ("Your agent token is shown. Copy it now."), the token
  text is a normal selectable node; on first copy the token node is
  removed from the accessibility tree (`aria-hidden` + content replaced
  by dots) and the disabled button's warning label is announced. The
  masked displays in Settings carry `aria-label` "Agent token (masked)".
- **Live regions.** Transcript `role="log"` (polite); slug-check and
  copied/connected flashes via `role="status"`; errors via `role="alert"`.
  Each state change announces once (no chattiness).
- **Reduced motion.** `prefers-reduced-motion: reduce` disables the
  landing reveal animations (existing), the pulsing dots, the graph drift,
  and all harness transitions (instant state changes).
- **Semantics.** Nav = `nav` + `aria-label`; panels = `section` +
  headings; dialogs = `role="dialog"` + `aria-modal`; status chips pair
  icon + text (never color alone — every status has a text label);
  external links announce their target in the accessible name.

---

## 8. Acceptance criteria summary (feeds the TZ)

| Page | Criteria (checkable) |
| --- | --- |
| `/` landing | Re-contented blocks render (hero, stat+live count, 4 steps, subdomain, network graph, privacy, use-cases, green CTA, 4 footer links); visual system pixel-identical; stats/graph bindings live with the specified fallbacks; anchors + RU/EN re-map work |
| `/login` | One GitHub-blue button; popup+poll flow lands on `next`/`/harness`; waiting/cancel/popup-blocked/429/503/502 states; already-authed redirect; `?next=` whitelist |
| `/harness` | State A = only title + why + green Register; state B = logo + welcome + composer (Enter creates first session); state C = header link from the card URL, status chip, transcript (bubbles/blocks/tool rows), composer rules (Enter/Shift+Enter, disabled attachment, honest thinking, retry on 502), session switching + `?chat=` |
| `/harness/register` | Slug helper + live check; explained url_mode (default path); 3 optional `.md` slots; SoulGen/OpenClaw explainer; submit maps all 409/400 codes; uploads with the issued token; token reveal = full-width mono + green copy-once + auto-save + 2 CTAs; refresh never re-shows |
| `/harness/agents` | Identity card + domain copy + card JSON modal; file editor (save/delete rules, custom-only delete, new file); network panel (tasks/list filters+paging, tasks/get transcript, counterparty card links, designed empty); export bundle in the pinned schema; import round-trips + blocked-if-owned; delete = typed slug, cascade, cleanup |
| `/harness/settings` (+`/harness/token`) | Masked token; paste+`a2h_` validation+save; renew → new once-only reveal + auto-save; revoke (server) + forget (local) with confirms; connection states 200/401/403/none + re-check; subdomain + card URL copies; `/harness/token` renders Settings focused, URL preserved |
| Cross-cutting | Auth guard redirects with `next`; logout clears everything; no tokens in URLs/logs/console; `nt.*` keys in BOTH dictionaries; AA contrast rules; keyboard-complete; token reveal announced once then a11y-masked; reduced motion honored |

### 8.1 UI/UX revision amendment (owner §13, 2026-12-05 — see §13)

Frontend-only; no backend/API changes. Each item is checkable as written.

> Pass-2 supersession (2026-12-05): §14 replaces items 13–14 (token
> reveal), 18 (empty-state overlay), 20 (onboarding) and the mobile-dock
> part of item 12 — see §14.

1. Agents "Agent files" list shows NO file whose meta `kind === "system"`
   (a fresh agent lists only IDENTITY/SOUL/SKILL + user custom files;
   `prompts/system-*.md` rows are never rendered).
2. No user-visible "slug" label exists anywhere in the harness UI — the
   identity meta row and the register field read "Username" (RU "Имя
   пользователя"); the API field stays `slug`.
3. No "Address mode" control exists in the registration form (production
   submit always carries `url_mode: "subdomain"`; DEV auto-submits
   `path` with no visible trace; a test pins the PROD build leaks no
   url-mode copy).
4. The "View JSON" modal's monospace block has a copy icon in its
   bottom-right corner that copies the JSON and gives §13.0 feedback
   (green check ~1.5s + one "Copied" announce); keyboard-reachable with
   visible focus.
5. The prompt-preview modal shows ONLY the persona prompt (IDENTITY →
   SOUL → SKILL, system prompts and the profiles block excluded), has
   the same corner copy icon, and no longer calls `GET /api/agents/{id}/prompt`.
6. Export/import render as icon buttons with tooltips at the top of the
   "Agent files" panel (not as blue text buttons in a separate panel);
   export downloads the pinned bundle; import validates/blocked/
   completes exactly as §4.5.5; the no-agent state still offers import.
7. The Settings relabel sweep renders "Revoke" (not "Revoke on
   server"), and no settings copy references pasting a token.
8. The "Paste another token" field, its Save button and its four helper
   strings are gone from both dictionaries; `/harness/token` focuses
   Renew; connection/revoke/agents copy says "renew", never "paste".
9. A language panel (EN/RU segmented radiogroup) at the bottom of
   Settings switches the harness UI instantly, persists to
   `localStorage["bleak.locale"]` via `setLocale`, and syncs `<html lang>`.
10. A "Log out" button at the bottom of Settings calls
    `POST /api/auth/logout`, clears the session/active-agent/chats state
    and lands on `/login` (no confirm).
11. Desktop ≥768px: the sidebar never scrolls with content (the pane
    scrolls internally); Agents/Settings/Register content columns carry
    a 64px left margin and a 32px title-to-content gap.
12. Mobile <768px: a bottom-centered dock shows the log-out icon
    directly above the user avatar (avatar → Settings); no page content
    hides under the dock; the left rail keeps only the three nav icons.
13. Copy-token reveal: a green checkmark appears inside the token field
    after the first copy and persists; clicking the token field copies
    it (copy-once semantics intact); the warning line is red `--danger`
    with the ⚠️ emoji, exact copy per §13.5.3.
14. Copy-token reveal has exactly two buttons — "Copy" and "Go to chat"
    — and zero parenthesized strings on the screen.
15. Register: "Agent files" is required — submitting with any of the
    three slots empty shows the inline "Attach all three files…"
    message and performs no API call; the helper line matches §13.4.2
    exactly (EN + RU).
16. Register Bio: hard-capped at 120 chars with a live bottom-right
    counter — "0/120" muted when empty, secondary normally, warning at
    ≤20 remaining, danger at 120.
17. Register labels read Username / Agent name / Bio (the Username
    helper keeps the lowercase-hyphen rule verbatim).
18. An empty session shows the centered mascot (56px, idle,
    aria-hidden) + caption overlay that shifts nothing — header, chips
    row and composer are pixel-identical with it present or absent.
19. Sending a message (state B first-message flow AND state C) renders
    the user's bubble immediately with the thinking indicator below it —
    never waiting for the reply; on failure the text survives via the
    existing retry path.
20. First-ever onboarding (active history empty + no
    `notext.onboarded.<agentId>` flag): local agent-voice greeting +
    3 suggested-question chips; the greeting is never POSTed and never
    persists; a chip click sends its text as the user's own message and
    sets the flag; the block disappears after the first send.
21. All §13.8 key changes (9 new / 12 re-valued / 10 removed) are present
    in BOTH dictionaries in one commit (parity test green).

---

## 9. Decisions on ARCHITECTURE §8 open questions

1. **Token set namespacing** — Concept §6 names verbatim on `:root`
   (verified non-colliding with all bleak families; guard test pins the
   disjointness); derived tokens prefixed `--nt-*`; notext components
   reference only these (§2).
2. **i18n keys** — new `nt.*` namespace, both dictionaries day one (parity
   test), EN values in this document, RU mirrors then fast-follow; landing
   keys re-mapped in place (final 61) (§6).
3. **`/harness/token`** — render the shared Settings view at that URL
   (token-focused); no redirect (§4.6).
4. **Login visible states** — waiting / popup-blocked / mapped errors /
   already-authed redirect, per §4.2 (the popup+poll mechanism itself is
   the architect's, unchanged).
5. **Polling cadences** — landing 60s-while-visible; login poll 1.5s ≤
   180s; session list on-entry + 15s light; transcript request/reply +
   one reconciliation refetch; network manual refresh; health on entry/
   change/manual (§4.3).
6. **Landing re-content data wiring** — `stats()` for the count,
   `statsInteractions()` for the graph, both 60s-refresh-while-visible,
   fallbacks per §4.1.
7. **A2A bundle schema** — ARCHITECTURE's proposal adopted + `version: 1`
   + `kind: "notext-a2a-bundle"` + per-file `kind`/`language` (needed for
   round-trip), filename `{slug}-a2a-bundle.json`, ≤2MB import check,
   validation rules and the blocked-if-owned message (§4.5.5).
8. **Tool-call rows** — parse pinned against `internal/chat/chat.go`
   (`agent` metadata `{"tool_calls":[{id,name,arguments}]}`; `tool` turns
   grouped by `tool_call_id`); collapsed one-line monospace rows, raw
   panel on expand; unparseable → fallback row (§4.3 state C).

---

## 10. Component inventory (for the TZ's task slicing)

`notext/tokens-notext.css`; shell: `HarnessSidebar`, `SessionList`,
`SessionListItem`, `UserChip`; shared: `GradientLogo`, `StatusChip`,
`CopyButton`, `MaskedToken`, `ConfirmDialog`, `JsonModal`, `ErrorCard`;
Sessions: `AgentHeader`, `Transcript`, `MessageTurn`, `ToolCallRow`,
`ThinkingIndicator`, `Composer`, `SessionChipRow` (mobile); Register:
`SlugField`, `UrlModeChoice`, `FileDropSlot`, `PersonaExplainer`,
`TokenReveal`; Agents: `AgentSelector`, `IdentityCard`, `PersonaFiles`
(+ `FileEditor`, `FileRow`), `PromptPreviewModal`, `NetworkPanel`
(+ `TaskRow`, `TaskTranscript`), `PortabilityPanel`, `DangerZone`;
Settings: `TokenPanel`, `ConnectionPanel`, `SubdomainPanel`. Landing
re-content touches only `+page.svelte` content slots + `sectionArt.ts`
(one new step art) + i18n dictionaries — no layout components.

---

## 11. Flagged / deferred to the owner (DESIGN approval gate)

1. **Hero CTA color/label** — kept the existing violet pill with new copy
   "GET STARTED" → `/login` (design continuity); the only green CTA on the
   landing is the join card's "REGISTER YOUR AGENT" (per §8.8). If the
   owner wants green in the hero too, that is a one-token override.
2. **Footer notext-node repo URL** — placeholder
   `github.com/extube/notext-node`; owner to pin the real URL.
3. **RU strings for harness pages** — EN-first shipped, RU mirrors in the
   scaffold, translated fast-follow; owner may demand RU-at-once instead.
4. **Register form scope** — `backend_url` and `primary_language`
   (RegisterRequest fields) are intentionally NOT in the v1 form
   (hub-hosted, `en` default); both are editable later via the API if a
   future pass adds an advanced section.
5. **Day/date grouping in transcripts** — deferred (hover timestamps only)
   unless the owner asks.
6. **Landing character-card mascots** — the bleak pixel figures are
   retained as pure decoration under "design unchanged"; if the owner wants
   new notext pixel art there, that is a content-asset task, not a layout
   change.

---

## 13. UI/UX revision amendment (owner §13, 2026-12-05)

> Section number mirrors the owner's Concept §13 (DESIGN has no §12).
> Source: Concept §13 + §12.q (2026-12-05). **Frontend-only — NO
> backend/API changes anywhere in this amendment; every endpoint named
> below already exists in the delivered notext-node contract.** No new
> heavy dependencies — the only additions are a few inline 16px stroke
> SVG icons (same style as the sidebar's inline icon set) and the new
> i18n keys (§13.8). Acceptance criteria for this amendment are the
> numbered list in §8.1; each §13.x section points at its items.
> **Scope guards:** the API field stays `slug` everywhere; "slug"
> disappears as a user-visible label; Path addressing exists only in DEV
> mode and never leaks into the production UI; the empty-state and
> onboarding content is purely presentational (it never shifts other
> elements); the DEV-mode "chat not displayed" regression is passive
> (existing test suite, Concept §13.7 — no action item).

### 13.0 Cross-cutting: icon buttons, copy feedback, tooltips

**Icon (ghost) button — new §2.4-style variant** (used by export/import,
the two copy icons; existing §2.4 rows are unchanged):

- 28×28px hit area on a 16×16px inline SVG icon (`stroke="currentColor"`
  `stroke-width="1.3"`, the sidebar icon set's style); transparent
  background; hover bg `--bg-overlay`; `:focus-visible` = 2px
  `--accent-blue` outline + `--nt-focus-ring` (§7); radius
  `--nt-radius-input`; real `<button>` (Enter/Space activate).
- **Tooltip mechanism = the existing kit pattern** (Composer's attachment
  button, `UserChip`, `SessionListItem` delete): native `title` attribute
  carrying the label + a matching `aria-label`; no JS tooltip library is
  introduced.
- **Copy feedback (Concept §6)**: on success the icon swaps to a green
  checkmark (16px, `--success-text`) for ~1.5 s, plus ONE `role="status"`
  announce of "Copied" (the `CopyButton` announce pattern — no chattiness).
  Clipboard write is `navigator.clipboard.writeText`; a blocked clipboard
  fails silently (existing `CopyButton` behavior).

**New kit component** (replaces per-site copies): `IconCopyButton.svelte`
(kit, notext-tokened only, no raw hex — §2 guard test applies): props
`value`, `label` (default `nt.common.copy`), `copiedLabel` (default
`nt.settings.copied`). Rendered as a 28px ghost icon button (copy →
checkmark). Used bottom-right inside `JsonModal` (the "View JSON" block)
and `PromptPreviewModal` (the persona-prompt preview) — see §13.1.4–13.1.5.
Component-inventory additions for the TZ: `IconCopyButton`,
`LanguageSetting`, `ChatEmptyState` (mascot + caption + onboarding),
mobile `UserDock` (§13.3.3). `PortabilityPanel` shrinks into the persona
panel's header row (§13.1.6).

### 13.1 Agent detail page (`/harness/agents`)

> SUPERSEDED in part by §25.1 (pass 11, 2026-12-09): the identity card is
> redesigned per reference-2.png — the Username meta row, the inline edit
> and the View-JSON button retire; (d)'s JsonModal + its pinned copy icon
> survive via the new @{slug} click.

**(a) "Agent files" list excludes system prompts.**
- **Pinned mechanism (verified against the delivered contract —
  `/mount/notext-node/internal/swagger/openapi.json` and
  `packages/api-client/src/notext/types.ts`): a file is a system prompt
  iff `AgentFileMeta.kind === 'system'`.** A fresh agent is seeded with
  `IDENTITY.md`, `SOUL.md`, `SKILL.md`, `prompts/system-en.md`,
  `prompts/system-ru.md` — the last two carry `kind: "system"`. The
  `PersonaFiles` list filters them out: it renders only kinds
  `identity | soul | skill | custom`. A defensive secondary check
  (`path` matching `^prompts/system-.*\.md$`) hides such a row even if a
  future seed changed its kind. The rows never rendered are NOT editable
  from this UI (the API still accepts them; no data is touched).
- Filtering happens in the page's file-meta load (the component keeps
  receiving an already-filtered array — the list component stays
  presentational).

**(b) "slug" → "username" label sweep.** Every user-visible "slug"
label is re-valued (API fields stay `slug`):
- `nt.agents.identity.slug`: "Slug" → **"Username"** (RU "Слаг" →
  **"Имя пользователя"**) — the identity card's meta-row label.
- `nt.register.slug.label`: "Agent name" → **"Username"** (RU "Имя
  агента" → "Имя пользователя") — the register form (§13.4).
- Sweep result for Settings: no user-visible "slug" wording exists there
  (the subdomain card shows the slug as a value, never the word) — no
  Settings key changes for this sweep. The slug **values** inside
  `{slug}.notext.me` strings are placeholders, not labels — untouched.
- For coherence, the identity card's inline edit form mirrors the
  register relabels: `nt.agents.identity.name` "Display name" →
  **"Agent name"**; `nt.agents.identity.description` "Description" →
  **"Bio"** (RU "Отображаемое имя" → "Имя агента"; "Описание" → "О себе").

**(c) "Address mode" form field — removed entirely.** This is the SAME
removal as §13.4.1 (the register form's `url_mode` choice): one removal,
specified once in §13.4. The identity card's read-only `url_mode` meta
chip is informational (not a form field) and **stays**; in STAGE/PROD it
can only ever read "subdomain" (see §13.4.1), so Path never leaks into
the production UI through it.

> Superseded by §14.1 (pass 2, 2026-12-05): the read-only `url_mode`
> chip is removed as well — the owner still sees "Address mode" in the
> identity card.

**(d) "View JSON" block — copy icon, bottom-right.** Inside the
`JsonModal`, the monospace `pre` block gains `IconCopyButton` positioned
in its bottom-right corner (`position: absolute; right/bottom:
`--nt-space-2`; the pre is `position: relative` and gains
`padding-bottom: 40px` so text never sits under the button). It copies
the pretty-printed JSON. Feedback per §13.0.

**(e) "Selected prompt preview" — persona-only + copy icon, same corner.**
- The modal shows **ONLY the user's persona prompt — system prompts
  excluded.** No API change: the modal stops calling
  `GET /api/agents/{id}/prompt` (whose assembly begins with
  `prompts/system-<lang>.md` and ends with the profiles block — it cannot
  show a persona-only view) and assembles client-side instead:
  `GET /api/agents/{id}/files/{path}` for **IDENTITY.md → SOUL.md →
  SKILL.md** (the documented assembly order, system + profiles dropped),
  contents joined with one blank line, rendered in the existing monospace
  pre (loading/error phases unchanged).
- The endpoint's `{tokens}` count covers the full assembly including the
  system prompt — it is **dropped from this modal** (an invented estimate
  would be dishonest; the token-count line renders only when the data is
  real).
- Labels re-valued for honesty: `nt.agents.files.prompt` "Preview
  assembled prompt" → **"Preview persona prompt"**; 
  `nt.agents.files.prompt_title` "Assembled prompt" → **"Persona
  prompt"** (RU mirror in §13.8).
- `IconCopyButton` in the pre's bottom-right corner (same construction as
  (d)); it copies the assembled persona text.

**(f) Export / Import → top of the Persona block, as icon buttons.**
- The standalone "Portability" panel is **removed as a panel**. Its two
  actions move to the header row of the persona block — the **"Agent
  files" panel** (`nt.agents.files.title`) — top-right, as two compact
  icon buttons (§13.0): **export = download-tray icon** (arrow into a
  tray), **import = upload-tray icon** (arrow out of a tray); tooltips +
  aria-labels reuse the existing keys `nt.agents.portability.export`
  ("Export A2A bundle") and `nt.agents.portability.import` ("Import
  bundle"). The blue text buttons are gone.
- Semantics unchanged: export assembles the pinned bundle client-side and
  downloads `{slug}-a2a-bundle.json`; import opens the `.json` file
  input, validates as pinned (≤2 MB, version/kind/slug/file-path rules),
  is **blocked with the existing message when the user already owns an
  agent** (no API call), and on success runs the pinned
  register→files→profiles sequence into the token reveal.
- The import/export inline messages (blocked, invalid, partial, export
  error) now render **inside the persona panel**, under its header row
  (`role="status"`/`role="alert"` as today). All their keys survive
  unchanged.
- **No-agent state**: export is not offered (nothing to export); the
  import icon button renders at the top-right of the no-agent card (same
  icon/tooltip) so bundle import stays reachable — the panel removal
  must not orphan it.

  > Superseded by §14.1.2 (pass 2, 2026-12-05): the no-agent state
  > renders NO portability controls — both icons hidden (owner §14.1.2;
  > the import-entry loss is flagged in §14.1.2). Superseded further by
  > §18.2 (pass 4, 2026-12-06): the with-agent Import icon button is
  > removed outright — the panel is export-only.
- New in-flight state: each icon button shows a 16px spinner in place of
  the icon while its operation runs (both disabled during either
  operation).

Acceptance: §8.1 items 1–7.

### 13.2 Settings (`/harness/settings` + `/harness/token` deep-link)

1. **"Revoke on server" → "Revoke"** — `nt.settings.revoke` re-valued
   ("Отозвать на сервере" → "Отозвать"). Same danger-bordered button,
   same confirm dialog (`nt.settings.revoke.confirm` unchanged), same
   `DELETE /api/me/agents/{id}/token` semantics.
2. **"Paste another token" — removed entirely**: the labeled input, its
   Save button and all four helper keys (`nt.settings.paste.label`,
   `.save`, `.invalid`, `.saved`) go. The masked display, Renew, Revoke
   and Forget are untouched. Consequences:
   - `/harness/token` deep-link focus (was the paste field) moves to the
     **Renew button** (the panel's primary remaining action; in the
     no-token state Renew is the primary too).
   - The copy that references the removed control is re-valued
     ("paste or renew" → "renew"): `nt.settings.connection.invalid`,
     `nt.settings.revoke.done`, `nt.agents.token.invalid` (exact values
     in §13.8). The no-token state renders `nt.settings.token.none` +
     Renew as the primary action.
3. **Site-language setting (EN/RU)** — placement: a new compact panel at
   the bottom of the Settings column (after Subdomain), title
   `nt.settings.language.title` ("Language" / "Язык интерфейса");
   *(pass-10 pointer, §23.3: the Subdomain panel is REMOVED — the
   language panel follows the NEW Security block instead; order:
   token → connection → security → language → log out.)*
   control = a **two-option segmented control** ("EN" | "RU" — the
   literals are the labels, no keys), 36px segments, selected = bg
   `--bg-overlay` + text primary, unselected = text secondary; keyboard:
   a radiogroup (`role="radiogroup"`, arrow keys + Enter/Space), focus
   ring per §7.
   - **Persistence mechanism (pinned — reuse the existing store, do NOT
     invent a new one): `setLocale(next)` from `#lib/i18n/locale`** —
     which persists to **localStorage key `bleak.locale`** (the existing
     i18n key), updates the `locale` store and syncs
     `<html lang>` via `applyDocumentLang`. Applied **instantly, no
     reload** (same behavior as the landing's LocaleControl). It switches
     the whole harness (`nt.*`) — and, being the shared locale store, the
     landing too, which is expected.
   - `initLocale()` already runs from the root layout — no boot change.
4. **"Log out" button** — placement: at the very bottom of the Settings
   column (below the language panel), a **default bordered button**
   (§2.4), label reusing `nt.shell.user.logout` ("Log out" / "Выйти")
   with the same text as `aria-label`.
   - Behavior = exactly the sidebar logout flow: `logoutSession()` —
     `POST /api/auth/logout` → clear the session-token fallback +
     `notext.activeAgent` → clear the chats store → navigate `/login`.
     **No confirm dialog** (session-level, non-destructive — consistent
     with the sidebar's instant logout). Errors: the local state is
     cleared regardless and the user still lands on `/login` (existing
     `logoutSession` contract — never trap the user).

Acceptance: §8.1 items 8–11.

### 13.3 Global layout (shell)

1. **Left panel fixed — it must not scroll with content.** **Pinned
   approach (consistent with the current CSS): the `.pane` becomes the
   scroll container** — `.pane { overflow-y: auto }` alongside its
   existing `flex: 1; min-width: 0; display: flex; flex-direction:
   column`. The sidebar keeps `width: 240px; flex: none; height: 100dvh`
   — with the pane scrolling internally, the sidebar never scrolls away
   and no `position: sticky/fixed` is needed. (Equivalent fallback, only
   if the chat view's internal scroll breaks: `.shell` switches to
   `min-height: 100dvh` and the sidebar gets `position: sticky; top: 0;
   align-self: flex-start`.) The sidebar's own sessions area keeps its
   internal `overflow-y: auto`.
2. **Main content: left margin + title spacing.**
   - Content pages (Agents, Settings, Register — NOT the Sessions chat
     view, which stays edge-to-edge): the page's content column gains
     `padding-left: var(--nt-space-8)` (64px) at ≥768px; mobile keeps
     `--nt-space-4` (16px). Pages currently flush against the panel get
     their breathing room without new tokens.
   - **Vertical spacing between the page title and the page content**:
     the `h1.page-title` on Agents / Settings / Register gets
     `margin: 0 0 var(--nt-space-6)` (32px below) — replacing the
     current 16px grid-gap adjacency. The chat view has no page title
     and is unaffected.
3. **Mobile <768px: user icon bottom-centered + log-out directly above.**
   - The 64px left rail keeps the three nav icons; its bottom slot is
     emptied (the `rail-avatar` leaves the rail).
   - A **bottom-centered dock** (new mobile-only element in the shell):
     `position: fixed; bottom: var(--nt-space-4); left: 50%; transform:
     translateX(-50%); z-index: 30` — a vertical stack on a
     `--bg-surface` pill (radius 20px, 1px `--border-default`, 8px
     inner padding): **top = log-out icon button** (36px circle, ghost,
     logout glyph, `aria-label`/`title` "Log out" — instant, no confirm,
     same logout flow as §13.2.4), **bottom = the user avatar** (36px
     circle, the GitHub avatar or the initial fallback; tap → Settings,
     preserving today's rail-avatar behavior).
   - Overlap guard: scrollable page content and the sessions view's
     composer get `padding-bottom: calc(var(--nt-space-6) + 96px)` on
     mobile so the dock never covers content (the chat composer's
     bottom row keeps 96px clearance; the empty-state/onboarding overlay
     is exempt — it is presentational and sits above the composer
     anyway).
   - The desktop user chip in the sidebar bottom is unchanged.

Acceptance: §8.1 items 12–14 (mobile verified at phone viewport, §13.7).

> Superseded in part by §14.2 (pass 2, 2026-12-05): §13.3.3's UserDock
> dissolves — the mobile user/log-out icons move into the collapsible
> drawer panel (§14.2); §13.3.1–§13.3.2 remain in force.

### 13.4 "Create your agent" (`/harness/register`)

1. **"Address mode" choice — removed** (`UrlModeChoice` component and
   its five `nt.register.urlmode.*` keys are gone). The form always
   behaves as follows:
   - **STAGE/PROD: always Subdomain** — the submit body carries
     `url_mode: "subdomain"`.
   - **DEV: Path, automatically** — `url_mode: "path"`.
   - **Dev-mode detection mechanism (pinned): `MODE` from
     `#lib/notext/flags.ts`** (`resolveMode(PUBLIC_NODE_ENV |
     VITE_NODE_ENV, import.meta.env.DEV)` — the same source the DEV
     login badge uses). Nothing about the mode is rendered in the form:
     no radio, no hint, no badge (the DEV login screen already marks the
     environment). **Production-leak guard:** a unit test pins that the
     PROD build renders no url-mode copy and always submits
     `subdomain`; the value never appears in the reveal or success copy.
   - **Bundle-import coherence:** the import flow (§13.1.6) posts the
     bundle's `agent.url_mode` **overridden by the same MODE rule**
     (`subdomain` in STAGE/PROD) so a DEV-exported bundle cannot carry
     Path into production.
2. **"Agent files" upload becomes required** — all three slots
   (SOUL.md, SKILL.md, IDENTITY.md) must be filled before the agent can
   be created. The SoulGen/OpenClaw explainer block stays (§3.3.4).
   - **Helper line (re-value `nt.register.files.note`) — exact copy:**
     EN **"Your agent's persona: who it is, what it can do."** /
     RU **"Персона агента: кто он, что умеет."**
   - Enforcement: submit stays enabled while the slug is shape-valid
     (no disabled-with-reason tooltip machinery); on submit with any
     slot empty → inline `role="alert"` above the submit button, no API
     call. **New key `nt.register.files.required` — exact copy:**
     EN **"Attach all three files to create the agent."** /
     RU **"Прикрепите все три файла, чтобы создать агента."**
3. **Bio field** (relabeled from "Description"; API field
   `description` unchanged):
   - Client-side **max 120 chars**: `maxlength="120"` on the textarea
     (hard cap — typing cannot exceed it).
   - **Live character counter in the field's bottom-right corner**: the
     field wrapper is `position: relative`; the counter is absolutely
     positioned at its bottom-right (8px inset, 12px sans). Behavior:
     always visible — **empty field → "0/120"** in `--text-tertiary`
     (decorative; the counter is `aria-hidden`, the textarea's
     `aria-describedby` helper line carries the limit); normal state
     `--text-secondary`; **≤20 remaining → `--warning`**; **at exactly
     120 → `--danger`**. Updates on every input event (no announce —
     the helper line states the limit for AT).
   - **Helper line (new key `nt.register.bio.helper`):** EN **"Optional
     — up to 120 characters."** / RU **"Необязательно — до 120
     символов."** Counter key `nt.register.bio.counter` = "{n}/120"
     (both locales).
4. **Field relabels** (values in §13.8): "Agent name" → **"Username"**
   (keeps the lowercase-hyphen helper rule — the existing
   `nt.register.slug.helper` "lowercase letters, digits and hyphens —
   this becomes {slug}.notext.me" / RU "строчные буквы, цифры и дефисы —
   из этого получится {slug}.notext.me" is UNCHANGED); "Display name" →
   **"Agent name"** (`nt.register.name.label`; its helper "Shown on
   your agent's public Agent Card." unchanged); "Description" →
   **"Bio"** (`nt.register.description.label`).

Acceptance: §8.1 items 15–19.

### 13.5 Copy-token screen (the `TokenReveal` view)

**Scope note:** this is the once-only token reveal rendered after
registration, bundle import and Renew (the shared `TokenReveal`
component). The `/harness/token` URL itself is the Settings deep-link
(§4.6) and is NOT this screen — it only gains the focus retarget of
§13.2.2.

> Superseded by §14.3 (pass 2, 2026-12-05): no in-view masking —
> items 1–2's masked-state semantics are replaced (the token stays
> visible while the form is open; the "Copied once" button is removed;
> masking happens only by leaving the form).

1. **Green checkmark inside the token field once copied** — after the
   first successful copy a green checkmark (16px inline SVG,
   `--success-text`, `aria-hidden` decorative) appears in the token
   field's **bottom-right corner** and **persists** through the masked
   state (the field already flips to `a2h_••••••••••` + `aria-hidden`;
   the checkmark sits beside it so the copied state stays visible). The
   button's existing "Copied" flash (~1.2s) and the disabled
   "Copied once…" state are unchanged.
2. **Clicking the token field copies it** — the token block becomes a
   click-to-copy target: rendered as a `<button>` wrapping the
   monospace text (`aria-label` = `nt.reveal.copy` "Copy token";
   focus ring per §7; Enter/Space activate), firing the same
   copy-once machine as the Copy button. After the first copy the whole
   field is masked + inert exactly as today (the click-to-copy dies with
   the reveal — strict copy-once is untouched).
3. **Red warning line with emoji** — the existing `nt.reveal.warn` is
   re-valued and rendered in **`--danger`** (14px, on `--bg-overlay`;
   contrast AA per §7). **Exact copy:** EN **"⚠️ The token is shown only
   once — copy it now."** / RU **"⚠️ Токен показан только один раз —
   скопируйте его сейчас."**
4. **Exactly two buttons: "Copy" and "Go to chat"** —
   `nt.reveal.copy` re-valued "Copy token" → **"Copy"** ("Скопировать");
   `nt.reveal.cta.dialog` re-valued "Go to the dialog" → **"Go to
   chat"** ("Перейти в чат"); **`nt.reveal.cta.settings` is removed**
   (both dictionaries) and the ghost "Go to settings" CTA disappears.
   Copy keeps the green filled style; "Go to chat" takes the blue filled
   style (it becomes the screen's forward action).
5. **All parenthesized text removed.** The parenthetical copy on this
   screen was exactly one string — `nt.reveal.warn`'s "(a lost token can
   be replaced with Renew in Settings)" — dropped with the re-value
   above (the Renew recovery path remains documented in Settings; the
   screen itself no longer parenthesizes anything). Verified
   non-parenthetical and therefore kept: the title `nt.reveal.title`
   ("This is the only time your token is shown") and the caption
   `nt.reveal.saved_note` ("Already saved to this browser — Settings
   shows it masked."). The reveal's once-only announcement
   (`nt.reveal.aria`, `role="status"`) and the register page's
   partial-upload note are unchanged.

Acceptance: §8.1 items 20–22.

### 13.6 Sessions (`/harness`) — empty state, optimistic send, onboarding

All three features live in the state-C transcript region (state B keeps
its designed logo + welcome + composer, untouched). The empty/onboarding
block is **purely presentational**: absolutely positioned, it never
shifts or reflows any other element.

> Superseded by §14.4 (pass 2, 2026-12-05): (a)'s overlay is re-scoped
> to a backdrop BEHIND the conversation; (b)'s driver mechanism remains
> but the state-B view dissolves; (c) is replaced by the every-session
> greeting rendered through the regular agent-turn path.

**(a) Empty state (brand-new / message-less session).**
- When the active session's persisted history is empty, the transcript
  area renders a **centered overlay**: a container
  `position: absolute; inset: 0; display: grid; place-items: center;
  pointer-events: none` inside the transcript's relative wrapper — the
  layout beneath (header, chips row, composer) is pixel-identical with
  and without it.
- Content, top → bottom: the **mascot image** + one small caption line.
  - **Image treatment:** reuse the existing **`BleakMascot`** shared
    component (the pixel figure from the enter-code form — the owner's
    suggested reuse) at **56px, `idle` animation, `aria-hidden`
    decorative**. It is a presentational SVG and carries no theme tokens
    of its own, so the notext token guard is not violated; it sits on
    `--bg-canvas` unchanged. (Alternative if the owner prefers product
    purity: the kit `GradientLogo` at 48px — design default is the
    mascot per the owner's hint.)
  - **Caption (new key `nt.chat.empty.caption`):** EN **"No messages yet
    — say something below."** / RU **"Сообщений пока нет — напишите
    ниже."** (14px, `--text-secondary`, centered).
- The overlay hides the moment any turn (persisted or optimistic)
  exists.

**(b) Optimistic render of the pending user message.**
- The user's message **appears immediately on Enter**, rendered with the
  standard user-bubble styling (bg `--bg-overlay`, radius 12px,
  right-aligned), with the ThinkingIndicator directly beneath it — it
  must never wait for the agent's reply or the refetch.
- **Driver change (the chat driver in `harness/+page.svelte`):** a single
  `pendingUser: string | null` state. On send (both flows) it is set
  before the POST and rendered as the transcript's last turn whenever
  the fetched `turns` do not yet contain it (merge at render time: turns
  + pendingUser). The existing state-C optimistic append is folded into
  this one mechanism.
- **The pinned gap this item fixes:** the state-B create-first flow
  (`createFirst`) currently renders NOTHING while
  `POST /chats` + `POST /chats/{id}` are in flight — the first message
  shows only after the flow lands in state C with server truth. With the
  driver change, the pending bubble shows above the ThinkingIndicator in
  the state-B view, survives the `goto()` into state C, and is replaced
  by the refetched history. `pendingUser` clears when the server truth
  includes the message (after the successful reply + refetch) or on
  failure (the existing error/retry path — text preserved).

**(c) First-ever session onboarding (frontend-only).**
- **Detection ("no persisted messages at all"):** the onboarding block
  renders iff (1) the active session's `GET …/chats/{chat_id}` history
  is empty, AND (2) the local flag **`localStorage["notext.onboarded.<agentId>"]`**
  is absent. The flag is written after the user's FIRST successful
  send (any session). This approximates "the user's very first session"
  per-browser with zero API change; a user clearing storage sees the
  greeting once more (acceptable, presentational only).
- **Content** (rendered inside the (a) overlay, beneath mascot+caption):
  - **Greeting** — a local, presentational agent-voice message styled
    like an agent turn (20px gradient-logo avatar with purple ring +
    text, transparent background — the MessageTurn agent styling). It is
    **NOT persisted, NOT sent to the API, and NOT part of the
    transcript's data** — it disappears with the block and never
    refetches into history. **Greeting copy (new key
    `nt.chat.onboard.greeting`):** EN **"Hi! I'm {name} — your agent.
    Ask me anything, or pick a question below."** / RU **"Привет! Я
    {name} — твой агент. Спроси что угодно или выбери вопрос ниже."**
  - **Suggested-question chips (3)** — new keys
    `nt.chat.onboard.chip.1/2/3`:
    | # | EN | RU |
    | - | --- | --- |
    | 1 | What can you do? | Что ты умеешь? |
    | 2 | Introduce yourself | Расскажи о себе |
    | 3 | Who lives on the A2A network? | Кто живёт в сети A2A? |
    **Chip styling (§2 tokens):** pill (radius 999px), height 32px,
    padding 0 14px, bg `--bg-overlay`, 1px `--border-default`, 14px
    `--text-primary`; hover bg mix 6% white over `--bg-overlay`;
    `:focus-visible` ring per §7; wrap in a row with `--nt-space-2`
    gaps; `pointer-events: auto` (the overlay wrapper is
    `pointer-events: none` — only the chips re-enable it). Chips are
    real `<button>`s.
  - **Chip click = the user's own message:** it goes through the normal
    send flow exactly as if typed (fills `pendingUser`, POSTs, counts
    for the onboarding flag); the textarea is NOT pre-filled — the chip
    sends directly.
- The whole block (mascot, caption, greeting, chips) is one overlay; AT
  announcement: the caption is plain text in the overlay (the transcript
  `role="log"` does not announce it — presentational), the greeting is
  read in DOM order when focused; chips are normal buttons.

Acceptance: §8.1 items 23–26.

### 13.7 Mobile verification + batch-level notes

- **All shell/layout changes (§13.3) must be verified at a phone
  viewport (<768px)**: rail intact, dock bottom-centered with the
  log-out icon directly above the avatar, no content hidden under the
  dock (composer + scroll content clearances), chat view unaffected on
  desktop.
- Regression (passive, no action item): the DEV-mode "chat not
  displayed" fix must survive (existing tests, Concept §13.7).
- Every re-valued/new/removed key lands in **both dictionaries in the
  same commit** (the parity test is CI-enforced).

### 13.8 i18n — the amendment's `nt.*` key table (§6.2 addition)

Status column: **NEW** (added to both dictionaries), **RE-VALUED**
(existing key, new EN+RU value), **REMOVED** (deleted from both
dictionaries — dead keys are not left behind).

| Key | Status | EN | RU |
| --- | --- | --- | --- |
| `nt.register.slug.label` | RE-VALUED | Username | Имя пользователя |
| `nt.register.slug.helper` | kept | (unchanged) | (unchanged) |
| `nt.register.name.label` | RE-VALUED | Agent name | Имя агента |
| `nt.register.description.label` | RE-VALUED | Bio | О себе |
| `nt.register.bio.helper` | NEW | Optional — up to 120 characters. | Необязательно — до 120 символов. |
| `nt.register.bio.counter` | NEW | {n}/120 | {n}/120 |
| `nt.register.files.note` | RE-VALUED | Your agent's persona: who it is, what it can do. | Персона агента: кто он, что умеет. |
| `nt.register.files.required` | NEW | Attach all three files to create the agent. | Прикрепите все три файла, чтобы создать агента. |
| `nt.register.urlmode.label` | REMOVED | — | — |
| `nt.register.urlmode.path` | REMOVED | — | — |
| `nt.register.urlmode.path.hint` | REMOVED | — | — |
| `nt.register.urlmode.subdomain` | REMOVED | — | — |
| `nt.register.urlmode.subdomain.hint` | REMOVED | — | — |
| `nt.reveal.warn` | RE-VALUED | ⚠️ The token is shown only once — copy it now. | ⚠️ Токен показан только один раз — скопируйте его сейчас. |
| `nt.reveal.copy` | RE-VALUED | Copy | Скопировать |
| `nt.reveal.cta.dialog` | RE-VALUED | Go to chat | Перейти в чат |
| `nt.reveal.cta.settings` | REMOVED | — | — |
| `nt.agents.identity.slug` | RE-VALUED | Username | Имя пользователя |
| `nt.agents.identity.name` | RE-VALUED | Agent name | Имя агента |
| `nt.agents.identity.description` | RE-VALUED | Bio | О себе |
| `nt.agents.files.prompt` | RE-VALUED | Preview persona prompt | Предпросмотр персонального промпта |
| `nt.agents.files.prompt_title` | RE-VALUED | Persona prompt | Персональный промпт |
| `nt.agents.portability.export` | kept | (unchanged — becomes the export icon's tooltip/aria-label) | (unchanged) |
| `nt.agents.portability.import` | kept | (unchanged — becomes the import icon's tooltip/aria-label) | (unchanged) |
| `nt.agents.token.invalid` | RE-VALUED | Token invalid — renew it in Settings. | Токен недействителен — обновите его в настройках. |
| `nt.settings.revoke` | RE-VALUED | Revoke | Отозвать |
| `nt.settings.paste.label` | REMOVED | — | — |
| `nt.settings.paste.save` | REMOVED | — | — |
| `nt.settings.paste.invalid` | REMOVED | — | — |
| `nt.settings.paste.saved` | REMOVED | — | — |
| `nt.settings.revoke.done` | RE-VALUED | Invalidated on the server — renew a token to reconnect. | Отозван на сервере — обновите токен, чтобы восстановить связь. |
| `nt.settings.connection.invalid` | RE-VALUED | Token invalid — renew it. | Токен недействителен — обновите его. |
| `nt.settings.language.title` | NEW | Language | Язык интерфейса |
| `nt.shell.user.logout` | kept | (reused by the Settings log-out button — no new key) | (reused) |
| `nt.common.copy` / `nt.settings.copied` | kept | (reused by the icon copy buttons — no new keys) | (reused) |
| `nt.chat.empty.caption` | NEW | No messages yet — say something below. | Сообщений пока нет — напишите ниже. |
| `nt.chat.onboard.greeting` | NEW | Hi! I'm {name} — your agent. Ask me anything, or pick a question below. | Привет! Я {name} — твой агент. Спроси что угодно или выбери вопрос ниже. |
| `nt.chat.onboard.chip.1` | NEW | What can you do? | Что ты умеешь? |
| `nt.chat.onboard.chip.2` | NEW | Introduce yourself | Расскажи о себе |
| `nt.chat.onboard.chip.3` | NEW | Who lives on the A2A network? | Кто живёт в сети A2A? |

**Count: 9 new · 12 re-valued · 10 removed** (all three groups in both
dictionaries, one commit; the parity test covers new + re-valued, the
consumers of removed keys die in the same change).

### 13.9 API endpoints used (unchanged — reference only)

No endpoint is added, changed or removed. The amendment's surfaces call
exactly the endpoints already pinned in §3–§4; notable re-wirings:
the persona-prompt preview now uses `GET /api/agents/{id}/files` +
`GET /api/agents/{id}/files/{path}` (IDENTITY/SOUL/SKILL) instead of
`GET /api/agents/{id}/prompt` (which stays in the contract, unused by
this UI); Settings logout reuses `POST /api/auth/logout`; the language
setting uses no API (localStorage only).

### 13.10 Acceptance criteria

The amendment's numbered, tester-verifiable items are **§8.1** (added
below the §8 table).

---

## 14. UI/UX revision amendment pass 2 (owner §14, 2026-12-05)

> Section number mirrors the owner's Concept §14 (DESIGN has no §12).
> Source: Concept §14 + §12.r (2026-12-05) — a **bugfix/cleanup round on
> pass 1 (§13)**; **§14 supersedes §13 where the two conflict** (the
> superseded points carry one-line "superseded by §14.x" notes in place;
> §13 otherwise stays intact). **Frontend-only — NO backend/API changes
> anywhere in this amendment; no new dependencies.** Every §14.0 finding
> was verified against the live dev tip (81db601) by this design pass.
> Acceptance criteria: §14.8. i18n delta: §14.5. Design instance
> `f2f0ff68`, 2026-12-05.

### 14.0 Verification record (what pass 1 actually left in the code)

Evidence-based answers to the owner's five reports — the worker starts
from these, not from assumptions:

1. **"Address mode" in the agents Persona form (§14.1).** No editable
   url-mode field exists anywhere on `/harness/agents` — pass 1's
   register-form removal was real (`UrlModeChoice` is gone; the identity
   edit form contains only Agent name + Bio,
   `IdentityCard.svelte` lines 165–197). The residue the owner sees is
   the **read-only `url_mode` meta chip** in the identity card:
   `IdentityCard.svelte` lines 215–218 render
   `<dt>{urlModeLabel}</dt><dd><span class="mono chip-urlmode">{agent.url_mode ?? 'path'}</span></dd>`,
   labeled by the key `nt.agents.identity.url_mode` = **"Address mode"**
   / "Режим адреса" (`en.ts:857`, `ru.ts:849`). Pass 1's §13.1(c)
   deliberately pinned that chip to stay — that pin is what the owner is
   looking at. → removed by §14.1.1.
2. **Portability buttons in the "no agent yet" placeholder (§14.1.2).**
   Confirmed. `routes/harness/agents/+page.svelte` lines 400–415 render
   `<PortabilityPanel … owned={false} exportable={false} …>` inside the
   no-agent card's header; `PortabilityPanel.svelte` hides the export
   icon when `exportable === false` (line 184) but **always renders the
   import icon button** (lines 209–231). So the no-agent state currently
   shows the "Import bundle" icon button. Pass 1's §13.1(f) preserved it
   on purpose — §14.1.2 supersedes that. → removed by §14.1.2.
3. **Token reveal masking (§14.3).** Current behavior map:
   `TokenRevealMachine.copy()` (reveal.ts lines 62–77) → clipboard
   success → state `copied-flash` → a timer schedules `mask()` after
   `REVEAL_COPIED_FLASH_MS = 1200`; `mask()` (lines 87–91) nulls the
   token and sets `masked`. The component's masked branch
   (`TokenReveal.svelte` lines 90–107) replaces the text with
   `MASKED_TOKEN_TEXT` (`a2h_••••••••••`), sets `aria-hidden` +
   `pointer-events: none`. The persistent green checkmark (pass-1
   §13.5.1) is real: `copiedOnce` flips on `copied-flash`
   (lines 56–58) and renders through the masked state. The **"Copied
   once" disabled warning button** renders in the masked branch
   (lines 130–131, key `nt.reveal.copied_once`). Field geometry: the
   token field is full-width (`width: 100%`) with a reserved 40px bottom
   padding and the check absolutely positioned bottom-right
   (lines 182–217). → re-specified by §14.3.
4. **ChatEmptyState invisibility (§14.4.2).** The gating
   (`harness/+page.svelte` lines 189–199):
   `emptyStateVisible = stage === 'C' && activeChatId !== null &&
   !transcriptError && transcriptStatus === 'ready' && turns.length ===
   0 && pendingUser === null` (onboarding adds `!isOnboarded(agent.id)`).
   The component itself is real and correct (`ChatEmptyState.svelte`:
   absolute `inset: 0` overlay, BleakMascot 56px, caption, onboarding
   block). **The gate is starved, not broken:** a brand-new session is
   never an *empty + ready* state-C transcript. The only creation path
   is state-B `createFirst`, which posts the first message immediately
   and `goto()`s into state C; on landing the transcript effect fires
   `loadTranscript` → `transcriptStatus = 'loading'`, and `Transcript`
   renders the 3-ghost **skeleton INSTEAD of turns while loading**
   (`Transcript.svelte` lines 38–43) — the gate is false while loading.
   When the load resolves, `turns` already contains the user message
   (or, on a failed first POST, `pendingUser` was cleared and the
   overlay would show — the failure path, not the owner's scenario).
   Result: in the normal flow the user never sees text or image —
   exactly the owner's report. Additionally, the overlay is rendered
   AFTER `<Transcript>` in DOM (page lines 529–538), so when it does
   render it paints **on top of** turns — wrong for §14.4's
   backdrop-behind-the-conversation requirement. → fixed by §14.4.2.
   **"Sessions" button:** `nt.shell.nav.sessions` is a plain
   `<a href="/harness">` (`HarnessSidebar.svelte` lines 52–56, 84–127);
   pressing it navigates and the auto-select effect picks the newest
   chat via `replaceState` (page lines 90–100). `createChatSession` has
   exactly ONE caller — `createFirst` (page line 355). **No code path
   creates a session on a Sessions press**; the report is not
   reproducible at this tip. Verdict pinned in §14.4.4.
5. **First-message invisibility (§14.4.3).** The pass-1 `pendingUser`
   driver is real and works for state-C sends: on send the bubble is
   merged into `visibleTurns` immediately (page lines 122–130, 301–305)
   and `transcriptStatus` is already `'ready'`, so it renders at once —
   matching the owner's "2nd and later messages appear immediately".
   The **first** message goes through `createFirst` (lines 339–387):
   the bubble renders in the state-B layout while `busy` (lines
   466–477), then the flow `goto()`s into state C — where
   `loadTranscript` sets `transcriptStatus = 'loading'` and
   `Transcript`'s loading branch **replaces the whole turn list
   (including the pending bubble) with the skeleton** for the entire
   create→post→refetch flight, during which only the page-level
   ThinkingIndicator ("thinking…", lines 540–544) is visible. The loss
   is transient but covers the longest wait the first message ever has
   — and the bubble also "jumps" from the centered state-B layout into
   the transcript. The owner's model/refetch speed makes the
   skeleton+thinking window the dominant impression. → fixed by
   §14.4.3 (state-B dissolution + the skeleton gate).

### 14.1 `/harness/agents` — Address-mode residue + the no-agent placeholder

#### 14.1.1 "Address mode" — remove the read-only `url_mode` chip

- **Treatment: REMOVAL** (not relabel, not keep). The identity card's
  meta list loses the `url_mode` row entirely
  (`IdentityCard.svelte` lines 215–218: the `<dt>`/`<dd>` pair with the
  `chip-urlmode` span and its `.chip-urlmode` styles).
- **Justification (pinned):** in STAGE/PROD the chip can only ever read
  "subdomain" — a constant with zero information value; in DEV it leaks
  "path" into the UI, which violates the standing no-leak guard
  (§13.0 scope guards, §13.7). The address itself is already shown by
  the prominent Domain block (`{slug}.notext.me` + copy). No honest
  relabel or keep exists.
- **Verification pinned (no change needed):** the identity edit form
  contains no url-mode control (only Agent name + Bio — verified,
  `IdentityCard.svelte` lines 165–197); the register form's choice is
  gone (pass 1, §13.4.1). §14.1.1 finishes the sweep by removing the
  last visible trace.
- **Sweep guard (test):** no "Address mode" / "Режим адреса" copy
  renders anywhere in the harness; the key
  `nt.agents.identity.url_mode` is absent from both dictionaries; the
  `chip-urlmode` class no longer exists in the component. The meta list
  renders: Username (chip + copy) · Status · Created — nothing else.
- The Settings subdomain panel is untouched (it never showed
  url_mode — verified, `SubdomainPanel.svelte` header comment).

#### 14.1.2 "No agent yet" placeholder — no export/import controls

- **Change:** remove the `<PortabilityPanel …>` instance from the
  no-agent branch (`agents/+page.svelte` lines 400–415, the
  `.no-agent-head` block). The no-agent card renders ONLY:
  the "You don't have an agent yet — register to get your address on
  the network." note (`nt.agents.no_agent`) + the green-labeled
  Register link. No export icon, no import icon, no hidden file input.
- The `.no-agent-head` wrapper (empty-span + panel) is removed with it;
  the card keeps `justify-items: start`.
- **Owner rule pinned verbatim:** in the no-agent state the
  export/import bundle buttons must NOT show — "those actions are
  meaningless without an agent". This supersedes pass-1 §13.1(f)'s
  "import preserved in the no-agent state" (noted in place).
- **FLAGGED consequence (for the owner via concept, not a worker
  action):** with one-agent-per-person, import is blocked for every user
  who owns an agent (§13.1(f)) — so after this change the bundle-import
  flow has **no reachable entry point in the UI at all**. The import
  code path (`PortabilityPanel` + `lib/notext/bundle`) stays intact and
  tested for the with-agent persona-panel header (where it renders and
  blocks), and for a future relaxation; testers must not expect an
  import path in the zero-agent state.

> Superseded in part by §18.2 (pass 4, 2026-12-06): the with-agent
> import entry is removed too (the panel is export-only); the
> `lib/notext/bundle.ts` import machinery's retention is re-pinned in
> §18.2.
- Unchanged: for an existing agent the export/import icon buttons stay
  in the persona panel's header row exactly as §13.1(f) pinned
  (tooltips, spinner-in-flight, both-disable-during-either).

### 14.2 Global layout — margins + the collapsible drawer

#### 14.2.1 Margins (content pages)

- ≥768px: the content-page column (`.page` on Agents / Settings /
  Register) gets **`padding: var(--nt-space-6) var(--nt-space-8)`** —
  top + bottom **32px** (`--nt-space-6`), left AND right **64px**
  (`--nt-space-8`, right = left per the owner). The §13.3.2
  title-to-content gap (32px below `h1.page-title`) stays on top of
  this.
- <768px: `padding: var(--nt-space-4)` (16px, all sides).
- The chat dialog view keeps its internal padding scheme (the
  transcript scroller and composer area already carry their own);
  §14.2.5's toggle clearance is the only addition there.

#### 14.2.2 The collapsible drawer (desktop ≥768px)

- **Model: in-flow collapsible panel.** The shell stays
  `display: flex`; `HarnessSidebar` (240px, `flex: none`,
  `height: 100dvh`) gains a wrapper state `sidebarOpen` owned by
  `harness/+layout.svelte`, default **open** on desktop.
- **Closed state:** the sidebar slides out with
  `margin-left: -240px` + `visibility: hidden` (and the `inert`
  attribute so nothing inside is focusable); the pane takes the full
  width. Transition: `margin-left 200ms ease-out` (instant under
  `prefers-reduced-motion: reduce`).
- **Open control:** an icon button at the **top-left corner of the main
  screen** — 28×28px ghost icon button per the §13.0 pattern (16px
  inline SVG "panel" glyph, `stroke-width="1.3"`), positioned
  `absolute; top: var(--nt-space-3); left: var(--nt-space-3)` inside
  `.pane` (the pane becomes `position: relative`), z-index above page
  content, below modals. Rendered only while the panel is closed.
  `title` + `aria-label` = **`nt.shell.drawer.open`**; also carries
  `aria-controls="nt-sidebar"` and `aria-expanded="false"`.
- **Close control:** a new **panel header row** (40px, above the nav,
  bottom border `--border-muted`) containing one icon button at the
  panel's top-left: a left-arrow glyph (16px, §13.0 pattern),
  `title` + `aria-label` = **`nt.shell.drawer.close`**,
  `aria-controls`/`aria-expanded="true"`. The panel root gets
  `id="nt-sidebar"`.
- **Clearance when closed:** content must never sit under the open
  toggle. Content pages are safe (titles start at x = 64px > the
  toggle's 40px extent). The chat view's `AgentHeader` and the mobile
  chip row get `padding-left: calc(var(--nt-space-4) + 40px)` **only
  while the panel is closed** (a layout-provided class, e.g.
  `sidebar-closed` on the shell).
- **Keyboard/a11y:** both controls are real `<button>`s (Enter/Space)
  with visible §7 focus. On open, focus moves to the panel's close
  button; on close, focus returns to the open toggle. **Esc closes the
  panel** whenever focus is inside it (and returns focus to the open
  toggle). The closed panel is `inert`.
- **Persistence (pinned):** `localStorage["notext.sidebar"]` =
  `"open"` | `"closed"`, read on layout mount, written on every toggle —
  **desktop only** (below 768px the value is ignored and the drawer
  always starts closed). Default when absent: open. Storage-inventory
  note: ARCHITECTURE §7's `notext.*` list gains `notext.sidebar`
  (§14.6).
- §13.3.1's scroll mechanism is unchanged (the pane remains the scroll
  container; the sidebar keeps its internal sessions scroll).

#### 14.2.3 The drawer (mobile <768px)

- **The 64px icon rail is SUPERSEDED** (noted in §3.2). Below 768px the
  panel becomes an **off-canvas drawer**: `position: fixed; left: 0;
  top: 0; bottom: 0; width: min(280px, 84vw); transform:
  translateX(-100%)` closed / `translateX(0)` open (200ms ease-out;
  instant under reduced motion), z-index 40, over a **scrim**
  (`position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 30`
  — the same documented rgba exception as the §2.3 modal shadow). The
  drawer starts **closed** on every harness entry.
- Full panel content on mobile: the three nav items **with labels**
  (the rail's label-hiding is gone), the divider, the saved-sessions
  list, the close button — everything the desktop panel shows.
- Scrim click, Esc, and the close arrow all close it; focus is
  **trapped inside the panel** while the mobile drawer is open (Tab
  cycles within), and closing returns focus to the open toggle.
- While the drawer is open the transcript/composer stay in place (the
  drawer overlays; no reflow, no shift of other elements).

#### 14.2.4 Mobile user block — inside the panel, centered on the panel

- At the **bottom of the panel** (both breakpoints render the panel's
  bottom zone; on mobile this is where the user controls live, on
  desktop the existing `UserChip` stays as pinned by §13.3.3's last
  line) a **user block centered relative to the PANEL**
  (`display: grid; justify-items: center` within the panel's width):
  **log-out icon button on top** (36px circle, ghost, the existing
  logout glyph, `title`/`aria-label` = `nt.shell.user.logout`,
  instant logout — no confirm, the same `logoutSession()` flow) and
  **the user avatar below** (36px, GitHub avatar or the initial
  fallback; tap → Settings, `title`/`aria-label` =
  `nt.shell.nav.settings`). Both re-enable pointer events normally
  (they are inside the panel, not an overlay).
- Desktop: the existing bottom `UserChip` (avatar + login + logout) is
  unchanged and remains the desktop user surface.

> Superseded by §18.4 (pass 4, 2026-12-06): the mobile user block
> becomes an EXACT copy of the desktop UserChip (avatar + nickname +
> log-out, same component/styles/positions); the avatar→Settings tap
> and the circle arrangement retire.

#### 14.2.5 `UserDock` — dissolved (deleted)

- The §13.3.3 mobile `UserDock` component is **DELETED** (file removed;
  the layout stops rendering it). Its two actions (logout,
  avatar → Settings) are preserved verbatim inside the panel's user
  block (§14.2.4).
- The §13.3.3 overlap-guard paddings (the 96px mobile dock clearance on
  page content and the chat composer) are **retired** — the dock no
  longer floats over content; the §14.2.1 margins are the only page
  padding.
- Acceptance: §14.8 items 4–8.

### 14.3 Copy-token screen — no in-view masking (owner §12.r override)

Scope: the shared `TokenReveal` view (registration, bundle import,
renew) + its machine `lib/notext/reveal.ts`.

1. **No masking right after copy.** The machine's auto-mask is removed:
   after a successful clipboard write the state goes
   `revealed` → `copied-flash` (the ~1.2s "Copied" flash on the button,
   kept) → a NEW resting state **`copied`** in which **the token text
   stays fully visible, selectable, and in the accessibility tree**.
   `REVEAL_COPIED_FLASH_MS` schedules only the flash → `copied`
   transition; `mask()` and the in-view masked branch are deleted. The
   component's masked template (aria-hidden dots + `pointer-events:
   none`) is gone; `MASKED_TOKEN_TEXT` loses its last consumer and is
   removed from the module (the Settings `MaskedToken` kit component is
   separate and untouched).
2. **Masking happens only by leaving the form.** "Leaving the form" =
   the reveal view unmounting — the "Go to chat" CTA, any route change,
   or the caller's view swap. This is guaranteed by construction: the
   token lives ONLY in the machine instance's memory (unchanged) and
   `destroy()` (on unmount) drops it — after leaving, no view ever
   renders the token again (a refresh mid-reveal never re-shows it:
   the machine is constructed at mount from the once-only API
   response). No new masking code is needed; the in-view masked state
   simply no longer exists.
3. **The "Copied once" button is REMOVED** — the disabled warning-styled
   button (`TokenReveal.svelte` lines 130–131) and the key
   `nt.reveal.copied_once` go from both dictionaries. After a
   successful copy the green **"Copy" button reads "Copied" (green
   check + label) and STAYS ENABLED** — a second click re-copies the
   same value (harmless: the token never leaves the machine's memory).
4. **Copy icon / checkmark on the SAME LINE as the token.** The token
   field becomes a horizontal inline row:
   `display: inline-flex; align-items: center; gap:
   var(--nt-space-2)` — the monospace token text is the flexible item
   (wraps, `overflow-wrap: anywhere`, 12.5px) and a **16px icon sits at
   the row's right end** (vertically centered — the same visual line as
   the token, never a bottom corner): a **copy icon at rest** (the
   §13.0-style glyph, signaling the click-to-copy affordance) that
   **swaps to the green checkmark** (`--success-text`) on the first
   successful copy and stays for as long as the form is open. The
   whole field remains the click-to-copy `<button>` (§13.5.2 kept:
   `aria-label` = `nt.reveal.copy`, Enter/Space, §7 focus ring). The
   reserved 40px bottom padding and the absolute-positioned corner
   check are deleted.
5. **Narrower display field:** the field is capped at
   **`max-width: 280px`** (full width on <480px viewports). The token
   wraps to ~2 lines inside it; the copy/check icon stays pinned at the
   row's right end.
   > Superseded by §17.3 (pass 3, 2026-12-05): the 280px cap is REVERTED
   — the token field is full width again, the same width as the other
   form elements; the §14.3.4 inline icon row is preserved.
6. **Unchanged:** the title, the red `--danger` warning line with the
   ⚠️ emoji (`nt.reveal.warn`), the saved-note ("Already saved to this
   browser — Settings shows it masked."), exactly two CTAs ("Copy"
   green, "Go to chat" blue), the once-per-view `role="status"`
   announce (`nt.reveal.aria`), focus-to-copy on view swap, and the
   localStorage auto-save at issuance (before any copy).
7. **§12.r override + test consequence (explicit):** the owner's §14.3
   overrides the copy-once/masked-forever rule of Concept §2.3/§3.6 and
   pass-1 §13.5. Security posture is unchanged (memory-only token;
   refresh never re-shows). **Existing copy-once tests MUST be
   rewritten to the new rule:** assertions on the in-view masked state,
   the 1200ms → mask timing, the disabled "Copied once" button, and the
   a11y-tree removal are replaced by: token still visible + selectable
   after copy; button enabled with the "Copied" label; re-copy
   allowed; no masked render at any point while mounted.
- Acceptance: §14.8 items 9–11.

### 14.4 Sessions (`/harness`) — the every-session greeting, the backdrop, the first message

#### 14.4.1 The greeting — an ordinary agent message in EVERY new session

> Supersession (2026-12-05): the in-thread greeting spec below — the
> rendering path, the module and its copy, and the render rule — is
> **superseded by §15.1** (the greeting is removed entirely).
> §14.4.1's state-B dissolution and chip dissolution remain in force.

- **Rendering path (pinned):** the greeting is a **synthetic agent
  turn** merged into the transcript's turn list — the Sessions page
  prepends `{ kind: 'agent', id: 'local-greeting', content }` to
  `visibleTurns` whenever the active session's persisted history is
  empty — so it flows through the EXACT regular path:
  `Transcript` → `MessageTurn kind="agent"` (the left-anchored
  gradient-avatar + text block, same styles, same placement as every
  other agent reply). It is NOT a special component, banner, form, or
  the pass-1 inline block in `ChatEmptyState`. (Interpretation note:
  the owner's "top-right, like other agent messages" maps to "in the
  thread, like every other message" — agent turns are left-anchored by
  the standing design; the "top-right" element of the thread is the
  user's first bubble, §14.4.3. No new placement is invented.)
- **Module (the hardcode seam, pinned):**
  **`apps/web/src/lib/notext/greeting.ts`** — one module, one place:
  ```ts
  export const GREETING_EN = `Hi! I'm {name} — your agent. …`; // exact copy below
  export const GREETING_RU = `Привет! Я {name} — твой агент. …`;
  export function agentGreeting(agentName: string, locale: 'en' | 'ru'): string
  ```
  `agentGreeting` returns the text ({name} interpolated); the ONLY
  caller is the transcript merge above. **Injection seam:** when the
  backend later provides a greeting (config/API), only this module's
  internals change (fetch/config read instead of the constants) — zero
  rendering-path changes. The constants deliberately live OUTSIDE the
  `nt.*` i18n table (the parity test exempts this module; documented in
  §14.5).
- **Exact copy (folds the pass-1 suggested-question content INTO the
  message text):**
  - **EN:** "Hi! I'm {name} — your agent. Write to me in the field
    below and press Enter — I'll answer right here. You can ask me
    anything: who I am, what I can do, who lives on the A2A network —
    or whatever else is on your mind. Shift+Enter adds a new line.
    Every chat in the Sessions list is a separate conversation with
    me, and each new one starts with this message."
  - **RU:** "Привет! Я {name} — твой агент. Напиши мне в поле ниже и
    нажми Enter — я отвечу прямо здесь. Спроси что угодно: кто я, что
    умею, кто живёт в сети A2A — или о чём угодно ещё. Shift+Enter —
    новая строка. Каждый чат в списке «Сессии» — отдельный разговор со
    мной, и каждый новый начинается с этого сообщения."
- **When it renders: EVERY new session, including the very first.**
  Rule: the greeting shows whenever the active session's persisted
  history is empty (`transcriptStatus === 'ready'`, `turns.length ===
  0` — and, per §14.4.2's known-empty mechanism, during the loading
  window of a just-created session). This REPLACES pass-1 §13.6c's gate
  (empty history + `notext.onboarded.<agentId>` flag). The onboarding
  module `lib/notext/onboarding.ts` (`isOnboarded`, `markOnboarded`,
  `clearOnboarded`) and its key family are **retired** (calls removed;
  storage inventory in §14.6). The greeting is **NOT persisted, NOT
  POSTed, and not part of server truth** — local-only until backend
  persistence arrives; it disappears from the thread the moment the
  session's first persisted turn arrives (the refetch replaces the
  view; the greeting is not in history).
- **The "start a dialogue" special form — removed.** No
  "Start"-labeled control exists in code (verified); the special form
  the owner sees is the **state-B welcome screen** (64px GradientLogo +
  `nt.harness.welcome` + centered composer). It is **dissolved**:
  with an agent and zero sessions the page renders the NORMAL dialog
  layout (AgentHeader + transcript + composer) whose transcript shows
  the greeting. Pressing Enter ("Start") in the composer runs the
  unchanged `createFirst` mechanics (`POST /chats` {title} →
  `POST /chats/{chat_id}` {message} → refetch → the session is active)
  — and the user is ALREADY in the normal session view whose first
  message is the greeting. The 64px B logo + welcome text are gone;
  the key `nt.harness.welcome` is REMOVED (both dictionaries). The
  GradientLogo kit component stays (other uses).
- **The pass-1 chips are dissolved into the message text** (the
  examples live in the greeting copy above): `ChatEmptyState`'s
  onboarding block, its `onchip` prop and chip send path, and the keys
  `nt.chat.onboard.greeting` / `nt.chat.onboard.chip.1/2/3` are
  REMOVED.

#### 14.4.2 The empty-state backdrop — the verified fix

- **Root cause (§14.0 item 4):** the overlay's gate is unreachable in
  the normal flow — the empty window of a new session is always
  occupied by the loading skeleton (and the gate is false while
  loading), and once loaded the transcript already contains the first
  message. Plus: the overlay painted ON TOP of turns.
- **Fix, pinned:**
  1. **Reachability — the known-empty mechanism:** the page keeps a
     `knownEmpty: Set<string>` of chat ids whose history is known to be
     empty — `createFirst` adds the created id; `loadTranscript` adds
     an id when its fetch returns an empty message list and removes it
     when non-empty (cleared on agent switch). The backdrop gate
     becomes:
     `stage === 'C' && activeChatId !== null && !transcriptError &&
     pendingUser === null && turns.length === 0 &&
     (transcriptStatus === 'ready' || knownEmpty.has(activeChatId))`
     — so the backdrop renders through a just-created session's loading
     window too, and hides the moment any turn (persisted or
     optimistic) exists.
  2. **Skeleton gate (shared with §14.4.3):** `Transcript` renders its
     skeleton ONLY when `loading && turns.length === 0 && !knownEmpty`
     — i.e. the skeleton is for initial loads of sessions whose
     emptiness is unknown. Whenever turns are known (non-empty, or the
     session is known-empty) the turn list renders during loading —
     no more skeleton flashes over an existing thread, and no skeleton
     replacing the greeting/first bubble.
  3. **Behind the conversation:** `ChatEmptyState` renders BEFORE
     `<Transcript>` inside `.transcript-area` (or equivalently
     `z-index: 0` under a `position: relative; z-index: 1` transcript)
     so the greeting and every turn always paint ABOVE the backdrop.
     Purely presentational, unchanged: `position: absolute; inset: 0;
     pointer-events: none` — it never shifts or reflows any other
     element, **including the greeting** (layering only; on extremely
     short viewports a decorative overlap is accepted — the backdrop is
     behind and dimmed by nothing).
      *(Superseded by §21.1, pass 7: the "under the transcript" z-order
      made the transcript's transparent hit-test box swallow every real
      click — the backdrop now paints and hit-tests ABOVE the transcript
      (z-index 2 vs 1); it is unmounted whenever any turn or pending
      bubble exists, so there is never anything to cover.)*
  4. **Content reduced:** mascot (**BleakMascot, 56px, idle,
     `aria-hidden`**) + the caption `nt.chat.empty.caption` ("No
     messages yet — say something below." / RU unchanged) — the
     onboarding greeting/chips move out (§14.4.1); the `onboarding`
     prop is removed from the component.
- **"Sessions" button verdict (pinned):** verified — pressing the
  sidebar "Sessions" item CANNOT create a session at this tip (plain
  link + newest auto-select; the only `createChatSession` caller is the
  composer's create-first flow). **Intended behavior kept:** the item
  navigates to `/harness` and auto-selects the newest existing session.
  The owner's observation maps to the state-B flow (every composer
  Enter creates a session — by design) and/or an older build; with
  §14.4.1 the state-B screen is gone and every new session opens with
  the greeting, so the perception disappears. No change to the
  Sessions nav.

#### 14.4.3 The first message — visible immediately, in its final place

- **Root cause (§14.0 item 5):** the pending bubble was rendered in the
  state-B layout, then the `goto()` into state C triggered
  `loadTranscript` → the skeleton replaced the whole turn list
  (including the bubble) for the entire create→post→refetch flight —
  "thinking…" only; and the bubble jumped layouts between B and C.
- **Fix, pinned (two mechanisms):**
  1. **State-B dissolution (§14.4.1):** the dialog view is the only
     conversation layout — the first message's bubble renders in the
     SAME view, in the SAME place (top-right user bubble below the
     greeting) from the first frame, and stays there through the
     create/refetch flight. No layout jump.
  2. **The §14.4.2 skeleton gate:** during the just-created session's
     loading window the turn list (greeting + pending bubble) renders
     instead of the skeleton; the ThinkingIndicator stays directly
     beneath the bubble. The pendingUser driver itself is UNCHANGED
     (merge-at-render; cleared when server truth includes the message
     or on failure — the retry path and preserved textarea text are
     untouched).
- Acceptance: §14.8 items 12–16.

### 14.5 i18n — the pass-2 `nt.*` key delta (§6.2 addition)

Status: **NEW** / **REMOVED** (both dictionaries, one commit — the
parity test covers it). Nothing is re-valued in pass 2.

| Key | Status | EN | RU |
| --- | --- | --- | --- |
| `nt.shell.drawer.open` | NEW | Open panel | Открыть панель |
| `nt.shell.drawer.close` | NEW | Close panel | Закрыть панель |
| `nt.agents.identity.url_mode` | REMOVED | — ("Address mode") | — ("Режим адреса") |
| `nt.reveal.copied_once` | REMOVED | — ("Copied once — it will not be shown again") | — |
| `nt.chat.onboard.greeting` | REMOVED | — | — |
| `nt.chat.onboard.chip.1` | REMOVED | — ("What can you do?") | — |
| `nt.chat.onboard.chip.2` | REMOVED | — ("Introduce yourself") | — |
| `nt.chat.onboard.chip.3` | REMOVED | — ("Who lives on the A2A network?") | — |
| `nt.harness.welcome` | REMOVED | — (the state-B welcome line) | — |

Kept / reused (no change): `nt.chat.empty.caption` (the backdrop
caption), `nt.shell.user.logout` + `nt.shell.nav.settings` (reused as
the panel user block's labels — no new keys), `nt.reveal.warn`,
`nt.reveal.copy`, `nt.reveal.copied`, `nt.reveal.cta.dialog`,
`nt.agents.portability.*` (the persona-header icons), all §13.8 keys
not listed above.

**The greeting is NOT an `nt.*` key** — by owner directive it is a
hardcoded frontend constant: `GREETING_EN` / `GREETING_RU` inside
`lib/notext/greeting.ts` (§14.4.1), with the parity test exempting that
module. RU ships at once (both constants in the same change).
*(Superseded by §15.1/§15.3: the module is renamed and repurposed for
the empty-state caption — the hardcode-outside-`nt.*` seam rule carries
over under the new module name.)*

**Count: 2 new · 7 removed.** Consumers of removed keys die in the same
change (no dead keys left behind).

### 14.6 Component, storage and inventory changes (for the TZ)

- **Added:** `lib/notext/greeting.ts` (§14.4.1) — *(superseded by
  §15.1: renamed to `lib/notext/emptyStateCopy.ts` for the caption;
  the transcript merge it fed is removed).*
- **Deleted:** `shell/UserDock.svelte` (absorbed into the panel's user
  block, §14.2.5); `lib/notext/onboarding.ts` (retired with the
  onboarding gate, §14.4.1); the `UrlModeChoice` successor — nothing
  (it was already gone); `MASKED_TOKEN_TEXT` + the machine's
  `mask()`/masked branch (§14.3).
- **Changed:** `HarnessSidebar` (panel header row + close button,
  drawer states, mobile user block, no icon rail); `harness/+layout.svelte`
  (drawer state + persistence + focus management + scrim; UserDock
  removed); `harness/+page.svelte` (state-B dissolution, greeting
  merge, `knownEmpty`, backdrop gate/z-order); `Transcript.svelte`
  (skeleton gate); `ChatEmptyState.svelte` (backdrop-only, no
  onboarding); `IdentityCard.svelte` (url_mode row removed);
  `agents/+page.svelte` (no-agent PortabilityPanel removed);
  `TokenReveal.svelte` + `lib/notext/reveal.ts` (§14.3).
- **Storage keys:** ADDED `localStorage["notext.sidebar"]`
  ("open"/"closed", desktop-only — §14.2.2); RETIRED
  `localStorage["notext.onboarded.<agentId>"]` (no reader/writer left;
  ARCHITECTURE §7's inventory note updates accordingly). No other
  key changes.
- **Mobile verification (§14.5/§13.7 carry-over):** all §14.2 changes
  must be verified at a phone viewport (<768px): drawer closed by
  default, open toggle top-left, scrim + Esc + arrow close, user block
  inside the panel centered on the panel, no leftover dock-clearance
  paddings, content margins 16px, the chat view's composer clearances
  sane, no horizontal scroll.

### 14.7 API endpoints (unchanged — statement)

No endpoint is added, changed, or removed. §14 touches only rendering,
layout, local state and localStorage. The surfaces call exactly the
endpoints already pinned in §3–§4 and §13.9 (notext-node A2A
Conversations Hub API 1.1.0, all delivered): session
(`GET /api/me`, `POST /api/auth/logout`), agent-token surface
(`GET/PUT /api/agents/{id}`, files, chats CRUD, health), public A2A
(`POST /a2a/{slug}`, agent card), register/import
(`POST /api/me/agents`, slug-available, renew, revoke, delete). The
greeting module performs NO fetch in this pass.

### 14.8 Acceptance criteria (pass 2 — tester-verifiable)

> Supersession (2026-12-05): items 12–13 (the in-thread greeting) are
> **superseded by §15.4** — the greeting is removed; items 14–20 stand
> (item 15's "greeting/turns" wording reads "turns" only).

**Agents (§14.1):**
1. The agents identity card renders NO "Address mode" row: the meta
   list is Username (+copy) · Status · Created only; the key
   `nt.agents.identity.url_mode` is absent from BOTH dictionaries; a
   sweep test pins zero "Address mode"/"Режим адреса" copy and no
   `chip-urlmode` render anywhere in the harness; the identity edit
   form still contains only Agent name + Bio.
2. The `/harness/agents` no-agent card renders ONLY the
   "You don't have an agent yet…" note + the Register link — no export
   icon, no import icon, no file input (no `PortabilityPanel`
   instance in that branch).
3. For an existing agent, the export/import icon buttons still render
   in the persona panel header with tooltips; export downloads the
   pinned bundle; import there is blocked-if-owned exactly as §13.1(f).

**Layout (§14.2):**
4. At ≥768px the Agents/Settings/Register content columns carry 64px
   left AND right padding + 32px top and bottom (`--nt-space-8` /
   `--nt-space-6`); content never touches the pane's right edge;
   16px all round below 768px.
5. Desktop: the arrow icon button at the top of the panel slides it
   closed; the open icon button appears at the top-left corner of the
   main screen and slides it open; both are §13.0-pattern icon buttons
   with `title` + `aria-label`, visible focus, Enter/Space; focus
   moves to the panel on open and returns on close; Esc closes when
   focus is inside; the closed panel is inert.
6. Desktop open/closed state persists across reloads via
   `localStorage["notext.sidebar"]` (default open); the slide is
   ~200ms and instant under `prefers-reduced-motion`.
7. Below 768px the 64px icon rail no longer exists; the drawer opens
   over a scrim (scrim click, Esc and the arrow all close; focus
   trapped while open) and always starts closed; the drawer shows the
   full nav with labels + the sessions list.
8. Below 768px the user avatar + log-out icons sit at the BOTTOM of
   the panel, centered relative to the PANEL (not the screen); logout
   and avatar→Settings work as before; `UserDock` renders nowhere and
   its 96px clearance paddings are gone; the desktop user chip is
   unchanged.

**Token reveal (§14.3):**
9. After the first successful copy the token text remains fully
   visible, selectable and screen-reader-readable; the Copy button
   reads "Copied" (green check) and stays ENABLED (re-copy allowed);
   no masked dots render while the view is mounted; the disabled
   "Copied once" button no longer exists and
   `nt.reveal.copied_once` is absent from both dictionaries.
10. The copy icon / green checkmark sits on the SAME LINE as the token
    (inline row, right end, vertically centered — not a bottom
    corner); the field is capped at 280px and the token wraps inside
    it; the whole field remains click-to-copy with the §7 focus ring.
    > Supersession (pass 3, 2026-12-05): the 280px cap in this item is
    REVERTED by §17.3 — the field is full width at every viewport; the
    rest of item 10 stands.
11. The token becomes unviewable only by leaving the reveal (CTA /
    route change / view swap); a refresh mid-reveal never re-shows it;
    the localStorage auto-save at issuance is unchanged; the
    copy-once test suite is rewritten to the §12.r rule (no in-view
    masking assertions).

**Sessions (§14.4):**
12. EVERY new/empty session — including the very first — renders the
    greeting as its first message through the regular agent-turn path
    (`Transcript` → `MessageTurn kind="agent"`, same styles/placement
    as other agent replies); it is never POSTed or persisted and
    disappears when the session's first persisted turn arrives.
13. The greeting text comes from ONE module (`lib/notext/greeting.ts`,
    `GREETING_EN`/`GREETING_RU`/`agentGreeting`) whose only consumer is
    the transcript merge; the module's exact EN/RU copy matches
    §14.4.1 verbatim; replacing the constants' source would not touch
    the rendering path.
14. The pass-1 onboarding is gone: `nt.chat.onboard.*` keys absent from
    both dictionaries; `notext.onboarded.<agentId>` is never written;
    the suggested-question chips render nowhere; the state-B welcome
    screen (64px logo + `nt.harness.welcome`) is gone and
    `nt.harness.welcome` is absent from both dictionaries — with an
    agent and no sessions the normal dialog view renders with the
    greeting, and Enter creates the session via the unchanged
    create-first API sequence.
15. The empty-state backdrop (BleakMascot 56px + caption) renders
    centered BEHIND the conversation whenever the active session has no
    persisted and no optimistic turns — including a just-created
    session's loading window — and paints under (never over) the
    greeting/turns; header, chip row and composer are pixel-identical
    with it present or absent.
16. The FIRST sent message (state-B create flow included) renders
    immediately as the top-right user bubble in the same place it
    occupies after the answer — no skeleton ever replaces it during
    the create/post/refetch flight; "thinking…" sits directly beneath
    it; on failure the bubble drops, the error/retry path keeps the
    text in the composer.
17. Pressing the sidebar "Sessions" item never creates a session — it
    navigates to `/harness` and auto-selects the newest existing
    session (verified intended; unchanged).

**Cross-cutting (§14.5–§14.7):**
18. All §14.5 key changes (2 new / 7 removed) land in BOTH dictionaries
    in one commit (parity test green), with the greeting module
    exempted by the documented §14.4.1 rule.
19. Mobile verified at a phone viewport per §14.6 (drawer, user block,
    margins, no dock residue, no horizontal scroll).
20. No API endpoint added/changed/removed; no new dependency; tokens
    never appear in URLs/logs/console (unchanged custody rules).

---

## 15. UI/UX revision amendment pass 2 follow-up (owner §15, 2026-12-05)

> Source: Concept §15 (2026-12-05) — the owner's follow-up decision after
> seeing pass 2 on device; **amends pass-2 §14.4.1**. The every-session
> in-thread greeting is RETIRED; its informational content moves into the
> empty-state caption (the pass-2 backdrop, task 190). **Frontend-only —
> no backend/API changes, no new dependencies.** Verified against the
> live dev tip (6432165) by this design pass. Acceptance criteria: §15.4
> (inline, per the §14.8 convention — no §8.1 addition). i18n delta:
> §15.3. Design instance `d3be32d9`, 2026-12-05. Superseded §14 points
> carry one-line "superseded by §15.x" notes in place.

### 15.0 Verification record (what the greeting retirement touches at 6432165)

- **The greeting merge** lives in `routes/harness/+page.svelte`:
  the `greetingVisible`/`greeting` deriveds (lines ~145–161) and the
  base-merge into `visibleTurns` — `{ kind: 'agent', id:
  'local-greeting', content: greeting }` prepended whenever the active
  session's history is empty (lines ~163–176). `agentGreeting` has
  exactly one caller: this merge.
- **The module** `apps/web/src/lib/notext/greeting.ts` exports
  `GREETING_EN` / `GREETING_RU` + `agentGreeting(agentName, locale)`
  ({name} interpolation) — the hardcoded seam, parity-test exempt.
- **The backdrop** `lib/components/notext/sessions/ChatEmptyState.svelte`
  renders BleakMascot 56px (idle, aria-hidden) + a caption derived from
  `translate($locale, 'nt.chat.empty.caption')`; overlay is `position:
  absolute; inset: 0; pointer-events: none; z-index: 0`.
- **The skeleton gate** `Transcript.svelte` — `loading && turns.length
  === 0 && !knownEmpty` — is NOT touched by this amendment (mechanism
  unchanged; only its §14.4.1 references in comments age out).
- **The caption key** `nt.chat.empty.caption`: `en.ts:787` ("No messages
  yet — say something below.") / `ru.ts:779`.
- **The tests** pinning the in-thread greeting —
  `tests/notext-greeting.test.ts` (module contract) and the §14.4.1
  describe block in `tests/notext-sessions-page.test.ts` ("greeting
  rendered like a regular agent reply") — are rewritten for the new
  behavior. **Sanctioned spec change** (Concept §15 point 1): the
  pass-2 greeting behavior is deliberately retired, so its tests are
  removed/rewritten, not treated as regressions.

### 15.1 Greeting removal — retirement surface + the caption module

- **Retirement surface (pinned):** the in-thread greeting merge in
  `+page.svelte` is removed — no synthetic agent turn of ANY kind is
  merged into `visibleTurns`. The deriveds `greetingVisible`/`greeting`
  and the `local-greeting` base-merge are deleted; `visibleTurns`
  becomes exactly the server/pending truth (`turns` + the optimistic
  pending bubble, unchanged merge rules). An empty session's transcript
  renders **zero turns**; the pass-2 rule "the greeting shows whenever
  the active session's persisted history is empty" is retired — new
  sessions start with an EMPTY thread, and the only onboarding content
  is the empty-state backdrop (§15.2).
- **Module repurpose (pinned):** `lib/notext/greeting.ts` is **renamed
  to `lib/notext/emptyStateCopy.ts`** and its agent-message role is
  deleted. New shape:
  ```ts
  export const CAPTION_EN = `…`;   // exact copy §15.2
  export const CAPTION_RU = `…`;
  export type EmptyStateLocale = 'en' | 'ru';
  export function emptyStateCaption(agentName: string, locale: EmptyStateLocale): string
  ```
  `emptyStateCaption` keeps the exact `{name}` → `agentName`
  interpolation; the old `GREETING_EN`/`GREETING_RU`/`agentGreeting`
  exports are deleted (no dead code). Header comment rewritten
  (DESIGN §15.1, Concept §15 point 4). **One named place — the owner's
  seam:** when a future API- or persona-provided caption replaces the
  constants, ONLY this module's internals change (fetch/config read
  instead of the constants) — **zero rendering-path changes**. The
  caption is local-only hardcoded copy, NOT persisted, NOT POSTed.
- **Consumer wiring:** `ChatEmptyState` gains a required
  **`caption: string` prop**; the page computes it —
  `caption={emptyStateCaption(agentName, $locale)}` — the same call-site
  pattern the greeting merge used, with the page as the module's ONLY
  consumer. The component stops calling `translate` for the caption
  (it has no agent name; §15.3). Everything else about the backdrop
  (positioning, z-order, mascot) is unchanged.
- **What stays in force from §14.4:** the state-B welcome-screen
  dissolution (the normal dialog view with zero sessions), the chip
  dissolution, the onboarding-module/key retirement, the "Sessions"
  button verdict (§14.4.2), the knownEmpty mechanism and skeleton gate
  (§14.4.2), and the first-message optimistic render (§14.4.3) — none
  of it depends on the greeting existing.

### 15.2 Caption copy + typography

> Superseded by §17.4 (pass 3, 2026-12-05): the three-line structure,
> the mid-dot example line and the copy below are REPLACED — the caption
> is ONE short cohesive piece with NO hyphens or dashes anywhere, and
> the mascot grows 56px → 96px.

The caption is now the **only onboarding surface**: short, friendly,
explains how to interact with the agent — what the user can ask (the
former suggested-question details as plain text) and how the
conversation works. `{name}` interpolation is used once (intro).

- **Exact EN copy** (one string, `\n` = explicit line break):
  `Hi — I'm {name}, your agent. Write below and press Enter — I'll answer right here.\nAsk me anything: who I am · what I can do · who lives on the A2A network — or whatever else is on your mind.\nShift+Enter adds a new line. Every chat in the Sessions list is a separate conversation with me.`
- **Exact RU copy:**
  `Привет! Я {name}, твой агент. Напиши ниже и нажми Enter — я отвечу прямо здесь.\nСпроси что угодно: кто я · что умею · кто живёт в сети A2A — или о чём угодно ещё.\nShift+Enter — новая строка. Каждый чат в списке «Сессии» — отдельный разговор со мной.`
- **Line treatment (pinned):** THREE logical lines inside ONE string,
  separated by `\n`; the example-questions line uses mid-dot separators
  (`·`) — NOT bullet characters — because the block is centered text and
  bullets fight centering. Rendered with `white-space: pre-line` on the
  existing single `<p class="empty-caption">` (markup unchanged: one
  `<p>`, no list markup, no sub-elements).
- **Typography (per the §2.2 tokens):** `.empty-caption` —
  `--nt-font-sans`, **14px** (body-small), weight **400**,
  **line-height 1.6** (multi-line body copy; §2.2 floors body at 1.5),
  color **`--text-secondary`** (`--text-tertiary` is banned for reading
  copy per §2.1 AA rule), `text-align: center`, `margin: 0`; no extra
  margins between the `\n` lines (pre-line renders them at the natural
  line-height). The block inherits `.empty-inner`'s existing
  `max-width: 480px` + `padding: var(--nt-space-6)`. Uniform 14px
  secondary is deliberate: it is a caption, not a heading — the mascot
  is the visual anchor, the copy is quiet support.
- **Spacing to the mascot:** `.empty-inner` gap changes
  `--nt-space-3` (12px) → **`--nt-space-4` (16px)** — the caption is now
  a multi-line block and needs the extra separation.
- **Overlay mechanics — unchanged from §14.4.2/task 190:** the caption
  block stays INSIDE the empty-state overlay — `position: absolute;
  inset: 0; pointer-events: none; z-index: 0`, centered via grid,
  painted UNDER the transcript — purely presentational, it never shifts
  or reflows the header, composer or any turn; on extremely short
  viewports the §14.4.2 decorative-overlap acceptance applies. The
  mascot stays BleakMascot **56px, idle, `aria-hidden`**; the caption
  is REAL readable text (not aria-hidden) inside the overlay.

### 15.3 i18n delta

Decision: **`nt.chat.empty.caption` is REPLACED (removed), not
re-valued.** The caption copy moves into `lib/notext/emptyStateCopy.ts`
(`CAPTION_EN`/`CAPTION_RU`) — the owner's single named module (Concept
§15 point 4). Justification: (a) the caption now carries `{name}`,
which the `nt.*` table cannot interpolate — the agent name lives at
page level; (b) a re-valued key would leave the caption's source split
between the i18n table and any future API/persona override, and the
owner pinned ONE place.

- **Multi-line inside one constant — pinned choice:** ONE string per
  locale with explicit `\n` breaks (§15.2), NOT a small key set
  (`caption.1/2/3` rejected): one string = one copy unit that a future
  API/persona value can replace wholesale with no assembly, no sub-key
  rendering logic, and no list markup — `white-space: pre-line` is the
  only rendering requirement.
- **Keys removed with the greeting retirement:** NONE beyond
  `nt.chat.empty.caption` — pass 2 (§14.5) already removed
  `nt.chat.onboard.*` and `nt.harness.welcome`; no other key references
  the greeting. No new keys.
- **Parity-test consequence:** the removal lands in BOTH dictionaries
  in one commit (parity test green); `lib/notext/emptyStateCopy.ts`
  inherits `greeting.ts`'s documented parity-test exemption — hardcoded
  copy deliberately outside `nt.*` (the §14.5 rule carries over
  verbatim, new module name).
- **Count: 0 new · 1 removed.** No consumer of the removed key is left
  behind (the component switches to the prop in the same change).

### 15.4 Regression pins + acceptance criteria

Regression pins (behavior that must NOT change):

- **Sessions with existing messages** render exactly as before — the
  greeting never appeared in a thread with turns, and now no greeting
  code exists at all; no turn list is affected by this amendment.
- **First-message optimistic render** (pass-2 §14.4.3 fix) unaffected —
  the pendingUser driver, the skeleton gate and the knownEmpty
  mechanism are untouched; the pending bubble merges the same way.
- **Empty-state backdrop** (task 190, §14.4.2) unchanged — same gate,
  same z-order, same mascot, same purely-presentational overlay; only
  its caption's source and copy change.
- **No API change** — §14.7's statement stands verbatim; the caption
  module performs NO fetch in this pass either.

Acceptance (tester-verifiable, numbered inline per the §14.8
convention — §15 adds no §8.1 items):

1. A session with existing messages renders exactly as before: the
   strings `local-greeting` and the symbols `GREETING_EN`/`GREETING_RU`
   /`agentGreeting`/`greetingVisible` appear NOWHERE in `src` (a sweep
   test pins zero matches), and no transcript with turns contains any
   synthetic greeting turn.
2. A fresh empty session — persisted-empty, or a just-created session
   through its loading window — renders ZERO turns: no in-thread
   message of any kind; the ONLY onboarding content is the backdrop
   (mascot + caption) behind the empty thread.
3. The backdrop mechanics are unchanged from §14.4.2/task 190:
   `position: absolute; inset: 0; pointer-events: none; z-index: 0`,
   centered; visible whenever the active session is known-empty
   (including a just-created session's loading window via `knownEmpty`);
   hidden the moment any persisted or optimistic turn exists; header,
   composer and any turns pixel-identical with it present or absent.
4. The caption renders the §15.2 copy VERBATIM for the active locale
   with `{name}` replaced by the active agent's name, as three centered
   lines (14px, `--text-secondary`, line-height 1.6, `pre-line`),
   ~16px below the 56px mascot, inside the pointer-events-none overlay;
   it is readable by screen readers (not `aria-hidden`).
   > Superseded by §17.4 (pass 3, 2026-12-05): ONE short cohesive
   caption (no hyphens or dashes, no three-line structure) under a
   96px mascot — the §17.4 copy verbatim replaces the §15.2 copy.
5. The caption copy lives in ONE module (`lib/notext/emptyStateCopy.ts`
   — `CAPTION_EN`/`CAPTION_RU`/`emptyStateCaption`) whose only consumer
   is the backdrop's `caption` prop; replacing the constants' source
   (future API/persona text) requires NO rendering-path change.
6. The first sent message (state-B create flow included) still renders
   immediately as the top-right user bubble in its final place — no
   skeleton ever replaces it during the create/post/refetch flight;
   "thinking…" sits directly beneath it; on failure the bubble drops
   and the retry path keeps the text in the composer (§14.8 item 16
   stands unchanged).
7. The retirement is dead-code-free: `lib/notext/greeting.ts` no longer
   exists (renamed); the pass-2 greeting tests are rewritten —
   `tests/notext-greeting.test.ts` becomes the `emptyStateCopy` module
   test (constants + `{name}` interpolation + locale selection), and
   the §14.4.1 describe block in `tests/notext-sessions-page.test.ts`
   is rewritten to §15 behavior (empty session → no turns + backdrop +
   caption; non-empty session → no greeting; caption not POSTed).
8. `nt.chat.empty.caption` is absent from BOTH dictionaries (parity
   test green, one commit); no other key added/removed/changed; no API
   endpoint added/changed/removed; no new dependency.

### 15.5 Summary for the worker prompt

- **Copy decisions:** the greeting's informational content becomes the
  empty-state caption — EN/RU pinned §15.2 (three `\n` lines, mid-dot
  example line, `{name}` once); one hardcoded string per locale in
  `lib/notext/emptyStateCopy.ts`; rendering via `white-space: pre-line`.
- **i18n delta:** remove `nt.chat.empty.caption` from BOTH dictionaries
  in one commit (0 new · 1 removed; parity test green);
  `emptyStateCopy.ts` is parity-test exempt (the §14.5 hardcode rule,
  new module name).
- **File-level change list:**
  1. `apps/web/src/lib/notext/greeting.ts` → RENAMED
     `apps/web/src/lib/notext/emptyStateCopy.ts`: `CAPTION_EN`,
     `CAPTION_RU`, `EmptyStateLocale`, `emptyStateCaption(agentName,
     locale)`; old `GREETING_*`/`agentGreeting` exports deleted.
  2. `routes/harness/+page.svelte` — delete the `greetingVisible` /
     `greeting` deriveds and the `local-greeting` base-merge in
     `visibleTurns` (it becomes `turns` + pending only); import
     `emptyStateCaption`; pass `caption={emptyStateCaption(agentName,
     $locale)}` to the backdrop.
  3. `lib/components/notext/sessions/ChatEmptyState.svelte` — add the
     required `caption: string` prop (drop the `translate` caption);
     `.empty-inner` gap `--nt-space-3` → `--nt-space-4`;
     `.empty-caption` gains `white-space: pre-line` + `line-height:
     1.6` (14px / `--text-secondary` / centered unchanged).
  4. `Transcript.svelte` — NO logic change (comment wording only).
  5. `lib/i18n/en.ts` / `ru.ts` — remove `nt.chat.empty.caption`.
  6. `tests/notext-greeting.test.ts` → rewritten/renamed for
     `emptyStateCopy`; the §14.4.1 describe block in
     `tests/notext-sessions-page.test.ts` rewritten to §15 behavior
     (sanctioned spec change).
- **Unchanged:** the backdrop gate/z-order and `knownEmpty` mechanism,
  the skeleton gate, the pendingUser first-message driver, the
  create-first flow, all API endpoints, no new dependencies.

---

## 17. UI/UX revision amendment pass 3 (owner §16, 2026-12-05)

> Source: Concept §16 (2026-12-05) — follow-up polish on passes 1–2,
> remaining unchecked items only; **§16 supersedes pass-2 §13–§15 where
> the two conflict** (superseded points carry one-line notes in place —
> the §14.3.5/§14.8.10 280px cap and the §15.2 caption structure are the
> two reversals). **Frontend-only — NO backend/API changes anywhere in
> this amendment.** Exactly ONE new runtime dependency is authorized:
> **markdown-it ^14** for the chat markdown (§17.6) — **authorized by
> the process (architect consult 71a7dbe1, press-start-2p precedent);
> NO sanitizer package.** Every §17.0 finding was verified against the
> live dev tip (10ead89) by this design pass. Acceptance criteria: §17.9
> (tester-verifiable, inline per the §14.8 convention). i18n delta:
> §17.8. Design instance `bfb5bd00`, 2026-12-05.

### 17.0 Verification record (what the live surfaces look like at dev tip 10ead89)

Evidence-based starting points — the worker starts from these, not from
assumptions:

1. **The copy icons that scroll away (§17.1).** Both modals use the
   SAME construction. `JsonModal.svelte:73`:
   `<pre class="json">{json}<span class="copy-slot"><IconCopyButton value={json} /></span></pre>`
   with `.json { position: relative; …; max-height: 50vh; overflow:
   auto; padding-bottom: 40px }` and `.copy-slot { position: absolute;
   right: var(--nt-space-2); bottom: var(--nt-space-2) }`.
   `PromptPreviewModal.svelte:106/152–174` is byte-equivalent
   (`pre.prompt`, same styles, same slot). **Why it scrolls: the `pre`
   is BOTH the scroll container AND the positioning ancestor — an
   absolutely positioned child of a scrollable element is placed
   against its content box and travels with the scrolled content (the
   slot also lives inside the pre, at the end of the content).** The
   pass-1 `padding-bottom: 40px` reservation only keeps the last line
   clear at rest; it does not pin anything. The kit
   `IconCopyButton.svelte` (28px ghost button, 16px stroke glyph,
   native `title` + `aria-label`, green check ~1.5 s + one
   `role="status"` announce) is correct and is REUSED unchanged.
2. **The mobile user block (§17.2a).** `HarnessSidebar.svelte:214–246`:
   `.user-block` renders two 36px circle buttons STACKED VERTICALLY
   (`display: grid; justify-items: center; gap: var(--nt-space-2)` —
   log-out icon on top, avatar below), shown only ≤767px
   (`.chip-slot` — the desktop `UserChip` — is hidden on mobile and the
   block hidden on desktop). Desktop reference arrangement:
   `UserChip.svelte:21–48` — ONE flex row, avatar (24px) → login →
   28px ghost log-out at the right end.
3. **The "Sessions" button and its keys (§17.2b).** The panel's nav
   item is `<a href="/harness">` labeled by **`nt.shell.nav.sessions`**
   (EN "Sessions" / RU "Сессии", `en.ts:688`, `ru.ts:680`) — this is
   the button the owner means. The LOWER label is a DIFFERENT key:
   **`nt.shell.sessions.label`** (EN "Sessions" / RU "Сессии",
   `en.ts:691`, `ru.ts:683`) — the uppercase 12px area-label above the
   saved-sessions list (`<p class="area-label">`). **No key collision
   exists today** (two separate keys already), BUT `nt.shell.nav.sessions`
   has a SECOND consumer: the `/harness` document title
   (`routes/harness/+layout.svelte:280` — "Sessions · notext"). So the
   fix is a **NEW key for the button**, not a re-value (§17.2b) — the
   old key stays on the title (and the lower label keeps its own key
   untouched).
4. **TokenReveal current state (§17.3).** `TokenReveal.svelte`:
   the token field is the click-to-copy `<button class="token-field">`
   — `display: inline-flex; align-items: center; gap: var(--nt-space-2);
   width: 100%; max-width: 280px` with
   `@media (max-width: 479px) { .token-field { max-width: none } }`
   (lines 180–197) — the pass-2 §14.3.5 cap, the regression the owner
   reports. The inline row carries the monospace token (12.5px, the
   flexible item) and the 16px row-end icon (copy glyph at rest → green
   checkmark persisting after the first copy). The two CTAs NEVER share
   a row today: the green "Copy" `<button class="copy">` is a direct
   grid child of `.reveal` (its own row), and the blue "Go to chat"
   `<a class="cta primary">` sits alone inside
   `.ctas { display: flex; flex-wrap: wrap; gap: var(--nt-space-3) }`
   (lines 137–142, 256–260). The machine state
   (`revealed → copied-flash → copied`; no in-view masking; re-copy
   allowed; mask only on unmount) is the pass-2 §14.3 behavior and is
   NOT touched by this pass. `tests/notext-reveal.test.ts:236` pins the
   280px cap ("§14.3.5: the display field is capped at 280px") — a
   sanctioned rewrite in this pass.
5. **ChatEmptyState current state (§17.4).**
   `ChatEmptyState.svelte:31–36`: `<BleakMascot size={56} idle />` +
   `<p class="empty-caption">{caption}</p>`; `.empty-inner` grid, gap
   `--nt-space-4` (16px), `max-width: 480px`; `.empty-caption` 14px /
   400 / line-height 1.6 / `--text-secondary` / centered /
   `white-space: pre-line`. Caption source:
   `lib/notext/emptyStateCopy.ts` — `CAPTION_EN` / `CAPTION_RU` (the
   §15.2 three-line strings with mid-dots and em dashes) +
   `emptyStateCaption(agentName, locale)` ({name} once); wired at
   `routes/harness/+page.svelte:551`
   (`caption={emptyStateCaption(agentName, $locale)}`). The backdrop
   gate (`emptyStateVisible`, §14.4.2/§15), the z-order (backdrop at
   `z-index: 0` UNDER the transcript's `z-index: 1`) and the
   pointer-events-none overlay are unchanged in this pass.
   `tests/notext-empty-state-copy.test.ts` pins the §15.2 copy
   verbatim (three `\n` lines, the mid-dot example line) — a sanctioned
   rewrite in this pass.
6. **MessageTurn current state (§17.5–§17.6).**
   `MessageTurn.svelte:20–31`: user branch
   `<div class="user" title={timestamp}><p class="text">{content}</p></div>`;
   agent branch `<div class="agent" title={timestamp}><span
   class="avatar"><GradientLogo size={20} /></span><p
   class="text">{content}</p></div>`. `.text` (both): 15px sans,
   line-height 1.5, `white-space: pre-wrap; word-break: break-word`;
   the user text is a bubble (`--bg-overlay`, 1px border, radius 12px,
   `max-width: 70%` — 85% mobile); agent text is a full-width
   left-anchored block beside the avatar (20px gradient logo, purple
   ring). The `content` prop is the RAW turn string rendered by plain
   text interpolation (no rendering path today). `Transcript.svelte`
   maps every persisted/optimistic turn to `MessageTurn
   kind/content`; **no copy affordance exists on any turn.** The
   Composer is plain text and stays untouched.

### 17.1 Agents — pinned copy icons (View JSON + prompt preview)

> SUPERSEDED in part by §25.1 (pass 11, 2026-12-09): the card's View-JSON
> BUTTON is removed — the JsonModal opens from the @{slug} click instead;
> this section's pinned copy-icon mechanism stands unchanged for both
> modals.

**Mechanism (pinned): restructure so the icon anchors to a
NON-scrolling wrapper; the scroll container becomes an INNER element.**
`position: sticky` was considered and rejected: a sticky slot inside
the pre participates in the text flow (it would reserve a line at the
content end and behaves inconsistently for the horizontal axis); the
wrapper restructure is deterministic in both axes.

New structure (both modals, identical):

```html
<div class="code-wrap">   <!-- position: relative — NEVER a scroll container -->
  <pre class="code">…the JSON / prompt text…</pre>
  <!-- the pre: unchanged styles EXCEPT it loses position:relative and
       padding-bottom:40px — it keeps max-height: 50vh; overflow: auto;
       padding: var(--nt-space-3) -->
  <span class="copy-slot"><IconCopyButton value={…} /></span>
  <!-- position: absolute; right: var(--nt-space-2);
       bottom: var(--nt-space-2); z-index: 1 -->
</div>
```

- `.copy-slot` moves OUT of the `pre` into the wrapper. Because the
  wrapper never scrolls, the icon is pinned to the block's bottom-right
  corner permanently — the content scrolls UNDER it (overlap is
  expected and acceptable per owner §16.5; no backdrop, no scrim, no
  reserved padding is added back).
- **The pass-1 `padding-bottom: 40px` reservation is REMOVED** from
  both pres (it existed only to keep text clear of an icon that used to
  sit in the scrolled flow; the full `max-height: 50vh` is restored to
  content).
- **Everything about the icon itself is UNCHANGED (§13.0 carries
  over):** the kit `IconCopyButton` is reused as-is — 28px ghost, 16px
  glyph, native `title` + `aria-label` (default `nt.common.copy`),
  green check ~1.5 s + one `role="status"` announce, blocked clipboard
  fails silently. Same position (bottom-right corner of the block,
  `--nt-space-2` insets). `z-index: 1` pinned on the slot (above the
  scrolled text; cosmetic — the text is inside the pre's stacking
  context — but pinned so no future z-fiddling regresses it).
- **JsonModal:** copies the pretty-printed JSON (`value={json}`,
  unchanged). **PromptPreviewModal:** copies the assembled persona text
  (`value={prompt}`); its loading/error phases render the note `<p>` as
  today (no pre, no icon when not `ready`).
- Keyboard: the icon stays in tab order after the pre (DOM order: pre →
  slot); scrolling the pre never moves or hides it. Focus ring per §7.

### 17.2 Panel user-row + New chat

**(a) Mobile slide-out panel — the user icons on ONE row.**

- `.user-block` (the ≤767px-only block at the panel's bottom) changes
  from the vertical grid to a single horizontal row that mirrors the
  desktop design's arrangement (`UserChip`: avatar first, log-out at
  the row's right end):
  `display: flex; align-items: center; justify-content: center; gap:
  var(--nt-space-2)` — **avatar (36px circle) LEFT, log-out icon (36px
  circle) RIGHT**, one line.
- **Still centered relative to the PANEL** (the §14.2.4 rule — the
  block is centered within the panel's width, not the screen; on mobile
  it remains at the bottom of the drawer).
- Everything else unchanged: 36px circles, ghost hover
  (`--bg-overlay`), §7 focus rings, `title`/`aria-label` =
  `nt.shell.user.logout` / `nt.shell.nav.settings`, instant logout
  (`logoutSession()`, no confirm), avatar → Settings. The desktop
  `UserChip` and the `.chip-slot`/`.user-block` breakpoint visibility
  are untouched.

> Superseded by §18.4 (pass 4, 2026-12-06): the phone drawer's user
> block is replaced by the exact desktop UserChip copy (nickname
> included) — this one-row 36px-circle arrangement retires.

**(b) The panel's "Sessions" button → "New chat".**

- **Key resolution (no blind re-value):** the button's label key
  `nt.shell.nav.sessions` is ALSO the `/harness` document title
  (§17.0.3). Re-valuing it would rename the page title to "New chat ·
  notext" — wrong. **Fix pinned: a NEW key `nt.shell.nav.newchat`**
  (EN **"New chat"** / RU **"Новый чат"**) consumed by
  `HarnessSidebar`'s nav item; **`nt.shell.nav.sessions` STAYS** on the
  document title; **`nt.shell.sessions.label` STAYS verbatim**
  ("Sessions" / "Сессии") on the lower list label — exactly the owner's
  split (§16.2.2).
- Behavior UNCHANGED: the item is still the plain `<a href="/harness">`
  (navigate; auto-select the newest session, or render the empty thread
  + composer when none — the composer's first Enter runs the
  create-first flow, which IS the new-chat action). Icon, active state,
  `aria-current` mechanics unchanged. The rename applies at BOTH
  breakpoints (one shared panel component — consistent surfaces by
  construction).

### 17.3 Token revert + button row

> **AMENDED (2026-12-10):** the file/ filename rules here are REUSED by
> the Tokens block's Export action (§26.3, pass 12).

**(a) REVERT the 280px cap (owner §16.3.1 — supersedes §14.3.5).**

- Delete `max-width: 280px` from `.token-field` AND delete the now
  redundant `@media (max-width: 479px) { .token-field { max-width:
  none } }` block. The field keeps `width: 100%` — **the same full
  width of the form column as every other element in the reveal card**
  (the title, the warning line and the buttons already span the card's
  content width; the token field now matches them at every viewport).
- The **inline copy icon on the token line STAYS exactly as §14.3.4
  pinned**: the 16px glyph at the row's right end, vertically centered
  (copy glyph at rest → green checkmark persisting while the form is
  open), the whole field remains the click-to-copy `<button>`
  (`aria-label` = `nt.reveal.copy`, Enter/Space, §7 ring). The token
  may render on one line or wrap (`overflow-wrap: anywhere` stays).
- Pass-2 unmask behavior PRESERVED (§14.3): the token stays visible and
  selectable after a copy, "Copy" reads "Copied" and stays enabled
  (re-copy allowed), no in-view masking, the token becomes unviewable
  only by leaving the form (memory-only, `destroy()` on unmount).

**(b) "Copy" + "Go to chat" on ONE row (owner §16.3.2).**

- New wrapper `.actions { display: flex; align-items: center; gap:
  var(--nt-space-3) }` containing BOTH the green "Copy" button and the
  blue "Go to chat" link (the old `.ctas` wrapper is replaced; the
  Copy button stops being a direct grid child of `.reveal`).
- **Desktop ≥480px: NATURAL content widths** — each button sizes to
  its label, left-aligned row. (Pinned choice: natural widths keep the
  GitHub hierarchy honest on a roomy desktop form; equal widths are
  mandated only where the owner specified them.)
- **Narrow <480px (`@media (max-width: 479px)` — the TokenReveal
  media-query convention already in this file): the row stacks
  (`flex-direction: column`) and BOTH buttons take `width: 100%` —
  EQUAL widths**, one under the other ("Copy" on top, "Go to chat"
  below, DOM order).
- Both keep `min-height: var(--nt-control-h)`, the §2.4 filled styles
  (green / blue), hover states and §7 focus rings.

### 17.4 Empty-state — bigger mascot, rewritten caption

> Superseded by §20.3 (pass 6, 2026-12-06): the §17.4 caption copy (the
> A2A-network framing and the `{name}` interpolation) is REPLACED by the
> owner's §19.3 caption with the interactive random question slot; the
> 96px mascot and the overlay mechanics carry over unchanged. Pass 7
> (§21, 2026-12-07) further supersedes the overlay z-order recorded here
> ("`z-index: 0` under the transcript") — the backdrop now paints and
> hit-tests ABOVE the transcript (§21.1).

- **Mascot 56px → 96px** (`<BleakMascot size={96} idle />`).
  Justification: the owner asks only "bigger"; 96px (≈1.7×) reads as a
  deliberate centerpiece on the canvas without approaching the
  transcript's content scale — and stays a purely presentational
  decorative element (`aria-hidden`, no theme tokens of its own). The
  overlay mechanics are UNCHANGED: absolute `inset: 0`,
  `pointer-events: none`, `z-index: 0` under the transcript, grid
  centered; `.empty-inner` keeps gap `--nt-space-4` and
  `max-width: 480px`.
- **Caption REWRITE — reverses §15.2** (the three-line structure, the
  mid-dot example line and the §15.2 copy are retired). Owner rules
  (§16.4.2): the caption must be **small**, explain **what this chat is
  for (finding other agents on the network)**, use **NO hyphens or
  dashes** (no `-`, `–`, `—`, and no mid-dot `·` separators), and read
  as **ONE cohesive short piece** (single line or two — pinned here as
  ONE flowing paragraph with NO `\n` in the constants; the
  `white-space: pre-line` property is kept but is inert without
  breaks).
- **Exact EN copy (one string):**
  `This is where you talk with {name}. Your agent listens here and can
  help you find other agents on the A2A network. Write below to begin.`
- **Exact RU copy (one string):**
  `Здесь вы говорите с {name}. Ваш агент слушает здесь и поможет найти
  других агентов в сети A2A. Напишите ниже, чтобы начать.`
  (Both verified character-by-character: no hyphen, en/em dash or
  mid-dot anywhere; `{name}` interpolated once.)
- **Typography carries over from §15.2 except the line structure:**
  `.empty-caption` stays 14px / weight 400 / line-height 1.6 /
  `--text-secondary` / centered ("small" = the established 14px body-
  small scale). Real readable text (NOT `aria-hidden`).
- **Update `CAPTION_EN` / `CAPTION_RU` in place** in
  `lib/notext/emptyStateCopy.ts` (header comment re-pointed to §17.4);
  the `emptyStateCaption(agentName, locale)` seam and its single
  consumer (the page → `ChatEmptyState`'s `caption` prop) stay; the
  single-copy-source rule stays; the module stays OUTSIDE the `nt.*`
  table with the documented parity-test exemption (§15.3 rule). The
  caption is NOT persisted, NOT POSTed.

### 17.5 Agent-message copy icon

- **Placement (pinned):** a copy icon at the BOTTOM of the message
  text, aligned with the text's LEFT edge — inside the agent turn,
  below the text (agent turns are full-width left-anchored text blocks,
  not boxed bubbles; "inside the bubble" = inside the turn's text
  column). Structure: the agent branch wraps text + icon in a text
  column so the icon left-aligns with the TEXT edge (not the avatar):
  `<div class="text-col"><div class="text md">…</div><span
  class="copy-row"><IconCopyButton value={content} /></span></div>`;
  `.copy-row { margin-top: var(--nt-space-1) }` (4px — the button's own
  hit area supplies the visual padding).
- **Style: REUSE the kit `IconCopyButton` unchanged** (28px ghost,
  16px glyph, §13.0) — no smaller variant is invented; consistency with
  the block copy icons beats novelty, and the component already carries
  the full feedback/announce/keyboard contract.
- **Copy source (pinned): `value` = the turn's RAW SOURCE string**
  (`turn.content`, passed down through `Transcript` as a prop) — never
  a DOM read-back, never the rendered HTML (§17.6). Pasting shows the
  original markdown source.
- **Agent messages ONLY** (owner §16.4.3); user turns get NO copy icon
  (pinned: the user's own text is still in the composer — an icon there
  adds noise with no need; the owner's text names agent messages only).
- **Feedback per the §6/§13.0 pattern:** green check ~1.5 s + one
  `role="status"` announce; **tooltip label = NEW key
  `nt.chat.copy_message`** (EN "Copy message" / RU "Скопировать
  сообщение" — a whole-reply copy deserves the specific label,
  `nt.common.copy`'s bare "Copy" would not say what is copied);
  keyboard accessible (real `<button>`, Enter/Space, §7 ring). Purely
  additive: the icon participates in the turn's flow (no overlay, no
  geometry change to the text or neighboring turns).

### 17.6 Markdown rendering in chat

**Authorization (recorded verbatim from the consult record):**
*markdown-it ^14 authorized by the process (architect consult 71a7dbe1,
press-start-2p precedent)* — the ONLY new runtime dependency (apps/web);
**NO sanitizer package.** Consult rationale: `html: false` gives
escape-by-construction with a decade of parser auditing behind Markdown
edge cases; a hand-rolled subset would be bespoke bug rounds; DOMPurify
adds ~22KB + a second audit surface without being required.

- **Module (pinned): `lib/notext/markdown.ts`, exporting
  `renderMarkdown(src: string): string`** — a module-level singleton
  `MarkdownIt` instance configured once; imported ONLY by `MessageTurn`
  (stays inside the `/harness` chunk).
- **Config EXACTLY:** `new MarkdownIt({ html: false, linkify: true,
  breaks: true, typographer: false })` plus:
  - **`validateLink` override:** allow ONLY `http:`, `https:`,
    `mailto:` and relative URLs. `javascript:` / `vbscript:` /
    `file:` / `data:` are blocked — markdown-it normalizes schemes
    (case, entities, whitespace/control chars) before the check, so
    obfuscated schemes are covered by the override running on the
    normalized value.
  - **Image renderer override:** image markdown renders as ALT TEXT
    (plain text; rendered as a link when the URL is meaningful) — **no
    `<img>` element, no remote fetch, ever**.
  - **No `target="_blank"` anywhere** (links open same-tab; no rel
    machinery).
- **Integration:** in `MessageTurn`, BOTH branches' `.text` becomes
  `<div class="text md">{@html html}</div>` with
  `html = $derived(renderMarkdown(content))`. **Bubble geometry
  untouched:** the user bubble keeps `max-width: 70%` (85% mobile),
  its bg/border/radius/padding; the agent block keeps its avatar row
  and measure.
- **Scoped `.md` styles** (Svelte-scoped, notext tokens only — the §2
  guard applies):
  - margin normalization: `.md > :first-child { margin-top: 0 }`,
    `.md > :last-child { margin-bottom: 0 }`; paragraph spacing
    `--nt-space-2` (8px);
  - **headings h1–h6 ALL capped at 15px / weight 600** — at or below
    the 15px bubble scale, so a heading can never blow up the bubble
    (semibold distinguishes it from the 400 body);
  - inline `code`: `--nt-font-mono` 13px on `--bg-canvas`, 1px
    `--border-muted`, radius 4px, padding 0 4px; fenced blocks `pre`:
    mono 12.5px on `--bg-canvas`, 1px `--border-muted`, radius, padding,
    **`overflow-x: auto`** (long lines scroll inside the block — they
    can never widen the bubble);
  - blockquote: 1px left border `--border-default`, `--text-secondary`,
    padding-left 12px;
  - links: `--accent-blue`, underlined; lists keep native markers with
    `padding-left: 20px`;
  - `overflow-wrap: break-word` retained on the container.
- **`white-space: pre-wrap` is REMOVED from the markdown container**
  (`white-space: normal`) — `breaks: true` replaces it: a single `\n`
  renders as a line break, a blank line starts a new paragraph.
  Deliberate style delta vs the old pre-wrap (recorded): previously
  EVERY newline was a hard break of raw text; now single newlines still
  break (breaks: true) while markdown block syntax (lists, fences,
  headings, blockquotes) controls the structure.
- **The chat INPUT box stays plain text (owner §16.4.4):** the Composer
  is untouched — no markdown preview, no rendering in the field; typed
  `**x**` stays literal in the input and only renders once displayed.
- **Copy actions take the RAW SOURCE (owner §16.4.4):** §17.5's icon
  copies `turn.content` directly; no copy path ever reads the rendered
  DOM.
- **Safety is a HARD acceptance criterion.** The consult's mandatory
  test list (recorded verbatim): *"script/img/iframe/svg/style escaped;
  javascript:/vbscript:/file:/data: blocked incl. obfuscated schemes;
  no on\* attributes; quote-injection titles escaped; no <img>; allowed
  schemes render; code containing HTML escaped; escapes/unbalanced
  markers literal; breaks:true newline behavior; copy parity = raw
  source; bubble layout regression; 100KB smoke"* — itemized as the
  following **13 mandatory tests** (all must be green):

  1. A `<script>` payload in a message renders ESCAPED (visible text,
     never executes).
  2. An `<img>` tag in a message renders ESCAPED (visible text).
  3. An `<iframe>` tag renders ESCAPED (visible text).
  4. An `<svg>` payload renders ESCAPED (visible text).
  5. A `<style>` tag renders ESCAPED (visible text).
  6. `javascript:` / `vbscript:` / `file:` / `data:` hrefs are BLOCKED,
     including obfuscated schemes (mixed case, HTML entities, control-
     character padding) — no link is emitted with a disallowed scheme.
  7. No `on*` event-handler attribute ever reaches the output HTML.
  8. Quote-injection link titles are escaped (attribute-breaking `"`
     payloads cannot escape the href/title attribute).
  9. NO `<img>` element ever reaches the output — image markdown
     renders alt text as plain text (the image renderer override).
  10. Allowed schemes (`http`, `https`, `mailto`, relative) render as
      working links.
  11. Code blocks and inline code containing HTML render the HTML
      ESCAPED (literal source visible inside the code styling).
  12. Markdown backslash escapes AND unbalanced/broken markers (unclosed
      fences, stray `*`, dangling `[`) render LITERAL without throwing.
  13. `breaks: true` newline behavior: a single `\n` → line break, a
      blank line → a new paragraph.
  14. *(integration, from the same consult list)* **Copy parity** — the
      copy affordance yields the turn's RAW SOURCE string, never the
      rendered HTML (pairs with §17.9 item 16).
  15. *(integration)* **Bubble layout regression** — rendered elements
      never break the bubble geometry (desktop + phone viewports).
  16. *(integration)* **100KB smoke** — a ~100KB mixed-Markdown
      document renders with bounded cost (no hang, no unbounded node
      growth).

  (Items 1–13 are the consult's thirteen; 14–16 are the consult's three
  integration clauses, kept adjacent so the list is executed as one
  suite in `tests/notext-markdown.test.ts`.)

### 17.7 Cross-cutting pattern codification (Concept §6 additions)

The three new cross-cutting patterns the owner introduced in §16 are
codified as §1.2/Concept-§6-style pattern entries (later passes and
workers read them HERE, with pointers into this amendment):

- **Pinned copy icons (§17.1):** inside a scrollable content block
  (View JSON, prompt preview), the copy icon is anchored to the
  block's NON-scrolling wrapper at its bottom-right corner while the
  content scrolls underneath; overlap of content under the icon is
  expected and acceptable; style, position, tooltip, keyboard and copy
  feedback are the normal §13.0 icon-button contract. Never anchor a
  pinned icon inside the scroll container itself.
- **Markdown in chat (§17.6):** rendered messages — agent replies AND
  the displayed user message — render Markdown; the chat input stays
  plain text; copy actions take the raw source, never the rendered
  HTML; rendering is escape-by-construction (`html: false` +
  `validateLink` + image override) and must not alter the bubble
  layout or message styles. The renderer is the one authorized
  dependency (markdown-it ^14; no sanitizer package).
- **Drawer user-row (§17.2a):** the mobile drawer's bottom user block
  places the avatar and the log-out icon on ONE horizontal row —
  mirroring the desktop chip's left-to-right arrangement — centered
  relative to the PANEL, not the screen.

### 17.8 i18n delta table (§6.2 addition)

Status: NEW / RE-VALUED / REMOVED (both dictionaries, one commit — the
parity test covers new + re-valued).

| Key | Status | EN | RU |
| --- | --- | --- | --- |
| `nt.shell.nav.newchat` | NEW | New chat | Новый чат |
| `nt.chat.copy_message` | NEW | Copy message | Скопировать сообщение |
| `nt.shell.nav.sessions` | kept | (unchanged — stays ONLY on the `/harness` document title; the nav button switches to `nt.shell.nav.newchat`) | (unchanged) |
| `nt.shell.sessions.label` | kept | (unchanged — the lower list label stays "Sessions") | (unchanged) |
| `nt.common.copy` / `nt.settings.copied` | kept | (reused by the pinned + turn copy icons — no new keys) | (reused) |

- **The empty-state caption is NOT an `nt.*` key** — it is re-valued in
  place inside `lib/notext/emptyStateCopy.ts` (`CAPTION_EN` /
  `CAPTION_RU`, §17.4), which inherits the documented parity-test
  exemption (the §15.3 rule; the module stays the single copy source).
- **Count: 2 new · 0 re-valued · 0 removed** (in `nt.*`). Consumers of
  no key die; `nt.shell.nav.sessions` keeps its remaining consumer
  (the document title).

### 17.9 Acceptance criteria (pass 3 — tester-verifiable)

**Pinned copy icons (§17.1):**
1. In BOTH the "View JSON" modal and the "Selected prompt preview"
   modal, the copy icon sits at the block's bottom-right corner and
   does NOT move when the JSON/prompt content is scrolled to its end
   (and back) — the content scrolls under it (overlap visible and
   accepted).
2. The icon keeps the §13.0 contract exactly: same 28px ghost style,
   same position/size, native tooltip + `aria-label`, Enter/Space
   activation, §7 focus ring, green check ~1.5 s + one "Copied"
   announce; the copied value is still the full pretty-printed JSON /
   assembled persona text.
3. No reserved bottom padding remains on the blocks (the full
   `max-height: 50vh` serves content); keyboard focus reaching the pre
   then Tab reaches the icon.

**Panel user-row + New chat (§17.2):**
4. Below 768px the drawer's bottom user block renders the avatar and
   the log-out icon on ONE horizontal row (avatar left, log-out
   right), centered relative to the PANEL; logout and avatar→Settings
   work as before; the desktop UserChip is unchanged.
5. The panel nav button reads "New chat" (RU "Новый чат") at BOTH
   breakpoints; the lower uppercase list label still reads "Sessions"
   (RU "Сессии"); the `/harness` document title still reads
   "Sessions · notext" (the old key untouched on the title).
6. `nt.shell.nav.newchat` and `nt.chat.copy_message` exist in BOTH
   dictionaries with the §17.8 values (parity test green); no other
   key added/removed/re-valued.
7. Pressing the renamed button still only navigates to `/harness` (no
   session is created by the press; the composer's first Enter runs
   the unchanged create-first flow).

**Token revert + button row (§17.3):**
8. The token display block is the FULL width of the form column at
   every viewport — no 280px cap at any width (the
   `tests/notext-reveal.test.ts` 280px assertions are rewritten to
   full-width assertions; a sanctioned spec change).
9. The inline copy icon stays ON the token line (16px, row's right
   end, copy glyph → green checkmark persisting); the whole field
   remains click-to-copy with the §7 ring.
10. Desktop: "Copy" (green) and "Go to chat" (blue) sit on ONE row,
    gap 12px, natural widths, left-aligned. Below 480px they stack one
    under the other with EQUAL widths (both `width: 100%`), "Copy" on
    top. Verified at both desktop and narrow phone viewports.
11. The unmask behavior is unchanged: after a copy the token stays
    visible/selectable, "Copy" reads "Copied" and stays enabled
    (re-copy allowed), no masked render while mounted, and the token
    becomes unviewable only by leaving the form.

**Empty state (§17.4):**
12. The mascot renders at 96px (was 56px), idle animation,
    `aria-hidden` decorative; the overlay stays purely presentational
    (absolute, pointer-events none, under the transcript) — header,
    chip row and composer pixel-identical with it present or absent.
13. The caption renders the §17.4 copy VERBATIM for the active locale
    with `{name}` replaced by the agent's name — as ONE cohesive
    paragraph (no forced line breaks), 14px `--text-secondary`,
    centered; the RENDERED string (with the name interpolated)
    contains NO hyphen `-`, en dash, em dash or mid-dot `·` character
    in either locale.
14. The copy lives ONLY in `lib/notext/emptyStateCopy.ts`
    (`CAPTION_EN`/`CAPTION_RU` updated in place; the §15.2 strings are
    gone); the `emptyStateCaption` seam and single consumer are
    unchanged; `tests/notext-empty-state-copy.test.ts` is rewritten to
    the §17.4 copy (a sanctioned spec change).

**Agent-message copy icon (§17.5):**
15. EVERY agent message renders a copy icon BELOW its text, aligned
    with the text's LEFT edge; user messages render NO copy icon; the
    icon adds no layout change to the text or neighboring turns.
16. Activating it (mouse, Enter, Space) copies the message's RAW
    SOURCE text — pasting into a plain editor reproduces the original
    markdown source, never the rendered HTML; feedback = green check
    ~1.5 s + one "Copied" announce; tooltip/aria-label =
    "Copy message" / "Скопировать сообщение".

**Markdown (§17.6):**
17. Agent replies AND displayed user messages render Markdown
    (headings, bold/italic, lists, inline/fenced code, links,
    blockquotes); headings never exceed the 15px bubble scale; long
    code lines scroll horizontally inside their block (no bubble
    widening, no page horizontal scroll at desktop or phone widths).
18. The chat input (Composer) remains plain text — typed markdown
    syntax stays literal in the field and renders only once the
    message is displayed.
19. The §17.6 mandatory test suite is green: the 13 XSS/safety tests
    (items 1–13) plus copy parity (raw source), bubble-layout
    regression and the 100KB smoke — XSS safety is a HARD criterion;
    any red item blocks the merge.
20. `white-space: pre-wrap` no longer exists on the markdown container
    (single `\n` breaks, blank line = paragraph); the deliberate style
    delta is documented in the code comment.

**Cross-cutting (§17.7–§17.8):**
21. The only new runtime dependency in the diff is `markdown-it` ^14
    (no sanitizer package, no other additions); it is imported only by
    `MessageTurn`'s chunk (`lib/notext/markdown.ts`).
22. No API endpoint added/changed/removed; no visual change outside the
    four touched areas (Agents modals, panel/drawer, token reveal,
    Sessions view); mobile verified at a phone viewport (drawer user
    row, New chat label, token stack); all §17.8 key changes land in
    both dictionaries in one commit.

### 17.10 Summary + recommended task slicing

**Key decisions (compact):**
- **§17.1 icon-fix mechanism:** restructure — scrollable `pre` becomes
  an INNER element of a new `position: relative` wrapper; the
  `IconCopyButton` is absolutely positioned against the WRAPPER
  (bottom-right, `z-index: 1`); the 40px `padding-bottom` reservation
  is deleted; §13.0 style/feedback unchanged; overlap accepted.
- **§17.2:** mobile user block = one flex row (avatar left, log-out
  right), still panel-centered; nav "Sessions" button → NEW key
  `nt.shell.nav.newchat` ("New chat" / "Новый чат") because
  `nt.shell.nav.sessions` also feeds the document title; the lower
  "Sessions" label (`nt.shell.sessions.label`) untouched.
- **§17.3:** 280px cap REVERTED (full-width field, redundant <479px
  query deleted; inline icon row stays); "Copy"+"Go to chat" on one
  flex row, natural widths ≥480px, equal-width stack <480px; unmask
  behavior untouched.
- **§17.4:** mascot 96px; caption = ONE cohesive paragraph, no
  hyphens/dashes/mid-dots, EN `This is where you talk with {name}.
  Your agent listens here and can help you find other agents on the
  A2A network. Write below to begin.` / RU `Здесь вы говорите с
  {name}. Ваш агент слушает здесь и поможет найти других агентов в
  сети A2A. Напишите ниже, чтобы начать.` — updated in place in
  `emptyStateCopy.ts`.
- **§17.5:** agent-turn copy icon below the text, left-aligned to the
  text edge (kit `IconCopyButton` reused, 28px), copies the RAW source
  string; agent messages only; tooltip key `nt.chat.copy_message`.
- **§17.6:** markdown-it ^14 (authorized, consult 71a7dbe1, no
  sanitizer); `lib/notext/markdown.ts` `renderMarkdown`; pinned config
  + validateLink + image override + no target=_blank; `.text` →
  `.text md` with `{@html}` in BOTH branches; pre-wrap removed
  (breaks:true replaces it); Composer stays plain; 13+3 mandatory
  tests, XSS safety hard.
- **i18n delta:** 2 new keys (`nt.shell.nav.newchat`,
  `nt.chat.copy_message`), 0 re-valued, 0 removed; the caption lives
  outside `nt.*` (parity exemption).
- **Package authorization:** exactly one — markdown-it ^14.

**Recommended task slicing (for the worker round — the architect owns
the actual TZ split):**
1. **Task A — pinned copy icons (§17.1):** restructure `JsonModal` +
   `PromptPreviewModal`; no i18n, no tests beyond keeping the modals'
   suites green (add the scroll-pin assertions).
2. **Task B — panel polish (§17.2):** `.user-block` row + the newchat
   key swap in `HarnessSidebar` (+§17.8 keys); shell tests updated.
3. **Task C — token revert + CTA row (§17.3):** `TokenReveal` cap
   revert + `.actions` row; rewrite the 280px test assertions
   (sanctioned).
4. **Task D — empty-state (§17.4):** mascot 96px + caption rewrite in
   `emptyStateCopy.ts`; rewrite `tests/notext-empty-state-copy.test.ts`
   (sanctioned).
5. **Task E — chat markdown + turn copy icon (§17.5–§17.6, one worker
   — same files):** `lib/notext/markdown.ts` + `MessageTurn`
   integration + `.md` scoped styles + the turn copy icon +
   `tests/notext-markdown.test.ts` (the 16-item suite).

A/B/C/D are independent and can run in parallel; E is the only
dependency-bearing round (it needs markdown-it authorized — already
granted) and should land last. Single CI gate per feat branch as
usual; land on handover.

---

## 18. UI/UX revision amendment pass 4 (owner §17, 2026-12-06)

> Source: Concept §17 (2026-12-06) — polish + small-feature round on
> passes 1–3, remaining unchecked items only; **§17 supersedes §13–§17
> where the two conflict** (the superseded points carry one-line notes
> in place — the §14.1(f)/§14.1.2 import-entry note, §14.2.4's mobile
> user block and §17.2a's circle row are the reversals). **Frontend-only
> (including the routing changes of §18.6) — NO backend/API changes
> anywhere in this amendment; no new dependencies.** Every §18.0 finding
> was verified against the live dev tip (20da554) by this design pass —
> note: this design instance has no shell/git tooling, so the
> verification used read/grep over the working tree (the uncommitted
> checkout read as-is). Acceptance criteria: §18.9 (tester-verifiable,
> inline per the §14.8 convention). i18n delta: §18.8. Design instance
> `dd2ee25d`, 2026-12-06.

### 18.0 Verification record (what the live surfaces look like at dev tip 20da554)

Evidence-based starting points — the worker starts from these, not from
assumptions:

1. **The remaining TEXT "Copy" buttons (§18.1).** The notext kit
   `CopyButton.svelte` renders a bordered TEXT button —
   `<button class="copy">{copied ? copiedLabel : label}</button>`
   (`kit/CopyButton.svelte:34`; min-height `--nt-control-h`, label =
   `nt.common.copy` "Copy"). Its consumers, exhaustively (grep-verified —
   these four are ALL of them):
   - `settings/SubdomainPanel.svelte:45` — the domain row's copy;
   - `settings/SubdomainPanel.svelte:55` — the Agent Card URL copy;
   - `agents/IdentityCard.svelte:203` — the username chip copy;
   - `agents/IdentityCard.svelte:219` — the domain block copy.
   The icon pattern is already in place at `kit/JsonModal.svelte:78`,
   `agents/PromptPreviewModal.svelte:113` and
   `sessions/MessageTurn.svelte:59` (all kit `IconCopyButton` — 28px
   ghost, 16px glyph, green check ~1.5 s + one `role="status"` announce,
   `IconCopyButton.svelte:30–78`). The TokenReveal's green "Copy" text
   button (its own machine, `lib/notext/reveal.ts`) is NOT a straggler —
   see §18.1's exclusion pin. The legacy `lib/components/CopyButton.svelte`
   (used by `CopyField:21`, `ShareKit:69`, `InviteRow:54,63`) is the
   build-gated old product — out of scope.
2. **The portability icons (§18.2).** `agents/PortabilityPanel.svelte`:
   the EXPORT button's glyph is the arrow-DOWN-into-tray path
   `M8 2v7M5 6.5l3 3 3-3M2.5 10.5v3h11v-3` (lines 196–205); the IMPORT
   button's glyph is the arrow-UP-out-of-tray path
   `M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3` (lines 220–229) — the owner
   pins the import glyph as the correct one for Export. The panel's
   import side: hidden `.json` input (233–242), `pickFile`/`handleFile`/
   `applyResult` (96–168), props `runImport/owned/onimported` (38–44).
   The page wires it at `routes/harness/agents/+page.svelte:445–451`
   (`runImport`, `handleImported`, the
   `nt.agents.portability.imported_partial` note at :79). The "New file"
   button is `agents/PersonaFiles.svelte:358` (`.new` in the
   `.footer`), with its whole flow at 186–241, the form at 320–355, and
   the footer at 356–363 (the ghost "Preview persona prompt" button
   shares the footer). Bundle-module consumers: `parseBundle` and
   `isWithinBundleLimit` are used ONLY by the panel's import handler
   (panel lines 26–27, 112, 120); `isBundlePathValid` by the new-file
   flow (`PersonaFiles:18,193`) and internally by `parseBundle`
   (`bundle.ts:200`); `bundleFileName` by the export download
   (`PortabilityPanel:82`) — export does NOT touch the parsing code.
   The no-agent state renders no panel at all (§14.1.2 — verified,
   `agents/+page.svelte:400–404`), so the `exportable` prop is always
   true at its single call site.
3. **The token panel (§18.3).** `settings/TokenPanel.svelte` renders
   three buttons in `.lifecycle`: **Renew** (green,
   `nt.settings.renew`, confirm = `nt.settings.renew.confirm.title` +
   `.body`, lines 124–133), **Revoke** (danger bordered,
   `nt.settings.revoke` + `nt.settings.revoke.confirm`, 134–136) and
   **Forget token** (danger bordered, `nt.settings.forget` +
   `nt.settings.forget.confirm`, 137–139; the `ConfirmKind` union at :67,
   the dialog at 143–156). The parent (`SettingsView.svelte`) owns the
   calls: `forget()` = `clearAgentToken(agent.id)` — LOCAL ONLY, never
   the API (SettingsView:173–178). Custody: `lib/notext/agentTokens.ts` —
   key `notext.agentToken.<agentId>` (:15), the shape regex
   `AGENT_TOKEN_RE = /^a2h_[A-Za-z0-9_-]{8,}$/` (:20) — **the exact
   validation the removed paste field used** (`saveAgentToken` validates
   the shape before writing, :51–59); `getAgentToken` reads with the same
   check (:40–47). The storage sweep test forbids localStorage access
   outside `lib/notext` and pins the writer set to `agentTokens.ts +
   activeAgent.ts + sidebar.ts` (`tests/sweep.test.ts:309–317`) —
   TokenPanel itself never touches storage (header comment :12; the
   parent wires `onrenew/onrevoke/onforget`, SettingsView:249–258).
   The Blob-download precedent for a browser-local file export is the
   panel's own `download()` (`PortabilityPanel.svelte:77–85`).
4. **The title-row overlap + the drawer user block (§18.4).** The open
   toggle is absolutely positioned at the pane's top-left WHILE CLOSED —
   `harness/+layout.svelte:316–335`,
   `.pane-toggle { position: absolute; top: var(--nt-space-3);
   left: var(--nt-space-3) }` (:380–396) → it occupies **x 12–40px,
   y 12–40px**. Content pages: `.page { padding: var(--nt-space-4) }`
   below 768px (`agents/+page.svelte:489–491`,
   `settings/+page.svelte:25–27`) → the page titles start at
   **(16px, 16px) — under the toggle at phone width** (at ≥768px titles
   start at x = 64px > 40px, so the visible overlap is the mobile one).
   The Sessions page's mechanism: the shell's conditional clearance
   `.shell.sidebar-closed :global(.dialog .header/.chips)
   { padding-left: calc(var(--nt-space-4) + 40px) }`
   (`+layout.svelte:428–431`). The mobile drawer user block:
   `shell/HarnessSidebar.svelte:217–249` renders TWO 36px circles
   (avatar + log-out, NO nickname; styles 403–452), while the desktop
   reference is `shell/UserChip.svelte:21–48` — ONE flex row: 24px
   avatar (radius 6px) + `user.login` (14px, ellipsis) + a 28px ghost
   log-out at the right end. **The nickname is `user.login`** — the
   required GitHub login of the session user (`NotextUser.login`,
   `packages/api-client/src/notext/types.ts:29–34`), passed as the
   layout's `user` prop (`harness/+layout.svelte:62,300` —
   `$session.user`).
5. **The Sessions header link + mobile geometry (§18.5).**
   `AgentHeader.svelte:29–50` renders the agent icon + name as ONE link
   to the `url` prop — computed at `routes/harness/+page.svelte:270–295`:
   `headerUrl = OwnedAgent.public_url ?? null`, then overridden by the
   Agent Card's `supportedInterfaces[0].url` (both server-provided —
   the §9.5 "never recomposed" construction; the test fixture shows the
   served shape `https://a2a.notext.me/ada`,
   `tests/notext-sessions-page.test.ts:216,424–441`). **No public env
   var carries a base domain in the web app** (verified: `lib/config.ts`
   has only `VITE_BLEAK_NODE_URL`; `flags.ts` only
   `PUBLIC_PRODUCT`/`PUBLIC_NODE_ENV`; `.env.example` lists no domain
   var — the hub-side `A2A_HUB_A2A_BASE_URL` is a notext-node env the
   SPA cannot read). The web's only existing source of the domain is
   the hardcoded literal `notext.me` — `SubdomainPanel.svelte:28`
   (`` `${slug}.notext.me` ``) and the register helper copy. Mobile
   agent turns: `.agent` is a flex row — 20px avatar + 8px gap → the
   text starts ~28px right of the turn's left edge; the turn's left
   edge sits at the scroller's 16px padding
   (`MessageTurn.svelte:89–121`, `Transcript.svelte:88–97`). The `.md`
   fenced-block rule already carries `overflow-x: auto`
   (`MessageTurn.svelte:181–190`) but no explicit `max-width`. System
   commands render as `ToolCallRow` one-line monospace summaries —
   currently ELLIPSIS-CLAMPED, not scrollable:
   `.head { max-width: 100% }` + `.summary { overflow: hidden;
   text-overflow: ellipsis; white-space: nowrap }`
   (`ToolCallRow.svelte:56–98`; the parser truncates arguments at
   ~64 chars, `toolcalls.ts:47,99–102`); the expanded `.panel pre`
   already scrolls (`:109–118`).
6. **Routing (§18.6).** `/harness/register` lives at
   `routes/harness/register/+page.svelte` INSIDE the harness layout —
   the layout's `boot()` guard redirects unauthenticated `/harness/*`
   to `/login?next=…` (`harness/+layout.svelte:187–214`). The login
   flow: `/login` runs `LoginMachine` (popup + 1.5 s cookie-based
   `GET /api/me` poll, 180 s) and navigates to
   `safeNext(?next)` — which accepts ONLY `^/harness(/|$)` and falls
   back to `/harness` (`lib/notext/login.ts:29–44`; the
   `HarnessRoute` union at :34–39 includes `/harness/register`); DEV
   mode adds the in-app simulated GitHub authorize screen →
   `POST /api/auth/dev-login` (`login/+page.svelte:105–139`,
   `flags.ts`). Session resolution for a standalone page exists as the
   `/login` pattern: `refreshSession()` on mount then read the store
   (`login/+page.svelte:161–170`). The register form's state is
   serializable: slug/name/description strings + the three picked slots,
   whose `PickedPersonaFile` carries `content` as a STRING
   (`registration.ts:103–109`; note its header comment "no
   IndexedDB/localStorage for files" — the TZ §8.3 constraint the owner
   now overrides, §18.6). Landing entry: THREE buttons call one
   `enter()` → `/login` (`routes/+page.svelte:87–91`): the hero
   `.cta-main` "GET STARTED" (:355), the mascot card's `.talk`
   "REGISTER YOURS" (:378) and the join card's `.cta-register`
   "REGISTER YOUR AGENT" (:599). Internal links to the register page:
   `harness/+page.svelte:62,483` (state A), `SettingsView.svelte:52,246`,
   `agents/+page.svelte` (`registerHref`, :403); the register page's own
   401 return path is the literal `'/harness/register'`
   (`register/+page.svelte:45–46`). Guard tests: no literal internal
   hrefs (`tests/sweep.test.ts:349–359`), backend links `rel="external"`
   pinned by name incl. AgentHeader (`sweep.test.ts:361–379`).

### 18.1 Copy-icon sweep — the straggler list + replacements (owner §17.1)

**Rule:** every remaining TEXT "Copy" button in the notext app becomes
the kit `IconCopyButton` — same §13.0 contract (28px ghost, 16px glyph,
native `title` + `aria-label`, green check ~1.5 s + ONE
`role="status"` announce, blocked clipboard fails silently, §7 focus
ring). The sweep list (complete — verified item 1 of §18.0):

| # | Site | Current | Replacement |
| --- | --- | --- | --- |
| 1 | `settings/SubdomainPanel.svelte:45` (domain row) | kit `CopyButton` (text) | `<IconCopyButton value={domain} label={copyLabel} copiedLabel={copiedLabel} />` |
| 2 | `settings/SubdomainPanel.svelte:55` (card URL row) | kit `CopyButton` (text) | `<IconCopyButton value={cardUrl} label={copyLabel} copiedLabel={copiedLabel} />` |
| 3 | `agents/IdentityCard.svelte:203` (username chip) | kit `CopyButton` (text) | `<IconCopyButton value={agent.slug} label={copyLabel} copiedLabel={copiedLabel} />` |
| 4 | `agents/IdentityCard.svelte:219` (domain row) | kit `CopyButton` (text) | `<IconCopyButton value={domain} label={copyLabel} copiedLabel={copiedLabel} />` |

- **Placement pinned:** each icon takes the text button's place in its
  row (the same flex/grid slot, right end of the value). The rows keep
  their alignment; the 28px hit area simply replaces the 36px-high text
  button (the row heights tighten accordingly — no reserved space, no
  new wrappers; these rows do not scroll, so no §17.1 pinning wrapper
  is needed).
- **Labels:** unchanged — the callers already pass `nt.common.copy` /
  `nt.settings.copied` (SubdomainPanel:25–26, IdentityCard's props);
  no key changes.
- **Dead-code pin:** after the swap the notext kit
  `kit/CopyButton.svelte` has ZERO consumers → **the file is deleted**
  (the legacy `lib/components/CopyButton.svelte` is a different file
  serving the gated old product and stays).
- **Exclusion pin (recorded decision):** the TokenReveal's green
  "Copy" button is NOT part of the sweep. Pass 3 (§17.3a–b) just
  re-pinned the reveal's two-CTA row ("Copy" + "Go to chat") and its
  unmask semantics — pass 4 does not amend them — and the token line
  already carries the §14.3.4 inline copy-icon→green-check affordance,
  so the surface exhibits the pattern. The owner's "remaining"
  sweep reads as the four stragglers above.
- **Scope pin:** the sweep covers the notext surfaces (the passes 1–3
  scope). The legacy bleak product (`lib/components/*` CopyButtons)
  keeps its design — it is build-gated (§7 delivery) and no pass has
  ever amended it.

### 18.2 Agent detail page — export-only portability, icon swap, "New file" deleted (owner §17.2)

**(a) "Import bundle" button — removed outright.** The with-agent
persona-panel header keeps ONE icon button: Export.

- **`PortabilityPanel.svelte` slims to export-only:** the import button
  (209–231), the hidden `.json` file input (233–242), the
  `pickFile`/`handleFile`/`applyResult`/`rejectText` machinery
  (96–168), the `importMessage`/`importing`/`fileInput` state (88–90),
  the `runImport`/`owned`/`onimported`/`exportable` props (38–47 —
  `exportable` is dead with the import gone; the no-agent state never
  renders the panel, §14.1.2) and the `importLabel`/`blocked` deriveds
  (54–55) are ALL removed. Remaining props: `{ onexport }` (+ the
  existing spinner/disabled mechanics; `busy` collapses to
  `exporting`). The header comment is rewritten (§18.2).
- **The page's import wiring dies with it:** the `runImport` handler,
  `handleImported`, the `nt.agents.portability.imported_partial` note
  (`agents/+page.svelte:79,445–451`) and the page-side import deps are
  removed — no orphaned props, handlers, messages or keys anywhere in
  the UI layer.
- **The A2A bundle import now has NO UI entry** — the §14.1 ratified
  consequence stands, extended by the owner to the with-agent state.
- **The bundle-parsing machinery — retention pin (recorded decision):**
  `lib/notext/bundle.ts`'s import machinery (`parseBundle`,
  `isWithinBundleLimit`, `isBundlePathValid`, the import runner, the
  `A2aBundle` types) is **RETAINED as tested pure library code** — the
  §14.1.2 ratified consequence ("intact and tested … for a future
  relaxation"), which the owner's §17.2.1 does not revoke (it removes
  the UI entry, not the capability). It is NOT dead UI code: zero
  components/routes import it after this change, and its test suite
  (`tests/notext-bundle.test.ts`) stays green. A sweep test pins the
  boundary: no file outside `lib/notext/bundle.ts` imports
  `parseBundle`/`isWithinBundleLimit`. `isBundlePathValid` loses its
  last UI consumer (the New-file flow, (c)) but remains used
  internally by `parseBundle` (`bundle.ts:200`). `bundleFileName`
  stays (the export download uses it).

**(b) The Export icon — the owner-pinned swap.** The Export button's
glyph becomes the icon the Import button used today — the
arrow-UP-out-of-tray path `M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3`
(the previous iterations' icons were swapped; THIS one is correct per
§17.2.2). The import tray glyph is deleted with the import button.
Tooltip/aria-label unchanged: `nt.agents.portability.export`
("Export A2A bundle"). Size/style/spinner mechanics unchanged (§13.0).

**(c) "New file" — deleted (UI-only; the backend files API is
untouched).** In `PersonaFiles.svelte`: the `.new` button (:358) and
the entire new-file flow are removed — the form (320–355), the flow
state/functions (`newMode`, `newPath`, `newContent`, `newPathError`,
`newError`, `newPending`, `openNew`, `startNew`, `closeNew`,
`saveNew`, `newPathValid`, 186–241), the `isBundlePathValid` import
(:18) and the now-unused scoped styles of the form (`.new-file` and
friends). The footer keeps exactly ONE control: the ghost
"Preview persona prompt" button (its `.ghost` styles stay). The
unsaved-changes guard stays for the EDITOR (row switching +
beforeunload); its `newPending` branch (the confirm→startNew path,
:387) simplifies away with the flow. The list/edit/delete/preview
behavior is unchanged.

### 18.3 Settings > Agent token — Export/Import token, Renew→Restore, Forget deleted (owner §17.3)

> **SUPERSEDED (2026-12-08):** the Agent token block was DELETED in pass
> 10 (§24.1) — this section remains as the historical record of the
> §18.3 export/import mechanics (the file rules live on in the Tokens
> block's Import action).

**(a) "Export token" — browser-local file download.**

- **Button:** a bordered default §2.4-style button labeled
  `nt.settings.token.export` (NEW key — EN "Export token" / RU
  "Экспортировать токен"), first in the lifecycle row; disabled while
  `saving` and disabled when no token is stored (`tokenPresent` false —
  nothing to export). It performs NO network call and does not flip
  `saving`.
- **Mechanism (pinned):** the parent (`SettingsView`, which owns
  custody) reads `getAgentToken(agent.id)` and downloads a Blob —
  `new Blob([token], { type: 'text/plain' })` → object URL →
  `<a download>` click → `revokeObjectURL` (the exact
  `PortabilityPanel.download()` construction). **Filename EXACTLY:
  `a2h_${agent.slug}-${Date.now()}.txt`** — `<agent-name>` = the
  agent's SLUG (the address label the subdomain and the bundle
  filename use; display names carry spaces/case and would break the
  contract — recorded interpretation), the date = `Date.now()` in
  milliseconds at click time (e.g. `a2h_ada-1765000000000.txt`). The
  file content is the RAW token string and nothing else (Import trims
  whitespace before validating, so either form round-trips).
- **Token-discipline note (owner override, §12.u, recorded verbatim):**
  exporting the token to a plaintext local file is an explicit owner
  decision — the download is browser-local (no network call); the
  token is never logged, never in URLs, and the on-screen masking
  rules (§14.3 / the kit `MaskedToken` display) are UNCHANGED. The
  storage custody is unchanged: the token is read through
  `getAgentToken` only (agentTokens.ts stays the sole `notext.*`
  writer family member).

**(b) "Import token" — the file-based successor of the removed paste
field.**

- **Button:** a bordered default button labeled
  `nt.settings.token.import` (NEW key — EN "Import token" / RU
  "Импортировать токен"), second in the row; a real `<button>` opens a
  hidden file input (`accept=".txt,text/plain"`, the
  `PortabilityPanel` visually-hidden pattern).
- **Flow (pinned):** read the picked file's text → **trim** → validate
  the `a2h_` shape client-side with the **SAME rule the old paste
  field used**: `AGENT_TOKEN_RE = /^a2h_[A-Za-z0-9_-]{8,}$/`
  (`agentTokens.ts:20` — `saveAgentToken`'s own shape check, :51–59;
  the paste field surfaced its own message and never wrote an invalid
  value). Invalid → an inline `role="alert"` message under the row —
  NEW key `nt.settings.token.import_invalid` (EN "That file doesn't
  contain a valid agent token — it must start with a2h_." / RU "В этом
  файле нет действительного токена агента — он должен начинаться с
  a2h_.") — and **nothing is written**. Valid → `saveAgentToken(agent.id,
  token)` (the custody module validates again and is the only writer)
  → `tokenVersion += 1` → the masked row + the connection panel
  re-check update through the existing mechanisms.
- **Post-save flow (pinned):** NO token reveal (import is a restore,
  not an issuance — the §14.3 reveal renders only for
  registration/import-bundle/renew issuance); no toast — the masked
  display and the connection re-check carry the feedback. The token is
  saved under the CURRENT agent's custody key (the same-as-paste
  semantics; the file's `<agent-name>` in the filename is
  informational — the server accepts/rejects the bearer, recorded
  interpretation). The active agent is NOT changed by an import.
- **Wiring:** TokenPanel stays storage-free and fetch-free (TZ §I3) —
  it gains two page-wired props (`onexport`, `onimport(text) →
  'saved' | 'invalid'`), reads the file in-component (presentational
  DOM I/O), renders the parent's verdict inline, and the parent keeps
  every storage touch inside `agentTokens`.

**(c) "Renew" → "Restore" (EN and RU).** The key NAMES stay
(`nt.settings.renew`, `nt.settings.renew.confirm.*` — no key churn);
the VALUES re-value: "Restore" / "Восстановить"; the confirm dialog
copy re-values with it (exact values in §18.8). The green style, the
confirm flow and the `renew()` mechanics (auto-save before the reveal)
are unchanged. The `/harness/token` deep-link focus (§13.2.2) lands on
this button as before (the panel's primary action; behavior pinned,
internal prop/id names may keep their `renew` spelling — testers
verify behavior, not identifiers). The button copy that references
"Renew" by name — `nt.settings.token.masked_note` — re-values to say
"Restore"/«Восстановить» (§18.8); the lowercase generic "renew it" in
`nt.settings.connection.invalid` / `nt.settings.revoke.done` reads as
a verb, not a button label, and stays.

**(d) "Forget token" — deleted.** The button (TokenPanel:137–139), its
`ConfirmKind` branch, the `onforget` prop, the parent's `forget()`
(SettingsView:173–178) and the keys `nt.settings.forget` +
`nt.settings.forget.confirm` are removed. What it did — clearing the
LOCAL token only (`clearAgentToken`, never the API) — retires from the
UI; `clearAgentToken` itself STAYS (the agent-deletion flow in
`agents/+page.svelte:342` still calls it). **"Revoke" keeps its
§13.2 relabel and confirm semantics** (danger bordered, confirm
dialog, `DELETE`-semantics via the existing call) — untouched.

**(e) Row layout:** `.lifecycle` renders Export · Import · Restore ·
Revoke in that order (destructive last); the existing ≤480px column
stack applies to the whole row unchanged.
*(Superseded by §20.2, pass 6 (2026-12-06): Export/Import leave the
lifecycle row for the panel's top-right icon row; the row becomes
Restore · Revoke.)*

### 18.4 Global layout — title-row clearance + the drawer user block (owner §17.4)

**(a) The title-row overlap on Agents/Settings — replicate the
Sessions mechanism exactly.**

- **Root cause (§18.0 item 4):** the open toggle (rendered only while
  the panel is closed) occupies x 12–40px / y 12–40px; the content
  pages' titles start at (16px, 16px) below 768px — under the toggle.
- **Fix, pinned (the SAME construction the Sessions header already
  uses):** the shell's existing closed-clearance block
  (`harness/+layout.svelte:428–431`) gains the content pages' title
  rows:
  `.shell.sidebar-closed :global(.page .page-title) {
  padding-left: calc(var(--nt-space-4) + 40px) }` — identical
  mechanism, identical calc, applied while the panel is closed at BOTH
  breakpoints (the Sessions header behaves identically; the desktop
  40px shift while closed mirrors its sanctioned §14.2.2 asymmetry —
  the title row reserves the toggle slot, the body keeps the §14.2.1
  margins).
- **Applies to the pages that exist post-routing:** Agents and
  Settings (the two pages with the reported overlap). The Sessions
  view already conforms (its header rule IS the pattern).
  **`/record` is exempt by construction** — it is a standalone
  top-level page outside the harness shell (§18.6): no drawer, no
  toggle, nothing to reserve. The `/harness/register` route ceases to
  be a page (redirect only).

**(b) The phone drawer's user block — an EXACT copy of the desktop
design (owner §17.4.2; supersedes §14.2.4 + §17.2a).**

- The panel's bottom zone renders the SAME `UserChip` component at
  BOTH breakpoints — avatar (24px, radius 6px) + **nickname =
  `user.login`** (the session user's GitHub login, the `user` prop the
  layout already passes; `NotextUser.name?` exists but the chip — and
  therefore the copy — shows `login`) + the 28px ghost log-out at the
  right end. Same styles, same positions: a full copy of the desktop
  design, guaranteed by rendering the same component.
- **Implementation pin (no dead code):** the separate mobile
  `.user-block` markup, its `.block-avatar`/`.block-logout`/
  `.block-avatar-fallback` styles and the `.chip-slot`/`.user-block`
  breakpoint visibility toggles (HarnessSidebar:212–251, 394–452) are
  DELETED — the bottom zone becomes
  `{#if user !== null}<UserChip {user} {onlogout} />{/if}` for both
  breakpoints. The layout's `onsettings`/`goSettings` wiring (which
  existed only for the mobile block's avatar tap, layout:273–276,300)
  is removed with it.
- **Behavior delta (recorded):** the mobile block's avatar→Settings
  tap retires with the block (the desktop chip's avatar is not a
  button; the exact copy has no extra behavior). Settings remains
  reachable on mobile through the drawer's labeled "Settings" nav
  item. Logout behavior unchanged (instant `logoutSession()`, no
  confirm).

### 18.5 Sessions — the header link override + mobile geometry/scroll pins (owner §17.5)

> Pass 8 (2026-12-07), §22.1/§22.5: the link href gains the ROOT path
> (`/`) per owner §21.1.2 and resolves through the §22.5 LOCAL resolver
> in DEV mode; the IdentityCard's address block becomes the same link.
>
> Superseded in part by §23.2 (pass 10, 2026-12-08): the resolver is
> re-pointed at the THREE-mode matrix (DEV/LOCAL →
> `http://localhost:8080/a2a/<slug>`; the 5173 compose retires).

**(a) The username link → `https://<agent-name>.notext.me` (owner
override of the §9.5 never-recompose rule — recorded).**

- **New construction (pinned):** the Sessions header's link href is
  recomposed client-side as `https://<agent-slug>.notext.me` —
  precisely `https://` + the agent's **slug** (the address label; the
  same interpretation as §18.3's filename) + `.` + the base domain.
  `<agent-name>` = the slug; the Owner override of Concept §9.5 /
  §12.m ("read from card / public_url, never recomposed") is recorded
  verbatim: the subdomain form is the owner-chosen canonical.
- **The base domain — verification result + pin:** NO public config/env
  carrying the domain exists in the web app (§18.0 item 5; the
  hub-side `A2A_HUB_A2A_BASE_URL` is not readable from the SPA). The
  existing source is the hardcoded literal `notext.me`
  (`SubdomainPanel.svelte:28`). **Pin: hoist ONE shared constant —
  `export const A2A_BASE_DOMAIN = 'notext.me'` in `lib/config.ts`
  (next to `API_BASE`)** — consumed by BOTH the recomposed header URL
  and `SubdomainPanel`'s domain string; a sweep test pins
  `notext.me` appears as a literal in exactly one source file
  (`config.ts`). Recorded deviation: the owner's premise "the base
  domain comes from the existing public config/env" has no existing
  env to read — the centralized constant is the existing single
  source, and if a public env is ever added only `config.ts` changes.
- **The header machinery:** the `headerUrl` driver
  (`harness/+page.svelte:248,270–295`) simplifies to the recomposed
  string — the `public_url` fallback and the header's
  `notext.agentCard(slug)` fetch (whose ONLY consumer was the header
  link) are removed; `notext.agentCard` remains on the agents page
  (IdentityCard). `AgentHeader` itself is unchanged mechanically
  (href = a computed prop, `target="_blank" rel="external"`, the full
  URL as `title`, `nt.chat.header.open` aria-label — the
  `tests/sweep.test.ts:361–379` rel="external" pin still passes).
  The link opens the agent card at the subdomain domain.
- **Sanctioned test rewrites:** the header-link assertions in
  `tests/notext-sessions-page.test.ts` (424–441, the Agent-Card-URL
  fixture) are rewritten to the recomposed subdomain URL (a sanctioned
  spec change — the owner override).

**(b) Mobile agent messages start at the LEFT edge (owner §17.5.2).**

- **Geometry pin (interpretation recorded):** "at the left edge of the
  agent icon's current position" = the message text starts at the
  x-position the avatar occupies today — the turn's left content edge
  (the scroller's 16px padding). The only faithful reading: **on
  mobile (<768px) the avatar leaves the row** — in `MessageTurn`'s
  agent branch, `@media (max-width: 767px) { .agent .avatar {
  display: none } .agent { gap: 0 } }` — so the `.text-col` starts
  flush at the turn's left edge, exactly where the avatar sat (the
  text cannot start at the avatar's x while the avatar remains in the
  flex row without overlapping it). The copy icon (§17.5, below the
  text, left-aligned to the text edge) follows automatically. Desktop
  is UNCHANGED (avatar + gap stay). Tool rows already start at that
  edge — the thread becomes one consistent left rail on phones.

**(c) Mobile markdown code blocks — never wider than the screen.**

- **Verified:** `.md :global(pre)` already carries `overflow-x: auto`
  (`MessageTurn.svelte:181–190` — the §17.6 pin held) but no explicit
  width cap. **Mobile enforcement pin:** inside
  `@media (max-width: 767px)` in `MessageTurn`:
  `.md :global(pre) { max-width: 100% }` — the block narrows to the
  screen and the CODE scrolls horizontally INSIDE the block
  (`overflow-x: auto` already on the pre; nothing else changes).
  Desktop untouched (no new rule at ≥768px).
  *(Pass-5 note — amended by §19.1: this cap is RETAINED but was
  verified insufficient alone — the overflow's root cause is
  container-level, §19.0.1; the §19.1 width fix is required with it.)*

**(d) Mobile system commands — their own horizontal scroll, no style
changes.**

- **What renders them (verified):** the tool-call rows —
  `ToolCallRow`'s one-line monospace summary (`search_contacts · {…}` —
  the parser truncates arguments at ~64 chars), currently
  ellipsis-clamped by `.head { max-width: 100% }` +
  `.summary { overflow: hidden; text-overflow: ellipsis }`
  (ToolCallRow:56–98). The expanded raw panel already scrolls.
- **Pin (mobile <768px, inside a `@media (max-width: 767px)` block in
  `ToolCallRow`):** `.toolrow { overflow-x: auto; min-width: 0 }`,
  `.head { max-width: none }`, `.summary { overflow: visible;
  text-overflow: clip }` — the one-line command renders at its natural
  width and scrolls horizontally INSIDE its own row. "Without changing
  their styles in any way" is honored as: no visual restyle — the
  13px monospace face, colors, chevron, padding, hover and focus are
  untouched; only the overflow behavior changes (a clamped line cannot
  scroll — the clamp release is the requested affordance, disclosed).
  Desktop keeps today's ellipsis behavior exactly. The scroll never
  leaks: the row is the scroll container (`min-width: 0` chain from
  `.turn`/`.transcript`), so no transcript-wide or page horizontal
  scroll appears. *(Pass-5 note — amended by §19.1: unchanged and
  retained; §19.1/§19.3 pin these rows as one of the only two
  permitted horizontal scrolls.)*

### 18.6 Routing — `/record`, sign-in without losing the form, landing CTAs, register redirect (owner §17.6)

**(a) The `/record` route — the register implementation moves.**

- New top-level route `routes/record/+page.svelte` — the
  `/harness/register` page implementation MOVED there and adapted. It
  renders OUTSIDE the harness shell (no drawer, no guard, the same
  `--bg-canvas` standalone page pattern as `/login`) — which is what
  makes it accessible without a session.
- **Accessibility by default (pinned):** on mount the page runs
  `refreshSession()` and reads the session store (the exact `/login`
  pattern, `login/+page.svelte:161–170`); `session === null` → the
  unauthenticated view; `session !== null` → the authenticated view.
  While the check is in flight the form renders fully and the ACTION
  SLOT is empty (a reserved row — no wrong-button flash for either
  audience).
- **Unauthenticated view:** the full agent form is visible and
  editable (identical fields/validation — §13.4 stands), and the
  create-agent submit button is REPLACED in the same slot by a
  **"Sign in with GitHub" button repeating the `/login` button design —
  same component/props**. Pin: extract the `/login` GitHub button
  (the blue-filled `.github` construction — 16px inline mark SVG +
  `nt.login.button` "Sign in with GitHub"/"Войти через GitHub" —
  `login/+page.svelte:233–247,287–318`) into a small kit component
  (`lib/components/notext/login/GithubSignInButton.svelte`) consumed
  by BOTH `/login` and `/record` — byte-identical rendering, no key
  changes.
- **The sign-in round-trip (pinned):** the button performs a plain
  client navigation to `${resolve('/login')}?next=%2Frecord` — the
  `/login` page runs its full existing machine (popup flow; in DEV the
  in-app simulated GitHub authorize screen — unchanged), and on
  success `safeNext` routes back to `/record` (see (d)). No session
  logic is duplicated on `/record`.
- **Authenticated view:** the form renders with the create-agent
  submit button (green, `nt.register.submit`) exactly as today; the
  already-own-an-agent note + Agents link render above the form as
  today (`nt.errors.agent_limit`).
- **The rest of the register page is unchanged:** the MODE url-mode
  rule, the required files, the bio cap/counter, the pinned submit
  sequence, the 401 → `/login?next=…` redirect — with the return
  path literal updated to `'/record'`.

**(b) The form survives the sign-in round-trip — persistence
mechanism (pinned).**

- **New custody module:** `lib/notext/registerDraft.ts` —
  `saveRegisterDraft(draft)` / `readRegisterDraft()` /
  `clearRegisterDraft()`; localStorage key **`notext.registerDraft`**;
  shape `{ slug, name, description, files: Record<'SOUL.md' |
  'SKILL.md' | 'IDENTITY.md', { content, fileName, size } | null> }`
  (the picked slots persist their `content` STRINGS — `PickedPersonaFile`
  is fully serializable, §18.0 item 6). Reads validate minimally
  (strings / known slot keys; malformed → ignored). The module is the
  ONLY writer (the storage-custody rule — the sweep test's writer set
  gains `registerDraft.ts`, a sanctioned test update).
- **Write timing:** saved on EVERY form change (each field input and
  each slot pick/clear) — "persist whenever the form changes" —
  best-effort: a quota/write failure drops the update silently and
  never blocks the form.
- **Restore timing:** on `/record` mount, BEFORE first render of the
  fields, the draft (if any) is restored into the page state; the live
  slug availability check re-runs through the existing debounced
  `SlugField` mechanics. The draft survives the sign-in round-trip AND
  any navigation away; it is kept after returning (per the owner: the
  data must still be there).
- **Clear timing:** cleared ONLY after a SUCCESSFUL agent creation
  (the `created` result — alongside the reveal swap). No explicit
  "abandon" control is added (the owner's mechanism names success as
  the clearing event; recorded).
- **Sanctioned spec change (recorded):** `registration.ts:101–102`'s
  TZ §8.3 constraint "no IndexedDB/localStorage for files; the content
  dies with the page" is superseded by owner §17.6.2 — the draft
  carries the three slot contents so the whole form survives.

**(c) The landing Start buttons (owner §17.6.3; interpretation
recorded).** The landing's entry action splits: the hero **"GET
STARTED"** button (`.cta-main`, `routes/+page.svelte:355`) opens
**`/record`**; the second Start — the join card's **"REGISTER YOUR
AGENT"** (`.cta-register`, :599) — opens **`/login`**. The mascot
card's "REGISTER YOURS" (`.talk`, :378) keeps the existing `/login`
entry (it is the mascot card's flavor CTA, not one of the owner's two
Start buttons — flagged to the owner via concept in case a different
pair was meant). `enter()` splits into two named actions
(`enterRecord()` / `enterLogin()`); all navigations stay
`resolve()`-ed (the sweep guard).

**(d) `safeNext` — the validated return-target widening.**
`HARNESS_NEXT_RE` accepts `^/harness(/|$)` OR the exact literal
`/record`; the `HarnessRoute` union gains `'/record'` (`login.ts:29–44`).
The fallback stays `/harness`; still no open redirect (one more
validated literal — security-preserving widening, recorded).

**(e) Internal links re-pointed to `/record`:** the Sessions state-A
"Create your agent" button (`harness/+page.svelte:62,483`), the
Settings no-agent link (`SettingsView.svelte:52,246`) and the agents
no-agent card's Register link (`agents/+page.svelte`) all navigate to
`resolve('/record')`.

**(f) Housekeeping — `/harness/register` becomes a redirect (default
decision, disclosed per owner §17.6.4):** the route keeps its address
as `routes/harness/register/+page.ts` — a universal `load` that throws
`redirect(307, resolve('/record'))` (temporary redirect; SPA- and
SSR-safe; 307 keeps the method/semantics neutral for old links) — and
the old `+page.svelte` is DELETED (the implementation moved). Old
links and bookmarks land on `/record`; the sweep guard against
literal internal hrefs is unaffected.

**(g) No API change:** registration still POSTs the same endpoints
(`POST /api/me/agents`, files, slug-available) from the moved page;
the login flow's endpoints are untouched; `/record` performs no new
fetches beyond the session refresh (`GET /api/me` — the existing
session resolution).

### 18.7 Cross-cutting §6 additions (Concept §6 pattern codification)

- **Copy-icon totality (§18.1):** in the notext app every copy
  affordance is the icon pattern (kit `IconCopyButton`, or the
  TokenReveal's pinned inline icon row) — text "Copy" buttons no
  longer exist in notext surfaces; the legacy build-gated product is
  exempt. Feedback/announce/keyboard = the standing §13.0 contract.
- **Browser-local token portability (§18.3):** the agent token
  leaves/enters the browser ONLY as a local file through the Settings
  token panel (Export/Import); the export is plaintext by explicit
  owner override (§12.u), browser-local, never logged, never in URLs;
  the on-screen masking and the `agentTokens` custody are unchanged.
- **Toggle-slot reservation (§18.4):** a harness page with a title row
  reserves the drawer-open toggle's slot with the same conditional
  `padding-left: calc(var(--nt-space-4) + 40px)` the Sessions header
  uses, while the panel is closed — identical on all such pages.
- **Return-target allowlist (§18.6):** `?next=` accepts the validated
  `^/harness(/|$)` prefixes OR the exact `/record` literal — no other
  widening; the fallback stays `/harness`.

### 18.8 i18n delta table (§6.2 addition)

Status: NEW / RE-VALUED / REMOVED (both dictionaries, one commit — the
parity test covers new + re-valued; consumers of removed keys die in
the same change).

| Key | Status | EN | RU |
| --- | --- | --- | --- |
| `nt.settings.token.export` | NEW | Export token | Экспортировать токен |
| `nt.settings.token.import` | NEW | Import token | Импортировать токен |
| `nt.settings.token.import_invalid` | NEW | That file doesn't contain a valid agent token — it must start with a2h_. | В этом файле нет действительного токена агента — он должен начинаться с a2h_. |
| `nt.settings.renew` | RE-VALUED | Restore | Восстановить |
| `nt.settings.renew.confirm.title` | RE-VALUED | Restore the token? | Восстановить токен? |
| `nt.settings.renew.confirm.body` | RE-VALUED | Restoring invalidates the current token immediately — agents using it stop working until you update them. | Восстановление немедленно делает текущий токен недействительным — агенты, которые его используют, перестанут работать, пока вы их не обновите. |
| `nt.settings.token.masked_note` | RE-VALUED | It can never be shown in full again — copy happened once at issue (or Restore issues a fresh one). | Он больше никогда не будет показан целиком — копирование произошло один раз при выдаче (или «Восстановить» выдаст новый). |
| `nt.settings.forget` | REMOVED | — ("Forget token") | — («Забыть токен») |
| `nt.settings.forget.confirm` | REMOVED | — | — |
| `nt.agents.portability.import` | REMOVED | — ("Import bundle") | — («Импортировать бандл») |
| `nt.agents.portability.import.too_big` | REMOVED | — | — |
| `nt.agents.portability.import.bad_json` | REMOVED | — | — |
| `nt.agents.portability.import.bad_shape` | REMOVED | — | — |
| `nt.agents.portability.import.bad_version` | REMOVED | — | — |
| `nt.agents.portability.import.bad_kind` | REMOVED | — | — |
| `nt.agents.portability.import.bad_slug` | REMOVED | — | — |
| `nt.agents.portability.import.bad_file_path` | REMOVED | — | — |
| `nt.agents.portability.blocked` | REMOVED | — | — |
| `nt.agents.portability.imported_partial` | REMOVED | — | — |
| `nt.agents.files.new` | REMOVED | — ("New file") | — («Новый файл») |
| `nt.agents.files.new_path` | REMOVED | — | — |
| `nt.agents.files.new_content` | REMOVED | — | — |
| `nt.agents.files.new_path_hint` | REMOVED | — | — |
| `nt.agents.files.path_invalid` | REMOVED | — | — |

- **Kept / reused (no change):** `nt.agents.files.save` (FileEditor
  still consumes it), `nt.agents.portability.export` +
  `.export_error` (the export-only panel keeps them), `nt.common.copy`
  / `nt.settings.copied` (the swapped icon buttons' labels),
  `nt.login.button` ("Sign in with GitHub" — reused by the /record
  button via the extracted component), `nt.shell.user.logout`,
  `nt.settings.revoke` + `nt.settings.revoke.confirm` (§13.2 stands),
  `nt.register.*` (the moved form's keys are unchanged),
  `nt.settings.connection.invalid` / `nt.settings.revoke.done`
  (lowercase generic "renew" reads as a verb — stays).
- **Count: 3 new · 4 re-valued · 16 removed.**

### 18.9 Acceptance criteria (pass 4 — tester-verifiable)

**Copy-icon sweep (§18.1):**
1. No text "Copy" button renders anywhere in the notext app: the four
   sites (SubdomainPanel domain + card URL, IdentityCard username +
   domain) render the 28px `IconCopyButton` with the §13.0 contract
   (tooltip + aria-label, green check ~1.5 s + one "Copied" announce,
   Enter/Space, §7 ring); the copied values are unchanged (domain,
   card URL, slug, domain). A sweep test pins no kit `CopyButton`
   usage in notext components.
2. `lib/components/notext/kit/CopyButton.svelte` no longer exists; the
   legacy `lib/components/CopyButton.svelte` (old product) is
   untouched.
3. The TokenReveal is unchanged: green "Copy" + blue "Go to chat" on
   one row (§17.3b), the inline icon→check on the token line, the
   unmask behavior (§14.3).

**Agents (§18.2):**
4. The persona panel's header row renders exactly ONE icon button —
   Export — whose glyph is the arrow-up-out-of-tray path the Import
   button used (`M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3`), tooltip
   "Export A2A bundle", spinner-in-flight, §13.0 style; export
   downloads `{slug}-a2a-bundle.json` as before.
5. No import control exists anywhere in the app (button, file input,
   blocked message, partial message); the `nt.agents.portability.import*`
   / `.blocked` / `.imported_partial` keys are absent from BOTH
   dictionaries; no file outside `lib/notext/bundle.ts` imports
   `parseBundle`/`isWithinBundleLimit` (sweep-pinned), and
   `tests/notext-bundle.test.ts` stays green (the machinery is
   retained per §18.2).
6. The "New file" button and its whole flow are gone (no form, no
   path-validation UI, no `nt.agents.files.new*`/`.path_invalid`
   keys); the files list keeps rows, the editor, custom-only Delete
   and the "Preview persona prompt" button; the backend files API is
   untouched.

**Token panel (§18.3):**
7. The lifecycle row reads Export · Import · Restore · Revoke (in that
   order; the ≤480px column stack applies). Restore is green, opens
   the confirm dialog with the re-valued copy ("Restore the token?" /
   «Восстановить токен?»), and the renew mechanics are unchanged
   (auto-save before the reveal); Revoke is unchanged (§13.2).
8. "Forget token" renders nowhere; its keys are absent from both
   dictionaries; `clearAgentToken` still exists for agent deletion.
9. Export token downloads a browser-local file named EXACTLY
   `a2h_<agent-slug>-<Date.now() ms>.txt` (e.g.
   `a2h_ada-1765000000000.txt`) whose content is the raw stored token
   and nothing else; no network request fires; the token never appears
   in a URL or log; with no token stored the button is disabled.
10. Import token accepts a `.txt` file: a valid `a2h_…` token (the
    `/^a2h_[A-Za-z0-9_-]{8,}$/` rule) is saved into the current
    agent's custody (masked row + connection re-check update; NO token
    reveal); an invalid file shows the inline `role="alert"` message
    and writes nothing. Round-trip: export from browser A → import in
    browser B → the connection panel reports Connected.
11. Masking unchanged: the panel still shows the `a2h_••••…` masked
    line only; the §14.3 unmask rules and §17.3 reveal behavior are
    untouched (regression).

**Layout (§18.4):**
12. With the panel CLOSED, the Agents and Settings page titles start
    clear of the drawer-open toggle at BOTH breakpoints — the same
    `calc(var(--nt-space-4) + 40px)` reservation the Sessions header
    uses; with the panel open there is no reservation; verified at
    desktop and narrow phone viewports.
13. Below 768px the drawer's bottom user block is the EXACT desktop
    UserChip: 24px avatar (radius 6px) + the login nickname (from
    `GET /api/me`'s `user.login`) + the 28px ghost log-out — same
    component, styles and positions as desktop; logout works; no
    leftover `.user-block`/`.block-*` markup or styles; the desktop
    UserChip is unchanged.
14. `/record` renders with NO drawer toggle (standalone page) and is
    reachable without a session.

**Sessions (§18.5):**
15. Clicking the agent name in the Sessions header opens
    `https://<agent-slug>.notext.me` (the subdomain form; base domain
    from the single `A2A_BASE_DOMAIN` constant in `lib/config.ts` —
    the literal `notext.me` exists in exactly one source file,
    sweep-pinned); `SubdomainPanel` renders the same domain from the
    same constant; the header link keeps `target="_blank"
    rel="external"` and the full URL as its title.
16. At a phone viewport, agent message text starts flush at the turn's
    left content edge — the x-position the 20px avatar occupied
    before (the avatar is not rendered in the mobile row); desktop
    keeps the avatar + gap; tool rows start at the same edge; the
    §17.5 copy icon stays left-aligned with the text edge in both
    layouts.
17. At a phone viewport, a markdown fenced code block never exceeds
    the screen width — long code scrolls horizontally INSIDE the block
    (`max-width: 100%` + the existing `overflow-x: auto`); desktop is
    unchanged; no transcript-wide or page horizontal scroll.
18. At a phone viewport, a long system-command row (e.g.
    `search_contacts · {…}`) scrolls horizontally within its own row
    (13px mono face, colors, chevron, hover/focus unchanged); desktop
    keeps the ellipsis clamp; the expanded raw panel behavior is
    unchanged.

**Routing (§18.6):**
19. `/record` renders the full agent form for an unauthenticated
    visitor with a "Sign in with GitHub" button (the extracted
    component — byte-identical to `/login`'s, label
    "Sign in with GitHub"/«Войти через GitHub») in the submit slot;
    the create-agent button renders only for authenticated users
    (while the session check is in flight the slot is empty).
20. The form state (username, agent name, bio, all three picked
    persona files) survives the sign-in round-trip: fill the form →
    sign in via GitHub → return to `/record` → every field and file
    slot is still filled (draft persisted under
    `localStorage["notext.registerDraft"]` by
    `lib/notext/registerDraft.ts` — the only writer, sweep-pinned);
    the draft is cleared after a successful agent creation; the sweep
    test's storage-writer set includes `registerDraft.ts`.
21. A signed-in user completing `/record` creates the agent through
    the unchanged pinned sequence and lands on the token reveal; the
    already-own-an-agent note still renders for agents with an agent.
22. The landing's "GET STARTED" opens `/record`; "REGISTER YOUR
    AGENT" (join card) opens `/login`; "REGISTER YOURS" keeps `/login`
    (flagged interpretation — owner may re-pair).
23. `/harness/register` redirects to `/record` (307) — old links keep
    working; no literal internal hrefs appear in sources (sweep
    guard); `safeNext` accepts `?next=/record` and still rejects
    everything outside `^/harness(/|$)` and `/record`.
24. All internal links to the register page (Sessions state A,
    Settings no-agent, Agents no-agent) navigate to `/record`.

**Cross-cutting + regressions (§18.7–§18.8 + §17.7 notes):**
25. Mobile verified at a phone viewport (token row stack, drawer user
    chip, title-row clearance, agent-message edge, code/command
    scrolling); button layout verified at both desktop and narrow
    phone viewports.
26. The §18.8 key delta (3 new · 4 re-valued · 16 removed) lands in
    BOTH dictionaries in one commit (parity test green); no consumer
    of a removed key survives.
27. **No API endpoint added/changed/removed; no new dependency;**
    routing changes are frontend-only.
28. Regression guards all green: the pass-3 suites (pinned modal copy
    icons + scroll-pin assertions; the 16-item markdown safety suite
    incl. copy parity = raw source; the full-width token field +
    button-row tests; the §17.4 empty-state copy tests), the pass-2
    unmask rules, the drawer mechanics (§14.2/§17.2b New-chat label,
    focus trap, scrim, persistence), the greeting-free empty state +
    backdrop (§15/§17.4), and the first-message optimistic render
    (§14.4.3). Sanctioned test rewrites this pass: the header-link
    assertions (§18.5a), the storage-writer set (§18.6b), and any
    suite touching the deleted import/New-file UI or the
    `/harness/register` route.

### 18.10 Summary + recommended task slicing

**Key decisions (compact):**
- **§18.1 straggler list (complete):** FOUR text copy buttons —
  `SubdomainPanel.svelte:45,55` and `IdentityCard.svelte:203,219` →
  kit `IconCopyButton`, same slots, no key changes; the notext kit
  `CopyButton.svelte` is deleted; the TokenReveal's green "Copy" is
  excluded (pass-3-pinned two-CTA row; the token line already carries
  the inline icon→check); the legacy product is out of scope.
- **§18.2:** PortabilityPanel becomes export-only (import button +
  input + handler + props + `exportable` die); Export adopts the
  Import button's arrow-up glyph (owner pin); "New file" deleted with
  its flow/keys; `bundle.ts` import machinery retained as tested
  pure library (sweep-pinned zero UI importers) — no orphaned UI
  wiring anywhere.
- **§18.3:** Export token = Blob download, filename EXACTLY
  `a2h_<agent-slug>-<Date.now() ms>.txt`, browser-local, never
  logged/URLs (owner §12.u override recorded); Import token = `.txt`
  file → trim → the SAME `AGENT_TOKEN_RE` rule the old paste field
  used → `saveAgentToken` into the current agent's key, no reveal;
  Renew→Restore re-valued in place (key names stay; masked_note
  follows); Forget deleted (local-clear only, `clearAgentToken` kept
  for agent deletion); Revoke untouched.
- **§18.4:** title rows of Agents/Settings reserve the toggle slot
  with the Sessions header's exact conditional
  `padding-left: calc(var(--nt-space-4) + 40px)` while the panel is
  closed (both breakpoints); `/record` exempt (no drawer); the phone
  drawer's user block = the EXACT desktop UserChip (nickname =
  `user.login`), `.user-block` + the avatar→Settings wiring deleted.
- **§18.5:** the Sessions header link is recomposed as
  `https://<agent-slug>.notext.me` — the recorded owner override of
  the §9.5 never-recompose rule; base domain = ONE new shared constant
  `A2A_BASE_DOMAIN = 'notext.me'` in `lib/config.ts` (no public env
  exists — verified and disclosed); the header's public_url/agentCard
  driver removed; mobile agent turns drop the avatar so text starts
  at the avatar's current x (flush left); `.md pre` gains
  `max-width: 100%` on mobile (overflow-x already existed); tool-call
  command rows scroll horizontally on mobile with no visual restyle.
- **§18.6:** `/record` = the moved register page, top-level, no guard;
  unauthenticated → the form + the extracted `/login` GitHub button
  navigating to `/login?next=%2Frecord`; form survival via
  `lib/notext/registerDraft.ts` (key `notext.registerDraft`, saved on
  every change, restored on mount, cleared on successful creation —
  the TZ §8.3 files-in-memory constraint superseded by owner §17.6.2);
  landing: GET STARTED → `/record`, REGISTER YOUR AGENT → `/login`,
  REGISTER YOURS keeps `/login` (flagged); `/harness/register` → a
  307 redirect to `/record`; `safeNext` accepts the `/record` literal.
- **i18n delta:** 3 new · 4 re-valued · 16 removed (§18.8).
- **No API changes; no new dependencies.**

**Recommended task slicing (for the worker round — the architect owns
the actual TZ split):**
1. **Task A — copy-icon sweep (§18.1):** the four swaps + kit
   CopyButton deletion; no i18n; sweep test for zero kit-CopyButton
   usage.
2. **Task B — agents panel (§18.2):** export-only PortabilityPanel +
   icon swap + New-file deletion + the portability/files key removals
   (+ the bundle-importer sweep pin).
3. **Task C — token panel (§18.3):** Export/Import/Restore/Forget +
   the token key delta (+ the deep-link focus retarget verification).
4. **Task D — layout (§18.4):** title-row clearance + the UserChip
   drawer copy (+ the layout wiring cleanup).
5. **Task E — sessions (§18.5):** the `A2A_BASE_DOMAIN` constant +
   header-link recompose (+ sanctioned test rewrites) + the mobile
   geometry/scroll pins. **Depends on A** (both touch
   SubdomainPanel/IdentityCard) — run after A lands.
6. **Task F — routing (§18.6):** the `/record` move + draft module +
   safeNext + landing CTAs + internal links + the register redirect
   (+ the sweep/storage test updates).

A, B, C, D, F are mutually independent once A's file set is agreed;
E follows A. Single CI gate per feat branch as usual; land on
handover.

---

## 19. UI/UX revision amendment pass 5 (owner §18, 2026-12-06)

> Source: Concept §18 (2026-12-06) — the Sessions bugfix round: two
> reported bugs on the mobile Sessions layout. **Frontend-only — NO
> backend/API changes, no new dependencies** (§18 preamble, §18.3);
> acceptance notes in §18.3. **§18 supersedes §13–§18 where the two
> conflict** (the superseded points carry one-line notes in place —
> the pass-4 §18.5c/§18.5d sufficiency claims are amended by §19.1).
> Every §19.0 finding was verified against the live dev tip
> (**dbafec6**) by this design instance — note: this design instance
> has no shell/git tooling, so the verification used read/grep over
> the working tree (dev checked out clean at dbafec6 per the reflog).
> Acceptance criteria: §19.3 (tester-verifiable, inline per the
> §14.8 convention). Test strategy: §19.4. i18n delta: none. Design
> instance `b77cd464`, 2026-12-06.

### 19.0 Verification record — the two root causes, with file:line evidence

#### 19.0.1 BUG 1 (§18.1) — horizontal overflow: root cause CONFIRMED

**The layout chain (outermost → innermost), quoted from the live
sources:**
`.shell` (`harness/+layout.svelte:355–361`, `display: flex;
height: 100dvh`) → `.pane` (`+layout.svelte:362–372`, `flex: 1;
min-width: 0; display: flex; flex-direction: column;
overflow-y: auto; position: relative`) → `.dialog`
(`harness/+page.svelte:665–670`, `flex: 1; min-height: 0; display:
flex; flex-direction: column`) → `.transcript-area`
(`+page.svelte:674–681`, `flex: 1; min-height: 0; min-width: 0`) →
`.transcript` (`Transcript.svelte:77–87`, `flex: 1; min-height: 0;
min-width: 0`) → `.scroller` (`Transcript.svelte:88–97`, `flex: 1;
min-height: 0; overflow-y: auto; display: flex; flex-direction:
column; gap; padding: var(--nt-space-4)`) → `.turn`
(`Transcript.svelte:103–105`, `min-width: 0`) → `.agent`
(`MessageTurn.svelte:95–100`, `display: flex;
align-items: flex-start; gap: var(--nt-space-2); min-width: 0`) →
`.text-col` (`MessageTurn.svelte:111–117`, `flex: 1; min-width: 0;
display: flex; flex-direction: column; **align-items: flex-start**`)
→ `.text.md` (`MessageTurn.svelte:118–127` — **no width property**;
`white-space: normal; overflow-wrap: break-word; min-width: 0`).

**The exact mechanism — three links, all present at dev tip:**

1. **`.text-col`'s `align-items: flex-start` (MessageTurn.svelte:116)
   makes `.agent .text.md` a NON-stretched flex item.** In the
   column-direction `.text-col`, the `.md` block's cross size (its
   width) is not the stretch width — it is its **fit-content width**,
   whose floor is the **min-content width** (fit-content =
   min(max-content, max(min-content, available)); when min-content
   exceeds the available width the item is exactly min-content wide
   and overflows its parent). The `min-width: 0` on `.md` (…:126)
   does not help: nothing ever shrinks it — the width is *computed*
   too large, not clamped by a shrink.
2. **The `.md` container's min-content width is inflated by BOTH
   content classes the owner reports:**
   - **Markdown code blocks:** every fenced block renders a `<pre>`
     with the UA-default `white-space: pre` — its min-content width
     is its LONGEST line (hundreds of px for a long line);
     `overflow-x: auto` (…:213) makes the pre an inner scroll
     container but does NOT remove its min-content contribution (a
     scroll container's intrinsic contribution is still its content's
     min-content). So ONE long code line inflates the whole
     `.text.md` container.
   - **Unbreakable strings in plain text:** a long URL/token has
     min-content == its full rendered length. The container's
     `overflow-wrap: break-word` (…:125) does **not** fix this — per
     CSS Text 3, `break-word`'s break opportunities are NOT considered
     when calculating intrinsic (min-content) sizes; only
     `overflow-wrap: anywhere` reduces min-content.
   - With the container inflated by the pre, **the regular text
     overflows too** — every paragraph in that message lays out at the
     inflated width: exactly the owner's "the agent's regular text AND
     its Markdown code blocks still exceed the screen width".
3. **The overflow reaches a scroll container and becomes the
   screen-level horizontal scroll:** `.md` overflows `.text-col` →
   `.agent` → `.turn` (all `overflow: visible`); the nearest scroll
   ancestor is `.scroller`, whose `overflow-y: auto` makes the unset
   `overflow-x` **compute to `auto`** (CSS Overflow: a visible value
   next to a non-visible one computes to auto) — the SCROLLER (the
   messages area, visually the whole message screen) becomes
   horizontally scrollable across its full width. The `.pane`
   likewise computes `overflow-x: auto` (`+layout.svelte:369`) as a
   second, further-out backstop. **The pass-4 fix could not work:**
   `.md :global(pre) { max-width: 100% }` (…:152–154, the §18.5c pin)
   is relative to the BUBBLE container — the already-inflated
   `.text.md` — so it caps nothing (owner's candidate 2, confirmed).
   The avatar drop (…:142–147, §18.5b) is unrelated to the overflow —
   it only changes the row's left geometry.

**Candidate disposition (the owner's list):**
(1) *flex children missing min-width: 0* — NOT the cause: every link
in the chain already carries it (`.user` :75, `.agent` :99,
`.text-col` :113, `.turn` Transcript.svelte:104, `.transcript` :82;
`.user .text.md` :93 and `.agent .text.md` :126 too).
(2) *the pre's max-width relative to a bubble that itself grows* —
CONFIRMED, the mechanism above.
(3) *an ancestor creating page scroll / which container scrolls* — the
innermost computed-auto container (`.scroller`) scrolls first; its own
box stays bounded (stretch of the min-width: 0 chain), so the `.pane`'s
computed `overflow-x: auto` never engages when the scroller contains
the overflow — the owner's "horizontal scroll of the WHOLE message
screen" IS the messages area's own horizontal scroll.
(4)/(5) *width vs max-width / width:100%+padding box-sizing* — no
instance on the chain (box-sizing: border-box is global,
base.css:4–8; no width+padding pair on any chain element).

**Plain-text verdict:** agent plain text wraps correctly for normal
words (a paragraph's min-content is its widest word — small), and
overflows exactly when an unbreakable string (URL, token) appears —
via the mechanism above. `overflow-wrap: break-word` would wrap it in
a fixed-width box, but cannot prevent the intrinsic-width inflation
that makes the box itself oversized. The user branch CONFORMS:
`.user .text.md` is a row-flex item (`.user` :72–76) with
`min-width: 0` (:93) — flex shrink bounds it to the 70%/85% max-width
(:79/:134–136), and `break-word` then wraps inside the bounded bubble;
no change needed there beyond the §19.1 min-content upgrade.

**Desktop conformance status (BUG 1): NOT conformant.** The mechanism
is viewport-independent — the `.agent` chain (align-items:
flex-start → fit-content flooring) is identical at ≥768px (the avatar
only adds a 28px offset); a long token or long code line overflows on
desktop too. The owner noticed it at the phone viewport (§18.3);
no-page-scroll is universal — §19.1 fixes both viewports with one
rule.

#### 19.0.2 BUG 2 (§18.2) — double vertical scroll: root cause

**The height chain, link by link (verified present at dev tip):**

- html/body: margin/padding 0 (`base.css:10–14`); the only in-flow
  content is `.app-shell`.
- `.app-shell { min-height: 100dvh; display: flex; flex-direction:
  column }` (`routes/+layout.svelte:110–114`) — in notext mode its
  only in-flow child on /harness is `.shell` (the toast layer is
  `position: fixed`, :115–129; the TabBar is bleak-only, :95; legacy
  routes are gated, `flags.ts:58`).
- `.shell { display: flex; height: 100dvh }`
  (`harness/+layout.svelte:355–361`).
- `.pane { flex: 1; min-width: 0; display: flex; flex-direction:
  column; overflow-y: auto; position: relative }` (…:362–372) —
  cross-axis stretch of the definite 100dvh shell → the pane is
  exactly viewport-height. **The pane is the scroll container
  (§13.3.1) and must STAY one** — Agents/Settings are long pages that
  scroll it; §19.2 does not touch it.
- `.dialog { flex: 1; min-height: 0; … }`
  (`harness/+page.svelte:665–670`) — the sessions page IS a bounded
  column: flex-basis 0% + grow fills the pane exactly, and
  `min-height: 0` removes the automatic minimum, so it can never
  exceed the pane.
- `.transcript-area { flex: 1; min-height: 0; min-width: 0 }`
  (…:674–681); `.transcript { flex: 1; min-height: 0 }`
  (`Transcript.svelte:77–87`); `.scroller { flex: 1; min-height: 0;
  overflow-y: auto }` (…:88–97) — the messages area is the one inner
  vertical scroll.
- `.composer-area { flex: none }` (…:759–762) — the composer is
  pinned as the last flex:none row of the bounded column;
  AgentHeader (`min-height: 48px`, AgentHeader.svelte:54–63) and
  SessionChipRow (`.chips`, SessionChipRow.svelte:60–66) are
  content-sized above it.
- The retired mobile dock clearance (§14.2/§16.2) is gone: the
  §14.2.5 dock was deleted; the mobile drawer is off-canvas
  (`position: fixed`, HarnessSidebar.svelte:360–380); the §18.4
  title-row clearance is `padding-left` only
  (`+layout.svelte:428–432`) — no vertical residue anywhere.

**Candidate disposition (the owner's §18.2 hypotheses):**
(1) *the sessions page grows unbounded inside the pane* — NOT
reproducible at dev tip: `.dialog { flex: 1; min-height: 0 }` +
`.transcript-area { flex: 1; min-height: 0 }` exist and bound the
column (evidence above).
(2) *the composer in normal flow after a content-height transcript* —
NOT reproducible: the transcript is not content-height; it is the
flex:1/min-height:0 remainder of the bounded column.
(3) *min-height: auto on a flex child again* — the only links that
could break the chain are `.dialog`/`.transcript-area`/
`.transcript`/`.scroller`, and ALL FOUR carry `min-height: 0`.

**Static verdict: at dev tip dbafec6 the sessions page is statically
an exactly-viewport-height column — neither the document nor the pane
has vertical overflow to scroll on /harness — at BOTH viewports.**
The v45 sweep's source pins (verification-v45.md items 15–18) passed
for the same reason: happy-dom asserts source text, not computed
layout. The owner's live reproduction is therefore phone-side, and
the surviving root cause is the one link class the static chain
cannot see:

**Root cause (named): the shell chain is keyed entirely to
DYNAMIC-viewport units with NO keyboard/visual-viewport handling on
the harness.** `.shell` is `height: 100dvh` and the document pin is
`.app-shell`'s `min-height: 100dvh` — both track the dynamic
viewport, which on real phone browsers re-resolves under the user at
exactly the long-chat moment: opening the composer keyboard. iOS does
NOT resize the layout viewport when the on-screen keyboard opens
(repo-documented: `docs/bugs/ios-keyboard-viewport-1.md:14–29` — the
identical `.app-shell { min-height: 100dvh }` shell was already
diagnosed as this bug family's root cause on the creation chat): the
document stays full-height, the visual viewport shrinks behind the
keyboard, and iOS pans the document to reveal the focused composer —
a vertical scroll of the WHOLE main screen on top of the messages
area's own scroll. A long chat is precisely the state where the user
is deep-scrolled in the messages area and typing (the composer
focused), which is why the report reads "once the chat is long
enough"; at a desktop viewport — and in devtools phone emulation,
where no keyboard exists and `dvh ≡ vh` is constant — the chain
conforms, matching the v45 sweep's all-PASS result. The harness has
NONE of the join flow's machinery for this
(`JoinFlow.svelte:503–560` — creation-scoped by design).

**Worker note (honest-verification fallback):** §19.2's first action
is a live reproduction at a phone viewport with a long chat (the
owner's §18.2.2 "verify the root cause"). If that reproduction shows
the PANE (not the document) scrolling vertically where no keyboard is
involved, then one of the §19.0.2 chain links has regressed — the
§19.4 chain pins name each link so the regressed one is identifiable
immediately, and the fix is then that link itself (the chain, never
the pane: `.pane`'s `overflow-y: auto` stays for Agents/Settings).

### 19.1 BUG 1 fix spec — the exact minimal CSS set (element-by-element)

All changes live in
`apps/web/src/lib/components/notext/sessions/MessageTurn.svelte`
only. No component changes elsewhere; ToolCallRow is untouched
(the §18.5d pins preserved byte-for-byte).

1. **`.agent .text.md` gains `width: 100%`** (keep `min-width: 0`,
   `overflow-wrap`, all typography). The definite width kills the
   fit-content/min-content flooring at the source: the container
   becomes exactly `.text-col`'s width (bounded by the
   `.agent`/`.turn`/`.scroller` `min-width: 0` chain), every paragraph
   wraps at the real width, and the fenced `pre` (a block with
   `width: auto`) becomes exactly the container's inner width — the
   screen's inner width (the scroller's 16px paddings each side) —
   with its code scrolling INSIDE via the standing `overflow-x: auto`.
   **Universal — both viewports:** desktop has the same latent
   mechanism (§19.0.1); the visible desktop delta is none (agent text
   has no box/background: a full-width text container starts at the
   same left edge; the §18.5b copy icon stays under the text at its
   left edge). The mobile `.md :global(pre) { max-width: 100% }`
   (pass-4, §18.5c) is RETAINED — now truly relative to a bounded
   container (and asserted by its existing pin).
2. **`overflow-wrap: break-word` → `overflow-wrap: anywhere` on BOTH
   `.user .text.md` and `.agent .text.md`.** `anywhere` — unlike
   `break-word` — reduces the min-content intrinsic size: the
   structural guarantee that NO string (URL, token, code span) can
   inflate intrinsic widths anywhere up the chain, even if a future
   rule reintroduces a fit-content context. Normal-text wrapping
   behavior is unchanged.
3. **NO `overflow-x: hidden` anywhere — no masking.** Horizontal
   containment is structural: the ONLY horizontal scroll containers on
   the page are the two already permitted (§18.1.4) — `.md pre` (the
   inner code scroll) and ToolCallRow's mobile `.toolrow` (the
   command-row scroll). Everything else wraps. The `.pane`'s computed
   `overflow-x: auto` (from `overflow-y: auto`, +layout.svelte:369)
   stays untouched as a never-engaging backstop — §19.3 AC 1 asserts
   `scrollWidth == clientWidth` on the pane and the scroller under the
   worst-case fixtures.
4. **Pass-4 behavior preserved:** the agent message's left-edge
   alignment (mobile avatar drop + `gap: 0`, :142–147 — byte-unchanged),
   the code block narrowing to the inner width + the inner scroll, and
   system-command blocks style-neutral with their own row scroll. The
   `.copy-row` (fit-content by design, :129–132) is unaffected —
   `align-items: flex-start` STAYS on `.text-col` (the width fix makes
   it harmless).

### 19.2 BUG 2 fix spec — the bounded-height column + the dynamic-viewport shell

Scoped to the sessions page's inner column and the harness shell's
viewport keying. **The pane is NOT touched** — `overflow-y: auto`
stays (Agents/Settings keep scrolling it as before); **no
`overflow: hidden` masking anywhere.**

1. **The bounded column chain — pin, don't rebuild.** Every link is
   present and correct at dev tip (§19.0.2):
   `.dialog { flex: 1; min-height: 0 }` →
   `.transcript-area { flex: 1; min-height: 0 }` →
   `.transcript { flex: 1; min-height: 0 }` →
   `.scroller { flex: 1; min-height: 0; overflow-y: auto }`, with
   `.composer-area { flex: none }` pinning the composer at the bottom
   of the viewport column and AgentHeader/SessionChipRow content-sized
   above it. No CSS change is required for the static chain; the fix
   codifies it as source pins (§19.4) so the reported regression
   cannot reappear silently.
2. **The dynamic-viewport fix (the root cause): hoist ONE shared
   `--app-height` driver and consume it on the harness shell.**
   - Extract the join flow's persona-step viewport machinery
     (`JoinFlow.svelte:531–560`: the `visualViewport` resize/scroll
     listeners, the `--app-height` write on `documentElement`, the
     overflow locks, the full teardown) into a shared module
     `lib/notext/appHeight.ts` — ONE writer of `--app-height`
     app-wide (sweep-pinned: exactly one `setProperty('--app-height')`
     site). JoinFlow consumes the module unchanged — its pinned
     suites (keyboard-viewport.test.ts; join-flow.test.ts) stay green;
     no behavior change on the creation flow.
   - The harness layout mounts the driver while the shell is rendered
     and adds ONE gate to its styles:
     `.app-shell:has(> .shell)` → the height trio
     `height: 100vh; height: 100dvh; height: var(--app-height,
     100dvh);` **+ `min-height: 0`** (the fallback-then-dvh-then-
     dynamic-px ordering is the keyboard-viewport.test.ts:112–134 pin
     pattern; the `:has(> …)` gate pattern is the repo precedent,
     JoinFlow.svelte:640/672; the `min-height: 0` is the 2026-11-23
     iOS correction — the layout's 100dvh min-height would otherwise
     pin the shell un-shrunk, ios-keyboard-viewport-1.md:21–33).
   - Effect: on a phone the harness shell is EXACTLY the currently
     visible viewport — when the composer keyboard opens, the shell
     shrinks to the remaining height, the composer stays visible above
     the keyboard, and the document has no overflow to pan: the
     reported second vertical scroll disappears structurally. On
     desktop (and whenever no keyboard is present) `--app-height`
     equals the viewport height — the rendering is byte-identical to
     today.
   - The gate keys on `> .shell`, so it covers every /harness/* page
     uniformly (Agents/Settings keep their pane scroll — the gate
     changes only the shell's height KEYING, not the pane's overflow);
     the join flow (`.app-shell > .join`) does not match it.
   - **§TWO-LEVEL CHAT — FINAL STATE (2026-12-09, owner directive; the
     simplification after the bug-report-4/5 rounds):** the harness chat
     is a **two-level structure**, mobile (<768px):
     **LEVEL 1** — the whole dialog except the input, ONE fixed
     full-screen layer (`.chat-layer`, inset 0) the keyboard can NEVER
     resize (it just overlays the bottom — the footer placeholder and
     possibly the last message sit behind the keyboard,
     **owner-accepted**); in the input's place it carries a **footer
     placeholder** with the SAME height as the input block (measured via
     a ResizeObserver — the textarea auto-grows to 6 rows). **LEVEL 2**
     **LEVEL 2**
     — the input block ALONE (`.composer-layer`), fixed, its **BOTTOM
     edge pinned to the KEYBOARD'S OVERLAP of the layout viewport**:
     `bottom: var(--app-kb, 0px)` where the driver writes
     `--app-kb = max(0, clientHeight - visualViewport.height)` (the
     keyboard + the bottom safe-area) — **PAN- AND SCROLL-INDEPENDENT**:
     a fixed element is screen-stable, so the composer stays glued to
     the keyboard's top edge no matter how iOS pans or scrolls
     underneath (z-index 10: above level 1, below the drawer/scrim 30
     and the modals 40); it settles back onto the placeholder when the
     keyboard closes, and the textarea auto-grow lifts the block
     UPWARD from the pinned bottom. The former
     `top = --app-top + --app-height` mirror JUMPED the composer up
     (the owner's 2026-12-10 report): the focus-time offsetTop spike
     landed in the sum and Safari 26 reports vv.height excluding the
     bottom safe-area. The harness runs the
     driver in the **no-transform mode** (`panCompensation: false`): the
     body `translateY` is RETIRED — the level 2 `bottom` IS the
     compensation, rewritten every frame by the **§SELF-HEAL loop** (the
     continuous rAF loop while an editable is focused + the ~700ms
     focusout grace — the values converge within one frame of any settle
     timing). Desktop (≥768px): both layers static — the plain in-flow
     column, the placeholder hidden (no keyboard machinery needed). The
     backdrop-hide machinery (3877790/3404529) is RETIRED with the
     structure: level 1 never shrinks, so the centered backdrop can never
     overflow the composer. Devops follow-up stands: align
     vite-plugin-svelte with vite 8 (the raw-CSS dev pipeline drops
     `:global()` rules — see the §21.1 note).
     overflow the composer. Devops follow-up stands: align
     vite-plugin-svelte with vite 8 (the raw-CSS dev pipeline drops
     `:global()` rules — see the §21.1 note).
   - The iOS pan suppression follows the accepted task-134 pattern
     (documentElement overflow lock + window scroll pin during the
     pan, fully restored on teardown — `JoinFlow.svelte:545–560`,
     ios-keyboard-viewport-1.md fix items 2–3), applied while the
     harness shell is mounted. This is NOT the structural fix and
     never does layout work — the structural fix is the height gate
     (no document overflow exists to pan); the lock only suppresses
     iOS's transient pan jitter. If the worker's live re-test shows
     the pan fully cured by the gate alone, the lock may be omitted —
     record the outcome either way in the handover report.
3. **Both viewports:** desktop unchanged (identity above); phone = the
   fix. Both re-verified per §19.3 AC 6–7 (the owner's §18.2.3).
4. **No API change, no new dependency** — the driver is a refactor of
   existing repo code.

### 19.3 Acceptance criteria (pass 5 — tester-verifiable)

**BUG 1 (§18.1) — horizontal overflow:**
1. At a phone viewport AND at desktop, with an agent message
   containing a 200-character unbroken string AND a fenced code block
   with a 200-column line: the document, the `.pane` and the messages
   `.scroller` all have `scrollWidth == clientWidth` — NO horizontal
   page-level scroll under any circumstances; the horizontal
   scrollbars exist ONLY on the `.md pre` and (mobile) the
   ToolCallRow.
2. The code block's box is exactly the screen's inner width (the
   turn's full content width — the scroller's 16px paddings each
   side): its scrollbar sits at the screen's inner edge; the code
   scrolls horizontally INSIDE the block; the block never scrolls the
   page or the transcript.
3. Plain agent text (including long URLs/tokens) wraps — it never
   overflows the screen width and never scrolls horizontally.
4. System-command rows (ToolCallRow) are unchanged: mobile inner row
   scroll with NO visual restyle (13px mono face, colors, chevron,
   hover/focus); desktop keeps the ellipsis clamp; the expanded raw
   panel is unchanged (pass-4 §18.5d byte-preserved).
5. Pass-4 items preserved: mobile agent text starts flush at the
   turn's left edge (avatar dropped, gap 0); desktop keeps avatar +
   gap; the copy icon sits under the text at its left edge in both
   layouts.

**BUG 2 (§18.2) — vertical scrolling:**
6. With a long chat history (enough turns that the messages area
   scrolls): the document is NOT scrollable (`scrollHeight ==
   clientHeight` on html/body) and the `.pane` has
   `scrollHeight == clientHeight` on /harness — NO vertical scrollbar
   outside the messages area — at BOTH desktop and phone viewports.
7. The ONLY vertical scroll on the sessions page is the messages
   `.scroller`; the composer stays pinned at the bottom of the
   viewport column — visible above the on-screen keyboard when it
   opens (the shell shrinks to the remaining visible height; no
   keyboard pan of the document).
8. Other screens unaffected: Agents and Settings still scroll the pane
   vertically as before; the landing, join flow and gated legacy
   routes are untouched; the drawer (open/close/scrim/Esc/focus
   trap/persistence) is unchanged.

**Cross-cutting:**
9. **No API endpoint added/changed/removed; no new dependency.** The
   sessions surfaces keep exactly the notext-node A2A Conversations
   Hub API 1.1.0 contract (unchanged): `GET /api/me`,
   `GET/POST /api/agents/{id}/chats`,
   `GET/POST/DELETE /api/agents/{id}/chats/{chat_id}`,
   `GET /api/agents/{id}`, `GET /api/health` (the round's input
   swagger `/mount/bleak-node/docs/swagger.json` is the legacy bleak
   API — the live contract the SPA calls is
   `/mount/notext-node/internal/swagger/openapi.json`, read-only).
10. Regression guards all green: the pass-3 markdown/XSS safety suite
    (notext-markdown — 16 items incl. copy parity = raw source); the
    pass-2 optimistic render + empty-state backdrop gates
    (§14.4.2/§14.4.3); the pass-4 drawer/title-row/UserChip suite; the
    §18.5a–d sessions pins (with the sanctioned §19.4 additions).
11. The §19.4 pins land with this round: the new sessions describe
    blocks (MessageTurn width/overflow-wrap + the bounded-chain and
    app-height gate pins), the single-writer app-height sweep, and the
    join flow's pinned suites staying green byte-for-byte (the driver
    refactor is behavior-neutral there).

### 19.4 Test strategy — source pins + structural DOM pins (the happy-dom limitation documented)

Follows the repo's documented patterns: the `firstRule()` source-pin
style of `tests/notext-sessions-page.test.ts` (the §18.5b–d describes,
:1037–1072), the height-trio ordering pins of
`tests/keyboard-viewport.test.ts` (:112–134), and the one-shot method
of verification-v45 §25 — **live-browser smoke is the pre-event manual
checklist's domain**.

**Documented limitation (assert in the suite's header comment):**
happy-dom cannot compute media queries or layout — `scrollWidth`/
`scrollHeight` are not derivable, so both-viewport and long-content
geometric truths are pinned as SOURCE rules (the CSS the browser will
apply); the live geometric verification is the pre-event manual smoke
at a phone viewport with a long chat (the owner's §18.3 protocol).

1. **Source-CSS pins (MessageTurn):** `.agent .text.md` contains
   `width: 100%`; BOTH `.md` containers match
   `overflow-wrap:\s*anywhere` and NOT `break-word`; the mobile block
   still matches `.md :global(pre)\s*\{[^}]*max-width:\s*100%` and the
   base pre still matches `overflow-x:\s*auto`; the §18.5b avatar/gap
   mobile rules byte-unchanged; the desktop pre carries no width cap.
2. **Source-CSS pins (ToolCallRow):** the §18.5d mobile block
   byte-unchanged (a regression guard, not a new rule).
3. **Source-CSS pins (the bounded column chain — BUG 2, per link):**
   `harness/+page.svelte`: `.dialog { flex: 1; min-height: 0 }`,
   `.transcript-area { flex: 1; min-height: 0; min-width: 0 }`,
   `.composer-area { flex: none }`; `Transcript.svelte`:
   `.transcript { flex: 1; min-height: 0 }`,
   `.scroller { flex: 1; min-height: 0; overflow-y: auto }`;
   `harness/+layout.svelte`: `.pane` keeps `overflow-y: auto` (the
   §13.3.1 pin) and the new `.app-shell:has(> .shell)` gate carries
   the ordered trio `100vh → 100dvh → var(--app-height, 100dvh)` +
   `min-height: 0` (ordering asserted per the
   keyboard-viewport.test.ts pattern).
4. **Driver pins:** `lib/notext/appHeight.ts` exists; a sweep asserts
   exactly ONE `setProperty('--app-height'` site app-wide;
   JoinFlow's persona machinery delegates to it (grep pins) — its
   suites green.
5. **Structural DOM pins (happy-dom render):** the sessions dialog
   renders the ancestor chain
   `section.dialog > div.transcript-area > div.transcript >
   div.scroller > div.turn` around a MessageTurn (classList
   assertions — structure, not computed layout); the composer area is
   the dialog's last flow child.
6. **Long-content fixtures:** MessageTurn rendered with (a) a
   200-character unbroken string and (b) a fenced block with a
   200-column line — the pins above are asserted against the component
   source that renders them (the geometric assertion itself is the
   manual smoke); the fixtures live in the test file as constants.

### 19.5 Summary + recommended task slicing

**The two ROOT CAUSES (one sentence each):**
- **BUG 1:** `.text-col`'s `align-items: flex-start`
  (MessageTurn.svelte:116) sizes `.agent .text.md` to fit-content,
  whose floor is the min-content width — inflated by the fenced
  `pre`'s longest line and by any unbreakable string (because
  `overflow-wrap: break-word` does not reduce min-content) — so the
  container, its text AND its code blocks exceed the screen and the
  messages scroller (computed `overflow-x: auto`) scrolls
  horizontally; the pass-4 pre cap was relative to the already-
  oversized container and capped nothing.
- **BUG 2:** the sessions page's bounded flex column is statically
  complete at dev tip (`.dialog`/`.transcript-area`/`.transcript`/
  `.scroller` all `flex: 1; min-height: 0`, evidence §19.0.2) — the
  surviving root cause is the shell's dynamic-viewport keying
  (`height: 100dvh` shell + `min-height: 100dvh` document pin, no
  keyboard handling): on a real phone the keyboard-open state leaves
  the document taller than the visible viewport and iOS pans it — the
  reported second vertical scroll (the repo-documented
  ios-keyboard-viewport family).

**The fix set:** BUG 1 = `width: 100%` on `.agent .text.md` +
`overflow-wrap: anywhere` on both `.md` containers (MessageTurn only,
universal, no masking); BUG 2 = pin the (already-correct) bounded
chain + hoist the shared `--app-height` driver (`lib/notext/
appHeight.ts`) + the `.app-shell:has(> .shell)` height-trio gate with
`min-height: 0` (+ the task-134 pan-suppression pattern); no
API/dependency changes.

**Desktop conformance:** BUG 1 — desktop does NOT conform today (the
mechanism is viewport-independent) and is fixed by the same universal
rule; BUG 2 — the static chain conforms at both viewports, the live
symptom is phone-side, and the fix's desktop rendering is identity.

**Recommended task slicing (for the worker round — the architect owns
the actual TZ split):** **ONE worker task for both bugs + the sweep**
— `feat/<hash>-sessions-pass5-overflow-bugs`: (a) the MessageTurn
width/overflow-wrap fix; (b) the appHeight hoist + harness gate
(+ JoinFlow delegation); (c) all §19.4 pins (sessions describes, chain
pins, driver sweep). Both bugs touch the same small file set
(MessageTurn + harness layout/page) and share the long-content
fixtures — splitting them would force two CI rounds over the same
chain. Single CI gate pre-merge as usual; the live phone/desktop
re-verification (AC 1–7) is the pre-event manual smoke item.

---

## 20. UI/UX revision amendment pass 6 (owner §19, 2026-12-06)

> Source: Concept §19 (2026-12-06) — the owner's small polish round, three
> areas: the agents "Network" block is DELETED, the Settings token
> Export/Import text buttons become ICONS at the top of the token form,
> and the sessions empty-state caption is rewritten with an interactive
> random question slot backed by a 128-question hardcoded list. §19
> supersedes where it conflicts; the superseded prior points carry
> one-line pointers in place (§17.4 → §20.3, §18.3(e) → §20.2; §4.5's
> Network-panel description and §15.1's `caption`-prop contract are
> superseded and recorded here without editing those sections).
> **Frontend-only — NO backend/API changes anywhere in this amendment**
> (owner §19.4); no new runtime dependencies. Design instance `1d306e20`,
> 2026-12-06, verified against the live dev tip 850b005.

### 20.0 Verification record (what the live surfaces look like at 850b005)

**The Network block (agents detail page):**

- `lib/components/notext/agents/NetworkPanel.svelte` (389 lines): the
  panel with the status filter (`all/queued/working/completed/failed`,
  :58–59), the contextId input (:60), Refresh (:200), "Load more"
  (:244–250), the expand-on-click `tasks/get` fetch with the counterparty
  pin (:109–132) and the first-load `$effect` (:163–165). Its i18n keys
  are `nt.agents.network.*` (title/explainer/filter_status/filter_context/
  refresh/load_more/empty/counterparty.unknown/counterparty.with/
  role.local/role.remote/artifacts/data/error/status.* — 19 keys,
  `en.ts:889–908`, `ru.ts:879–898`).
- The page `routes/harness/agents/+page.svelte`: the import (:45), the
  injected transport pair `networkListTasks`/`networkGetTask` (:238–253,
  calling `notext.a2aListTasks(agent.slug, …)` :246 and
  `notext.a2aGetTask(agent.slug, { id })` :252), the render
  `<NetworkPanel listTasks={…} getTask={…} />` (:409) and the header
  comment's network mention (:9).
- `TaskRow.svelte` and `TaskTranscript.svelte` have EXACTLY one
  consumer each: NetworkPanel (:24–25, :217, :237). The pure view-model
  module `lib/notext/a2aView.ts` (`taskRows`, `buildA2aTranscript`,
  `counterpartyFromHistory`, `counterpartyCardUrl`, the `A2aListRow`/
  `A2aTranscript` types) has exactly three consumers: NetworkPanel
  (:17–23), TaskRow (:13), TaskTranscript (:11) — all dying UI. Its test
  suite exists: `tests/notext-a2a-view.test.ts`.
- The public A2A client surface is a PACKAGE library, not UI:
  `packages/api-client/src/notext/client.ts` — `a2aRequest` transport
  (:150–161), `a2aSendMessage` (:164–167), `a2aGetTask` (:170–173),
  `a2aListTasks` (:176–179), tested at
  `packages/api-client/tests/notext-client.test.ts:113`
  (`a2aSendMessage` already has zero UI consumers at dev tip).
- Tests pinning the Network UI: `tests/notext-agents-page.test.ts`
  (the NetworkPanel render/expansion describes :1063+, the page-level
  network describes :597–691, :935, the import :228); the sweep test
  pins `agents/TaskRow.svelte` as a backend-link surface
  (`tests/sweep.test.ts:373–394`).
- Kit survivors: `ErrorCard` and the keys `nt.common.retry` /
  `nt.common.loading` are used by many live surfaces (login, record,
  harness layout/page, settings, agents panels) — they are NOT network-
  block-owned and stay.

**The TokenPanel lifecycle row (Settings > Agent token):**

- `lib/components/notext/settings/TokenPanel.svelte` — the §18.3a/b
  Export/Import TEXT buttons in `.lifecycle` (:150–166), followed by
  Restore (:167–176) and Revoke (:177–179); the hidden `.txt` file
  input (:183–190) and the `import_invalid` alert (:191–193); the
  deep-link focus lands on the Restore button (:114–124, `#nt-settings-
  renew`); the parent (SettingsView) owns custody (the `onexport` Blob
  download and the `onimport(text) → 'saved' | 'invalid'` verdict).
- The §13.0 icon-button contract exists and is exercised inline by
  `PortabilityPanel.svelte` (:82–115 — the 28px ghost `.icon-btn`,
  native `title` + `aria-label`, the §18.2b Export glyph
  `M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3`, §7 focus ring); the kit
  `IconCopyButton.svelte` carries the same metrics (:81–107). There is
  NO generic kit icon-action button — per-site inline buttons are the
  established pattern.

**The empty-state caption (sessions):**

- `lib/notext/emptyStateCopy.ts` — `CAPTION_EN`/`CAPTION_RU` (:28–32,
  the §17.4 one-paragraph A2A copy) and `emptyStateCaption(agentName,
  locale)` (:40–43, `{name}` interpolation); the page
  `routes/harness/+page.svelte` is the module's ONLY consumer —
  `<ChatEmptyState caption={emptyStateCaption(agentName, $locale)} />`
  (:545) inside the `emptyStateVisible` gate (:544).
- `lib/components/notext/sessions/ChatEmptyState.svelte` — the overlay
  `position: absolute; inset: 0; z-index: 0; pointer-events: none`
  (:43–50), the 96px `BleakMascot` (:33), the single
  `<p class="empty-caption">` (:34) with 14px / weight 400 /
  line-height 1.6 / `--text-secondary` / centered / `pre-line`
  (:64–73); the component carries NO interactive content today
  (header comment :16).
- The page's send flow: `send(message)` (:324–365 — the optimistic
  `pendingUser` driver, the create-first branch :326–328, the retry
  driver :367–370) and `createFirst(message)` (:378+); the Composer
  wiring is `onsend={(message) => void send(message)}` (:572). The
  caption is NOT persisted, NOT POSTed (§15 rule).
- Design tokens (§2.1): `--accent-blue` `#4493f8` is the LINKS token
  ("links, primary non-register actions, focus") — the question's
  affordance color; the §2 raw-hex sweep bans hardcoded hex in notext
  components.

### 20.1 Agents — the "Network" block deleted (owner §19.1)

UI-only deletion of the whole agent↔agent A2A network section of the
agent detail page. The panels' order on `/harness/agents` becomes:
selector row → identity → persona files (with the §18.2 export icon in
its header row) → **danger zone** (the network slot between the persona
block and the danger zone disappears).

**Exact removal surface (pinned):**

1. `NetworkPanel.svelte` — the whole component file is DELETED
   (script, markup, styles; every prop, filter, fetch, expansion and
   error state dies with it).
2. `TaskRow.svelte` and `TaskTranscript.svelte` — DELETED (each has
   exactly one consumer: NetworkPanel; keeping them would be dead UI
   code, the exact thing §19.1 forbids).
3. The page (`agents/+page.svelte`): the `NetworkPanel` import, the
   `networkListTasks`/`networkGetTask` wrapper functions and their
   `A2aTask` type import usage for them, the `<NetworkPanel …/>` render
   line and the header comment's network sentence are REMOVED — no
   orphaned props, handlers or comments.
4. The 19 `nt.agents.network.*` keys are removed from BOTH dictionaries
   (§20.5). `nt.common.retry` / `nt.common.loading` / `ErrorCard` STAY
   (many live consumers).
5. Tests rewritten: the NetworkPanel describes in
   `tests/notext-agents-page.test.ts` (:597–691, :935, :1063+ and the
   import at :228) are removed and replaced by ONE negative pin: the
   with-agent page renders NO "Network" section, no `nt.agents.network`
   string and no `tasks/list` transport call. The sweep test's
   `BACKEND_LINK_SURFACES` list drops `agents/TaskRow.svelte`
   (sweep.test.ts:377–382) — the remaining three surfaces
   (IdentityCard, SubdomainPanel, AgentHeader) keep their
   `rel="external"` pins.

**Retained-library decision (the §19.1 exception, recorded):**

- `lib/notext/a2aView.ts` is RETAINED as tested pure library code (the
  pass-4 `bundle.ts` discipline: orphaned pure functions, zero UI
  importers, test suite stays green). It is NOT dead UI code — it is
  the view-model layer for the public `tasks/list`/`tasks/get` data
  shape; if the network surface returns, only components are rebuilt
  on top of it. A sweep test pins the boundary: after the change, NO
  file under `src` imports `#lib/notext/a2aView` (zero UI importers,
  the §18.2 pattern) and `tests/notext-a2a-view.test.ts` stays green.
- The public A2A client surface in `packages/api-client` (`a2aRequest`,
  `a2aSendMessage`, `a2aGetTask`, `a2aListTasks`, the `A2aTask` types
  and `tests/notext-client.test.ts`) is NOT touched at all — the owner's
  §19.1 names "the public `tasks/list` client code may stay as a tested
  library"; it already is one (it lives in the package, outside the
  web UI, and one of its three convenience methods already has zero UI
  consumers). No package edit, no package test change.
- No backend/API change: the `POST /a2a/{slug}` JSON-RPC endpoints
  (tasks/list, tasks/get) keep existing on the node; this pass removes
  only their UI consumer. `notext.a2aListTasks`/`notext.a2aGetTask`
  appear NOWHERE in `src` after the change (sweep-pinned).

### 20.2 Settings > Agent token — Export/Import become ICONS at the top of the form (owner §19.2)

> **SUPERSEDED (2026-12-08):** the Agent token block was DELETED in pass
> 10 (§24.1) — its Export/Import icon-button pattern survives as the
> Tokens block's head actions (Import + "+"). Historical record below.

**Placement (pinned):** a small icon row at the TOP-RIGHT of the token
panel, on the panel-title line — the `h2` ("Agent token") stays
left-aligned, the two 28px icon buttons sit right-aligned on the same
row (`.token-head { display: flex; align-items: center;
justify-content: space-between }` wrapping title + `.token-icons` with
`gap: var(--nt-space-1)`; Export first, Import second — the §18.3 row
order preserved). This mirrors the §18.2 precedent of an icon button on
a panel's header row (the persona panel's Export). The head keeps this
row layout at every viewport (two 28px buttons cannot overflow; the
≤480px `.lifecycle` column stack does not apply to the head).

**Pattern (pinned — the §13.0 icon-button contract, implemented inline
in TokenPanel exactly as PortabilityPanel does, no new kit component):**

- 28×28px hit area on a 16×16px inline SVG
  (`stroke="currentColor"`, `stroke-width="1.3"`); transparent
  background; hover bg `--bg-overlay` + text `--text-primary`;
  radius `--nt-radius-input`; real `<button>` (Enter/Space).
- `:focus-visible` = 2px `--accent-blue` outline + `--nt-focus-ring`
  (§7).
- Tooltip = the native pattern: `title` + a matching `aria-label`,
  BOTH from the EXISTING keys — `nt.settings.token.export`
  ("Export token" / «Экспортировать токен») and
  `nt.settings.token.import` ("Import token" / «Импортировать
  токен»). The keys' VALUES are unchanged; they change CONSUMER from
  visible button text to title/aria-label (no key churn).
- Glyphs: Export = the §18.2b owner-pinned arrow-UP-out-of-tray path
  `M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3`; Import = its exact mirror,
  the arrow-DOWN-into-tray path `M8 7V14M5 11.5l3 3 3-3M2.5 2.5v3h11v-3`
  (16×16 viewBox, no fill).
- Disabled states carry over unchanged: Export disabled while `saving`
  or with no token stored (`!tokenPresent`); Import disabled while
  `saving`. No spinner (the export is a browser-local Blob download;
  the import's feedback is the hidden file input + the inline
  `import_invalid` alert, both unchanged).

**What moves OUT:** the two `.btn default` text buttons leave
`.lifecycle`. **The lifecycle row after removal: Restore · Revoke**
(green confirm first, destructive last — the existing order and styles;
the ≤480px column stack still applies to the row). All §17.3/§18.3
behavior pins are UNCHANGED and carry over verbatim: the export
filename EXACTLY `a2h_${agent.slug}-${Date.now()}.txt` (raw token, no
network call, no `saving` flip), the import flow (trim →
`AGENT_TOKEN_RE = /^a2h_[A-Za-z0-9_-]{8,}$/` → `saveAgentToken` →
`tokenVersion += 1`; invalid → the inline `role="alert"`
`nt.settings.token.import_invalid`, nothing written), NO token reveal
on either, the /harness/token deep-link focus STILL lands on Restore
(the panel's primary action — the icon row does not take the focus),
TokenPanel stays storage-free and fetch-free (TZ §I3; the page/parent
keeps every custody touch inside `agentTokens`).

**Accessibility:** the icon buttons are real labeled controls
(title + aria-label, visible focus, keyboard-activatable); the
lifecycle row's DOM order (Restore → Revoke) and the panel's
`aria-labelledby` heading are unchanged; tab order becomes
Export-icon → Import-icon → Restore → Revoke.

### 20.3 Sessions — caption rewrite + the random question slot + the 128-question module (owner §19.3)

> Superseded by §21.2/§21.3 (pass 7, 2026-12-07): the caption template is
> re-worded to DOUBLE quotes with the questions carrying their own
> trailing `?` (the `'{question}?'` template, the component's appended
> `?` and the parts function's `?`-strip hack are retired), the
> opening quote is glued to the question's first word with a
> word-joiner, and the 128-question everyday list is REPLACED ENTIRELY
> by the owner's 48-question business-networking list (verbatim, §21.3).

**New caption copy — the owner's RU wording VERBATIM (do not polish),
EN reference translation:**

- `CAPTION_RU` (template, ONE flowing paragraph, NO `\n`):
  `Привет! Я твой цифровой двойник. С помощью меня ты можешь быстрее
  найти полезные контакты, новые знакомства или подходящих партнеров
  по бизнесу! А для начала спроси: '{question}?'`
- `CAPTION_EN`:
  `Hi! I'm your digital twin. With me you can quickly find useful
  contacts, new acquaintances or suitable business partners! To start,
  ask: '{question}?'`
- The `{name}` agent interpolation is GONE (the new caption does not
  name the agent); the `{question}` slot is filled per §20.3.2. Both
  strings are dash-free (no `-`, `–`, `—`, no mid-dot) — the §17.4
  no-dash rule carries over to the new copy. The `?` and the closing
  `'` after the slot belong to the template.

**The questions module — `lib/notext/questions.ts` (NEW):**

- Exports: `QUESTIONS_EN`, `QUESTIONS_RU` (each EXACTLY 128 strings —
  the length is asserted in the module test), the type
  `EmptyStateLocale = 'en' | 'ru'` (re-exported/imported from
  emptyStateCopy's type), and the pure function
  `randomQuestion(locale: EmptyStateLocale, rng: () => number = Math.random): string`
  — `idx = Math.floor(rng() * QUESTIONS.length)`; the rng is INJECTABLE
  for tests (`rng() ∈ [0,1)`; `rng` always 0 → the first question,
  always →0.999… → the last).
- The list is the §15 single-copy-source discipline extended: ONE
  named module, hardcoded, NOT persisted, NOT POSTed, parity-test
  exempt like emptyStateCopy (deliberately outside the `nt.*` table).
- **The seam (pinned):** when a future API- or persona-provided
  question list replaces the constants, ONLY this module's internals
  change (a fetch/config read instead of the arrays) — zero
  rendering-path changes. `randomQuestion`'s signature is the only
  contract the rendering path depends on.
- Style: domestic/practical everyday searches ("find a boxing coach",
  "who is the best plumber in our area"), NO agent-network jargon, no
  dashes/hyphens, no trailing `?` (the caption's template supplies the
  `?`), lowercase first letter. The 128 EN/RU pairs:

| # | EN | RU |
| --- | --- | --- |
| 1 | find a boxing coach near me | найди тренера по боксу рядом со мной |
| 2 | find a piano tuner in my area | найди настройщика пианино в моём районе |
| 3 | who is the best plumber in our area | кто лучший сантехник в нашем районе |
| 4 | find an english tutor for my son | найди репетитора по английскому для сына |
| 5 | find a babysitter for saturday evening | найди няню на вечер субботы |
| 6 | recommend a dentist with good reviews | посоветуй стоматолога с хорошими отзывами |
| 7 | find a handyman to fix a leaking tap | найди мастера починить протекающий кран |
| 8 | where can I buy fresh vegetables today | где купить свежие овощи сегодня |
| 9 | find a dog walker in my neighborhood | найди выгульщика собак в моём районе |
| 10 | find a vet clinic open on sunday | найди ветклинику, работающую в воскресенье |
| 11 | recommend a good hair stylist for men | посоветуй хорошего парикмахера для мужчин |
| 12 | find a wedding photographer for july | найди свадебного фотографа на июль |
| 13 | find a massage therapist near my office | найди массажиста рядом с моим офисом |
| 14 | who repairs refrigerators at home | кто ремонтирует холодильники на дому |
| 15 | find a cleaning service for a 2 room apartment | найди клининг для двухкомнатной квартиры |
| 16 | where to order a birthday cake today | где заказать торт на день рождения сегодня |
| 17 | find a driving instructor with a car | найди инструктора по вождению с машиной |
| 18 | recommend a family doctor taking new patients | посоветуй семейного врача, принимающего новых пациентов |
| 19 | find a personal trainer for beginners | найди личного тренера для начинающих |
| 20 | find a french tutor for adults | найди репетитора по французскому для взрослых |
| 21 | who can assemble furniture from a store | кто может собрать мебель из магазина |
| 22 | find an electrician to install a chandelier | найди электрика установить люстру |
| 23 | where is the nearest pharmacy open now | где ближайшая аптека, открытая сейчас |
| 24 | find a nail salon open until late | найди салон маникюра, работающий допоздна |
| 25 | recommend a car mechanic I can trust | посоветуй автослесаря, которому можно доверять |
| 26 | find a math tutor for 9th grade | найди репетитора по математике для 9 класса |
| 27 | find a yoga studio with morning classes | найди студию йоги с утренними занятиями |
| 28 | who repairs laptops quickly and cheaply | кто быстро и недорого ремонтирует ноутбуки |
| 29 | find a moving company for a small apartment | найди перевозчика для небольшой квартиры |
| 30 | where to buy bicycle parts this weekend | где купить запчасти для велосипеда в эти выходные |
| 31 | find a guitar teacher for my daughter | найди преподавателя гитары для дочери |
| 32 | recommend a good sushi place nearby | посоветуй хорошее место с суши рядом |
| 33 | find a tailoring studio to take in a jacket | найди ателье, чтобы ушить пиджак |
| 34 | find a shoe repair shop nearby | найди обувную мастерскую рядом |
| 35 | who can look after my cat while I travel | кто может присмотреть за моим котом в поездке |
| 36 | find a speech therapist for a 5 year old | найди логопеда для ребёнка 5 лет |
| 37 | recommend a lawyer for a rental contract | посоветуй юриста по договору аренды |
| 38 | find an accountant for a small business | найди бухгалтера для небольшого бизнеса |
| 39 | where to print photos in one hour | где напечатать фотографии за один час |
| 40 | find a flower delivery with same day service | найди доставку цветов в день заказа |
| 41 | recommend a good gym with a pool | посоветуй хороший зал с бассейном |
| 42 | find a swimming coach for kids | найди тренера по плаванию для детей |
| 43 | who installs air conditioners with a warranty | кто устанавливает кондиционеры с гарантией |
| 44 | find a tutor to prepare for an exam | найди репетитора для подготовки к экзамену |
| 45 | where can I rent a car without a deposit | где взять машину напрокат без залога |
| 46 | find a pet grooming salon for a poodle | найди салон груминга для пуделя |
| 47 | recommend a roofing company for minor repairs | посоветуй кровельную компанию для мелкого ремонта |
| 48 | find a translator from german to english | найди переводчика с немецкого на английский |
| 49 | find a chess coach online | найди шахматного тренера онлайн |
| 50 | where to buy a used stroller in good condition | где купить подержанную коляску в хорошем состоянии |
| 51 | recommend a barber shop open late | посоветуй барбершоп, открытый допоздна |
| 52 | find a dance school for adults with no experience | найди школу танцев для взрослых без опыта |
| 53 | who can replace a broken window at home | кто может заменить разбитое окно дома |
| 54 | find a nutritionist for a healthy diet plan | найди нутрициолога для плана здорового питания |
| 55 | where to order pizza that is open now | где заказать пиццу из работающих сейчас |
| 56 | find a piano teacher who makes home visits | найди преподавателя фортепиано с выездом на дом |
| 57 | recommend a psychologist for teenagers | посоветуй психолога для подростков |
| 58 | find a notary office working on saturday | найди нотариуса, работающего в субботу |
| 59 | where to get documents translated quickly | где быстро перевести документы |
| 60 | find an art class for kids nearby | найди художественный кружок для детей рядом |
| 61 | recommend a reliable handyman for small repairs | посоветуй надёжного мастера для мелкого ремонта |
| 62 | find a tennis court to book for saturday | найди теннисный корт на субботу |
| 63 | who repairs washing machines at home | кто ремонтирует стиральные машины на дому |
| 64 | find a kindergarten with an english program | найди детский сад с английской программой |
| 65 | where to buy fresh flowers in the morning | где купить свежие цветы утром |
| 66 | find a tattoo artist with a clean portfolio | найди тату мастера с аккуратным портфолио |
| 67 | recommend a good optometrist nearby | посоветуй хорошего офтальмолога рядом |
| 68 | find a car wash open right now | найди автомойку, открытую прямо сейчас |
| 69 | who can help carry a heavy sofa upstairs | кто поможет поднять тяжёлый диван на этаж |
| 70 | find a realtor for renting an apartment | найди риелтора для аренды квартиры |
| 71 | find a vocal coach for singing lessons | найди вокального тренера для уроков пения |
| 72 | where to get keys duplicated near me | где сделать дубликат ключей рядом со мной |
| 73 | recommend a bakery with fresh bread in the morning | посоветуй пекарню со свежим хлебом утром |
| 74 | find a piano school for a 6 year old | найди фортепианную школу для ребёнка 6 лет |
| 75 | who can hem curtains at home | кто может подшить шторы на дому |
| 76 | find a table tennis club with open training | найди клуб настольного тенниса с открытыми тренировками |
| 77 | where to buy office chairs with delivery | где купить офисные кресла с доставкой |
| 78 | find a dog training class for a puppy | найди курсы дрессировки для щенка |
| 79 | recommend a dermatologist with good reviews | посоветуй дерматолога с хорошими отзывами |
| 80 | find a hiking guide for a weekend trip | найди гида для похода на выходные |
| 81 | who installs security cameras at home | кто устанавливает камеры наблюдения дома |
| 82 | find a babysitter with early morning hours | найди няню с ранними утренними часами |
| 83 | where to order groceries with fast delivery | где заказать продукты с быстрой доставкой |
| 84 | find a spanish tutor for beginners | найди репетитора по испанскому для начинающих |
| 85 | recommend a good bookshop with a cafe | посоветуй хорошую книжную с кафе |
| 86 | find a bicycle repair shop nearby | найди веломастерскую рядом |
| 87 | who can tutor my child in chemistry | кто может заниматься химией с моим ребёнком |
| 88 | find a massage therapist for back pain | найди массажиста для спины |
| 89 | where to rent a projector for one evening | где взять проектор напрокат на вечер |
| 90 | find a caterer for a small office party | найди кейтеринг для небольшого офисного праздника |
| 91 | recommend a plumber who works weekends | посоветуй сантехника, работающего в выходные |
| 92 | find a pilates studio close to work | найди студию пилатеса рядом с работой |
| 93 | who repairs watches and changes batteries | кто ремонтирует часы и меняет батарейки |
| 94 | find a wedding venue for 30 guests | найди площадку для свадьбы на 30 гостей |
| 95 | where to get a passport photo taken now | где срочно сделать фото на документы |
| 96 | find a language exchange partner in my city | найди партнёра для языкового обмена в моём городе |
| 97 | recommend a good dentist for kids | посоветуй хорошего детского стоматолога |
| 98 | find a fishing guide with a boat | найди рыболовного гида с лодкой |
| 99 | who can paint the walls in my apartment | кто может покрасить стены в моей квартире |
| 100 | find a snowboarding instructor in the mountains | найди инструктора по сноуборду в горах |
| 101 | where to buy fresh fish today | где купить свежую рыбу сегодня |
| 102 | find a nurse for home visits for my mother | найди медсестру для визитов на дом для мамы |
| 103 | recommend a reliable courier service | посоветуй надёжную курьерскую службу |
| 104 | find a sewing machine repair service | найди мастерскую по ремонту швейных машин |
| 105 | who can help set up a home wifi network | кто поможет настроить домашний wifi |
| 106 | find a barista course for beginners | найди курс бариста для начинающих |
| 107 | where to get winter tires changed nearby | где рядом переобуть зимние шины |
| 108 | find a pottery workshop for two people | найди гончарную мастерскую для двоих |
| 109 | recommend a good plumber in the suburbs | посоветуй хорошего сантехника в пригороде |
| 110 | find a career coach for a job change | найди карьерного консультанта для смены работы |
| 111 | who repairs garage doors at home | кто ремонтирует гаражные ворота на дому |
| 112 | find a night nurse for a newborn | найди ночную няню для новорождённого |
| 113 | where to buy a small desk for a home office | где купить небольшой стол для домашнего офиса |
| 114 | find a drawing teacher for my daughter | найди преподавателя рисования для дочери |
| 115 | find a locksmith for a lost key | найди слесаря по утерянному ключу |
| 116 | where to order a custom cake with a photo | где заказать торт с фото на заказ |
| 117 | find a badminton partner at my level | найди партнёра по бадминтону моего уровня |
| 118 | recommend a moving company with packing service | посоветуй перевозчика с услугой упаковки |
| 119 | who can teach programming for beginners | кто может учить программированию с нуля |
| 120 | find a hairdresser who makes home visits | найди парикмахера с выездом на дом |
| 121 | where to get a suit tailored for a wedding | где сшить костюм на свадьбу |
| 122 | find a dog kennel for the vacation dates | найди передержку для собаки на время отпуска |
| 123 | recommend a good physiotherapist nearby | посоветуй хорошего физиотерапевта рядом |
| 124 | find a tour guide for old town walking routes | найди гида для прогулки по старому городу |
| 125 | who installs dishwashers at home | кто устанавливает посудомоечные машины дома |
| 126 | find a morning running group nearby | найди утреннюю беговую группу рядом |
| 127 | where to buy gym equipment secondhand | где купить тренажёры с рук |
| 128 | find a first aid course on a weekend | найди курс первой помощи в выходные |

**The caption module — `lib/notext/emptyStateCopy.ts` re-shaped (the
§15/§17.4 seam intact, superseded where noted):**

- `CAPTION_EN` / `CAPTION_RU` are RE-VALUED to the §20.3.1 templates
  (header comment re-pointed to §20.3 / Concept §19.3).
- New exports: `emptyStateCaption(question: string, locale):
  string` — the full plain string with `{question}` replaced (test /
  parity use and the future non-interactive fallback), and
  `emptyStateCaptionParts(locale): { intro: string; outro: string }`
  — the template split at the `{question}` slot: `intro` = everything
  through the opening `'` (…To start, ask: ' / …спроси: '), `outro` =
  the closing `'`. Module test invariant:
  `emptyStateCaption(q, locale) === parts.intro + q + '?' +
  parts.outro` for both locales.
- `emptyStateCaption(agentName, locale)`'s old `{name}` signature is
  REPLACED (no dead parameter); the page's caption call-site changes
  accordingly (below). `agentName` keeps its other page uses
  (the Composer prop).

**The component — `ChatEmptyState.svelte` (§15's required `caption`
prop is SUPERSEDED):**

- New props: `intro: string`, `outro: string`,
  `onask: (question: string) => void`, plus an OPTIONAL
  `question?: string` (test override; production callers omit it).
- **The random mechanism (pinned):** the component picks the question
  ONCE at component INIT (`let question = $state(props.question ??
  randomQuestion($locale))`) — each MOUNT is a fresh random pick; it
  is NOT cached per user or session and NOT re-rolled on unrelated
  reactive updates while the backdrop stays mounted. An effect re-picks
  when `$locale` changes while mounted. The page keys the backdrop
  instance on the active session — `{#key activeChatId ?? 'none'}`
  wrapping the `{#if emptyStateVisible}` block (:544–546) — so every
  empty-state appearance (including a switch between two empty
  sessions) remounts and re-rolls; the no-session state-B dialog uses
  the same mechanism (key `'none'`).
- Markup (pinned): the caption `<p class="empty-caption">` now renders
  `{intro}<button type="button" class="empty-question" onclick={() =>
  onask(question)}>{question}?</button>{outro}` — the button is INLINE
  inside the flowing text; the `?` is part of the button's clickable
  text; everything else in the caption stays plain text.
- **The question button styles (pinned):** `pointer-events: auto`
  (the ONLY interactive element in the overlay), `display: inline`,
  `background: none`, `border: none`, `padding: 0; margin: 0`,
  `font: inherit` (same 14px/1.6 metrics — no layout impact),
  `color: var(--accent-blue)` — the §2.1 LINKS token, NEVER a
  hardcoded value — and `text-decoration: none` with NO underline in
  any state (rest, hover, focus; no hover style change beyond the
  cursor), `cursor: pointer`, and the §7 focus ring on
  `:focus-visible` (2px `--accent-blue` outline + `--nt-focus-ring`).
- **The click wiring (pinned):** the page renders
  `<ChatEmptyState intro={emptyParts.intro} outro={emptyParts.outro}
  onask={(q) => void send(q)} />` where `emptyParts =
  $derived(emptyStateCaptionParts($locale))`. `send` is the page's
  EXISTING normal flow: the create-first branch when no session is
  active (`createFirst`, :378+) or the usual
  `postChatMessage` + optimistic `pendingUser` render (:341–353) —
  the question arrives exactly as if the user had typed it and pressed
  Enter, INCLUDING the trailing `?` (the full rendered button text is
  what is sent). The composer textarea is NOT filled. The click
  anywhere else — the mascot, the intro/outro text, the surrounding
  overlay — does NOTHING: the overlay stays `pointer-events: none`
  and the button is its sole `pointer-events: auto` descendant.
- Everything else about the backdrop is UNCHANGED: the §14.4.2/§15
  overlay mechanics (`absolute; inset: 0; pointer-events: none;
  z-index: 0`, grid-centered, painted under the transcript), the
  `knownEmpty` gate, the 96px mascot (`idle`, `aria-hidden`), the
  `.empty-inner` gap/max-width, the caption typography (14px / weight
  400 / line-height 1.6 / `--text-secondary` / centered /
  `white-space: pre-line`, inert without breaks), and the purely
  presentational contract (no layout impact on other elements). The
  caption is real readable text (not aria-hidden); the button's
  accessible name is the question text.
   *(The z-index:0 geometry pin is superseded by §21.1, pass 7: the
   overlay z-index is now 2 — above the transcript's 1 — so the
   hit-test reaches the button; the purely-presentational contract and
   the layout-identical rule carry over. The template/quote/question
   pins of AC 11–14 are superseded by §21.2/§21.3/§21.5.)*

### 20.4 Cross-cutting §6 additions (pattern codification)

- **Interactive element inside a decorative pointer-events-none
  overlay (§20.3):** a purely-presentational overlay
  (`position: absolute; pointer-events: none`) may host REAL
  interactive controls by re-enabling `pointer-events: auto` on the
  control ONLY — never on its container. The control must be a real
  `<button>` (keyboard-activatable, visible §7 focus ring, accessible
  name) and inherit the surrounding text metrics (no layout impact);
  every other element in the overlay stays click-through. The pass-2
  chip precedent + this question button are the two instances; later
  passes read the pattern HERE.

### 20.5 i18n delta table (§6.2 addition)

Status: NEW / RE-VALUED / REMOVED (both dictionaries, one commit — the
parity test covers new + re-valued).

- **REMOVED (19 keys × 2 dictionaries):** the whole
  `nt.agents.network.*` family — `title`, `explainer`,
  `filter_status`, `filter_context`, `refresh`, `load_more`, `empty`,
  `counterparty.unknown`, `counterparty.with`, `role.local`,
  `role.remote`, `artifacts`, `data`, `error`, `status.all`,
  `status.queued`, `status.working`, `status.completed`,
  `status.failed` (`en.ts:889–908`, `ru.ts:879–898`). All their
  consumers (NetworkPanel/TaskRow/TaskTranscript) are deleted in the
  same change (§20.1).
- **UNCHANGED but re-purposed (no key churn):** `nt.settings.token.export`
  and `nt.settings.token.import` keep their values ("Export token"/
  «Экспортировать токен», "Import token"/«Импортировать токен»); their
  consumer changes from visible button text to the icon buttons'
  `title` + `aria-label` (§20.2). `nt.settings.token.import_invalid`
  is unchanged (still the inline alert). `nt.settings.renew` /
  `nt.settings.revoke` and their confirm keys are unchanged.
- **NOT in the table (the module rule):** the new caption copy
  (`CAPTION_EN`/`CAPTION_RU`) STAYS in `lib/notext/emptyStateCopy.ts`
  and the 128 questions STAY in `lib/notext/questions.ts` — both
  parity-test exempt per the §14.5/§15.3 hardcoded-copy rule (§15's
  owner-pinned single-module decision extends to the list; §20.5
  introduces NO caption/question keys).
- **Count: 0 new · 0 re-valued · 19 removed.** No consumer of a
  removed key is left behind; `nt.common.retry` / `nt.common.loading`
  stay (live consumers elsewhere).

### 20.6 Acceptance criteria (pass 6 — tester-verifiable)

**A — Network block removal (§20.1):**

1. The with-agent `/harness/agents` page renders NO "Network" block:
   the strings `nt.agents.network` and "tasks/list" appear NOWHERE in
   `apps/web/src` (sweep test pins zero matches); the panel order is
   selector → identity → persona files → danger zone.
2. `NetworkPanel.svelte`, `TaskRow.svelte`, `TaskTranscript.svelte`
   do not exist; `tests/notext-agents-page.test.ts` contains no
   NetworkPanel describe and a negative pin instead (no network
   section, no tasks/list transport call).
3. `lib/notext/a2aView.ts` still exists and `tests/
   notext-a2a-view.test.ts` is green; a sweep pins ZERO files under
   `src` importing it (the §18.2 bundle.ts pattern).
4. `packages/api-client` is untouched: `a2aRequest`/`a2aListTasks`/
   `a2aGetTask`/`a2aSendMessage` and `tests/notext-client.test.ts`
   are unchanged and green.
5. The 19 `nt.agents.network.*` keys are absent from BOTH dictionaries
   (parity test green, one commit); no other key added/removed/changed.

**B — Token icon buttons (§20.2):**

6. The token panel's title line carries TWO 28px ghost icon buttons at
   its top-right — Export (arrow-up-out-of-tray glyph) then Import
   (arrow-down-into-tray glyph) — each with `title` + `aria-label`
   from `nt.settings.token.export` / `nt.settings.token.import`, real
   `<button>`s (Enter/Space) with the §7 focus ring.
7. The lifecycle row renders exactly Restore · Revoke (the old text
   styles); Export/Import text buttons are gone from the row.
8. Export icon: downloads the RAW token as a Blob named EXACTLY
   `a2h_<slug>-<Date.now() ms>.txt`, browser-local, NO network call,
   no `saving` flip; disabled while `saving` or with no token stored.
9. Import icon: opens the hidden `.txt` picker; the picked file's
   trimmed text validates against `AGENT_TOKEN_RE` — invalid renders
   `nt.settings.token.import_invalid` via `role="alert"` and writes
   nothing; valid saves through `saveAgentToken`, bumps
   `tokenVersion`, shows NO reveal. (The §18.3 pins carry over.)
10. The `/harness/token` deep-link focus still lands on the Restore
    button (once), not on the icon row.

**C — Empty state caption + questions (§20.3):**

11. The empty-state caption renders the §20.3.1 copy VERBATIM for the
    active locale (RU: the owner's wording character-for-character;
    EN: the reference translation), with the question slot filled by
    a random question + `?` inside the closing quote — both
    languages verified.
12. `lib/notext/questions.ts` exists with `QUESTIONS_EN` and
    `QUESTIONS_RU` of EXACTLY 128 entries each (length assertions),
    the module test pins `randomQuestion` with an injected rng
    (always-0 → first; →last), and `randomQuestion(locale, rng) = `
    `QUESTIONS[floor(rng() × 128)]`.
13. A random question is picked PER EMPTY-STATE RENDER, not per
    user/session: the mocked-rng/module-mock test proves each
    `ChatEmptyState` MOUNT picks fresh (two mounts with different
    mock returns render different questions), the pick does NOT
    change while the backdrop stays mounted, and switching between
    two empty sessions re-mounts (the `#key` pin) and re-rolls.
14. Clicking the question sends it as the first message through the
    page's normal send flow (create-first when no session; the
    optimistic `pendingUser` bubble otherwise — the bubble renders
    immediately in its final place) with the FULL rendered text
    (including the trailing `?`); the composer textarea stays empty;
    the question is NOT persisted anywhere except as the sent
    message.
15. Clicking anywhere OUTSIDE the question text (mascot, intro/outro
    text, overlay background) does NOT send a message — the overlay
    keeps `pointer-events: none` and the question `<button>` is the
    only `pointer-events: auto` element inside it.
16. The question is a real `<button>` styled with the ACCENT TOKEN
    ONLY — `color: var(--accent-blue)` (source-pinned: no raw hex, no
    other color token), NO `text-decoration` in any state, inline
    within the caption text with inherited 14px/1.6 metrics, §7 focus
    ring on `:focus-visible`, cursor pointer.
17. The caption remains purely presentational: the overlay geometry
    (absolute, inset 0, z-index 0, pointer-events none, grid-centered),
    the 96px mascot and the caption typography are byte-unchanged from
    §17.4; header, composer and any turns are pixel-identical with
    the backdrop present or absent; the sent question never appears
    as a synthetic turn.
    *(Superseded by §21.1, pass 7: the "z-index 0" geometry pin becomes
    z-index 2 — above the transcript's 1 — so the real click reaches the
    button; everything else in this AC carries over.)*
18. The module seam: the caption lives only in `emptyStateCopy.ts`
    (`CAPTION_EN`/`CAPTION_RU` templates + `emptyStateCaption(question,
    locale)` + `emptyStateCaptionParts(locale)`; the `{name}`
    signature is gone) and the questions only in `questions.ts`;
    replacing either module's constant source requires NO
    rendering-path change; neither module fetches, persists or POSTs
    anything.

**D — Regression guards (must NOT change):**

19. Pass-5 scroll fixes intact (§19.4 pins): MessageTurn
    `.agent .text.md` `width: 100%` + `overflow-wrap: anywhere` on
    both `.md` containers; the appHeight driver sweep (exactly ONE
    `--app-height` site) and the `.app-shell:has(> .shell)` height
    trio stay green.
20. Pass-4 items intact: agent-message left-edge alignment, code-block
    inner horizontal scroll, system-command block scroll with
    unchanged styles; the §18.5 header-link override and drawer
    geometry pins stay green.
21. First-message optimistic render intact (§14.4.3/§15.4): the
    pendingUser driver, the skeleton gate and `knownEmpty` are
    untouched; sending via the question button exercises the same
    flight as a typed message.
22. §17.3/§18.3 token pins intact: the export filename format, the
    import validation, the no-reveal rule, the `agentTokens` sole-
    writer custody; §18.2 export-only portability and the bundle.ts
    sweep stay green.

### 20.7 Summary + recommended task slicing

**Key decisions (one line each):**

- **Network removal surface:** delete `NetworkPanel.svelte` +
  `TaskRow.svelte` + `TaskTranscript.svelte`, the page's
  `networkListTasks`/`networkGetTask`/import/render (:45, :238–253,
  :409 of `agents/+page.svelte`) and the 19 `nt.agents.network.*`
  keys; RETAIN `lib/notext/a2aView.ts` (sweep-pinned zero UI
  importers, tests green) and the untouched `packages/api-client` A2A
  methods as the owner-sanctioned tested library.
- **Token icons:** two inline §13.0-pattern 28px ghost icon buttons on
  the token panel's title line, top-right (Export then Import, the
  §18.2b up-tray glyph + its down-tray mirror); the lifecycle row
  becomes Restore · Revoke; all §18.3 behavior/filename/validation
  pins carry over; the export/import keys survive as title +
  aria-label.
- **Caption + questions:** the owner's RU caption verbatim + EN
  reference in `emptyStateCopy.ts` (a `{question}` template, `{name}`
  retired); NEW `lib/notext/questions.ts` with 128 EN + 128 RU
  everyday-search pairs and a pure injectable-rng `randomQuestion`;
  the question is a real inline `<button>` (`pointer-events: auto`,
  accent token `--accent-blue`, never underlined) rendered once per
  backdrop mount (page keys the backdrop on the active session) and
  clicking it sends the rendered text (with `?`) through the page's
  normal send flow; everything else in the overlay stays
  click-through.
- **i18n:** 0 new · 0 re-valued · 19 removed; caption + questions stay
  in their parity-exempt modules.

**Recommended task slicing (for the worker round — the architect owns
the actual TZ split):** the three areas touch DISJOINT file sets, so
slice as three worker tasks (each with its own single pre-merge CI
round):

1. `feat/<hash>-pass6-network-removal` — §20.1 (+ §20.5's key
   removals): the three component deletions, the page cleanup, the
   a2aView retention sweep, the agents-page test rewrite.
2. `feat/<hash>-pass6-token-icon-buttons` — §20.2: the TokenPanel
   head/icon row, the lifecycle-row reduction, the carry-over pins
   re-asserted in `tests/notext-settings.test.ts`.
3. `feat/<hash>-pass6-empty-state-questions` — §20.3 + §20.4: the
   questions module (128×2) + its tests, the emptyStateCopy reshape,
   the ChatEmptyState button + key + wiring, the page
   intro/outro/onask call-site, the §20.6 C-criteria pins.

A single-worker round over all three is acceptable (small total
surface) but forces one CI round over the union; three tasks keep the
areas independently revertable. No API, dependency or Concept changes.

## 21. UI/UX revision amendment pass 7 (owner §20, 2026-12-07)

> Source: Concept §20 (2026-12-07) — the owner's Sessions empty-state
> bugfix + content round: the generated question is NOT clickable on
> device (§20.1), the caption line-wrapping orphans the opening quote
> and uses single quotes (§20.2), and the 128-question everyday list is
> REPLACED by the owner's 48-question business-networking list, used
> verbatim (§20.3). **§20 supersedes where it conflicts** with §13–§20;
> the superseded prior points carry one-line pointers in place
> (§14.4.2.3 → §21.1, §17.4 → §21.1, §20.3 → §21.2/§21.3, §20.6
> AC 17 → §21.1). **Frontend-only — NO backend/API changes** (owner
> §20.4); no new runtime dependencies. Design instance `303da270`
> (feature-scoped, parent process `7ccbca3f`), 2026-12-07, verified
> against the live dev tip `6c773ff` (working tree read fresh — the
> owner device report is GROUND TRUTH over any prior pass's claim).

### 21.0 Verification record — the click bug's root cause (at dev tip 6c773ff)

**The live surfaces (file:line evidence):**

- `lib/components/notext/sessions/ChatEmptyState.svelte` — the backdrop
  overlay `.empty-overlay` (:83–90): `position: absolute; inset: 0;
  z-index: 0; pointer-events: none`; the question button
  `.empty-question` (:120–131) has `pointer-events: auto` (the §20.4
  pattern correctly applied); the handler is attached on the rendered
  button (`onclick={() => onask(question + '?')}`, :71–74); the `onask`
  prop is a real component prop wired through `$props()` (:47).
- `lib/components/notext/sessions/Transcript.svelte` — `.transcript`
  (:77–87): `flex: 1` (fills the whole transcript region) plus
  `position: relative; z-index: 1` (:85–86 — the pass-5/pass-2
  §14.4.2.3 ordering); `.scroller` (:88–102) fills it. Neither
  `.transcript` nor `.scroller` declares a background — they paint
  transparent — **but that does not matter for clicks** (below).
- `routes/harness/+page.svelte` — the wrapper `.transcript-area`
  (:693–700) is `position: relative` with NO z-index → it is NOT a
  stacking context, so the overlay's `z-index: 0` and the transcript's
  `z-index: 1` compete DIRECTLY in the nearest ancestor stacking
  context. Inside it, `{#key activeChatId ?? 'none'}` (:557) wraps
  `<ChatEmptyState intro={emptyParts.intro} outro={emptyParts.outro}
  onask={(q) => void send(q)} />` (:558–563) — and `<Transcript …>`
  (:566–570) is the overlay's SIBLING. `send` (:329–370) handles the
  busy gate, the create-first branch and the optimistic pendingUser
  path; `emptyStateVisible` (:235–244) requires `turns.length === 0 &&
  pendingUser === null`.

**Root cause (one sentence, evidence-backed):**

> **In the live stacking the transcript pane paints AND hit-tests ABOVE
> the empty-state overlay — `.transcript` (`Transcript.svelte:85–86`,
> `position: relative; z-index: 1`, `flex: 1` = the full region) is a
> sibling of `.empty-overlay` (`ChatEmptyState.svelte:83–90`,
> `z-index: 0`) inside the same non-stacking-context wrapper
> (`+page.svelte:693–700`, `position: relative`, z-index auto), and
> since a positioned element captures pointer events over its entire
> box regardless of background transparency, every real user click in
> the empty state lands on `.transcript`/`.scroller` and never reaches
> the `pointer-events: auto` question button.**

The user SEES the caption (the transcript is transparent, so the
overlay shows through) but CANNOT click it (the click is hit-tested to
the topmost box, which is the transcript). Exactly matches the owner
report: "the text is not clickable at all" while the caption is visible.

**Candidates investigated and eliminated (owner's list + own):**

1. *(Confirmed — the cause.)* The pointer-events/z-order chain: the
   overlay is BELOW an opaque-for-hit-testing sibling. A transparent
   background does not pass clicks through in any browser — only
   `pointer-events: none` or being outside the point's geometry does,
   and `.transcript` has neither. `pointer-events: auto` on the button
   is irrelevant when the button's ancestor overlay loses the hit test
   before the button is ever considered.
2. *(Eliminated.)* The `onask` prop chain is fully wired:
   `onask={(q) => void send(q)}` at the page (:562), the component
   destructures it (:47) and the button's `onclick` calls it (:71–74).
   The `{#key activeChatId ?? 'none'}` remount is safe: Svelte 5
   (v5.57.3) delegates `onclick` through root-level listeners resolved
   against the LIVE DOM target chain at event time — a re-created
   subtree re-attaches delegation cleanly, no hydration/timing hole.
3. *(Eliminated.)* The button is `display: inline` with `font: inherit`
   — its hit box is the full inline box (line-height does not clip a
   real click to the glyphs); no element sits between the button and
   its listener.
4. *(Eliminated.)* There is exactly ONE `ChatEmptyState` call site
   (page :559); the no-session `activeChatId === null` view is the SAME
   keyed instance (`key 'none'`) with the same `onask` wiring — there
   is no second, unwired rendering path.
5. *(Confirmed — the divergence, below.)* The pass-6 test asserted the
   wiring through a path that bypasses hit-testing.

**Test-vs-live divergence (why CI was green while the device was dead):**

- The pass-6 pin (`tests/notext-sessions-page.test.ts:1423–1443`, the
  AC 14 payload test; :1445–1465, the create-first variant) dispatched
  `fireEvent.click(button)` — testing-library dispatches the event
  DIRECTLY on the target element (`element.dispatchEvent(new
  MouseEvent('click', {bubbles: true}))`).
- `dispatchEvent` does NOT consult the browser's hit-testing: it
  invokes the listeners found on the target and its ancestors
  regardless of `pointer-events`, `z-index`, stacking order or what is
  actually painted at the event's coordinates. Those properties are
  consulted only by the HIT TESTER — the machinery that turns a real
  pointer position into an event target (and by
  `document.elementFromPoint`).
- So the pass-6 test proved the HANDLER CHAIN (click → onask → send →
  POST), while a real user click — resolved by hit-testing, topmost
  box first — was captured by `.transcript` (z-index 1) before the
  overlay's button (z-index 0) could ever be considered. Both
  observations were "true" in their own model; the test modeled
  dispatch, the device models hit-testing. **Every future interactive
  pin for this surface must therefore combine (a) a dispatch-level
  behavioral test AND (b) source-level stacking pins that make the
  real hit-test resolve to the button** (§21.1, §21.4).

### 21.1 BUG 1 fix spec — the question becomes REALLY clickable (owner §20.1)

> **REVERTED (2026-12-09, owner directive):** the same-day §FULL-SCREEN
> BACKDROP amendment (position fixed + height 100dvh — the icon + intro
> text pinned at the whole-screen center, keyboard-agnostic) BROKE the
> keyboard flow on iOS 26 Safari — opening the composer keyboard jumped
> all content behind the screen (a viewport-fixed element touching both
> edges changes Safari's keyboard/pan handling). The §21.1 absolute
> centering below is RESTORED verbatim; the icon-over-composer overflow
> the fixed variant used to mask is accepted until a keyboard-safe fix.
> The body-background half of that commit (site background = the chat
> canvas) was NOT a layout change and STANDS.
>
> **§KEYBOARD BACKDROP — RETIRED with the two-level structure
> (2026-12-09, the owner's simplification):** the overflow is resolved
> STRUCTURALLY now — level 1 is a fixed FULL-SCREEN layer the keyboard
> never resizes (the §19.2 two-level note), so the transcript never
> shrinks and the centered backdrop can never overflow the level 2
> composer (which rides the keyboard's top edge in its own layer). The
> hide rules (3877790's `:global()` form, 3404529's MutationObserver +
> local class) are removed. NO viewport-fixed element touches the
> keyboard machinery's edge-sampling behavior... (the sampler strips
> f275f6e were reverted separately); the chrome color falls back to
> Safari's transparent-bars sampling over the uniformly dark page
> (matches by itself) plus the theme-color meta for Safari ≤ 18 / Chrome
> / installed apps.

**The structural fix (pinned):**

1. `ChatEmptyState.svelte` — `.empty-overlay` `z-index: 0` → **`z-index: 2`**
   (ABOVE the transcript's `z-index: 1`). The overlay keeps `position:
   absolute; inset: 0; pointer-events: none; display: grid;
   place-items: center` unchanged.
2. `+page.svelte` — `.transcript-area` gains ONE line: `isolation:
   isolate` — a belt-and-braces guard that makes the wrapper a real
   stacking context, so the raised overlay z-index can never escape
   `.transcript-area` and paint above page-level chrome (header,
   composer, thinking indicator) under future edits.

**Why this is the structural (not symptomatic) fix, and the
alternatives rejected:**

- It repairs the actual broken mechanism — the HIT-TEST chain — rather
  than re-pinning the symptom (e.g. a bigger click target or a
  duplicate handler on the transcript would not make the real click
  path correct and would violate the "ONLY the question" rule).
- Raising the overlay changes NO visuals: the overlay has no
  background, and it is pointer-events-none everywhere but the button;
  paint order above a transparent pane is invisible. More importantly
  it CANNOT cover a turn: `emptyStateVisible` (page :235–244) mounts
  the overlay ONLY while `turns.length === 0 && pendingUser === null`
  — the overlay is unmounted the moment any turn (persisted or
  optimistic) exists. The §14.4.2.3 "every turn paints above the
  backdrop" rationale is therefore obsolete, not weakened (pointer
  recorded at §14.4.2.3).
- **Rejected:** moving the button (or the whole caption) out of the
  overlay into the flow — it breaks the centered-backdrop geometry and
  the §14.4.2 "layout pixel-identical with the backdrop present or
  absent" contract, and reflows the composer area.
- **Rejected:** `z-index` on `.empty-question` itself — z-index on a
  non-positioned element is a no-op; the button would still sit inside
  the losing overlay stacking.
- The §20.4 pattern (interactive control inside a pointer-events-none
  overlay) was NEVER the bug — the pattern is kept byte-identical:
  container `pointer-events: none`, the button the ONLY
  `pointer-events: auto` element.

**The live-wiring test requirement (replaces the dispatch-only pin):**

- **Behavioral, at the rendered element:** obtain the rendered
  `.empty-question` and invoke the NATIVE `button.click()`
  (`HTMLElement.click()` — a real, bubbling `click` event through the
  actual DOM event path, resolving Svelte 5's delegated handler from
  the live target chain) and assert the send fires: the POST
  `/api/agents/{agentId}/chats/{chatId}` (or the create-first
  `POST /api/agents/{agentId}/chats` when no session is active) carries
  `message` EXACTLY equal to the clicked question text verbatim
  (§21.2: the question already ends with `?`). Keep the existing
  fireEvent pins as supplementary (they pin the handler chain).
- **Hit-test-style pin (opportunistic):** `document.elementFromPoint`
  at the button's center — happy-dom (v21) exposes the API, but its
  fidelity to z-order stacking must be VERIFIED at implementation time
  with a two-element stack probe; if it resolves stacking correctly,
  pin `elementFromPoint(center) === the button or a descendant` (it
  must fail without the fix and pass with it); if it does not honor
  z-order, record that in a test comment (hit-testing not simulated)
  and rely on the source pins below as the machine-checkable
  guarantee.
- **Source pins (the mandatory hit-test guarantee):** regex pins that
  (i) `.empty-overlay` declares `z-index: 2` (the existing
  `z-index: 0` pin at `notext-sessions-page.test.ts:712` is REWRITTEN),
  (ii) `.transcript` keeps `position: relative` + `z-index: 1`,
  (iii) `.transcript-area` declares `isolation: isolate`, and (iv) a
  NUMERIC comparison reading both style blocks and asserting
  overlay z-index (2) > transcript z-index (1) — so a future edit
  cannot silently re-stack them.

**§20.1 acceptance restated (the §20.6 AC 14 semantics, updated):**

- Clicking the question — and ONLY the question — immediately sends it
  as the first message, exactly as if the user had typed it: the
  normal flow reuses the input-disabled/busy check, `createFirst` when
  no session is active, otherwise `postChatMessage` + the optimistic
  `pendingUser` bubble rendered immediately + the thinking indicator
  (page :573–577); the composer textarea is untouched (stays empty);
  the overlay unmounts on send.
- The payload is the CLICKED QUESTION TEXT (verbatim — it ends with
  `?` per §21.3; the pass-6 `question + '?'` append formula and its
  test expectations are rewritten, sanctioned).

### 21.2 BUG 2 fix spec — double quotes, no orphaned opening quote, capital letters (owner §20.2)

> Superseded in part by §22.4 (pass 8, 2026-12-07): the caption
> templates are re-worded again (§22.4.4 — `{name}` reinstated, "I can
> help you …", "For example:") and the U+2060 character-level glue is
> REPLACED by the DOM-level `white-space: nowrap` glue (§22.4.2 — the
> U+2060 seam loses at the text-node↔inline-element boundary). The
> double-quote rule, the no-appended-`?` rule, the capital-letter rule
> and the intro+question+outro contract all CARRY OVER.

**(a) Double quotes in BOTH locales (template re-word):**

- `CAPTION_RU` → `Привет! Я твой цифровой двойник. С помощью меня ты
  можешь быстрее найти полезные контакты, новые знакомства или
  подходящих партнеров по бизнесу! А для начала спроси: "{question}"`
- `CAPTION_EN` → `Hi! I'm your digital twin. With me you can quickly
  find useful contacts, new acquaintances or suitable business
  partners! To start, ask: "{question}"`
- The pass-6 trailing `?` after the slot is REMOVED from both
  templates — the §20.3 questions ALREADY end with `?` (the Concept
  §20.3 items are transcribed WITH their `?`), so the pass-6 template
  (`'{question}?'`) would have doubled every question mark.
  **Reconciliation pinned:** the questions carry their own trailing
  `?`; the caption template must NOT append one.
- `emptyStateCaptionParts` is simplified: split at the `{question}`
  slot ONLY — `intro` = everything through the opening `"`, `outro` =
  the closing `"`; the pass-6 `tail.startsWith('?')` strip hack is
  retired. New module invariant:
  `emptyStateCaption(q, locale) === intro + q + outro` (the old
  `…+ '?' +…` invariant is rewritten, sanctioned).
- The component's button text becomes `{intro}<button …>{question}
  </button>{outro}` — NO appended `?`; the handler sends `question`
  verbatim (the button's accessible name stays the question text,
  which still ends with `?`).

**(b) The opening quote is never orphaned — the glue mechanism (pinned):
a WORD-JOINER, U+2060, appended to the intro inside
`emptyStateCaptionParts` (explicit `"\u2060"` escape + comment):**

- `intro = template.slice(0, slot) + "\u2060"` → the rendered caption
  is `…спроси: "⁠<button>Кто…` — the quote char and the button's first
  word are joined by U+2060 (line-break class WJ), which forbids soft
  wraps on BOTH sides per UAX #14, making `"⁠`+first-word ONE
  unbreakable unit that wraps to the next line as a whole; the rest of
  the question keeps wrapping normally.
- **Why WJ over the alternatives:** an NBSP would insert a VISIBLE
  space between the quote and the question (the owner's verbatim
  caption hugs them: `ask: "Who…`); a `text-wrap: nowrap` wrapper span
  around quote + button would forbid wrapping INSIDE the question
  itself (long questions MUST wrap at ~320px — §20.2's premise). WJ is
  zero-width (no visual change), honored by all modern engines
  (Chrome/Safari/Firefox), dynamic-safe (applies regardless of which
  question is picked and its first word), and identical in both
  locales. `white-space: pre-line` does not collapse U+2060 (it is not
  a collapsible white-space character).
- The glue lives in `emptyStateCaptionParts` (the single seam the
  component consumes) so it automatically covers the component render,
  `emptyStateCaption`, and any future consumer.

**(c) Questions ALWAYS start with a capital letter:** pinned with a
list-wide test over BOTH locales (`^[A-ZА-ЯЁ]` on every entry) — the
Concept §20.3 RU list is already all-capitalized (Кто…/С кем…/Где…/
Кому…); the EN translations are written capitalized (§21.3). The old
module test's "lowercase first letter" pin is REWRITTEN (sanctioned).

**§20.2 acceptance restated:** at narrow phone widths (~320px) the
opening quote never sits alone at a line end in either locale —
guaranteed structurally by the WJ glue and verified by the manual
smoke documented in §21.4 (happy-dom computes no real line breaks).

### 21.3 CONTENT — the 48-question list replaces the 128 list ENTIRELY (owner §20.3)

**`QUESTIONS_RU` — the owner's Concept §20.3 list VERBATIM (48 items,
each ending with `?`, re-joined across the Concept's doc-line wraps):**

| # | RU (verbatim, Concept §20.3) | EN (matching translation) |
| --- | --- | --- |
| 1 | С кем обсудить мой стартап? | Who can I discuss my startup with? |
| 2 | Кто посоветует маркетолога? | Who can recommend a marketer? |
| 3 | Кто работает в зелёной энергетике? | Who works in green energy? |
| 4 | С кем обсудить зарубежные рынки? | Who can I discuss foreign markets with? |
| 5 | Кто недавно запустил бизнес? | Who has recently launched a business? |
| 6 | Кто станет партнёром в EdTech? | Who could become a partner in EdTech? |
| 7 | С кем обсудить продуктовый дизайн? | Who can I discuss product design with? |
| 8 | Кто разбирается в инвестициях? | Who understands investments? |
| 9 | Кто интересуется искусственным интеллектом? | Who is interested in artificial intelligence? |
| 10 | Кто поможет запустить подкаст? | Who can help launch a podcast? |
| 11 | Кто развивает стартап на ранней стадии? | Who is building an early-stage startup? |
| 12 | Где найти технического сооснователя? | Where can I find a technical co-founder? |
| 13 | Кто работает в здравоохранении? | Who works in healthcare? |
| 14 | С кем обсудить карьеру в консалтинге? | Who can I discuss a consulting career with? |
| 15 | Кто поможет продвинуть продукт? | Who can help promote a product? |
| 16 | Кто занимается исследованиями пользователей? | Who does user research? |
| 17 | Кто работает с машинным обучением? | Who works with machine learning? |
| 18 | С кем обсудить найм команды? | Who can I discuss team hiring with? |
| 19 | Кто посоветует бизнес-юриста? | Who can recommend a business lawyer? |
| 20 | Кто разбирается в международных продажах? | Who understands international sales? |
| 21 | С кем обсудить карьеру в продакт-менеджменте? | Who can I discuss a product management career with? |
| 22 | Кто недавно сменил профессию? | Who has recently changed careers? |
| 23 | Кто работает в некоммерческом секторе? | Who works in the nonprofit sector? |
| 24 | Кто разбирается в финансах бизнеса? | Who understands business finance? |
| 25 | Кому может быть полезен мой сервис? | Who could benefit from my service? |
| 26 | С кем обсудить личный бренд? | Who can I discuss a personal brand with? |
| 27 | Кто организует профессиональные встречи? | Who organizes professional meetups? |
| 28 | Кто может стать наставником? | Who could become a mentor? |
| 29 | С кем обсудить карьеру в игровой индустрии? | Who can I discuss a game industry career with? |
| 30 | Кто поможет подготовиться к собеседованию? | Who can help prepare for an interview? |
| 31 | Кто работает в международной команде? | Who works on an international team? |
| 32 | Кто разбирается в электронной коммерции? | Who understands e-commerce? |
| 33 | Кто поможет с дизайном приложения? | Who can help with app design? |
| 34 | С кем обсудить партнёрство с университетом? | Who can I discuss a university partnership with? |
| 35 | Кто знает, как привлечь первых пользователей? | Who knows how to attract the first users? |
| 36 | Кто работает в кибербезопасности? | Who works in cybersecurity? |
| 37 | С кем обсудить выход на рынок США? | Who can I discuss entering the US market with? |
| 38 | Кто посоветует PR-специалиста? | Who can recommend a PR specialist? |
| 39 | Кто развивает социальные проекты? | Who is developing social projects? |
| 40 | Кто масштабировал свой бизнес? | Who has scaled their business? |
| 41 | Кому интересен проект об устойчивом развитии? | Who is interested in a sustainability project? |
| 42 | С кем обсудить автоматизацию бизнеса? | Who can I discuss business automation with? |
| 43 | Кто поможет проверить бизнес-идею? | Who can help validate a business idea? |
| 44 | Кто занимается венчурными инвестициями? | Who does venture investing? |
| 45 | Кто разбирается в недвижимости? | Who understands real estate? |
| 46 | С кем обсудить карьеру в аналитике данных? | Who can I discuss a data analytics career with? |
| 47 | Кто готов провести совместное мероприятие? | Who is ready to co-host an event? |
| 48 | Кто познакомит меня с нужными специалистами? | Who can introduce me to the right specialists? |

**List rules (updated pins):**

- The 48-question list REPLACES the previous 128-question list — the
  old arrays are removed ENTIRELY (no dead code, no commented-out
  remnants); every 128-count assertion in the tests is rewritten to 48
  (the §20.6 AC 12 length pins, the module test's `toHaveLength(128)` /
  `floor(rng() × 128)` mapping in `tests/notext-questions.test.ts`, and
  the v47 checklist's 128-count item — all sanctioned rewrites).
- **The no-dash style rule is SUPERSEDED for the list content:** the
  owner's verbatim items 19 and 43 contain hyphens
  (бизнес-юриста / бизнес-идею; the EN mirrors them). The §17.4/§20.3.1
  no-dash rule STAYS for the CAPTION templates (both re-worded
  templates remain dash-free) — but the module test's "no dashes
  anywhere in the questions" pin is rewritten to "no dashes in the
  CAPTION; the questions carry the owner's verbatim text as-is".
- **The `?` rule flips:** the old "NO `?` in the strings — the caption
  template supplies it" pin is REWRITTEN to "EVERY question ends with
  `?`" (sanctioned — §21.2a's reconciliation).
- Everything else carries over per §20.3: ONE random pick per
  empty-state MOUNT (`randomQuestion(locale, rng)` — injectable rng,
  always-0 → first, →0.999… → last, mid-range `floor(rng() × 48)`),
  the accent-token/no-underline/`pointer-events: auto` affordances,
  the `#key`-driven re-roll on every empty-state appearance, and the
  parity-test exemption (the list stays OUTSIDE the `nt.*` table in
  `lib/notext/questions.ts`).
- The EN list is the design instance's reference translation (same
  meaning, business-networking themed, capitalized, `?`-terminated) —
  48/48, no duplicates.

**Machine verification (node-diff script — performed at design time,
re-run by the worker):** a throwaway node script (recorded in the
design report; the worker re-runs it against the real files) that
reads the Concept §20.3 blockquote, strips the `> ` markers, rejoins
the doc-line wraps with single spaces, splits on `?, ` boundaries
(keeping the `?`), and compares PER ITEM against `QUESTIONS_RU` — plus
count/capital/`?`/duplicate checks for BOTH locales. Design-time
result: **48/48 per-item verbatim match (RU), 48/48 counts (EN + RU),
all entries capitalized, all `?`-terminated, zero duplicates**. The
worker must reproduce this green before handing over (a source pin
asserting `QUESTIONS_RU` equals the verbatim array from §21.3's table
makes the check permanent).

### 21.4 Test strategy (pass 7)

1. **Live-wiring click test (the BUG 1 acceptance):** render the page
   into the empty state, obtain the rendered `.empty-question`, invoke
   NATIVE `button.click()` (real bubbling event through the DOM event
   path), and assert (a) the POST fires with `message` === the clicked
   question verbatim (ends with `?`), (b) the composer textarea stays
   empty, (c) the optimistic pendingUser bubble renders and the
   overlay unmounts; the create-first variant asserts the same for
   `POST /chats` + `POST /chats/{id}` with the question as title and
   message. The old `fireEvent.click` payload tests are REWRITTEN to
   the new formula (payload = `question` verbatim, no `+ '?'`).
2. **Hit-test guarantee:** the source pins of §21.1 — z-index 2
   (overlay) > z-index 1 (transcript) asserted NUMERICALLY from both
   style blocks, `isolation: isolate` on `.transcript-area`,
   `pointer-events: none` on the overlay and `pointer-events: auto` on
   the button (existing pins, kept). The `elementFromPoint` pin is
   added ONLY if happy-dom's implementation provably resolves z-order
   stacking (probe test at implementation time; otherwise recorded as
   unsupported in a comment — the source pins remain mandatory
   either way).
3. **The 320px wrapping approach (BUG 2):** happy-dom cannot compute
   real line wrapping (no layout engine), so the guarantee is pinned
   STRUCTURALLY: (i) the module test asserts `intro` ends with `"` +
   U+2060 for BOTH locales (the glue is present at the exact seam
   where the orphan could form); (ii) the component test asserts the
   caption's leading text node ends with quote + WJ immediately before
   the button; (iii) a source pin asserts the markup has NO whitespace
   interpolation between `{intro}` and the `<button` tag (an adjacent
   boundary only); (iv) a documented MANUAL SMOKE (the owner's §20.4
   "verify at narrow phone widths"): a ~320px-wide viewport, BOTH
   locales, the longest entries (RU #21 «С кем обсудить карьеру в
   продакт-менеджменте?», EN #21) — the opening quote is never alone
   at a line end; the quote+first-word pair moves to the next line
   together. The smoke is recorded in the feature's verification note,
   not automated.
4. **Count/verbatim machine-verification:** the §21.3 node-diff script
   re-run by the worker against the real `questions.ts` + Concept
   §20.3 (48/48 per locale, per-item verbatim RU, capitalization,
   `?`-endings, no duplicates, EN/RU same count) — plus the rewritten
   module-test length pins (48) and the mapping pin
   `floor(rng() × 48)`.

### 21.5 Acceptance criteria (pass 7 — tester-verifiable)

**A — BUG 1, the question is really clickable (§21.1):**

1. The stacking is fixed at the source: `.empty-overlay` declares
   `z-index: 2`, `.transcript` keeps `position: relative` +
   `z-index: 1`, `.transcript-area` declares `isolation: isolate`, and
   the test asserts NUMERICALLY overlay z-index > transcript z-index
   (the old `z-index: 0` pin is rewritten).
2. A NATIVE `button.click()` on the rendered `.empty-question` fires
   the send: the POST (message-send or create-first path) carries
   `message` (respectively `title`) EXACTLY equal to the clicked
   question text verbatim — ending with `?`.
3. The send path is the NORMAL flow: the busy/disabled gate is
   respected, the optimistic `pendingUser` bubble renders immediately
   in its final place, the thinking indicator shows while busy, the
   composer textarea stays empty, and the overlay unmounts on send.
4. The click-outside guard is INTACT: clicking the mascot, the
   intro/outro text or the overlay sends nothing (`pointer-events:
   none` overlay, `pointer-events: auto` button — the §20.4 pattern
   pins unchanged); the question is still the ONLY interactive element.
5. Keyboard + a11y carried over: a real `<button>` (Enter/Space), the
   §7 focus ring on `:focus-visible`, accessible name = the question
   text, accent token `--accent-blue` only, NO underline in any state.

**B — BUG 2, the caption (§21.2):**

6. The caption wraps the question in DOUBLE quotes `"` in BOTH
   locales; no single-quote rendering remains anywhere in the caption.
7. The template does NOT append a `?`: the rendered caption contains
   exactly the question's own one `?`; the module invariant is
   `emptyStateCaption(q, locale) === intro + q + outro` for both
   locales (the old `+ '?' +` invariant is rewritten).
8. The glue is present and structural: for BOTH locales the intro part
   ends with `"` + U+2060 (machine-asserted), the caption's leading
   text node ends with quote + WJ immediately before the button, and
   the markup has no whitespace interpolation between `{intro}` and
   the `<button` tag — the quote + first word are one unbreakable
   unit. *(Rewritten by pass 8: the WJ pins become the DOM-glue pins of
   §22.4.2/§22.9.)*
9. Every question in BOTH lists starts with a capital letter
   (list-wide test over `QUESTIONS_EN` + `QUESTIONS_RU`).

**C — Content (§21.3):**

10. `QUESTIONS_RU` equals the Concept §20.3 list VERBATIM (48/48
    per-item machine diff against the Concept blockquote, wraps
    re-joined), and `QUESTIONS_EN` is the matching 48-item translated
    list — both all-capitalized, all `?`-terminated, zero duplicates,
    same count per locale.
11. The old 128-question list is FULLY removed: no 128-length or
    `floor(rng() × 128)` assertions remain (rewritten to 48 /
    `floor(rng() × 48)`), no dead strings in `src`, and the random
    mechanism + injectable-rng pins carry over (rng 0 → first,
    →0.999… → last, per-mount re-roll via the `#key`).

**D — Regression guards (must NOT change):**

12. Pass-5 scroll fixes intact (§19.4/§20.6 D pins): MessageTurn
    `.agent .text.md` `width: 100%` + `overflow-wrap: anywhere` on both
    `.md` containers; the appHeight driver sweep and the `.app-shell`
    height trio stay green.
13. Pass-4 items intact: agent-message left-edge alignment, code-block
    inner horizontal scroll, system-command block scroll with
    unchanged styles; the §18.5 header-link override and drawer
    geometry pins stay green.
14. Pass-6 items intact EXCEPT the replaced list and the two fixes:
    the 96px mascot, the overlay geometry (`absolute; inset: 0;`
    grid-centered), the caption typography (14px / 1.6 /
    `--text-secondary` / centered / `pre-line`), the `#key` remount
    re-roll, the module seam (`emptyStateCopy.ts` + `questions.ts` as
    the only copy sources, parity-exempt), the
    create-first/optimistic drivers and the `knownEmpty` gates are
    byte-unchanged; §20.6 AC 11's quote characters, AC 12's 128
    counts, AC 14's `question + '?'` payload formula and AC 17's
    z-index pin are REWRITTEN per §21 (sanctioned), all other pass-6
    pins stay green.
15. §13–§19 pins unaffected: no `nt.*` key changes (§21.6), no
    dependency changes, no backend/API calls added or altered (the
    question send uses the exact existing `send`/`createFirst` flows).

### 21.6 i18n delta (§6.2 addition)

> Pass 8 (2026-12-07) delta: §22.8 — 9 keys re-valued, 25 new keys
> (24 `nt.intro.*` + `nt.agents.domain.open`), 0 removed.

- **Table keys: 0 new · 0 re-valued · 0 removed** — pass 7 touches NO
  `nt.*` key in either dictionary (the parity test is untouched and
  green).
- **Module constants RE-VALUED (parity-exempt, outside the table — the
  §14.5/§15.3/§20.5 rule):** `CAPTION_EN` / `CAPTION_RU` re-worded in
  `emptyStateCopy.ts` (double quotes, no trailing `?` after the slot);
  `QUESTIONS_EN` / `QUESTIONS_RU` fully replaced in `questions.ts`
  (128 everyday items → 48 business-networking items, RU verbatim per
  Concept §20.3). Both modules stay the ONLY copy sources; the
  `EmptyStateLocale` type and the `emptyStateCaption` /
  `emptyStateCaptionParts` / `randomQuestion` signatures keep their
  shapes (`emptyStateCaptionParts`' intro now carries the WJ glue —
  §21.2b).

### 21.7 Summary + recommended task slicing

**Key decisions (one line each):**

- **Root cause:** the transcript's `position: relative; z-index: 1`
  box hit-tests above the overlay's `z-index: 0` box inside the same
  non-stacking-context wrapper — a positioned element captures clicks
  over its whole (even transparent) box, so the real user click never
  reached the `pointer-events: auto` button.
- **Why the pass-6 test missed it:** `fireEvent.click` dispatches the
  event directly on the button (dispatchEvent bypasses hit-testing
  entirely — pointer-events and z-order are hit-tester properties);
  the test pinned the handler chain, the device click goes through
  hit-testing and was captured by `.transcript`.
- **Fix (structural):** overlay `z-index: 0 → 2` (above the
  transcript) + `isolation: isolate` on `.transcript-area`; safe
  because the overlay mounts only when `turns.length === 0 &&
  pendingUser === null`, has no background and is pointer-events-none
  except the button — zero visual change, the hit-test now resolves to
  the button.
- **Test upgrade:** every interactive pin for this surface combines a
  dispatch-level behavioral test (native `button.click()` → POST
  payload) with source-level stacking pins asserted numerically; the
  `elementFromPoint` pin is added only if happy-dom provably resolves
  z-order (probed at implementation time).
- **Caption:** templates re-worded to `"…спроси: "{question}"` /
  `To start, ask: "{question}"` (the questions carry their own `?` —
  the template must not double it); the opening quote is glued to the
  question's first word with a zero-width word-joiner (U+2060) in the
  intro part — invisible, dynamic-safe, both locales; capitals pinned
  list-wide.
- **Content:** the 48-question RU list verbatim (machine-diffed
  48/48 against Concept §20.3 at design time) + the matching 48-item
  EN translation; the 128 list deleted entirely; count/mapping
  assertions rewritten 128 → 48 (sanctioned).

**Recommended task slicing (the architect owns the TZ split):** ONE
worker task — `feat/<hash>-pass7-empty-state-fixes` — covering
§21.1–§21.4 with its single pre-merge CI round. Justification: the two
bugs and the content replacement live in ONE tightly-coupled file
cluster (`ChatEmptyState.svelte` + `+page.svelte` one-line guard +
`emptyStateCopy.ts` + `questions.ts` + the three test files
`notext-sessions-page` / `notext-empty-state-copy` /
`notext-questions`), and the caption template change and the list
replacement are coupled through the `emptyStateCaptionParts`
intro/outro contract — splitting them would force a broken intermediate
state. The risk area is the 48×2 transcription: the worker MUST re-run
the §21.3 machine-diff before handing over. No sweep agent is needed
(the process runs the one CI gate); the manual 320px smoke (§21.4.3)
goes into the feature's verification note. No API, dependency or
Concept changes.

## 22. UI/UX revision amendment pass 8 (owner §21 frontend, 2026-12-07)

> Source: Concept §21 (2026-12-07) — the owner's polish + Intro flow +
> subdomain round. **§21 supersedes where it conflicts** with §13–§21.
> §21.5's backend item (the `*.notext.me` subdomain ROOT landing page)
> is recorded as Concept §22 and **ESCALATED to the notext-node
> project** — it is NOT front-end scope and NO worker in this repo ever
> picks it up (§22.5.3). Everything else is frontend-only: **NO
> backend/API changes, no new runtime dependencies** (owner §21.8).
> Design instance `a7c33f95` (feature-scoped, parent process
> `7ccbca3f`), 2026-12-07, verified against the live dev tip `adc7858`
> (working tree read fresh — live file:line evidence in §22.0).

### 22.0 Verification record (at dev tip adc7858 — file:line per area)

**(a) Agents IdentityCard — caption + address (§21.1):**

- `apps/web/src/lib/i18n/en.ts:865-866` — `nt.agents.domain.caption`:
  *"Your agent's public home — nginx redirects it to the canonical A2A
  endpoint."*; `ru.ts:855` — the RU value. Consumed at
  `IdentityCard.svelte:47` (`domainCaption`).
- The address: `IdentityCard.svelte:58` —
  `const domain = $derived(\`${agent.slug}.notext.me\`)` — a LITERAL
  (`notext.me` inlined; the §18.5a sweep exception "the agents
  IdentityCard literal converts with its own card owner" —
  `tests/sweep.test.ts:674-676`). Rendered at `IdentityCard.svelte:
  218-224` as a `.domain` block: mono text `.domain-text` +
  `IconCopyButton` + the caption — **plain text + copy, NOT a link
  today.** The pass-8 spec makes it a link (§22.1) and converts the
  literal to the shared compose (§22.5.4).

**(b) Settings > Connection — the "Last check" line (§21.2):**

- `ConnectionPanel.svelte:73-82` — the section renders
  `h2.panel-title` (:74) then ONE `.row` (:75) — flex, `gap:
  var(--nt-space-4)`, `flex-wrap: wrap` (:100-105) — holding
  `StatusChip` (:76), the `.checked` span (:77-79; the value from
  `nt.settings.connection.at` "Last checked {time}" —
  `en.ts:930` / `ru.ts:919`; tertiary 13px :106-110) and the `.check`
  button (:80; `margin-left: auto` :114 pushes it right). So the
  last-checked line today sits INLINE, left-aligned in the chip row,
  between the chip and the button. §22.2 moves it to the section's
  top-right corner.

**(c) Favicon + splash artwork (§21.3):**

- Current assets: `apps/web/static/favicon.svg` (13 lines) and
  `apps/web/static/icons/icon.svg` — the SAME placeholder pixel mark
  (yellow bars on a `#1A1C20` plate; `icon.svg:2` comments it
  verbatim: *"bleak pixel-agent placeholder mark: yellow agent on
  charcoal (design phase replaces with real pixel art)"* — the owner
  reads it as the `^` caret).
- The `<link>` tags: `src/app.html:7-9` — `rel="icon"` →
  `%sveltekit.assets%/favicon.svg` (type `image/svg+xml`),
  `rel="manifest"`, `rel="apple-touch-icon"` →
  `%sveltekit.assets%/icons/icon.svg`. No other favicon `<link>` or
  `<svelte:head>` override exists (verified: the app's `svelte:head`
  blocks touch titles/meta only).
- The manifest: `static/manifest.webmanifest:11-24` — two icon entries
  both → `/icons/icon.svg` (any / maskable).
- The splash artwork: `ChatEmptyState.svelte:78` —
  `<BleakMascot size={96} idle />` — the empty-state mascot IS
  `BleakMascot` (`BleakMascot.svelte:27-58`), rendering the shared
  `BLEAK_FIGURE` rect art from
  `lib/components/personage/bleakFigure.ts:25-83` (32×32 grid,
  `crispEdges`, 7 fill-groups, **`var(--…)` token fills**:
  `--color-surface`, `--color-art-skin-1`, `--color-surface-elevated`,
  `--color-text`, `--color-deepa-4`). §22.3 pins the extraction.

**(d) The glue — root cause re-verification (§21.4.2):**

- Current mechanism: `emptyStateCopy.ts:55` — `QUOTE_GLUE = '\u2060'`
  (WJ), appended to the intro at `:73`. Render:
  `ChatEmptyState.svelte:82-85` — `{intro}<button …>{question}</button>
  {outro}` inside `p.empty-caption` (styles :121-130: 14px/1.6/
  `--text-secondary`, centered, `white-space: pre-line`; NO
  `overflow-wrap` declared here — verified: the component's style
  block :89-153 declares none, and no ancestor in the empty-state
  chain — `.empty-overlay`/`.empty-inner`, `+page.svelte`'s
  `.transcript-area`, `base.css` — declares `overflow-wrap` either;
  the §19.4 pass-5 `overflow-wrap: anywhere` pins live ONLY on
  MessageTurn's `.md` containers, `MessageTurn.svelte:97/149`).
- **The Unicode reasoning:** U+2060 is line-break class WJ; per UAX
  #14 breaks before AND after WJ are prohibited (LB12 `× WJ`, LB12a
  `WJ ×`). The opening `"` (U+0022, class QU) additionally prohibits
  breaks on both sides (LB19) — so a spec-perfect engine evaluating
  the character pairs `QU·WJ` and `WJ·AL` should never break there,
  with or without the joiner.
- **The root cause (pinned):** the glue character is the LAST
  character of the intro TEXT NODE, and the question's first word
  lives in a DIFFERENT inline box (the `<button>`). Browsers segment
  each text run independently and do not reliably consult the
  cross-run LB pairs at a text-node↔inline-element boundary — the
  boundary is treated as a generic inline soft-wrap opportunity, so
  the WJ's prohibition (which lives in the intro's run) never guards
  the join to the button's run. Char-level glue is further fragile
  against `overflow-wrap: anywhere`: per CSS Text 3 §6.2 `anywhere`
  "considers soft wrap opportunities around every typographic
  character unit" — it overrides WJ semantics wherever it applies
  (the pass-5 precedent applies it to the `.md` message containers;
  the caption does not carry it TODAY, but any future wrapping
  relaxation on this surface would silently defeat a character-level
  joiner — exactly the class of recurrence the owner hit twice).
- **Conclusion → the structural fix (§22.4.2):** the glue must be at
  the DOM level — `white-space: nowrap` span(s) — which removes the
  break opportunities inside the glued unit for ALL engines and is
  immune to `overflow-wrap` relaxations (the unit is far shorter than
  the narrowest line, so the `anywhere`-overflow escape hatch can
  never fire on it). The U+2060 joiner is RETIRED.

**(e) The rotation surface (§21.4.1):**

- `ChatEmptyState.svelte:60-73` — ONE random pick per mount
  (`randomQuestion($locale)`), the `#key activeChatId ?? 'none'`
  remount re-roll (page :558-563), the locale-change re-pick effect
  (:68-73). The question lives in ONE button (`.empty-question`,
  :82-85). The repo's visibility-aware interval primitive:
  `lib/polling/poller.ts:15-50` (`new Poller({ intervalMs, tick })`,
  `start/stop/refresh`, consumed by the harness layout at
  `+layout.svelte:225-239` with a `visibilitychange` guard). §22.4.1
  pins the rotation on this primitive.

**(f) The "Sessions" rename surface (§21.4.3):**

- Key inventory (values verified per dictionary):
  `nt.shell.nav.sessions` ('Sessions'/'Сессии') — consumed ONLY by the
  `/harness` document title (`+layout.svelte:314`);
  `nt.shell.sessions.label` — `HarnessSidebar.svelte:90` (the list
  label) + `SessionChipRow.svelte:25` (the mobile chip-row
  `role="tablist"` aria-label); `nt.shell.sessions.empty.nochat` —
  `HarnessSidebar.svelte:92`; `nt.shell.sessions.delete` —
  `SessionListItem.svelte:24` + `SessionChipRow.svelte:39`;
  `nt.harness.sessions.error` — `HarnessSidebar.svelte:93` +
  `+page.svelte:440`; `nt.chat.delete.confirm.title` —
  `+layout.svelte:87` + `+page.svelte:601`. §22.4.3 maps all six.
  AUTH-session occurrences are OUT of scope (§22.4.3 exclusions).

**(g) The empty-state templates (§21.4.4):**

- `emptyStateCopy.ts:32-36` — `CAPTION_EN`/`CAPTION_RU` verbatim from
  pass 7 (digital-twin wording, "To start, ask:"/"А для начала
  спроси:", no `{name}` — the pass-6 retirement comment lives at
  `emptyStateCopy.ts:14-15`). §22.4.4 re-words per the owner's three
  deltas and REINSTATES `{name}`.

**(h) The mode labels + subdomain compose (§21.5 frontend):**

- `lib/notext/flags.ts:19` — `type Mode = 'DEV' | 'STAGE' | 'PROD'`;
  `:43-47` — `MODE` resolved from `PUBLIC_NODE_ENV`/`VITE_NODE_ENV`/
  `import.meta.env.DEV`. `modeUrlMode` (`registration.ts:43-45`) maps
  DEV→`'path'`, else `'subdomain'` — code identifiers, NOT UI copy.
- **User-visible occurrences (complete enumeration):**
  `nt.login.dev.badge` ('DEV — simulated GitHub login' / 'DEV —
  симуляция входа GitHub', `en.ts:726`/`ru.ts:717`) and
  `nt.login.dev.hint` ('Dev mode — the hub issues a real session…' /
  'DEV-режим — хаб выдаёт настоящую сессию…', `en.ts:728-729`/
  `ru.ts:719-720`) — BOTH render only on the DEV-mode
  `DevAuthScreen` (`DevAuthScreen.svelte`, the login page's
  gated dynamic import, `login/+page.svelte:157-160,209-211`).
  **No STAGE label exists anywhere in the UI** (verified: zero
  `STAGE`/`Stage` occurrences in either dictionary or any
  component copy; `SubdomainPanel.svelte:7-8` — "no url_mode display
  anywhere; the identity card's chip is removed by DESIGN §14.1.1").
- The subdomain compose sites (ALL of them — the resolver of §22.5.4
  replaces all three): the Sessions header link
  (`+page.svelte:291` — `https://${slug}.${A2A_BASE_DOMAIN}` via
  `AgentHeader.svelte:32`, `target="_blank" rel="external"`),
  `SubdomainPanel.svelte:33` (display + copy) and the IdentityCard
  literal (`IdentityCard.svelte:58`). The card URL stays same-origin
  absolute (`SubdomainPanel.svelte:36-41`,
  `IdentityCard.svelte:64-66` — `/a2a/{slug}/.well-known/
  agent-card.json`) — untouched.
- The dev server: `vite.config.ts:36-51` — port **5173**; the `/api`
  AND `/a2a` proxies forward to notext-node
  (`BLEAK_NODE_URL || http://localhost:8080`). So the LOCAL equivalent
  of `https://<slug>.notext.me` is
  `http://localhost:5173/a2a/<slug>` (same-origin, proxied).

**(i) Routing + intro (§21.6/§21.7):**

- Route tree today: `routes/harness/{+page,agents,settings,token}/
  +page.svelte` — all children of the harness layout
  (`+layout.svelte`), which boots the session (guard :203-230),
  renders the shell (sidebar + `.pane` :332-379) and the document
  title (:313-315). Panes scroll their own inner region (the layout
  comment :266-268). Post-registration landing targets:
  `record/+page.svelte:122-123` — the reveal's buttons go to
  `/harness/agents` and `/harness` (both inside the layout → a
  layout-level check catches both).
- Storage custody precedent: one module per key, the only writer
  (`registerDraft.ts:4-10`, `agentTokens.ts:4`). The session user is
  `NotextUser` (`session.ts:20-25`) — the per-user flag keys on
  `user.id`. §22.6 pins the flag module.

### 22.1 Agents — caption + the address link (owner §21.1)

> SUPERSEDED in part by §25.1 (pass 11, 2026-12-09): the domain link +
> copy move into the redesigned card's header as line 2 (the boxed block
> + caption retire); the href/copy composition (and the §23.2 re-point)
> stands.

1. **Caption re-key (value change, key kept):** `nt.agents.domain.caption`
   → EN **"The public address of your agent"**, RU **"Публичный адрес
   твоего агента"**. The nginx sentence is retired entirely (no
   second line). Typographic treatment unchanged (secondary, 13px).
2. **The address becomes a LINK:** in `IdentityCard`'s domain block
   the mono address text (`.domain-text`) is wrapped in a real
   `<a>`: `href` = the §22.5.4 resolver's URL for the agent's slug,
   `target="_blank" rel="external"` (a backend-served URL, exempt
   from the route-resolve rule — the §18.5a pattern), `title` = the
   full URL, `aria-label` = a NEW key `nt.agents.domain.open` ("Open
   the agent's public address" / "Открыть публичный адрес агента" —
   the screen-reader distinguishing prefix per §4.5's header-link
   convention). The `IconCopyButton` stays beside the link (copy
   copies the same composed URL). The href is the address AT ITS
   ROOT: production `https://<slug>.notext.me/` — the explicit
   trailing `/` is part of the pinned composition (§21.1.2).
3. The literal converts: `IdentityCard.svelte:58` drops the inlined
   `notext.me` and composes through the same source as the header
   link and SubdomainPanel (the §18.5a one-literal rule finally
   covers all three sites — `tests/sweep.test.ts:674-708`'s exception
   comment is updated; sanctioned rewrite).

> Superseded in part by §23.2 (pass 10, 2026-12-08): the link href and
> copy re-point at the §23.2 matrix (port 8080, three modes); the
> canonical `{slug}.notext.me` display text and the trailing `/`
> composition stand.

### 22.2 Settings > Connection — "Last check" to the top-right corner (owner §21.2)

- **Layout pin:** `ConnectionPanel`'s section becomes a TWO-row grid:
  the header row (`.panel-title` + the `.checked` span) and the body
  row (`.row` — chip + check button, unchanged). Concretely:
  - `.panel` gains `position: relative` and the header row is
    `.panel-head { display: flex; align-items: baseline;
    justify-content: space-between; gap: var(--nt-space-3); }` —
    `h2.panel-title` left, `span.checked` RIGHT-ALIGNED at the
    section's top edge (flex-end), 13px tertiary (unchanged
    typography, `title` attr keeps the full timestamp).
  - `.row` keeps `StatusChip` + `.check` (the button keeps
    `margin-left: auto` so it stays right when `.checked` is absent).
  - The conditional rendering is UNCHANGED in kind: `.checked`
    renders only when `checkedAt !== null && status !== 'loading'`
    (:77); while absent the header row's `justify-content` leaves
    the title alone on the left — NO reserved ghost slot (the
    header height is the title's line-height; the row's absence
    causes zero shift because the head is one flex line either
    way).
  - Mobile: the head wraps gracefully (`flex-wrap: wrap` on the
    head) — at ~320px the title and the timestamp stack (title
    first, timestamp right-aligned below it); the timestamp NEVER
    wraps mid-value (`overflow-wrap: normal` — it is short:
    "Last checked 14:05:33").
- The key `nt.settings.connection.at` is UNCHANGED (value and key).

### 22.3 Global — the favicon becomes the splash pixel agent (owner §21.3)

**Asset source (verified §22.0c):** the splash-screen artwork is
`BleakMascot`'s `BLEAK_FIGURE` (32×32 crispEdges rect art,
`bleakFigure.ts:25-83`) — the SAME figure the new-chat empty state
renders at 96px.

**Approach (disclosed):** a ONE-OFF static SVG copy — no build step,
no new dependency:

1. `static/favicon.svg` and `static/icons/icon.svg` are REPLACED with
   the BLEAK_FIGURE artwork: the same 7 rect-groups, byte-equal rect
   coordinates to `bleakFigure.ts:29-82`, on the existing `#1A1C20`
   background plate (a favicon needs a plate on both dark and light
   browser chrome; the plate matches the current file and the app's
   background family). viewBox `0 0 32 32`, `shape-rendering:
   crispEdges`.
2. **The `var()` problem and the fix:** the component art's fills are
   CSS variables (`tokens.css`) which do NOT resolve in a standalone
   SVG image. The static SVGs embed an INTERNAL `<style>` block
   declaring the same variables with LITERAL values on `:root`:
   `--color-surface:#101213`, `--color-surface-elevated:#292c2d`,
   `--color-text:#f0f0f0`, `--color-deepa-4:#9B0CFF`,
   `--color-art-skin-1:#EEECB4` (the literal of
   `color-mix(in srgb, #E8E000 25%, #f0f0f0)` — `tokens.css:81` with
   `--color-deepa-2:#E8E000`, `--color-text:#f0f0f0`; the worker
   re-derives and asserts this value at implementation time). The
   rect data then keeps the `var(--…)` fills unchanged.
3. **Sizes / PNG — disclosed deviation:** the owner's 16/32/180/192/
   512 PNG set is NOT produced: rasterization needs a new
   rasterizer dependency (prohibited — pass rule "no new runtime
   dependencies"). One resolution-independent SVG serves every size
   (16px favicon → 512px splash icon); the crispEdges art scales as
   whole-rect multiples of the 32-grid at all of them. The existing
   three `<link>` tags in `app.html:7-9` keep their hrefs
   (`favicon.svg`, `manifest`, `icons/icon.svg`) — only the artwork
   changes behind the paths; `manifest.webmanifest` is untouched
   (its two entries already point at `/icons/icon.svg`). Pre-existing
   condition, noted not fixed: iOS `apple-touch-icon` officially
   prefers PNG and the app already ships SVG there (out of pass-8
   scope; no dependency is added for it).
4. **No source-coupling:** the static SVG is a COPY, not generated at
   build time — `bleakFigure.ts` stays the art's source of truth for
   components; a comment in BOTH static files pins
   "rect data mirrors lib/components/personage/bleakFigure.ts
   BLEAK_FIGURE — update both together", and a sweep-style source pin
   asserts the static file's rect count matches the module's.

### 22.4 Sessions empty state — rotation, structural glue, rename, rewording (owner §21.4)

#### 22.4.1 The 3D cube rotation (owner §21.4.1)

**What rotates:** ONLY the question. The intro (mascot caption head +
lead) and the outro are SIBLINGS and never re-render; the rotating
element holds ONLY the question text (inside the button — the click
affordance stays on the button, now inside the rotating face).

**Structure (pinned, inside `p.empty-caption`):**

```
{head}<span class="glue">{lead}<span class="rotator">
  <span class="faces" class:flipped>
    <button class="empty-question face" class:front …>{qA}</button>
    <button class="empty-question face" class:front …>{qB}</button>
  </span>
</span></span>{outro}
```

- `.rotator { display: inline-block; perspective: 600px;
  white-space: normal; vertical-align: baseline; }` — the perspective
  wrapper sits INLINE in the flowing caption.
- `.faces { display: grid; transform-style: preserve-3d;
  transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1); }` — the
  invisible solid. Both faces share the grid cell (`grid-area: 1/1`),
  so the container's height is the MAX of the two questions' natural
  heights (multi-line wrap included) — **no layout shift** at any
  point of the flip and across swaps (the height changes only when a
  new question PAIR takes the faces, never mid-animation).
- `.face { backface-visibility: hidden; white-space: normal; }` — the
  white-space reset INSIDE the solid keeps the long questions
  wrapping normally at ~320px (§20.2's premise survives).
- **The flip ("downward" = the outgoing question exits below, the
  incoming arrives from above):** the incoming face is pre-positioned
  folded up at the top edge and the solid rotates it down to the
  front — reference recipe: the front face carries
  `transform: rotateX(0deg) translateZ(var(--face-d))`, the incoming
  `transform: rotateX(-90deg) translateZ(var(--face-d))` (folded up
  above the top edge); on each change `--face-d` (half the measured
  face height, set from `offsetHeight` — plain DOM, no library) and
  `.faces` transitions to `rotateX(90deg)`; after the transition the
  faces swap roles and `.faces` resets to `rotateX(0deg)` with the
  transition suppressed for one frame (class toggle +
  `requestAnimationFrame` re-enable). The sign pair
  (`rotateX(-90deg)` child / `rotateX(+90deg)` parent) is the pinned
  reference; the implementer validates the downward read in the
  manual smoke (§22.9 AC 21) and mirrors BOTH signs if the engine
  reads it "upward" (the acceptance is behavioral: the outgoing exits
  downward, the incoming enters from above).
- **Interval — 10 s, visibility-aware, no queue buildup:** a local
  `Poller({ intervalMs: 10000, tick })` instance in `ChatEmptyState`
  (the repo primitive, `poller.ts:15-50`; started on mount, stopped
  in `onDestroy`/`$effect` teardown). The tick is a NO-OP when
  `document.visibilityState !== 'visible'` — hidden tabs accumulate
  NOTHING (the interval keeps firing but skips), so after the tab
  returns the NEXT change happens at the first tick ≤10 s later
  (owner §21.8: pause on hidden, no queue). Ticks are also skipped
  while the document is hidden at mount. Only TWO questions ever
  exist at once (the two face slots) — a skipped tick can never
  stack a queue.
- **The pick mechanism keeps its shape:** ONE random pick per MOUNT
  (`randomQuestion($locale)`, the §20.3/§21.3 injectable-rng pins —
  the rotation advances through FRESH picks; the page's `#key`
  remount re-roll and the locale-change re-pick stay). Each change
  picks the next question with `randomQuestion` (rng unchanged;
  test overrides seed both faces via the existing `question` prop
  pattern — the component accepts an optional `questions` test
  array; production callers omit it).
- **prefers-reduced-motion (standing rule):** the 600ms transition
  collapses to an instant swap — a local
  `@media (prefers-reduced-motion: reduce) { .faces { transition:
  none; } }` block (the base.css catch-all covers keyframe
  animations; the TRANSITION needs this explicit companion).
- **Clicks survive the 3D transform:** hit-testing resolves against
  the transformed geometry in real browsers (the front face is
  facing the viewer at rest — full hit area); the §21.4 live-wiring
  test's NATIVE `button.click()` targets the rendered button
  directly and is transform-agnostic (happy-dom ignores transforms
  entirely). The §21.1 stacking pins (overlay z-index 2 >
  transcript 1, `isolation: isolate`, the pointer-events pattern)
  are untouched by the caption rework. At rest exactly ONE face is
  front-most; the outgoing face's `backface-visibility: hidden`
  removes it from the hit test mid-flip — no double-fire is
  possible because a change's tick fires only when the previous
  transition is long finished (10 s ≫ 600 ms), and both faces share
  the same handler anyway.

#### 22.4.2 The structural glue (owner §21.4.2 — supersedes the U+2060 mechanism, §21.2b)

- **The glued unit is DOM, not characters:** the `.glue` span
  (structure above) carries `white-space: nowrap` and wraps the
  intro's LEAD segment + the rotator: EN lead `For example: "`,
  RU lead `Например: "`. Inside the span the question element
  resets to `white-space: normal`, so the question still wraps
  internally at ~320px.
- **Both owner guarantees hold structurally:**
  1. *"the word must immediately follow the `"` on the same line"* —
     the quote and the rotator (whose first rendered word IS the
     question's first word) are inside ONE nowrap span: no engine can
     break between them (the §22.0d element-boundary failure mode is
     structurally impossible — there IS no text-node↔inline-element
     boundary outside the span; the quote is IN the same span).
  2. *"the trailing colon must never wrap alone onto the next line"*
     — the colon is part of the lead inside the same nowrap unit
     (`For example: "` / `Например: "`): the colon cannot separate
     from `example`/`Например` NOR from the quote+first word; a break
     can occur only BEFORE the lead (between the intro head and
     `For`) — allowed and correct. The lead is short (~90px); the
     full glue unit at 320px is lead + the rotator's longest word
     (worst case RU «продакт-менеджменте?») ≈ 210px < the ~272px
     content width — the `overflow-wrap` escape hatch can never fire
     (verified in the §22.9 AC 20 smoke with the longest entries).
- **The head wraps normally:** the intro head (`Hi! I'm {name}. …`
  up to the lead) stays OUTSIDE the glue span — free wrapping, no
  nowrap.
- **U+2060 retired:** `QUOTE_GLUE` and the `+ QUOTE_GLUE` append in
  `emptyStateCaptionParts` are removed (no dead constant); the
  pass-7 module pins asserting the WJ (the intro ends with `"` +
  U+2060, the no-whitespace-interpolation pin) are REWRITTEN to the
  new glue pins (§22.9 AC 8-9) — sanctioned.
- The closing quote (`outro`) is NOT glued — the owner did not ask,
  and LB19 already prohibits breaking before/after QU spec-wise;
  recorded as accepted behavior (the smoke watches for a lone
  closing-quote orphan and reports if one appears — open question
  back to the owner only if the smoke shows it).

#### 22.4.3 The "Sessions" → "Chats" rename (owner §21.4.3 — pass-3 lesson: enumerate keys, re-value values)

**Key map (re-value BOTH dictionaries; keys keep their NAMES — no
key renames, no code-identifier renames; `nt.shell.nav.newchat` keeps
"New chat"/"Новый чат" untouched):**

| # | Key | EN old → new | RU old → new | Consumers (verified §22.0f) |
| --- | --- | --- | --- | --- |
| 1 | `nt.shell.nav.sessions` | Sessions → **Chats** | Сессии → **Чаты** | the `/harness` document title only (`+layout.svelte:314`) — **collision-checked: the title becomes "Chats · notext"; no other surface shares the value** |
| 2 | `nt.shell.sessions.label` | Sessions → **Chats** | Сессии → **Чаты** | `HarnessSidebar.svelte:90` (the list label) + `SessionChipRow.svelte:25` (chip-row aria-label) |
| 3 | `nt.shell.sessions.empty.nochat` | No sessions yet → **No chats yet** | Сессий пока нет → **Чатов пока нет** | `HarnessSidebar.svelte:92` |
| 4 | `nt.shell.sessions.delete` | Delete session {title} → **Delete chat {title}** | Удалить сессию {title} → **Удалить чат {title}** | `SessionListItem.svelte:24` + `SessionChipRow.svelte:39` |
| 5 | `nt.harness.sessions.error` | Couldn't load the sessions. → **Couldn't load the chats.** | Не удалось загрузить сессии. → **Не удалось загрузить чаты.** | `HarnessSidebar.svelte:93`, `+page.svelte:440` |
| 6 | `nt.chat.delete.confirm.title` | Delete session → **Delete chat** | Удалить сессию → **Удалить чат** | the ConfirmDialog title (`+layout.svelte:87`, `+page.svelte:601`) |

**Explicit exclusions (auth-session meanings — NOT renamed):**
`nt.login.dev.hint`, `nt.login.dev.working` ("Issuing the
session…"), `nt.errors.unauthorized`, `landing.steps.find.desc`,
the token-note "Your session unlocks…" — these say "login session",
not the chats list. `host.session_reset` is the bleak host surface —
untouched. The key-name stems (`nt.shell.sessions.*`,
`nt.harness.sessions.error`, `deleteChatSession`,
`SessionChipRow`…) all stay (code identifiers, the sweep tests key
on them).

#### 22.4.4 The rewording (owner §21.4.4 — `{name}` reinstated)

**Templates (module constants `CAPTION_EN`/`CAPTION_RU`,
parity-exempt per §14.5/§15.3/§20.5 — ONE flowing paragraph, NO
`\n`, dash-free per §17.4, the questions carry their own `?` and the
template supplies none, double quotes in both locales — all carried
over from pass 7):**

- `CAPTION_EN`:
  `Hi! I'm {name}. I can help you quickly find useful contacts, new
  acquaintances or suitable business partners! For example:
  "{question}"`
- `CAPTION_RU`:
  `Привет! Я {name}. Помогу тебе быстрее найти полезные контакты,
  новые знакомства или подходящих партнеров по бизнесу! Например:
  "{question}"`

(the owner's three deltas applied: "Hi! I'm your digital twin." →
"Hi! I'm \<agent-name\>"; "With me you can quickly…" → "I can help
you quickly…"; "To start, ask:"/"А для начала спроси:" → "For
example:"/"Например:". The rest of the sentence is preserved. RU
keeps the owner's «партнеров» spelling verbatim — do not polish.)

- **The `{name}` slot:** the agent display name — `agent.name` when
  non-empty, else the slug (the IdentityCard fallback rule). The
  page passes it into a NEW two-arg parts signature:
  `emptyStateCaptionParts(locale, agentName)` — the name slot is
  filled BEFORE the intro/lead/outro split; the pass-6 retirement
  comment (`emptyStateCopy.ts:14-15`) is rewritten (sanctioned). No
  name/slug case cannot occur (the empty state renders only with an
  active agent) — no extra fallback branch.
- **The parts contract (updated invariant):**
  `emptyStateCaption(q, locale, agentName) === head + lead + q +
  outro` where `head` = everything before the lead, `lead` =
  `For example: "` / `Например: "` (the glue span's text), `outro` =
  the closing `"`. The component consumes `{head}`, `{lead}`,
  `{outro}` and renders the glue span around lead + rotator
  (§22.4.1/§22.4.2).

### 22.5 Subdomain frontend — mode renames + the LOCAL resolver (owner §21.5 frontend)

#### 22.5.1 Mode rename map (pass-3 lesson: copy only — code identifiers are NOT renamed)

| From | To | Where it applies |
| --- | --- | --- |
| **DEV** (user-visible copy) | **LOCAL** | `nt.login.dev.badge` → EN "LOCAL — simulated GitHub login" / RU "LOCAL — симуляция входа GitHub"; `nt.login.dev.hint` → EN "Local mode — the hub issues a real session for this login without GitHub (POST /api/auth/dev-login)." / RU "LOCAL-режим — хаб выдаёт настоящую сессию для этого логина без GitHub (POST /api/auth/dev-login)." |
| **STAGE** (user-visible copy) | **DEVELOP** | **No user-visible occurrence exists** (verified §22.0h — zero STAGE strings in both dictionaries and all components). The rename is recorded as the standing mapping rule: the moment any STAGE label is ever surfaced, it reads "DEVELOP" ("РАЗРАБОТКА" in RU). Nothing to change today. |
| `Mode` type / `MODE` / `modeUrlMode` / `nt.login.dev.*` key names | unchanged | Code identifiers and key names keep their spellings (the pass-3 blanket-rename lesson; the sweep tests and the `flags.ts` type surface key on them). |

#### 22.5.2 The LOCAL resolve (owner §21.5 item 2)

**One resolver, `lib/config.ts` (next to `A2A_BASE_DOMAIN`):**

```ts
export function agentAddressUrl(slug: string, mode: 'DEV' | 'STAGE' | 'PROD'): string
```

- `mode === 'DEV'` → `http://localhost:5173/a2a/${encodeURIComponent(slug)}`
  — the LOCALHOST equivalent: same-origin through the dev proxy
  (vite.config.ts:36-51 — the dev server is 5173 and `/a2a` forwards
  to notext-node at `localhost:8080`); the port is the pinned dev-
  server convention (disclosed: read from the existing
  `vite.config.ts` value, hardcoded as the LOCAL constant in
  `config.ts` — no new env var).
- `mode !== 'DEV'` → `https://${slug}.${A2A_BASE_DOMAIN}/` — the
  production subdomain AT ITS ROOT (the explicit trailing `/`,
  §21.1.2). **STAGE and PROD links are byte-identical to today's
  behavior modulo the trailing slash** — the owner's "must not
  affect production subdomain links" holds (§21.8).
- **All three compose sites adopt it** (§22.0h): the Sessions header
  link (`+page.svelte:291` passes `MODE` — imported from
  `#lib/notext/flags`), `SubdomainPanel`'s display+copy domain
  (`:33` — in LOCAL it shows `localhost:5173/a2a/<slug>`: the
  address the user can actually open locally; the canonical
  `slug.notext.me` form returns in STAGE/PROD), and the IdentityCard
  link (§22.1.2 — in LOCAL its href resolves to the localhost form).
- The Agent Card URL sites (`SubdomainPanel:36-41`,
  `IdentityCard:64-66`) are same-origin absolute paths — NOT
  subdomain links — untouched.
- **Test-pinned per mode:** unit tests on the resolver (DEV → the
  localhost form; STAGE/PROD → the https root form) + a source pin
  that the THREE compose sites call the resolver (no
  `https://${…}.${A2A_BASE_DOMAIN}` template remains outside
  `config.ts` — the sweep test's one-literal rule is extended from
  the domain literal to the compose).

> **Superseded by §23.2 (pass 10, 2026-12-08):** the resolver is
> re-pointed at the three-mode matrix — LOCAL/DEV →
> `http://localhost:8080/a2a/<slug>` (port **8080**, not the 5173
> dev-server port pinned above), DEVELOP/STAGE →
> `http://0.0.0.0:8080/a2a/<slug>`, PROD → the https root — and a NEW
> `agentCardUrl(slug, mode)` joins it; SubdomainPanel (compose site 2)
> is REMOVED entirely (§23.3). The unit-table and source-pin tests are
> rewritten accordingly (sanctioned).

#### 22.5.3 THE BACKEND ESCALATION (record — no front-end worker ever picks this up)

- **The item:** the ROOT landing page of `agent-name.notext.me` (a
  simple light-styled static HTML page served by the Go backend, the
  owner's verbatim centered text + the "Agent JSON map" link + the
  card-creation button → `harness.notext.me`) — owner architecture
  decision 2026-12-07: **ALL `*.notext.me` subdomain traffic is
  served by the notext-node backend** (only `harness.notext.me`
  serves this SPA). Recorded verbatim in **Concept §22** (the
  backend TODO, status: recorded, awaiting the owner's hand-off).
- **Escalation mechanics:** `/mount/notext-node` is READ-ONLY for
  every agent in this repo (the docs-index permission table) — the
  item is handed to the notext-node project's own root agent via the
  owner; it is NOT a task here, NO front-end worker may implement or
  stub it, and no `swagger.json` endpoint corresponds to it (the
  front-end consumes NOTHING new: the subdomain root is reached only
  by opening the composed URL in a browser/tab).
- **Front-end independence:** §22.5.1/§22.5.2 and §22.1 proceed
  WITHOUT the backend page (the links open whatever the backend
  serves; in LOCAL the proxied path returns notext-node's current
  response until the backend lands the template — expected and
  acceptable).

### 22.6 Routing — `/harness/intro` + the introSeen trigger (owner §21.6)

> **DISABLED (2026-12-07, owner §12.z / Concept §23):** the intro flow is
> turned OFF — the layout-boot/introSeen redirect is removed and the route
> itself redirects to `/harness` (see the §22.11 disable note).



- **The route:** `routes/harness/intro/+page.svelte` — a child of the
  harness layout (the guard + shell apply; the intro renders in the
  `.pane`, which scrolls its own inner region — the Agents/Settings
  pattern; the sidebar/header chrome STAY — "keep the /harness
  styles", §21.7.2). Added to the harness route-id list in
  `lib/notext/login.ts:39-43` (`/harness/intro` joins the typed
  route union; safeNext unaffected — the intro is not a login target
  next-path).
- **The flag:** `notext.introSeen.<userId>` = `'1'` in localStorage
  (per-user: a shared browser does not re-trap the same user after a
  logout/login cycle). NEW custody module `lib/notext/introSeen.ts`
  — `hasSeenIntro(userId): boolean` / `markIntroSeen(userId)` — the
  ONLY writer (the storage-inventory sweep pattern; best-effort
  try/catch like `registerDraft.ts:41-46` — storage failures never
  block the app, and on failure the intro simply re-shows).
- **The redirect (disclosed):** a lightweight check in the harness
  layout's boot sequence — after `ready === true` (the guard passed,
  the user + agents exist): if the flag for the current user is
  absent AND the current path is not `/harness/intro` →
  `goto(resolve('/harness/intro'), { replaceState: true })`. This
  fires on EVERY harness entry while the flag is absent — including
  the post-registration landing (`/harness` and `/harness/agents`
  both pass through the layout) and any deep link — the first-run
  funnel; the skip button is always one click away (§22.7.5). After
  skip/finish the flag is set and the redirect never fires again.
- **The exit paths:** the finale's "Start chatting" (§22.7.4) and the
  skip button both call `markIntroSeen(userId)` and
  `goto(resolve('/harness'))`. No other page writes the flag.
- **The document title:** the layout's `<title>` (:314) applies
  ("Chats · notext" post-rename); the intro page overrides nothing
  (minimalist — it is a harness page).

### 22.7 The intro page design (owner §21.7 — content is design's call under the blanket pre-approval)

> **DISABLED (2026-12-07, owner §12.z / Concept §23):** see the §22.11
> disable note — the page code, steps and confetti stay in the repo,
> inert and unreachable.

**Shell & layout:** the intro fills the harness `.pane` (its own
scroll container; the sidebar stays). A centered column, max-width
480px, `--nt-space-6` vertical padding, the harness tokens only
(surfaces `--bg-surface`, cards `--nt-radius-card`,
`--border-default`, accent blue/purple, the §2 type scale).
**Minimalist:** one card per step, one heading, one hint line, one
interactive element cluster.

**The progress bar (§21.7.1):** a 3px accent bar across the pane
top (inside the intro page, above the card): the filled segment =
step/3 (1/3, 2/3, 3/3), animated width 300ms ease; the track is
`--border-default`. `role="progressbar"` with
`aria-valuemin/max/now` + `aria-label` =
`nt.intro.progress.label` ("Intro step {step} of {total}").

**Skip (§21.7.4):** a ghost button pinned top-right of the pane
(above the card), visible from step 1 — label `nt.intro.skip`
("Skip"/"Пропустить"); the FIRST tab stop of the page (the escape
hatch is always reachable); writes the flag → `/harness`.

**The 3 INTERACTIVE steps (each a real interaction, not a slide):**

1. **"Why you need an agent" (`nt.intro.step1.title` — EN "Why you
   need an agent" / RU "Зачем тебе агент").** The card shows a
   6-chip picker (interest chips: startup, marketing, investments,
   design, hiring, international markets — short labels,
   `nt.intro.step1.chip.*` × 6) with the hint
   `nt.intro.step1.hint` ("Pick what your agent should help you
   find" / "Выбери, что твой агент поможет тебе найти"). Tapping a
   chip toggles it (accent fill + check mark) AND appends it to a
   live "agent brief" preview strip below the chips (a small mono
   list titled `nt.intro.step1.brief` "Your agent's brief" / «Бриф
   твоего агента») — the user SEES their picks assemble into the
   brief their agent will work from. The Next button (bottom,
   default) enables after ≥1 pick; tapping Next with 0 picks is
   disabled (aria-disabled + the hint line as the affordance).
2. **"How connections happen" (`nt.intro.step2.title` — EN "How
   connections happen" / RU "Как происходят знакомства").** A mini
   match demo: three sample agent cards (name + one-line tag,
   rendered as small `--bg-surface` cards with the pixel-agent
   mark) presented ONE AT A TIME with two buttons each —
   `nt.intro.step2.interesting` ("Interesting" / «Интересно») and
   `nt.intro.step2.skip` ("Next" / «Дальше»). After the third card
   the result line `nt.intro.step2.result` appears ("Your agent
   exchanges A2A cards with agents like these — and finds the
   useful ones for you." / «Твой агент обменивается A2A-карточками
   с такими агентами — и находит полезные для тебя.»), and the
   picked cards stay stacked (the "interesting" ones highlighted
   accent-edged) — the A2A exchange idea, taught by doing. The
   sample cards are HARDCODED copy (`nt.intro.step2.card.*` × 3,
   parity-table keys) — no API, no real agents.
3. **"Write your first message" (`nt.intro.step3.title` — EN "Write
   your first message" / RU "Напиши первое сообщение").** The user
   assembles a question from 4 question chips (drawn verbatim from
   the 48-question list — the parity-exempt module, e.g. items 1,
   2, 10, 28) and/or sees a mock composer: tapping a chip "types"
   the question into a disabled-look mock composer (a typewriter
   fill, 30ms/char, hand-rolled) and a mock agent bubble answers
   (`nt.intro.step3.reply`: "Got it! I'll start looking. See you in
   the chat!" / «Принято! Начинаю искать. Увидимся в чате!»).
   NOTHING is sent — zero API calls (the composer is a div, the
   reply is a styled bubble); the real send happens in the harness
   after. Next → finale.

**The finale (§21.7.3):** the card fades out; a full-pane celebration
layer — hand-rolled CSS **confetti** (24 absolutely-positioned rect
particles, CSS keyframe fall/rotate with per-particle `nth-child`
delays and durations; palette tokens only: the five Deepa hues +
accent blue/purple) and **fireworks** (three radial burst
pseudo-elements, keyframe scale/fade at staggered delays) — the
slide-v2 hand-rolled precedent (§15), ZERO new dependency. Centered:
`nt.intro.finale.title` ("You are ready!" / «Ты готов!») and the
DEFAULT button `nt.intro.finale.button` (**"Start chatting"** /
«Начать общение») → markIntroSeen → `/harness`. The celebration
runs once (~2.5s, `animation-iteration-count` bounded — not an
infinite loop); reduced-motion collapses every particle animation
to the static end state (the base.css catch-all) — the title +
button remain.

**A11y (§21.8):** every step is a real control (chips = `<button
aria-pressed>`, the match demo = buttons, the progress bar =
progressbar); on step change the step's `<h2>` receives focus
(`tabindex="-1"`, `focus()` — the keyboard user hears the new
step); the skip button is the first tab stop; the typewriter fill
is decorative (`aria-hidden`) with the full question announced via
the chip's name; Esc does nothing (the skip button is the escape
hatch — one dedicated, always-visible affordance, per §21.7.4).
`prefers-reduced-motion` collapses the progress-bar width
transition, the typewriter (instant fill), the step fades and the
celebration particles (standing rule).

**No API endpoints:** the intro page performs ZERO network calls
(all copy is `nt.intro.*` keys; the samples are hardcoded; the
flag is localStorage). The route itself is client-side only
(SPA fallback already serves any path — `vite.config.ts:27-33`).

### 22.8 i18n delta (§6.2 addition)

**Table keys — 9 RE-VALUED · 25 NEW · 0 REMOVED** (the parity test
stays green: the same key sets in both dictionaries; the sweep's
key-parity pins untouched apart from re-valued values):

| Key | EN (new value) | RU (new value) |
| --- | --- | --- |
| `nt.agents.domain.caption` | The public address of your agent | Публичный адрес твоего агента |
| `nt.shell.nav.sessions` | Chats | Чаты |
| `nt.shell.sessions.label` | Chats | Чаты |
| `nt.shell.sessions.empty.nochat` | No chats yet | Чатов пока нет |
| `nt.shell.sessions.delete` | Delete chat {title} | Удалить чат {title} |
| `nt.harness.sessions.error` | Couldn't load the chats. | Не удалось загрузить чаты. |
| `nt.chat.delete.confirm.title` | Delete chat | Удалить чат |
| `nt.login.dev.badge` | LOCAL — simulated GitHub login | LOCAL — симуляция входа GitHub |
| `nt.login.dev.hint` | Local mode — the hub issues a real session for this login without GitHub (POST /api/auth/dev-login). | LOCAL-режим — хаб выдаёт настоящую сессию для этого логина без GitHub (POST /api/auth/dev-login). |

**25 NEW keys (both dictionaries, same key sets):**
`nt.agents.domain.open` ("Open the agent's public address" /
«Открыть публичный адрес агента»); `nt.intro.skip` ("Skip" /
«Пропустить»); `nt.intro.progress.label` ("Intro step {step} of
{total}" / «Шаг интро {step} из {total}»); `nt.intro.step1.title`
("Why you need an agent" / «Зачем тебе агент»);
`nt.intro.step1.hint`; `nt.intro.step1.brief` ("Your agent's brief"
/ «Бриф твоего агента»); `nt.intro.step1.chip.*` × 6 (startup /
marketing / investments / design / hiring / international markets —
EN+RU short labels); `nt.intro.step2.title` ("How connections
happen" / «Как происходят знакомства»); `nt.intro.step2.hint`;
`nt.intro.step2.interesting` ("Interesting" / «Интересно»);
`nt.intro.step2.skip` ("Next" / «Дальше»); `nt.intro.step2.result`;
`nt.intro.step2.card.*` × 3 (name + tag lines, EN+RU);
`nt.intro.step3.title` ("Write your first message" / «Напиши первое
сообщение»); `nt.intro.step3.hint`; `nt.intro.step3.reply`;
`nt.intro.finale.title` ("You are ready!" / «Ты готов!»);
`nt.intro.finale.button` ("Start chatting" / «Начать общение»).
(The enumerated `*` families count as their exact members in the
worker's key-parity check — 25 NEW entries total means the intro
namespace lands with its FULL member list pinned here; the worker
adds every listed member to BOTH dictionaries in one change.)
Chip labels for step 3 come from the parity-EXEMPT
`lib/notext/questions.ts` (no new keys).

**Module constants RE-VALUED (parity-exempt):** `CAPTION_EN` /
`CAPTION_RU` re-worded per §22.4.4 ({name} reinstated, the three
deltas); `QUOTE_GLUE` REMOVED (§22.4.2); the parts signature gains
the `agentName` parameter (head/lead/outro split — the §21.2
intro/outro two-part shape is superseded, sanctioned).

### 22.9 Acceptance criteria (pass 8 — tester-verifiable)

**A — Agents caption + link (§22.1):**

1. `nt.agents.domain.caption` reads "The public address of your
   agent" / «Публичный адрес твоего агента» in EN/RU; the nginx
   sentence is gone everywhere.
2. The IdentityCard's address is a real `<a>` with
   `target="_blank" rel="external"`, `title` = the composed URL,
   `aria-label` = `nt.agents.domain.open`, the copy button still
   copies the same URL, and the href resolves via §22.5.2 —
   `https://<slug>.notext.me/` in STAGE/PROD (explicit root path),
   `http://localhost:5173/a2a/<slug>` in DEV.
3. The `notext.me` literal exists ONLY in `lib/config.ts` (the
   IdentityCard literal is converted; the sweep pin updated —
   sanctioned rewrite).

**B — Connection last-check (§22.2):**

4. The Connection section shows the last-checked timestamp at the
   section's TOP-RIGHT corner, on the title's line (or wrapped
   right-aligned below it at ~320px), 13px tertiary, `title` = the
   full timestamp; the chip + "Check again" row is unchanged
   beneath; no layout shift when the timestamp is absent.

**C — Favicon (§22.3):**

5. `favicon.svg` + `icons/icon.svg` render the BLEAK pixel agent
   (the §22.0c artwork) on the `#1A1C20` plate — NOT the caret
   placeholder; the rect data mirrors `BLEAK_FIGURE` (a source pin
   asserts the mirror); the internal `<style>` resolves every
   `var()` with the literal values of §22.3.2.
6. `app.html`'s three link tags and `manifest.webmanifest` are
   path-unchanged (only the artwork behind the paths changed); no
   PNG assets and NO new dependencies were added.

**D — Sessions empty state (§22.4):**

7. The empty-state caption reads per §22.4.4 with the agent's
   display name in `{name}` (name, else slug) in BOTH locales; the
   three owner deltas are in effect ("I can help you…",
   "For example:"/"Например:", no digital-twin sentence); the
   questions list, capitals, `?`-endings and double quotes are
   unchanged (pass-7 pins carry over).
8. The glue is structural: the rendered caption contains a
   `white-space: nowrap` element wrapping `For example: "` /
   `Например: "` AND the question element; NO U+2060 remains
   anywhere in `src` (the `QUOTE_GLUE` constant is gone); the
   module invariant is `head + lead + q + outro` (the pass-7 WJ pins
   rewritten — sanctioned).
9. The question button remains the ONLY interactive element in the
   overlay; the §21.1 stacking pins (overlay z-index 2 > transcript
   1, `isolation: isolate`, the pointer-events pattern) are intact
   and the pass-7 native-click tests stay green (the button now
   lives inside the rotating face — the click test targets the
   rendered button and passes).

10. The question changes every 10 s while the tab is visible
    (fake-timer test: two intervals → two changes); with the tab
    hidden the ticks SKIP (zero changes while hidden, no queue —
    on resume the next change fires at the first tick ≤10 s later);
    the interval stops on unmount.

11. The flip is a CSS 3D transform on a `preserve-3d` solid with
    `backface-visibility: hidden` faces (source pins); only the
    question element animates (the intro/outro nodes are not
    re-rendered — a render-count or DOM-identity pin); the caption
    container's height does not change mid-flip (both faces share
    one grid cell — layout-shift test across a swap); at rest
    exactly one face is visible.

12. `prefers-reduced-motion: reduce` → the swap is instant (the
    transition is disabled by the pinned media query) and the
    celebration particles render static.

**E — Chats rename (§22.4.3):**

13. All six keys of §22.4.3 read "Chats"/"Чаты" derivatives in both
    locales; the document title is "Chats · notext" («Чаты ·
    notext»); "New chat"/«Новый чат» is UNCHANGED; the excluded
    auth-session strings (§22.4.3) are byte-unchanged; key NAMES
    are unchanged (the parity test's key set gains only the 15
    intro keys).

**F — Modes + LOCAL resolve (§22.5):**

14. The DevAuthScreen badge/hint read LOCAL ("LOCAL — simulated
    GitHub login" / «LOCAL — симуляция входа GitHub»; "Local mode —
    the hub issues…" / «LOCAL-режим — хаб выдаёт…»); no DEV/STAGE
    user-visible string remains; code identifiers (`Mode`, `MODE`,
    `modeUrlMode`, the `nt.login.dev.*` key names) are unchanged.
15. In DEV mode the header link, the IdentityCard link and the
    SubdomainPanel domain all resolve to
    `http://localhost:5173/a2a/<slug>`; in STAGE/PROD they resolve
    to `https://<slug>.notext.me/` — unit tests pin the resolver
    per mode, and a source pin asserts no subdomain template
    remains outside `config.ts`. The Agent Card URL sites are
    untouched.

**G — Intro (§22.6/§22.7):**

16. `/harness/intro` renders inside the harness shell (guard +
    sidebar + pane) with the progress bar showing step/3, the skip
    button visible and FIRST in tab order from step 1.
17. A user without the `notext.introSeen.<userId>` flag is
    redirected to `/harness/intro` on any harness entry; skip or
    "Start chatting" writes the flag (the storage-inventory pin
    names `introSeen.ts` as the only writer) and lands on
    `/harness`; with the flag present the redirect never fires.
18. Each step's interaction works as specced: step 1 chips toggle +
    feed the brief and Next enables on ≥1 pick; step 2 shows three
    sample cards one at a time with the two choice buttons and the
    result line; step 3 types the chosen question into the mock
    composer with the mock reply — and ZERO network calls fire on
    the whole route (a fetch-spy test asserts no `fetch`).
19. The step `<h2>` receives focus on step change; the progress bar
    exposes `role="progressbar"` with the step aria-label; all
    controls are real buttons (keyboard-operable).

**H — Regression guards (must NOT change):**

20. The 320px smoke (documented, not automated): BOTH locales, the
    longest entries (RU #21 «С кем обсудить карьеру в
    продакт-менеджменте?», EN #21) at ~320px — the quote never sits
    alone at a line end, the colon never wraps alone, the lead +
    quote + first word move as one unit.
21. The rotation smoke: the flip reads DOWNWARD (the outgoing
    question exits below, the incoming arrives from above) in a
    real browser; the sign pair is mirrored if needed and the
    result recorded in the feature's verification note.
22. Pass-5 scroll fixes intact (§19.4/§20.6 D pins — the `.md`
    `overflow-wrap: anywhere` containers, the appHeight trio);
    pass-4 items intact (the §18.5 header-link override with its
    new root-path/LOCAL form, drawer geometry); pass-6/7 items
    intact EXCEPT the sanctioned rewrites (the caption templates,
    the glue pins, the parts signature, the IdentityCard literal,
    the 9 re-valued keys); no API, dependency or Concept changes;
    the backend landing page (Concept §22) is NOT implemented
    here.

### 22.10 Summary + recommended task slicing

**Key decisions (one line each):**

- **Glue root cause:** the U+2060 joiner fails at the TEXT-NODE ↔
  inline-element boundary (the joiner lives in the intro's text
  run, the question's first word inside the button's run — browsers
  do not reliably consult cross-run LB pairs there; UAX #14 LB12/
  LB12a/LB19 would prohibit the break spec-wise), and char-level
  glue is fragile against `overflow-wrap: anywhere`-style
  relaxations generally.
- **Glue fix (structural):** a `white-space: nowrap` `.glue` span
  wrapping the lead `For example: "` / `Например: "` + the question
  element (white-space reset inside — long questions still wrap at
  320px); both owner guarantees (quote+first-word, colon never
  alone) hold structurally; U+2060 retired.
- **Rotation:** a `preserve-3d` grid-stack solid inside the caption
  (two faces, `backface-visibility: hidden`, container
  `rotateX(90deg)` per change, incoming face pre-folded above) —
  fixed max-height cell = zero layout shift; only the question
  re-renders; 10 s via the repo `Poller` with a visibility skip
  tick (no queue); reduced-motion instant swap; the click test
  survives (native `button.click()`).
- **Chats rename:** six keys re-valued (nav.sessions/sessions.label/
  empty.nochat/sessions.delete/harness.sessions.error/chat.delete.
  confirm.title), key names + code identifiers untouched, the six
  auth-session occurrences explicitly excluded.
- **Rewording:** `{name}` reinstated (name else slug), "I can help
  you…", "For example:"/"Например:"; the parts signature becomes
  head/lead/outro with the lead carrying the glue.
- **Favicon:** static SVG copies of the BLEAK_FIGURE rect art (the
  96px splash mascot) with an internal literal-value `<style>`
  (var() does not resolve in standalone SVGs); the PNG size set is
  disclosed as infeasible without a new dependency — one scalable
  SVG serves 16→512; paths/link tags unchanged behind the artwork.
- **Modes:** DEV→LOCAL and STAGE→DEVELOP are COPY renames only (the
  only user-visible DEV strings are the DevAuthScreen badge/hint;
  STAGE has zero occurrences today); one resolver
  `agentAddressUrl(slug, mode)` in `config.ts` — DEV →
  `http://localhost:5173/a2a/<slug>` (the vite dev-server port,
  disclosed), STAGE/PROD → `https://<slug>.notext.me/` untouched.
- **Intro:** `/harness/intro` inside the harness shell; the trigger
  is a per-user `notext.introSeen.<userId>` flag checked in the
  harness layout boot (new custody module `introSeen.ts`); 3
  interactive steps (brief-picker → match demo → mock composer),
  3px progress bar, skip button first in tab order, hand-rolled CSS
  confetti/fireworks finale with "Start chatting"; zero API calls.
- **Backend escalation:** the `*.notext.me` root landing page is
  Concept §22, owned by notext-node — recorded here so no front-end
  worker picks it up; §22.5 frontend proceeds independently.

**Recommended task slicing (the architect owns the TZ split):** ONE
worker task — `feat/<hash>-pass8-polish-intro` — covering §22.1–§22.7
with its single pre-merge CI round. Rationale: the empty-state
rework (rotation + glue + rewording) is one tightly-coupled file
cluster (`ChatEmptyState.svelte` + `emptyStateCopy.ts` + the three
test files), the rename touches the same test families, and the
intro (route + flag module + page) shares the i18n delta and the
parity test with the rename — splitting would stage broken i18n
states. Two sub-tasks IF the process prefers parallel workers: (a)
§22.1–§22.5 (caption/link, connection corner, favicon, empty state,
modes/resolver), (b) §22.6–§22.7 (intro route + page) — (b) depends
on (a)'s rename for the shell title only, so it can start after (a)
hands over or in the same round with the i18n keys merged last.
Manual smokes (320px glue, rotation direction, favicon sizes) go
into the feature's verification note. The backend item is
OUT OF SCOPE (§22.5.3) — the task card must repeat the escalation
note verbatim.

### 22.11 Disable note — `/harness/intro` turned OFF (owner §23 / §12.z, 2026-12-07)

**Owner decision (§12.z):** *"disable /harness/intro yet. It is the
worst thing you ever doing, worst design, worst steps and ux. We'll
rebuild it in the future."* This note **supersedes §22.6 and §22.7**
(the intro routing + page design); the rebuilt intro will get a fresh
owner spec when the time comes.

1. **The flow is OFF:** users never land on `/harness/intro` — the
   harness layout-boot / introSeen redirect (§22.6) is **removed
   entirely**; the harness behaves exactly as before pass 8 in this
   respect (no intro landing after registration or on harness open).
2. **The route is unreachable:** any direct visit to
   `/harness/intro` **redirects to `/harness`** (test-pinned). The
   redirect handling must not regress `/record` or the harness shell
   guards.
3. **The code stays, inert:** the intro page, steps, confetti,
   `introSeen.ts` custody and the 24 `nt.intro.*` keys remain in the
   repo for the future rebuild — **no dead-code deletion**; the
   module no longer drives any navigation (kept inert, disclosed).
4. **Provable unreachability:** tests pin the redirect, the removed
   layout-boot navigation (no navigation to the intro ever fires on
   registration/harness open), and the inert custody (no writer
   drives a redirect). Pass-8 i18n keys stay (inert copy); the
   parity test keeps them green.

---

## 23. UI/UX revision amendment pass 10 (owner §24, 2026-12-08)

> Source: Concept §24 (owner UI/UX revision pass 9, 2026-12-08 — cleanup +
> backend integration) + §25 (devops-owned residue). **Numbering quirk
> recorded:** the Concept §24 preamble says "Acceptance notes in §24.7"
> but the acceptance heading in the source is **§24.6** — §24.6 is treated
> as authoritative throughout this amendment (there is no §24.7 content).
> Scope: frontend-only cleanup + integration of the delivered multi-token
> backend (notext-node revision pass 1, `b399f03`; contract
> `/mount/notext-node/internal/swagger/openapi.json` **v1.2.0**). No
> backend changes in this repo; **no old bleak functionality is ported
> anywhere** (§24.1). All §24 items land under the blanket pre-approval;
> routing via the process agent. API-contract shapes verified first-hand
> this pass (§23.0a).

### 23.0 Verification record (at the design instance's checkout — file:line per area; the worker re-verifies)

> This design instance has no shell/git tooling; every line reference
> below was taken with read/grep/glob over the working tree (dev-tip
> lineage: pass-8 verified at adc7858, the checkout under review here is
> the owner's stated tip da38232 or later). The worker re-runs the pinned
> searches before touching anything.

**(a) The API contract — the three token endpoints (openapi.json v1.2.0,
read this pass):**

- `GET /api/me/agents/{id}/tokens` — openapi.json:442–468,
  operationId `listAgentTokens`, `sessionAuth` → **200**
  `{tokens: AgentToken[]}`, "**oldest first**"; **401**
  `#/components/responses/Unauthorized`; **404** "No such agent (or not
  owned by the session user)". Schema `AgentToken` (openapi.json:780–789):
  `{id: string, created_at: date-time, primary?: boolean}` —
  required `["id","created_at"]`; "`primary` marks the row mirroring the
  legacy primary token (what the legacy renew/invalidate endpoints
  operate on). Revoked tokens disappear immediately."
- `POST /api/me/agents/{id}/tokens` — openapi.json:444–455,
  operationId `createAgentToken`, `sessionAuth` → **201**
  `TokenCreated` (openapi.json:790–798):
  `{token: string (example a2h_…, "Shown only once."), id: string
  ("for the revoke endpoint"), created_at: date-time}` — required
  `["token","id"]` (created_at is NOT required); 401/404 as above. "Only
  its sha256 hash is stored. Never logged."
- `DELETE /api/me/agents/{id}/tokens/{token_id}` — openapi.json:469–486,
  operationId `revokeAgentToken`, `sessionAuth`, `token_id` = "Token id
  as returned by the list endpoint" → **204** "Revoked (or already
  revoked)" — **idempotent (204 also for an already-revoked or unknown
  id)**; 401/404 as above. "A revoked token fails immediately."
- README endpoint table (README.md:70–74): the legacy
  `POST/DELETE …/token` primary-renew/invalidate rows are UNCHANGED and
  keep their old semantics (§24.3.3); the three new rows sit beside
  them. Auth note (README.md:83–96): token CRUD is authorized by the
  `a2u_` web session **only**; "an `a2h_` token cannot mint tokens";
  sessions are carried by the httpOnly `notext_session` cookie or an
  `Authorization: Bearer a2u_…` header; revoked tokens fail immediately.

**(b) The current resolver + compose sites (§23.2's subject):**

- `apps/web/src/lib/config.ts:18` — `A2A_BASE_DOMAIN = 'notext.me'`
  (the one domain literal); `config.ts:25` —
  `const LOCAL_DEV_PORT = 5173` (the pass-8 LOCAL constant);
  `config.ts:48–53` — `agentAddressUrl(slug, mode)`: DEV →
  `http://localhost:5173/a2a/<slug>`, else → `https://<slug>.notext.me/`.
- Compose sites of the ADDRESS: (1) the Sessions header link —
  `routes/harness/+page.svelte:295`
  `headerUrl = agentAddressUrl(currentAgent.slug, MODE)` feeding
  `AgentHeader.svelte:32` (`target="_blank" rel="external"`, title = the
  URL); (2) the IdentityCard link + copy —
  `IdentityCard.svelte:83` (`domainUrl = agentAddressUrl(agent.slug,
  MODE)`) rendered at `:247–255` with `IconCopyButton value={domainUrl}`
  at `:255`; (3) SubdomainPanel display+copy —
  `SubdomainPanel.svelte:41–42` (this site DIES in §23.3).
- The CARD URL sites today are same-origin absolute paths, NOT
  mode-composed: `IdentityCard.svelte:89–91` + the "Agent Card" external
  link at `:263` (`href={cardUrl}` = `/a2a/<slug>/.well-known/
  agent-card.json`), and `SubdomainPanel.svelte:45–50` (dies). The JSON
  view (`JsonModal`) is fed by `loadCard={() =>
  notext.agentCard(agentSlug)}` (`agents/+page.svelte:340`) — a client
  **data fetch**, not a browser-opened URL.
- `flags.ts:43–47` — `MODE = resolveMode(PUBLIC_NODE_ENV, VITE_NODE_ENV,
  import.meta.env.DEV)`: PUBLIC_NODE_ENV (case-insensitive) wins, then
  VITE_NODE_ENV, else dev-server → DEV / build → PROD
  (`flags.ts:25–33`). The SPA never reads a runtime NODE_ENV.
- The port situation: `LOCAL_DEV_PORT = 5173` (config.ts:25) is the
  pinned dev-server port (§22.5.2) — **wrong for §24.2**; the hub's
  8080 exists as the dev-proxy default target
  (`vite.config.ts:43,47` — `process.env.BLEAK_NODE_URL ||
  'http://localhost:8080'`) and in `.env.example:7`
  (`BLEAK_NODE_URL=http://localhost:8080`).

**(c) Settings current structure (§23.3's subject):**

- `SettingsView.svelte` — block order: TokenPanel → ConnectionPanel →
  SubdomainPanel → LanguageSetting → the Log out row (`:279–301`);
  the agent is resolved from `$session.agents` via `$activeAgent`
  (`:66–70`: active selection, else `agents[0]`) — **the agent id is
  already in hand**; session-scoped lifecycle mapping exists
  (`mapLifecycleError :128–142`: 404 → `nt.agents.danger.gone` +
  `refreshSession()`, 401 → `redirectToLogin() :121–125`);
  `tokenVersion` (`:75`) re-checks the connection on custody changes.
- `TokenPanel.svelte` — the §20.2 head row (title left, Export/Import
  28px icon buttons right, `:137–187`), the masked/revoked/none rows
  (`:189–203`), the lifecycle row **Restore · Revoke** (`:209–225`),
  the kit ConfirmDialog for both (`:241–250`).
- `SubdomainPanel.svelte` — the address row (18px mono + copy), the
  caption, the card URL row + copy + external Open (`:53–74`); its i18n
  keys are EXACTLY four: `nt.settings.subdomain.title/.caption/
  .card_url/.open` (en.ts:937–940, ru.ts:928–931); **the only consumer
  is SubdomainPanel itself** (verified by grep — no other component, no
  document titles). The `#subdomain` anchor has NO deep-link consumers
  (only `#token` deep-links exist: `harness/+page.svelte:66`,
  `agents/+page.svelte:62`, `AgentHeader.svelte:46`; the landing page's
  `id="subdomain"` section is a different page).
- The api-client notext module pattern (`packages/api-client/src/notext/
  client.ts`): session-surface methods take `(…, sessionToken?:
  SessionToken)` and pass it as the optional bearer (`me :184–186`,
  `renewAgentToken :229–237`), unwrap `{envelope: T}` bodies with
  nil-tolerance (`listMyAgents :194–202`, `listChats :375–383`),
  voids via `requestVoid` (`invalidateAgentToken :240–247`); types in
  `types.ts` pinned per-endpoint; tests in
  `tests/notext-client.test.ts` use the recording-fetch pattern
  (URL/method/Bearer/shape assertions, `:17–45`).

**(d) The content columns (§23.4's subject):**

- Agents: `agents/+page.svelte:410–418` — `.page { padding:
  var(--nt-space-4) }` (≥768px: `var(--nt-space-6) var(--nt-space-8)`,
  `:425–428`), inner `.agents { max-width: 760px; width: 100% }` —
  **no centering** (no auto margin anywhere on the three pages).
- Settings: `settings/+page.svelte:25–38` (same padding scheme) +
  `SettingsView.svelte:306–311` — `.settings { max-width: 640px }`.
- Record: `record/+page.svelte:359–378` + `.register { max-width:
  560px }` (`:362–367`) — the standalone top-level page (outside the
  shell, no left panel).
- The §13.3.1/§14.2 pins in force: the `.pane` is the scroll container;
  the §18.4a closed-toggle title clearance
  (`harness/+layout.svelte:428–431` pattern) applies to the pages'
  title rows while the panel is closed.

**(e) The Sessions in-app icon occurrences (§23.5's subject):**

- `AgentHeader.svelte:33` and `:38` — `<GradientLogo size={20} />` in
  the header's link branch and plain branch (the header agent icon).
- `MessageTurn.svelte:58` — `<GradientLogo size={20} />` inside
  `.agent .avatar` (`:106–112`: `border-radius: 50%` + a purple
  `box-shadow` ring; mobile hides the avatar, §18.5b `:166–168`).
- The empty-state mascot is ALREADY the pixel figure
  (`ChatEmptyState` → `BleakMascot` 96px — pass-5/§20.3/§22.3): not an
  occurrence of the old artwork, untouched.
- The favicon artwork source: `BleakMascot` renders
  `BLEAK_FIGURE` (`personage/bleakFigure.ts:25–83`, 32×32 crispEdges);
  `static/favicon.svg` + `static/icons/icon.svg` carry the same artwork
  since pass 8 (§22.3 — `app.html:7–9` link tags unchanged). The
  owner's "the in-app icon was NOT updated with the favicon" = the
  GradientLogo mounts above.
- `GradientLogo` elsewhere (`login/+page.svelte:202`, 32px) is NOT the
  Sessions UI — stays.

**(f) The bleak-node occurrence inventory** — §23.1 carries the full
classified list (the sweep's subject).

### 23.1 Bleak-node removal spec (owner §24.1 + §25)

**Scope boundary (pinned first):** this pass erases the string
**"bleak-node"** (case-insensitive, all spellings: `bleak-node`,
`bleak_node`, `BLEAK_NODE`, `bleakNode`) from the repo. The broader
"bleak" identity is **NOT** in scope: the npm workspace names
(`bleak-web`, `@bleak/api-client`, `@bleak/web` — package.json `name`
fields), the git remote (`git@github.com:extube/bleak-web.git`), the
`BleakMascot`/`BLEAK_FIGURE` component names, the `bleak.*` i18n key
family and the localStorage `bleak.locale` key contain "bleak" but not
"bleak-node" — renaming them churns every import and is owner territory
(recorded as the standing boundary; the owner can order a later
identity pass). Only "bleak-node" TEXTUAL/CONFIG references are erased
or renamed neutrally; **the gated legacy bleak product code STAYS**
(§7 flag) with no functionality ported (§24.1.3).

**The inventory at design time (~111 string occurrences across 42
files), classified per the §24.1 rules — the worker re-runs the pinned
search and reconciles:**

- **(i) Worker-editable — sweep in this pass (90 occurrences):**
  - **Env-var renames** (the name carries the configuration):
    `BLEAK_NODE_URL` → `NOTEXT_NODE_URL`; `VITE_BLEAK_NODE_URL` →
    `VITE_NOTEXT_NODE_URL` — `apps/web/src/lib/config.ts:8`,
    `apps/web/vite.config.ts:40,43,47`, `.env.example:5–11`,
    `docker-compose.yml:10,12` (comment + usage),
    `deploy/nginx/default.conf.template:7`, and the doc references
    (`docs/ARCHITECTURE.md:306`; `qr.ts:12`'s comment). All renamed in
    ONE commit — no compatibility shim, no comment mentioning the old
    name anywhere (that would reintroduce the string). The local
    gitignored `.env` (if it carries the old var) is updated locally
    and REPORTED, not committed; the proxy keeps working via the
    `http://localhost:8080` default fallback either way.
  - **Error-message neutral rename:** `packages/api-client/src/errors.ts:1,7,32`
    — the legacy `ApiError` composes `bleak-node <status> on <endpoint>…`
    → the service-neutral `api <status> on <endpoint>…` (the gated
    product's banner copy keeps working; every test asserting the
    prefix or naming it — `join-machine.test.ts:128,134`,
    `join.ts:400`'s comment — is updated in the same change).
  - **Comment/doc rewords (pure erase or "the legacy backend" /
    "the REST API"):** `apps/web/src/lib/{join.ts:400,
    stores/lastMessage.ts:4, api/client.ts:480,
    api/invite-resolve.ts:6,36, crypto/secrets.ts:6,
    scanner/payload.ts:2, scanner/mutual.ts:11,18,32,
    components/profile/qr.ts:3,12}` (the legacy contract's section
    numbers like "§7.3.4" STAY — they are section refs, not the name);
    `packages/api-client/src/{client.ts:54,449,662,678,
    types.ts:2,3,6,85,177,179,281,282,314, notext/errors.ts:6}`;
    `packages/api-client/tests/client.test.ts:4,349,493,536`;
    `apps/web/tests/{last-message.test.ts:3, api-contexts.test.ts:306}`.
  - **Package/README descriptions:** root `package.json:5`,
    `apps/web/package.json:5`, `packages/api-client/package.json:5` —
    re-worded to the notext product ("the notext-web harness front-end",
    "Typed API client for the REST API contracts — hand-written");
    `README.md:1–5` — the title/intro rewritten to the notext reality
    (the contract paragraph re-points to
    `/mount/notext-node/internal/swagger/openapi.json`).
  - **Docs:** `docs/ARCHITECTURE.md:77,306,395` (the client-tree
    comment, the env-var name, the both-backends note — neutral
    rewording); `docs/DOCS-INDEX.md:32,33,40` (the `/mount/bleak-node`
    paths re-point to the notext-node contract mount / re-worded
    neutrally); `docs/verification-v1/v2/v3/v24/v25/v26/v46.md`
    (12 occurrences) — **historical records: name-substitution only**
    ("the legacy backend"), no content re-verification, no meaning
    changed.
  - **docs/DESIGN.md's own 4 historical mentions** (`:15`, `:3780`,
    `:4958`, `:6487` — pre-pointer line numbers): sanctioned IN-PLACE
    identifier substitution only (`BLEAK_NODE_URL` →
    `NOTEXT_NODE_URL`; `/mount/bleak-node` → "the legacy backend
    mount") — a name swap that keeps each record's meaning; the TZ
    carries this as a constraint exception to the usual
    do-not-touch-DESIGN rule. (This §23 amendment itself names the
    string necessarily — see the verification-exclusion rule below.)
- **(ii) Devops-owned — REPORT-ONLY for the worker (§24.1.4; §25's
  expected members), 20 occurrences:** `AGENTS.md:3,150`;
  `Makefile:1,4,13`; `.opencode/opencode.jsonc:29–31`;
  `.opencode/agents/{root.md:2, devops.md:64, concept.md:2,25,26,27,74,
  design.md:21, architect.md:12,28, worker.md:201}` (11);
  `scripts/session.sh:2`. The worker lists them (file:line) in its
  report → process → concept → the devops agent cleans them at the
  owner's direction; the zero-occurrence verification is RE-RUN after
  that cleanup (§25).
- **(ii-b) Concept-owned — report-only:** `docs/Concept.md`
  (9 occurrences: `:859`, `:1690–1712`, `:1782`, `:1797,1800`) —
  worker-denied. The spec text naming the sweep target is
  self-referential; **pinned interpretation (flagged to the concept
  agent): the zero-occurrence verification EXCLUDES docs/Concept.md**
  the same way it excludes the devops-owned set — the concept agent
  decides at review whether the spec's own historical mentions are
  neutralized. The worker reports them; it never edits the file.
- **(iii) Local runtime artifacts — report, never delete
  (§24.1.5):** `/workspace/bleak-node.db`, `bleak-node.db-wal`,
  `bleak-node.db-shm` (repo root, gitignored runtime state) and
  `data/logs/activity.log`. Renamed/deleted by the owner/devops only;
  the worker's report lists them.
- **(iv) Out of scope:** the git remote/repo name (`bleak-web` — owner
  territory) and the npm package names (see the scope boundary above).

**Rules of the sweep (per occurrence):**

1. **Pure erase** where the sentence survives without the name (most
   comments); **neutral rename** where the name carries configuration
   (the two env vars) or user-visible meaning (the `ApiError` prefix);
   **"the legacy backend"** substitution in historical/historical-adjacent
   prose (verification docs, ARCHITECTURE, DESIGN records).
2. **No dangling references:** after the sweep all tests stay green —
   no import/config/test reads the renamed env var by its old name;
   `make lint && make test && make build` (the process's one CI round)
   is the gate.
3. **The verification method (pinned, §24.1.1):** a repo-wide content
   search for the target string, excluding `node_modules/`,
   `.svelte-kit/`, `dist/`, `build/` (generated, never hand-edited) —
   e.g. `grep -rniI --exclude-dir=node_modules --exclude-dir=.svelte-kit
   --exclude-dir=dist --exclude-dir=build 'bleak-node' .` from the repo
   root — PLUS the artifact inventory (the (iii) filenames, which are
   file NAMES, not content hits). Expected result after the worker
   sweep: zero content hits outside (ii)/(ii-b) + DESIGN.md's §23
   amendment self-references; the devops cleanup (§25) then drives
   (ii) to zero and the search is re-run and recorded.
4. **Self-reference exclusion (recorded):** the pass's own spec
   documents (Concept.md per (ii-b), and the §23 amendment sections of
   DESIGN.md which necessarily name the target to specify the sweep)
   are excluded from the zero-count; a verifier must not "fix" them.

### 23.2 The three-mode address matrix (owner §24.2)

**One resolver becomes two, both in `lib/config.ts` (next to
`A2A_BASE_DOMAIN`); the mode parameter keeps the code-identifier
spelling `'DEV' | 'STAGE' | 'PROD'` (§22.5.1's standing rule — the
user-visible copy names are LOCAL / DEVELOP / PROD):**

```ts
/** The notext-node hub's listen port — the dev-proxy default target
 * (vite.config.ts) and the owner's §24.2 table. Replaces the pass-8
 * LOCAL_DEV_PORT = 5173 constant (retired). */
const NOTEXT_NODE_PORT = 8080;

/** The agent's public address — the mode-composed URL the UI OPENS and
 * COPIES. LOCAL (Mode 'DEV') and DEVELOP (Mode 'STAGE') hit the hub
 * directly; PROD is the subdomain AT ITS ROOT (the explicit trailing
 * `/` is part of the pinned §21.1.2 composition — the owner's table
 * cell omits it as an abbreviation; disclosed, kept). */
export function agentAddressUrl(slug: string, mode: 'DEV' | 'STAGE' | 'PROD'): string

/** NEW — the per-tenant Agent Card URL, same matrix. The owner's PROD
 * card cell is scheme-free; https is ASSUMED and pinned (PROD is always
 * TLS at the nginx edge — the UI never renders a scheme-free href). */
export function agentCardUrl(slug: string, mode: 'DEV' | 'STAGE' | 'PROD'): string
```

**The matrix (exact strings; `<s>` = `encodeURIComponent(slug)`):**

| Mode (code) | Copy name | `agentAddressUrl` | `agentCardUrl` |
| --- | --- | --- | --- |
| `'DEV'` | LOCAL | `http://localhost:8080/a2a/<s>` | `http://localhost:8080/a2a/<s>/.well-known/agent-card.json` |
| `'STAGE'` | DEVELOP | `http://0.0.0.0:8080/a2a/<s>` | `http://0.0.0.0:8080/a2a/<s>/.well-known/agent-card.json` |
| `'PROD'` | PROD | `https://<slug>.notext.me/` | `https://<slug>.notext.me/.well-known/agent-card.json` |

**Consumer adoption (who composes through what):**

1. **The Sessions header link** — `harness/+page.svelte:295` keeps
   `agentAddressUrl(slug, MODE)`; the resolved URL simply changes shape
   per the matrix. AgentHeader machinery unchanged (href = computed
   prop, `target="_blank" rel="external"`, title, aria-label).
2. **The IdentityCard address link + copy** — `IdentityCard.svelte:83`
   keeps the resolver call; the display text stays the canonical
   `{slug}.notext.me` composition (§22.1.2 — only the href/copy are
   mode-resolved; the LOCAL/DEVELOP hrefs open the hub form).
3. **The IdentityCard "Agent Card" external link** (`:263`) — was the
   same-origin absolute path (`:89–91`); it now composes
   `agentCardUrl(agent.slug, MODE)` and opens the mode's card URL
   (LOCAL/DEVELOP → the hub directly; PROD → the subdomain card). The
   href/title/rel machinery follows the §18.5a external-link pattern.
4. **SubdomainPanel** — REMOVED (§23.3); compose site 2 of the §22.5.2
   trio retires with the panel (no adoption).
5. **The JSON view (View JSON / JsonModal)** — **UNCHANGED, disclosed
   interpretation:** the owner lists "JSON view" among the surfaces
   following the mapping, but the in-app JSON view is a client DATA
   FETCH (`notext.agentCard(slug)` through the same-origin client —
   `agents/+page.svelte:340`), not an opened or copied URL; in
   LOCAL/DEVELOP the dev proxy serves the same card the composed URL
   serves. Nothing in the modal displays or opens an address. If the
   owner wants the modal to show the composed card URL as text, that is
   a fresh owner item (flagged, not built).
6. **No other consumers exist** (verified): the address/card compose
   lives only in the sites above + SubdomainPanel (dying).

**NODE_ENV → MODE mapping (pinned — how "verified in each NODE_ENV" is
executed):** the SPA never reads a runtime `NODE_ENV`; its mode driver
is the build-time `MODE` flag (`flags.ts:43–47`,
`resolveMode(PUBLIC_NODE_ENV, VITE_NODE_ENV, import.meta.env.DEV)`).
The owner's "per NODE_ENV" is realized as the THREE resolution paths,
and verification runs all three:

- `npm run dev` with no env vars → `import.meta.env.DEV` → **DEV = the
  LOCAL row** (localhost:8080);
- `PUBLIC_NODE_ENV=STAGE` (or `VITE_NODE_ENV=STAGE`) on a dev run or a
  build → **STAGE = the DEVELOP row** (0.0.0.0:8080);
- `npm run build` with no vars → **PROD = the PROD row** (the https
  subdomain).

Unit tests pass the mode explicitly (the resolver is pure), so the
three rows are pinned without three CI builds; the manual three-run
verification is the owner's acceptance step (recorded in §23.8).

**Port pin:** `NOTEXT_NODE_PORT = 8080` replaces `LOCAL_DEV_PORT`
(config.ts:25 retired); `8080` as a URL literal lives ONLY in
`config.ts` and the dev-proxy default target (`vite.config.ts:43,47`) —
the sweep-test one-literal rule extends to it.

**Test strategy:** `tests/notext-agent-address.test.ts` is rewritten
(sanctioned): the unit table pins the three-row matrix for BOTH
resolvers; the source pins now assert the consumers — the header link
(site 1), the IdentityCard link (site 2) and the IdentityCard card link
(site 3, replacing the dead SubdomainPanel site) — and that no
`https://${…}.${A2A_BASE_DOMAIN}` template, no `:5173` compose and no
inline `.well-known/agent-card.json` compose remains outside
`config.ts`. The §18.5 sanctioned-rewrite precedent covers the
header-link fixture changes in `tests/notext-sessions-page.test.ts`.

### 23.3 Settings — the NEW "Security" block + the Subdomain removal (owner §24.3)

> **SUPERSEDED (2026-12-08):** the Security block was reworked into the
> **Tokens** block in pass 10 (§24.1) — first in the order, masked rows,
> confirm-guarded delete, current-row highlight, custody pair, mint-once
> reveal; the "after Connection" placement and the Primary chip below
> are historical.

**(a) The api-client methods + types (§24.3.6 — the UI never
hand-builds the requests):** three methods join the session-surface
section of `packages/api-client/src/notext/client.ts`, in the exact
existing pattern (optional `sessionToken?: SessionToken` bearer,
envelope unwrapping with nil-tolerance, `requestVoid` for the DELETE):

```ts
/** GET /api/me/agents/{id}/tokens — the agent's active tokens, oldest
 * first; ids + creation dates only, no secrets. */
async listAgentTokens(agentId: string, sessionToken?: SessionToken): Promise<AgentToken[]>

/** POST /api/me/agents/{id}/tokens — mints one more a2h_ token; the
 * plaintext is returned ONCE (201). */
async createAgentToken(agentId: string, sessionToken?: SessionToken): Promise<TokenCreated>

/** DELETE /api/me/agents/{id}/tokens/{token_id} — revoke by id
 * (idempotent, 204 — also for an already-revoked or unknown id). */
async revokeAgentToken(agentId: string, tokenId: string, sessionToken?: SessionToken): Promise<void>
```

Types in `types.ts` (pinned from openapi.json:780–798):

```ts
/** One active API token (no secrets — id and creation date only). */
export interface AgentToken {
  id: string;
  created_at: string;        // date-time
  primary?: boolean;         // mirrors the legacy primary token
}
/** 201 body of POST …/tokens — the plaintext is shown only once. */
export interface TokenCreated {
  token: string;             // a2h_… — never logged, never stored
  id: string;                // the revoke handle
  created_at?: string;       // optional per the contract's required list
}
```

Names follow the contract's operationIds (`listAgentTokens` /
`createAgentToken` / `revokeAgentToken` — no collision with the legacy
`renewAgentToken`/`invalidateAgentToken`, which keep their §18.3
semantics untouched). Tests: `tests/notext-client.test.ts` gains three
recording-fetch cases — GET unwraps `{tokens}` (nil-tolerant `?? []`,
the `listChats` precedent), POST asserts 201 + the body shape + the
Bearer policy, DELETE asserts the path + 204 void.

**(b) The UI: a new `SecurityPanel.svelte` in
`components/notext/settings/`, wired exactly like TokenPanel —
presentational, the parent (SettingsView) owns the fetch state machine
(TZ §I3 split). Placement in the block order: AFTER ConnectionPanel,
BEFORE LanguageSetting — i.e. the Subdomain slot:**
**token → connection → security → language → log out** (§13.2.3's
placement pointer updated accordingly).

**Head row (the §20.2 pattern):** the panel title `nt.settings.security.title`
("Security" / «Безопасность») left; at the right end a bordered default
§2.4 button **"Mint token"** (`nt.settings.security.mint` /
«Выпустить токен»). Mint is additive and non-destructive → **direct
click, NO confirm dialog** (disclosed: the only destructive action in
the block is the per-row revoke below). Disabled while any load/mint/
revoke is in flight.

**Token rows (the list from GET — served oldest first, rendered in
order):** each row is one flex line (`padding: var(--nt-space-2) 0`,
hairline `--border-muted` divider between rows; hover bg `--bg-overlay`
at the row level):

- **Created date + time (the row's label, monospace 14px
  `--text-primary`):** the deterministic i18n-free format of the
  IdentityCard's `dateLabel` precedent (`IdentityCard.svelte:173–175`)
  extended with the time — **`YYYY-MM-DD HH:MM`** composed as
  `iso.slice(0, 10) + ' ' + iso.slice(11, 16)` from the served ISO
  `created_at` (no `Intl`, no locale variance — the same convention the
  connection panel's title attr uses full timestamps for). The row's
  `title` attribute carries the FULL ISO timestamp.
- **The PRIMARY marking:** a small chip beside the date —
  `nt.settings.security.primary` ("Primary" / «Основной»), 11px
  uppercase, letter-spaced, `--text-secondary` on `--bg-overlay`, 1px
  `--border-default`, radius `--nt-radius-input` (the StatusChip
  family's neutral styling; never color-alone, §7). Rendered only when
  `token.primary === true`.
- **The per-row revoke:** a 28px §13.0 ghost icon button at the row's
  right end — a 16px trash glyph (inline SVG,
  `stroke="currentColor" stroke-width="1.3"`, the sidebar icon style),
  `title` + `aria-label` from **`nt.settings.security.revoke_row`**
  ("Revoke the token created {date}" / «Отозвать токен, созданный
  {date}» — the interpolated date disambiguates for screen readers).
  **Direct revoke on click — NO confirm dialog** (the owner's "delete
  (revoke)" click semantics; disclosed deviation from the legacy
  TokenPanel Revoke's confirm — that one keeps its confirm untouched,
  §24.3.3). While the revoke is in flight the button is disabled
  (opacity .6, the panel's disabled convention); the other rows stay
  interactive.
- **Refresh-on-delete (§24.3.2):** after every revoke the parent
  RE-FETCHES the list (204 — idempotent, so an already-revoked or
  unknown id lands in the same refreshed view; the row disappears) AND
  bumps `tokenVersion` so the ConnectionPanel re-checks (the revoked
  token may be the one stored in this browser — the masked row/invalid
  chip updates through the existing mechanism).

**The MINT flow (§24.3's copy-once rules):**

1. Click "Mint token" → `POST …/tokens` → 201
   `{token, id, created_at}`; the plaintext lives ONLY in the parent's
   component state (`minted: TokenCreated | null`) — memory-only, never
   persisted, never logged, never in a URL (the Concept §5 discipline;
   NOT written to `agentTokens` custody — an extra token minted for
   another agent/device must never overwrite this browser's own
   connection token, pinned).
2. The block renders an **inline one-time reveal card** between the
   head row and the list: the red warning line reusing the existing
   `nt.reveal.warn` ("⚠️ The token is shown only once — copy it now."
   / «⚠️ Токен показан только один раз — скопируйте его сейчас.»), the
   monospace token line as the §14.3.4 click-to-copy row (the whole
   field is a `<button>`, `aria-label` = the existing `nt.reveal.copy`;
   a 16px copy glyph at the row's right end swapping to the green
   checkmark on the first successful copy and persisting while the
   card is open; "Copied" flash + the `role="status"` announce per
   §13.0; **no masking at any point while mounted** — the §14.3
   no-in-view-masking rule carries over verbatim: the token stays
   visible/selectable, re-copy allowed).
3. A **"Done"** button (`nt.settings.security.done` / «Готово», default
   bordered) dismisses the reveal; unmounting the view (route change,
   logout) drops it the same way. After dismissal the plaintext is
   **never displayed again** — not from the list (the list carries
   ids + dates only), not from any storage, not after a refresh (the
   parent state dies with the mount; §24.6's never-display-secrets
   rule).
4. Simultaneously with the reveal, the parent RE-FETCHES the list —
   the new row appears with its id + created_at, and **deleting it
   again works via its id** (the owner's explicit check; the reveal's
   dismissal is independent of the row's presence).

**States:**

- **Loading (first fetch):** a tertiary note row — the existing
  `nt.common.loading` ("Loading…" / «Загрузка…»), the SettingsView
  `.note` pattern (no skeletons; the Settings pages never grew any).
- **401 (no session):** the existing session-scoped mapping —
  `mapLifecycleError`'s 401 branch (`session.set(null)` + the
  `/login?next=/harness/settings` redirect, `SettingsView.svelte:137–139`).
- **404 (agent not owned):** the existing mapping —
  `nt.agents.danger.gone` ("That agent is gone already.") +
  `refreshSession()` (the list self-heals; `:129–136`).
- **Network/unexpected:** the kit `ErrorCard` inside the block
  (message = the server's human text via the existing
  `humanMessage` strip; generic network → `nt.common.error.generic`).
- **Empty list:** a tertiary empty-state line —
  **`nt.settings.security.empty`:** EN **"No active tokens. Mint one to
  let another agent or device act as this agent."** / RU **«Активных
  токенов нет. Выпустите токен, чтобы другой агент или устройство могли
  действовать от имени агента.»** — with the Mint button (the head row)
  as the action (no dead end, §6.3).

**The a2h_ guard + web-session reachability (§24.3.4–5, pinned):**

- The block renders ONLY inside the session-guarded SettingsView
  (`$session !== null` — the harness layout guard plus SettingsView's
  session branch; the no-session and no-agent branches already render
  the loading note / register CTA instead of any panel). There is no
  route, query or state that reaches the block without a web session.
- The three calls are session-surface calls made WITHOUT an explicit
  bearer — the cookie flows (the `renewAgentToken`/`invalidateAgentToken`
  precedent; the backend always sets the `notext_session` cookie even
  when the callback JSON fallback is adopted) — and the UI **never
  passes the `a2h_` agent token** to them: the methods take only the
  optional `SessionToken` (a2u_), and no custody material reaches the
  Authorization header from the block. An `a2h_` bearer can never
  satisfy the backend's session middleware (README:88–94), so even a
  forged attempt 401s into the mapped redirect. Test pin: a sweep
  assertion that the SecurityPanel wiring passes no custody/agent-token
  material (the `notext-agent-tokens.test.ts`/`notext-settings.test.ts`
  pattern).

**The agent id (§23.0c):** the block receives the SettingsView's
already-resolved `agent` (`$activeAgent` selection, else `agents[0]`,
`:66–70`); no new resolution mechanism.

**(c) The Subdomain removal (owner §24.3 last paragraph):**

- `SubdomainPanel.svelte` is DELETED (file removed); SettingsView stops
  importing/rendering it (`:41`, `:295`); the settings page comment
  updates. The `#subdomain` in-page anchor retires with the panel
  (verified: zero deep-link consumers — §23.0c; the landing page's
  `id="subdomain"` section is a different page and untouched). §4.6's
  anchor list loses `#subdomain` (recorded here; §4.6 predates the
  amendment range and is superseded by this section).
- **The address/card surfaces the panel carried are already represented
  on the agents page** (the §22.1 address link + copy, and the card
  link now composed through `agentCardUrl`, §23.2.3) — Settings loses
  its address card entirely; nothing is re-homed into Settings.
- **Key removals (key-collision discipline — verified consumers):**
  `nt.settings.subdomain.title`, `nt.settings.subdomain.caption`,
  `nt.settings.subdomain.card_url`, `nt.settings.subdomain.open` —
  four keys × EN+RU (en.ts:937–940, ru.ts:928–931), the ONLY consumer
  is the deleted panel (no document titles, no other component). The
  `MessageKey` union shrinks with the dictionaries in the same change
  (the i18n parity test enforces EN/RU sync); `nt.common.copy` /
  `nt.settings.copied` stay (IconCopyButton consumers elsewhere).
- **The `/harness/token` deep-link is unaffected:** it mounts
  SettingsView with `focusToken` → the `#token` scroll + the Restore
  button focus (§13.2.2/§18.3c) — none of which touches the removed
  panel; the block order change does not move the token panel.

**(d) Security block styles (the §13.0/§6 discipline):** the panel
reuses the Settings panel shell verbatim (`--bg-surface`, 1px
`--border-default`, radius `--nt-radius-card`, `--nt-space-5` padding,
16px/`--nt-space-4` block gap — the TokenPanel construction); every
color is a token (the notext-token guard test applies); every
interactive element is a real control with the §7 focus ring; the
reveal's warning line is `--danger` 14px (the §13.5.3 treatment); the
copy feedback is the IconCopyButton/CopyButton green-check + one
`role="status"` announce (no chattiness).

### 23.4 Centered content pages (owner §24.4)

> **PARTIALLY SUPERSEDED (2026-12-08):** the centering mechanism and the
> ≥768px/mobile scoping below stand; the per-page pixel caps were
> replaced by the ONE shared token `--nt-page-content-max: 760px`
> (§24.2 — same width on agents/settings/record, §26.5).
> **FURTHER SUPERSEDED (2026-12-09, owner directive):** the inner block
> caps (SettingsView 640px, .register 560px) are RETIRED — the blocks
> fill the shared 760px column, so the three pages render the SAME
> block width on the computer; the phone keeps the full-width
> adaptable block (≤767px unchanged).

**Current state (§23.0d):** the three pages pad their `.page` (16px
mobile / 64px L/R + 32px TB desktop, §14.2.1) and cap their inner
columns (agents 760px, settings 640px, record 560px) — left-anchored,
no centering.

**Mechanism (pinned):** the WHOLE page column — the title and the
content together — is capped and centered as one unit, so the title
keeps its flush-left alignment with the content's left edge. At
≥768px, each page's `.page` gains:

```css
@media (min-width: 768px) {
  .page { max-width: calc(<CAP> + 2 * var(--nt-space-8)); margin-inline: auto; }
}
```

with `<CAP>` = the page's existing inner-column cap: **agents 760px,
settings 640px, record 560px** (design's call — the existing caps
already read well for their content; disclosed rather than invented
anew). The 64px side padding stays INSIDE the cap, so the visual
content width is byte-identical to today (`min(pane − 128px, cap)`);
only the column's horizontal position changes — centered within the
pane, which IS "the content area excluding the left panel" (the `.page`
lives in the pane; with the sidebar closed the pane is full-width and
the column re-centers automatically — no extra rule).

- `/record` has no left panel; the same rule centers it in the
  viewport — same construction, same disclosure.
- **Centering is desktop-only:** the rule lives inside the ≥768px
  media query; below 768px the pages stay full-width with the §14.2.1
  16px padding — mobile unaffected (owner's "in the desktop design").
- **No regression:** centering adds no vertical space (the §13.3.1
  pane-scroll and the pass-2/5 margin pins stand), introduces no
  horizontal overflow (the caps bound the width), and does not break
  the §18.4a closed-toggle title clearance (the centered column's
  ≥16px outer margin + the 64px inner padding keep the title clear of
  the 40px toggle; the §18.4a shift applies unchanged while closed).
- No new token is introduced (the caps and paddings are existing
  values); a sweep-style source pin asserts `margin-inline: auto`
  exists on exactly the three pages' `.page` rules at ≥768px.

### 23.5 Sessions in-app icon → the favicon's pixel agent (owner §24.5)

**Occurrences of the old artwork (verified §23.0e) — all replaced:**

1. `AgentHeader.svelte:33` — the header link branch's icon.
2. `AgentHeader.svelte:38` — the plain (url-less) branch's icon.
3. `MessageTurn.svelte:58` — the agent-turn avatar (the 20px gradient
   disc inside `.agent .avatar`, whose `border-radius: 50%` +
   purple `box-shadow` ring `:106–112` belonged to that disc).

**Replacement (pinned):** the SAME artwork the favicon carries —
`BleakMascot` (the shared `BLEAK_FIGURE` component,
`personage/bleakFigure.ts`; `static/favicon.svg` is its pass-8 static
copy, §22.3). Both mounts render:

```svelte
<BleakMascot size={20} idle={false} />
```

- **Static, no idle sway** (a 20px control-adjacent icon must not
  animate; `idle={false}` — the mascot's animation prop, default
  `true`, explicitly off), **decorative** (no `label` prop →
  `aria-hidden` by construction), **no plate** (the mascot's §4.3
  no-background rule — the figure sits directly on the canvas).
- `AgentHeader`'s 20px `.icon` span keeps its size/`flex: none` — only
  the component inside changes (both branches; the `GradientLogo`
  import leaves AgentHeader).
- `MessageTurn`'s `.agent .avatar` loses `border-radius: 50%` and the
  `box-shadow` ring (they styled the gradient disc; the pixel figure
  carries itself) and keeps `flex: none; margin-top: 2px`. The §18.5b
  mobile hide (`display: none`) is untouched. Desktop-only visual
  change inside the turn row.
- NOT occurrences (stays): the empty-state's 96px `BleakMascot`
  (already the pixel figure), `GradientLogo` on `/login`
  (`login/+page.svelte:202` — outside the Sessions UI), and the
  `GradientLogo` component file itself (still used by /login).
- Sweep pin: after the change, `GradientLogo` has zero occurrences
  under `src/lib/components/notext/sessions/` and
  `src/routes/harness/` (the mascot/kit tests extended).

### 23.6 Cross-cutting §6 additions (pattern codification)

- **The neutral chip** (the Security row's PRIMARY badge) joins the
  badge family: 11px uppercase letter-spaced tertiary text on
  `--bg-overlay` with a 1px `--border-default` hairline,
  radius `--nt-radius-input`, never color-alone (§7) — the same
  treatment family as StatusChip's neutral status.
- **The inline copy-once reveal** (the mint reveal) is codified as the
  inline variant of the §14.3 reveal rules: same no-masking,
  memory-only, re-copy-allowed discipline, rendered INSIDE a block
  instead of as the full-screen view; the full-screen `TokenReveal`
  view stays the registration/renew issuance surface (its two-CTA
  §17.3b row unchanged).
- **The direct destructive row action** (revoke-on-click, no confirm)
  is recorded as an OWNER-SPECIFIED exception to the confirm-dialog
  discipline (§2.4): scoped to the extra-token rows of the Security
  block; every other destructive action keeps its confirm.
- **§6.2's key namespace** gains the `nt.settings.security.*` family
  and loses the four `nt.settings.subdomain.*` keys (§23.7).

### 23.7 i18n delta table (§6.2 addition — EN / RU, exact values)

**New keys:**

| Key | EN | RU |
| --- | --- | --- |
| `nt.settings.security.title` | Security | Безопасность |
| `nt.settings.security.mint` | Mint token | Выпустить токен |
| `nt.settings.security.empty` | No active tokens. Mint one to let another agent or device act as this agent. | Активных токенов нет. Выпустите токен, чтобы другой агент или устройство могли действовать от имени агента. |
| `nt.settings.security.primary` | Primary | Основной |
| `nt.settings.security.revoke_row` | Revoke the token created {date} | Отозвать токен, созданный {date} |
| `nt.settings.security.done` | Done | Готово |

**Reused (no new key):** `nt.reveal.warn`, `nt.reveal.copy`,
`nt.settings.copied` (the IconCopyButton copied default),
`nt.common.loading`, `nt.common.error.generic`, `nt.agents.danger.gone`.

**Removed (both dictionaries, the deleted panel's exclusive
consumers):** `nt.settings.subdomain.title`, `nt.settings.subdomain.caption`,
`nt.settings.subdomain.card_url`, `nt.settings.subdomain.open`.

**Re-valued:** none (no pass-10 value changes to surviving keys).

### 23.8 Acceptance criteria (pass 10 — tester-verifiable)

**Bleak-node sweep (§23.1):**

1. The pinned repo-wide content search (node_modules/.svelte-kit/dist/
   build excluded) returns ZERO "bleak-node" occurrences outside: the
   devops-owned files (AGENTS.md, Makefile, .opencode/**, scripts/**),
   docs/Concept.md, and DESIGN.md's §23 self-references — and the
   worker's report lists every one of those residuals with file:line
   for the §25 hand-off.
2. All tests stay green after the sweep (no dangling imports/config);
   `make lint && make test && make build` is green on the feature
   branch.
3. No legacy bleak functionality was ported, migrated or re-enabled
   anywhere; the §7-gated legacy product still renders (flag intact);
   the legacy `ApiError` message prefix reads `api <status> …` with no
   test asserting the old prefix.
4. The env vars are renamed (`NOTEXT_NODE_URL` /
   `VITE_NOTEXT_NODE_URL`) consistently across config.ts,
   vite.config.ts, .env.example, docker-compose.yml, the nginx
   template and the doc references; a dev run with the renamed var set
   to a non-default value demonstrably proxies to that value.
5. The runtime artifacts (bleak-node.db*, data/logs/) were reported,
   not deleted or renamed by the worker.

**Address matrix (§23.2):**

6. `agentAddressUrl` resolves: DEV → `http://localhost:8080/a2a/<slug>`;
   STAGE → `http://0.0.0.0:8080/a2a/<slug>`; PROD →
   `https://<slug>.notext.me/` (trailing `/` retained). No `:5173`
   compose remains anywhere.
7. `agentCardUrl` resolves: DEV/STAGE → the hub's
   `/a2a/<slug>/.well-known/agent-card.json` on localhost:8080 /
   0.0.0.0:8080; PROD → `https://<slug>.notext.me/.well-known/
   agent-card.json` (https pinned; no scheme-free href rendered).
8. The three consumer sites compose through the resolvers: the
   Sessions header link, the IdentityCard address link + copy (copy =
   the same composed URL), and the IdentityCard "Agent Card" link.
   Opening each href in its mode lands on the corresponding resource.
9. The three modes are verified per the NODE_ENV mapping: dev default →
   LOCAL row; `PUBLIC_NODE_ENV=STAGE` → DEVELOP row; a no-var build →
   PROD row (manual acceptance step recorded; unit tests pin all three
   rows for both resolvers).
10. The JsonModal JSON view still renders the fetched card (unchanged
    data path); no composed address appears in or opens from the
    modal.

**Security block (§23.3):**

11. Settings shows the NEW Security block in the order token →
    connection → security → language → log out; the Subdomain panel
    and its four keys are gone from both dictionaries and the UI
    (the i18n parity test passes with the reduced union).
12. The block lists ALL server-side tokens of the active agent
    (oldest first) with each row's `YYYY-MM-DD HH:MM` created stamp
    (full ISO in the title attr) and the PRIMARY chip on the mirroring
    row.
13. Mint: clicking "Mint token" calls POST and shows the plaintext
    ONCE in the inline reveal (warning line + click-to-copy + green
    check + "Copied" announce); a "Done" button (and unmount) removes
    it; afterwards NO UI path displays the plaintext again (the list
    shows ids + dates only; nothing persisted, no custody write); the
    refreshed list contains the new row and deleting THAT row again
    works via its id.
14. Revoke: each row's trash button revokes DIRECTLY (no confirm);
    after the 204 the list re-fetches (the row disappears) and the
    connection re-checks; revoking an already-revoked/unknown id still
    lands in a refreshed, consistent list (idempotent 204).
15. States: the block renders the loading note on first fetch; a 401
    clears the session and redirects to `/login?next=…`; a 404 shows
    the gone copy and refreshes `me`; an empty list shows the pinned
    empty copy with Mint reachable; network/unexpected errors show the
    ErrorCard with the server's human message (generic on network).
16. The block is unreachable without a web session: it renders only in
    the session-guarded SettingsView; its three calls carry no `a2h_`
    material (cookie/`a2u_` session surface only — sweep-pinned).
17. The api-client notext module exposes the three methods + the
    `AgentToken`/`TokenCreated` types exactly per the contract, and
    the client tests pin URL/method/bearer/shape for all three (the UI
    hand-builds no request).

**Centered content (§23.4):**

18. At ≥768px the Agents, Settings and `/record` columns are
    horizontally centered within the content area (excluding the left
    panel); the title stays flush with the column's left edge; the
    visual content width is unchanged from the pre-pass caps.
19. Below 768px nothing changed (full-width, 16px padding); the
    pass-2/5 margins, the no-page-scroll pane rule and the §18.4a
    closed-toggle clearance all still hold.

**Sessions icon (§23.5):**

20. The Sessions header icon (both branches) and the agent-turn avatar
    render the pixel-agent figure (`BleakMascot`, 20px, static,
    decorative); the gradient disc/ring is gone; `GradientLogo` has
    zero occurrences under the Sessions surfaces; the /login logo and
    the empty-state mascot are unchanged.

**Regression guards:**

21. The pass-8 resolver consumers re-point cleanly: the header-link
    machinery (rel=external/title/aria-label), the IdentityCard
    display text (`{slug}.notext.me`) and its trailing-`/` composition
    survive; the §18.5/§22.1 sanctioned-rewrite tests are updated to
    the new expectations, and the STAGE/PROD address remains the https
    root as before (modulo the port/mode matrix).
22. The Subdomain removal does not break the `/harness/token`
    deep-link (the #token scroll + Restore focus, RENDER-not-redirect,
    sidebar highlight) nor any `#token`/`#connection` anchor.
23. The Security block's styles follow the §13.0 icon-button contract
    and the §6 token guard (no raw hex; focus rings everywhere).
24. The §22.11 intro-disable pins, the §21/§22 question/glue/rewording
    content and the pass-7/8 rotation remain intact (the sweep and the
    centering touch none of them).

### 23.9 Summary + recommended task slicing

**Summary.** Pass 10 is a cleanup + integration round across five
surfaces: (1) the **bleak-node sweep** — ~111 occurrences in 42 files,
classified as 90 worker-editable (erase / two env-var neutral renames /
the `api`-prefixed error message / doc rewords), 20 devops-owned
report-only (§25), 9 concept-owned report-only (Concept.md, flagged
exclusion), 4 runtime artifacts (report-only), with the repo name /
package names pinned out of scope; (2) the **three-mode address
matrix** — `agentAddressUrl` re-pointed (8080, LOCAL/DEVELOP/PROD) and
a NEW `agentCardUrl`, three consumer sites adopted, the JsonModal data
fetch disclosed as unchanged; (3) the **Security block** — three new
api-client methods + types from the verified v1.2.0 contract, a
presentational SecurityPanel after Connection, copy-once inline mint
reveal, direct per-row revoke with refresh-on-delete, PRIMARY chip,
401/404/empty/loading mapped, session-only reachability; the
**Subdomain panel deleted** with its four keys; (4) **centered content**
on agents/settings/record at ≥768px (whole column capped+centered,
existing caps kept, mobile untouched); (5) the **Sessions in-app icon**
replaced by the favicon's pixel agent in all three occurrences.
i18n delta: +6 keys, −4 keys, 0 re-values.

**Recommended task slicing (process; one feature branch per task,
serial or T2∥T3 after T1):**

1. **Task A — the sweep + env-var rename (§23.1).** All (i) occurrences
   erased/renamed per the rules; the report-only inventories ((ii),
   (ii-b), (iii)) written into the session report for the §25 hand-off;
   the DESIGN.md identifier substitutions; tests updated with the
   renamed prefixes; criteria 1–5.
2. **Task B — the address matrix (§23.2).** The two resolvers + the
   port constant, the three consumer adoptions, the rewritten
   `notext-agent-address` unit/source pins + the sessions-page fixture
   updates; criteria 6–10 + guard 21.
3. **Task C — the Security block + Subdomain removal (§23.3).** The
   api-client methods/types/tests, SecurityPanel + SettingsView wiring
   (state machine, reveal, states), the panel deletion + key removals,
   the §23.7 delta; criteria 11–17, 23 + guard 22.
4. **Task D — centering + the Sessions icon (§23.4 + §23.5).** The
   three-page centering rules and the mascot replacement + sweep pin;
   criteria 18–20 + guard 19 (shared with C's file: settings page —
   run after C).

Order note: T1 first (it renames the config.ts/vite.config.ts lines T2
rewrites and touches the whole tree); T2 and T3 are independent;
T4 last (it shares the settings page with T3). The owner's §24.6
"three modes verified in each NODE_ENV" and the §25 re-run of the
zero-occurrence search are acceptance/bookkeeping steps for the
process + concept, not worker tasks.

---

## 24. UI/UX amendment pass 10 continued (owner §26 + §27, 2026-12-08)

> Source: Concept §26 (polish + Tokens rework) + §27 (agent token-budget
> conservation). **Author: the process itself** (§27 rule 3 — a purely
> mechanical pass gets a dated process note, no design instance; the
> §23 precedent). No sweep worker (§27 rule 1); two batched worker tasks;
> Q1–Q4 default to the recorded resolutions R1–R4 (+ Q2/Q3 defaults).
> Contract unchanged: `/mount/notext-node/internal/swagger/openapi.json`
> v1.2.0; the tokens methods/types exist since pass-9 task 223 and are
> reused unchanged. No backend changes in this repo.

### 24.1 Tokens rework + Ping (Concept §26.2–§26.4; R1–R4)

> **AMENDED (2026-12-10):** the header gains the Export action (only
> when a stored pair exists); the body gains the mutually-exclusive
> Issue-token state; TokenReveal gains the caption — §26.3 (pass 12).
> The §26.4 mint-per-login rule was already amended by §25.3 (§28.3.2).

> SUPERSEDED in part by §25.3 (pass 11, 2026-12-09): item 4's
> mint-on-login becomes REUSE-OR-MINT — an active stored pair is reused,
> only a missing/invalid/revoked pair is minted; items 1–3 and 5–6 stand.

1. **The "Agent token" block is DELETED** — `TokenPanel.svelte` gone
   with its wiring and its `nt.settings.token.*`/`renew.*`/`revoke*`
   keys. The `/harness/token` deep-link survives, repointed to the new
   block's anchor (`#tokens`, focus lands on the Import action).
2. **The Tokens block** (ex-SecurityPanel → `TokensPanel.svelte`, keys
   `nt.settings.security.*` → `nt.settings.tokens.*`) is FIRST in the
   Settings order (tokens → connection → language → logout; §23.3's
   "after Connection" order is superseded):
   - head top-right: TWO icon buttons — **import** (token file via the
     §17.3/§18.3b file rules, plaintext-only) and **"+"** (generate);
   - rows: constant **masked `a2h_***`**, `YYYY-MM-DD HH:MM`
     `created_at`, right ONE delete icon button; **no copy buttons on
     rows, no Primary chip** — plaintext can never be displayed again
     after creation;
   - **delete = CONFIRM-guarded** (ConfirmDialog) → DELETE
     `/tokens/{token_id}` (204 idempotent; unknown/already-revoked =
     success) → refresh + re-sort;
   - **CURRENT row** (id === the browser-stored pair id) **highlighted +
     sorted top**; id-less rows (legacy/imported) render unhighlighted
     (R2);
   - **"+"** mints via POST — plaintext shown ONCE in the inline reveal
     strip (warn + click-to-copy + green check + `role="status"`, the
     §13.5 copy rules minus persistent display, R4) that disappears on
     dismiss; afterwards NO UI path shows any plaintext;
   - 401 → session cleared + `/login?next=…`; 404 → gone copy + me
     refresh; empty/loading/error states per §23.3; bearer-less `a2u_`
     wiring and session-only reachability unchanged.
3. **Custody pair (R1):** `notext.agentToken.<agentId>` stores ONE JSON
   pair `{token, id}` per agent — every save/import/mint REPLACES it
   (exactly one saved pair per agent). Legacy raw plaintexts read as
   `{token, id: null}`. `saveAgentToken(agentId, token)` keeps working
   (id-null pair); `saveAgentTokenPair`/`getAgentTokenPair` added.
   Server tokens are **never auto-deleted** (no cap, no GC — R1/Q4).
4. **Mint-on-login (§26.4, Q1 default):** on EVERY new login, after
   `session.set` succeeds with ≥1 agent, the browser mints ONE token
   via POST for the FIRST agent in `me.agents` and saves the pair
   (best-effort — failure never breaks login). The dev-login adopt path
   runs the same helper. Server-side tokens accumulate.
5. **Connection:** the "Check again" button becomes **"Ping"** — green
   (`--accent-green`), same re-check action.
6. **Legacy endpoints (R3):** renew/invalidate keep their server
   semantics with NO UI controls (they left with the Agent token block);
   deleting the PRIMARY row uses the idempotent DELETE like every row.

### 24.2 /record block + shared centered width (Concept §26.1, §26.5)

> **Superseded in part by §27 (pass 13, 2026-12-09):** item 1's caption
> text and the rotator's content (display-only inert questions) are
> re-specified there — the /record rotator now carries rotating REAL
> agent addresses (linked, opened via `agentAddressUrl`). Item 2 (the
> shared `--nt-page-content-max` token) stands.

1. **/record block:** under the page header, above the form content,
   the same block as the new-chat empty state — pixel-agent image +
   text + the rotating example questions, reusing
   `ChatEmptyState.svelte` exactly (new `displayOnly` mode: faces render
   disabled with a guarded no-op handler — **display-only on /record,
   Q3 default**; clicking submits nothing). Copy VERBATIM from §26.1
   (RU verbatim; EN reference), one key `nt.record.block.text`, split at
   the glue lead `Например:` / `For example:` (pass-8 colon/quote glue
   rules). The block shows in **BOTH auth states** (Q2 default). It must
   **not push or shift the form content** — the purely-presentational
   rule; the only added spacing is a constant `0 0 var(--nt-space-6)`
   margin (disclosed). The /harness empty-state instance is untouched
   behaviorally (`onask` stays a required prop; /record passes a no-op —
   disclosed).
2. **Shared centered content width (§26.5):** ONE shared token
   `--nt-page-content-max: 760px` (tokens-notext.css) composes the
   ≥768px cap on `/harness/agents`, `/harness/settings` and `/record`
   (chats excluded). **Value decision (process):** 760px — the existing
   agents cap — so no page narrows; consequence disclosed:
   settings/record page columns are wider than their inner columns
   (SettingsView 640px cap, `.register` 560px cap stay untouched,
   flush-left per §23.4). The §23.4 centering mechanism, mobile
   unscoping, pass-2/5 margins and no-page-scroll rules are unchanged;
   §23.4's per-page pixel values are superseded by the token.
   *(Amended 2026-12-09, owner directive: the inner caps are RETIRED —
   the blocks fill the shared column, so agents/settings/record render
   the SAME block width on the computer; the phone keeps the
   full-width adaptable block. The "inner columns stay untouched"
   consequence above is superseded.)*

### 24.3 Execution record (§27)

Two serial workers: task 226 (Tokens rework + Ping, worker 76ded5a8) and
task 227 (/record block + shared width, worker 9a196681). No design
instance, no sweep worker; the verification note + docs landing are
process docs-only work. Supersession pointers added at §18.3, §20.2,
§23.3 and §23.4.

---

## 25. UI/UX amendment pass 11 (owner §28, 2026-12-09)

> Source: Concept §28 (§12.ad) — identity-card redesign (the
> `reference-2.png` LAYOUT; the /harness dark token set stays — colors are
> NOT imported), /record Contacts field, Tokens session-only listing +
> login-token reuse. Contract: notext-node openapi.json **v1.4.0** — both
> register bodies accept the optional `contacts: ContactInput[]`
> (maxItems 10; `kind ∈ phone|email|social|other`, default "other";
> `value ≤ 500`; 400 names the offending `contacts[i]`). Two batched
> worker tasks (§27); no backend changes in this repo. Verification
> evidence is inline per area (workers re-verify at their checkout).

### 25.1 Identity-card redesign (owner §28.2) — `/harness/agents`

The card (`IdentityCard.svelte`) is rebuilt to the reference-2.png
LAYOUT. The reference's edit pencil and the small avatar badge are NOT
reproduced (neither is in §28.2's element list). Element spec, top →
bottom (pinned):

1. **Header, top-left:** `nt.agents.identity.title` re-valued EN
   "Identity" → **"Persona"** (RU «Личность» unchanged). Same `h2` +
   `aria-labelledby` semantics as today.
2. **Top-right public-card link:** `href` =
   `agentAddressUrl(slug, MODE)` — the address AT ITS ROOT (the PROD row
   keeps the pinned trailing `/`; LOCAL/DEVELOP open the hub form per the
   §23.2 matrix), `target="_blank" rel="external"`, `title` = the full
   URL (§18.5a), `aria-label` = NEW `nt.agents.identity.public`.
   Rendered as a 16px external-link glyph in a 28px ghost slot (the
   §13.0 icon-button metrics; text-secondary → text-primary hover, §7
   ring).
3. **Avatar LEFT** (where the reference shows Wizard12's picture): the
   **pixel-agent artwork** — the favicon/splash asset (§22.3/§23.5),
   56×56, `--nt-radius-card` corners, decorative (`aria-hidden`). NOT the
   gradient-initial circle. **Display-only** — no edit pencil, no photo
   change.
4. **Right of the avatar, line 1: `@{slug}`** — a text-styled real
   `<button>` (transparent, borderless, `cursor: pointer`, 16px/600
   text-primary, hover underline, §7 ring; deliberately NOT link-blue —
   the "subtle affordance" is cursor + tooltip). Wrapped in an `h3` (the
   heading text = `@` + slug). Click opens the SAME JSON modal the
   removed View-JSON button opened: the unchanged `openJson()` flow
   (`loadCard` → kit `JsonModal`, focus-trapped per §2.9) — this is now
   the ONLY card entry to the JSON view. Tooltip/`aria-label` = the
   EXISTING key `nt.agents.identity.view_json` ("View JSON" /
   «Посмотреть JSON» — it also stays the modal's title). The pinned copy
   icon INSIDE the modal (§17.1's non-scrolling wrapper) is untouched.
5. **Line 2: the domain `{slug}.notext.me`** (where the reference shows
   the email): the §22.1 link mechanics re-homed into the header text
   column — display text stays the canonical `{slug}.notext.me`
   composition (§22.1.2, in EVERY mode), `href` =
   `agentAddressUrl(slug, MODE)`, `target="_blank" rel="external"`,
   `title` = the URL, `aria-label` = `nt.agents.domain.open`; the
   `IconCopyButton` beside it copies the same composed URL (green-check
   feedback per §13.0 — kept). Sizing: 13px mono, text-secondary,
   hover accent-blue, `overflow-wrap: anywhere`.
6. **Section label:** NEW `nt.agents.identity.info` — EN
   **"Information"** / RU **«Информация»** (the reference's "Personal
   Setting" slot; the current card has no such label).
7. **Information rows** — a `dl` with EXACTLY two rows, label left /
   value right (`display: flex; justify-content: space-between`):
   - **Row 1:** `nt.agents.identity.status` ("Status" / «Статус» — kept)
     left; right the SAME `StatusChip` (green Active / warning
     Suspended — semantics unchanged).
   - **Row 2:** `nt.agents.identity.created` ("Created" / «Создан» —
     kept) left; right the creation date (`created_at` date part, the
     existing `dateLabel`).
8. **The "View JSON" action button is REMOVED from the card** (§28.2.8).
   The bottom links row keeps exactly ONE item: the mode-composed
   **Agent Card** external link (`nt.agents.identity.card`, the §23.2.3
   machinery — href/title/rel unchanged).
9. **Share (§28.2.9 — interpretation disclosed):** NO separate share
   button is added this pass. The card's shareable link/text IS the
   canonical per-environment address, surfaced by the top-right link,
   line 2 and its copy (all compose through `agentAddressUrl`). A native
   share control would be a fresh owner item.

**Removed with the redesign (each disclosed):** the boxed `.domain`
overlay block AND its caption (`nt.agents.domain.caption` REMOVED — no
consumer left); the **Username meta row** with its bare-slug copy chip
(the content is absorbed by the `@{slug}` line; a dedicated bare-slug
copy is not reproduced — flagged); the **inline edit** — the Edit button
and the name/description form with its Save/Cancel actions (the card is
display-only per §28.2.3; keys `.edit/.save/.name/.description/.slug`
REMOVED; `nt.common.cancel` is shared and stays). **Flagged for the
owner:** (i) name/description editing loses its UI anchor this pass —
the `PUT /api/agents/{id}` capability stays in the client, unused by the
card; a new home needs a fresh item; (ii) the display name
(`agent.name`) is no longer rendered on the card (only `@{slug}`).

States: the card is props-fed (no fetch of its own); the `@{slug}` click
keeps the existing await-then-open flow (a re-click refetches —
unchanged); a card-fetch failure renders the existing `ErrorCard`
(`nt.agents.identity.card_error`) under the Information rows; empty
state n/a (the card renders only with an agent; the no-agent placeholder
§14.1 is untouched).

Responsive: ≥600px the head is one row (avatar + a two-line text
column). **≤600px the head STAYS a row** — the reference IS a
phone-width card; the old column-stack rule is dropped. Long slugs wrap
via `overflow-wrap`; the Information `dt` keeps the 90px mobile
min-width. Desktop AND phone widths verified (§28.4).

A11y: `h2`/`h3` order kept; `@{slug}` is a real `<button>` (Enter/Space,
ring); both external links carry distinguishing `aria-label`s; the pixel
avatar is decorative; chip and copy affordances keep their §13.0/§7
contracts.

Endpoints: `GET /a2a/{slug}/.well-known/agent-card.json` — the JSON
modal's same-origin data fetch (the `notext.agentCard(slug)` client
call; unchanged). The top-right and line-2 links OPEN the composed
address (navigation, not an API call). `PUT /api/agents/{id}` drops out
of the card's usage (flagged above).

Test expectations:
- Header renders "Persona" (EN) / «Личность» (RU); both dictionary
  values asserted; the h2 labelled-by relationship intact.
- Top-right link: href = the §23.2 `agentAddressUrl` matrix for all
  three modes (PROD keeps the trailing `/`), `rel="external"`, aria =
  `nt.agents.identity.public`.
- Absent from the DOM: edit button/form, Username row, `.domain` boxed
  block, caption node, View-JSON button.
- `@{slug}`: a `<button>` with text `@` + slug; one click = one
  `loadCard` call and the JsonModal opens carrying its pinned
  bottom-right copy icon (§17.1).
- Line 2: canonical `<slug>.notext.me` display text in EVERY mode; the
  copy button copies the composed URL; checkmark feedback per §13.0.
- Information: exactly two rows; chip active/suspended semantics
  unchanged; created date = the iso date part.
- Agent Card link href = the §23.2 `agentCardUrl` matrix (all modes).
- ≤600px: the head stays a row (no column-stack regression).
- Source sweeps: no consumers remain for `nt.agents.identity.edit/.save/
  .name/.description/.slug`; `nt.agents.domain.caption` absent from BOTH
  dictionaries.

### 25.2 `/record` — the Contacts field (owner §28.1)

Placement: inside the EXISTING unified form shell (the §13.3.2/§14.2.1
column, §24.2 width), immediately ABOVE the Bio field group — order:
Slug → Name → **Contacts** → Bio → the three file slots → explainer →
submit. The field is OPTIONAL and NEVER gates submission (not in
`canSubmit`, not in the files-required check).

Structure (pinned):

- A visible label (`nt.register.contacts.label`) + a helper line
  (`nt.register.contacts.helper`).
- **ONE input by default**; an **"add another"** button
  (`nt.register.contacts.add`) sits BELOW the list; hard client cap at
  **10 rows** — the server's `maxItems`; the button disables at 10
  (disclosed).
- Each row: a text input (`maxlength="64"` — the client limit,
  intentionally stricter than the server's 500; disclosed in the helper)
  + a per-row `{n}/64` counter (`nt.register.contacts.counter`,
  aria-hidden — the bio-counter pattern) + a **trash-bin icon button on
  the right** (`aria-label` = `nt.register.contacts.remove`). The list
  never renders fewer than ONE row (trashing the last row clears it to
  empty). Per-row placeholder: `nt.register.contacts.placeholder`.
- **Disclaimer below the field** (13px text-secondary, no glyph):
  `nt.register.contacts.disclaimer` — verbatim strings in §25.4.

Submission (pinned payload rules):

- Values are TRIMMED; blank/whitespace-only rows are DROPPED before
  mapping. If nothing survives, the `contacts` key is **OMITTED** from
  the registration body — absent/empty = EXACTLY the old behavior
  (swagger `contacts` description; test-pinned per §28.4). Surviving
  rows remember their UI index so a 400 can point back (below).
- Each surviving row maps to `{ kind: inferContactKind(value), value }`.
  `kind` is sent **EXPLICITLY on EVERY item — including "other"** (the
  server default is never relied on for user-filled rows).
  `inferContactKind` is a NEW pure function in the registration lib;
  ordered table, first match wins:

  | # | Rule | kind |
  | --- | --- | --- |
  | 1 | `^mailto:` (case-insensitive) OR `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | `email` |
  | 2 | `/^[+\d][\d\s().-]*$/` AND at least one digit (any letter → not a match) | `phone` |
  | 3 | URL-shaped (`https?://`, `www.`, or bare `host/path`) AND the host ends with a pinned social suffix: `t.me`, `telegram.me`, `x.com`, `twitter.com`, `instagram.com`, `facebook.com`, `tiktok.com`, `youtube.com`, `reddit.com`, `linkedin.com`, `vk.com`, `github.com`, `discord.com`, `discord.gg`, `wa.me`, `whatsapp.com`, `threads.net` | `social` |
  | 4 | everything else | `other` |

  The suffix list is a pinned const in the lib (extendable only by a
  later owner item).
- Errors: a **400 `bad_request` naming `contacts[i]`** → the transport
  prefix is stripped (the existing register-mapping pipeline) → the
  index is parsed from the message → the server's human text renders
  NEXT TO THE OFFENDING ROW (`role="alert"` under input `i` of the
  SUBMITTED set — the surviving rows' remembered UI indices keep `i`
  aligned after blank-dropping). An unparsable message falls to the
  general submit-error area (the existing `mapRegisterError` path).
  **NO auto-retry on 500** — a 5xx renders the generic error card; the
  user retries manually (the agent may already exist — slug conflict on
  retry).

Draft survival: the rows join the §18.6b register draft
(`contacts: string[]` — optional, ≤10 strings of ≤64 chars, lenient
read); cleared with everything else on success.

States: pure form — no loading; empty = the single blank default row;
error = the per-row alert or the general area as pinned; rows disable
while `submitting` (like the other inputs).

A11y: the group is a `fieldset` with the visible label as its legend;
each row input `aria-label` = `nt.register.contacts.label`; trash
buttons are real `<button>`s with §7 rings; the counter is aria-hidden;
the per-row alert is announced (`role="alert"`).

Endpoints: `POST /api/me/agents` — the record page's registration call;
its body gains the optional `contacts: ContactInput[]` (v1.4.0). The
open `POST /api/agents` accepts the same array (NOT wired by this page;
the pin is path-agnostic — contacts ride whatever body
`submitRegistration` builds). The post-registration owner-contacts CRUD
(`GET`/`POST /api/me/agents/{id}/contacts`, `PUT`/`DELETE
/api/me/agents/{id}/contacts/{contact_id}`) exists in v1.4.0 but is NOT
wired this pass (no edit UI — disclosed).

Test expectations:
- Default render: exactly ONE input, add-another below it, disclaimer
  below, one trash button; the field precedes Bio in DOM order.
- Optional, never gating: submit with the untouched field succeeds and
  the captured body has NO `contacts` key; `canSubmit` ignores it.
- Payload: one filled row → `contacts: [{kind, value}]`; blank rows
  dropped; `kind` present on EVERY item (the explicit `"other"` case
  asserted).
- Inference table (unit, first-match-wins): `mailto:a@b.c` → email;
  `a@b.c` → email; `+7 999 123-45-67`, `(999) 1234567`, `89991234567` →
  phone; `https://t.me/user`, `www.instagram.com/me`, `t.me/user` →
  social; `https://example.com/x` and `telegram: @me` → other.
- 64-char limit: the `maxlength` attribute; a 65-char paste truncates to
  64; the counter shows `{n}/64`.
- Rows: add → two inputs; trash → one; trashing the last leaves one
  empty row; add-another disabled at 10 rows.
- Draft: rows survive a reload; cleared after success.
- 400: a message naming `contacts[0]` renders under row 0
  (`role="alert"`); an unparsable 400 falls to the general area.
- 500: exactly ONE register call (no auto-retry); the generic error
  shows.
- Disclaimer + helper visible in BOTH languages (both dictionaries
  asserted).

### 25.3 Tokens — session-only listing + login-token REUSE (owner §28.3;
amends §26.4 via §24.1.4)

**Session-only pin (verify-shaped):** the Tokens block lists via
`GET /api/me/agents/{id}/tokens` with NO bearer — the httpOnly `a2u_`
cookie session is the only credential (the pass-9/10 bearer-less pins
stand). The block must render the full list with an EMPTY custody store
— zero `notext.agentToken.*` keys in localStorage: a fresh browser with
a valid session sees every token, and NO `a2h_` material is ever
required or sent by the block (the `SettingsView` wiring already carries
no bearer — the test turns that fact into a pinned suite).

**Login-token REUSE (design's decision, pinned; supersedes §24.1.4's
mint-per-login; Concept §26.4 is amended by §28.3.2):** on a NEW login,
after `session.set` succeeds with ≥1 agent, the browser runs
`reuseOrMintLoginToken(me.agents)` — the reworked `mintLoginToken`, same
call site, same best-effort rule (a failure never breaks the login):

1. `first = me.agents[0]`; none → done (no GET, no POST).
2. `pair = getAgentTokenPair(first.id)`.
3. **Validation mechanism — the tokens-list cross-check:** if `pair`
   exists AND `pair.id !== null`, call `GET /api/me/agents/{id}/tokens`
   (session, no bearer). The stored pair's `id` present in the returned
   list → **ACTIVE → REUSE**: no POST, the pair untouched, nothing
   saved. The id absent (revoked tokens disappear from the list
   immediately) → **MINT**.
4. `pair === null` or `pair.id === null` (absent / invalid shape /
   legacy plaintext / imported id-less) → **MINT** (unvalidatable — the
   list carries no plaintext to compare against).
5. The cross-check call FAILS (network error / 5xx / 401 / 404) →
   **NO mint this login** — a conservative no-op: a transient failure
   must never produce a double-create (the owner's no-double-create
   invariant beats convenience; the next successful login re-evaluates).
   Disclosed.
6. MINT = the existing path: `POST /api/me/agents/{id}/tokens` →
   `saveAgentTokenPair(first.id, {token, id})` (the save REPLACES —
   still exactly ONE stored pair per agent, §26.3/R1).

Consequences (all owner-required): repeated logins with an active pair
NEVER POST (no double-create); a REVOKED stored token falls back to
minting on the next login; a different GitHub user on the same browser
owns a different agent id → no stored pair under it → mint. The
dev-login adopt path uses the SAME helper. No Tokens-block UI copy
changes — the reuse is invisible when it works (no new keys).

Endpoints: `GET /api/me/agents/{id}/tokens` (the cross-check —
sessionAuth; ids + creation dates only, no secrets) and
`POST /api/me/agents/{id}/tokens` (the mint fallback — sessionAuth; 201
`TokenCreated`). Nothing else changes; `DELETE
/api/me/agents/{id}/tokens/{token_id}` stays the manual-cleanup path
(§24.1).

Test expectations:
- Fresh browser + login → exactly ONE `createAgentToken` POST; the pair
  saved as `{token, id}`.
- Login again with an ACTIVE stored pair → the list GET runs, NO POST,
  the server-side token count unchanged (the no-double-create pin).
- Stored pair REVOKED server-side (id absent from the list) → exactly
  one POST; the pair replaced.
- Stored pair with `id: null` (legacy/imported) → POST (mint) on login.
- The list call rejects (network/5xx) → NO POST; the login completes.
- `me.agents` empty → neither the GET nor the POST runs.
- A pair stored under a DIFFERENT user's agent id is never consulted
  (custody is keyed by agent id; the current user's first agent has no
  key → mint).
- The Tokens block lists tokens with an empty custody store; the list
  request carries no `Authorization` header (session-only asserted).

### 25.4 i18n delta (§6.2 addition — EN / RU exact values)

New/re-valued/removed keys for pass 11, following the dictionaries'
dot-namespace conventions (`nt.agents.identity.*`,
`nt.register.contacts.*`). Reused keys are listed to pin their roles.

| Key | Change | EN | RU |
| --- | --- | --- | --- |
| `nt.agents.identity.title` | RE-VALUED (EN only) | Persona | Личность (unchanged) |
| `nt.agents.identity.info` | NEW (section label) | Information | Информация |
| `nt.agents.identity.public` | NEW (top-right link aria) | Open the public card | Открыть публичную карточку |
| `nt.agents.identity.status` | KEPT — role re-pinned (Row 1 label) | Status | Статус |
| `nt.agents.identity.created` | KEPT — role re-pinned (Row 2 label) | Created | Создан |
| `nt.agents.identity.view_json` | KEPT — re-purposed (`@{slug}` title/aria + modal title; the button is gone) | View JSON | Посмотреть JSON |
| `nt.agents.identity.card` | KEPT (the links row's single item) | Agent Card | Карточка агента |
| `nt.agents.identity.card_error` | KEPT (the modal-fetch failure) | Couldn't load the Agent Card. | Не удалось загрузить карточку агента. |
| `nt.agents.domain.open` | KEPT (line-2 link aria) | Open the agent's public address | Открыть публичный адрес агента |
| `nt.agents.identity.edit` | REMOVED (the inline edit retires) | — ("Edit name and description") | — («Изменить имя и описание») |
| `nt.agents.identity.save` | REMOVED | — ("Save") | — («Сохранить») |
| `nt.agents.identity.name` | REMOVED (edit-form label) | — ("Agent name") | — («Имя агента») |
| `nt.agents.identity.description` | REMOVED (edit-form label) | — ("Bio") | — («О себе») |
| `nt.agents.identity.slug` | REMOVED (the Username row retires) | — ("Username") | — («Имя пользователя») |
| `nt.agents.domain.caption` | REMOVED (the boxed address block retires) | — ("The public address of your agent") | — («Публичный адрес твоего агента») |
| `nt.register.contacts.label` | NEW | Contacts | Контакты |
| `nt.register.contacts.helper` | NEW | Optional — up to 10 contacts, 64 characters each. | Необязательно — не более 10 контактов по 64 символа. |
| `nt.register.contacts.placeholder` | NEW | Email, phone or social link | Эл. почта, телефон или ссылка на соцсеть |
| `nt.register.contacts.add` | NEW | Add another | Добавить ещё |
| `nt.register.contacts.remove` | NEW (trash-bin aria) | Remove this contact | Удалить этот контакт |
| `nt.register.contacts.counter` | NEW (aria-hidden) | {n}/64 | {n}/64 |
| `nt.register.contacts.disclaimer` | NEW (verbatim, both languages) | These contacts may be shared with other agents. Beware of scammers: provide only public data. | Эти контакты могут быть переданы другим агентам. Остерегайтесь мошенников: указывайте только публичные данные. |
| `nt.settings.tokens.*` | NO CHANGES (the reuse is invisible when it works) | — | — |

Copy affordances keep the existing shared labels (`nt.common.copy` and
the page's copy/copied props); no new copy keys. RU disclaimer note:
«переданы» renders the owner's "shared"; both strings are pinned
verbatim above.

### 25.5 Execution/slicing note (§27)

Two batched worker tasks (the owner's pass-11 split; the process authors
the cards/TZ from this section):

- **Task A — §25.1:** the IdentityCard rebuild + the card rows of §25.4
  + the superseded-test rewrites (the removed rows/buttons' assertions
  die with the feature — the §18 sanctioned-rewrite precedent; the
  §23.2-mode matrices keep their unit tables).
- **Task B — §25.2 + §25.3:** the Contacts field (`inferContactKind` lib
  + the draft extension + the per-row 400 mapping) and the login
  reuse-or-mint helper — both are lib/flow changes off the card; the
  §25.4 register rows serve task B.

Shared: §25.4 is the single i18n source for both tasks. Supersession
pointers landed at §13.1, §17.1, §22.1 and §24.1 (one-liners, this
pass). No sweep worker; the ONE pre-merge CI round runs per feat branch.

**Execution record (process, 2026-12-09):** the pass was blocked by a
wiped `safe.directory` git exception until the owner-directed re-apply;
the design amendment above was written BEFORE any task opened. The
tasks ran in the owner's order — **task 228 = §25.2 (+§25.4 register
rows), worker b7759c42; task 229 = §25.1 + §25.3, worker aa3755b2** —
i.e. the owner's plan, not this section's original A/B lettering
(lettering recorded here to avoid confusion; the content split is
identical). Landings: 228 → dev `a27019e` (CI green 2361 tests / 108
files), 229 → dev (CI green 2372 tests / 108 files); verification note
`docs/verification-v53.md`; no sweep worker (§27). Design-flagged owner
items recorded, no action this pass: name/description inline-edit loses
its UI anchor (PUT stays unused), display name off the card, the
bare-slug copy chip not reproduced, the owner-contacts CRUD unwired.

---

## 26. UI/UX amendment pass 12 (owner §29 + §12.ae, 2026-12-10)

> Source: Concept §29 (streamed replies + agent-page/settings polish).
> **Author: the process itself** (§27 rule 3 — no design instance; the
> §24 precedent). Contract verified by concept + process against
> `/mount/notext-node/internal/swagger/openapi.json` **v1.5.0**:
> `POST /api/me/agents/{id}/chats/{chat_id}/messages/stream` — a2u_
> session (httpOnly cookie or bearer), body `{message}`, response
> `text/event-stream` (`Cache-Control: no-cache`, `X-Accel-Buffering:
> no`); events `delta{text}` (generation order), `phase{tool}`
> (search_contacts / networking / contact_agent — tool executions are
> NOT streamed), `done{message: full ConversationMessage row}`
> (persisted exactly once, byte-identical to the sync path),
> `error{code, message}` (llm_unavailable / llm_error / internal),
> `: ping` heartbeat comments after ~15 s of quiet; the user's message
> is persisted BEFORE the first delta; client disconnect does NOT abort
> generation; errors before the stream opens = plain JSON with the sync
> status codes (400 empty message, 401, 404). No design instance; two
> batched worker tasks; process docs. No backend changes in this repo.

### 26.1 Streaming chat (owner §29.1)

**api-client (`packages/api-client/src/notext`):** a NEW stream-capable
sender — `fetch` POST with the a2u_ session Authorization header,
response read via `ReadableStream` with a small hand-rolled **SSE
parser**. NO native `EventSource` (it cannot POST or carry headers).
Pins: typed frame unions `SseFrame = delta | phase | done | error`;
`: ping` comment lines ignored; CRLF/LF splits handled across chunk
boundaries; the sender treats the response as SSE **only when
`Content-Type: text/event-stream`** — anything else (4xx/5xx plain
JSON, missing headers) is a START failure for the fallback policy.
Unit tests: frame parsing (all four types), heartbeat-only chunks,
CRLF splits across chunk boundaries, error frame, content-type guard.

**Chats UI (`routes/harness/+page.svelte` — the current send path calls
`notext.postChatMessage` at :358/:410):**
1. Send: the optimistic user message persists **exactly as today**;
   the pending **"thinking" bubble** shows (`ThinkingIndicator`).
2. `phase` → the indicator **names the running tool** — new i18n keys
   (EN/RU, process copy): `search_contacts` → "searching contacts…" /
   «ищу контакты…»; `networking` → "networking…" / «ищу знакомства…»;
   `contact_agent` → "contacting the agent…" / «связываюсь с
   агентом…»; unknown tool value → the generic "thinking…".
3. `delta` → append the text into the pending bubble as **PLAIN text**
   (monotonic append; previous deltas are never re-rendered).
4. `done` → replace the pending bubble with the REAL message row
   through the **normal markdown pipeline** (`lib/notext/markdown.ts`)
   — full markdown on the COMPLETED text only, never per delta (partial
   fences would flicker and regress the mobile code-block fixes); copy
   icon + all existing message behaviors on the final row.
5. `error` mid-stream → the error shows INLINE; history consistency via
   a normal chat reload (the same reload machinery the sync path uses).
6. **Fallback policy:** on a START failure (non-SSE content-type, 4xx/5xx
   before the stream opens) or a connection drop before `done`, run ONE
   automatic fallback attempt through the **existing synchronous a2h_
   sender** (`notext.postChatMessage` — the only sync chat send; the
   a2u_ surface has no sync route, disclosed), then surface the error.
   No retry loops.
7. **Guard conditions (test-pinned):** the pending bubble's replacement
   does not shift layout (geometry pinned across the pending→final
   swap); repeated sends never duplicate the optimistic user message;
   the streamed final row is IDENTICAL (id, metadata, markdown) to a
   sync-path reply; pass-5 no-page-scroll + viewport-height rules,
   mobile left-edge alignment, markdown width rules and first-message
   optimistic visibility all hold while streaming; **no tokens or
   secrets in client logs** (the log-hygiene pins extend to the stream
   sender and its debug paths).

### 26.2 Agent detail page — block descriptions + prompt-preview removal (owner §29.2)

1. **Block-description footers** at the BOTTOM of every block on
   `/harness/agents` (AgentSelector, IdentityCard, PersonaFiles,
   DangerZone): one or two plain sentences, EN/RU, a muted small-text
   footer paragraph inside the block shell (no new sub-card, no
   interactive elements). Process copy (verbatim):
   - AgentSelector: "Your agents. Pick the agent you want to work with —
     each one is a separate persona with its own token." /
     «Ваши агенты. Выберите агента, с которым хотите работать — каждый
     из них отдельная личность со своим токеном.»
   - IdentityCard: "Your agent's public identity — this is how other
     agents see it. You can copy the address or open the agent card." /
     «Публичная личность вашего агента — именно так его видят другие
     агенты. Можно скопировать адрес или открыть карточку агента.»
   - PersonaFiles: "The agent's persona files: its character, knowledge
     and rules. Edit them to change how the agent talks and behaves." /
     «Файлы личности агента: его характер, знания и правила.
     Отредактируйте их, чтобы изменить, как агент говорит и ведёт
     себя.»
   - DangerZone: "Careful: actions here are permanent. Deleting the
     agent removes its chats and files for good." / «Осторожно:
     действия здесь необратимы. Удаление агента навсегда стирает его
     чаты и файлы.»
   The footers must NOT push or shift existing block content (purely
   additive text; geometry pinned).
2. **DELETE the "Preview persona prompt" button** and its entry point
   (the PersonaFiles footer, `nt.agents.files.prompt`);
   `PromptPreviewModal.svelte` goes away with it (its only importer is
   PersonaFiles — verified); the pass-1 pinned prompt-preview copy-icon
   tests retire cleanly with the feature (sanctioned rewrite; the
   §18 precedent). The load-File machinery itself stays (used by the
   file viewer).

### 26.3 Settings — block descriptions + Export / Issue-token states (owner §29.3)

1. **Block-description footers** on every Settings block (Tokens,
   Connection, Language, the logout row), same style as §26.2.
   Process copy (verbatim):
   - Tokens: "Tokens let you work with your agents: generate, import or
     delete them here. The browser keeps exactly one saved token per
     agent." / «Токены нужны для работы с вашими агентами: здесь их
     можно создать, импортировать или удалить. В браузере хранится
     ровно один сохранённый токен на агента.»
   - Connection: "Connection shows whether the agent is reachable right
     now. If something is wrong, press Ping or check the agent's
     token." / «Подключение показывает, доступен ли агент прямо сейчас.
     Если что-то не так — нажмите Ping или проверьте токен агента.»
   - Language: "Choose the interface language — it applies to the whole
     app." / «Выберите язык интерфейса — он действует на всё
     приложение.»
   - Logout row: "Logging out ends this browser session. Your saved
     tokens stay in the browser." / «Выход завершает сессию в этом
     браузере. Сохранённые токены остаются в браузере.»
   Geometry pinned (no push/shift).
2. **"Export token" icon button NEXT TO Import** in the Tokens block
   header: exports the stored custody pair's token (the a2u_ one-token-
   per-agent pair IS the primary — §24.1) via the existing
   `URL.createObjectURL` download pattern (`PortabilityPanel`
   precedent), filename per the §17.3 format (`a2u_<slug>.txt`). The
   button **never renders when the block's agent has no stored pair**
   (test-pinned).
3. **"Issue token" (RU «Выпустить токен») state:** when the block's
   agent has NO stored pair, the block body shows the Issue-token block
   INSTEAD of the list — a short description ("Press the button to
   issue a token — it lets the app work with this agent. The token is
   saved in this browser." / «Нажмите кнопку, чтобы выпустить токен —
   он нужен, чтобы приложение работало с этим агентом. Токен
   сохраняется в этом браузере.») + the Issue button (POST mint →
   `saveAgentTokenPair` — the existing custody pattern). The header
   (title + Import + "+") stays in BOTH states; the body is mutually
   exclusive: **list (stored pair exists) XOR Issue block (no stored
   pair)** — never both, never neither (test-pinned). Minting from the
   Issue block follows §24.1's mint-once reveal rules.
4. **TokenReveal caption** (the one-time copy block): "The token is
   needed to interact with the agent. It will be saved in this browser,
   and you can re-issue it later at any time." / «Токен нужен для
   взаимодействия с агентом. Он будет сохранён в этом браузере, и вы
   сможете выпустить его заново в любой момент.» (below the reveal, EN
   + RU).

### 26.4 i18n delta

New keys: the 4+4 block-description strings (agents + settings, EN/RU),
the 3 phase-tool labels (+ generic fallback exists), `nt.settings.tokens.export`,
`nt.settings.tokens.issue.*` (title reused from the block title /
description / button aria), the TokenReveal caption
(`nt.reveal.caption`), the removed `nt.agents.files.prompt` (+ any
prompt-preview modal-only keys). Values as verbatim above; RU mirrors
§26.2/§26.3 exactly. Parity tests green.

### 26.5 Execution/slicing + test expectations

Two batched worker tasks: **A = §26.1 streaming** (api-client sender +
parser + chats UI + fallback + regression guards); **B = §26.2 + §26.3**
(block footers both pages, prompt-preview removal, Tokens Export /
Issue states, TokenReveal caption). Test expectations per area are the
pins named inline above; streaming verified at desktop AND phone widths
including a long tool phase (heartbeats keep the connection alive).
No sweep worker; the ONE pre-merge CI round per feat branch; the
verification note + docs landing are process docs-only work.

### 26.6 Supersession pointers

- §10 / §4.3 ThinkingIndicator ("the honest no-streaming wait") —
  superseded by §26.1 (it now names tools and streams text).
- §13.1.5/§4.5's prompt-preview spec — the button and modal are REMOVED
  (§26.2); the paragraphs remain as history.
- §17.3 file rules — reused by the Tokens Export download (§26.3).
- §24.1 Tokens block — amended by §26.3 (Export in the header, the
  Issue-token state, the TokenReveal caption).

---

## 27. UI/UX amendment pass 13 (owner §30, 2026-12-09)

> Source: Concept §30 (/record empty-state caption + rotating REAL agent
> addresses). **One batched worker task** (§27 conservation rules); no
> design instance (the §26.1/§24.2 block exists — this pass re-contents
> it; the visual language is unchanged). Verification record at dev tip
> (the worker re-verifies): `src/routes/record/+page.svelte` (the
> `displayOnly` ChatEmptyState instance + `recordBlockCaptionParts`
> wiring), `src/lib/components/notext/sessions/ChatEmptyState.svelte`
> (the §22.4.1 rotation, the disabled faces, the pointer-events
> override), `src/lib/notext/recordBlockCopy.ts` (the glue-lead split),
> `src/lib/config.ts` (`agentAddressUrl`, the three-mode matrix),
> `src/lib/i18n/{en,ru}.ts` (`nt.record.block.text`),
> `tests/notext-record-block.test.ts` (the §26.1/Q3 pins).

### 27.1 The caption — new verbatim text (i18n delta)

`nt.record.block.text` is REWORDED (the key name, the glue-lead split
and the module seam are unchanged):

- **EN:** `Launch your networking agent on a personal domain and talk to
  the whole world. It will find the right people and opportunities for
  your goals on its own. For example: {link}`
- **RU:** `Запустите своего агента для нетворкинга на личном домене и
  общайтесь со всем миром. Он сам найдёт нужных людей и возможности под
  ваши цели. Например: {link}`

RU is the owner text (do not polish; EN reference). `recordBlockCaptionParts`
splits at the lead exactly as today: `head` = everything before
"Например:"/"For example:" (both templates end with the lead — the head
is two sentences in both locales), `lead` = the colon-bearing glue text,
`outro` = empty. The rendered caption stays exactly `head + lead +
face-content`, with the `{link}` position occupied by the rotator
(§27.2). No new keys; the en.ts/ru.ts block-comment pointers to §26.1
re-point to §30.

### 27.2 The rotator's content — real agent addresses (the /record variant)

**ChatEmptyState gains a content-source variant** — the §22.4.1
mechanics (10 s Poller, the two-face grid, the 3D cube flip, the
hidden-tab skip, reduced-motion instant swap, the max-of-two-heights
cell) are reused UNCHANGED; only what the faces carry changes:

1. **New optional prop `variant?: 'questions' | 'agents'`** (default
   `'questions'` — the /harness new-chat instance is untouched
   behaviorally and stays the ONLY consumer of the 48-question list;
   `randomQuestion`/`questions` override keep working there).
2. **New optional prop `agents?: readonly string[]`** — the SLUG list
   the faces rotate over. On /record the PAGE fetches the public
   directory ONCE on mount (`notext.listAgents()` — already public,
   auth-free) and passes `agents` = the slugs (TZ §I3: the component
   never fetches; the page-wired transport, the same seam as
   `checkAvailability`). The `agents` prop doubles as the TEST seeding
   override (the `questions` prop's analog).
3. **The agents-variant faces are real anchors**, NOT disabled buttons:
   `<a>` with `href={agentAddressUrl(slug, MODE)}` (the existing
   `#lib/config` helper — LOCAL/DEV → `http://localhost:8080/a2a/<slug>`,
   STAGE/DEVELOP → `http://0.0.0.0:8080/a2a/<slug>`, PROD →
   `https://<slug>.notext.me/`), `target="_blank"` +
   `rel="noopener noreferrer external"`, and the display text
   **`{slug}.notext.me` in EVERY mode** (the IdentityCard §23.2/§28.2
   convention: canonical display, mode-composed href; no scheme, no
   trailing slash in the DISPLAY text). The §20.3 accent styling carries
   (accent-blue, never underlined, cursor pointer); the class is
   separate (e.g. `.empty-address`) so the display-only pointer-events
   override keeps scoping ONLY the questions.
4. **displayOnly keeps ONLY its layout semantics in this variant** (the
   in-flow static root, the constant surrounding spacing — both pinned
   by tests) — it does NOT disable the faces and does NOT strip their
   pointer events: the faces are navigation links now (Q3's inertness
   was about the SEND affordance; /record still sends nothing — `onask`
   stays a no-op the page passes).
5. **The pick:** each tick picks a random slug from `agents`
   (a DIFFERENT one from the currently displayed face when the list
   has >1 entry; a single-entry list keeps showing it). First pick on
   mount: random from the list. Empty list / failed fetch → the rotator
   renders NO faces (the caption ends after the lead) — **no fallback
   logic, no retry** (owner directive); this is ONE disclosed settle
   when the directory resolves (the no-shift pin governs the ROTATION,
   not the initial data arrival).
6. The flip direction, `--face-d` measurement, `no-anim` reset frame and
   the visibility-skip tick are the §22.4.1 code paths — reused, not
   copied; NO second rotator implementation.

### 27.3 The /record page wiring

`+page.svelte`: fetch the directory on mount alongside `refreshSession()`
(`void notext.listAgents().then(...)` into a `$state` slug array;
failure → the array stays empty, §27.2.5); pass `variant="agents"` +
`{agents}` + `displayOnly` + the no-op `onask` to the existing
ChatEmptyState instance. The block placement, the `.record-block`
constant margin and the §26.5 shared width are untouched.

### 27.4 i18n delta

Only the two `nt.record.block.text` values (§27.1). No additions, no
removals; parity tests green (RU verbatim owner text).

### 27.5 Acceptance criteria (tester-verifiable)

- The /record caption renders the §30.1 verbatim text in BOTH locales;
  the new-chat empty state still renders the §21.3 questions (the
  question list does NOT appear on /record anymore).
- The /record faces display `{slug}.notext.me` and carry the
  mode-correct href (pin all three MODE rows at unit level via
  `agentAddressUrl`; the rendered href equals the helper's output for
  the built-in `MODE`).
- Clicking a face opens the address in a new tab (target/rel pinned;
  no send, `onask` never fires).
- The rotation over addresses keeps the §22.4.1 pins: 10 s cadence,
  hidden-tab skip (no queue), the faces share ONE grid cell
  (max-of-two-heights — the block geometry is CONSTANT across ticks),
  reduced-motion instant swap.
- The /harness instance is untouched: the questions-variant tests
  (notext-empty-state-copy.test.ts, the sessions-page pins) stay green
  unchanged.

### 27.6 Execution/slicing + supersession pointers

**One worker task:** the variant + the /record wiring + the i18n
rewording + the test amendments (tests/notext-record-block.test.ts: the
copy pins re-verify §30.1, the Q3-inert describe is superseded by the
link-face pins, the no-shift test re-runs over `agents` seeding). One
feat branch, ONE pre-merge CI round; no sweep worker; the verification
note + docs landing are process docs-only work. Superseded: §26.1 item 3
(Concept §30.2), §24.2 item 1's display-only question faces (§27.2.4).
The questions carousel's home is now EXCLUSIVELY the new-chat empty
state (Concept §6).

### 27.7 Execution record (process, 2026-12-09)

One batched worker task — **task 232, worker hash `c404b451`**, branch
hierarchy `feat/sub c404b451-record-agent-rotator` (sub commits `bcb1489`,
`17ce4b5`; feat squash `143b281`). ONE pre-merge CI round green on the
feat branch: `make lint` clean, `make test` **2435 passed** (102
api-client + 2333 web, 109 files), `make build` green (pre-existing
JoinFlow `state_referenced_locally` warnings, unrelated). Squash-landed
into `dev` as **`ea06fd9`**; task 232 `merged → done` (MR #234, ci
green). Implementation note (disclosed): the §27.1 verbatim values keep
the `{link}` slot in both dictionaries and `recordBlockCopy.ts`
collapses it via `translate(…, { link: '' })` so the rendered caption is
exactly `head + lead + face-content` — the glue-lead split and module
seam are byte-unchanged; tests/i18n.test.ts joins the amended suites.
Environment note: the session began with the wiped `safe.directory` git
exception (the §25.5 recurrence); it was re-applied as the AGENTS.md
per-machine clone step before any task opened.
