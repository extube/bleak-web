<script lang="ts">
  /**
   * The landing's horizon (owner brief 2026-12-15 + continuations and
   * follow-ups 2026-12-16/17): the 8-bit agent queue standing on the
   * 1px charcoal ground rule. The rule IS the overlay sheet's leading
   * top edge; the agents overhang ABOVE it (absolutely positioned
   * strip, feet resting exactly on the rule), so at scroll zero the
   * full queue is visible against the hero's empty lower band, with
   * the sheet's curtain interval below the line.
   *
   * TWO compositions from one roster, switched by CSS (SSR-safe):
   *   - MOBILE (<768px): 9 agents at scale 3, left-anchored, the
   *     rightmost cropping at the screen edge;
   *   - DESKTOP (≥768px): the 28-agent panorama at scale 4, centered
   *     so both edges crop naturally.
   *
   * QUESTION BUBBLES (owner direction 2026-12-17): every few seconds
   * random app-resolving questions pop in chips above the line — all
   * chips ride ONE uniform height (a fixed offset above the row's
   * bottom, never tied to an agent's own height). A chip NEVER crosses
   * the queue's left/right borders: when its anchored agent stands
   * near an edge, the chip shifts inward and its TAIL slides along the
   * chip's underside to stay pointed at that agent (the tail x is a
   * CSS var computed per chip). Static under prefers-reduced-motion.
   */
  import { onMount } from 'svelte';
  import { locale, translate } from '#lib/i18n/locale';
  import PixelAgent from './PixelAgent.svelte';
  import {
    SPRITES,
    spriteSize,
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

  /* --- question bubbles ---------------------------------------------- */

  /* The chips speak the site language (lp.queue.* — the owner's
   * TEN-replica list 2026-12-17, re-derived with the locale; the
   * rotation loop reads the current array each cycle). */
  const QUESTIONS: string[] = $derived([
    translate($locale, 'lp.queue.q1'),
    translate($locale, 'lp.queue.q2'),
    translate($locale, 'lp.queue.q3'),
    translate($locale, 'lp.queue.q4'),
    translate($locale, 'lp.queue.q5'),
    translate($locale, 'lp.queue.q6'),
    translate($locale, 'lp.queue.q7'),
    translate($locale, 'lp.queue.q8'),
    translate($locale, 'lp.queue.q9'),
    translate($locale, 'lp.queue.q10')
  ]);

  /** the chip's text-width estimate — latin ≈ 0.62 em per char, CJK
   * (zh/ja values) ≈ 1 em, so the zh/ja chips never overflow */
  function chipTextWidth(text: string, fontSize: number): number {
    let em = 0;
    for (const ch of text) em += ch.codePointAt(0)! > 0x2e80 ? 1 : 0.62;
    return fontSize * em + 26;
  }

  /** content-space centers/widths per variant (deterministic) */
  function layout(agents: AgentInstance[], scale: number) {
    let x = 0;
    const centers: number[] = [];
    for (const a of agents) {
      const w = spriteSize(SPRITES[a.sprite]).cols * scale;
      centers.push(x + w / 2);
      x += w;
    }
    return { centers, total: x };
  }

  const mobileLayout = layout(mobileAgents, 3);
  const desktopLayout = layout(desktopAgents, 4);

  interface Chip {
    /** viewport-space x of the chip's left edge */
    x: number;
    /** tail x relative to the chip's left edge (points at the agent) */
    tail: number;
    text: string;
  }

  let chipsM = $state<Chip[]>([]);
  let chipsD = $state<Chip[]>([]);

  onMount(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const sleep = (ms: number): Promise<void> =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });

    /* chips never cross the queue's borders: the box shifts inward and
     * the tail slides to stay over the agent */
    const makeChip = (
      agentCenter: number,
      text: string,
      margin: number,
      fontSize: number,
      vw: number
    ): Chip => {
      const chipW = chipTextWidth(text, fontSize);
      const min = margin;
      const max = vw - margin - chipW;
      const x = Math.max(min, Math.min(max, agentCenter - chipW / 2));
      const tail = Math.max(12, Math.min(chipW - 12, agentCenter - x));
      return { x: Number(x.toFixed(1)), tail: Number(tail.toFixed(1)), text };
    };

    void (async () => {
      await sleep(2400);
      while (alive) {
        const vw = window.innerWidth;
        const fontSizeM = 13;
        const fontSizeD = 14;
        const marginM = 20;
        const marginD = 32;

        const text =
          QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)] ?? '';
        const mLeft = (vw - mobileLayout.total) / 2;
        const safeM = mobileLayout.centers
          .map((c, idx) => ({ c: mLeft + c, idx }))
          .filter(({ c }) => c >= marginM && c <= vw - marginM);
        const mi =
          safeM[Math.floor(Math.random() * safeM.length)]?.idx ??
          mobileLayout.centers.length - 1;
        const centerM = (safeM[mi] ?? { c: 0 }).c;
        chipsM = [makeChip(centerM, text, marginM, fontSizeM, vw)];

        const safeD = desktopLayout.centers
          .map((c, idx) => ({ c, idx }))
          .filter(
            ({ c }) =>
              (vw - desktopLayout.total) / 2 + c >= marginD &&
              (vw - desktopLayout.total) / 2 + c <= vw - marginD
          );
        const poolD = safeD.length > 0 ? safeD : desktopLayout.centers.map((c, idx) => ({ c, idx }));
        const first = poolD[Math.floor(Math.random() * poolD.length)];
        if (!first) return;
        chipsD = [
          makeChip(
            (vw - desktopLayout.total) / 2 + first.c,
            text,
            marginD,
            fontSizeD,
            vw
          )
        ];

        await sleep(4200);
        if (!alive) return;
        chipsM = [];
        chipsD = [];
        await sleep(1800);
      }
    })();

    return () => {
      alive = false;
      clearTimeout(timer);
    };
  });

</script>

<div class="queue" aria-hidden="true">
  <!-- the overhang strip: full queue width, clipped, feet on the rule -->
  <div class="horizon">
    <!-- mobile line -->
    <div class="row row-mobile">
      {#each chipsM as c, k (k)}
        <span
          class="q"
          style="left: {c.x}px; --tail-x: {c.tail}px"
          aria-hidden="true">{c.text}</span
        >
      {/each}
      {#each mobileAgents as a, i (i)}
        <span class="slot">
          <PixelAgent
            sprite={SPRITES[a.sprite]}
            scale={3}
            facing={a.facing}
            delay={a.delay}
            dur={a.dur}
            tickDelay={a.tickDelay}
          />
        </span>
      {/each}
    </div>
    <!-- desktop panorama -->
    <div class="row row-desktop">
      {#each chipsD as c, k (k)}
        <span
          class="q"
          style="left: {c.x}px; --tail-x: {c.tail}px"
          aria-hidden="true">{c.text}</span
        >
      {/each}
      {#each desktopAgents as a, i (i)}
        <span class="slot">
          <PixelAgent
            sprite={SPRITES[a.sprite]}
            scale={4}
            facing={a.facing}
            delay={a.delay}
            dur={a.dur}
            tickDelay={a.tickDelay}
            tip={SPRITES[a.sprite].role}
          />
        </span>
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
   * the viewport width, clips the row's horizontal overflow. The top
   * headroom hosts the raised question chips inside the clip region. */
  .horizon {
    position: absolute;
    bottom: 100%;
    left: 0;
    right: 0;
    overflow: hidden;
    padding-top: 76px;
  }
  .row {
    position: relative;
    display: flex;
    align-items: flex-end;
    width: max-content;
    /* ONE packed line: no margin between the agents */
    gap: 0;
    /* the uniform chip line: every chip's bottom sits this far above
     * the row's bottom edge, regardless of its agent's own height */
    --row-h: 81px;
  }
  /* the ground rule: full-bleed 1px ink */
  .ground {
    height: 1px;
    background: var(--lp-ink);
  }

  /* the agent's slot — the bubble anchors to it, tail down */
  .slot {
    position: relative;
    display: inline-flex;
    flex: none;
  }

  /* the question chip with its tail (owner direction 2026-12-17) */
  .q {
    position: absolute;
    bottom: calc(var(--row-h) + 26px);
    left: 0;
    padding: 6px 12px;
    border: 1px solid var(--lp-ink);
    border-radius: 8px;
    background: var(--lp-canvas);
    font-family: var(--nt-font-mono);
    font-size: 13px;
    line-height: 1.3;
    white-space: nowrap;
    color: var(--lp-ink);
    pointer-events: none;
    z-index: 3;
    animation: q-in 260ms ease-out;
  }
  .q::after {
    content: '';
    position: absolute;
    top: 100%;
    left: var(--tail-x, 50%);
    width: 9px;
    height: 9px;
    transform: translate(-50%, -50%) rotate(45deg);
    background: var(--lp-canvas);
    border-right: 1px solid var(--lp-ink);
    border-bottom: 1px solid var(--lp-ink);
  }
  @keyframes q-in {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .q {
      animation: none;
    }
  }

  /* mobile: centered — equal crop/margins on both sides, symmetric
   * like the desktop panorama (owner direction, bug-example-8) */
  .row-mobile {
    width: 100%;
    justify-content: center;
  }
  /* desktop: centered — both edges crop, the stage always feels full
   * (an overflowing centered flex row spills symmetrically) */
  .row-desktop {
    display: none;
    width: 100%;
    justify-content: center;
    --row-h: 108px;
  }

  @media (min-width: 768px) {
    .row-mobile {
      display: none;
    }
    .row-desktop {
      display: flex;
    }
    .q {
      font-size: 14px;
    }
  }
</style>
