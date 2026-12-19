<script lang="ts">
  /**
   * ToolCallRow (DESIGN §10, §4.3): one collapsible one-line tool-call row —
   * `{name} · {arguments ~64 chars}` in 13px monospace; expanding reveals
   * the raw metadata panel (full arguments JSON + the grouped tool results)
   * in a monospace pre on `--bg-overlay`. `<button aria-expanded>` +
   * Enter/Space (native button semantics). Collapsed by default. Fallback
   * rows (unparseable/absent metadata) render the raw string under the
   * `nt.chat.toolcall.fallback` label.
   *
   * §17.5 (pass 4, mobile <768px — DESIGN §18.5d): an overflowing
   * one-line command scrolls horizontally inside its own row
   * (overflow-x: auto; the ellipsis clamp is released on mobile only) —
   * no visual restyle; desktop keeps the clamp.
   */
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    /** The one-line summary: `{name} · {arguments truncated ~64}`. */
    summary: string;
    /** Full arguments JSON — the raw panel's first block. */
    args?: string;
    /** Tool-turn results grouped under this call (one block each). */
    results?: string[];
    /** Fallback mode: the raw metadata string (no parsed call). */
    fallbackRaw?: string;
  }

  let { summary, args = '', results = [], fallbackRaw = '' }: Props = $props();

  let open = $state(false);

  const fallbackLabel = $derived(translate($locale, 'nt.chat.toolcall.fallback'));
</script>

<div class="toolrow">
  <button type="button" class="head" aria-expanded={open} onclick={() => (open = !open)}>
    <span class="chevron" class:open aria-hidden="true">▶</span>
    <span class="summary">{summary === '' ? fallbackLabel : summary}</span>
  </button>
  {#if open}
    <div class="panel">
      {#if args !== ''}
        <pre>{args}</pre>
      {:else}
        <pre>{fallbackRaw}</pre>
      {/if}
      {#each results as result, index (index)}
        <pre class="result">{result}</pre>
      {/each}
    </div>
  {/if}
</div>

<style>
  .toolrow {
    display: grid;
    justify-items: start;
    min-width: 0;
  }
  .head {
    display: inline-flex;
    align-items: baseline;
    gap: var(--nt-space-2);
    max-width: 100%;
    padding: 2px var(--nt-space-2);
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-secondary);
    text-align: left;
    cursor: pointer;
  }
  .head:hover {
    color: var(--text-primary);
    background: var(--bg-overlay);
  }
  .head:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .chevron {
    flex: none;
    font-size: 10px;
    transition: transform 120ms ease;
  }
  .chevron.open {
    transform: rotate(90deg);
  }
  @media (prefers-reduced-motion: reduce) {
    .chevron {
      transition: none;
    }
  }
  .summary {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }
  /* §17.5 (DESIGN §18.5d): on mobile an overflowing one-line system
   * command (search_contacts · {…}) scrolls horizontally inside its OWN
   * row — the row is the scroll container (the min-width: 0 chain from
   * .turn/.transcript keeps the scroll from leaking wider). NO visual
   * restyle: the 13px monospace face, colors, chevron, padding, hover
   * and focus are untouched — only the overflow behavior changes (a
   * clamped line cannot scroll; the clamp release IS the affordance,
   * disclosed). Desktop keeps today's ellipsis clamp exactly. */
  @media (max-width: 767px) {
    .toolrow {
      overflow-x: auto;
      min-width: 0;
    }
    .head {
      max-width: none;
    }
    .summary {
      overflow: visible;
      text-overflow: clip;
    }
  }
  .panel {
    margin: var(--nt-space-1) 0 var(--nt-space-1) var(--nt-space-5);
    max-width: 100%;
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-card);
    padding: var(--nt-space-2);
    display: grid;
    gap: var(--nt-space-2);
  }
  .panel pre {
    margin: 0;
    font-family: var(--nt-font-mono);
    font-size: 12.5px;
    color: var(--text-primary);
    white-space: pre-wrap;
    word-break: break-word;
    max-height: 240px;
    overflow: auto;
  }
  .panel pre.result {
    padding-top: var(--nt-space-2);
    border-top: 1px solid var(--border-muted);
    color: var(--text-secondary);
  }
</style>
