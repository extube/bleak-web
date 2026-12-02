/// <reference types="vite/client" />

// Build-time flags of the notext pivot (Concept §3/§7; exposed to
// import.meta.env via `envPrefix: ['VITE_', 'PUBLIC_']` in vite.config.ts).
interface ImportMetaEnv {
  /** Route gating: `notext` (default) | `bleak`. */
  readonly PUBLIC_PRODUCT?: 'notext' | 'bleak' | string;
  /** §9-methods dev/offline mock fallback: `0` (default) | `1`. */
  readonly PUBLIC_API_MOCKS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
