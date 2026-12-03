/// <reference types="vite/client" />

// Build-time settings of the notext pivot (exposed to import.meta.env via
// `envPrefix: ['VITE_', 'PUBLIC_']` in vite.config.ts).
interface ImportMetaEnv {
  /** Route gating: `notext` (default) | `bleak`. */
  readonly PUBLIC_PRODUCT?: 'notext' | 'bleak' | string;
  /** Deployment mode: `DEV` | `STAGE` | `PROD` (case-insensitive; unset
   * = DEV on the dev server, PROD on a build). In DEV the GitHub login
   * step is simulated via the hub's POST /api/auth/dev-login. */
  readonly PUBLIC_NODE_ENV?: string;
  readonly VITE_NODE_ENV?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
