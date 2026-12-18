<script lang="ts">
  /**
   * /docs/[name]/[locale] — the legal document renderer (tasks 246 +
   * 252). A thin, harness-independent page: it renders the load()'s
   * typed LegalDoc blocks generically (h2 / p / list).
   *
   * OWNER DIRECTIVES 2026-12-18: the document is a PDF-LIKE paper
   * sheet — WHITE background, BLACK text, NO pixel fonts (a serif
   * document stack, not the harness design tokens) — and it is
   * DOWNLOADABLE: the toolbar's «Скачать PDF» opens the browser print
   * dialog with a print stylesheet (white page, chrome hidden), i.e.
   * the native Save-as-PDF flow. No PDF library, no new dependencies.
   */
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import type { LegalBlock } from '#lib/legal/types';

  let { data }: { data: { name: string; locale: string; doc: { title: string; effective: string; blocks: readonly LegalBlock[] } } } = $props();

  const downloadLabel = $derived(translate($locale, 'nt.docs.download'));
  const backLabel = $derived(translate($locale, 'nt.docs.back'));

  function downloadPdf(): void {
    window.print();
  }
</script>

<svelte:head>
  <title>{data.doc.title}</title>
</svelte:head>

<main class="doc">
  <div class="toolbar no-print">
    <!-- resolve() result in a const-free call site; the rule traces the
         direct resolve() argument. -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="back" href={resolve('/')}>{backLabel}</a>
    <button type="button" class="download" onclick={downloadPdf}>{downloadLabel}</button>
  </div>

  <article class="sheet">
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
  /* The document surface: the whole page is the paper — white, black
   * text, serif document stack. NOT the harness tokens (owner directive:
   * PDF-like; no pixel fonts anywhere here). */
  .doc {
    min-height: 100dvh;
    background: #ffffff;
    color: #000000;
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 15px;
    line-height: 1.55;
  }

  /* The toolbar (screen only): back link + the download button. */
  .toolbar {
    max-width: 760px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px 0;
  }
  .back {
    color: #555;
    font-family: system-ui, sans-serif;
    font-size: 13px;
    text-decoration: none;
    border-bottom: 1px solid #999;
  }
  .back:hover {
    color: #000;
  }
  .download {
    padding: 8px 14px;
    border: 1px solid #000;
    border-radius: 3px;
    background: #fff;
    color: #000;
    font-family: system-ui, sans-serif;
    font-size: 13px;
    cursor: pointer;
  }
  .download:hover {
    background: #f2f2f2;
  }

  /* The sheet: a centered paper column. */
  .sheet {
    max-width: 760px;
    margin: 0 auto;
    padding: 28px 16px 64px;
  }
  h1 {
    font-size: 24px;
    line-height: 1.25;
    margin: 0 0 6px;
    color: #000;
  }
  .effective {
    color: #444;
    font-size: 13px;
    margin: 0 0 22px;
  }
  h2 {
    font-size: 17px;
    line-height: 1.3;
    margin: 26px 0 8px;
    color: #000;
  }
  p {
    margin: 0 0 10px;
    text-align: justify;
    color: #000;
  }
  ul {
    margin: 0 0 10px;
    padding-inline-start: 22px;
  }
  li {
    margin: 0 0 6px;
    color: #000;
  }

  /* Print: the native Save-as-PDF flow — only the sheet prints, on a
   * white page, no toolbar/chrome. */
  @media print {
    .no-print {
      display: none;
    }
  }

  /* Print overrides beyond the component scope: kill any dark canvas
   * the app shell put on body/html, force black-on-white. */
  @media print {
    :global(html),
    :global(body) {
      background: #ffffff !important;
      color: #000000 !important;
    }
    :global(.app-shell) {
      background: #ffffff !important;
    }
    .doc {
      min-height: auto;
    }
    .sheet {
      max-width: none;
      padding: 0;
    }
  }
</style>
