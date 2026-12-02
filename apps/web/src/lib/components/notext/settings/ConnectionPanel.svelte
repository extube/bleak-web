<script lang="ts">
  /**
   * ConnectionPanel (DESIGN §4.6 §2, §10, TZ §8.5): the live connection
   * row — the parent runs GET /api/agents/{id} with the stored token on
   * entry + token change + manual only (NO idle polling); this component
   * maps the outcome: 200 → green "Connected" / 401 → yellow "Token
   * invalid — paste or renew." / 403 → yellow "Agent suspended." / no
   * token → neutral "No token." / network → neutral generic error copy.
   * The last-checked time shows tertiary with the full time in the title
   * attribute; "Check again" re-runs the check. No fetch, no storage
   * (TZ §I3).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import StatusChip from '#lib/components/notext/kit/StatusChip.svelte';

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
  <h2 class="panel-title" id="nt-settings-connection-title">{title}</h2>
  <div class="row">
    <StatusChip status={chip.status} label={chip.label} />
    {#if checkedAt !== null && status !== 'loading'}
      <span class="checked" title={checkedTitle}>{lastChecked}</span>
    {/if}
    <button type="button" class="check" onclick={oncheck}>{checkLabel}</button>
  </div>
</section>

<style>
  .panel {
    display: grid;
    gap: var(--nt-space-3);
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
  }
  .check {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    margin-left: auto;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    color: var(--text-primary);
  }
  .check:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .check:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
