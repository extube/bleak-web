<script lang="ts">
  /**
   * The landing's bottom anchor (owner brief 2026-12-15): the 8-bit
   * agent queue pinned flush to the bottom edge. TWO compositions from
   * one roster, both rendered and switched by CSS (SSR-safe, no
   * matchMedia):
   *   - MOBILE (<768px): 9 agents at scale 3 in a patient line, mostly
   *     facing right, two turned left; anchored left so the rightmost
   *     agent crops at the screen edge at every phone width;
   *   - DESKTOP (≥768px): the 28-agent panorama at scale 4 — four
   *     organic clusters with subtle gaps, occasional left-facing
   *     pairs, centered so both edges crop naturally at any viewport.
   * Deterministic per-instance animation staggering (arithmetic, no
   * Math.random) keeps SSR and client markup identical.
   */
  import PixelAgent from './PixelAgent.svelte';
  import {
    SPRITES,
    DESKTOP_QUEUE,
    MOBILE_QUEUE,
    type Placement
  } from './pixelAgents';

  interface AgentInstance extends Placement {
    delay: number;
    dur: number;
    tickDelay: number;
  }

  function phase(i: number): AgentInstance['delay'] {
    return Number((((i * 0.83) % 3.4) + 0.2).toFixed(2));
  }
  function period(i: number): AgentInstance['dur'] {
    return Number((3.4 + (i % 5) * 0.55).toFixed(2));
  }
  function tickPhase(i: number): AgentInstance['tickDelay'] {
    return Number(((i * 0.41) % 1.7).toFixed(2));
  }

  const mobileAgents: AgentInstance[] = MOBILE_QUEUE.map((p, i) => ({
    ...p,
    delay: phase(i),
    dur: period(i),
    tickDelay: tickPhase(i)
  }));

  /* The desktop panorama: clusters flattened; gaps become spacer runs
   * (one gap unit ≈ 0.7 sprite width at scale 4, as previewed). */
  interface DesktopItem {
    kind: 'agent' | 'gap';
    agent?: AgentInstance;
    gapPx?: number;
  }
  const desktopItems: DesktopItem[] = [];
  let index = 0;
  for (const cluster of DESKTOP_QUEUE) {
    for (const p of cluster.members) {
      desktopItems.push({
        kind: 'agent',
        agent: {
          ...p,
          delay: phase(index),
          dur: period(index),
          tickDelay: tickPhase(index)
        }
      });
      index++;
    }
    if (cluster.gap) {
      desktopItems.push({ kind: 'gap', gapPx: cluster.gap * 28 });
    }
  }
</script>

<div class="queue" aria-hidden="true">
  <!-- mobile line -->
  <div class="row row-mobile">
    {#each mobileAgents as a, i (i)}
      <PixelAgent
        sprite={SPRITES[a.sprite]}
        scale={3}
        facing={a.facing}
        delay={a.delay}
        dur={a.dur}
        tickDelay={a.tickDelay}
      />
    {/each}
  </div>
  <!-- desktop panorama -->
  <div class="row row-desktop">
    {#each desktopItems as item, i (i)}
      {#if item.kind === 'agent' && item.agent}
        <PixelAgent
          sprite={SPRITES[item.agent.sprite]}
          scale={4}
          facing={item.agent.facing}
          delay={item.agent.delay}
          dur={item.agent.dur}
          tickDelay={item.agent.tickDelay}
          tip={SPRITES[item.agent.sprite].role}
        />
      {:else}
        <span class="gap" style="width:{item.gapPx}px"></span>
      {/if}
    {/each}
  </div>
</div>

<style>
  .queue {
    width: 100%;
    overflow: hidden;
  }
  .row {
    display: flex;
    align-items: flex-end;
    width: max-content;
  }
  .gap {
    display: inline-block;
    flex: none;
  }

  /* mobile: anchored left, the line runs off the right edge */
  .row-mobile {
    padding-left: 12px;
    justify-content: flex-start;
  }
  /* desktop: centered — both edges crop, the stage always feels full
   * (an overflowing centered flex row spills symmetrically) */
  .row-desktop {
    display: none;
    width: 100%;
    justify-content: center;
  }

  @media (min-width: 768px) {
    .row-mobile {
      display: none;
    }
    .row-desktop {
      display: flex;
    }
  }
</style>
