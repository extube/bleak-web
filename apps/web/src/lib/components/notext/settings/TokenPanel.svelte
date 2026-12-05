<script lang="ts">
  /**
   * TokenPanel (DESIGN §4.6 §1, §10, §13.2, TZ §8.5): the agent-token
   * custody card — the masked display (`a2h_` + dots ONLY, via the kit
   * MaskedToken; the caption's once-only note) and the LIVE lifecycle
   * row: Renew (green, confirm) / Revoke (danger, confirm) / Forget
   * token (danger, confirm — local-only). The paste-restore field is
   * REMOVED (§13.2.2); the /harness/token deep-link focus retargets to
   * the Renew button (the panel's primary action). The confirm dialogs
   * are the kit ConfirmDialog (focus-trapped, Esc, focus return). The
   * parent owns the API calls and passes a mapped inline error back;
   * this component never fetches and never touches storage (TZ §I3).
   */
  import { tick } from 'svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { maskAgentLine } from '#lib/notext/agentTokens';
  import MaskedToken from '#lib/components/notext/kit/MaskedToken.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  interface Props {
    /** A token is stored in this browser (masked display vs the none line). */
    tokenPresent: boolean;
    /** The server-side token was revoked — the masked line flips to the
     * "Invalidated on the server…" note (the local copy is kept but dead). */
    serverInvalidated: boolean;
    /** A lifecycle call is in flight (buttons disabled). */
    saving: boolean;
    /** The parent's mapped inline error (404 → gone copy; network →
     * generic; unexpected → the server's human message + code). */
    error: { message: string; code: string } | null;
    onrenew: () => void;
    onrevoke: () => void;
    onforget: () => void;
    /** Deep-link focus (/harness/token): the Renew button — the panel's
     * primary remaining action (§13.2.2) — takes focus once. */
    focusRenew?: boolean;
  }

  let {
    tokenPresent,
    serverInvalidated,
    saving,
    error,
    onrenew,
    onrevoke,
    onforget,
    focusRenew = false
  }: Props = $props();

  // --- i18n ---------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.settings.token.title' as MessageKey));
  const maskedLabel = $derived(translate($locale, 'nt.settings.token.masked_label' as MessageKey));
  const maskedNote = $derived(translate($locale, 'nt.settings.token.masked_note' as MessageKey));
  const noneLabel = $derived(translate($locale, 'nt.settings.token.none' as MessageKey));
  const revokedLabel = $derived(translate($locale, 'nt.settings.revoke.done' as MessageKey));
  const renewLabel = $derived(translate($locale, 'nt.settings.renew' as MessageKey));
  const renewTitle = $derived(translate($locale, 'nt.settings.renew.confirm.title' as MessageKey));
  const renewBody = $derived(translate($locale, 'nt.settings.renew.confirm.body' as MessageKey));
  const revokeLabel = $derived(translate($locale, 'nt.settings.revoke' as MessageKey));
  const revokeBody = $derived(translate($locale, 'nt.settings.revoke.confirm' as MessageKey));
  const forgetLabel = $derived(translate($locale, 'nt.settings.forget' as MessageKey));
  const forgetBody = $derived(translate($locale, 'nt.settings.forget.confirm' as MessageKey));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));

  // --- the confirm dialogs -----------------------------------------------------
  type ConfirmKind = 'renew' | 'revoke' | 'forget' | null;
  let confirmOpen = $state(false);
  let confirmKind: ConfirmKind = $state(null);
  const confirmBody = $derived(
    confirmKind === 'renew' ? renewBody : confirmKind === 'revoke' ? revokeBody : forgetBody
  );

  function openConfirm(kind: Exclude<ConfirmKind, null>): void {
    confirmKind = kind;
    confirmOpen = true;
  }

  function runConfirm(): void {
    const kind = confirmKind;
    confirmKind = null;
    if (kind === 'renew') onrenew();
    else if (kind === 'revoke') onrevoke();
    else if (kind === 'forget') onforget();
  }

  // --- deep-link focus: the Renew button takes focus once (/harness/token,
  // --- §13.2.2 — the paste field it retargets away from is gone) -----------
  let renewBtn: HTMLButtonElement | null = $state(null);
  let focusedOnce = false;

  $effect(() => {
    if (focusRenew && !focusedOnce) {
      focusedOnce = true;
      void tick().then(() => renewBtn?.focus());
    }
  });
</script>

<section class="panel" id="token" aria-labelledby="nt-settings-token-title">
  <h2 class="panel-title" id="nt-settings-token-title">{title}</h2>

  {#if tokenPresent && !serverInvalidated}
    <div class="masked-row">
      <MaskedToken masked={maskAgentLine()} />
      <p class="caption strong">{maskedLabel}</p>
      <p class="caption">{maskedNote}</p>
    </div>
  {:else if tokenPresent && serverInvalidated}
    <div class="masked-row">
      <p class="revoked" role="status">{revokedLabel}</p>
    </div>
  {:else}
    <div class="masked-row">
      <p class="caption strong">{noneLabel}</p>
    </div>
  {/if}

  {#if error !== null}
    <ErrorCard message={error.message} code={error.code} />
  {/if}

  <div class="lifecycle">
    <button
      type="button"
      id="nt-settings-renew"
      class="btn renew"
      bind:this={renewBtn}
      onclick={() => openConfirm('renew')}
      disabled={saving}
    >
      {renewLabel}
    </button>
    <button type="button" class="btn danger" onclick={() => openConfirm('revoke')} disabled={saving}>
      {revokeLabel}
    </button>
    <button type="button" class="btn danger" onclick={() => openConfirm('forget')} disabled={saving}>
      {forgetLabel}
    </button>
  </div>
</section>

<ConfirmDialog
  bind:open={confirmOpen}
  title={renewTitle}
  body={confirmBody}
  confirmLabel={confirmKind === 'renew'
    ? renewLabel
    : confirmKind === 'revoke'
      ? revokeLabel
      : forgetLabel}
  cancelLabel={cancelLabel}
  danger={confirmKind === 'revoke' || confirmKind === 'forget'}
  onconfirm={runConfirm}
  oncancel={() => (confirmKind = null)}
/>

<style>
  .panel {
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .masked-row {
    display: grid;
    gap: var(--nt-space-1);
    justify-items: start;
  }
  .caption {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .caption.strong {
    color: var(--text-primary);
  }
  .revoked {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--warning);
    line-height: 1.5;
  }
  .lifecycle {
    display: flex;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .btn {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .btn:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .btn:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .renew {
    background: var(--accent-green);
    color: var(--nt-on-accent);
    border: none;
  }
  .renew:hover:not(:disabled) {
    background: var(--accent-green-hover);
  }
  .danger {
    background: transparent;
    border: 1px solid var(--danger);
    color: var(--danger);
    font-weight: 500;
  }
  .danger:hover:not(:disabled) {
    background: color-mix(in srgb, var(--danger) 12%, transparent);
  }
  @media (max-width: 480px) {
    .lifecycle {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
