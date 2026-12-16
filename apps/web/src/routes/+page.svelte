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
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import AgentQueue from '#lib/components/landing/AgentQueue.svelte';

  /* The primary CTA opens the SPA's register flow (/record) — the same
   * target the previous landing's create button used. The demo button
   * has no destination yet (patch 2026-12-16: style-only). */
  function addAgent(): void {
    void goto(resolve('/record'));
  }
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
      <div class="cta-row">
        <button type="button" class="btn ghost">demo</button>
        <button type="button" class="btn solid" onclick={addAgent}>add new agent</button>
      </div>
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

  /* --- 2b — the CTA pair (owner patch 2026-12-16) ----------------------
   * ONE footprint for both buttons: equal width and height, border-box
   * so the 1px borders never skew the pair; `appearance: none` keeps
   * native UA button chrome (iOS Safari gradients) out.
   * Left: `demo` — transparent, thin ink border + ink text (the ghost
   * choice: #EBE4E0 border/text would vanish on the alabaster canvas).
   * Right: `add new agent` — solid sage #5E8C6A, #EBE4E0 text. */
  .cta-row {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
    margin-top: 26px;
  }
  .btn {
    box-sizing: border-box;
    appearance: none;
    -webkit-appearance: none;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 148px;
    min-height: 46px;
    padding: 0 18px;
    border: 1px solid transparent;
    border-radius: 6px;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    font-weight: 400;
    line-height: 1;
    letter-spacing: 0.04em;
    white-space: nowrap;
    cursor: pointer;
    transition:
      background-color 140ms ease-out,
      border-color 140ms ease-out,
      transform 140ms ease-out;
  }
  .btn:active {
    transform: scale(0.98);
  }
  .btn:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-sage) 45%, transparent);
  }
  .btn.ghost {
    background: transparent;
    border-color: var(--lp-ink);
    color: var(--lp-ink);
  }
  .btn.ghost:hover {
    background: color-mix(in srgb, var(--lp-ink) 7%, transparent);
  }
  .btn.solid {
    background: var(--lp-sage);
    border-color: var(--lp-sage);
    color: var(--lp-canvas);
  }
  .btn.solid:hover {
    background: color-mix(in srgb, var(--lp-sage) 86%, var(--lp-ink));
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
    .btn {
      min-width: 176px;
      min-height: 50px;
    }
  }
</style>
