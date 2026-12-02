<script lang="ts">
  /**
   * TaskRow (DESIGN §4.5 §4): one A2A task row — the truncated monospace
   * id, the status chip, the last-update time (title attr) and the
   * counterparty label. COUNTERPARTY PIN: list rows carry no sender
   * metadata — before expansion the label is the tertiary
   * "counterparty not declared"; after expansion the label fills from the
   * tasks/get history's inbound metadata `from` ("with {slug}") linking
   * to that slug's Agent Card (external, never recomposed beyond the
   * pinned shape). Row click / Enter toggles the transcript.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { counterpartyCardUrl, type A2aListRow } from '#lib/notext/a2aView';

  interface Props {
    row: A2aListRow;
    /** The declared sender slug once known (null = not declared yet). */
    counterparty: string | null;
    expanded: boolean;
    ontoggle: () => void;
  }

  let { row, counterparty, expanded, ontoggle }: Props = $props();

  const unknownLabel = $derived(
    translate($locale, 'nt.agents.network.counterparty.unknown' as MessageKey)
  );
  const withLabel = $derived(
    counterparty !== null
      ? translate($locale, 'nt.agents.network.counterparty.with' as MessageKey, {
          slug: counterparty
        })
      : ''
  );
</script>

<button
  type="button"
  class="row"
  aria-expanded={expanded}
  aria-controls={`nt-task-transcript-${row.id}`}
  onclick={ontoggle}
>
  <span class="id mono">{row.idLabel}</span>
  <span class="status" data-state={row.status}>
    <span class="dot" class:pulse={row.status === 'working'} aria-hidden="true"></span>
    {row.status}
  </span>
  {#if row.statusAt !== ''}
    <time class="updated" title={row.statusAt} datetime={row.statusAt}>
      {row.statusAt.slice(0, 10)}
    </time>
  {/if}
  <span class="counterparty">
    {#if counterparty !== null}
      <!-- backend URL (the hub serves it), not a client route -->
      <a class="with" href={counterpartyCardUrl(counterparty)} rel="external">{withLabel}</a>
    {:else}
      <span class="unknown">{unknownLabel}</span>
    {/if}
  </span>
</button>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    width: 100%;
    min-height: var(--nt-control-h);
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    cursor: pointer;
    text-align: left;
  }
  .row:hover {
    border-color: var(--border-default);
  }
  .row:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .mono {
    font-family: var(--nt-font-mono);
  }
  .id {
    font-size: 13px;
    color: var(--text-primary);
    flex: none;
  }
  .status {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    flex: none;
    font-family: var(--nt-font-mono);
    font-size: 12px;
    color: var(--text-secondary);
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex: none;
    background: var(--text-tertiary);
  }
  .status[data-state='completed'] .dot {
    background: var(--success-text);
  }
  .status[data-state='failed'] .dot {
    background: var(--danger);
  }
  .status[data-state='working'] .dot {
    background: var(--accent-blue);
  }
  @keyframes nt-task-pulse {
    50% {
      opacity: 0.45;
    }
  }
  .pulse {
    animation: nt-task-pulse var(--nt-dot-pulse);
  }
  @media (prefers-reduced-motion: reduce) {
    .pulse {
      animation: none;
    }
  }
  .updated {
    flex: none;
    font-size: 13px;
    color: var(--text-secondary);
  }
  .counterparty {
    margin-left: auto;
    font-size: 13px;
    text-align: right;
  }
  .with {
    color: var(--accent-blue);
  }
  .unknown {
    /* tertiary = decorative-only (the label carries the meaning, §7) */
    color: var(--text-tertiary);
  }
</style>
