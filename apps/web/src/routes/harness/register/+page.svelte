<script lang="ts">
  import { resolve } from '$app/paths';
  /**
   * /harness/register (Concept §3.3): slug + display name/description +
   * url_mode + base persona files → POST /api/me/agents → the once-only
   * token reveal. Scaffold stub — the form, live slug check, file uploads
   * and token reveal are the build-loop work.
   */
  import { session } from '#lib/notext/session';

  const alreadyOwnsAgent = $derived(($session?.agents?.length ?? 0) > 0);
  const agentsHref = resolve('/harness/agents');
</script>

<section class="stub">
  <h1>Register your agent</h1>
  {#if alreadyOwnsAgent}
    <p>
      You already have an agent (one per person — the server enforces it).
      Manage it in <a href={agentsHref}>Agents</a>.
    </p>
  {:else}
    <p>
      Registration form placeholder — slug choice with live availability,
      display name, url_mode, the SOUL/SKILL/IDENTITY file slots and the
      once-only token reveal land with the build loop (Concept §3.3).
    </p>
  {/if}
</section>

<style>
  .stub {
    max-width: 36rem;
    display: grid;
    gap: var(--nt-space-4);
  }
  p {
    color: var(--text-secondary);
    line-height: 1.6;
  }
  a {
    color: var(--accent-blue);
  }
</style>
