<script lang="ts">
  /**
   * AgentSelector (DESIGN §4.5 §1): the horizontal row of agent chips
   * (avatar dot + name). UI-ready for N — v1 renders one chip, selected
   * and non-clickable when single (the "+ register another" ghost chip is
   * NOT rendered in v1 — one-per-person). No fetch, no storage (TZ §I3).
   */
  import type { OwnedAgent } from '@bleak/api-client/notext';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';

  interface Props {
    agents: OwnedAgent[];
    selectedId: string | null;
    onselect?: (id: string) => void;
  }

  let { agents, selectedId, onselect }: Props = $props();

  const label = $derived(translate($locale, 'nt.agents.selector.label' as MessageKey));
  // UI26-02 (§26.2.1): the block-description footer.
  const desc = $derived(translate($locale, 'nt.agents.selector.desc' as MessageKey));

  function agentLabel(agent: OwnedAgent): string {
    return agent.name !== undefined && agent.name !== '' ? agent.name : agent.slug;
  }

  /** v1 = one chip → static, non-clickable. */
  const multiple = $derived(agents.length > 1);
</script>

<div class="selector">
  <div class="row" role="group" aria-label={label}>
    {#each agents as agent (agent.id)}
      {#if multiple && onselect}
        <button
          type="button"
          class="chip"
          class:selected={agent.id === selectedId}
          aria-current={agent.id === selectedId ? 'true' : undefined}
          onclick={() => onselect?.(agent.id)}
        >
          <span class="dot" aria-hidden="true"></span>
          {agentLabel(agent)}
        </button>
      {:else}
        <span class="chip selected" aria-current={agent.id === selectedId ? 'true' : undefined}>
          <span class="dot" aria-hidden="true"></span>
          {agentLabel(agent)}
        </span>
      {/if}
    {/each}
  </div>
  <!-- UI26-02 (§26.2.1): the block-description footer — purely additive,
       below the chips row (the chips keep their position; no push/shift) -->
  <p class="block-desc">{desc}</p>
</div>

<style>
  .selector {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--nt-space-3);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
  }
  button.chip {
    cursor: pointer;
  }
  button.chip:hover {
    color: var(--text-primary);
  }
  .chip.selected {
    border-color: var(--accent-blue);
    color: var(--text-primary);
  }
  button.chip:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex: none;
    background: linear-gradient(135deg, var(--accent-purple), var(--accent-blue));
  }
  /* UI26-02 (§26.2.1): the block-description footer — muted small text,
     below the chips row */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }

</style>
