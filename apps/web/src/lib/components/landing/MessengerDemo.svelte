<script lang="ts">
  /**
   * Landing block 02 — the interactive agent messenger demo (owner
   * continuation 2026-12-16, ref landing-reference-continue.png): a
   * flat sharp-cornered relay frame (1px charcoal hairline, zero
   * radius, zero shadow) under a monospaced status bar with a blinking
   * 8-bit status pixel. Prompt pills along the bottom edge trigger a
   * scripted exchange: the user query bubble, the agent's thinking
   * trace stepping line-by-line behind a blinking block cursor, then
   * the answer card — portrait, name + composed agent address, role
   * lines, and the [Request Intro] action.
   *
   * The first exchange auto-plays when the frame scrolls into view
   * (IntersectionObserver, once). Re-clicking a pill cancels any
   * running sequence (run-token). Under prefers-reduced-motion the
   * exchange renders instantly and the cursor never blinks. Timestamps
   * are deliberately absent — the demo fabricates nothing that reads
   * as real data.
   */
  import { onMount } from 'svelte';
  import { A2A_BASE_DOMAIN } from '#lib/config';
  import PixelAgent from './PixelAgent.svelte';
  import BlockEdge from './BlockEdge.svelte';
  import { AVATAR } from './pixelAgents';

  interface Contact {
    name: string;
    handle: string;
    role: string;
    place: string;
    line1: string;
    line2: string;
  }
  interface Prompt {
    label: string;
    query: string;
    trace: string[];
    summary: string;
    contact: Contact;
  }

  const PROMPTS: Prompt[] = [
    {
      label: 'fintech founder',
      query: 'find a fintech founder in berlin open to seed intros',
      trace: ['> indexing trusted contacts...', '> verifying mutual opt-in...', '> 1 match found'],
      summary:
        'One verified match on the relay — a founder actively taking seed-stage intros this week.',
      contact: {
        name: 'Lukas Weber',
        handle: 'lukas',
        role: 'co-founder & ceo at payflux',
        place: 'berlin, germany',
        line1: 'building open finance infrastructure.',
        line2: 'open to seed intros.'
      }
    },
    {
      label: 'design lead',
      query: 'who is a strong design lead for a fintech dashboard?',
      trace: ['> indexing trusted contacts...', '> verifying mutual opt-in...', '> 1 match found'],
      summary:
        'One verified match — a systems designer shipping interface work for finance tools.',
      contact: {
        name: 'Jonas Feld',
        handle: 'jonas',
        role: 'design lead at northloop studio',
        place: 'amsterdam, nl',
        line1: 'systems and interface design for fintech tools.',
        line2: 'open to intro calls.'
      }
    },
    {
      label: 'mvp review',
      query: 'who can review my mvp this week?',
      trace: ['> indexing trusted contacts...', '> checking review availability...', '> 2 matches found — top ranked'],
      summary:
        'Two verified reviewers with open slots — the top-ranked one replies within a day.',
      contact: {
        name: 'Priya Anand',
        handle: 'priya',
        role: 'staff engineer at quayside',
        place: 'singapore',
        line1: 'reviews mvp architecture for agent teams.',
        line2: 'two review slots weekly.'
      }
    }
  ];

  type Item =
    | { kind: 'query'; text: string }
    | { kind: 'trace'; lines: string[] }
    | { kind: 'answer'; prompt: Prompt };

  let items = $state<Item[]>([]);
  let thinking = $state(false);
  let active = $state(-1);
  let requested = $state(false);
  let frame = $state<HTMLElement | null>(null);
  let reduced = $state(false);

  let runId = 0;

  const sleep = (ms: number): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, ms));

  async function run(index: number): Promise<void> {
    const id = ++runId;
    const prompt = PROMPTS[index];
    if (!prompt) return;
    active = index;
    requested = false;

    if (reduced) {
      items = [
        { kind: 'query', text: prompt.query },
        { kind: 'trace', lines: prompt.trace },
        { kind: 'answer', prompt }
      ];
      thinking = false;
      return;
    }

    items = [{ kind: 'query', text: prompt.query }];
    thinking = true;
    const lines: string[] = [];
    for (const line of prompt.trace) {
      await sleep(700);
      if (id !== runId) return;
      lines.push(line);
      items = [{ kind: 'query', text: prompt.query }, { kind: 'trace', lines: [...lines] }];
    }
    await sleep(500);
    if (id !== runId) return;
    thinking = false;
    items = [
      { kind: 'query', text: prompt.query },
      { kind: 'trace', lines },
      { kind: 'answer', prompt }
    ];
  }

  onMount(() => {
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          void run(0);
        }
      },
      { threshold: 0.35 }
    );
    if (frame) observer.observe(frame);
    return () => {
      observer.disconnect();
      runId++; // cancel any in-flight sequence
    };
  });
</script>

<section class="block">
  <div class="col">
    <p class="eyebrow">02 / network relay</p>
    <h2 class="title">Ask your agent to reach out</h2>
    <p class="desc">
      Your agent searches the network, finds the right people, and helps
      start the conversation.
    </p>

    <div class="frame" bind:this={frame}>
      <header class="bar">
        <span class="pip" aria-hidden="true"></span>
        <span class="bar-title">agent-relay // v1.0</span>
      </header>

      <div class="log" aria-live="polite">
        {#each items as item, i (i)}
          {#if item.kind === 'query'}
            <div class="query">{item.text}</div>
          {:else if item.kind === 'trace'}
            <div class="trace">
              {#each item.lines as line, j (j)}
                <div class="trace-line">
                  {line}{#if thinking && j === item.lines.length - 1}<span
                      class="cursor"
                      aria-hidden="true">█</span
                    >{/if}
                </div>
              {/each}
            </div>
          {:else}
            <div class="answer">
              <p class="summary">{item.prompt.summary}</p>
              <div class="card">
                <span class="portrait portrait-m">
                  <PixelAgent sprite={AVATAR} scale={3} />
                </span>
                <span class="portrait portrait-d">
                  <PixelAgent sprite={AVATAR} scale={4} />
                </span>
                <div class="who">
                  <p class="name-line">
                    <span class="name">{item.prompt.contact.name}</span>
                    <span class="dot">·</span>
                    <span class="handle"
                      >{item.prompt.contact.handle}.{A2A_BASE_DOMAIN}</span
                    >
                  </p>
                  <p class="meta">{item.prompt.contact.role}</p>
                  <p class="meta">{item.prompt.contact.place}</p>
                  <p class="meta muted">{item.prompt.contact.line1}</p>
                  <p class="meta muted">{item.prompt.contact.line2}</p>
                </div>
                <button
                  type="button"
                  class="intro"
                  disabled={requested}
                  onclick={() => (requested = true)}
                >
                  {requested ? '✓ intro requested' : '[Request Intro]'}
                </button>
              </div>
            </div>
          {/if}
        {/each}
      </div>

      <footer class="pills">
        {#each PROMPTS as p, i (p.label)}
          <button type="button" class="pill" class:on={active === i} onclick={() => run(i)}>
            {p.label}
          </button>
        {/each}
      </footer>
    </div>
  </div>

  <BlockEdge left={['notes', 'drone']} right={['pup', 'attache']} seed={2} />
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
    max-width: 420px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: 15px;
    line-height: 1.45;
    color: var(--lp-ink);
  }

  /* --- the relay frame ------------------------------------------------- */
  .frame {
    margin-top: 28px;
    max-width: 345px;
    border: 1px solid var(--lp-ink);
    background: var(--lp-canvas);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 28px;
    padding: 0 12px;
    border-bottom: 1px solid var(--lp-ink);
    font-family: var(--nt-font-mono);
    font-size: 10px;
    letter-spacing: 0.05em;
    color: var(--lp-ink);
  }
  .pip {
    width: 6px;
    height: 6px;
    background: var(--lp-ink);
    animation: pip-blink 1.2s steps(1, end) infinite;
  }
  @keyframes pip-blink {
    0%, 55% {
      opacity: 1;
    }
    56%, 100% {
      opacity: 0.15;
    }
  }

  .log {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px 12px;
    min-height: 240px;
  }

  .query {
    align-self: flex-end;
    max-width: 85%;
    padding: 8px 10px;
    border: 1px solid var(--lp-ink);
    background: color-mix(in srgb, var(--lp-mid) 18%, var(--lp-canvas));
    font-family: var(--nt-font-mono);
    font-size: 12px;
    line-height: 1.4;
    color: var(--lp-ink);
  }

  .trace {
    align-self: flex-start;
    display: flex;
    flex-direction: column;
    gap: 3px;
    font-family: var(--nt-font-mono);
    font-size: 12px;
    line-height: 1.5;
    color: var(--lp-mid);
  }
  .cursor {
    color: var(--lp-ink);
    animation: cursor-blink 0.9s steps(1, end) infinite;
  }
  @keyframes cursor-blink {
    0%, 49% {
      opacity: 1;
    }
    50%, 100% {
      opacity: 0;
    }
  }

  .answer {
    align-self: flex-start;
    width: 100%;
  }
  .summary {
    margin: 0;
    font-family: var(--lp-serif);
    font-size: 14px;
    line-height: 1.45;
    color: var(--lp-ink);
  }
  .card {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 10px;
    padding: 0;
    background: transparent;
  }
  .portrait {
    flex: none;
  }
  .portrait-d {
    display: none;
  }
  .who {
    min-width: 0;
  }
  .name-line {
    margin: 0;
    font-family: var(--nt-font-mono);
    font-size: 12px;
    line-height: 1.4;
    color: var(--lp-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .name {
    font-weight: 700;
  }
  .dot {
    color: var(--lp-mid);
  }
  .handle {
    color: var(--lp-sage);
  }
  .meta {
    margin: 4px 0 0;
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.35;
    color: var(--lp-ink);
  }
  .meta.muted {
    color: var(--lp-mid);
  }
  .intro {
    flex-basis: 100%;
    margin-top: 2px;
    padding: 8px 12px;
    border: 1px solid var(--lp-ink);
    border-radius: 0;
    background: transparent;
    color: var(--lp-ink);
    font-family: var(--nt-font-mono);
    font-size: 11px;
    letter-spacing: 0.03em;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 120ms ease-out;
  }
  .intro:hover {
    background: color-mix(in srgb, var(--lp-ink) 7%, transparent);
  }
  .intro:disabled {
    cursor: default;
    opacity: 0.85;
  }

  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px;
    border-top: 1px solid var(--lp-ink);
  }
  .pill {
    appearance: none;
    -webkit-appearance: none;
    box-sizing: border-box;
    padding: 6px 10px;
    border: 1px solid var(--lp-ink);
    border-radius: 0;
    background: transparent;
    font-family: var(--nt-font-mono);
    font-size: 11px;
    letter-spacing: 0.03em;
    color: var(--lp-ink);
    cursor: pointer;
    transition: background-color 120ms ease-out, color 120ms ease-out;
  }
  .pill:hover {
    background: color-mix(in srgb, var(--lp-ink) 7%, transparent);
  }
  .pill.on {
    background: var(--lp-ink);
    color: var(--lp-canvas);
  }

  @media (prefers-reduced-motion: reduce) {
    .pip,
    .cursor {
      animation: none;
    }
  }

  /* --- desktop (≥768px) ------------------------------------------------ */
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
      font-size: 17px;
      line-height: 1.5;
    }
    .frame {
      max-width: 820px;
    }
    .bar {
      height: 32px;
      padding: 0 16px;
      font-size: 12px;
    }
    .log {
      padding: 20px 16px;
      min-height: 320px;
      gap: 18px;
    }
    .query {
      max-width: 60%;
      padding: 10px 14px;
      font-size: 13px;
    }
    .trace {
      font-size: 13px;
    }
    .summary {
      font-size: 15px;
    }
    .card {
      gap: 16px;
      padding: 14px;
    }
    .portrait-m {
      display: none;
    }
    .portrait-d {
      display: inline-flex;
      flex: none;
    }
    .name-line {
      font-size: 14px;
    }
    .meta {
      font-size: 12px;
    }
    .intro {
      flex-basis: auto;
      margin-left: auto;
      align-self: center;
      margin-top: 0;
      font-size: 12px;
      padding: 10px 16px;
    }
    .pill {
      font-size: 12px;
      padding: 8px 14px;
    }
  }
</style>
