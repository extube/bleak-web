<!--
  PixelBubble — a reusable 8-bit pixel-art speech bubble (owner spec,
  2026-12-13). Completely transparent interior: ONE clip-path polygon
  traces the outer perimeter clockwise and the inner cutout
  counter-clockwise, leaving a hollow 1-grid-unit pixel ring with
  strict 90-degree stepped corners (3 x 1x1 steps, never diagonal) and
  a stepped pixel tail at the bottom-left (drops 6 units down, climbs
  back in 1x1 stairs). The wrapper reserves calc(var(--px) * 6) of
  bottom padding so the tail is never clipped, and carries the purple
  neon glow.

  The host page must load the pixel font (the landing imports
  '@fontsource/press-start-2p'); no font @import lives here.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    text = 'NOTEXT.ME',
    px = 4,
    // the landing passes nothing and gets the repo token tone
    // (--color-landing-msg); the raw hex default lives out of the
    // component because .svelte sources are token-disciplined (§2.4).
    color = '',
    glowColor = 'rgba(138, 63, 252, 0.75)',
    children = null
  }: {
    text?: string;
    px?: number;
    color?: string;
    glowColor?: string;
    children?: Snippet | null;
  } = $props();

  const borderColor = $derived(color || 'var(--color-landing-msg)');
</script>

<div
  class="pixel-bubble"
  style="--px: {px}px; --border-color: {borderColor}; --glow-color: {glowColor};"
>
  <div class="pixel-border" aria-hidden="true"></div>
  <div class="pixel-content">
    {#if children}
      {@render children()}
    {:else}
      {text}
    {/if}
  </div>
</div>

<style>
  .pixel-bubble {
    position: relative;
    display: inline-block;
    /* Reserve space at the bottom so the 6-unit tail never gets clipped */
    padding-bottom: calc(var(--px) * 6);
    filter: drop-shadow(0 0 8px var(--glow-color))
      drop-shadow(0 0 16px rgba(100, 30, 210, 0.45));
  }

  .pixel-content {
    position: relative;
    z-index: 1;
    padding: calc(var(--px) * 4) calc(var(--px) * 6);
    font-family: 'Press Start 2P', var(--font-pixel), monospace;
    font-size: calc(var(--px) * 4);
    line-height: 1.5;
    color: var(--border-color);
    text-shadow: 0 0 8px var(--glow-color);
    background: transparent;
  }

  /* Pure 1px-thick hollow pixel ring with 90-degree stepped corners & tail */
  .pixel-border {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-color: var(--border-color);

    /* Shorthand variables for grid offsets */
    --p1: var(--px);
    --p2: calc(var(--px) * 2);
    --p3: calc(var(--px) * 3);
    --p4: calc(var(--px) * 4);

    /* Bottom edge of main box sits 6 units above total container bottom */
    --b0: calc(100% - var(--px) * 6);
    --b1: calc(100% - var(--px) * 7);
    --b2: calc(100% - var(--px) * 8);
    --b3: calc(100% - var(--px) * 9);
    --b4: calc(100% - var(--px) * 10);

    /* Tail coordinates (starts 7 units from left edge, drops 6 units down) */
    --t-left: calc(var(--px) * 7);
    --t-left-in: calc(var(--px) * 8);

    clip-path: polygon(
      /* === OUTER PERIMETER (Clockwise) === */
      /* Top-left corner */
      var(--p3) 0,
      /* Top-right corner */
      calc(100% - var(--p3)) 0,
      calc(100% - var(--p3)) var(--p1),
      calc(100% - var(--p2)) var(--p1),
      calc(100% - var(--p2)) var(--p2),
      calc(100% - var(--p1)) var(--p2),
      calc(100% - var(--p1)) var(--p3),
      100% var(--p3),

      /* Bottom-right corner */
      100% var(--b3),
      calc(100% - var(--p1)) var(--b3),
      calc(100% - var(--p1)) var(--b2),
      calc(100% - var(--p2)) var(--b2),
      calc(100% - var(--p2)) var(--b1),
      calc(100% - var(--p3)) var(--b1),
      calc(100% - var(--p3)) var(--b0),

      /* Tail outer right staircase (stepping down-left to tip) */
      calc(var(--px) * 14) var(--b0),
      calc(var(--px) * 14) calc(100% - var(--px) * 5),
      calc(var(--px) * 13) calc(100% - var(--px) * 5),
      calc(var(--px) * 13) calc(100% - var(--px) * 4),
      calc(var(--px) * 12) calc(100% - var(--px) * 4),
      calc(var(--px) * 12) calc(100% - var(--px) * 3),
      calc(var(--px) * 11) calc(100% - var(--px) * 3),
      calc(var(--px) * 11) calc(100% - var(--px) * 2),
      calc(var(--px) * 10) calc(100% - var(--px) * 2),
      calc(var(--px) * 10) calc(100% - var(--px) * 1),
      calc(var(--px) * 9) calc(100% - var(--px) * 1),
      calc(var(--px) * 9) 100%,

      /* Tail tip & outer left vertical drop */
      var(--t-left) 100%,
      var(--t-left) var(--b0),

      /* Bottom-left corner */
      var(--p3) var(--b0),
      var(--p3) var(--b1),
      var(--p2) var(--b1),
      var(--p2) var(--b2),
      var(--p1) var(--b2),
      var(--p1) var(--b3),
      0 var(--b3),

      /* Top-left corner finish */
      0 var(--p3),
      var(--p1) var(--p3),
      var(--p1) var(--p2),
      var(--p2) var(--p2),
      var(--p2) var(--p1),
      var(--p3) var(--p1),

      /* === INNER CUTOUT (Counter-Clockwise to make center 100% transparent) === */
      var(--p3) var(--p2),
      var(--p2) var(--p2),
      var(--p2) var(--p3),
      var(--p1) var(--p3),
      var(--p1) var(--b3),
      var(--p2) var(--b3),
      var(--p2) var(--b2),
      var(--p3) var(--b2),
      var(--p3) var(--b1),

      /* Tail inner left & tip */
      var(--t-left-in) var(--b1),
      var(--t-left-in) calc(100% - var(--px) * 1),
      calc(var(--px) * 9) calc(100% - var(--px) * 1),
      calc(var(--px) * 9) calc(100% - var(--px) * 2),
      calc(var(--px) * 10) calc(100% - var(--px) * 2),
      calc(var(--px) * 10) calc(100% - var(--px) * 3),
      calc(var(--px) * 11) calc(100% - var(--px) * 3),
      calc(var(--px) * 11) calc(100% - var(--px) * 4),
      calc(var(--px) * 12) calc(100% - var(--px) * 4),
      calc(var(--px) * 12) calc(100% - var(--px) * 5),
      calc(var(--px) * 13) calc(100% - var(--px) * 5),
      calc(var(--px) * 13) var(--b1),

      /* Inner bottom-right, top-right, top-left */
      calc(100% - var(--p3)) var(--b1),
      calc(100% - var(--p3)) var(--b2),
      calc(100% - var(--p2)) var(--b2),
      calc(100% - var(--p2)) var(--b3),
      calc(100% - var(--p1)) var(--b3),
      calc(100% - var(--p1)) var(--p3),
      calc(100% - var(--p2)) var(--p3),
      calc(100% - var(--p2)) var(--p2),
      calc(100% - var(--p3)) var(--p2),
      var(--p3) var(--p2)
    );
  }
</style>
