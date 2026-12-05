<script lang="ts">
  /**
   * PromptPreviewModal (DESIGN §4.5 §3, §13.1.5): the "Preview persona
   * prompt" modal — the USER's persona prompt only (system prompts
   * excluded). No API change: the modal assembles client-side from
   * IDENTITY.md → SOUL.md → SKILL.md (the documented order; the seeded
   * prompts/system-<lang>.md files and the profiles block are dropped),
   * joined with one blank line, in the monospace pre. The endpoint's
   * {tokens} count covers the full assembly — it is dropped here (an
   * invented estimate would be dishonest). §17.1: the scrollable pre is
   * the INNER element of a position:relative wrapper; the IconCopyButton
   * is absolutely positioned against the wrapper (bottom-right, z-index
   * 1) so it stays PINNED while the prompt scrolls under it (overlap
   * accepted; the pass-1 40px padding reservation is gone). Kit-styled
   * dialog: focus trap, Esc closes, focus returns to the opener (§2.9).
   * The load happens on open through the page's injected per-file loader
   * (components never fetch, TZ §I3).
   */
  import { tick } from 'svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { focusFirst, cycleTab } from '#lib/components/notext/kit/modal';
  import IconCopyButton from '#lib/components/notext/kit/IconCopyButton.svelte';
  import type { AgentFile } from '@bleak/api-client/notext';

  interface Props {
    open?: boolean;
    /** GET …/files/{path} (content included) — the page wires the token. */
    load: (path: string) => Promise<AgentFile>;
    onclose?: () => void;
  }

  let { open = $bindable(false), load, onclose }: Props = $props();

  /** The pinned persona assembly order (DESIGN §13.1.5): IDENTITY → SOUL → SKILL. */
  const PROMPT_PATHS: readonly string[] = ['IDENTITY.md', 'SOUL.md', 'SKILL.md'];

  const title = $derived(translate($locale, 'nt.agents.files.prompt_title' as MessageKey));
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const errorLabel = $derived(translate($locale, 'nt.common.error.generic' as MessageKey));
  const closeLabel = $derived(translate($locale, 'nt.common.close' as MessageKey));

  let dialogEl: HTMLDivElement | null = $state(null);
  let previouslyFocused: HTMLElement | null = $state(null);
  let phase: 'loading' | 'ready' | 'error' = $state('loading');
  let prompt = $state('');

  $effect(() => {
    if (!open) return;
    previouslyFocused = document.activeElement as HTMLElement | null;
    void tick().then(() => {
      if (dialogEl) focusFirst(dialogEl);
    });
    void loadPersona();
    return () => {
      previouslyFocused?.focus?.();
      previouslyFocused = null;
      phase = 'loading';
      prompt = '';
    };
  });

  /** The persona-only assembly: the three files in the pinned order,
   * joined with one blank line. Any failure → the error phase. */
  async function loadPersona(): Promise<void> {
    try {
      const parts: string[] = [];
      for (const path of PROMPT_PATHS) {
        const file = await load(path);
        parts.push(file.content);
      }
      prompt = parts.join('\n\n');
      phase = 'ready';
    } catch {
      phase = 'error';
    }
  }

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
        <!-- §17.1: the wrapper never scrolls — the copy slot pins to it -->
        <div class="code-wrap">
          <pre class="prompt">{prompt}</pre>
          <span class="copy-slot"><IconCopyButton value={prompt} /></span>
        </div>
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
  .code-wrap {
    /* §17.1: the positioning ancestor is a NON-scrolling wrapper — the
       pre scrolls inside it, the copy slot pins to the wrapper. */
    position: relative;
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
