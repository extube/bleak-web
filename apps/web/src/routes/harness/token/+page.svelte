<script lang="ts">
  /**
   * /harness/token (owner-named deep-link, Concept §3.6): routes to the
   * token section of Settings (`#token` anchor). Kept as its own route so
   * the URL is stable and documented.
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';

  onMount(() => {
    // Deep-link into Settings; the #token anchor highlights the token
    // section (Kit's resolve() cannot carry a hash — scroll after route).
    void goto(resolve('/harness/settings'), { replaceState: true }).then(() => {
      document.getElementById('token')?.scrollIntoView({ block: 'start' });
    });
  });
</script>

<p class="redirecting">Opening the token settings…</p>

<style>
  .redirecting {
    color: var(--text-secondary);
    padding: var(--nt-space-6);
  }
</style>
