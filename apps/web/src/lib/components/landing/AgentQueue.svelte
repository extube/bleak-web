<script lang="ts">
  /**
   * The landing's horizon (owner brief 2026-12-15 + continuation and
   * follow-ups 2026-12-16): the 8-bit agent queue standing on the 1px
   * charcoal ground rule. The rule IS the overlay sheet's leading top
   * edge; the agents overhang ABOVE it (absolutely positioned strip,
   * feet resting exactly on the rule), so at scroll zero the full
   * queue is visible against the hero's empty lower band, with the
   * sheet's curtain interval below the line.
   *
   * TWO compositions from one roster, switched by CSS (SSR-safe, no
   * matchMedia):
   *   - MOBILE (<768px): 9 agents at scale 3, mostly facing right, two
   *     turned left; anchored left so the rightmost agent crops at the
   *     screen edge at every phone width;
   *   - DESKTOP (≥768px): the 28-agent panorama at scale 4, centered
   *     so both edges crop naturally at any viewport.
   * The horizon strip clips the row's horizontal overflow only (the
   * hover chips stay inside via the strip's top headroom).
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
  <!-- the overhang strip: full queue width, clipped, feet on the rule -->
  <div class="horizon">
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
  </div>
  <!-- the ground rule: the sheet's leading top edge -->
  <div class="ground"></div>
</div>

<style>
  .queue {
    position: relative;
    width: 100%;
  }
  /* The overhang: sits entirely ABOVE the rule (bottom: 100%), spans
   * the viewport width, clips the row's horizontal overflow. Its
   * height follows the row; the top headroom keeps the hover chips
   * inside the clip region. */
  .horizon {
    position: absolute;
    bottom: 100%;
    left: 0;
    right: 0;
    overflow: hidden;
    padding-top: 44px;
  }
  .row {
    display: flex;
    align-items: flex-end;
    width: max-content;
    /* ONE packed line: no margin between the agents */
    gap: 0;
  }
  /* the ground rule: full-bleed 1px ink */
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
