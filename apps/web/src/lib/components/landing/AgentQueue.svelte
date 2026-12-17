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
   * TWO compositions from one roster, switched by CSS (SSR-safe, no
   * matchMedia):
   *   - MOBILE (<768px): 9 agents at scale 3, mostly facing right, two
   *     turned left; anchored left so the rightmost agent crops at the
   *     screen edge at every phone width;
   *   - DESKTOP (≥768px): the 28-agent panorama at scale 4, centered
   *     so both edges crop naturally at any viewport.
   *
   * QUESTION BUBBLES (owner direction 2026-12-17): every few seconds a
   * random app-resolving question pops in a small chip WITH A TAIL
   * pointing down at the agent that "asks" it — the chip is rendered
   * inside that agent's slot, so it tracks the line's layout on both
   * breakpoints. Only agents whose chip fits the visible width speak
   * (filtered by the live viewport in the client loop; Math.random
   * stays client-only, so SSR and client markup agree). Static under
   * prefers-reduced-motion (the chip simply appears).
   */
  import { onMount } from 'svelte';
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

  const QUESTIONS: string[] = [
    'find a fintech founder in berlin open to seed intros',
    'who can review my mvp this week?',
    'who is a strong design lead for a fintech dashboard?',
    'intro to a designer who shipped payment flows?',
    'which agents verified their a2a handshake today?',
    'find a backend engineer open to warm intros',
    'who negotiates intros without cold messages?'
  ];

  /** content-space centers/widths per variant (deterministic) */
  function layout(agents: AgentInstance[], scale: number) {
    let x = 0;
    const centers: number[] = [];
    const widths: number[] = [];
    for (const a of agents) {
      const w = spriteSize(SPRITES[a.sprite]).cols * scale;
      centers.push(x + w / 2);
      widths.push(w);
      x += w;
    }
    return { centers, widths, total: x };
  }

  const mobileLayout = layout(mobileAgents, 3);
  const desktopLayout = layout(desktopAgents, 4);

  let bubbleM = $state<{ i: number; text: string } | null>(null);
  let bubbleD = $state<{ i: number; text: string } | null>(null);

  onMount(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const sleep = (ms: number): Promise<void> =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });

    /* agents whose chip fits inside the visible width */
    const safeIndices = (
      centers: number[],
      widths: number[],
      total: number
    ): number[] => {
      const vw = window.innerWidth;
      const left = (vw - total) / 2; // < 0 for the left-anchored mobile line
      const out: number[] = [];
      centers.forEach((c, i) => {
        const center = left + c;
        if (center >= 130 && center <= vw - 130) out.push(i);
      });
      return out.length > 0 ? out : centers.map((_, i) => i);
    };

    void (async () => {
      await sleep(2400);
      while (alive) {
        const safeM = safeIndices(
          mobileLayout.centers,
          mobileLayout.widths,
          mobileLayout.total
        );
        const safeD = safeIndices(
          desktopLayout.centers,
          desktopLayout.widths,
          desktopLayout.total
        );
        const text =
          QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)] ?? '';
        const mi = safeM[Math.floor(Math.random() * safeM.length)] ?? 0;
        const di = safeD[Math.floor(Math.random() * safeD.length)] ?? 0;
        bubbleM = { i: mi, text };
        bubbleD = { i: di, text };
        await sleep(4200);
        if (!alive) return;
        bubbleM = null;
        bubbleD = null;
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
      {#each mobileAgents as a, i (i)}
        <span class="slot">
          {#if bubbleM?.i === i}
            <span class="q">{bubbleM.text}</span>
          {/if}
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
      {#each desktopAgents as a, i (i)}
        <span class="slot">
          {#if bubbleD?.i === i}
            <span class="q">{bubbleD.text}</span>
          {/if}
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
   * the viewport width, clips the row's horizontal overflow. Its
   * height follows the row; the top headroom keeps the hover chips
   * inside the clip region. */
  .horizon {
    position: absolute;
    bottom: 100%;
    left: 0;
    right: 0;
    overflow: hidden;
    /* extra headroom: the raised question chips (+ their tails) live in
     * this band, inside the clip region */
    padding-top: 76px;
  }
  .row {
    position: relative;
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

  /* the agent's slot — the bubble anchors to it, tail down */
  .slot {
    position: relative;
    display: inline-flex;
    flex: none;
  }

  /* the question chip with its tail (owner direction 2026-12-17):
   * raised higher above the line (more headroom in the overhang
   * strip), larger mono text in ink */
  .q {
    position: absolute;
    bottom: calc(100% + 26px);
    left: 50%;
    transform: translateX(-50%);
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
    left: 50%;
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
      transform: translateX(-50%) translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .q {
      animation: none;
    }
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
    .q {
      font-size: 14px;
    }
  }
</style>
