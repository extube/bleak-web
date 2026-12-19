<script lang="ts">
  import { tick } from 'svelte';
  import { focusFirst, cycleTab } from './modal';
  /**
   * ConfirmDialog (DESIGN §10, TZ §I3): the notext confirm dialog — scrim +
   * centered card on the notext tokens. Traps focus, closes on Esc, and
   * returns focus to the opener (§7). Labels are i18n copy passed by the
   * caller (all harness copy lives in the dictionaries — TZ §I2); callers
   * typically pass nt.common.cancel as the cancel label.
   */
  interface Props {
    open?: boolean;
    title: string;
    body: string;
    confirmLabel: string;
    cancelLabel: string;
    /** Destructive confirmations (delete agent, revoke token). */
    danger?: boolean;
    onconfirm?: () => void;
    oncancel?: () => void;
  }

  let {
    open = $bindable(false),
    title,
    body,
    confirmLabel,
    cancelLabel,
    danger = false,
    onconfirm,
    oncancel
  }: Props = $props();

  let dialogEl: HTMLDivElement | null = $state(null);
  let previouslyFocused: HTMLElement | null = null;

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

  function close(cancel: boolean): void {
    open = false;
    if (cancel) oncancel?.();
  }

  function trapKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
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
      <p>{body}</p>
      <div class="actions">
        <button type="button" class="cancel" onclick={() => close(true)}>{cancelLabel}</button>
        <button
          type="button"
          class="confirm"
          class:danger
          onclick={() => {
            close(false);
            onconfirm?.();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .scrim {
    position: fixed;
    inset: 0;
    /* the §2.3 scrim — mixed from the canvas token, no raw colors here */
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
    max-width: 420px;
    width: 100%;
  }
  .dialog h2 {
    font-family: var(--nt-font-sans);
    font-size: 20px;
    margin: 0 0 var(--nt-space-3);
    color: var(--text-primary);
  }
  .dialog p {
    margin: 0 0 var(--nt-space-5);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .actions {
    display: flex;
    gap: var(--nt-space-3);
  }
  button {
    flex: 1;
    min-height: var(--nt-control-h);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .cancel {
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    color: var(--text-primary);
  }
  .confirm {
    background: var(--accent-green);
    border: 1px solid transparent;
    color: var(--nt-on-accent);
  }
  .confirm:hover {
    background: var(--accent-green-hover);
  }
  /* danger = the §2.4 bordered-red variant */
  .confirm.danger {
    background: transparent;
    border: 1px solid var(--border-default);
    color: var(--danger);
  }
  .confirm.danger:hover {
    background: color-mix(in srgb, var(--danger) 12%, transparent);
  }
</style>
