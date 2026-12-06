/**
 * Runtime configuration for the SPA.
 *
 * Bases default to same-origin relative paths so that both dev (Vite proxy)
 * and a same-origin production deployment work without CORS. For a split
 * deployment, bake absolute URLs via VITE_* vars at build time.
 */
export const API_BASE: string = import.meta.env.VITE_BLEAK_NODE_URL || '';

/**
 * DESIGN §18.5a (owner override of the §9.5 never-recompose rule): the A2A
 * base domain — the ONE `notext.me` literal in the source. The Sessions
 * header link and SubdomainPanel's domain string both compose from it.
 * No public env var carries the domain today (§18.0 item 5) — if one is
 * ever added, only this file changes.
 */
export const A2A_BASE_DOMAIN = 'notext.me';
