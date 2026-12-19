import type { Component } from 'svelte';

/**
 * The DEV-only simulated-GitHub-login screen (owner directive
 * 2026-12-03; supersedes the §12.p client mock transport — NOTHING of the
 * API is mocked client-side, only the AUTH STEP is simulated, and the
 * session is issued by the real hub).
 *
 * Gating: `PUBLIC_NODE_ENV === 'DEV'` — and the gate is BUILD-TIME, not a
 * runtime check: the condition and the dynamic-import edge below MUST
 * live in this same module, because the bundler folds the branch only
 * in-module (a cross-module `const` does not fold — the DevAuthScreen
 * chunk would survive in the bundle). In a STAGE/PROD build Vite replaces
 * the unset env var with `undefined`, the whole branch folds away and the
 * DevAuthScreen chunk is dead-code-eliminated (guard-tested in
 * tests/notext-dev-login.test.ts).
 */

/** The dev authorize screen's props (mirrors the component interface). */
export interface DevAuthScreenProps {
  /** True while the consent round-trip is in flight. */
  working?: boolean;
  onauthorize: (login: string) => void;
  oncancel: () => void;
}

export type DevAuthScreenComponent = Component<DevAuthScreenProps>;

/**
 * Resolve the dev authorize screen component. Returns a promise when the
 * dev surface is available (DEV mode), `null` in STAGE/PROD — the caller
 * treats `null` as "the real OAuth popup flow".
 */
export function loadDevLoginScreen(): Promise<DevAuthScreenComponent> | null {
  // The mode resolution is inlined (mirrors #lib/notext/flags resolveMode)
  // so STAGE/PROD builds fold the whole branch: the bundler replaces
  // PUBLIC_NODE_ENV/VITE_NODE_ENV with their build values (or undefined)
  // and DEV with false — the condition becomes statically false.
  const nodeEnv =
    import.meta.env.PUBLIC_NODE_ENV ??
    import.meta.env.VITE_NODE_ENV ??
    (import.meta.env.DEV ? 'DEV' : 'PROD');
  if (nodeEnv === 'DEV') {
    return import(
      '#lib/components/notext/login/DevAuthScreen.svelte'
    ).then(
      // the TS program types `*.svelte` defaults via the legacy ambient
      // declaration while the dynamic import resolves the compiled modern
      // component — one documented narrowing at this boundary
      (m) => m.default as unknown as DevAuthScreenComponent
    );
  }
  return null;
}
