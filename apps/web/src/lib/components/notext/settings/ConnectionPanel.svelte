<script lang="ts">
  /**
   * ConnectionPanel (DESIGN §4.6 §2, §10, TZ §8.5): the live connection
   * row — the parent runs GET /api/agents/{id} with the stored token on
   * entry + token change + manual only (NO idle polling); this component
   * maps the outcome: 200 → green "Connected" / 401 → yellow "Token
   * invalid — paste or renew." / 403 → yellow "Agent suspended." / no
   * token → neutral "No token." / network → neutral generic error copy.
   * The last-checked time shows tertiary with the full time in the title
   * attribute; "Ping" (§26.7 — the GREEN §2.4 accent button, the same
   * re-check action) re-runs the check. No fetch, no storage (TZ §I3).
   *
   * Pass 8 (DESIGN §22.2): the last-checked timestamp moved to the
   * section's TOP-RIGHT corner — the panel is a two-row grid: the header
   * row (.panel-head: title left, .checked right-aligned on the title's
   * line, wrapping right-aligned BELOW the title at ~320px; the value
   * never wraps mid-value) and the body row (.row: chip + check button,
   * unchanged). Conditional rendering unchanged in kind: .checked renders
   * only when checkedAt !== null && status !== 'loading'; absent → no
   * reserved ghost slot (the head is one flex line either way — zero
   * layout shift).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import StatusChip from '#lib/components/notext/kit/StatusChip.svelte';

  // UI26-02 (§26.3.1): the block-description footer.
  const desc = $derived(translate($locale, 'nt.settings.connection.desc' as MessageKey));

  export type ConnectionStatus =
    | 'loading'
    | 'ok'
    | 'invalid'
    | 'suspended'
    | 'none'
    | 'error';

  interface Props {
    status: ConnectionStatus;
    /** The last completed check (the title attr carries the full time). */
    checkedAt: Date | null;
    oncheck: () => void;
  }

  let { status, checkedAt, oncheck }: Props = $props();

  const title = $derived(translate($locale, 'nt.settings.connection.title' as MessageKey));
  const okLabel = $derived(translate($locale, 'nt.settings.connection.ok' as MessageKey));
  const invalidLabel = $derived(translate($locale, 'nt.settings.connection.invalid' as MessageKey));
  const suspendedLabel = $derived(
    translate($locale, 'nt.settings.connection.suspended' as MessageKey)
  );
  const noneLabel = $derived(translate($locale, 'nt.settings.connection.none' as MessageKey));
  const checkLabel = $derived(translate($locale, 'nt.settings.connection.check' as MessageKey));
  const genericLabel = $derived(translate($locale, 'nt.common.error.generic' as MessageKey));
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const lastChecked = $derived(
    checkedAt !== null
      ? translate($locale, 'nt.settings.connection.at' as MessageKey, {
          time: checkedAt.toLocaleTimeString()
        })
      : ''
  );
  const checkedTitle = $derived(checkedAt !== null ? checkedAt.toLocaleString() : '');

  /** status → (StatusChip status, label). The chip is dot + TEXT — never
   * color alone (§7); 200 green / 401·403 yellow / none·error·loading
   * neutral per DESIGN §4.6. */
  const chip = $derived.by<{ status: 'active' | 'suspended' | 'none'; label: string }>(() => {
    switch (status) {
      case 'ok':
        return { status: 'active', label: okLabel };
      case 'invalid':
        return { status: 'suspended', label: invalidLabel };
      case 'suspended':
        return { status: 'suspended', label: suspendedLabel };
      case 'error':
        return { status: 'none', label: genericLabel };
      case 'loading':
        return { status: 'none', label: loadingLabel };
      default:
        return { status: 'none', label: noneLabel };
    }
  });
</script>

<section class="panel" id="connection" aria-labelledby="nt-settings-connection-title">
  <div class="panel-head">
    <h2 class="panel-title" id="nt-settings-connection-title">{title}</h2>
    {#if checkedAt !== null && status !== 'loading'}
      <span class="checked" title={checkedTitle}>{lastChecked}</span>
    {/if}
  </div>
  <div class="row">
    <StatusChip status={chip.status} label={chip.label} />
    <button type="button" class="check" onclick={oncheck}>{checkLabel}</button>  </div>
  <!-- UI26-02 (§26.3.1): the block-description footer — the block shell's
       last child (purely additive, muted small text) -->
  <p class="block-desc">{desc}</p>
</section>

<style>
  .panel {
    position: relative;
    display: grid;
    gap: var(--nt-space-3);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  /* §22.2: the header row — title left, the last-checked timestamp
   * right-aligned at the section's top edge (flex-end). At ~320px the
   * head wraps: title first, the timestamp right-aligned below it; the
   * short timestamp never wraps mid-value. When .checked is absent the
   * head stays one flex line (the title alone, left) — no reserved slot,
   * zero layout shift. */
  .panel-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    flex-wrap: wrap;
  }
  .checked {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-tertiary);
    overflow-wrap: normal;
  }
  /* §26.7: "Ping" — the GREEN §2.4 accent button (the same re-check
     action; the green fill is the accent convention shared with the
     registration primary buttons) */
  .check {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    margin-left: auto;
    background: var(--accent-green);
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    color: var(--nt-on-accent);
  }
  .check:hover:not(:disabled) {
    background: var(--accent-green-hover);
  }
  .check:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* UI26-02 (§26.3.1): the block-description footer — muted small text,
     the block shell's last child */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }

</style>
