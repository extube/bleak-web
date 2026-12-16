<script lang="ts">
  /**
   * One 8-bit agent instance (editorial landing, owner brief
   * 2026-12-15): the sprite grid rendered as crisp inline-SVG <rect>
   * runs (vector-rendered at integer scale — every pixel sharp, no
   * bitmap scaling artifacts), mirrored for left-facing agents.
   *
   * Idle animations are the 2-frame set from the brief, staggered per
   * instance by the queue (deterministic arithmetic — never Math.random,
   * so SSR and client markup agree):
   *   - `e` pixels: a highlight overlay BLINKS off and back (CRT eyes);
   *   - `a` pixels: the antenna tip PULSES (signal tick).
   * Both stop under prefers-reduced-motion.
   *
   * The optional tooltip (desktop hover) is a minimal monospace chip
   * naming the agent's role — decorative, pointer-reachable only; the
   * whole queue is aria-hidden in the page.
   */
  import { spriteRects, spriteSize, type AgentSprite } from './pixelAgents';

  interface Props {
    sprite: AgentSprite;
    /** integer pixel scale (SVG rects stay crisp at any integer) */
    scale?: number;
    /** +1 faces right (as drawn), −1 mirrors to face left */
    facing?: 1 | -1;
    /** blink phase offset, seconds */
    delay?: number;
    /** blink period, seconds */
    dur?: number;
    /** antenna-tick phase offset, seconds */
    tickDelay?: number;
    /** role label for the hover chip (desktop only) */
    tip?: string | null;
  }

  let {
    sprite,
    scale = 3,
    facing = 1,
    delay = 0,
    dur = 3.6,
    tickDelay = 0,
    tip = null
  }: Props = $props();

  const rects = $derived(spriteRects(sprite));
  const size = $derived(spriteSize(sprite));
</script>

<span class="agent" class:flip={facing === -1}>
  <svg
    width={size.cols * scale}
    height={size.rows * scale}
    viewBox="0 0 {size.cols} {size.rows}"
    shape-rendering="crispEdges"
    style="--blink-delay:{delay}s; --blink-dur:{dur}s; --tick-delay:{tickDelay}s"
    aria-hidden="true"
  >
    {#each rects as r (r.x + '-' + r.y + '-' + r.w + '-' + r.fill)}
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height="1"
        fill={r.fill}
        class:blink={r.blink}
        class:tick={r.tick}
      ></rect>
    {/each}
  </svg>
  {#if tip}
    <span class="chip">{tip}</span>
  {/if}
</span>

<style>
  .agent {
    position: relative;
    display: inline-flex;
    flex: none;
  }
  .agent.flip svg {
    transform: scaleX(-1);
  }

  /* --- the two idle frames ------------------------------------------- */
  svg .blink {
    animation: agent-blink var(--blink-dur, 3.6s) steps(1, end) infinite;
    animation-delay: var(--blink-delay, 0s);
  }
  svg .tick {
    animation: agent-tick 1.7s steps(1, end) infinite;
    animation-delay: var(--tick-delay, 0s);
  }
  @keyframes agent-blink {
    0%, 90% {
      opacity: 1;
    }
    91%, 96% {
      opacity: 0;
    }
    97%, 100% {
      opacity: 1;
    }
  }
  @keyframes agent-tick {
    0%, 49% {
      opacity: 1;
    }
    50%, 100% {
      opacity: 0.25;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    svg .blink,
    svg .tick {
      animation: none;
    }
  }

  /* --- the hover chip (desktop) --------------------------------------- */
  .chip {
    position: absolute;
    bottom: calc(100% + 10px);
    left: 50%;
    transform: translate(-50%, 2px);
    padding: 3px 8px;
    border: 1px solid color-mix(in srgb, var(--lp-ink) 14%, transparent);
    border-radius: 4px;
    background: var(--lp-chip-bg);
    color: var(--lp-ink);
    font-family: var(--nt-font-mono, ui-monospace, monospace);
    font-size: 10px;
    line-height: 1.4;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transition:
      opacity 140ms ease-out,
      transform 140ms ease-out;
  }
  .agent:hover .chip {
    opacity: 1;
    transform: translate(-50%, 0);
  }
</style>
