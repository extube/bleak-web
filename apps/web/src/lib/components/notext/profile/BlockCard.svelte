<script lang="ts">
  /**
   * BlockCard (owner directive 2026-12-21, the /profile hub): one card
   * of the reference-profile-page layout — the §2 block shell (bg
   * surface, 1px border, card radius) with an optional heading and the
   * menu rows inside. Purely presentational.
   */
  import type { Snippet } from 'svelte';

  interface Props {
    heading?: string;
    /** The card content (the MenuRow rows). */
    children: Snippet;
  }

  let { heading = undefined, children }: Props = $props();
</script>

<section class="card">
  {#if heading !== undefined}
    <h2 class="heading">{heading}</h2>
  {/if}
  <div class="rows">
    {@render children()}
  </div>
</section>

<style>
  .card {
    display: grid;
    gap: var(--nt-space-2);
    padding: var(--nt-space-4);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .heading {
    margin: 0 0 var(--nt-space-1);
    padding: 0 var(--nt-space-4);
    font-family: var(--nt-font-sans);
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-tertiary);
  }
  .rows {
    display: grid;
    gap: 2px;
  }
</style>
