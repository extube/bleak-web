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
 * (the Sessions header link and the IdentityCard link — the Subdomain
 * panel died in pass 10 §23.3).
 * No public env var carries the domain today (§18.0 item 5) — if one is
 * ever added, only this file changes.
 */
export const A2A_BASE_DOMAIN = 'notext.me';

/**
 * Pass 10 (DESIGN §23.2, owner §24.2): the notext-node hub's listen port —
 * the dev-proxy default target (vite.config.ts `NOTEXT_NODE_URL ||
 * 'http://localhost:8080'`) and the owner's three-mode table. Replaces the
 * pass-8 LOCAL_DEV_PORT = 5173 constant (retired — the LOCAL/DEVELOP
 * addresses hit the hub directly on 8080, no longer the SPA dev server).
 */
const NOTEXT_NODE_PORT = 8080;

/**
 * The agent's public address — the mode-composed URL the UI OPENS and
 * COPIES (pass 10, DESIGN §23.2 / owner §24.2; re-points the pass-8
 * §22.5.2 resolver). One resolver, THREE rows:
 *
 * - `mode === 'DEV'` (LOCAL) → the hub directly:
 *   `http://localhost:8080/a2a/<slug>` — the dev proxy forwards `/a2a`
 *   to notext-node on 8080 (vite.config.ts default target).
 * - `mode === 'STAGE'` (DEVELOP) → the hub on its listen address:
 *   `http://0.0.0.0:8080/a2a/<slug>`.
 * - `mode === 'PROD'` → the production subdomain AT ITS ROOT:
 *   `https://<slug>.notext.me/` (the explicit trailing `/`, §21.1.2) —
 *   byte-identical to the pass-8 production links.
 *
 * STAGE→DEVELOP standing mapping rule (§22.5.1): the `mode` parameter
 * keeps the code-identifier spelling (`Mode` / `MODE` / `'DEV' |
 * 'STAGE' | 'PROD'` are NOT UI copy); the moment a STAGE label is ever
 * surfaced as user-visible copy, it reads "DEVELOP" ("РАЗРАБОТКА" in
 * RU). Zero such labels exist today.
 */
export function agentAddressUrl(slug: string, mode: 'DEV' | 'STAGE' | 'PROD'): string {
  if (mode === 'DEV') {
    return `http://localhost:${NOTEXT_NODE_PORT}/a2a/${encodeURIComponent(slug)}`;
  }
  if (mode === 'STAGE') {
    return `http://0.0.0.0:${NOTEXT_NODE_PORT}/a2a/${encodeURIComponent(slug)}`;
  }
  return `https://${slug}.${A2A_BASE_DOMAIN}/`;
}

/**
 * NEW (pass 10, DESIGN §23.2 / owner §24.2): the per-tenant Agent Card
 * URL, same three-mode matrix — the card link composes through it (the
 * IdentityCard "Agent Card" external link). The owner's PROD card cell is
 * scheme-free; https is ASSUMED and pinned (PROD is always TLS at the
 * nginx edge — the UI never renders a scheme-free href).
 */
export function agentCardUrl(slug: string, mode: 'DEV' | 'STAGE' | 'PROD'): string {
  if (mode === 'DEV') {
    return `http://localhost:${NOTEXT_NODE_PORT}/a2a/${encodeURIComponent(
      slug
    )}/.well-known/agent-card.json`;
  }
  if (mode === 'STAGE') {
    return `http://0.0.0.0:${NOTEXT_NODE_PORT}/a2a/${encodeURIComponent(
      slug
    )}/.well-known/agent-card.json`;
  }
  return `https://${slug}.${A2A_BASE_DOMAIN}/.well-known/agent-card.json`;
}

/**
 * NEW (owner brief 2026-12-23, the /a2a/{slug} public agent page): the
 * per-tenant card as a RELATIVE same-origin path — the page fetches and
 * links the card it was built from over the same origin (dev: the vite
 * proxy forwards `/a2a` to notext-node; prod: same-origin deployment).
 * The `.well-known/agent-card.json` compose stays pinned HERE (§23.2's
 * one-compose-site rule — the agent-address sweep enforces it).
 */
export function tenantCardPath(slug: string): string {
  return `/a2a/${encodeURIComponent(slug)}/.well-known/agent-card.json`;
}

/**
 * The 2026-12-12 black-screen landing's DOMAIN ROTATOR (owner
 * directive): two example agents whose addresses rotate with the /record
 * cube-flip mechanics (the §22.4.1 rotator, 10s). The slugs drive the
 * §23.2 mode-composed hrefs; the canonical display composes through
 * A2A_BASE_DOMAIN. The domain literals live HERE — the one-literal rule
 * (Concept §17.5) keeps every `notext.me` occurrence in exactly one
 * source file.
 */
export const LANDING_EXAMPLE_SLUGS = ['green-energy', 'investora'] as const;
