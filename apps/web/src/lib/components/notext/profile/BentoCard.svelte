<script lang="ts">
  /**
   * BentoCard (the owner directives 2026-12-24 — the /profile tree
   * restyle): one bento card of the reference layout — the dark
   * charcoal-gray rounded surface with the subtle 1px border and the
   * 16px radius (the --nt-profile-* reference tokens). `rows` renders the LIST variant:
   * zero card padding, the stacked BentoRows carry their own padding
   * and the hairline dividers appear BETWEEN rows (the reference
   * stacked-rows cards). Purely presentational.
   */
  import type { Snippet } from 'svelte';

  interface Props {
    /** The stacked-rows variant (BentoRow children, hairline dividers). */
    rows?: boolean;
    children: Snippet;
  }

  let { rows = false, children }: Props = $props();
</script>

<section class="card" class:rows>
  {#if rows}
    <div class="rows">{@render children()}</div>
  {:else}
    {@render children()}
  {/if}
</section>

<style>
  .card {
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-radius: 16px;
  }
  .card:not(.rows) {
    padding: var(--nt-space-5);
  }
  .rows {
    display: grid;
  }
  /* the reference hairline divider BETWEEN stacked rows */
  .rows > :global(.brow + .brow) {
    border-top: 1px solid var(--nt-profile-border);
  }
</style>
