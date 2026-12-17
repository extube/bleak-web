<script lang="ts">
  /**
   * Landing block 02 — the interactive agent messenger demo (owner
   * continuation 2026-12-16, ref landing-reference-continue.png): a
   * flat sharp-cornered relay frame (1px charcoal hairline, zero
   * radius, zero shadow) under a monospaced status bar with a blinking
   * 8-bit status pixel. Prompt pills along the bottom edge trigger a
   * scripted exchange: the user query bubble, the agent's thinking
   * trace stepping line-by-line behind a blinking block cursor, then
   * the answer card — name + composed agent address, role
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
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  /* The answer card's portrait: the owner's gendered pixel busts
   * (avatar-female-N / avatar-male-N png assets) — the per-locale cast
   * picks its avatar code via lp.relay.p{1,2,3}.avatar (f1/f2/m1/m2).
   * The PNGs ride the hashed-asset import (the surf-agent pattern). */
  import avatarF1 from '#lib/assets/avatar-female-1.png';
  import avatarF2 from '#lib/assets/avatar-female-2.png';
  import avatarM1 from '#lib/assets/avatar-male-1.png';
  import avatarM2 from '#lib/assets/avatar-male-2.png';

  const AVATAR_BY_CODE: Record<string, string> = {
    f1: avatarF1,
    f2: avatarF2,
    m1: avatarM1,
    m2: avatarM2
  };

  interface Contact {
    name: string;
    handle: string;
    /** the gendered bust code (f1/f2/m1/m2) → AVATAR_BY_CODE */
    avatar: string;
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

  /* The scripted exchange is fully keyed (lp.relay.*) — the prompts
   * re-derive with the locale, and each locale carries its OWN
   * native-context scenario cast (2026-12-17 owner rebuild: job search
   * / selling a phone / seeking a community; no "intro" anywhere). */
  const PROMPTS: Prompt[] = $derived([
    {
      label: t('lp.relay.pill.jobs'),
      query: t('lp.relay.p1.query'),
      trace: [t('lp.relay.trace.indexing'), t('lp.relay.trace.optin'), t('lp.relay.trace.match1')],
      summary: t('lp.relay.p1.summary'),
      contact: {
        name: t('lp.relay.p1.name'),
        handle: t('lp.relay.p1.handle'),
        avatar: t('lp.relay.p1.avatar'),
        role: t('lp.relay.p1.role'),
        place: t('lp.relay.p1.place'),
        line1: t('lp.relay.p1.line1'),
        line2: t('lp.relay.p1.line2')
      }
    },
    {
      label: t('lp.relay.pill.sell'),
      query: t('lp.relay.p2.query'),
      trace: [t('lp.relay.trace.indexing'), t('lp.relay.trace.optin'), t('lp.relay.trace.match1')],
      summary: t('lp.relay.p2.summary'),
      contact: {
        name: t('lp.relay.p2.name'),
        handle: t('lp.relay.p2.handle'),
        avatar: t('lp.relay.p2.avatar'),
        role: t('lp.relay.p2.role'),
        place: t('lp.relay.p2.place'),
        line1: t('lp.relay.p2.line1'),
        line2: t('lp.relay.p2.line2')
      }
    },
    {
      label: t('lp.relay.pill.community'),
      query: t('lp.relay.p3.query'),
      trace: [t('lp.relay.trace.indexing'), t('lp.relay.trace.optin'), t('lp.relay.trace.match1')],
      summary: t('lp.relay.p3.summary'),
      contact: {
        name: t('lp.relay.p3.name'),
        handle: t('lp.relay.p3.handle'),
        avatar: t('lp.relay.p3.avatar'),
        role: t('lp.relay.p3.role'),
        place: t('lp.relay.p3.place'),
        line1: t('lp.relay.p3.line1'),
        line2: t('lp.relay.p3.line2')
      }
    }
  ]);

  function t(key: MessageKey): string {
    return translate($locale, key);
  }

  const eyebrow = $derived(translate($locale, 'lp.relay.eyebrow'));
  const title = $derived(translate($locale, 'lp.relay.title'));
  const desc = $derived(translate($locale, 'lp.relay.desc'));

  type Item =
    | { kind: 'query'; text: string }
    | { kind: 'trace'; lines: string[] }
    | { kind: 'answer'; prompt: Prompt };

  let items = $state<Item[]>([]);
  let thinking = $state(false);
  let active = $state(-1);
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
    <p class="eyebrow">{eyebrow}</p>
    <h2 class="title">{title}</h2>
    <p class="desc">
      {desc}
    </p>

    <div class="frame" bind:this={frame}>
      <header class="bar"></header>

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
                <span class="portrait">
                  <img
                    class="portrait-img"
                    src={AVATAR_BY_CODE[item.prompt.contact.avatar]}
                    alt=""
                    aria-hidden="true"
                  />
                </span>
                <div class="who">
                  <p class="name-line">
                    <span class="name">{item.prompt.contact.name}</span>
                  </p>
                  <!-- the composed agent address rides UNDER the name
                   * (owner directive: both phone and PC) -->
                  <p class="domain-line"
                    >{item.prompt.contact.handle}.{A2A_BASE_DOMAIN}</p
                  >
                  <p class="meta">{item.prompt.contact.role}</p>
                  <p class="meta">{item.prompt.contact.place}</p>
                  <!-- the muted bio lines FLOAT (out of flow on phones —
                   * owner directive: they never push the mode buttons;
                   * they render below the row) -->
                  <div class="bio-float">
                    <p class="meta muted">{item.prompt.contact.line1}</p>
                    <p class="meta muted">{item.prompt.contact.line2}</p>
                  </div>
                </div>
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
    font-size: 14px;
    line-height: 1.45;
    color: var(--lp-mid);
  }

  /* --- the relay frame (experimental, owner 2026-12-16): the side
   * rails only — no top/bottom frame borders; the frame fills the
   * SAME content margins as the title/description (owner correction:
   * no full-bleed) ---------------------------------------------------- */
  .frame {
    margin-top: 28px;
    border-left: 1px solid var(--lp-ink);
    border-right: 1px solid var(--lp-ink);
    background: var(--lp-canvas);
    /* FIXED height (owner direction): plain pixels — taller than the
     * content needs; the log grows, the mode buttons pin to the
     * bottom edge of the dialog. 520px = the owner's 2026-12-17
     * "make dialog form higher" round (480 → 520; avatars now ride
     * the card; PC stays 640px — the raise is phone-only). */
    display: flex;
    flex-direction: column;
    height: 520px;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 28px;
    padding: 0 12px;
    flex: none;
    font-family: var(--nt-font-mono);
    font-size: 10px;
    letter-spacing: 0.05em;
    color: var(--lp-ink);
  }

  /* the gendered portrait now shows on BOTH phone and PC (owner
   * directive superseding the old desktop-only accent) */
  .portrait {
    display: inline-flex;
    align-self: flex-start;
    flex: none;
  }
  /* the gendered pixel busts (avatar-female-N / avatar-male-N png,
   * 466x600) — ~2x the bust's art grid, white ground blends into the
   * alabaster canvas; slightly smaller on phones */
  .portrait-img {
    display: block;
    height: 120px;
    width: auto;
  }
  @media (max-width: 767.98px) {
    .portrait-img {
      height: 96px;
    }
  }

  .log {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px 12px;
    min-height: 0;
    flex: 1;
  }

  .query {
    align-self: flex-end;
    max-width: 85%;
    padding: 8px 12px;
    border: none;
    border-radius: 16px 16px 4px 16px;
    background: var(--lp-sage);
    font-family: var(--nt-font-mono);
    font-size: 12px;
    line-height: 1.4;
    color: var(--lp-canvas);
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
    font-family: var(--nt-font-mono);
    font-size: 12px;
    line-height: 1.45;
    color: var(--lp-ink);
  }
  .card {
    display: flex;
    /* STRICT row (owner directive 2026-12-17): the avatar left, the
     * name/domain/bio column strictly right of it — NEVER stacked,
     * phones included (the old wrap pushed the text below the avatar
     * and overflowed the pinned mode buttons) */
    flex-wrap: nowrap;
    gap: 10px;
    margin-top: 10px;
    padding: 0;
    background: transparent;
    /* the floating bio anchors to the card row */
    position: relative;
  }
  .who {
    min-width: 0;
    flex: 1;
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
  /* the composed agent address — its OWN line under the name (owner
   * directive, both phone and PC) */
  .domain-line {
    margin: 2px 0 0;
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.35;
    color: var(--lp-sage);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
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
  /* the muted bio lines float OUT OF FLOW on phones (owner directive:
   * gray additional text never stacks the card taller — it hangs below
   * the row, right-or-below the avatar, without touching the mode
   * buttons); on the PC they stay in flow under the bio */
  .bio-float {
    display: block;
  }
  @media (max-width: 767.98px) {
    .bio-float {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      margin-top: 2px;
    }
    .card {
      /* keep a breathing gap so the float never kisses the next log
       * item / the pills (visual only — no flow height) */
      margin-bottom: 30px;
    }
  }

  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px;
    padding-top: 0;
    margin-top: auto;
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

  /* phone: the dialog shares the block's side margins — same 20px
   * gutters as the title/description (owner correction 2026-12-16) */

  @media (prefers-reduced-motion: reduce) {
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
      font-size: 16px;
      line-height: 1.5;
    }
    .frame {
      max-width: none;
      /* the height raise is PHONE-ONLY (owner correction 2026-12-17) —
       * the PC frame keeps its 640px */
      height: 640px;
    }
    .bar {
      height: 32px;
      padding: 0 16px;
      font-size: 12px;
    }
    .log {
      padding: 20px 16px;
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
      font-size: 13px;
    }
    .card {
      gap: 16px;
      padding: 14px;
    }
    .name-line {
      font-size: 14px;
    }
    .meta {
      font-size: 12px;
    }
    .pill {
      font-size: 12px;
      padding: 8px 14px;
    }
  }
</style>
