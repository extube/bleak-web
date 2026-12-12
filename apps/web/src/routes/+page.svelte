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
  import { LANDING_EXAMPLE_DOMAINS } from '#lib/config';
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

  /* --- the SLIDES of example real domains (owner directive) ---------------
   * the domains come from lib/config.ts (the one-literal rule);
   * one at a time, crossfading every 2.5 s. The interval callback
   * WRITES slideIndex but the effect body never reads it — no
   * self-feeding effect. Under prefers-reduced-motion the interval
   * never starts: the FIRST example shows statically. */
  const SLIDE_INTERVAL_MS = 2500;

  let slideIndex = $state(0);

  $effect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => {
      slideIndex = (slideIndex + 1) % LANDING_EXAMPLE_DOMAINS.length;
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(id);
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
      <div class="domain-slide" aria-live="polite">
        {#each LANDING_EXAMPLE_DOMAINS as domain, i (domain)}
          <span class="domain" class:active={i === slideIndex}>{domain}</span>
        {/each}
      </div>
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
  /* the create-question label reads the TITLE color (#FCE9FF) and sits
   * a step away from the domain slides (owner directive: the extra
   * --nt-space-6 top margin). */
  .label.create-label {
    color: var(--color-landing-title);
    margin-top: var(--nt-space-6);
  }

  /* the SLIDES: one example domain at a time — the slides are stacked
   * absolutely in a fixed-height window and crossfade (opacity, 400ms);
   * the link reads like a /record link (the .owned-link tier: plain
   * 14px sans, no weight bump), the color stays the TITLE color
   * (#FCE9FF). */
  .domain-slide {
    position: relative;
    height: 24px;
    width: 100%;
    display: flex;
    justify-content: center;
  }
  .domain {
    position: absolute;
    font-family: var(--nt-font-sans);
    font-weight: 400;
    font-size: 14px;
    color: var(--color-landing-title);
    opacity: 0;
    transition: opacity 400ms ease-out;
  }
  .domain.active {
    opacity: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    .domain {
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
