<script lang="ts">
  /**
   * /harness/settings (Concept §3.6): the token section (deep-linked by
   * /harness/token), the subdomain card and the connection state. Scaffold
   * stub — copy-once reveal, paste-restore, renew/revoke and the health
   * check land with the build loop.
   */
  import { session } from '#lib/notext/session';
</script>

<section class="stub" id="token">
  <h1>Settings</h1>
  <h2>Agent token</h2>
  {#if $session === null || $session.agents.length === 0}
    <p>No agent yet — the token section appears after registration.</p>
  {:else}
    <p>
      Token placeholder — masked display, paste-restore, the once-only copy,
      renew/revoke with the connected lifecycle land with the build loop
      (Concept §3.6).
    </p>
  {/if}
  <h2>Subdomain</h2>
  <p>
    {$session?.agents?.[0]?.slug ?? 'your-agent'}.notext.me — copyable subdomain
    card lands with the build loop.
  </p>
</section>

<style>
  .stub {
    max-width: 36rem;
    display: grid;
    gap: var(--nt-space-3);
  }
  h2 {
    font-size: 1.05rem;
    color: var(--text-primary);
    margin: var(--nt-space-2) 0 0;
  }
  p {
    color: var(--text-secondary);
    line-height: 1.6;
    margin: 0;
  }
</style>
