<script lang="ts">
  /**
   * Composer (DESIGN §10, §4.3.4): the one composer for states B and C —
   * a rounded 12px panel on `--bg-overlay`; textarea autosize ≤6 rows;
   * Enter sends / Shift+Enter newlines (IME-composition guarded); Send
   * (blue filled) disabled when empty/whitespace or in-flight; the
   * attachment button is visible-DISABLED with the v1 tooltip
   * (aria-disabled + title + sr-only note). The value is $bindable: the
   * caller clears it after a successful send and it survives failures
   * (the unsent text is never lost).
   */
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    agentName: string;
    busy?: boolean;
    onsend: (message: string) => void;
    value?: string;
  }

  let { agentName, busy = false, onsend, value = $bindable('') }: Props = $props();

  let textarea: HTMLTextAreaElement | null = $state(null);

  const placeholder = $derived(translate($locale, 'nt.chat.placeholder', { name: agentName }));
  const ariaLabel = $derived(translate($locale, 'nt.chat.aria', { name: agentName }));
  const helpText = $derived(translate($locale, 'nt.chat.help'));
  const sendLabel = $derived(translate($locale, 'nt.chat.send'));
  const attachTooltip = $derived(translate($locale, 'nt.chat.attachment.tooltip'));

  /** ≤6 text rows (15px × 1.5 line-height ≈ 135px). */
  const MAX_TEXTAREA_HEIGHT = 135;

  function autosize(): void {
    if (textarea === null) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }

  const canSend = $derived(value.trim() !== '' && !busy);

  function submit(): void {
    if (!canSend) return;
    onsend(value.trim());
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter') return;
    // IME-composition guard: Enter while composing picks the candidate,
    // never sends (DESIGN §4.3.4).
    if (event.isComposing || event.keyCode === 229) return;
    if (event.shiftKey) return; // Shift+Enter inserts a newline
    event.preventDefault();
    submit();
  }

  function handleInput(): void {
    autosize();
  }
</script>

<div class="composer">
  <textarea
    bind:this={textarea}
    bind:value
    onkeydown={handleKeydown}
    oninput={handleInput}
    rows="1"
    {placeholder}
    aria-label={ariaLabel}
    aria-describedby="nt-composer-help"
    disabled={busy}
  ></textarea>
  <span class="sr-only" id="nt-composer-help">{helpText}</span>
  <div class="actions">
    <button
      type="button"
      class="attach"
      aria-disabled="true"
      title={attachTooltip}
      onclick={(event) => event.preventDefault()}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d="M11.5 4.5 5.6 10.4a2 2 0 0 0 2.8 2.8l5.4-5.3a3.5 3.5 0 0 0-5-5L3.6 8.2"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linecap="round"
        />
      </svg>
      <span class="sr-only">{attachTooltip}</span>
    </button>
    <button type="button" class="send" disabled={!canSend} aria-label={sendLabel} onclick={submit}>
      {#if busy}
        <span class="spinner" aria-hidden="true"></span>
      {:else}
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path
            d="M2.5 8h10M9 4.5 12.5 8 9 11.5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      {/if}
    </button>
  </div>
</div>

<style>
  .composer {
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
    padding: 10px;
    display: grid;
    gap: var(--nt-space-2);
  }
  .composer:focus-within {
    border-color: var(--accent-blue);
    box-shadow: var(--nt-focus-ring);
  }
  textarea {
    resize: none;
    border: none;
    background: transparent;
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    /* 16px — the iOS auto-zoom guard: Safari zooms the viewport on
     * focus for any input/textarea smaller than 16px, and the zoom+pan
     * moves every layout-anchored fixed layer (the level 2 composer
     * block jumped out of the screen — the owner's 2026-12-10 report
     * and the /viewchat probe round). 15px → 16px, near-identical. */
    font-size: 16px;
    line-height: 1.5;
    min-height: 22px;
    max-height: 135px;
    overflow-y: auto;
    padding: 0;
    /* The composer gesture never scrolls the page behind it (the
     * reported Session-screen bug): the textarea is a scroll container
     * of its own (≤6 rows); without `contain` a wheel/touch gesture over
     * it chains into the nearest scrollable ancestor — the harness pane —
     * and moves the whole main block. `contain` dead-ends the chain at
     * the textarea. */
    overscroll-behavior: contain;
  }
  textarea:focus {
    outline: none;
  }
  textarea::placeholder {
    color: var(--text-tertiary);
  }
  textarea:disabled {
    opacity: 0.55;
  }
  .actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .attach {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    opacity: 0.55;
    cursor: default;
  }
  .send {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 36px;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-3);
    /* the muted slate send button (the 2026-12-24 harness references,
     * bottom-right muted slate) — the fallback keeps the §6 blue fill for
     * any out-of-scope render. */
    background: var(--nt-send, var(--accent-blue));
    border: 1px solid transparent;
    border-radius: var(--nt-radius-input);
    color: var(--nt-on-accent);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .send:hover:not(:disabled) {
    background: color-mix(in srgb, var(--nt-send, var(--accent-blue)) 88%, var(--nt-on-accent));
  }
  .send:disabled {
    opacity: 0.55;
    cursor: default;
  }
  .send:focus-visible,
  .attach:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .spinner {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid color-mix(in srgb, var(--nt-on-accent) 35%, transparent);
    border-top-color: var(--nt-on-accent);
    animation: nt-spin 0.8s linear infinite;
  }
  @keyframes nt-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 1.6s;
    }
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  /* 40px touch controls on small viewports (DESIGN §2.4) */
  @media (max-width: 767px) {
    .send {
      min-height: var(--nt-control-h-touch);
    }
  }
</style>
