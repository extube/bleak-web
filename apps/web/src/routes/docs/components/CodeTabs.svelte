<script lang="ts">
  /**
   * CodeTabs — a tabbed code block with line numbers and a one-click
   * copy button. Tabs come from docsData.ts (static, trusted strings);
   * the code is highlighted by highlight.ts (escape-by-construction),
   * so the single {@html} below never sees raw user content.
   */
  import { highlight } from '../highlight';
  import type { Sample } from '../docsData';

  interface Props {
    tabs: Sample[];
    /** Optional caption above the block. */
    title?: string;
  }

  let { tabs, title }: Props = $props();

  /** Index of the open tab. */
  let active = $state(0);
  /** Transient "Copied" state on the copy button. */
  let copied = $state(false);

  const current = $derived(
    // Index access is `| undefined` under noUncheckedIndexedAccess —
    // the tab list is static and non-empty, so the cast is sound.
    tabs[Math.min(active, tabs.length - 1)] as Sample
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(current.code);
      copied = true;
      setTimeout(() => (copied = false), 1600);
    } catch {
      // Clipboard may be unavailable (permissions / non-secure context) —
      // the code is fully selectable as plain text, so we just ignore it.
    }
  }
</script>

<div class="code-tabs">
  {#if title}<div class="caption">{title}</div>{/if}
  <div class="bar">
    <div class="tabs" role="tablist">
      {#each tabs as tab, i (tab.label + i)}
        <button
          type="button"
          role="tab"
          aria-selected={i === active}
          class:active={i === active}
          onclick={() => (active = i)}
        >
          {tab.label}
        </button>
      {/each}
    </div>
    <button type="button" class="copy" onclick={copy} aria-label="Copy code to clipboard">
      {copied ? 'Copied ✓' : 'Copy'}
    </button>
  </div>
  <!-- eslint-disable svelte/no-at-html-tags — highlight() output is
       escape-by-construction (see highlight.ts); static trusted input. -->
  <pre><code>{@html highlight(current.code, current.lang)}</code></pre>
  <!-- eslint-enable svelte/no-at-html-tags -->
</div>

<style>
  .code-tabs {
    border: 1px solid var(--docs-border);
    border-radius: 10px;
    background: var(--docs-bg-raised);
    overflow: hidden;
  }
  .caption {
    padding: 10px 14px 0;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: var(--docs-text-muted);
  }
  .bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 10px 0;
    border-bottom: 1px solid var(--docs-border);
  }
  .tabs {
    display: flex;
    gap: 2px;
    flex-wrap: wrap;
  }
  .tabs button {
    border: none;
    background: transparent;
    color: var(--docs-text-muted);
    font-size: 12px;
    font-weight: 600;
    padding: 6px 10px;
    border-radius: 6px 6px 0 0;
    cursor: pointer;
  }
  .tabs button:hover {
    color: var(--docs-text);
  }
  .tabs button.active {
    color: var(--docs-accent);
    background: var(--docs-bg);
  }
  .copy {
    border: 1px solid var(--docs-border);
    background: transparent;
    color: var(--docs-text-muted);
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 6px;
    cursor: pointer;
    white-space: nowrap;
  }
  .copy:hover {
    color: var(--docs-text);
    border-color: var(--docs-accent);
  }
  pre {
    margin: 0;
    padding: 12px 0;
    overflow-x: auto;
    background: var(--docs-bg);
  }
  code {
    display: block;
    font-family: var(--docs-mono);
    font-size: 12.5px;
    line-height: 1.65;
    counter-reset: line;
  }
  /* Line numbers: each .line renders its counter before the code. */
  :global(code .line) {
    display: block;
    counter-increment: line;
    padding: 0 14px 0 44px;
    position: relative;
  }
  :global(code .line::before) {
    content: counter(line);
    position: absolute;
    left: 0;
    width: 32px;
    text-align: right;
    color: var(--docs-border-strong);
    user-select: none;
  }
  /* Token colors — muted, high-contrast dark palette. */
  :global(.tok-cmt) {
    color: #6b7280;
    font-style: italic;
  }
  :global(.tok-str) {
    color: #9ecbff;
  }
  :global(.tok-kw) {
    color: #c4b5fd;
  }
  :global(.tok-num) {
    color: #f0b37e;
  }
</style>
