<script lang="ts">
  /**
   * BlockEdge — the small agent accents at the bottom corners of the
   * landing's full-height spreads (owner follow-up 2026-12-16): 1–3
   * 8-bit agents packed on each side "as in the queue", the left group
   * facing right (into the composition), the right group facing left.
   *
   * `stand="bottom"` plants the feet on the block's bottom edge;
   * `stand="rule"` perches them ON a bottom rule (used above the legal
   * footer's 1px hairline — the same overhang pattern as the main
   * horizon). Sprites render at the queue's scales (3x phones, 4x
   * desktop, both crisp-integer, switched by CSS). Purely decorative:
   * no tooltips, no pointer events, aria-hidden.
   */
  import PixelAgent from './PixelAgent.svelte';
  import { SPRITES, type SpriteId } from './pixelAgents';

  interface Props {
    /** sprite ids for the left corner (facing right), outermost first */
    left?: SpriteId[];
    /** sprite ids for the right corner (facing left), outermost first */
    right?: SpriteId[];
    /** where the feet rest: the block's bottom edge, or a bottom rule */
    stand?: 'bottom' | 'rule';
    /** phase offset so the idle blinks differ per block */
    seed?: number;
  }

  let { left = [], right = [], stand = 'bottom', seed = 0 }: Props = $props();

  function phase(i: number): number {
    return Number((((((seed + i) * 0.83) % 3.4)) + 0.2).toFixed(2));
  }
  function period(i: number): number {
    return Number((3.4 + ((seed + i) % 5) * 0.55).toFixed(2));
  }
  function tickPhase(i: number): number {
    return Number((((seed + i) * 0.41) % 1.7).toFixed(2));
  }
</script>

<div class="edge {stand}" aria-hidden="true">
  <div class="side">
    {#each left as id, i (id + '-' + i)}
      <span class="m"><PixelAgent sprite={SPRITES[id]} scale={3} facing={1} delay={phase(i)} dur={period(i)} tickDelay={tickPhase(i)} /></span>
      <span class="d"><PixelAgent sprite={SPRITES[id]} scale={4} facing={1} delay={phase(i)} dur={period(i)} tickDelay={tickPhase(i)} /></span>
    {/each}
  </div>
  <div class="side right">
    {#each right as id, i (id + '-' + i)}
      <span class="m"><PixelAgent sprite={SPRITES[id]} scale={3} facing={-1} delay={phase(i + 2)} dur={period(i + 2)} tickDelay={tickPhase(i + 2)} /></span>
      <span class="d"><PixelAgent sprite={SPRITES[id]} scale={4} facing={-1} delay={phase(i + 2)} dur={period(i + 2)} tickDelay={tickPhase(i + 2)} /></span>
    {/each}
  </div>
</div>

<style>
  .edge {
    position: absolute;
    /* the block's content column — the corner groups start at the SAME
     * margin as the copy (owner rule 2026-12-16, bug-example-3: green
     * = content margin, agents must match it, no extra inset) */
    left: 50%;
    transform: translateX(-50%);
    /* raised INTO the block's area, off its bottom seam (owner
     * direction 2026-12-17) */
    bottom: 24px;
    width: min(100% - 40px, 760px);
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    pointer-events: none;
  }
  /* the thin ground under each group's feet: 1px BELOW the bottom
   * pixel row (overlapping the feet read as ink-on-ink = invisible),
   * extending a stub past each group's inner end; the span BETWEEN
   * the two stubs stays clean (owner follow-up 2026-12-16) */
  .side {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 0; /* packed, as in the queue */
  }
  .side::after {
    content: '';
    position: absolute;
    bottom: -1px;
    height: 1px;
    background: var(--lp-ink);
  }
  .side:first-child::after {
    left: 0;
    width: calc(100% + 48px);
  }
  .side.right::after {
    right: 0;
    width: calc(100% + 48px);
  }
  /* perched on a bottom rule: the whole strip overhangs above it; the
   * rule already carries the block's side padding, so no extra inset */
  .edge.rule {
    bottom: 100%;
    width: min(100%, 760px);
  }
  .side {
    display: flex;
    align-items: flex-end;
    gap: 0; /* packed, as in the queue */
  }
  .d {
    display: none;
  }

  @media (min-width: 768px) {
    .edge {
      width: min(100% - 64px, 760px);
      /* the groups ride fully INSIDE the column area with their own
       * clearance from its edges (owner direction, bug-example-4);
       * mobile keeps the content-margin alignment */
      padding-inline: 32px;
    }
    .edge.rule {
      width: min(100%, 760px);
    }
    .side:first-child::after {
      width: calc(100% + 72px);
    }
    .side.right::after {
      width: calc(100% + 72px);
    }
    .m {
      display: none;
    }
    .d {
      display: inline-flex;
    }
  }</style>
