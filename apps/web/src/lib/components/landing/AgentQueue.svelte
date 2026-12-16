<script lang="ts">
  /**
   * The landing's bottom anchor (owner brief 2026-12-15 + owner patch
   * 2026-12-16): the 8-bit agent queue — ONE packed line, no margins
   * between the agents (their transparent edge columns are the only
   * breathing room), feet resting on a thin ground rule, and the whole
   * group sitting a little above the bottom edge. TWO compositions
   * from one roster, both rendered and switched by CSS (SSR-safe, no
   * matchMedia):
   *   - MOBILE (<768px): 9 agents at scale 3, mostly facing right, two
   *     turned left; anchored left so the rightmost agent crops at the
   *     screen edge at every phone width;
   *   - DESKTOP (≥768px): the 28-agent panorama at scale 4, centered
   *     so both edges crop naturally at any viewport.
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

  const desktopAgents: AgentInstance[] = DESKTOP_QUEUE.map((p, i) => ({
    ...p,
    delay: phase(i),
    dur: period(i),
    tickDelay: tickPhase(i)
  }));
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
    {#each desktopAgents as a, i (i)}
      <PixelAgent
        sprite={SPRITES[a.sprite]}
        scale={4}
        facing={a.facing}
        delay={a.delay}
        dur={a.dur}
        tickDelay={a.tickDelay}
        tip={SPRITES[a.sprite].role}
      />
    {/each}
  </div>
  <!-- the ground rule the agents stand on (feet touch it, no gap) -->
  <div class="ground"></div>
</div>

<style>
  /* The whole group (agents + ground rule) is the leading top edge of
   * the overlay sheet: no bottom padding — at scroll zero the line
   * sits exactly at the viewport bottom edge. */
  .queue {
    width: 100%;
    overflow: hidden;
  }
  .row {
    display: flex;
    align-items: flex-end;
    width: max-content;
    /* ONE packed line: no margin between the agents */
    gap: 0;
  }
  /* The ground rule: full-bleed 1px ink — the sheet's leading top
   * edge that the agents stand on (owner continuation 2026-12-16);
   * the feet rest directly on it, no gap, no bottom margin (the sheet
   * flows straight on beneath it). */
  .ground {
    height: 1px;
    background: var(--lp-ink);
  }

  /* mobile: anchored left, the line runs off the right edge */
  .row-mobile {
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
