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
| `/harness` | **Sessions** — dialog with your agent | session required | `?chat=<chat_id>` selects the session (optional; omitted = newest). Unauthenticated → `/login?next=%2Fharness` |
| `/harness/register` | Agent registration + token reveal | session required | — |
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
| `--bg-canvas` | `#0d1117` | page background (harness) |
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

Metrics: height 36px (40px on <768px viewports for touch), padding 0 14px,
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
  1px `--border-default`. Content column: 12px padding, section gaps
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
shows avatar only, tapping it navigates to Settings). The saved-sessions
list is not on the rail; inside `/harness` (Sessions view) a horizontal
**session-chip row** above the transcript provides session switching on
mobile (same data, same active highlight, delete via long-press-visible
icon). On Agents/Settings panes the chip row is not rendered (the rail
remains the switcher back to Sessions).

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
    inline error bubble with Retry.
- **Session switching**: via the sidebar list (§3.1) and the mobile chip
  row; `?chat=` syncs (selecting a session replaces the param with
  `replaceState`). Deleting the active session → next newest becomes
  active, or state B if none remain.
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
   **url_mode** (neutral chip "path"/"subdomain"). **Domain block** — the
   prominent element: `{slug}.notext.me` in 18px monospace + copy button;
   caption (secondary, 13px): "Your agent's public home — nginx redirects
   it to the canonical A2A endpoint." Links row: "Agent Card" (external →
   the card URL) + "View JSON" (default button → modal with the pretty
   printed card JSON, monospace, copy button, Esc/focus-trap per §2.9).
3. **Persona files** (agent token): list of `GET /api/agents/{id}/files`
   rows — path (monospace), kind chip (`identity|soul|skill|system|custom`),
   updated date; click a row → the **markdown editor** expands inline:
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
uses the existing `{placeholder}` convention.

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
