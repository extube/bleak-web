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
  <div class="line" class:left></div>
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
  <div class="line right"></div>
</div>

<style>
  .edge {
    position: absolute;
    /* inside the block's content column — the same centered 760px
     * column the copy uses — with the common block's side margins
     * (20px phones / 32px desktop) insetting the corner groups */
    left: 50%;
    transform: translateX(-50%);
    bottom: 0;
    width: min(100% - 40px, 760px);
    padding-inline: 20px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    pointer-events: none;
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
  /* the thin ground segments running to the column edges under the
   * agents' feet — visually continuing toward the composition */
  .line {
    flex: 1;
    align-self: flex-end;
    height: 1px;
    background: var(--lp-ink);
  }
  .d {
    display: none;
  }

  @media (min-width: 768px) {
    .edge {
      width: min(100% - 64px, 760px);
    }
    .edge.rule {
      width: min(100%, 760px);
    }
    .m {
      display: none;
    }
    .d {
      display: inline-flex;
    }
  }
</style>
