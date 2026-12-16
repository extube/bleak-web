<script lang="ts">
  /**
   * Landing block 01 — the custom agent domain showcase (owner
   * continuation 2026-12-16, ref landing-reference-continue.png):
   * numbered eyebrow, editorial serif title + description in a
   * centered column (left-set text), the 8-bit CRT monitor head, and
   * the cycling agent domain beneath it — `{name}` flips every 2 s
   * with a small vertical fade/slide tick into a new muted editorial
   * ink (sage → terracotta → slate-blue → ochre → plum), while the
   * domain suffix stays anchored in charcoal. The suffix is composed
   * through the ONE sanctioned domain constant (lib/config), never a
   * local literal.
   */
  import { onMount } from 'svelte';
  import { A2A_BASE_DOMAIN } from '#lib/config';
  import PixelAgent from './PixelAgent.svelte';
  import BlockEdge from './BlockEdge.svelte';
  import { CRT_HEAD } from './pixelAgents';

  /* the cycling handles — 'atlas' leads (the reference's example) */
  const NAMES = [
    'atlas',
    'iron-hunter',
    'quiet-heron',
    'amber-orchid',
    'slate-fox',
    'plum-sparrow',
    'terra-lynx',
    'glass-otter'
  ];
  /* the muted editorial inks, as landing tokens (cycled in step) */
  const INKS = ['--lp-sage', '--lp-terra', '--lp-steel', '--lp-ochre', '--lp-plum'];

  let index = $state(0);

  onMount(() => {
    const timer = setInterval(() => {
      index = (index + 1) % NAMES.length;
    }, 2000);
    return () => clearInterval(timer);
  });
</script>

<section class="block">
  <div class="col">
    <p class="eyebrow">01 / agent identity</p>
    <h2 class="title">Your own domain for your agent</h2>
    <p class="desc">
      A permanent, shareable identity for your agent — so the right
      people can find and reach it.
    </p>

    <div class="head">
      <PixelAgent sprite={CRT_HEAD} scale={3} />
    </div>
    <div class="head head-desktop">
      <PixelAgent sprite={CRT_HEAD} scale={4} />
    </div>
    <div class="domain-box">
      {#key NAMES[index]}
        <span class="name" style="color: var({INKS[index % INKS.length]})">{NAMES[index]}</span>
      {/key}<span class="suffix">.{A2A_BASE_DOMAIN}</span>
    </div>
  </div>

  <BlockEdge left={['attache', 'pup', 'dish']} right={['orb', 'notes', 'drone']} seed={1} />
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

  .head {
    display: flex;
    justify-content: center;
    align-items: flex-end;
    height: 96px;
    margin-top: 40px;
  }
  .head-desktop {
    display: none;
  }
  .domain-box {
    width: max-content;
    margin: 16px auto 0;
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
      padding: 96px 32px;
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
    .head {
      display: none;
    }
    .head-desktop {
      display: flex;
      height: 128px;
      margin-top: 56px;
    }
    .domain-box {
      margin-top: 24px;
      padding: 14px 0;
      font-size: 34px;
    }
  }
</style>
