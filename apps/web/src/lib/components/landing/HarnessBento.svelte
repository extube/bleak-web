<script lang="ts">
  /**
   * Landing block 03 — the integrations & harnesses bento (owner brief
   * 2026-12-21, refs temp/ref-block-03.jpg PC + temp/ref-block-04-
   * mobile.jpg mobile): a compact asymmetric bento grid under the shared
   * editorial header (mono eyebrow / serif uppercase headline / muted
   * serif subtitle — the same header typography as blocks 01–02).
   *
   * PC (≥768px): three columns —
   *   • left TALL card (ink): serif "connect harnesses" head, two thick
   *     diagonal sage stripes, "NOTEXT.ME" serif mark + mono tag;
   *   • middle column: two stacked sage squares — the pixel robot
   *     perched on the serif "harness." wordmark, and the mono pill
   *     "any clients" + the client list;
   *   • right TALL card, split: sage top half (duotone side profile —
   *     the owner's pixel portrait, multiplied over sage — plus the
   *     "web harness" pill and the ↗ arrow) over an off-white bottom
   *     half with the serif "100%" stat and the mono check line.
   * Phone: the same cards restack — full-width hero, the two sage
   * squares side by side, the split feature card full width.
   *
   * Palette discipline (§2.4): ONLY --lp-* tokens — the ref's #1C1C1C /
   * #5F8D65 / #F5F2F0 map onto the landing's --lp-ink / --lp-sage /
   * --lp-canvas family. Static block: no state, no observers.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  /* The duotone portrait: the owner's B/W pixel bust (temp/
   * guy-for-landing.png) — white ground multiplied over the sage card
   * dissolves into it, the ink stays ink (the ref's sage duotone). */
  import guyPortrait from '#lib/assets/landing/harness-guy.png';

  function t(key: MessageKey): string {
    return translate($locale, key);
  }

  const eyebrow = $derived(translate($locale, 'lp.harness.eyebrow'));
  const title = $derived(translate($locale, 'lp.harness.title'));
  const desc = $derived(translate($locale, 'lp.harness.desc'));
  const cardTitle = $derived(t('lp.harness.card.title'));
  const cardTag = $derived(t('lp.harness.card.tag'));
  const clientsPill = $derived(t('lp.harness.clients.pill'));
  const clientsList = $derived(t('lp.harness.clients.list'));
  const webPill = $derived(t('lp.harness.web.pill'));
  const statSub = $derived(t('lp.harness.stat.sub'));
</script>

<section class="block">
  <div class="col">
    <p class="eyebrow">{eyebrow}</p>
    <h2 class="title">{title}</h2>
    <p class="desc">
      {desc}
    </p>

    <div class="bento">
      <!-- left TALL — the ink hero card -->
      <article class="card hero-card">
        <h3 class="hero-head">{cardTitle}</h3>
        <svg class="stripes" viewBox="0 0 120 120" aria-hidden="true">
          <line x1="30" y1="95" x2="78" y2="25" class="stripe"></line>
          <line x1="52" y1="103" x2="100" y2="33" class="stripe"></line>
        </svg>
        <footer class="hero-foot">
          <span class="hero-mark">NOTEXT<span class="me">.ME</span></span>
          <span class="hero-tag">{cardTag}</span>
        </footer>
      </article>

      <!-- middle column — two stacked sage squares -->
      <article class="card mid-card mid-top">
        <svg class="robot" viewBox="0 0 22 26" aria-hidden="true">
          <!-- antenna -->
          <rect x="10" y="0" width="2" height="3"></rect>
          <rect x="9" y="3" width="4" height="1"></rect>
          <!-- head -->
          <rect x="4" y="4" width="14" height="10"></rect>
          <!-- eyes + mouth (sage knock-out) -->
          <rect x="7" y="7" width="2" height="3" class="ko"></rect>
          <rect x="13" y="7" width="2" height="3" class="ko"></rect>
          <rect x="8" y="11" width="6" height="1" class="ko"></rect>
          <!-- neck -->
          <rect x="10" y="14" width="2" height="2"></rect>
          <!-- body -->
          <rect x="3" y="16" width="16" height="8"></rect>
          <rect x="5" y="18" width="12" height="4" class="ko"></rect>
          <!-- arms -->
          <rect x="0" y="16" width="2" height="6"></rect>
          <rect x="20" y="16" width="2" height="6"></rect>
          <!-- legs -->
          <rect x="6" y="24" width="3" height="2"></rect>
          <rect x="13" y="24" width="3" height="2"></rect>
        </svg>
        <p class="wordmark">harness.</p>
      </article>

      <article class="card mid-card mid-bot">
        <span class="pill">{clientsPill}</span>
        <p class="clients">{clientsList}</p>
      </article>

      <!-- right TALL — split feature card -->
      <article class="card feature">
        <div class="feature-top">
          <div class="feature-bar">
            <span class="pill">{webPill}</span>
            <span class="arrow" aria-hidden="true">↗</span>
          </div>
          <img class="portrait" src={guyPortrait} alt="" aria-hidden="true" />
        </div>
        <div class="feature-bot">
          <p class="stat">100<span class="pct">%</span></p>
          <p class="stat-sub">{statSub}</p>
        </div>
      </article>
    </div>
  </div>
</section>

<style>
  .block {
    position: relative;
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    align-items: center;
    padding: 64px 20px;
  }
  .col {
    width: 100%;
    max-width: 760px;
    margin: 0 auto;
  }

  /* --- the shared editorial header (same typography as blocks 01–02) --- */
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
    max-width: 480px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: clamp(28px, 7.6vw, 34px);
    line-height: 1.05;
    letter-spacing: -0.01em;
    text-transform: uppercase;
    color: var(--lp-ink);
  }
  .desc {
    margin: 12px 0 0;
    max-width: 420px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: 14px;
    line-height: 1.45;
    color: var(--lp-mid);
  }

  /* --- the bento grid --------------------------------------------------
   * phone: full-width hero, the two sage squares side by side, the
   * split feature card full width (ref-block-04-mobile.jpg) */
  .bento {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-areas:
      'hero hero'
      'mid-top mid-bot'
      'feature feature';
    gap: 12px;
    margin-top: 28px;
  }
  .card {
    box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--lp-ink) 45%, transparent);
    border-radius: 16px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .hero-card {
    grid-area: hero;
    background: var(--lp-ink);
    padding: 20px;
    min-height: 280px;
  }
  .mid-card {
    background: var(--lp-sage);
    padding: 16px;
    min-height: 190px;
  }
  .mid-top {
    grid-area: mid-top;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }
  .mid-bot {
    grid-area: mid-bot;
    justify-content: flex-start;
    gap: 12px;
  }
  .feature {
    grid-area: feature;
    min-height: 320px;
  }

  /* --- the ink hero card ------------------------------------------------ */
  .hero-head {
    margin: 0;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: 22px;
    line-height: 1.15;
    letter-spacing: -0.01em;
    color: var(--lp-canvas);
  }
  .stripes {
    width: 58%;
    margin: auto;
    display: block;
    flex: 1;
    min-height: 0;
  }
  .stripe {
    stroke: var(--lp-sage);
    stroke-width: 13;
    stroke-linecap: round;
  }
  .hero-foot {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
  }
  .hero-mark {
    font-family: var(--lp-serif);
    font-weight: 800;
    font-size: 17px;
    letter-spacing: 0.01em;
    color: var(--lp-canvas);
    white-space: nowrap;
  }
  .hero-mark .me {
    color: var(--lp-sage);
  }
  .hero-tag {
    font-family: var(--nt-font-mono);
    font-size: 10px;
    letter-spacing: 0.05em;
    color: color-mix(in srgb, var(--lp-canvas) 75%, transparent);
    white-space: nowrap;
  }

  /* --- the sage squares ------------------------------------------------- */
  .robot {
    width: 64px;
    display: block;
  }
  .robot rect {
    fill: var(--lp-ink);
  }
  .robot rect.ko {
    fill: var(--lp-sage);
  }
  .wordmark {
    margin: 0;
    font-family: var(--lp-serif);
    font-weight: 500;
    font-size: 26px;
    letter-spacing: -0.01em;
    color: var(--lp-canvas);
  }
  .pill {
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    padding: 5px 12px;
    border: 1px solid color-mix(in srgb, var(--lp-canvas) 80%, transparent);
    border-radius: 999px;
    font-family: var(--nt-font-mono);
    font-size: 10.5px;
    letter-spacing: 0.04em;
    color: var(--lp-canvas);
    white-space: nowrap;
  }
  .clients {
    margin: 0;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    line-height: 1.5;
    color: var(--lp-canvas);
    overflow-wrap: anywhere;
  }

  /* --- the split feature card ------------------------------------------- */
  .feature-top {
    position: relative;
    background: var(--lp-sage);
    padding: 14px 14px 0;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  .feature-bar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }
  .arrow {
    font-family: var(--nt-font-mono);
    font-size: 18px;
    line-height: 1;
    color: var(--lp-canvas);
  }
  /* the B/W pixel portrait multiplied over the sage card — the white
   * ground dissolves into sage, the ink stays ink (sage duotone) */
  .portrait {
    display: block;
    width: 74%;
    max-width: 260px;
    margin: -8px auto 0;
    mix-blend-mode: multiply;
    filter: grayscale(1) contrast(1.08);
  }
  .feature-bot {
    background: var(--lp-chip-bg);
    padding: 18px 18px 20px;
  }
  .stat {
    margin: 0;
    font-family: var(--lp-serif);
    font-weight: 800;
    font-size: 52px;
    line-height: 1;
    letter-spacing: -0.02em;
    color: var(--lp-ink);
  }
  .stat .pct {
    color: var(--lp-sage);
  }
  .stat-sub {
    margin: 12px 0 0;
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.5;
    color: var(--lp-ink);
  }

  /* --- desktop (≥768px) -------------------------------------------------- */
  @media (min-width: 768px) {
    .block {
      padding: 96px 32px;
    }
    .eyebrow {
      font-size: 12px;
      letter-spacing: 0.1em;
    }
    .title {
      max-width: 520px;
      font-size: clamp(46px, 3.6vw, 54px);
      line-height: 1.04;
    }
    .desc {
      max-width: 520px;
      font-size: 16px;
      line-height: 1.5;
    }
    .bento {
      grid-template-columns: 1fr 1fr 1fr;
      grid-template-areas:
        'hero mid-top feature'
        'hero mid-bot feature';
      grid-template-rows: 1fr 1fr;
      gap: 10px;
    }
    .card {
      border-radius: 18px;
    }
    .hero-card {
      padding: 24px;
      min-height: 0;
    }
    .mid-card {
      padding: 18px;
      min-height: 0;
    }
    .hero-head {
      font-size: 27px;
    }
    .robot {
      width: 78px;
    }
    .wordmark {
      font-size: 32px;
    }
    .pill {
      font-size: 11.5px;
      padding: 6px 14px;
    }
    .clients {
      font-size: 15px;
    }
    .feature {
      min-height: 0;
    }
    .feature-top {
      padding: 16px 16px 0;
    }
    .portrait {
      width: 78%;
      max-width: none;
      margin-top: -4px;
    }
    .feature-bot {
      padding: 22px 20px 22px;
    }
    .stat {
      font-size: 64px;
    }
    .stat-sub {
      font-size: 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    /* static block — nothing animates; the query documents the intent */
  }
</style>
