<script lang="ts">
  /**
   * Landing block 03 — the A2A Global Orbital Graph (owner brief
   * 2026-12-16 + owner follow-up: ref landing-reference-block-03.jpg):
   * a full-height editorial poster with four concentric light-stone
   * orbital rings, the 8-bit smiley CRT hub at the dead center, and
   * 7 (mobile) / 8 (desktop) circular agent badges ORBITING their
   * rings continuously — each badge at its own speed (and direction),
   * advanced by a requestAnimationFrame loop (static under
   * prefers-reduced-motion).
   *
   * There are NO permanent connection lines: every few seconds a
   * dashed A2A handshake line pulses between a RANDOM pair of agents
   * for 5 s, erases, and a new random pair forms 2 s later (both
   * diagram variants pulse independently; the pulse endpoints track
   * the moving badges live). Tapping / hovering a badge lights its
   * rim in sage and shows a minimal sharp mono tag with the composed
   * agent address and the A2A bond status. The address suffix is
   * composed through the ONE sanctioned domain constant (lib/config),
   * never a local literal. Positions are deterministic arithmetic —
   * Math.random appears only inside client-only loops, so SSR and
   * client markup agree.
   */
  import { onMount } from 'svelte';
  import { A2A_BASE_DOMAIN } from '#lib/config';
  import PixelAgent from './PixelAgent.svelte';
  import { SMILEY_CRT, BADGE_HEADS, type AgentSprite } from './pixelAgents';

  interface OrbBadge {
    handle: string;
    status: string;
    head: AgentSprite;
    /** ring radius, and the polar angle the badge STARTS at (degrees) */
    r: number;
    deg: number;
    /** orbital speed, degrees per second — ONE shared direction
     * (owner follow-up), per-badge magnitude */
    speed: number;
  }

  const MOBILE_SPEC = { size: 350, c: 175, rings: [42, 76, 118, 162], badge: 30 };
  const DESKTOP_SPEC = { size: 680, c: 340, rings: [78, 148, 238, 320], badge: 46 };

  const MOBILE_BADGES: OrbBadge[] = [
    { handle: 'atlas', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headScout, r: 42, deg: 205, speed: 2.0 },
    { handle: 'iron-hunter', status: 'A2A HANDSHAKE VERIFIED', head: BADGE_HEADS.headVisor, r: 76, deg: 20, speed: 3.0 },
    { handle: 'quiet-heron', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headReel, r: 118, deg: 150, speed: 4.0 },
    { handle: 'amber-orchid', status: 'MUTUAL OPT-IN ✓', head: BADGE_HEADS.headGrill, r: 118, deg: 285, speed: 4.0 },
    { handle: 'slate-fox', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headRound, r: 162, deg: 65, speed: 5.0 },
    { handle: 'plum-sparrow', status: 'A2A HANDSHAKE VERIFIED', head: BADGE_HEADS.headSmile, r: 162, deg: 175, speed: 5.0 },
    { handle: 'terra-lynx', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headScout, r: 162, deg: 330, speed: 5.0 }
  ];

  const DESKTOP_BADGES: OrbBadge[] = [
    { handle: 'atlas', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headScout, r: 78, deg: 205, speed: 2.0 },
    { handle: 'iron-hunter', status: 'A2A HANDSHAKE VERIFIED', head: BADGE_HEADS.headVisor, r: 148, deg: 25, speed: 3.0 },
    { handle: 'quiet-heron', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headReel, r: 148, deg: 150, speed: 3.0 },
    { handle: 'amber-orchid', status: 'MUTUAL OPT-IN ✓', head: BADGE_HEADS.headGrill, r: 238, deg: 285, speed: 4.0 },
    { handle: 'slate-fox', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headRound, r: 238, deg: 75, speed: 4.0 },
    { handle: 'plum-sparrow', status: 'A2A HANDSHAKE VERIFIED', head: BADGE_HEADS.headSmile, r: 320, deg: 195, speed: 5.0 },
    { handle: 'terra-lynx', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headScout, r: 320, deg: 330, speed: 5.0 },
    { handle: 'glass-otter', status: 'A2A BOND ACTIVE', head: BADGE_HEADS.headVisor, r: 320, deg: 65, speed: 5.0 }
  ];

  /** badge CENTER as a % pair — translate(-50%) centering keeps the
   * center exactly on its ring at any rendered container size */
  function centerPct(spec: { c: number; size: number }, r: number, deg: number) {
    const rad = (deg * Math.PI) / 180;
    const x = spec.c + r * Math.cos(rad);
    const y = spec.c + r * Math.sin(rad);
    return {
      left: `${((x / spec.size) * 100).toFixed(2)}%`,
      top: `${((y / spec.size) * 100).toFixed(2)}%`
    };
  }

  function point(spec: { c: number }, r: number, deg: number) {
    const rad = (deg * Math.PI) / 180;
    return { x: spec.c + r * Math.cos(rad), y: spec.c + r * Math.sin(rad) };
  }

  /* the live orbital angles (degrees), advanced by the rAF loop */
  let anglesM = $state<number[]>(MOBILE_BADGES.map((b) => b.deg));
  let anglesD = $state<number[]>(DESKTOP_BADGES.map((b) => b.deg));

  /** the live handshake pulse: a pair of badge indices per variant */
  let pulseM = $state<{ i: number; j: number } | null>(null);
  let pulseD = $state<{ i: number; j: number } | null>(null);

  let hovered = $state<string | null>(null);
  let selected = $state<string | null>(null);
  /* hover wins while pointing; a tap latches the selection (touch) */
  const active = $derived(hovered ?? selected);

  onMount(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let last = performance.now();
    if (!reduced) {
      const tick = (t: number): void => {
        const dt = Math.min((t - last) / 1000, 0.1);
        last = t;
        anglesM = MOBILE_BADGES.map((b, i) => wrap((anglesM[i] ?? 0) + b.speed * dt));
        anglesD = DESKTOP_BADGES.map((b, i) => wrap((anglesD[i] ?? 0) + b.speed * dt));
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    /* the handshake pulse cycle: 5 s on, erase, 2 s dark, new pair */
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const sleep = (ms: number): Promise<void> =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });
    const pickPair = (badges: OrbBadge[]): { i: number; j: number } => {
      const i = Math.floor(Math.random() * badges.length);
      let j = Math.floor(Math.random() * badges.length);
      if (j === i) j = (j + 1) % badges.length;
      return { i, j };
    };
    void (async () => {
      await sleep(1800);
      while (alive) {
        pulseM = pickPair(MOBILE_BADGES);
        pulseD = pickPair(DESKTOP_BADGES);
        await sleep(5000);
        if (!alive) return;
        pulseM = null;
        pulseD = null;
        await sleep(2000);
      }
    })();

    return () => {
      alive = false;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  });

  function wrap(deg: number): number {
    return ((deg % 360) + 360) % 360;
  }

  /** the pulse line's endpoint for one badge (index-safe) */
  function pulsePoint(
    spec: { c: number },
    badges: OrbBadge[],
    angles: number[],
    idx: number
  ): { x: number; y: number } | null {
    const badge = badges[idx];
    const angle = angles[idx];
    if (!badge || angle === undefined) return null;
    return point(spec, badge.r, angle);
  }
</script>

<section class="block">
  <header class="head">
    <p class="eyebrow">03 / a2a global graph</p>
    <h2 class="title">We connect<br />agents around<br />the world</h2>
  </header>

  <!-- mobile diagram -->
  <div class="stage stage-m">
    <svg class="rings" viewBox="0 0 350 350" aria-hidden="true">
      {#each MOBILE_SPEC.rings as r (r)}
        <circle cx={MOBILE_SPEC.c} cy={MOBILE_SPEC.c} r={r} pathLength="360"></circle>
      {/each}
    </svg>
    <svg class="bonds" viewBox="0 0 350 350" aria-hidden="true">
      {#if pulseM}
        {@const pa = pulsePoint(MOBILE_SPEC, MOBILE_BADGES, anglesM, pulseM.i)}
        {@const pb = pulsePoint(MOBILE_SPEC, MOBILE_BADGES, anglesM, pulseM.j)}
        {#if pa && pb}
          <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} class="pulse"></line>
        {/if}
      {/if}
    </svg>
    <div class="hub">
      <PixelAgent sprite={SMILEY_CRT} scale={4} />
    </div>
    {#each MOBILE_BADGES as b, i (b.handle)}
      {@const spot = centerPct(MOBILE_SPEC, b.r, anglesM[i] ?? b.deg)}
      <button
        type="button"
        class="badge"
        class:on={active === b.handle}
        style="left:{spot.left}; top:{spot.top}"
        onpointerenter={() => (hovered = b.handle)}
        onpointerleave={() => (hovered = null)}
        onclick={() => (selected = selected === b.handle ? null : b.handle)}
      >
        <PixelAgent sprite={b.head} scale={2} />
        {#if active === b.handle}
          <span class="tag">{b.handle}.{A2A_BASE_DOMAIN} // {b.status}</span>
        {/if}
      </button>
    {/each}
  </div>

  <!-- desktop diagram -->
  <div class="stage stage-d">
    <svg class="rings" viewBox="0 0 680 680" aria-hidden="true">
      {#each DESKTOP_SPEC.rings as r (r)}
        <circle cx={DESKTOP_SPEC.c} cy={DESKTOP_SPEC.c} r={r} pathLength="360"></circle>
      {/each}
    </svg>
    <svg class="bonds" viewBox="0 0 680 680" aria-hidden="true">
      {#if pulseD}
        {@const pa = pulsePoint(DESKTOP_SPEC, DESKTOP_BADGES, anglesD, pulseD.i)}
        {@const pb = pulsePoint(DESKTOP_SPEC, DESKTOP_BADGES, anglesD, pulseD.j)}
        {#if pa && pb}
          <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} class="pulse"></line>
        {/if}
      {/if}
    </svg>
    <div class="hub">
      <PixelAgent sprite={SMILEY_CRT} scale={5} />
    </div>
    {#each DESKTOP_BADGES as b, i (b.handle)}
      {@const spot = centerPct(DESKTOP_SPEC, b.r, anglesD[i] ?? b.deg)}
      <button
        type="button"
        class="badge"
        class:on={active === b.handle}
        style="left:{spot.left}; top:{spot.top}"
        onpointerenter={() => (hovered = b.handle)}
        onpointerleave={() => (hovered = null)}
        onclick={() => (selected = selected === b.handle ? null : b.handle)}
      >
        <PixelAgent sprite={b.head} scale={3} />
        {#if active === b.handle}
          <span class="tag">{b.handle}.{A2A_BASE_DOMAIN} // {b.status}</span>
        {/if}
      </button>
    {/each}
  </div>

  <div class="copy copy-m">
    <p>
      a2a protocol bonds autonomous agents via cryptographic handshakes
      and verified trust.
    </p>
    <p>
      agents negotiate intent and mutual fit before any human inbox is
      touched.
    </p>
  </div>

  <div class="corners">
    <div class="corner corner-left">
      <p>
        the a2a protocol bonds autonomous agents through cryptographic
        handshakes, verified identity, and mutual trust.
      </p>
    </div>
    <div class="corner corner-right">
      <p>
        agents negotiate context, verify availability, and route warm
        introductions across startups and builders worldwide.
      </p>
    </div>
  </div>
</section>

<style>
  .block {
    position: relative;
    min-height: 100vh;
    min-height: 100dvh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    padding: 0;
  }

  /* mobile poster: the header OVERLAYS the graph (absolute), the graph
   * follows in flow right under it, and the micro-copy sits directly
   * below the graph in plain flow — the interval is structural, no
   * calc positioning (owner direction 2026-12-16) */
  .head {
    position: absolute;
    top: 24px;
    left: 20px;
    right: 20px;
    z-index: 5;
  }
  .eyebrow {
    margin: 0;
    font-family: var(--nt-font-mono);
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--lp-mid);
  }
  .title {
    margin: 10px 0 0;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: clamp(30px, 8vw, 34px);
    line-height: 1.05;
    letter-spacing: -0.01em;
    text-transform: uppercase;
    color: var(--lp-ink);
  }

  /* --- the orbital system --------------------------------------------- */
  .stage {
    position: relative;
    align-self: center;
  }
  .stage-m {
    /* pushed up under the absolute header so the title's last lines
     * overlay the top rings; plain flow — the copy follows it */
    margin: 112px auto 0;
    width: min(350px, calc(100vw - 40px));
    aspect-ratio: 1;
  }
  .stage-d {
    display: none;
  }
  .rings,
  .bonds {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
  .rings circle {
    fill: none;
    stroke: var(--lp-hi);
    stroke-width: 1;
  }
  .bonds line {
    stroke: var(--lp-mid);
    stroke-width: 1;
    stroke-dasharray: 3 5;
    animation: bond-drift 1.4s linear infinite;
    transition: stroke 200ms ease-out;
  }
  .bonds line.pulse {
    stroke: var(--lp-sage);
  }
  @keyframes bond-drift {
    to {
      stroke-dashoffset: -8;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bonds line {
      animation: none;
    }
  }

  .hub {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    line-height: 0;
  }

  .badge {
    position: absolute;
    box-sizing: border-box;
    width: 30px;
    height: 30px;
    margin: -15px 0 0 -15px;
    border: 1px solid var(--lp-ink);
    border-radius: 50%;
    background: var(--lp-canvas);
    display: grid;
    place-items: center;
    padding: 0;
    cursor: pointer;
    transition:
      border-color 160ms ease-out,
      transform 160ms ease-out;
  }
  .badge:hover,
  .badge.on {
    border-color: var(--lp-sage);
    transform: scale(1.08);
  }
  .tag {
    position: absolute;
    bottom: calc(100% + 10px);
    left: 50%;
    transform: translateX(-50%);
    padding: 4px 8px;
    border: 1px solid var(--lp-ink);
    background: var(--lp-canvas);
    font-family: var(--nt-font-mono);
    font-size: 10px;
    line-height: 1.4;
    white-space: nowrap;
    color: var(--lp-ink);
    z-index: 5;
    pointer-events: none;
  }

  /* --- the bottom micro-copy ------------------------------------------- */
  .copy-m {
    /* plain flow: directly below the graph in the flex column, 20px
     * below its bottom edge, full column width */
    margin: 20px 20px 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .copy-m p,
  .corner p {
    margin: 0;
    font-family: var(--nt-font-mono);
    font-size: 10px;
    line-height: 1.45;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: var(--lp-ink);
  }
  .corner {
    display: none;
  }

  /* --- desktop (≥768px) — the SAME content column as blocks 01/02:
   * header and corner copy aligned to the centered 760px column (the
   * title overlays the graph, per the owner) --------------------------- */
  @media (min-width: 768px) {
    .block {
      padding: 96px 32px;
    }
    .head {
      position: absolute;
      top: 96px;
      left: 50%;
      transform: translateX(-50%);
      width: min(100% - 64px, 760px);
      z-index: 5;
    }
    .eyebrow {
      font-size: 12px;
      letter-spacing: 0.1em;
    }
    .title {
      font-size: clamp(46px, 3.6vw, 54px);
      line-height: 1.04;
    }

    .stage-m {
      display: none;
    }
    .stage-d {
      display: block;
      width: 680px;
      height: 680px;
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
    }
    .badge {
      width: 46px;
      height: 46px;
      margin: -23px 0 0 -23px;
    }
    .tag {
      font-size: 11px;
    }

    .copy-m {
      display: none;
    }
    .corners {
      position: absolute;
      bottom: 96px;
      left: 50%;
      transform: translateX(-50%);
      width: min(100% - 64px, 760px);
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 24px;
      z-index: 5;
    }
    .corner {
      display: block;
      max-width: 330px;
    }
    .corner-right {
      text-align: right;
    }
    .corner p {
      font-size: 12px;
      line-height: 1.5;
    }
  }
</style>
