/**
 * notext product flags (Concept §3/§7 — pivot bleak-web → notext-web).
 *
 * Two build-time flags, read from the existing Vite env mechanism
 * (`import.meta.env`, both `VITE_` and `PUBLIC_` prefixes are exposed —
 * `envPrefix` in vite.config.ts):
 *
 * - `PUBLIC_PRODUCT=notext|bleak` (default `notext`): route gating. In
 *   notext mode the legacy bleak routes (`/chats`, `/host/*`, `/room`,
 *   `/invite/*`, `/profile/*`, `/notifications`) render a short "this
 *   product has changed" notice instead of the old UI — the bleak code
 *   stays in the repo, gated (owner decision §12.d).
 * - `PUBLIC_API_MOCKS=0|1` (default `0`): dev/offline fallback for the §9
 *   (session-scoped) methods ONLY. All §9 methods are DELIVERED on
 *   notext-node (2026-12-02, Concept §12.n), so the default builds against
 *   the real API.
 */

export type Product = 'notext' | 'bleak';

const productEnv = import.meta.env.PUBLIC_PRODUCT;
export const PRODUCT: Product = productEnv === 'bleak' ? 'bleak' : 'notext';

export const API_MOCKS: boolean = import.meta.env.PUBLIC_API_MOCKS === '1';

/**
 * The legacy (bleak-product) route prefixes that are gated in notext mode.
 * Matching is exact-or-prefix-with-slash, so `/room` does not swallow a
 * future `/rooms…` route.
 */
const LEGACY_ROUTES = ['/chats', '/host', '/room', '/invite', '/profile', '/notifications'];

export function isLegacyRoute(pathname: string): boolean {
  return LEGACY_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}
