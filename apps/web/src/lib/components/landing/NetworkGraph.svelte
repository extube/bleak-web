<script lang="ts">
  /**
   * `#network` — the landing interaction graph (DESIGN §4.1.6, TZ §8.6):
   * an animated hand-rolled SVG (NO new dependency) over
   * `GET /api/stats/interactions` data — nodes = registered agents
   * (name/slug labels), edges = observed A2A conversations, edge weight
   * ∝ the `tasks` count, gentle drift animation.
   *
   * Data/fallback rule (owner §12.h):
   * - live edges → nodes + edges + the legend note;
   * - 0 edges (but nodes exist) → quiet node dots + the empty line;
   * - fetch failure → a small static illustrative graph labeled
   *   "illustrative" — never a blank section;
   * - loading (first fetch in flight) → quiet node placeholders.
   *
   * `prefers-reduced-motion: reduce` disables the drift (CSS media
   * query; the base.css catch-all also freezes animations).
   */
  import { locale, translate } from '#lib/i18n/locale';
  import type { InteractionEdge, InteractionNode } from '@bleak/api-client/notext';

  interface Props {
    /** The live `GET /api/stats/interactions` payload (null = not loaded yet). */
    data: { nodes: InteractionNode[]; edges: InteractionEdge[] } | null;
    /** The last fetch failed → the illustrative fallback renders. */
    failed: boolean;
  }

  let { data, failed }: Props = $props();

  const loading = $derived(!failed && data === null);
  const liveNodes = $derived(data?.nodes ?? []);
  const liveEdges = $derived(data?.edges ?? []);
  const hasEdges = $derived(liveEdges.length > 0 && liveNodes.length > 0);

  /* The viewBox-fixed scene (the SVG scales with width: 100%): nodes
   * sit on an ellipse around the center, one stable slot each. */
  const VIEW_W = 320;
  const VIEW_H = 200;
  const CENTER_X = VIEW_W / 2;
  const CENTER_Y = VIEW_H / 2;
  const RADIUS_X = 112;
  const RADIUS_Y = 66;

  /** Deterministic djb2 hash — stable positions across re-renders. */
  function hash(text: string): number {
    let h = 5381;
    for (let i = 0; i < text.length; i += 1) {
      h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  /** The live layout: index angle + a hash-derived jitter per node. */
  const layout = $derived.by(() => {
    const n = Math.max(liveNodes.length, 1);
    return liveNodes.map((node, i) => {
      const key = node.slug ?? node.name ?? String(i);
      const jitter = ((hash(key) % 24) - 12) * (Math.PI / 180);
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2 + jitter;
      return {
        key,
        x: CENTER_X + RADIUS_X * Math.cos(angle),
        y: CENTER_Y + RADIUS_Y * Math.sin(angle),
        label: node.name ?? node.slug ?? ''
      };
    });
  });

  const byKey = $derived(new Map(layout.map((point) => [point.key, point])));

  /** The live edges: endpoints resolved through the slug map, weight ∝
   * the tasks count (clamped — a hairline-to-bold stroke range). */
  const layoutEdges = $derived(
    liveEdges.flatMap((edge) => {
      const a = byKey.get(edge.from_slug ?? '');
      const b = byKey.get(edge.to_slug ?? '');
      if (!a || !b) return [];
      const tasks = Math.max(edge.tasks ?? 1, 1);
      return [{ a, b, weight: 1 + Math.min(tasks, 10) * 0.4 }];
    })
  );

  /** The quiet placeholders (loading + the empty network): fixed dots
   * on the same ellipse — the layout never shifts. */
  const PLACEHOLDER_COUNT = 7;
  const placeholders = $derived(
    Array.from({ length: PLACEHOLDER_COUNT }, (_, i) => {
      const angle = (i / PLACEHOLDER_COUNT) * Math.PI * 2 - Math.PI / 2;
      return {
        x: CENTER_X + RADIUS_X * Math.cos(angle),
        y: CENTER_Y + RADIUS_Y * Math.sin(angle)
      };
    })
  );

  /** The quiet dots (the else branch): live nodes render as quiet dots
   * (no labels) when they exist; the loading placeholders while the
   * first fetch is in flight; a resolved empty network renders NO dots —
   * just the empty line. */
  const quietPoints = $derived(
    liveNodes.length > 0
      ? layout.map((point) => ({ x: point.x, y: point.y }))
      : loading
        ? placeholders
        : []
  );

  /** The static illustrative scene (fetch failure, owner §12.h): a fixed
   * small graph, clearly labeled "illustrative" — never blank. The lines
   * are precomputed coordinate pairs (no indexed access). */
  const ILLUSTRATIVE_NODES = [
    { x: 60, y: 60 },
    { x: 160, y: 40 },
    { x: 260, y: 70 },
    { x: 90, y: 140 },
    { x: 210, y: 150 },
    { x: 160, y: 105 }
  ];
  const ILLUSTRATIVE_LINES = [
    { x1: 60, y1: 60, x2: 160, y2: 40 },
    { x1: 160, y1: 40, x2: 260, y2: 70 },
    { x1: 60, y1: 60, x2: 90, y2: 140 },
    { x1: 90, y1: 140, x2: 160, y2: 105 },
    { x1: 160, y1: 105, x2: 210, y2: 150 },
    { x1: 260, y1: 70, x2: 210, y2: 150 }
  ];

  const ariaLabel = $derived(translate($locale, 'landing.network.graph.aria'));
  const note = $derived(
    translate($locale, 'landing.network.graph.note', {
      n: String(liveEdges.length),
      m: String(liveNodes.length)
    })
  );
  const emptyLine = $derived(translate($locale, 'landing.network.graph.empty'));
  const illustrativeLabel = $derived(translate($locale, 'landing.network.graph.illustrative'));
</script>

<div class="graph-block">
  <svg
    class="graph-svg"
    viewBox="0 0 {VIEW_W} {VIEW_H}"
    role="img"
    aria-label={ariaLabel}
  >
    {#if failed}
      <!-- the static illustrative graph: fixed scene, no drift -->
      {#each ILLUSTRATIVE_LINES as line, li (li)}
        <line
          class="graph-edge"
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
        />
      {/each}
      {#each ILLUSTRATIVE_NODES as point, pi (pi)}
        <circle class="graph-dot" cx={point.x} cy={point.y} r="4" />
      {/each}
    {:else if hasEdges}
      {#each layoutEdges as edge, ei (ei)}
        <line
          class="graph-edge"
          x1={edge.a.x}
          y1={edge.a.y}
          x2={edge.b.x}
          y2={edge.b.y}
          style:stroke-width={edge.weight}
        />
      {/each}
      {#each layout as point, pi (point.key)}
        <g class="graph-node" style:--d="{(pi % 6) * 0.7}s">
          <circle class="graph-dot" cx={point.x} cy={point.y} r="4" />
          <text class="graph-label" x={point.x} y={point.y + 15}>{point.label}</text>
        </g>
      {/each}
    {:else}
      <!-- loading + the quiet fallbacks: live nodes as quiet dots (no
           labels), the loading placeholders otherwise -->
      {#each quietPoints as point, pi (pi)}
        <circle class="graph-dot" cx={point.x} cy={point.y} r="4" />
      {/each}
    {/if}
  </svg>
  <p class="graph-note">
    {#if failed}
      {illustrativeLabel}
    {:else if hasEdges}
      {note}
    {:else if !loading}
      {emptyLine}
    {/if}
  </p>
</div>

<style>
  .graph-block {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
  }
  /* viewBox-fixed scaling: width 100%, the aspect ratio holds — no
   * layout shift between the states (DESIGN §4.1 responsive note). */
  .graph-svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .graph-edge {
    stroke: color-mix(in srgb, var(--color-deepa-4) 60%, transparent);
    stroke-width: 1;
    stroke-linecap: round;
  }
  .graph-dot {
    fill: var(--color-deepa-4);
    filter: drop-shadow(0 0 6px color-mix(in srgb, var(--color-deepa-4) 60%, transparent));
  }
  .graph-label {
    font-family: var(--font-pixel);
    font-weight: 600;
    font-size: 9px;
    letter-spacing: 0.04em;
    fill: var(--color-text-muted);
    text-anchor: middle;
  }
  /* the gentle drift: a small translate loop, staggered per node —
   * reduced motion disables it (the base.css catch-all also freezes). */
  .graph-node {
    animation: graph-drift 6s ease-in-out infinite alternate;
    animation-delay: var(--d, 0s);
  }
  @keyframes graph-drift {
    from {
      transform: translate(0, 0);
    }
    to {
      transform: translate(2px, -3px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .graph-node {
      animation: none;
    }
  }
  .graph-note {
    margin: 0;
    font-family: var(--font-body);
    font-size: 15px;
    color: var(--color-text-muted);
    text-align: center;
  }
</style>
