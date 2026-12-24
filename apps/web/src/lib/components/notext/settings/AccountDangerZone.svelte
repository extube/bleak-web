<script lang="ts">
  /**
   * AccountDangerZone (task 249 — compliance P0): the settings danger
   * block — «Экспорт данных» (the JSON data export downloads through
   * the typed client) and «Удалить аккаунт» (the confirm dialog with
   * the irreversible warning + a TYPED-LOGIN confirmation enabling the
   * red confirm). The delete runs DELETE /api/me {confirm}, then the
   * FULL local cleanup (session, consent, agent-token keys, chats) and
   * the landing redirect. The red accent follows the agent DangerZone
   * pattern (kit dialog machinery, focus trap, Esc; no alert()/confirm()).
   */
  import { tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { focusFirst, cycleTab } from '#lib/components/notext/kit/modal';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import { notext } from '#lib/notext/api';
  import { logoutSession } from '#lib/notext/session';
  import { clearAllAgentTokens } from '#lib/notext/agentTokens';
  import { clearDialogStore } from '#lib/notext/dialogStore';
  import { clearSessions } from '#lib/notext/chatState';

  interface Props {
    login: string;
  }

  let { login }: Props = $props();

  const title = $derived(translate($locale, 'nt.account.danger.title' as MessageKey));
  const desc = $derived(translate($locale, 'nt.account.danger.desc' as MessageKey));
  const exportLabel = $derived(translate($locale, 'nt.account.danger.export' as MessageKey));
  const exportDesc = $derived(translate($locale, 'nt.account.danger.export.desc' as MessageKey));
  const deleteLabel = $derived(translate($locale, 'nt.account.danger.delete' as MessageKey));
  const confirmTitle = $derived(translate($locale, 'nt.account.danger.confirm_title' as MessageKey));
  const confirmBody = $derived(translate($locale, 'nt.account.danger.confirm_body' as MessageKey));
  const typeLabel = $derived(translate($locale, 'nt.account.danger.type' as MessageKey, { login }));
  const confirmDelete = $derived(translate($locale, 'nt.account.danger.confirm_delete' as MessageKey));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));
  const exportFailed = $derived(translate($locale, 'nt.account.danger.export.failed' as MessageKey));
  const deleteFailed = $derived(translate($locale, 'nt.account.danger.delete.failed' as MessageKey));

  let exporting = $state(false);
  let exportError = $state(false);
  let dialogOpen = $state(false);
  let typed = $state('');
  let deleting = $state(false);
  let deleteError = $state(false);
  let dialogEl: HTMLDivElement | null = $state(null);
  let previouslyFocused: HTMLElement | null = $state(null);

  const typedMatches = $derived(typed === login);
  const typedInputId = $derived('nt-account-danger-typed');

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
    deleteError = false;
    dialogOpen = true;
  }

  function closeDialog(): void {
    dialogOpen = false;
  }

  function trapKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      closeDialog();
      return;
    }
    if (event.key === 'Tab' && dialogEl) cycleTab(event, dialogEl);
  }

  /** The export: the typed client fetches the JSON; the download is
   * produced client-side (a Blob object URL) — the file never touches
   * any third party. */
  async function runExport(): Promise<void> {
    exporting = true;
    exportError = false;
    try {
      const data = await notext.exportMe(); // NO bearer — the cookie flows
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'notext-export.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      exportError = true;
    } finally {
      exporting = false;
    }
  }

  /** The deletion: DELETE /api/me {confirm} → the full local cleanup →
   * the landing. logoutSession covers the session + the consent + the
   * active-agent state (its hub call 401s — caught, never traps); the
   * agent-token keys and the chats store are cleared explicitly. */
  async function runDelete(): Promise<void> {
    if (!typedMatches || deleting) return;
    deleting = true;
    deleteError = false;
    try {
      await notext.deleteMe('delete-account'); // NO bearer — the cookie flows
      dialogOpen = false;
      clearAllAgentTokens();
      clearDialogStore(); // the client-owned dialog custody dies with the account
      await logoutSession();
      clearSessions();
      void goto(resolve('/'));
    } catch {
      deleteError = true;
    } finally {
      deleting = false;
    }
  }
</script>

<section class="danger" aria-labelledby="nt-account-danger-title">
  <h2 id="nt-account-danger-title">{title}</h2>
  <p class="block-desc">{desc}</p>

  <div class="row">
    <button type="button" class="btn export" disabled={exporting} onclick={() => void runExport()}>
      <!-- the down-tray export glyph (the owner directive 2026-12-24:
           every settings item carries an icon) -->
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d="M8 7V14M5 11.5l3 3 3-3M2.5 2.5v3h11v-3"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      {#if exporting}<span class="spinner" aria-hidden="true"></span>{/if}
      {exportLabel}
    </button>
    <p class="block-desc">{exportDesc}</p>
  </div>
  {#if exportError}
    <ErrorCard message={exportFailed} retryLabel={translate($locale, 'nt.common.retry' as MessageKey)} onretry={() => void runExport()} />
  {/if}

  <div class="row">
    <button type="button" class="btn delete" onclick={openDialog}>
      <!-- the trash glyph (the owner directive 2026-12-24) -->
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d="M3 4.5h10M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.6a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.6M6.7 7v4.5M9.3 7v4.5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      {deleteLabel}
    </button>
  </div>
</section>
{#if dialogOpen}
  <div class="overlay" role="presentation" onclick={(e) => e.target === e.currentTarget && closeDialog()}>
    <div
      class="dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nt-account-danger-dialog-title"
      bind:this={dialogEl}
      onkeydown={trapKeydown}
    >
      <h3 id="nt-account-danger-dialog-title">{confirmTitle}</h3>
      <p class="dialog-body">{confirmBody}</p>
      <label class="type-label" for={typedInputId}>{typeLabel}</label>
      <input
        id={typedInputId}
        class="type-input"
        type="text"
        autocomplete="off"
        spellcheck="false"
        bind:value={typed}
      />
      {#if deleteError}
        <ErrorCard message={deleteFailed} retryLabel={translate($locale, 'nt.common.retry' as MessageKey)} onretry={() => void runDelete()} />
      {/if}
      <div class="dialog-actions">
        <button type="button" class="btn cancel" onclick={closeDialog}>{cancelLabel}</button>
        <button type="button" class="btn confirm" disabled={!typedMatches || deleting} onclick={() => void runDelete()}>
          {#if deleting}<span class="spinner" aria-hidden="true"></span>{/if}
          {confirmDelete}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  /* the reference danger card (temp/reference-profile-agent.jpg): the
     red left accent, the red heading, the outlined red button */
  .danger {
    display: grid;
    gap: var(--nt-space-3);
    padding: var(--nt-space-5);
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-left: 3px solid var(--nt-profile-danger);
    border-radius: 16px;
  }
  h2 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 17px;
    font-weight: 700;
    color: var(--nt-profile-danger);
  }
  .row {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    padding: 8px 14px;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .btn.export {
    border: 1px solid var(--nt-profile-border);
    background: transparent;
    color: var(--text-primary);
  }
  .btn.export:hover,
  .btn.export:focus-visible {
    border-color: var(--text-secondary);
  }
  .btn.delete,
  .btn.confirm {
    border: 1px solid var(--nt-profile-danger);
    background: transparent;
    color: var(--nt-profile-danger);
  }
  .btn.delete:hover,
  .btn.delete:focus-visible,
  .btn.confirm:not(:disabled):hover {
    background: var(--nt-profile-danger);
    color: var(--nt-on-accent);
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .btn:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .spinner {
    width: 12px;
    height: 12px;
    border: 2px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: grid;
    place-items: center;
    background: rgb(0 0 0 / 0.55);
  }
  .dialog {
    width: min(420px, calc(100vw - 32px));
    display: grid;
    gap: var(--nt-space-3);
    padding: var(--nt-space-5);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
    background: var(--bg-surface, var(--bg-canvas));
  }
  .dialog h3 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    color: var(--text-primary);
  }
  .dialog-body {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-secondary);
  }
  .type-label {
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-primary);
  }
  .type-input {
    padding: 8px 10px;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    background: transparent;
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 13px;
  }
  .type-input:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
  }
  .dialog-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--nt-space-2);
  }
  .btn.cancel {
    border: 1px solid var(--border-default);
    background: transparent;
    color: var(--text-primary);
  }
</style>
