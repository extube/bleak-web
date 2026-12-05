<script lang="ts">
  /**
   * JsonModal (DESIGN §10, TZ §I3): the "View JSON" modal — a dialog with
   * the pretty-printed JSON in a monospace block. §17.1: the scrollable
   * pre is the INNER element of a position:relative wrapper; the
   * IconCopyButton is absolutely positioned against the wrapper
   * (bottom-right, z-index 1) so it stays PINNED while the JSON scrolls
   * under it (overlap accepted; the pass-1 40px padding reservation is
   * gone). Traps focus, closes on Esc, returns focus to the opener (§7).
   * No fetch, no storage (TZ §I3).
   */
  import { tick } from 'svelte';
  import { locale, translate } from '#lib/i18n/locale';
  import { focusFirst, cycleTab } from './modal';
  import IconCopyButton from './IconCopyButton.svelte';

  interface Props {
    open?: boolean;
    title: string;
    /** The value rendered pretty-printed (JSON.stringify, 2-space). */
    value: unknown;
    /** Optional pretty-print toggle is caller-side; pass false for raw. */
    closeLabel?: string;
    onclose?: () => void;
  }

  let { open = $bindable(false), title, value, closeLabel = '', onclose }: Props = $props();

  let dialogEl: HTMLDivElement | null = $state(null);
  let previouslyFocused: HTMLElement | null = null;

  const closeText = $derived(closeLabel || translate($locale, 'nt.common.close'));
  const json = $derived(JSON.stringify(value, null, 2) ?? '');

  $effect(() => {
    if (open) {
      previouslyFocused = document.activeElement as HTMLElement | null;
      void tick().then(() => {
        if (dialogEl) focusFirst(dialogEl);
      });
      return () => {
        previouslyFocused?.focus?.();
        previouslyFocused = null;
      };
    }
  });

  function close(): void {
    open = false;
    onclose?.();
  }

  function trapKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (dialogEl) cycleTab(event, dialogEl);
  }
</script>

{#if open}
  <div class="scrim">
    <div
      class="dialog"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabindex="-1"
      bind:this={dialogEl}
      onkeydown={trapKeydown}
    >
      <h2>{title}</h2>
      <!-- §17.1: the wrapper never scrolls — the copy slot pins to it -->
      <div class="code-wrap">
        <pre class="json">{json}</pre>
        <span class="copy-slot"><IconCopyButton value={json} /></span>
      </div>
      <div class="actions">
        <button type="button" class="close" onclick={close}>{closeText}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    background: color-mix(in srgb, var(--bg-canvas) 65%, transparent);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--nt-space-5);
    z-index: 40;
  }
  .dialog {
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
    box-shadow: var(--nt-shadow-modal);
    padding: var(--nt-space-5);
    max-width: 560px;
    width: 100%;
    display: grid;
    gap: var(--nt-space-4);
  }
  .dialog h2 {
    font-family: var(--nt-font-sans);
    font-size: 20px;
    margin: 0;
    color: var(--text-primary);
  }
  .code-wrap {
    /* §17.1: the positioning ancestor is a NON-scrolling wrapper — the
       pre scrolls inside it, the copy slot pins to the wrapper. */
    position: relative;
  }
  .json {
    /* terminal-honest where it shows machine things (Concept §6) */
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-secondary);
    background: var(--bg-canvas);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-card);
    padding: var(--nt-space-3);
    margin: 0;
    max-height: 50vh;
    overflow: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .copy-slot {
    /* §17.1: pinned to the wrapper's bottom-right; content scrolls UNDER
       it (overlap accepted) — z-index 1 keeps it above the scrolled text */
    position: absolute;
    right: var(--nt-space-2);
    bottom: var(--nt-space-2);
    z-index: 1;
    display: inline-flex;
  }
  .actions {
    display: flex;
    justify-content: flex-end;
  }
  button {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    color: var(--text-primary);
  }
  button:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  button:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
