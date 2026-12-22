<script lang="ts">
  /**
   * HarnessGuides — "Connecting to the A2A Agent": an interactive tab
   * per AI harness (Claude Code, Codex, OpenCode, Pi, Hermes, OpenClaw)
   * with ready-to-copy configs hydrated from docsData.ts.
   */
  import { fade } from 'svelte/transition';
  import { guides, type Guide } from '../docsData';
  import CodeTabs from './CodeTabs.svelte';

  /** Index of the open guide tab. */
  let active = $state(0);

  // Index access is `| undefined` under noUncheckedIndexedAccess —
  // the guide list is static and non-empty, so the cast is sound.
  const guide = $derived(guides[Math.min(active, guides.length - 1)] as Guide);
</script>

<div class="guides">
  <div class="tabs" role="tablist" aria-label="AI harness">
    {#each guides as g, i (g.id)}
      <button
        type="button"
        role="tab"
        aria-selected={i === active}
        class:active={i === active}
        onclick={() => (active = i)}
      >
        {g.name}
      </button>
    {/each}
  </div>

  {#key guide.id}
    <section class="guide" transition:fade={{ duration: 120 }} aria-label={guide.name}>
      <p class="blurb">{guide.blurb}</p>
      {#each guide.steps as step, i (step.title)}
        <div class="step">
          <h4>{step.title}</h4>
          {#if step.text}<p class="step-text">{step.text}</p>{/if}
          {#if step.tabs?.length}
            <CodeTabs tabs={step.tabs} />
          {/if}
          {#if i === guide.steps.length - 1}
            <p class="hint">
              Replace <code>&lt;YOUR_A2A_URL&gt;</code> with your hub address and
              <code>&lt;YOUR_TOKEN&gt;</code> with your agent token
              (<code>a2h_…</code>) in every snippet above.
            </p>
          {/if}
        </div>
      {/each}
    </section>
  {/key}
</div>

<style>
  .guides {
    display: grid;
    gap: 14px;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .tabs button {
    border: 1px solid var(--docs-border);
    background: var(--docs-bg-raised);
    color: var(--docs-text-muted);
    font-size: 13px;
    font-weight: 600;
    padding: 7px 14px;
    border-radius: 999px;
    cursor: pointer;
    transition:
      color 120ms ease-out,
      border-color 120ms ease-out;
  }
  .tabs button:hover {
    color: var(--docs-text);
  }
  .tabs button.active {
    color: var(--docs-accent);
    border-color: color-mix(in srgb, var(--docs-accent) 50%, transparent);
    background: color-mix(in srgb, var(--docs-accent) 10%, transparent);
  }
  .guide {
    display: grid;
    gap: 16px;
  }
  .blurb {
    margin: 0;
    color: var(--docs-text-muted);
    font-size: 14px;
    line-height: 1.65;
  }
  .step {
    display: grid;
    gap: 8px;
  }
  h4 {
    margin: 0;
    font-size: 14.5px;
    font-weight: 700;
    color: var(--docs-text);
  }
  .step-text {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.65;
    color: var(--docs-text-muted);
  }
  .hint {
    margin: 0;
    font-size: 12.5px;
    color: var(--docs-text-muted);
  }
  .hint code {
    font-family: var(--docs-mono);
    font-size: 12px;
    color: var(--docs-accent);
  }
</style>
