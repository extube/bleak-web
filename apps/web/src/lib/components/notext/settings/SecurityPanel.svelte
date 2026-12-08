<script lang="ts">
  /**
   * SecurityPanel (DESIGN §23.3, owner §24.3): the Security block — ALL
   * server-stored tokens of this agent, listed oldest first with their
   * creation date+time (the deterministic i18n-free `YYYY-MM-DD HH:MM`
   * stamp of the IdentityCard dateLabel precedent, extended with the
   * time — the FULL ISO stays in the row's title attr), the PRIMARY
   * chip on the mirroring row and a 28px §13.0 trash icon button per
   * row that revokes DIRECTLY (no confirm — the owner's click
   * semantics; the legacy TokenPanel Revoke keeps its own confirm).
   * The §20.2 head row carries the Mint button: the freshly minted
   * plaintext is shown ONCE in the inline reveal card (the nt.reveal.warn
   * warning line + the §14.3.4 click-to-copy row — copy glyph → green
   * check on the first successful copy, a "Copied" announce per
   * copy, NO in-view masking, re-copy allowed) and dismissed via the
   * Done button — after that the plaintext is NEVER displayed again
   * (the list carries ids + dates only; the parent keeps the reveal
   * memory-only, no custody write). The panel is presentational — the
   * parent (SettingsView) owns the fetch state machine, the API calls
   * and the minted state (TZ §I3); it never touches storage and never
   * passes any `a2h_` material: the block is web-session-only (a2u_).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import type { AgentToken, TokenCreated } from '@bleak/api-client/notext';

  interface Props {
    /** The active tokens (served oldest first — rendered in order). */
    tokens: AgentToken[];
    /** The FIRST fetch is still in flight (the loading note row). */
    loading: boolean;
    /** The parent's mapped inline error (network/unexpected → the
     * server's human message; 401/404 never land here — the parent
     * maps them to the redirect / the gone copy). */
    error: { message: string; code: string } | null;
    /** The once-only mint reveal (memory-only in the parent; null =
     * not shown). Never re-shown after dismissal. */
    minted: TokenCreated | null;
    /** A mint or a revoke is in flight (the Mint button's disabled pin). */
    busy: boolean;
    /** The id of the row whose revoke is in flight (only that row's
     * trash button disables; the others stay interactive). */
    revokingId: string | null;
    onmint: () => void;
    onrevoke: (tokenId: string) => void;
    ondismiss: () => void;
  }

  let {
    tokens,
    loading,
    error,
    minted,
    busy,
    revokingId,
    onmint,
    onrevoke,
    ondismiss
  }: Props = $props();

  // --- i18n ---------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.settings.security.title' as MessageKey));
  const mintLabel = $derived(translate($locale, 'nt.settings.security.mint' as MessageKey));
  const emptyLabel = $derived(translate($locale, 'nt.settings.security.empty' as MessageKey));
  const primaryLabel = $derived(translate($locale, 'nt.settings.security.primary' as MessageKey));
  const doneLabel = $derived(translate($locale, 'nt.settings.security.done' as MessageKey));
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.reveal.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.settings.copied' as MessageKey));
  const warnLine = $derived(translate($locale, 'nt.reveal.warn' as MessageKey));

  /** The revoke_row accessible name is per-row (the interpolated date
   * disambiguates for screen readers). */
  function revokeAria(token: AgentToken): string {
    return translate($locale, 'nt.settings.security.revoke_row' as MessageKey, {
      date: createdLabel(token.created_at)
    });
  }

  /** §23.3: the deterministic i18n-free stamp — `YYYY-MM-DD HH:MM`
   * composed from the served ISO (the IdentityCard dateLabel precedent,
   * extended with the time; no Intl, no locale variance). */
  function createdLabel(iso: string | undefined): string {
    if (typeof iso !== 'string' || iso.length < 16) return '';
    return iso.slice(0, 10) + ' ' + iso.slice(11, 16);
  }

  // --- the once-only reveal's copy (the TokenReveal/IconCopyButton
  // --- machine: check persists while the card is open, one role="status"
  // --- announce per copy; a clipboard failure leaves the copy glyph).
  // --- The plaintext lives in the PARENT's `minted` state (memory-only)
  // --- — this component only renders it. ---
  let copied = $state(false);

  // the reveal is a per-mint one-time view: a NEW mint (a new `minted`
  // object) re-arms the copy affordance; dismissal unmounts the card.
  $effect(() => {
    void minted;
    copied = false;
  });

  async function copyMinted(): Promise<void> {
    if (minted === null) return;
    try {
      await navigator.clipboard.writeText(minted.token);
    } catch {
      return; // clipboard unavailable — no feedback (the kit rule)
    }
    copied = true;
  }
</script>

<section class="panel" id="security" aria-labelledby="nt-settings-security-title">
  <!-- §20.2: the head row — the title left, the Mint button right; mint
       is additive and non-destructive → DIRECT click, NO confirm -->
  <div class="security-head">
    <h2 class="panel-title" id="nt-settings-security-title">{title}</h2>
    <button
      type="button"
      class="btn mint"
      onclick={onmint}
      disabled={busy || loading}
    >
      {mintLabel}
    </button>
  </div>

  {#if minted !== null}
    <!-- the ONE-TIME reveal (§23.3.2): the red warning line + the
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

  {#if loading}
    <div class="state-row">
      <p class="note">{loadingLabel}</p>
    </div>
  {:else if tokens.length === 0}
    <div class="state-row">
      <p class="note">{emptyLabel}</p>
    </div>
  {:else}
    <ul class="rows">
      {#each tokens as token (token.id)}
        <li class="row">
          <span class="created" title={token.created_at}>{createdLabel(token.created_at)}</span>
          {#if token.primary === true}
            <span class="chip">{primaryLabel}</span>
          {/if}
          <button
            type="button"
            class="icon-btn"
            title={revokeAria(token)}
            aria-label={revokeAria(token)}
            onclick={() => onrevoke(token.id)}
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

  {#if error !== null}
    <ErrorCard message={error.message} code={error.code} />
  {/if}
</section>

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
  /* §20.2: the head row — title left, the bordered default button right */
  .security-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nt-space-3);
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
  /* the Mint button: the default bordered §2.4 button (additive, not
     destructive — no danger styling, no confirm) */
  .mint {
    background: transparent;
    border: 1px solid var(--border-default);
    color: var(--text-primary);
  }
  .mint:hover:not(:disabled) {
    background: var(--bg-overlay);
  }
  /* §23.3.2: the one-time reveal card between the head row and the list */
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
     the first successful copy and persists while the card is open;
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
  /* the Done dismiss: the default bordered button */
  .done {
    background: transparent;
    border: 1px solid var(--border-default);
    color: var(--text-primary);
  }
  .done:hover:not(:disabled) {
    background: var(--bg-overlay);
  }
  /* the loading / empty states: the tertiary note row (the SettingsView
     .note pattern — no skeletons, the Settings pages never grew any) */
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
  /* the token rows: one flex line each, hairline divider between rows,
     hover bg at the row level; the served order (oldest first) renders */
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
  .created {
    font-family: var(--nt-font-mono);
    font-size: 14px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
  }
  /* the PRIMARY chip: the StatusChip family's neutral styling — 11px
     uppercase letter-spaced, never color-alone (§7) */
  .chip {
    flex: none;
    padding: 2px var(--nt-space-2);
    font-family: var(--nt-font-sans);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-secondary);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
  }
  /* §13.0: the 28px ghost icon button (the TokenPanel icon-btn contract:
     28px hit area on a 16px SVG, transparent bg, hover bg + brighter
     text, §7 focus ring, opacity .6 disabled) */
  .icon-btn {
    width: 28px;
    height: 28px;
    flex: none;
    margin-left: auto;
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
</style>
