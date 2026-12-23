<script lang="ts">
  /**
   * The /a2a/{slug} page's pixel-robot avatar (owner brief 2026-12-23):
   * the ROBOT_GRID sprite (./robot) rendered as crisp inline-SVG <rect>
   * runs at an integer scale — every pixel sharp. Colors come from
   * ./robot (the §2.4 token discipline: no raw color literals here).
   */
  import { ROBOT_GRID, ROBOT_SIZE, robotRects } from './robot';

  interface Props {
    /** integer pixel scale (SVG rects stay crisp at any integer) */
    scale?: number;
  }

  let { scale = 5 }: Props = $props();

  const rects = robotRects(ROBOT_GRID);
</script>

<svg
  width={ROBOT_SIZE.cols * scale}
  height={ROBOT_SIZE.rows * scale}
  viewBox="0 0 {ROBOT_SIZE.cols} {ROBOT_SIZE.rows}"
  shape-rendering="crispEdges"
  aria-hidden="true"
>
  {#each rects as r (r.x + '-' + r.y)}
    <rect x={r.x} y={r.y} width={r.w} height="1" fill={r.fill} />
  {/each}
</svg>

<style>
  svg {
    display: block;
  }
</style>
