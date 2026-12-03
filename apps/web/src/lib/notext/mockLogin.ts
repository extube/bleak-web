import type { Component } from 'svelte';

/**
 * The mock-login loader (Concept §12.p).
 *
 * Gating: `PUBLIC_API_MOCKS=1` ONLY — the same flag that activates the
 * mock transport (`#lib/notext/flags` API_MOCKS). The mock authorize
 * screen is usable only when the mock transport can issue the session
 * (`mockGithubLogin` posts to `/api/me/agents/fake-github-login`, which
 * only the mock fetch serves — a real hub answers 405, so a bare dev
 * build against the real hub must run the REAL popup flow instead).
 * NEVER a production build without the flag — and the gate is
 * BUILD-TIME, not a runtime check: the condition and the dynamic-import
 * edge below MUST live in this same module, because the bundler folds
 * the branch only in-module (a cross-module `const` does not fold — the
 * MockAuthScreen chunk would survive in the bundle). In a prod build
 * without the flag Vite replaces the unset env var with `undefined`, the
 * whole branch folds away and the MockAuthScreen chunk is
 * dead-code-eliminated (guard-tested in tests/notext-mock-login.test.ts
 * + verified against the real build output in both flag modes).
 */

/** The mock authorize screen's props (mirrors the component interface). */
export interface MockAuthScreenProps {
  /** True while the consent round-trip is in flight. */
  working?: boolean;
  onauthorize: (login: string) => void;
  oncancel: () => void;
}

export type MockAuthScreenComponent = Component<MockAuthScreenProps>;

/**
 * Resolve the mock authorize screen component. Returns a promise when the
 * mock surface is available (dev / flag), `null` in a prod build without
 * the flag — the caller treats `null` as "the real OAuth popup flow".
 */
export function loadMockLoginScreen(): Promise<MockAuthScreenComponent> | null {
  if (import.meta.env.PUBLIC_API_MOCKS === '1') {
    return import(
      '#lib/components/notext/login/MockAuthScreen.svelte'
    ).then(
      // the TS program types `*.svelte` defaults via the legacy ambient
      // declaration while the dynamic import resolves the compiled modern
      // component — one documented narrowing at this boundary
      (m) => m.default as unknown as MockAuthScreenComponent
    );
  }
  return null;
}
