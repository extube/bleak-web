<script lang="ts">
  /**
   * Landing block 03 — the integrations & harnesses bento (owner brief
   * 2026-12-21, refs temp/ref-block-03.jpg PC + temp/ref-block-04-
   * mobile.jpg mobile): a compact asymmetric bento grid under the shared
   * editorial header (mono eyebrow / serif uppercase headline / muted
   * serif subtitle — the same header typography as blocks 01–02).
   *
   * PC (≥768px) — the owner structure (round 2026-12-21):
   *   X 1        X = the ink hero card (left, spanning both rows)
   *   X 2        1/2 = the stacked sage squares
   *   Y Y        Y = the dark-frame feature card (full-width bottom row)
   *   • X (ink): serif "connect harnesses" head, the CONNECTION
   *     DIAGRAM (owner round 2026-12-21) — the ANTENNA AGENT, inverted
   *     (transparent circle, light ring, light-on-transparent sprite)
   *     connected to three pixel devices (pc, laptop, phone) through
   *     animated dotted lines — ON THE DARK GROUND, "NOTEXT.ME" mark
   *     + mono tag;
   *   • 1: NO green block — the four DARK ROUNDED TILES are the block
   *     itself, filling its whole space (owner round 2026-12-21):
   *     claude-code, codex, opencode, pi — the /harness icons on
   *     transparent grounds;
   *   • 2: the client list + the "connect >" CTA pinned to the card's
   *     bottom edge (placeholder anchor to /docs#connect-harness — the
   *     future deep link, owner round 2026-12-21; the "any clients"
   *     pill is OUT — owner round 2026-12-21);
   *   • Y, the DARK FRAME structure (owner round 2026-12-21): an ink
   *     outer block reads as the border; inside it the CANVAS inner
   *     block (rounded, the site's own background) carries the "web
   *     harness" pill, the ↗ arrow and the duotone side profile — and
   *     OPENS /HARNESS ON CLICK (owner round 2026-12-21, resolved
   *     route path); the serif "100%" + the mono check line sit
   *     directly ON the dark ground — no off-white half.
   * Phone: the same structure stacks — full-width hero, the two sage
   * squares side by side, the dark-frame feature card full width.
   *
   * CLASS-NAME NOTE: the cards deliberately do NOT use the bare `card`
   * class — base.css ships a GLOBAL `.card` utility (dark
   * --color-surface background + 24px padding) that leaked onto the
   * unscoped class and read as a "black border" around the bottom card
   * (owner bug report temp/bug-example-11, 2026-12-21); `bento-card`
   * cannot collide.
   *
   * Palette discipline (§2.4): ONLY --lp-* tokens — the ref's #1C1C1C /
   * #5F8D65 / #F5F2F0 map onto the landing's --lp-ink / --lp-sage /
   * --lp-canvas family. Static block: no state, no observers.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  /* The duotone portrait: the owner's B/W pixel bust (temp/
   * guy-for-landing.png) — white ground multiplied over the sage card
   * dissolves into it, the ink stays ink (the ref's sage duotone). */
  import guyPortrait from '#lib/assets/landing/harness-guy.png';
  /* The four client marks (owner round 2026-12-21, temp/harness/):
   * claude-code, codex, opencode, pi — the /harness client icons,
   * rendered as a 2×2 photo square on transparent grounds INSIDE THE
   * INK CARD (owner round 2026-12-21: moved out of the top-right block,
   * in place of the diagonal stripes; openclaw swapped out for the
   * opencode dark-square logo, owner round 2026-12-21). */
  import claudeCodeIcon from '#lib/assets/landing/clients/claude-code.png';
  import codexIcon from '#lib/assets/landing/clients/codex.png';
  import opencodeIcon from '#lib/assets/landing/clients/opencode-logo-dark-square.png';
  import piIcon from '#lib/assets/landing/clients/pi-128px.png';

  const CLIENT_ICONS = [
    { key: 'claude', src: claudeCodeIcon },
    { key: 'codex', src: codexIcon },
    { key: 'opencode', src: opencodeIcon },
    { key: 'pi', src: piIcon }
  ];

  /* The top-left block's diagram (owner round 2026-12-21): the AGENT
   * IN A ROUND CIRCLE (as in block 04 — canvas ring + a BADGE_HEADS
   * pixel head) connected to THREE PIXEL DEVICES — pc, laptop, phone —
   * through ANIMATED DOTTED LINES (a marching-ants bus tree, the 04
   * pulse aesthetic). The devices are hand-drawn sprite grids in the
   * same landing palette (ink/mid/hi) rendered through PixelAgent. */
  import PixelAgent from './PixelAgent.svelte';
  import type { AgentSprite } from './pixelAgents';

  /* the ANTENNA AGENT, INVERTED (owner round 2026-12-21): the
   * dark-ground variant of the roster's headScout — light outline,
   * mid-slate face, blinking eyes ('e' = ink + highlight blink), all
   * on a TRANSPARENT ground inside the transparent circle */
  const AGENT_HEAD: AgentSprite = {
    id: 'head-scout-dark',
    role: '',
    grid: [
      '......h......',
      '......h......',
      '...hhhhhhh...',
      '..hmmmmmmmh..',
      '..hmkkkkkmh..',
      '..hmkekekmh..',
      '..hmkkkkkmh..',
      '..hmmmmmmmh..',
      '...hhhhhhh...'
    ]
  };

  /* the three devices — DARK-GROUND variants (owner round 2026-12-21:
   * the diagram sits on the ink card): light outlines, mid-slate
   * bodies, dark screens (grid chars: '.' transparent, 'k' ink, 'm'
   * mid, 'h' highlight — the pixelAgents palette) */
  const DEVICE_SPRITES: { key: string; sprite: AgentSprite; scaleM: number; scaleD: number }[] = [
    {
      key: 'pc',
      scaleM: 3,
      scaleD: 4,
      sprite: {
        id: 'h-pc',
        role: '',
        grid: [
          'hhhhhhhhhhhhhh',
          'hmmmmmmmmmmmmh',
          'hmkkkkkkkkkkmh',
          'hmkkkkkkkkkkmh',
          'hmkkkkkkkkkkmh',
          'hmmmmmmmmmmmmh',
          'hhhhhhhhhhhhhh',
          '......hh......',
          '......hh......',
          'hhhhhhhhhhhhhh'
        ]
      }
    },
    {
      key: 'laptop',
      scaleM: 3,
      scaleD: 4,
      sprite: {
        id: 'h-laptop',
        role: '',
        grid: [
          'hhhhhhhhhhhhhhhh',
          'hmmmmmmmmmmmmmmh',
          'hmkkkkkkkkkkkkmh',
          'hmkkkkkkkkkkkkmh',
          'hmmmmmmmmmmmmmmh',
          'hhhhhhhhhhhhhhhh',
          '.hmmmmmmmmmmmmh.',
          'hhhhhhhhhhhhhhhh'
        ]
      }
    },
    {
      key: 'phone',
      scaleM: 4,
      scaleD: 6,
      sprite: {
        id: 'h-phone',
        role: '',
        grid: [
          'hhhhhhh',
          'hmmmmmh',
          'hmkkkmh',
          'hmkkkmh',
          'hmkkkmh',
          'hmmmmmh',
          'hhhhhhh'
        ]
      }
    }
  ];

  function t(key: MessageKey): string {
    return translate($locale, key);
  }

  const eyebrow = $derived(translate($locale, 'lp.harness.eyebrow'));
  const title = $derived(translate($locale, 'lp.harness.title'));
  const desc = $derived(translate($locale, 'lp.harness.desc'));
  const cardTitle = $derived(t('lp.harness.card.title'));
  const cardTag = $derived(t('lp.harness.card.tag'));
  const clientsList = $derived(t('lp.harness.clients.list'));
  const webPill = $derived(t('lp.harness.web.pill'));
  const statSub = $derived(t('lp.harness.stat.sub'));
  /* the connect CTA — TODAY a placeholder anchor to /docs#connect-
   * harness (the page does not exist yet); it becomes the live link
   * when the docs route lands (owner round 2026-12-21) */
  const connectCta = $derived(t('lp.harness.connect.cta'));
  /* the /harness deep link (owner round 2026-12-21) — the resolved
   * route path for the clickable canvas inner block */
  const harnessHref = resolve('/harness');
  /* the FUTURE /docs#connect-harness deep link (owner round
   * 2026-12-21) — a plain path constant, not resolve(): the /docs
   * root route does not exist yet (docs live at /docs/[name]/
   * [locale]); the anchor goes live when that page lands */
  const DOCS_CONNECT_HREF = '/docs#connect-harness';
</script>

<section class="block">
  <div class="col">
    <p class="eyebrow">{eyebrow}</p>
    <h2 class="title">{title}</h2>
    <p class="desc">
      {desc}
    </p>

    <div class="bento">
      <!-- left TALL — the ink hero card; the connection diagram lives
           here (owner round 2026-12-21): the AGENT IN A ROUND CIRCLE
           (block 04 badge style) connected to three pixel devices
           (pc / laptop / phone) through animated dotted lines -->
      <article class="bento-card hero-card">
        <h3 class="hero-head">{cardTitle}</h3>
        <div class="agents-stage" aria-hidden="true">
          <!-- the dotted bus tree: drop -> bus -> three drops -->
          <span class="link link-v link-main"></span>
          <span class="link link-h link-bus"></span>
          <span class="link link-v link-dev d1"></span>
          <span class="link link-v link-dev d2"></span>
          <span class="link link-v link-dev d3"></span>

          <span class="agent-orb">
            <span class="orb-m"><PixelAgent sprite={AGENT_HEAD} scale={3} /></span>
            <span class="orb-d"><PixelAgent sprite={AGENT_HEAD} scale={4} /></span>
          </span>

          <div class="devices">
            {#each DEVICE_SPRITES as d (d.key)}
              <span class="device">
                <span class="device-m"><PixelAgent sprite={d.sprite} scale={d.scaleM} /></span>
                <span class="device-d"><PixelAgent sprite={d.sprite} scale={d.scaleD} /></span>
              </span>
            {/each}
          </div>
        </div>
        <footer class="hero-foot">
          <span class="hero-mark">NOTEXT<span class="me">.ME</span></span>
          <span class="hero-tag">{cardTag}</span>
        </footer>
      </article>

      <!-- top-right — NO green block: the four dark tiles ARE the
           block, filling its whole space (owner round 2026-12-21);
           each carries one /harness client icon -->
      <div class="tiles" aria-hidden="true">
        {#each CLIENT_ICONS as icon (icon.key)}
          <span class="tile">
            <img src={icon.src} alt="" />
          </span>
        {/each}
      </div>

      <article class="bento-card mid-card mid-bot">
        <p class="clients">{clientsList}</p>
        <a class="connect" href={DOCS_CONNECT_HREF}>
          {connectCta}&nbsp;&gt;
        </a>
      </article>

      <!-- bottom FULL-WIDTH — the dark frame structure (owner round
           2026-12-21): an ink outer block (reads as a frame), the
           CANVAS inner block (rounded) carries the pill/arrow/portrait
           and OPENS /HARNESS ON CLICK (owner round 2026-12-21), and
           the 100% + ✓ line sit directly ON the dark ground — no
           off-white half anymore -->
      <article class="bento-card feature">
        <a class="feature-inner" href={harnessHref} aria-label={webPill}>
          <div class="feature-bar">
            <span class="pill">{webPill}</span>
            <span class="arrow" aria-hidden="true">↗</span>
          </div>
          <img class="portrait" src={guyPortrait} alt="" aria-hidden="true" />
        </a>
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
    /* CONSTANT gutters on phone (owner round 2026-12-21): the same
     * 20px on all four sides — no oversized vertical padding */
    padding: 20px;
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
    /* ONE constant gap on both axes, phone and desktop alike */
    gap: 12px;
    margin-top: 12px;
  }
  /* NO dark borders anywhere (owner round 2026-12-21: the ink card
   * included — the blocks read by their fills, not outlines) */
  .bento-card {
    box-sizing: border-box;
    border: none;
    border-radius: 16px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .hero-card {
    grid-area: hero;
    background: var(--lp-ink);
    padding: 20px;
    min-height: 300px;
  }
  .mid-card {
    background: var(--lp-sage);
    padding: 16px;
    min-height: 200px;
  }
  .mid-bot {
    grid-area: mid-bot;
    /* distribute the card's content over its full height — the pill
     * top, the list center, the CTA bottom (no dead bottom void when
     * the tiles row runs taller on phone) */
    justify-content: space-between;
    gap: 12px;
  }
  /* the top-right block IS the four tiles (owner round 2026-12-21:
   * no green container) — a bare 2×2 grid filling its whole cell */
  .tiles {
    grid-area: mid-top;
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr 1fr;
    gap: 12px;
  }
  .tile {
    background: var(--lp-ink);
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    /* NOT pinned square (owner round 2026-12-21): the tiles ride the
     * row height — on phone the icons' own height sizes the rows, on
     * desktop the grid rows stretch the tiles to fill the cell */
  }
  .feature {
    grid-area: feature;
    min-height: 400px;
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

  /* --- the ink hero card's connection diagram (owner round
   * 2026-12-21): agent in a round circle -> dotted bus tree -> three
   * pixel devices — ON THE DARK GROUND (the ink card itself; the orb
   * keeps its 04-style canvas badge ring) ------------------------------ */
  .agents-stage {
    position: relative;
    width: 100%;
    margin: auto;
    height: 190px;
    --orb-top: 10px;
    --orb-size: 48px;
    --bus-y: 47%;
    --device-h: 56px;
  }
  /* the animated dotted lines (the 04 pulse aesthetic): marching ants
   * in canvas-light on the dark ground */
  .link {
    position: absolute;
    background-image: repeating-linear-gradient(
      90deg,
      var(--lp-canvas) 0 3px,
      transparent 3px 8px
    );
    background-size: 8px 2px;
    height: 2px;
    animation: link-march-x 0.8s linear infinite;
  }
  .link-v {
    width: 2px;
    height: auto;
    background-image: repeating-linear-gradient(
      180deg,
      var(--lp-canvas) 0 3px,
      transparent 3px 8px
    );
    background-size: 2px 8px;
    animation-name: link-march-y;
  }
  @keyframes link-march-x {
    to {
      background-position-x: 8px;
    }
  }
  @keyframes link-march-y {
    to {
      background-position-y: 8px;
    }
  }
  /* drop from the orb's bottom edge to the bus */
  .link-main {
    left: calc(50% - 1px);
    top: calc(var(--orb-top) + var(--orb-size) + 3px);
    height: calc(var(--bus-y) - var(--orb-top) - var(--orb-size) - 3px);
  }
  /* the horizontal bus over the three devices */
  .link-bus {
    left: 16.66%;
    right: 16.66%;
    top: var(--bus-y);
  }
  /* the three drops to the devices' tops (slot centers) */
  .link-dev {
    top: var(--bus-y);
    bottom: var(--device-h);
  }
  .link-dev.d1 {
    left: calc(16.66% - 1px);
  }
  .link-dev.d2 {
    left: calc(50% - 1px);
  }
  .link-dev.d3 {
    left: calc(83.33% - 1px);
  }
  /* the agent badge — block 04's round circle, INVERTED (owner round
   * 2026-12-21): transparent fill, canvas-light ring on the dark
   * ground */
  .agent-orb {
    position: absolute;
    top: var(--orb-top);
    left: 50%;
    transform: translateX(-50%);
    box-sizing: border-box;
    width: var(--orb-size);
    height: var(--orb-size);
    border: 1px solid var(--lp-canvas);
    border-radius: 50%;
    background: transparent;
    display: grid;
    place-items: center;
  }
  .agent-orb .orb-d,
  .device .device-d {
    display: none;
  }
  .device {
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  /* the device row: three equal slots, sprites bottom-aligned */
  .devices {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: var(--device-h);
    display: flex;
  }
  .devices .device {
    flex: 1;
    min-width: 0;
  }

  /* --- the top-right block: FOUR dark tiles with the /harness icons --- */
  /* each tile: DARK rounded square, icon on a transparent ground —
   * the colorful marks read on the dark fill, the white-on-transparent
   * pi glyph shows white.
   * UNIFORM SIZING (owner round 2026-12-21): every mark's LARGEST
   * dimension renders at the same 58% of its tile — the opencode
   * dark-square plate is the reference (its content max-dim is exactly
   * 58% at the base 58% width); claude/codex/pi carry per-icon widths
   * so their opaque bounding boxes match it. */
  .tile img {
    width: 58%;
    height: auto;
    display: block;
    /* the raster keeps its intrinsic proportions — contain guarantees
     * no stretch even if both box dimensions ever get constrained */
    object-fit: contain;
  }
  /* claude: a wide flat chip (content 0.76w × 0.47h) — widen so its
   * LONG side hits the 58% line */
  .tile:nth-child(1) img {
    width: 77%;
  }
  /* codex: a round cloud (content 0.75 square) — same treatment */
  .tile:nth-child(2) img {
    width: 77%;
  }
  /* opencode: the reference plate — base 58% width, no override */
  /* pi: a small square glyph (content 0.59) — widen to match */
  .tile:nth-child(4) img {
    width: 97%;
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
  /* the connect CTA — pinned to the card's bottom edge; a ghost mono
   * pill (rounded 1px canvas outline, transparent fill). The href is
   * the FUTURE /docs#connect-harness deep link. */
  .connect {
    margin-top: auto;
    align-self: flex-start;
    display: inline-flex;
    align-items: center;
    padding: 7px 14px;
    border: 1px solid color-mix(in srgb, var(--lp-canvas) 80%, transparent);
    border-radius: 999px;
    font-family: var(--nt-font-mono);
    font-size: 11.5px;
    letter-spacing: 0.04em;
    line-height: 1;
    color: var(--lp-canvas);
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 120ms ease-out;
  }
  .connect:hover {
    background: color-mix(in srgb, var(--lp-canvas) 14%, transparent);
  }
  .connect:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-canvas) 45%, transparent);
  }

  /* --- the bottom feature card — the DARK FRAME structure (owner
   * round 2026-12-21): an ink outer block (reads as a border), the
   * sage INNER block (rounded) carries the pill/arrow/portrait, and
   * the 100% + ✓ line sit directly on the dark ground — no off-white
   * half anymore --------------------------------------------------------- */
  .feature {
    grid-area: feature;
    background: var(--lp-ink);
    padding: 10px;
    min-height: 400px;
  }
  .feature-inner {
    /* the site's own canvas inside the dark frame (owner round
     * 2026-12-21): the beige ground carries pill/arrow/portrait — and
     * the WHOLE block opens /harness on click (owner round
     * 2026-12-21) */
    background: var(--lp-canvas);
    border-radius: 12px;
    padding: 14px 14px 0;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    text-decoration: none;
    cursor: pointer;
    transition: background-color 140ms ease-out;
  }
  .feature-inner:hover {
    background: color-mix(in srgb, var(--lp-canvas) 93%, var(--lp-ink));
  }
  .feature-inner:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-sage) 60%, transparent);
  }
  .feature-bar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }
  /* on the canvas ground the pill + arrow switch to ink */
  .feature-inner .pill {
    border-color: color-mix(in srgb, var(--lp-ink) 65%, transparent);
    color: var(--lp-ink);
  }
  .feature-inner .arrow {
    color: var(--lp-ink);
  }
  .arrow {
    font-family: var(--nt-font-mono);
    font-size: 18px;
    line-height: 1;
    color: var(--lp-canvas);
  }
  /* the B/W pixel portrait multiplied over the canvas inner block — the
   * white ground dissolves into the beige canvas, the ink stays ink */
  .portrait {
    display: block;
    width: 74%;
    max-width: 260px;
    margin: -8px auto 0;
    mix-blend-mode: multiply;
    filter: grayscale(1) contrast(1.08);
  }
  /* the stat rides ON the dark frame — canvas ink on ink, the sage %
   * accent carries the brand color (no off-white background) */
  .feature-bot {
    padding: 16px 10px 10px;
  }
  .stat {
    margin: 0;
    font-family: var(--lp-serif);
    font-weight: 800;
    font-size: 52px;
    line-height: 1;
    letter-spacing: -0.02em;
    color: var(--lp-canvas);
  }
  .stat .pct {
    color: var(--lp-sage);
  }
  .stat-sub {
    margin: 12px 0 0;
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.5;
    color: color-mix(in srgb, var(--lp-canvas) 78%, transparent);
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
    /* the owner structure (round 2026-12-21): X left (spanning the two
     * stacked 1/2 squares), Y full-width below —
     *   X 1        X = the ink hero card
     *   X 2        1/2 = the two sage squares
     *   Y Y        Y = the split feature card        */
    .bento {
      grid-template-columns: 1fr 1fr;
      grid-template-areas:
        'hero mid-top'
        'hero mid-bot'
        'feature feature';
      /* DEFINITE row heights (bug-example-13 fix): with `1fr` rows the
       * icons' width-sized img boxes (up to ~364px tall square
       * canvases) inflated every row — the whole top block ballooned
       * with empty space. Fixed 220px rows (owner round 2026-12-21:
       * "make height little bigger again") keep the column at
       * ~450px, the tiles LANDSCAPE — width > height (pc only); the
       * imgs size by HEIGHT below. */
      grid-template-rows: 220px 220px auto;
      gap: 10px;
    }
    .bento-card {
      border-radius: 18px;
    }
    .hero-card {
      padding: 24px;
      min-height: 0;
    }
    .mid-card {
      /* the rows are FIXED 200px — no min-height needed */
      padding: 14px 16px;
    }
    .mid-bot {
      gap: 10px;
    }
    .hero-head {
      font-size: 27px;
    }
    .pill {
      font-size: 11.5px;
      padding: 6px 14px;
    }
    .clients {
      font-size: 15px;
    }
    .connect {
      font-size: 12.5px;
      padding: 8px 14px;
    }
    /* pc: the icons size by TILE HEIGHT (bug-example-13 fix) — their
     * square canvases are 600×600, so a width-sized box inflates the
     * row; a height-sized box (≤ 100% of the 155px row) cannot.
     * Uniform content max-dims (≈ 90px), tiles landscape. */
    .tile img {
      width: auto;
      height: 60%;
      /* one auto dimension + contain: the icons keep their intrinsic
       * proportions at any row height (owner round 2026-12-21) */
      object-fit: contain;
    }
    /* claude: a wide flat chip (content 0.76w × 0.47h) — tall box so
     * its LONG side hits the ≈ 90px line */
    .tile:nth-child(1) img {
      height: 79%;
    }
    /* codex: a round cloud (content 0.75 square) — same treatment */
    .tile:nth-child(2) img {
      height: 79%;
    }
    /* opencode: content 0.8w × 1.0h — the base 60% box renders its
     * height at ≈ 93px, the reference line */
    /* pi: a small square glyph (content 0.59) — box 99% (152px, inside
     * the 155px row) renders its content at ≈ 90px */
    .tile:nth-child(4) img {
      height: 99%;
    }
    /* the tiles FILL the top-right cell — no aspect ratio, the grid
     * row height rules (owner round 2026-12-21: no green container) */
    .tile {
      border-radius: 18px;
    }
    /* the connection diagram, pc scale: bigger stage + orb + devices */
    .agents-stage {
      height: 260px;
      --orb-top: 14px;
      --orb-size: 64px;
      --device-h: 78px;
    }
    .agent-orb .orb-m,
    .device .device-m {
      display: none;
    }
    .agent-orb .orb-d,
    .device .device-d {
      display: inline-flex;
    }
    .feature {
      min-height: 0;
      padding: 12px;
    }
    .feature-inner {
      padding: 16px 16px 0;
      /* full-width Y row: the sage stage rides taller, the portrait
       * stays a bounded centerpiece */
      min-height: 300px;
    }
    .portrait {
      width: auto;
      max-width: 300px;
      margin: -14px auto 0;
    }
    .feature-bot {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 24px;
      padding: 20px 14px 8px;
    }
    .stat {
      font-size: 64px;
    }
    .stat-sub {
      margin: 0;
      max-width: 420px;
      font-size: 12px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    /* static block — nothing animates; the query documents the intent */
  }
</style>
