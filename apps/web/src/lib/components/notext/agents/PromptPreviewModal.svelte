<script lang="ts">
  /**
   * PromptPreviewModal (DESIGN §4.5 §3): the "Preview assembled prompt"
   * modal — the assembled prompt in a monospace pre + the token count
   * (secondary). Kit-styled dialog: focus trap, Esc closes, focus returns
   * to the opener (§2.9). The load happens on open through the page's
   * injected loader (components never fetch, TZ §I3).
   */
  import { tick } from 'svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { focusFirst, cycleTab } from '#lib/components/notext/kit/modal';

  interface Props {
    open?: boolean;
    load: (lang?: string) => Promise<{ prompt?: string; tokens?: number }>;
    onclose?: () => void;
  }

  let { open = $bindable(false), load, onclose }: Props = $props();

  const title = $derived(translate($locale, 'nt.agents.files.prompt_title' as MessageKey));
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const errorLabel = $derived(translate($locale, 'nt.common.error.generic' as MessageKey));
  const closeLabel = $derived(translate($locale, 'nt.common.close' as MessageKey));

  let dialogEl: HTMLDivElement | null = $state(null);
  let previouslyFocused: HTMLElement | null = $state(null);
  let phase: 'loading' | 'ready' | 'error' = $state('loading');
  let prompt = $state('');
  let tokens: number | null = $state(null);

  const tokensText = $derived(
    tokens === null ? '' : translate($locale, 'nt.agents.files.tokens' as MessageKey, { n: String(tokens) })
  );

  $effect(() => {
    if (!open) return;
    previouslyFocused = document.activeElement as HTMLElement | null;
    void tick().then(() => {
      if (dialogEl) focusFirst(dialogEl);
    });
    void load()
      .then((preview) => {
        prompt = preview.prompt ?? '';
        tokens = typeof preview.tokens === 'number' ? preview.tokens : null;
        phase = 'ready';
      })
      .catch(() => {
        phase = 'error';
      });
    return () => {
      previouslyFocused?.focus?.();
      previouslyFocused = null;
      phase = 'loading';
      prompt = '';
      tokens = null;
    };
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
      {#if phase === 'loading'}
        <p class="note">{loadingLabel}</p>
      {:else if phase === 'error'}
        <p class="note error" role="alert">{errorLabel}</p>
      {:else}
        <pre class="prompt">{prompt}</pre>
        {#if tokensText !== ''}
          <p class="tokens">{tokensText}</p>
        {/if}
      {/if}
      <div class="actions">
        <button type="button" class="close" onclick={close}>{closeLabel}</button>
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
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
  }
  .note.error {
    color: var(--danger);
  }
  .prompt {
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
  .tokens {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .actions {
    display: flex;
    justify-content: flex-end;
  }
  .close {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    cursor: pointer;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    color: var(--text-primary);
  }
  .close:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .close:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
