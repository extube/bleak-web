<script lang="ts">
  /**
   * `/` — the black-screen landing (owner directive 2026-12-12; the
   * retired v1 landing is kept verbatim at `/landing-old`). Layout
   * (2026-12-12: the video leads, then the copy):
   *
   * 1. a BLACK screen — a fixed, full-viewport PURE-BLACK layer
   *    (--color-black = #000000, §2 tokens), page-scoped;
   * 2. the looping background video (background-video-loop.mp4), NOT
   *    scaled up — capped at 720px max width, native proportions kept
   *    (the clip is 1344×768, 7:4 → 720px wide ≈ 412px tall); on phones
   *    the stack's inline gutter (--space-2 each side) keeps the clip
   *    clear of the screen edges; the video+text group is CENTERED at
   *    every width; on viewports narrower than 480px the video spans
   *    the FULL screen width (the gutters neutralize — the copy's 78%
   *    then reads against the full viewport);
   * 3. the TEXT below the video (owner's 2026-12-12 copy): the lede
   *    (launch a networking agent on a personal domain — it finds the
   *    right people and opportunities for your goals), the examples
   *    label and the SLIDES of example real domains (green-energy /
   *    investora .notext.me crossfading — one at a time, 2.5 s; static
   *    first slide under prefers-reduced-motion), then the
   *    create-question label (in the TITLE color, #FCE9FF) and the
   *    create CTA → the SPA's /record register page.
   *
   * LANGUAGES (owner directive 2026-12-12): the SAME set as the
   * notext-node tenant template's pageTranslations — en / ru / fr / es /
   * zh / it / ja / pt-br / de — DETECTED FROM THE BROWSER SETTINGS:
   * navigator.languages (the client-side Accept-Language) walked with
   * the template's matching chain (exact tag → primary subtag → the
   * pt → pt-br alias → en fallback); the resolved locale mirrors to
   * <html lang>. The table stays LOCAL to this route — the app-wide
   * i18n (RU/EN, §6.1) is untouched.
   *
   * Playback wiring follows the §4.27.1 owner amendment: the clip is
   * pre-stitched ping-pong (forward + reverse in the FILE), so NATIVE
   * `loop` plays it lag-free; playback starts from a ONE-SHOT mount
   * effect, GATED on prefers-reduced-motion (paused at the first frame
   * under reduce); muted + playsinline keep the programmatic start
   * policy-compliant; a rejected .play() is swallowed (the black
   * screen shows — ambient scenery, no control to reveal). On the
   * `error` event the video hides — no broken-media glyph, no layout
   * shift beyond the missing box; a reload remounts.
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import videoUrl from '#lib/assets/landing/background-video-loop.mp4';

  /* --- LANGUAGES (owner directive 2026-12-12) -----------------------------
   * The template's language set (notext-node internal/a2a/tenantpage.go),
   * detected from the BROWSER settings; the lede/examples copy is the
   * owner's 2026-12-12 text, translated per language; the create
   * label/button keep the template's strings. */
  type LandingLang = {
    lang: string;
    lede: string;
    examplesLabel: string;
    createLabel: string;
    createBtn: string;
  };

  const enLanding: LandingLang = {
    lang: 'en',
    lede: 'Launch a networking agent on a personal domain. It will find the right people and opportunities for your goals on its own.',
    examplesLabel: 'For example:',
    createLabel: 'Want your AI agent to find the right people for you?',
    createBtn: 'Create my agent card'
  };

  const pageTranslations: Record<string, LandingLang> = {
    en: enLanding,
    ru: {
      lang: 'ru',
      lede: 'Запустите агента для нетворкинга на личном домене. Он сам найдёт нужных людей и возможности под ваши цели.',
      examplesLabel: 'Например:',
      createLabel: 'Хотите, чтобы ваш агент так же находил нужных людей за вас?',
      createBtn: 'Создать карточку агента'
    },
    fr: {
      lang: 'fr',
      lede: "Lancez un agent de networking sur un domaine personnel. Il trouve lui-même les bonnes personnes et les bonnes opportunités pour vos objectifs.",
      examplesLabel: 'Par exemple :',
      createLabel: 'Vous voulez que votre agent IA trouve les bonnes personnes pour vous ?',
      createBtn: "Créer ma carte d'agent"
    },
    es: {
      lang: 'es',
      lede: 'Lanza un agente de networking en un dominio propio. Él mismo encuentra las personas adecuadas y las oportunidades para tus objetivos.',
      examplesLabel: 'Por ejemplo:',
      createLabel: '¿Quieres que tu agente de IA encuentre a las personas adecuadas por ti?',
      createBtn: 'Crear mi tarjeta de agente'
    },
    zh: {
      lang: 'zh',
      lede: '在个人域名上启动一个用于社交的 AI 智能体。它会根据你的目标，自动找到合适的人脉和机会。',
      examplesLabel: '例如：',
      createLabel: '想让你的 AI 智能体替你找到合适的人吗？',
      createBtn: '创建我的智能体名片'
    },
    it: {
      lang: 'it',
      lede: 'Lancia un agente di networking su un dominio personale. Trova da solo le persone giuste e le opportunità più adatte ai tuoi obiettivi.',
      examplesLabel: 'Ad esempio:',
      createLabel: 'Vuoi che il tuo agente IA trovi le persone giuste per te?',
      createBtn: 'Crea la mia scheda agente'
    },
    ja: {
      lang: 'ja',
      lede: '個人ドメインでネットワーキング用AIエージェントを立ち上げましょう。あなたの目標に合わせて、適切な人材や機会を自動で見つけます。',
      examplesLabel: '例：',
      createLabel: 'あなたのAIエージェントに、ぴったりの人を見つけてもらいませんか？',
      createBtn: 'マイエージェントカードを作成'
    },
    'pt-br': {
      lang: 'pt-BR',
      lede: 'Coloque um agente de networking no ar em um domínio pessoal. Ele mesmo encontra as pessoas certas e as oportunidades para os seus objetivos.',
      examplesLabel: 'Por exemplo:',
      createLabel: 'Quer que seu agente de IA encontre as pessoas certas para você?',
      createBtn: 'Criar meu cartão de agente'
    },
    de: {
      lang: 'de',
      lede: 'Starte einen Networking-Agenten auf einer persönlichen Domain. Er findet selbstständig die richtigen Leute und Möglichkeiten für deine Ziele.',
      examplesLabel: 'Zum Beispiel:',
      createLabel: 'Möchtest du, dass dein KI-Agent die richtigen Leute für dich findet?',
      createBtn: 'Meine Agentenkarte erstellen'
    }
  };

  /* the template's alias table: the primary subtag "pt" resolves to the
   * supported pt-br variant. */
  const pageLangAliases: Record<string, string> = { pt: 'pt-br' };

  /* the template's negotiatePageLang, client-side: walk the BROWSER's
   * ordered language list (navigator.languages = Accept-Language); per
   * candidate: exact tag, then the primary subtag, then the alias;
   * the chain always ends in English. */
  function negotiatePageLang(candidates: readonly string[]): LandingLang {
    for (const raw of candidates) {
      const tag = raw.trim().toLowerCase().replace(/_/g, '-');
      if (!tag) continue;
      if (pageTranslations[tag]) return pageTranslations[tag];
      const primary = tag.split('-')[0] ?? '';
      if (pageTranslations[primary]) return pageTranslations[primary];
      const alias = pageLangAliases[primary];
      if (alias && pageTranslations[alias]) return pageTranslations[alias];
    }
    return enLanding;
  }

  let page = $state<LandingLang>(enLanding);

  /* onMount, NOT a $effect: an effect writing `page` while reading it
   * feeds itself (Svelte 5 effect_update_depth_exceeded → the 500
   * error page). A mount-once assignment has no reactive dependencies
   * and runs exactly once. */
  onMount(() => {
    if (typeof navigator === 'undefined') return;
    const candidates = navigator.languages?.length
      ? navigator.languages
      : [navigator.language ?? 'en'];
    page = negotiatePageLang(candidates);
    document.documentElement.lang = page.lang;
  });

  /* --- the DOMAIN ROTATOR (owner directive 2026-12-12: the SAME
   * transition as /record) ------------------------------------------------
   * The /record page's domains rotate in ChatEmptyState variant
   * 'agents' — the §22.4.1 pinned mechanics, REUSED here unchanged:
   * 10 s visibility-aware Poller, a two-face grid solid (both faces in
   * ONE grid cell — zero layout shift), the 600ms 3D cube flip
   * DOWNWARD (the incoming face pre-folded above, `rotateX(-90deg)` at
   * mid-flip, the roles swap after the transition with the reset frame
   * suppressed), `--face-d` = half the measured face height, instant
   * swap under prefers-reduced-motion. The faces are REAL links (the
   * /record agents-variant shape): the mode-composed href
   * (agentAddressUrl), target=_blank + rel noopener/external, the
   * canonical `{slug}.notext.me` display. The slugs are the landing's
   * two example domains (lib/config.ts — the one-literal rule). */
  import { Poller } from '#lib/polling/poller';
  import {
    agentAddressUrl,
    A2A_BASE_DOMAIN,
    LANDING_EXAMPLE_SLUGS
  } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import { tick } from 'svelte';

  /** the pinned flip duration (§22.4.1: transition transform 600ms). */
  const FLIP_MS = 600;

  /* the canonical display text (the §27.2.3 convention): {slug}.notext.me */
  function addressDisplay(slug: string): string {
    return `${slug}.${A2A_BASE_DOMAIN}`;
  }

  /* the pick: a slug DIFFERENT from the displayed one when the list has
   * >1 entry (§27.2.5); a single-entry list keeps showing it. */
  function pickAgent(exclude?: string): string {
    const list: readonly string[] = LANDING_EXAMPLE_SLUGS;
    if (list.length <= 1) return list[0] ?? '';
    let j = Math.floor(Math.random() * list.length);
    let guard = list.length;
    while (exclude !== undefined && list[j] === exclude && guard > 0) {
      j = (j + 1) % list.length;
      guard -= 1;
    }
    return list[j] ?? list[0] ?? '';
  }

  let faceA = $state<string>(LANDING_EXAMPLE_SLUGS[0]);
  let faceB = $state<string>(pickAgent(LANDING_EXAMPLE_SLUGS[0]));
  let frontIsA = $state(true);
  let flipping = $state(false);
  let noAnim = $state(false);

  let rotating = false;
  let swapTimer: ReturnType<typeof setTimeout> | null = null;
  let rafId: number | null = null;
  let facesEl: HTMLElement | null = null;
  let rotatorEl: HTMLElement | null = null;

  /* --face-d = half the measured faces-grid height (plain DOM), set on
   * the rotator wrapper after the pair takes the faces, before paint. */
  $effect(() => {
    const pair = [faceA, faceB];
    const grid = facesEl;
    const wrapper = rotatorEl;
    if (grid === null || wrapper === null || pair.length !== 2) return;
    const half = Math.round(grid.offsetHeight / 2);
    wrapper.style.setProperty('--face-d', `${half}px`);
  });

  /* one rotation step: write the FRESH pick into the folded face, then
   * flip the solid downward (600ms). */
  function change(): void {
    if (rotating) return;
    const front = frontIsA ? faceA : faceB;
    const next = pickAgent(front);
    if (next === '' || next === front) return;
    if (frontIsA) faceB = next;
    else faceA = next;
    rotating = true;
    flipping = true;
    swapTimer = setTimeout(completeFlip, FLIP_MS);
  }

  /* after the transition: the faces swap roles and the solid resets to
   * rotateX(0) with the transition suppressed for one frame. */
  function completeFlip(): void {
    swapTimer = null;
    noAnim = true;
    flipping = false;
    frontIsA = !frontIsA;
    rotating = false;
    void reEnableTransition();
  }

  async function reEnableTransition(): Promise<void> {
    await tick();
    const grid = facesEl;
    if (grid !== null) void grid.offsetHeight;
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = null;
      noAnim = false;
    });
  }

  /* the 10 s rotation — the repo Poller, started on mount, stopped in
   * the teardown; the tick is a NO-OP while the tab is hidden. */
  const rotatorPoller = new Poller({
    // the pinned §22.4.1 cadence: every 10 seconds
    intervalMs: 10000,
    tick: async () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      change();
    }
  });

  $effect(() => {
    rotatorPoller.start();
    return () => {
      rotatorPoller.stop();
      if (swapTimer !== null) clearTimeout(swapTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  });

  let videoEl = $state<HTMLVideoElement | null>(null);
  let failed = $state(false);

  $effect(() => {
    const video = videoEl;
    if (!video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try {
      Promise.resolve(video.play()).catch(() => {
        /* autoplay blocked — the plain black screen shows */
      });
    } catch {
      /* defensive: never break the mount over playback */
    }
  });

  /* The create CTA target, mapped to the SPA: /record is the register
   * page (accessible without a session). */
  function createCard(): void {
    void goto(resolve('/record'));
  }
</script>

<!-- 1 — the black screen; the stack (video → copy) is centered
     on it. The video is an aria-hidden ambient clip (no captions track
     by design); the text below carries the page's meaning. -->
<div class="landing-video-page">
  <main class="stack">
    <video
      bind:this={videoEl}
      class="video"
      class:video-failed={failed}
      src={videoUrl}
      loop
      muted
      playsinline
      preload="metadata"
      disablepictureinpicture
      aria-hidden="true"
      onerror={() => {
        failed = true;
      }}
    ></video>
    <!-- the owner's copy, browser-detected language: lede →
         "For example:" → the SLIDES of example real domains →
         create label → create CTA. -->
    <div class="copy">
      <p class="intent">{page.lede}</p>
      <span class="label">{page.examplesLabel}</span>
      <!-- the domain rotator — the /record mechanics (§22.4.1 cube flip);
           the faces are REAL links (the agents-variant shape). -->
      <span class="rotator" bind:this={rotatorEl}>
        <span class="faces" class:flipping={flipping} class:no-anim={noAnim} bind:this={facesEl}>
          <a
            class="domain face"
            class:front={frontIsA}
            href={agentAddressUrl(faceA, MODE)}
            target="_blank"
            rel="noopener noreferrer external">{addressDisplay(faceA)}</a>
          <a
            class="domain face"
            class:front={!frontIsA}
            href={agentAddressUrl(faceB, MODE)}
            target="_blank"
            rel="noopener noreferrer external">{addressDisplay(faceB)}</a>
        </span>
      </span>
      <span class="label create-label">{page.createLabel}</span>
      <button type="button" class="cta" onclick={createCard}>{page.createBtn}</button>
    </div>
  </main>
</div>

<style>
  /* 1 — the black screen: fixed, full-viewport, page-scoped PURE black
   * (--color-black = #000000); the stack centers in it. `safe center`
   * falls back to start when the stack is taller than the viewport
   * (short screens), so nothing clips unscrollably. */
  .landing-video-page {
    position: fixed;
    inset: 0;
    background: var(--color-black);
    overflow-y: auto;
    display: flex;
    align-items: safe center;
    justify-content: safe center;
  }

  /* the centered column: video → copy; the inline padding IS the
   * phone gutter (the halved --space-2). */
  .stack {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-5);
    padding: var(--space-5) var(--space-2);
    max-width: min(100%, 720px + 2 * var(--space-2));
    text-align: center;
  }

  /* PHONE (<720px — the repo's phone breakpoint): the video+text group
   * is CENTERED like desktop (the top-anchored phase retired, owner
   * directive 2026-12-12); the TEXT column spans 78% of the screen
   * width (the stack spans the screen here, so 78% of its content box
   * ≈ 78% of the viewport; the 54ch cap is inert at phone widths). */
  @media (max-width: 719.98px) {
    .copy {
      width: 78%;
    }
  }

  /* TINY PHONES (<480px, owner directive): the video spans the FULL
   * screen width — the stack's inline gutters neutralize (the copy's
   * 78% then reads against the full viewport — exactly 78% of the
   * screen); the 720px cap is inert below 480px, so 100% = the clip's
   * full-bleed width, proportions kept by height auto. */
  @media (max-width: 479.98px) {
    .stack {
      padding-inline: 0;
    }
    .video {
      width: 100%;
    }
  }

  /* 2 — the video: in flow (the copy follows it), NOT enlarged —
   * capped at 720px, proportions kept: both dimensions auto + the
   * width cap → the replaced-element sizing algorithm scales the
   * 1344×768 clip down PROPORTIONALLY to fit (the ratio is never
   * broken). 100% of the stack's content box = the viewport minus the
   * two inline gutters (the phone rule). */
  .video {
    display: block;
    width: min(100%, 720px);
    height: auto;
  }

  /* failure degradation: hide the element — the black screen carries
   * the page; no glyph, no shift. */
  .video-failed {
    display: none;
  }

  /* 3 — the text below the video (the owner's copy). */
  .copy {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-3);
    max-width: 54ch;
  }
  .intent {
    margin: 0;
    /* the /record page's body tier (same fonts, owner directive):
     * --nt-font-sans, 14px / 1.6 — the colors stay the landing's. */
    font-family: var(--nt-font-sans);
    font-size: 14px;
    line-height: 1.6;
    color: var(--color-text-muted);
  }
  .label {
    /* the same fonts and size as the common text (owner directive) */
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--color-text-muted);
  }
  /* the create-question label reads as COMMON TEXT (owner directive):
   * the SAME styles as the lede — muted color, 14px/400/1.6, the sans
   * stack — as a full-WIDTH block, so its column matches the lede's
   * exactly; the extra step away from the domain slides stays. */
  .label.create-label {
    display: block;
    color: var(--color-text-muted);
    margin-top: var(--nt-space-6);
  }

  /* the ROTATOR — the /record mechanics verbatim (§22.4.1): the
   * perspective wrapper, the two-face grid solid (both faces share ONE
   * cell — zero layout shift), the 600ms downward cube flip, the
   * reset-frame suppression, backface-visibility hidden faces folded
   * by --face-d (half the measured face height). It sits FLUSH under
   * the "For example:" label (no gap — the column's --space-3 gap is
   * neutralized; owner directive). The link styling: plain sans (the
   * /record link tier) at 18px (increased twice by owner directive),
   * the TITLE color. */
  .rotator {
    display: block;
    perspective: 600px;
    margin-top: calc(0px - var(--space-3));
  }
  .faces {
    display: grid;
    transform-style: preserve-3d;
    transform: rotateX(0deg);
    transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1);
  }
  .faces.flipping {
    transform: rotateX(-90deg);
  }
  .faces.no-anim {
    transition: none;
  }
  .face {
    grid-area: 1 / 1;
    backface-visibility: hidden;
    transform: rotateX(0deg) translateZ(var(--face-d, 0px));
  }
  .face:not(.front) {
    transform: rotateX(90deg) translateZ(var(--face-d, 0px));
  }
  .domain {
    font-family: var(--nt-font-sans);
    font-weight: 400;
    font-size: 18px;
    color: var(--color-landing-title);
    text-decoration: none;
    cursor: pointer;
  }
  .domain:focus-visible {
    outline: 2px solid var(--color-landing-title);
  }
  @media (prefers-reduced-motion: reduce) {
    .faces {
      transition: none;
    }
  }

  /* the create CTA — the /record .submit construction (same fonts:
   * --nt-font-sans 14px/600, 36px control height, 6px radius, no
   * uppercase); the colors stay the landing's (violet fill). */
  .cta {
    border: none;
    border-radius: var(--nt-radius-input);
    background: var(--color-deepa-4);
    color: var(--color-text);
    font-family: var(--nt-font-sans);
    font-weight: 600;
    font-size: 14px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--nt-control-h);
    padding: var(--nt-space-2) var(--nt-space-5);
    cursor: pointer;
    transition:
      filter 120ms ease-out,
      transform 120ms ease-out;
  }
  .cta:hover {
    filter: drop-shadow(0 0 8px color-mix(in srgb, var(--color-deepa-4) 50%, transparent))
      drop-shadow(0 0 24px color-mix(in srgb, var(--color-deepa-4) 22%, transparent));
  }
  .cta:active {
    transform: scale(0.98);
  }
</style>
