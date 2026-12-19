/**
 * notext product flags (Concept §3 — pivot bleak-web → notext-web).
 *
 * Deployment mode (owner directive 2026-12-03): `PUBLIC_NODE_ENV`
 * = `DEV | STAGE | PROD` (case-insensitive; VITE_NODE_ENV is honored
 * too). In DEV the GitHub login step is SIMULATED: the login page opens
 * the in-app dev authorize screen and the hub's env-gated
 * `POST /api/auth/dev-login` issues a REAL session — every other API
 * surface is the real hub, unmocked, in every mode. STAGE/PROD run the
 * real OAuth popup flow only.
 */

export type Mode = 'DEV' | 'STAGE' | 'PROD';

/** Pure mode resolution (unit-tested): PUBLIC_NODE_ENV wins
 * (case-insensitive), then VITE_NODE_ENV; unset → DEV on the dev server,
 * PROD on a build. `nodeEnv` literal re-declared inline in
 * #lib/notext/devLogin.ts — bundle folding needs the literal there. */
export function resolveMode(
  publicEnv: string | undefined,
  viteEnv: string | undefined,
  devServer: boolean
): Mode {
  const raw = String(publicEnv ?? viteEnv ?? '').toUpperCase();
  if (raw === 'DEV' || raw === 'STAGE' || raw === 'PROD') return raw;
  return devServer ? 'DEV' : 'PROD';
}

/** The simulated GitHub auth exists in DEV mode only. */
export function isDevLogin(mode: Mode): boolean {
  return mode === 'DEV';
}

export const MODE: Mode = resolveMode(
  import.meta.env.PUBLIC_NODE_ENV,
  import.meta.env.VITE_NODE_ENV,
  import.meta.env.DEV
);

/** True only in DEV: the login page's simulated GitHub auth
 * (the hub's POST /api/auth/dev-login). */
export const DEV_LOGIN: boolean = isDevLogin(MODE);
