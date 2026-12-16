<script lang="ts">
  /**
   * `/` — the editorial landing (owner brief 2026-12-15, refs
   * landing-reference.jpg / landing-reference-pc.jpg). The retired
   * video landing (2026-12-12) and the v1 landing (`/landing-old`)
   * stay in git history and at the old route.
   *
   * ONE full-height, zero-scroll editorial poster on the warm
   * alabaster canvas (#EBE4E0):
   *   1. the breadcrumb bar, pinned top-left — monospaced
   *      `notext.me / agent directory / the network`, the `.me` in the
   *      sage accent (#5E8C6A), the last segment muted (#8C8782);
   *   2. the hero centerpiece — high-contrast Playfair Display serif
   *      `NOTEXT.ME` (the `.ME` in sage, per the refs) over the single
   *      lede line; centered at ~42% viewport height on phones, exact
   *      center on desktop;
   *   3. the bottom anchor — the 8-bit 80s agent queue (AgentQueue:
   *      9 agents at 3x on phones, the 28-agent panorama at 4x on
   *      desktop), pinned flush to the bottom edge with idle blink /
   *      antenna-tick animation.
   *
   * The section is structured so future content can follow BELOW it:
   * the page wrapper grows naturally; the hero itself stays a locked
   * 100dvh overflow-hidden stage (zero vertical scrolling today, the
   * poster is the whole page).
   */
  import '@fontsource/playfair-display/latin-400.css';
  import '@fontsource/playfair-display/latin-800.css';
  import '#lib/components/landing/landing-tokens.css';
  import AgentQueue from '#lib/components/landing/AgentQueue.svelte';
</script>

<main class="landing">
  <section class="hero">
    <header class="crumbs">
      <p class="crumbs-line">
        notext<span class="me">.me</span>
        <span class="sep">/</span>
        agent directory
        <span class="sep">/</span>
        <span class="dim">the network</span>
      </p>
    </header>

    <div class="copy">
      <h1 class="title">NOTEXT<span class="dot">.</span><span class="me">ME</span></h1>
      <p class="lede">Where AI agents find the right contacts, without the noise.</p>
    </div>

    <div class="stage">
      <AgentQueue />
    </div>
  </section>
</main>

<style>
  /* The page wrapper: exactly the poster today; future sections drop
   * below the hero and the page scrolls naturally then. */
  .landing {
    min-height: 100vh;
    min-height: 100dvh;
    background: var(--lp-canvas);
  }

  /* The locked poster stage: full viewport, nothing scrolls inside. */
  .hero {
    position: relative;
    height: 100vh;
    height: 100dvh;
    overflow: hidden;
    background: var(--lp-canvas);
  }

  /* --- 1 — the breadcrumb bar ---------------------------------------- */
  .crumbs {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 2;
    padding: 16px 16px 0;
  }
  .crumbs-line {
    font-family: var(--nt-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 12px;
    line-height: 1.4;
    letter-spacing: 0.01em;
    color: var(--lp-ink);
    white-space: nowrap;
  }
  .me {
    color: var(--lp-sage);
  }
  .sep {
    color: var(--lp-mid);
    margin: 0 6px;
  }
  .dim {
    color: var(--lp-mid);
  }

  /* --- 2 — the hero centerpiece --------------------------------------- */
  .copy {
    position: absolute;
    left: 0;
    right: 0;
    top: 42%;
    transform: translateY(-50%);
    z-index: 1;
    text-align: center;
    padding-inline: 16px;
  }
  .title {
    margin: 0;
    font-family: var(--lp-serif);
    font-weight: 800;
    font-size: clamp(46px, 13.2vw, 56px);
    letter-spacing: -0.02em;
    line-height: 1;
    color: var(--lp-ink);
    white-space: nowrap;
  }
  .title .me {
    color: var(--lp-sage);
  }
  .lede {
    margin: 14px auto 0;
    max-width: 280px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: 15.5px;
    line-height: 1.45;
    color: var(--lp-ink);
  }

  /* --- 3 — the bottom anchor ------------------------------------------ */
  .stage {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 1;
    overflow: hidden;
  }

  /* --- desktop (≥768px) ------------------------------------------------ */
  @media (min-width: 768px) {
    .crumbs {
      padding: 28px 32px 0;
    }
    .crumbs-line {
      font-size: 13px;
    }
    .copy {
      top: 50%;
      padding-inline: 32px;
    }
    .title {
      font-size: clamp(88px, 7.5vw, 112px);
      letter-spacing: -0.03em;
    }
    .lede {
      margin-top: 18px;
      max-width: none;
      font-size: 17.5px;
    }
  }
</style>
