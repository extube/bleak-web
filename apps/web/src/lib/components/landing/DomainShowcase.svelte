<script lang="ts">
  /**
   * Landing block 01 — the custom agent domain showcase (owner
   * continuation 2026-12-16, ref landing-reference-continue.png):
   * numbered eyebrow, editorial serif title + description in a
   * centered column (left-set text), and
   * the cycling agent domain beneath it — `{name}` flips every 2 s
   * with a small vertical fade/slide tick into a new muted editorial
   * ink (sage → terracotta → slate-blue → ochre → plum), while the
   * domain suffix stays anchored in charcoal. The suffix is composed
   * through the ONE sanctioned domain constant (lib/config), never a
   * local literal.
   */
  import { onMount } from 'svelte';
  import { A2A_BASE_DOMAIN } from '#lib/config';
  import { locale, translate } from '#lib/i18n/locale';
  import BlockEdge from './BlockEdge.svelte';

  /* the cycling handles — ancient Greek philosophers (owner directive
   * 2026-12-17: block 01's example names); 'socrates' leads. All
   * slug-safe: lowercase latin, no hyphens needed (SLUG_RE-safe). */
  const NAMES = [
    'socrates',
    'plato',
    'aristotle',
    'pythagoras',
    'heraclitus',
    'democritus',
    'epicurus',
    'zeno'
  ];
  /* the muted editorial inks, as landing tokens (cycled in step) */
  const INKS = ['--lp-sage', '--lp-terra', '--lp-steel', '--lp-ochre', '--lp-plum'];

  let index = $state(0);

  const eyebrow = $derived(translate($locale, 'lp.domain.eyebrow'));
  const title = $derived(translate($locale, 'lp.domain.title'));
  const desc = $derived(translate($locale, 'lp.domain.desc'));

  onMount(() => {
    const timer = setInterval(() => {
      index = (index + 1) % NAMES.length;
    }, 2000);
    return () => clearInterval(timer);
  });
</script>

<section class="block">
  <div class="col">
    <p class="eyebrow">{eyebrow}</p>
    <h2 class="title">{title}</h2>
    <p class="desc">
      {desc}
    </p>

    <div class="domain-box">
      {#key NAMES[index]}
        <span class="name" style="color: var({INKS[index % INKS.length]})">{NAMES[index]}</span>
      {/key}<span class="suffix">.{A2A_BASE_DOMAIN}</span>
    </div>

    <BlockEdge left={['attache', 'pup', 'dish']} right={['orb', 'notes', 'drone']} seed={1} />
  </div>
</section>

<style>
  .block {
    position: relative;
    /* DEFINITE height (not min-height): a min-height'd column flex
     * container resolves children BEFORE growing, so flex: 1 gets no
     * free space and the block collapses (bug-example-6) */
    height: 100vh;
    height: 100dvh;
    display: flex;
    flex-direction: column;
    padding: 64px 20px 0;
  }
  .col {
    position: relative;
    flex: 1;
    width: 100%;
    max-width: 760px;
    margin: 0 auto;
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
    max-width: 280px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: clamp(30px, 8vw, 34px);
    line-height: 1.05;
    letter-spacing: -0.01em;
    text-transform: uppercase;
    color: var(--lp-ink);
  }
  .desc {
    margin: 12px 0 0;
    max-width: 300px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: 14px;
    line-height: 1.45;
    color: var(--lp-mid);
  }

  .domain-box {
    /* the structure stays: text top, agents bottom — the cycling
     * domain is anchored at the BLOCK's vertical center (the col
     * spans the block's full inner height) */
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: max-content;
    padding: 10px 0;
    background: var(--lp-canvas);
    font-family: var(--nt-font-mono);
    font-size: 20px;
    line-height: 1.2;
    white-space: nowrap;
  }
  .suffix {
    color: var(--lp-ink);
  }
  .name {
    display: inline-block;
    animation: domain-tick 360ms ease-out;
  }
  @keyframes domain-tick {
    from {
      opacity: 0;
      transform: translateY(7px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .name {
      animation: none;
    }
  }

  @media (min-width: 768px) {
    .block {
      padding: 96px 32px 0;
    }
    .eyebrow {
      font-size: 12px;
      letter-spacing: 0.1em;
    }
    .title {
      max-width: 480px;
      font-size: clamp(46px, 3.6vw, 54px);
      line-height: 1.04;
    }
    .desc {
      max-width: 520px;
      font-size: 16px;
      line-height: 1.5;
    }
    .domain-box {
      margin-top: 28px;
      padding: 14px 0;
      font-size: 34px;
    }
  }
</style>
