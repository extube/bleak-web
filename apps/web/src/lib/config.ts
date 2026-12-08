/**
 * Runtime configuration for the SPA.
 *
 * Bases default to same-origin relative paths so that both dev (Vite proxy)
 * and a same-origin production deployment work without CORS. For a split
 * deployment, bake absolute URLs via VITE_* vars at build time.
 */
export const API_BASE: string = import.meta.env.VITE_NOTEXT_NODE_URL || '';

/**
 * DESIGN §18.5a (owner override of the §9.5 never-recompose rule): the A2A
 * base domain — the ONE `notext.me` literal in the source. Every agent
 * subdomain address composes from it through `agentAddressUrl` below
 * (the Sessions header link, SubdomainPanel, the IdentityCard link).
 * No public env var carries the domain today (§18.0 item 5) — if one is
 * ever added, only this file changes.
 */
export const A2A_BASE_DOMAIN = 'notext.me';

/**
 * The pinned dev-server port (vite.config.ts `server.port`) — the LOCAL
 * address constant of §22.5.2. No env var: it is the dev-server
 * convention, disclosed at the pass-8 design review.
 */
const LOCAL_DEV_PORT = 5173;

/**
 * Pass 8 (DESIGN §22.5.2, owner §21.5 item 2): THE one agent-address
 * resolver. Every in-site link to the agent subdomain composes through
 * it — no `https://${…}.${A2A_BASE_DOMAIN}` template remains anywhere
 * else (the §18.5a one-literal rule extends from the domain literal to
 * the compose).
 *
 * - `mode === 'DEV'` → the LOCALHOST equivalent:
 *   `http://localhost:5173/a2a/<slug>` — same-origin through the dev
 *   proxy (vite.config.ts forwards `/a2a` to notext-node).
 * - `mode !== 'DEV'` → the production subdomain AT ITS ROOT:
 *   `https://<slug>.notext.me/` (the explicit trailing `/`, §21.1.2) —
 *   byte-identical to the pre-§22.5 links modulo that slash, so the
 *   production links are unaffected (§21.8).
 *
 * STAGE→DEVELOP standing mapping rule (§22.5.1): the `mode` parameter
 * keeps the code-identifier spelling (`Mode` / `MODE` / `'DEV' |
 * 'STAGE' | 'PROD'` are NOT UI copy); the moment a STAGE label is ever
 * surfaced as user-visible copy, it reads "DEVELOP" ("РАЗРАБОТКА" in
 * RU). Zero such labels exist today.
 */
export function agentAddressUrl(slug: string, mode: 'DEV' | 'STAGE' | 'PROD'): string {
  if (mode === 'DEV') {
    return `http://localhost:${LOCAL_DEV_PORT}/a2a/${encodeURIComponent(slug)}`;
  }
  return `https://${slug}.${A2A_BASE_DOMAIN}/`;
}
