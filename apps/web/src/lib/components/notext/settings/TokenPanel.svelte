<script lang="ts">
  /**
   * TokenPanel (DESIGN §4.6 §1, §10, §13.2, TZ §8.5; §18.3; §20.2): the
   * agent-token custody card — the masked display (`a2h_` + dots ONLY, via
   * the kit MaskedToken; the caption's once-only note), the §20.2 head
   * row (the panel title left, the Export/Import ICON buttons right —
   * two inline §13.0-pattern 28px ghost icon buttons, native title +
   * aria-label from the surviving `nt.settings.token.export/import`
   * keys, §18.2b up-tray glyph + its down-tray mirror, Export first) and
   * the LIVE lifecycle row: Restore (green, confirm) · Revoke (danger,
   * confirm) — destructive last; the ≤480px column stack applies to the
   * row (NOT to the head). Export/Import are the file-based portability
   * pair (§18.3a/b): the panel is presentational — it reads the picked
   * file's text in-component (DOM I/O only) and hands it to the parent,
   * which owns the custody (the download Blob and the save live in
   * SettingsView/lib/notext). The paste-restore field AND the Forget
   * button are REMOVED (§13.2.2, §18.3d); the /harness/token deep-link
   * focus retargets to the Restore button (the panel's primary action —
   * the icon row does not take the focus; the internal id keeps its
   * `renew` spelling). The confirm dialogs are the kit ConfirmDialog
   * (focus-trapped, Esc, focus return). The parent owns the API calls
   * and passes a mapped inline error back; this component never fetches
   * and never touches storage (TZ §I3).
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
    /** §18.3a: the parent (which owns custody) downloads the token as a
     * browser-local Blob — NO network call, no saving flip. */
    onexport: () => void;
    /** §18.3b: the parent reads + validates + saves the token text
     * (trimmed, AGENT_TOKEN_RE) → 'saved' bumps the custody re-reads;
     * 'invalid' renders the inline alert. NO token reveal on either. */
    onimport: (text: string) => 'saved' | 'invalid';
    onrenew: () => void;
    onrevoke: () => void;
    /** Deep-link focus (/harness/token): the Restore button — the panel's
     * primary remaining action (§13.2.2) — takes focus once. */
    focusRenew?: boolean;
  }

  let {
    tokenPresent,
    serverInvalidated,
    saving,
    error,
    onexport,
    onimport,
    onrenew,
    onrevoke,
    focusRenew = false
  }: Props = $props();

  // --- i18n ---------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.settings.token.title' as MessageKey));
  const maskedLabel = $derived(translate($locale, 'nt.settings.token.masked_label' as MessageKey));
  const maskedNote = $derived(translate($locale, 'nt.settings.token.masked_note' as MessageKey));
  const noneLabel = $derived(translate($locale, 'nt.settings.token.none' as MessageKey));
  const revokedLabel = $derived(translate($locale, 'nt.settings.revoke.done' as MessageKey));
  const exportLabel = $derived(translate($locale, 'nt.settings.token.export' as MessageKey));
  const importLabel = $derived(translate($locale, 'nt.settings.token.import' as MessageKey));
  const importInvalidLabel = $derived(
    translate($locale, 'nt.settings.token.import_invalid' as MessageKey)
  );
  const renewLabel = $derived(translate($locale, 'nt.settings.renew' as MessageKey));
  const renewTitle = $derived(translate($locale, 'nt.settings.renew.confirm.title' as MessageKey));
  const renewBody = $derived(translate($locale, 'nt.settings.renew.confirm.body' as MessageKey));
  const revokeLabel = $derived(translate($locale, 'nt.settings.revoke' as MessageKey));
  const revokeBody = $derived(translate($locale, 'nt.settings.revoke.confirm' as MessageKey));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));

  // --- §18.3b: the hidden file input (presentational DOM I/O only) ----------
  let fileInput: HTMLInputElement | null = $state(null);
  let importInvalid = $state(false);

  async function handleImportChange(event: Event): Promise<void> {
    const inputEl = event.currentTarget as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = ''; // allow re-picking the same file
    if (!file) return;
    importInvalid = false;
    const text = await file.text();
    importInvalid = onimport(text) === 'invalid';
  }

  // --- the confirm dialogs -----------------------------------------------------
  type ConfirmKind = 'renew' | 'revoke' | null;
  let confirmOpen = $state(false);
  let confirmKind: ConfirmKind = $state(null);
  const confirmBody = $derived(confirmKind === 'renew' ? renewBody : revokeBody);

  function openConfirm(kind: Exclude<ConfirmKind, null>): void {
    confirmKind = kind;
    confirmOpen = true;
  }

  function runConfirm(): void {
    const kind = confirmKind;
    confirmKind = null;
    if (kind === 'renew') onrenew();
    else if (kind === 'revoke') onrevoke();
  }

  // --- deep-link focus: the Restore button takes focus once (/harness/token,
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
  <!-- §20.2: the head row — the title stays left-aligned, the two 28px
       icon buttons sit right-aligned on the same row (Export first, the
       §18.3 row order preserved); real buttons (Enter/Space), the §7
       focus ring, native title + aria-label tooltips. -->
  <div class="token-head">
    <h2 class="panel-title" id="nt-settings-token-title">{title}</h2>
    <div class="token-icons">
      <!-- §18.3a: Export — the browser-local custody download; disabled
           with no token stored (nothing to export) and while saving; NO
           network call, no saving flip (the parent does the Blob
           download). §20.2 glyph: the §18.2b owner-pinned
           arrow-UP-out-of-tray path. -->
      <button
        type="button"
        class="icon-btn"
        title={exportLabel}
        aria-label={exportLabel}
        onclick={onexport}
        disabled={saving || !tokenPresent}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path
            d="M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3"
            fill="none"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <!-- §18.3b: Import — the file-based successor of the removed paste
           field; a real button opens the hidden file input. §20.2 glyph:
           the exact down-tray mirror of the export path. -->
      <button
        type="button"
        class="icon-btn"
        title={importLabel}
        aria-label={importLabel}
        onclick={() => fileInput?.click()}
        disabled={saving}
      >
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
      </button>
    </div>
  </div>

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
    <!-- §18.3c: Restore — the panel's primary action; the /harness/token
         deep-link focus lands HERE (the icon row does not take it). -->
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
  </div>
  <!-- §18.3b: the hidden .txt picker (the PortabilityPanel-style hidden
       input; the value resets on every change so the same file re-picks) -->
  <input
    bind:this={fileInput}
    class="file-input"
    type="file"
    accept=".txt,text/plain"
    onchange={handleImportChange}
    hidden
  />
  {#if importInvalid}
    <p class="import-error" role="alert">{importInvalidLabel}</p>
  {/if}
</section>

<ConfirmDialog
  bind:open={confirmOpen}
  title={renewTitle}
  body={confirmBody}
  confirmLabel={confirmKind === 'renew' ? renewLabel : revokeLabel}
  cancelLabel={cancelLabel}
  danger={confirmKind === 'revoke'}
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
  /* §20.2: the head row — title left, icon buttons right, at every
       viewport (the ≤480px column stack does NOT apply to the head). */
  .token-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .token-icons {
    display: flex;
    align-items: center;
    gap: var(--nt-space-1);
  }
  /* §13.0: the inline ghost icon-button contract, exactly as
       PortabilityPanel implements it (28px hit area on a 16px SVG,
       transparent bg, hover bg + brighter text, §7 focus ring). */
  .icon-btn {
    width: 28px;
    height: 28px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .icon-btn:hover:not(:disabled) {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .icon-btn:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .icon-btn:disabled {
    opacity: 0.6;
    cursor: default;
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
  /* §18.3b: the hidden .txt picker */
  .file-input {
    display: none;
  }
  /* §18.3b: the invalid-file inline alert, under the row */
  .import-error {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
    line-height: 1.5;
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
