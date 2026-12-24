<script lang="ts">
  /**
   * DangerZone (DESIGN §4.5 §6): the separated, danger-accented panel —
   * "Delete agent" (danger bordered) → the confirm dialog with the
   * cascade warning + a TYPED-SLUG confirmation that enables the red
   * confirm. The page's onDelete runs DELETE /api/me/agents/{id}, clears
   * the local keys and navigates (state A); a 404 maps to
   * nt.agents.danger.gone. Kit dialog machinery (focus trap, Esc); no
   * alert()/confirm() anywhere (TZ §I7).
   */
  import { tick } from 'svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { focusFirst, cycleTab } from '#lib/components/notext/kit/modal';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  interface Props {
    agentId: string;
    slug: string;
    name: string;
    onDelete: () => Promise<void>;
  }

  let { agentId, slug, name, onDelete }: Props = $props();

  const title = $derived(translate($locale, 'nt.agents.danger.title' as MessageKey));
  const deleteLabel = $derived(translate($locale, 'nt.agents.danger.delete' as MessageKey));
  const confirmTitle = $derived(
    translate($locale, 'nt.agents.danger.confirm_title' as MessageKey)
  );
  const confirmBody = $derived(
    translate($locale, 'nt.agents.danger.confirm_body' as MessageKey, {
      name,
      slug
    })
  );
  const typeLabel = $derived(
    translate($locale, 'nt.agents.danger.type' as MessageKey, { slug })
  );
  const confirmDelete = $derived(
    translate($locale, 'nt.agents.danger.confirm_delete' as MessageKey)
  );
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));
  const goneLabel = $derived(translate($locale, 'nt.agents.danger.gone' as MessageKey));
  // UI26-02 (§26.2.1): the block-description footer.
  const desc = $derived(translate($locale, 'nt.agents.danger.desc' as MessageKey));

  let dialogOpen = $state(false);
  let typed = $state('');
  let deleting = $state(false);
  let deleteError: { message: string; code: string } | null = $state(null);
  let dialogEl: HTMLDivElement | null = $state(null);
  let previouslyFocused: HTMLElement | null = $state(null);

  const typedMatches = $derived(typed === slug);
  const typedInputId = $derived(`nt-agents-danger-typed-${agentId}`);

  $effect(() => {
    if (!dialogOpen) return;
    previouslyFocused = document.activeElement as HTMLElement | null;
    void tick().then(() => {
      if (dialogEl) focusFirst(dialogEl);
    });
    return () => {
      previouslyFocused?.focus?.();
      previouslyFocused = null;
    };
  });

  function openDialog(): void {
    typed = '';
    deleteError = null;
    dialogOpen = true;
  }

  function closeDialog(): void {
    dialogOpen = false;
  }

  function trapKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog();
      return;
    }
    if (dialogEl) cycleTab(event, dialogEl);
  }

  async function runDelete(): Promise<void> {
    if (!typedMatches || deleting) return;
    deleting = true;
    deleteError = null;
    try {
      await onDelete();
      closeDialog(); // the page navigates to /harness (state A)
    } catch (error) {
      // 404 → the gone copy (+ the page refreshes me); else the verbatim
      // server message (TZ §I5).
      const code = apiCode(error);
      deleteError = {
        message: code === 'not_found' ? goneLabel : humanMessage(error),
        code: code ?? ''
      };
    }
    deleting = false;
  }

  function apiCode(error: unknown): string | null {
    if (
      error instanceof Error &&
      error.name === 'NotextApiError' &&
      typeof (error as unknown as { code?: unknown }).code === 'string'
    ) {
      return (error as unknown as { code: string }).code;
    }
    return null;
  }

  function humanMessage(error: unknown): string {
    if (
      error instanceof Error &&
      !(error instanceof TypeError) &&
      error.name === 'NotextApiError'
    ) {
      const match = /^notext-node \d+ \(([^)]*)\) on [^:]+: (.*)$/s.exec(error.message);
      return match !== null ? match[2] ?? error.message : error.message;
    }
    return translate($locale, 'nt.common.error.generic' as MessageKey);
  }
</script>

<section class="danger" aria-labelledby="nt-agents-danger-title">
  <h2 class="panel-title" id="nt-agents-danger-title">{title}</h2>
  <button type="button" class="delete" onclick={openDialog}>{deleteLabel}</button>
  {#if deleteError !== null}
    <ErrorCard message={deleteError.message} code={deleteError.code} />
  {/if}
  <!-- UI26-02 (§26.2.1): the block-description footer — the block shell's
       last child (purely additive, muted small text) -->
  <p class="block-desc">{desc}</p>
</section>

{#if dialogOpen}
  <div class="scrim">
    <div
      class="dialog"
      role="dialog"
      aria-modal="true"
      aria-label={confirmTitle}
      tabindex="-1"
      bind:this={dialogEl}
      onkeydown={trapKeydown}
    >
      <h2>{confirmTitle}</h2>
      <p class="warning">{confirmBody}</p>
      <div class="field">
        <label class="field-label" for={typedInputId}>{typeLabel}</label>
        <input
          id={typedInputId}
          class="input mono"
          type="text"
          bind:value={typed}
          autocomplete="off"
          spellcheck="false"
          disabled={deleting}
        />
      </div>
      <div class="actions">
        <button type="button" class="cancel" onclick={closeDialog} disabled={deleting}>
          {cancelLabel}
        </button>
        <button
          type="button"
          class="confirm"
          disabled={!typedMatches || deleting}
          onclick={() => void runDelete()}
        >
          {confirmDelete}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .danger {
    display: grid;
    gap: var(--nt-space-4);
    justify-items: stretch;
    padding: var(--nt-space-5);
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-left: 3px solid var(--nt-profile-danger);
    border-radius: 16px;
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 17px;
    font-weight: 700;
    color: var(--nt-profile-danger);
  }
  /* the reference outlined red button — full-width */
  .delete {
    min-height: 46px;
    width: 100%;
    padding: 0 var(--nt-space-5);
    background: transparent;
    border: 1px solid var(--nt-profile-danger);
    border-radius: 12px;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--nt-profile-danger);
    cursor: pointer;
  }
  .delete:hover {
    background: color-mix(in srgb, var(--nt-profile-danger) 12%, transparent);
  }
  .delete:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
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
    max-width: 460px;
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
  .warning {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .field {
    display: grid;
    gap: var(--nt-space-1);
  }
  .field-label {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .mono {
    font-family: var(--nt-font-mono);
  }
  .input {
    height: var(--nt-control-h);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    color: var(--text-primary);
    font-size: 13px;
  }
  .input:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .actions {
    display: flex;
    gap: var(--nt-space-3);
  }
  .actions button {
    flex: 1;
    min-height: var(--nt-control-h);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .actions button:focus-visible {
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
    /* the red confirm — enabled ONLY by the typed slug */
    background: transparent;
    border: 1px solid var(--danger);
    color: var(--danger);
  }
  .confirm:hover:not(:disabled) {
    background: color-mix(in srgb, var(--danger) 12%, transparent);
  }
  .confirm:disabled {
    opacity: 0.5;
    cursor: default;
  }
  /* UI26-02 (§26.2.1): the block-description footer — the muted warning
     caption (the reference), the block shell's last child */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--nt-profile-muted);
    line-height: 1.6;
  }
</style>
