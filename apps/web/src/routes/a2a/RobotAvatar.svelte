<script lang="ts">
  /**
   * The /a2a/{slug} page's pixel avatar (owner brief 2026-12-23):
   * rendered as crisp inline-SVG <rect> runs at an integer scale —
   * every pixel sharp. With a `slug`, the head is GENERATED from the
   * slug (hashSlug → shape × antenna × eyes × mouth × eye color —
   * deterministic, the same slug renders the same avatar on every
   * reload); without it the default ROBOT_GRID mark renders. Colors
   * come from ./robot (the §2.4 token discipline: no raw color literals
   * here).
   */
  import {
    ROBOT_GRID,
    robotRects,
    robotSize,
    slugAvatar,
    type AvatarPalette
  } from './robot';

  interface Props {
    /** integer pixel scale (SVG rects stay crisp at any integer) */
    scale?: number;
    /** the agent slug — generates the deterministic avatar head */
    slug?: string;
  }

  let { scale = 5, slug = undefined }: Props = $props();

  const avatar = $derived(
    slug === undefined
      ? { grid: ROBOT_GRID, pal: null as AvatarPalette | null }
      : slugAvatar(slug)
  );
  const rects = $derived(robotRects(avatar.grid, avatar.pal ?? undefined));
  const size = $derived(robotSize(avatar.grid));
</script>

<svg
  width={size.cols * scale}
  height={size.rows * scale}
  viewBox="0 0 {size.cols} {size.rows}"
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
