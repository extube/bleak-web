<script lang="ts">
  /**
   * TokensPanel (Concept §26.2–§26.4): the Tokens block — the FIRST panel
   * of Settings (then Connection, Language, logout). The §20.2-style head
   * row carries the title left and TWO §13.0-pattern 28px ghost icon
   * buttons right — Import (the §18.3b down-tray glyph; the picked .txt
   * file is read in-component, DOM I/O only) and "+" (Mint, the additive
   * action — DIRECT click, NO confirm).
   *
   * Rows: the CONSTANT masked line (`a2h_` + dots — never the plaintext,
   * never a token character), the deterministic i18n-free `YYYY-MM-DD
   * HH:MM` created stamp (the FULL ISO stays in the row's title attr) and
   * ONE delete icon button at the row's right end — NO copy buttons on
   * rows. Delete is CONFIRM-guarded (the kit ConfirmDialog) and lands in
   * the parent's idempotent-204 revoke + refresh. The CURRENT row (the
   * row id equal to the browser-stored pair's id, passed in as
   * `currentId`) is highlighted and sorted to the top; rows without a
   * stored id render unhighlighted.
   *
   * Mint: the freshly minted plaintext is shown ONCE in the small inline
   * reveal strip below the head (the nt.reveal.warn warning line + the
   * §14.3.4 click-to-copy row — copy glyph → green check on the first
   * successful copy, a "Copied" role="status" announce per copy) and
   * dismissed via the Done button — afterwards the plaintext is NEVER
   * displayed again (the refreshed list carries ids + dates only; the
   * parent keeps the reveal memory-only and owns the pair custody write).
   *
   * The panel is presentational — the parent (SettingsView) owns the
   * fetch state machine, the API calls, the custody and the minted state
   * (TZ §I3); it never touches storage and never passes any `a2h_`
   * material: the block is web-session-only (a2u_).
   */
  import { tick } from 'svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import MaskedToken from '#lib/components/notext/kit/MaskedToken.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import { exportTokenFileName } from '#lib/notext/tokenFiles';
  import { execCommandCopy, hasClipboardApi } from '#lib/clipboard';
  import type { AgentToken, TokenCreated } from '@bleak/api-client/notext';

  interface Props {
    /** The active tokens (served oldest first — re-sorted here: the
     * current row top, then the served order). */
    tokens: AgentToken[];
    /** The browser-stored pair's id (the CURRENT row); null = no stored
     * id (legacy/imported custody) — no row is highlighted. */
    currentId: string | null;
    /** The CONSTANT masked line (a2h_ + dots — built by the parent from
     * the owning custody module; this panel never imports it). */
    masked: string;
    /** The FIRST fetch is still in flight (the loading note row). */
    loading: boolean;
    /** The parent's mapped inline error (network/unexpected → the
     * server's human message; 401/404 never land here — the parent
     * maps them to the redirect / the gone copy). */
    error: { message: string; code: string } | null;
    /** The once-only mint reveal (memory-only in the parent; null =
     * not shown). Never re-shown after dismissal. */
    minted: TokenCreated | null;
    /** A mint is in flight (the "+" button's disabled pin). */
    busy: boolean;
    /** The id of the row whose delete is in flight (only that row's
     * trash button disables; the others stay interactive). */
    revokingId: string | null;
    onmint: () => void;
    ondelete: (tokenId: string) => void;
    onimport: (text: string) => 'saved' | 'invalid';
    ondismiss: () => void;
    /** The block's agent's STORED custody pair token (§26.3.2/§26.3.3 —
     * read by the parent through the owning custody module; the panel
     * never touches storage). null = no stored pair → the body shows the
     * Issue-token block INSTEAD of the list and the Export button is
     * NEVER rendered. */
    storedToken: string | null;
    /** The agent slug for the Export filename (a2u_<slug>.txt, §17.3). */
    exportSlug: string;
    /** Deep-link focus (/harness/token): the Import icon button — the
     * custody-restore path — takes focus once. */
    focusImport?: boolean;
  }

  let {
    tokens,
    currentId,
    masked,
    loading,
    error,
    minted,
    busy,
    revokingId,
    onmint,
    ondelete,
    onimport,
    ondismiss,
    storedToken,
    exportSlug,
    focusImport = false
  }: Props = $props();

  // --- i18n ---------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.settings.tokens.title' as MessageKey));
  const mintLabel = $derived(translate($locale, 'nt.settings.tokens.mint' as MessageKey));
  const importLabel = $derived(translate($locale, 'nt.settings.tokens.import' as MessageKey));
  const importInvalidLabel = $derived(
    translate($locale, 'nt.settings.tokens.import_invalid' as MessageKey)
  );
  const emptyLabel = $derived(translate($locale, 'nt.settings.tokens.empty' as MessageKey));
  const doneLabel = $derived(translate($locale, 'nt.settings.tokens.done' as MessageKey));
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.reveal.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.settings.copied' as MessageKey));
  const warnLine = $derived(translate($locale, 'nt.reveal.warn' as MessageKey));
  const deleteTitle = $derived(
    translate($locale, 'nt.settings.tokens.delete_confirm.title' as MessageKey)
  );
  const deleteBody = $derived(
    translate($locale, 'nt.settings.tokens.delete_confirm.body' as MessageKey)
  );
  const deleteConfirmLabel = $derived(
    translate($locale, 'nt.settings.tokens.delete_confirm.confirm' as MessageKey)
  );
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));
  // UI26-02 (§26.3): the Export icon button, the Issue-token state and the
  // block-description footer.
  const exportLabel = $derived(translate($locale, 'nt.settings.tokens.export' as MessageKey));
  const issueDescription = $derived(
    translate($locale, 'nt.settings.tokens.issue.description' as MessageKey)
  );
  const issueButton = $derived(
    translate($locale, 'nt.settings.tokens.issue.button' as MessageKey)
  );
  const desc = $derived(translate($locale, 'nt.settings.tokens.desc' as MessageKey));

  /** The delete_row accessible name is per-row (the interpolated date
   * disambiguates for screen readers). */
  function deleteAria(token: AgentToken): string {
    return translate($locale, 'nt.settings.tokens.delete_row' as MessageKey, {
      date: createdLabel(token.created_at)
    });
  }

  /** The deterministic i18n-free stamp — `YYYY-MM-DD HH:MM` composed
   * from the served ISO (no Intl, no locale variance). */
  function createdLabel(iso: string | undefined): string {
    if (typeof iso !== 'string' || iso.length < 16) return '';
    return iso.slice(0, 10) + ' ' + iso.slice(11, 16);
  }

  // --- §26.2: re-sort — the CURRENT row top, then the served order ------
  const sorted = $derived.by<AgentToken[]>(() => {
    const list = [...tokens];
    if (currentId === null) return list;
    const index = list.findIndex((token) => token.id === currentId);
    if (index <= 0) return list;
    const [current] = list.splice(index, 1);
    if (current !== undefined) list.unshift(current);
    return list;
  });

  // --- the once-only reveal's copy (the TokenReveal/IconCopyButton
  // --- machine: check persists while the strip is open, one role="status"
  // --- announce per copy; a clipboard failure leaves the copy glyph).
  // --- The plaintext lives in the PARENT's `minted` state (memory-only)
  // --- — this component only renders it. ---
  let copied = $state(false);

  // the reveal is a per-mint one-time view: a NEW mint (a new `minted`
  // object) re-arms the copy affordance; dismissal unmounts the strip.
  $effect(() => {
    void minted;
    copied = false;
  });

  async function copyMinted(): Promise<void> {
    if (minted === null) return;
    // The clipboard fallback (lib/clipboard.ts): the API + the
    // iOS-hardened execCommand fallback when it is absent (plain-HTTP
    // device smoke); false → no feedback (the kit rule: a failed copy
    // leaves the copy glyph).
    if (hasClipboardApi()) {
      try {
        await navigator.clipboard.writeText(minted.token);
      } catch {
        return; // clipboard blocked — no feedback (the kit rule)
      }
    } else if (!execCommandCopy(minted.token)) {
      return; // the fallback failed too — no feedback (the kit rule)
    }
    copied = true;
  }

  // --- the confirm dialog ------------------------------------------------
  let deleteTarget: string | null = $state(null);
  let confirmOpen = $state(false);

  function openConfirm(tokenId: string): void {
    deleteTarget = tokenId;
    confirmOpen = true;
  }

  function runConfirm(): void {
    const tokenId = deleteTarget;
    deleteTarget = null;
    if (tokenId !== null) ondelete(tokenId);
  }

  // --- the hidden .txt picker (the §18.3b DOM I/O — the parent owns
  // --- the custody save; the verdict comes back as the return value) ---
  let fileInput: HTMLInputElement | null = $state(null);
  let importInvalid = $state(false);

  // --- the Export download (§26.3.2, the PortabilityPanel precedent): the
  // --- stored pair's token is a PROP (the parent owns the custody read);
  // --- the button NEVER renders without one (test-pinned). ---
  function exportStoredToken(): void {
    if (storedToken === null) return;
    const blob = new Blob([storedToken], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = exportTokenFileName(exportSlug);
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportChange(event: Event): Promise<void> {
    const inputEl = event.currentTarget as HTMLInputElement;
    const file = inputEl.files?.[0];
    inputEl.value = ''; // allow re-picking the same file
    if (!file) return;
    importInvalid = false;
    const text = await file.text();
    importInvalid = onimport(text) === 'invalid';
  }

  // --- deep-link focus: the Import button takes focus once (/harness/token)
  let importBtn: HTMLButtonElement | null = $state(null);
  let focusedOnce = false;

  $effect(() => {
    if (focusImport && !focusedOnce) {
      focusedOnce = true;
      void tick().then(() => importBtn?.focus());
    }
  });
</script>

<section class="panel" id="tokens" aria-labelledby="nt-settings-tokens-title">
  <!-- the head row — the title left, the two §13.0 icon buttons right:
       Import first (the custody-restore path), then "+" (Mint — additive,
       non-destructive → DIRECT click, NO confirm) -->
  <div class="tokens-head">
    <h2 class="panel-title" id="nt-settings-tokens-title">{title}</h2>
    <div class="tokens-icons">
      <button
        type="button"
        id="nt-settings-tokens-import"
        bind:this={importBtn}
        class="icon-btn"
        title={importLabel}
        aria-label={importLabel}
        onclick={() => fileInput?.click()}
        disabled={busy}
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
      <!-- §26.3.2: the Export icon button NEXT TO Import — rendered ONLY
           while the block's agent has a stored custody pair (never with
           none, test-pinned); the same §13.0 ghost pattern + the owner-
           pinned arrow-up-out-of-tray export glyph (§17.2.2) -->
      {#if storedToken !== null}
        <button
          type="button"
          id="nt-settings-tokens-export"
          class="icon-btn"
          title={exportLabel}
          aria-label={exportLabel}
          onclick={exportStoredToken}
          disabled={busy}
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
      {/if}
      <button
        type="button"
        id="nt-settings-tokens-mint"
        class="icon-btn"
        title={mintLabel}
        aria-label={mintLabel}
        onclick={onmint}
        disabled={busy || loading}
      >
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path
            d="M8 3v10M3 8h10"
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

  {#if minted !== null}
    <!-- the ONE-TIME reveal strip (§26.2): the red warning line + the
         click-to-copy row (no masking at any point while mounted) -->
    <div class="reveal">
      <p class="warn">{warnLine}</p>
      <button type="button" class="token-field" aria-label={copyLabel} onclick={() => void copyMinted()}>
        <span class="token">{minted.token}</span>
        {#if copied}
          <svg class="check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M3 8.5l3.5 3.5L13 4.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        {:else}
          <svg class="copy-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
            <path
              d="M10.5 3.5H4A1.5 1.5 0 0 0 2.5 5v6"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        {/if}
      </button>
      <div class="reveal-foot">
        <span class="announce" role="status">{copied ? copiedLabel : ''}</span>
        <button type="button" class="btn done" onclick={ondismiss}>{doneLabel}</button>
      </div>
    </div>
  {/if}

  {#if storedToken === null}
    <!-- §26.3.3: the Issue-token state — the body shown INSTEAD of the
         list when the block's agent has NO stored pair (mutually
         exclusive: list XOR issue block, never both, never neither).
         Minting follows the parent's §24.1 mint-once reveal rules. -->
    <div class="issue">
      <p class="issue-note">{issueDescription}</p>
      <button type="button" id="nt-settings-tokens-issue" class="btn issue" onclick={onmint} disabled={busy}>
        {issueButton}
      </button>
    </div>
  {:else if loading}
    <div class="state-row">
      <p class="note">{loadingLabel}</p>
    </div>
  {:else if sorted.length === 0}
    <div class="state-row">
      <p class="note">{emptyLabel}</p>
    </div>
  {:else}
    <ul class="rows">
      {#each sorted as token (token.id)}
        <li class="row" class:current={token.id === currentId}>
          <!-- the key glyph (the owner directive 2026-12-24: every
               settings item carries an icon — the token rows included) -->
          <svg class="glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <circle cx="5.5" cy="10.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.3" />
            <path
              d="M7.4 8.6 13 3M10.5 5.5 12 7M12 3.5 13.5 5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <MaskedToken {masked} />
          <span class="created" title={token.created_at}>{createdLabel(token.created_at)}</span>
          <button
            type="button"
            class="icon-btn"
            title={deleteAria(token)}
            aria-label={deleteAria(token)}
            onclick={() => openConfirm(token.id)}
            disabled={revokingId === token.id}
          >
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
          </button>
        </li>
      {/each}
    </ul>
  {/if}

  {#if importInvalid}
    <p class="import-error" role="alert">{importInvalidLabel}</p>
  {/if}

  {#if error !== null}
    <ErrorCard message={error.message} code={error.code} />
  {/if}

  <!-- §26.3.1: the block-description footer — muted small text, the LAST
       child of the block shell (purely additive; no push/shift). -->
  <p class="block-desc">{desc}</p>
</section>

<ConfirmDialog
  bind:open={confirmOpen}
  title={deleteTitle}
  body={deleteBody}
  confirmLabel={deleteConfirmLabel}
  cancelLabel={cancelLabel}
  danger
  onconfirm={runConfirm}
  oncancel={() => (deleteTarget = null)}
/>

<!-- the hidden .txt picker (the value resets on every change so the same
     file re-picks) -->
<input
  bind:this={fileInput}
  class="file-input"
  type="file"
  accept=".txt,text/plain"
  onchange={handleImportChange}
  hidden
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
  /* the head row — title left, the two icon buttons right, at every
     viewport */
  .tokens-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nt-space-3);
  }
  .tokens-icons {
    display: flex;
    align-items: center;
    gap: var(--nt-space-1);
  }
  /* §13.0: the inline ghost icon-button contract (28px hit area on a
     16px SVG, transparent bg, hover bg + brighter text, §7 focus ring,
     opacity .6 disabled) */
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
  /* §26.2: the one-time reveal strip between the head row and the list */
  .reveal {
    display: grid;
    gap: var(--nt-space-2);
    padding: var(--nt-space-4);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  /* the §13.5.3 treatment: the warning line is --danger, 14px */
  .warn {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--danger);
    line-height: 1.6;
  }
  /* the §14.3.4 click-to-copy row: the whole field is a real button, the
     16px glyph at the row's right end swaps to the green checkmark on
     the first successful copy and persists while the strip is open;
     NO masking — the token stays visible/selectable, re-copy allowed */
  .token-field {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    width: 100%;
    padding: var(--nt-space-3);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    text-align: left;
    cursor: pointer;
  }
  button.token-field:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .token {
    display: block;
    flex: 1 1 auto;
    min-width: 0;
    font-family: var(--nt-font-mono);
    font-size: 12.5px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
    user-select: text;
  }
  .copy-icon,
  .check {
    flex: 0 0 auto;
  }
  .copy-icon {
    color: var(--text-secondary);
  }
  .check {
    color: var(--success-text);
  }
  .reveal-foot {
    display: flex;
    align-items: center;
    justify-content: flex-end;
  }
  .announce {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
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
  .btn.done {
    background: transparent;
    border: 1px solid var(--border-default);
    color: var(--text-primary);
  }
  .btn.done:hover:not(:disabled) {
    background: var(--bg-overlay);
  }
  .btn:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* the loading / empty states: the tertiary note row (no skeletons —
     the Settings pages never grew any) */
  .state-row {
    display: grid;
    justify-items: start;
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  /* the token rows: one flex line each, hairline divider between rows;
     the re-sorted order renders (current top, then served order) */
  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    padding: var(--nt-space-2) 0;
  }
  .row + .row {
    border-top: 1px solid var(--border-muted);
  }
  .row:hover {
    background: var(--bg-overlay);
  }
  .glyph {
    flex: none;
    color: var(--text-secondary);
  }
  /* §26.2: the CURRENT row (the browser-stored pair's id) is
     highlighted — the surface overlay + the accent left rule; never
     color-alone: the row is also the FIRST one (sorted top) */
  .row.current {
    background: var(--bg-overlay);
    box-shadow: inset 2px 0 0 var(--accent-blue);
  }
  .row.current:hover {
    background: var(--bg-overlay);
  }
  .row .icon-btn {
    margin-left: auto;
  }
  .created {
    font-family: var(--nt-font-mono);
    font-size: 14px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
  }
  /* §18.3b: the hidden .txt picker */
  .file-input {
    display: none;
  }
  /* §18.3b: the invalid-file inline alert, under the rows */
  .import-error {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
    line-height: 1.5;
  }
  /* UI26-02 (§26.3.3): the Issue-token state — the description + the
     Issue button INSTEAD of the list (no stored pair) */
  .issue {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
  }
  .issue-note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .btn.issue {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--accent-green);
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--nt-on-accent);
    cursor: pointer;
  }
  .btn.issue:hover:not(:disabled) {
    background: var(--accent-green-hover);
  }
  .btn.issue:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .btn.issue:disabled {
    opacity: 0.6;
    cursor: default;
  }
  /* UI26-02 (§26.3.1): the block-description footer — muted small text
     (13px, --text-secondary — the AA-safe muted tier; --text-tertiary is
     the non-reading-copy tier), the block shell's last child */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
</style>
