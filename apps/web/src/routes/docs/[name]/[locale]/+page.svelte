<script lang="ts">
  /**
   * /docs/[name]/[locale] — the legal document renderer (task 246). A
   * thin, harness-independent page: it renders the load()'s typed
   * LegalDoc blocks generically (h2 / p / list). The <html lang> sync
   * stays with the root layout; the content language follows the
   * document rule (ru → RU verbatim, every other locale → EN).
   */
  import type { LegalBlock } from '#lib/legal/types';

  let { data }: { data: { name: string; locale: string; doc: { title: string; effective: string; blocks: readonly LegalBlock[] } } } = $props();
</script>

<svelte:head>
  <title>{data.doc.title}</title>
</svelte:head>

<main class="legal">
  <article>
    <h1>{data.doc.title}</h1>
    <p class="effective">{data.doc.effective}</p>
    {#each data.doc.blocks as block, i (i)}
      {#if block.kind === 'h2'}
        <h2>{block.text}</h2>
      {:else if block.kind === 'list'}
        <ul>
          {#each block.items as item (item)}
            <li>{item}</li>
          {/each}
        </ul>
      {:else}
        <p>{block.text}</p>
      {/if}
    {/each}
  </article>
</main>

<style>
  /* The document page: quiet, readable, harness-independent. */
  .legal {
    min-height: 100dvh;
    background: var(--bg-canvas);
    padding: 48px 16px 64px;
  }
  article {
    max-width: 760px;
    margin: 0 auto;
    color: var(--text-primary);
  }
  h1 {
    font-size: 28px;
    line-height: 1.2;
    margin: 0 0 8px;
  }
  .effective {
    color: var(--text-secondary);
    font-size: 13px;
    margin: 0 0 24px;
  }
  h2 {
    font-size: 18px;
    line-height: 1.3;
    margin: 28px 0 8px;
  }
  p {
    margin: 0 0 12px;
    line-height: 1.6;
  }
  ul {
    margin: 0 0 12px;
    padding-inline-start: 20px;
  }
  li {
    margin: 0 0 6px;
    line-height: 1.55;
  }
</style>
