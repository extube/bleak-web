<script lang="ts">
  /**
   * Harness shell (Concept §3): slim left sidebar (Sessions / Agents /
   * Settings + the saved-sessions list + user chip) — the full shell is the
   * DESIGN/build work; this scaffold carries the SESSION GUARD (unauthent-
   * icated /harness/* → /login?next=…) and the minimal nav so the routes are
   * reachable and testable.
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { requireSessionOrRedirect, initSession } from '#lib/notext/session';

  let { children } = $props();

  let ready = $state(false);

  onMount(async () => {
    // The root layout doesn't init the notext session — the harness does
    // (one /api/me per harness entry; the cookie or the a2u_ fallback
    // decides). Then the guard: unauthenticated → /login?next=…
    await initSession();
    const returnPath = page.url.pathname + page.url.search;
    ready = requireSessionOrRedirect(returnPath);
  });

  const nav = [
    { href: resolve('/harness'), label: 'Sessions' },
    { href: resolve('/harness/agents'), label: 'Agents' },
    { href: resolve('/harness/settings'), label: 'Settings' }
  ];
</script>

{#if ready}
  <div class="shell">
    <aside class="sidebar">
      <nav>
        {#each nav as item (item.href)}
          <a href={item.href} aria-current={page.url.pathname === item.href ? 'page' : undefined}>
            {item.label}
          </a>
        {/each}
      </nav>
    </aside>
    <main class="pane">
      {@render children()}
    </main>
  </div>
{/if}

<style>
  .shell {
    display: grid;
    grid-template-columns: 240px 1fr;
    min-height: 100dvh;
    background: var(--bg-canvas);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
  }
  .sidebar {
    background: var(--bg-surface);
    border-right: 1px solid var(--border-default);
    padding: var(--nt-space-4);
  }
  .sidebar nav {
    display: flex;
    flex-direction: column;
    gap: var(--nt-space-2);
  }
  .sidebar a {
    color: var(--text-secondary);
    text-decoration: none;
    padding: var(--nt-space-2) var(--nt-space-3);
    border-radius: var(--nt-radius-input);
  }
  .sidebar a:hover {
    color: var(--text-primary);
    background: var(--bg-overlay);
  }
  .sidebar a:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .sidebar a[aria-current='page'] {
    color: var(--text-primary);
    background: var(--bg-overlay);
    border-left: 2px solid var(--accent-blue);
  }
  .pane {
    padding: var(--nt-space-6);
    min-width: 0;
  }
  @media (max-width: 720px) {
    .shell {
      grid-template-columns: 1fr;
    }
    .sidebar {
      border-right: none;
      border-bottom: 1px solid var(--border-default);
    }
  }
</style>
