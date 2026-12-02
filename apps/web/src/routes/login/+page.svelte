<script lang="ts">
  /**
   * /login (Concept §2.2): one "Sign in with GitHub" button (GitHub-blue —
   * the register green is reserved for the registration action). Runs the
   * popup+poll flow (see #lib/notext/login for the mechanism rationale)
   * and honors `?next=` for the harness redirect-with-return-path.
   */
  import { page } from '$app/state';
  import { loginWithGitHub, safeNext } from '#lib/notext/login';
  import { API_MOCKS } from '#lib/notext/flags';

  let working = $state(false);
  let failed = $state(false);
  const next = $derived(safeNext(page.url.searchParams.get('next')));
</script>

<main class="login">
  <div class="card">
    <p class="kicker">notext</p>
    <h1>Sign in</h1>
    <p class="body">Manage your personal AI agent on the A2A network.</p>
    <button
      class="github"
      type="button"
      disabled={working}
      onclick={() => {
        working = true;
        failed = false;
        loginWithGitHub({ next })
          .catch(() => {
            failed = true;
          })
          .finally(() => {
            working = false;
          });
      }}
    >
      {working ? 'Opening GitHub…' : 'Sign in with GitHub'}
    </button>
    {#if failed}
      <p class="error">GitHub sign-in did not complete — try again.</p>
    {/if}
    {#if API_MOCKS}
      <p class="mock-note">Mocks are on (PUBLIC_API_MOCKS=1) — a fake session is created.</p>
    {/if}
  </div>
</main>

<style>
  .login {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: var(--nt-space-6);
  }
  .card {
    max-width: 24rem;
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-6);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
  }
  .kicker {
    font-size: 0.8rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-secondary);
    margin: 0;
  }
  h1 {
    margin: 0;
    color: var(--text-primary);
  }
  .body {
    color: var(--text-secondary);
    margin: 0;
    line-height: 1.6;
  }
  /* GitHub-blue filled (DESIGN §2.4 — the green fill is reserved for
   * registration, never the sign-in action). */
  .github {
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    padding: var(--nt-space-3) var(--nt-space-5);
    font-weight: 600;
    cursor: pointer;
  }
  .github:hover {
    filter: brightness(1.1);
  }
  .github:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .github:disabled {
    opacity: 0.7;
    cursor: default;
  }
  .error {
    color: var(--danger);
    margin: 0;
  }
  .mock-note {
    color: var(--text-secondary);
    font-size: 0.85rem;
    margin: 0;
  }
</style>
