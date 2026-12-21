<script lang="ts">
  /**
   * `/` — the editorial landing (owner brief 2026-12-15 + continuation
   * 2026-12-16, refs landing-reference*.jpg / landing-reference-
   * continue.png). The retired video landing (2026-12-12) and the v1
   * landing (`/landing-old`) stay in git history and at the old route.
   *
   * TWO-LAYER CURTAIN SCROLL:
   *   1. the HERO LAYER — a locked editorial poster, `position: sticky;
   *      top: 0; height: 100dvh; z-index: 1`: the breadcrumb bar, the
   *      serif `NOTEXT.ME` centerpiece over the lede line, and the CTA
   *      pair. It never moves while the user scrolls.
   *   2. the OVERLAY SHEET — `position: relative; z-index: 10`: its
   *      leading top edge is the packed 8-bit agent line standing on
   *      the 1px charcoal ground rule; beneath it, three sequential
   *      full-height editorial spreads (01 agent identity, 02 network
   *      relay, 03 handle reservation + legal footer). On downward
   *      scroll the sheet glides up over the pinned hero, the agents
   *      wiping across the title, until the ground rule reaches the
   *      top edge and the spreads take over. The sheet's background is
   *      the same alabaster canvas, so the wipe reads as a clean sheet
   *      sliding over a print.
   */
  import '@fontsource/playfair-display/latin-400.css';
  import '@fontsource/playfair-display/latin-800.css';
  /* block 03's serif copy is Cyrillic (ru et al.) — the cyrillic
   * subsets keep the SAME Playfair face instead of the Georgia
   * fallback (owner brief 2026-12-21: same font as prev blocks) */
  import '@fontsource/playfair-display/cyrillic-400.css';
  import '@fontsource/playfair-display/cyrillic-800.css';
  import '#lib/components/landing/landing-tokens.css';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import AgentQueue from '#lib/components/landing/AgentQueue.svelte';
  import DomainShowcase from '#lib/components/landing/DomainShowcase.svelte';
  import MessengerDemo from '#lib/components/landing/MessengerDemo.svelte';
  import HarnessBento from '#lib/components/landing/HarnessBento.svelte';
  import OrbitalGraph from '#lib/components/landing/OrbitalGraph.svelte';
  import EmailCapture from '#lib/components/landing/EmailCapture.svelte';

  /* The primary CTA opens the SPA's register flow (/record); `demo`
   * opens the live harness (/harness) — owner direction 2026-12-16. */
  function addAgent(): void {
    void goto(resolve('/record'));
  }
  function openDemo(): void {
    void goto(resolve('/harness'));
  }

  const crumbsDirectory = $derived(translate($locale, 'lp.crumbs.directory'));
  const crumbsNetwork = $derived(translate($locale, 'lp.crumbs.network'));
  const lede = $derived(translate($locale, 'lp.lede'));
  const demoLabel = $derived(translate($locale, 'lp.cta.demo'));
  const addLabel = $derived(translate($locale, 'lp.cta.add_agent'));
</script>

<main class="landing">
  <!-- layer 1 — the locked hero poster (sticky, stays put on scroll) -->
  <section class="hero">
    <header class="crumbs">
      <p class="crumbs-line">
        notext<span class="me">.me</span>
        <span class="sep">/</span>
        {crumbsDirectory}
        <span class="sep">/</span>
        <span class="dim">{crumbsNetwork}</span>
      </p>
    </header>

    <div class="copy">
      <h1 class="title">NOTEXT<span class="dot">.</span><span class="me">ME</span></h1>
      <p class="lede">{lede}</p>
      <div class="cta-row">
        <button type="button" class="btn ghost" onclick={openDemo}>{demoLabel}</button>
        <button type="button" class="btn solid" onclick={addAgent}>{addLabel}</button>
      </div>
    </div>
  </section>

  <!-- layer 2 — the rising sheet: agent line on the ground rule, then
       the three full-height spreads -->
  <div class="sheet">
    <AgentQueue />
    <DomainShowcase />
    <MessengerDemo />
    <HarnessBento />
    <OrbitalGraph />
    <EmailCapture />
  </div>
</main>

<style>
  /* The page wrapper: the sticky hero + the rising sheet. */
  .landing {
    background: var(--lp-canvas);
  }

  /* LAYER 1 — the locked hero poster: pinned for the whole scroll
   * (sticky within the page flow), the sheet glides over it. The
   * height is the viewport minus the curtain gap, so the sheet's
   * leading edge (agent line + ground rule) always rides at the bottom
   * of screen 1 with an interval below it. */
  .hero {
    position: sticky;
    top: 0;
    z-index: 1;
    height: calc(100vh - var(--lp-curtain-gap));
    height: calc(100dvh - var(--lp-curtain-gap));
    overflow: hidden;
    background: var(--lp-canvas);
  }

  /* LAYER 2 — the overlay sheet: opaque, above the hero, its leading
   * top edge is the agent line + ground rule (AgentQueue). */
  .sheet {
    position: relative;
    z-index: 10;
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
   * Natural widths (each fits its label — the pair is NOT equalized;
   * owner follow-up 2026-12-16), one shared height, border-box so the
   * 1px borders never skew the pair; `appearance: none` keeps native
   * UA button chrome (iOS Safari gradients) out.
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
    min-height: 46px;
    padding: 0 26px;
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
      min-height: 50px;
    }
  }
</style>
