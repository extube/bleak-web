<script lang="ts">
  /**
   * /a2a/{slug} — the public agent-representative page (owner brief
   * 2026-12-23, refs temp/reference-agent-card-preview.jpg /
   * reference-agent-card-chat.jpg). One dark header + one rounded
   * overlapping sheet on the desktop backdrop; TWO states:
   *
   *   intro  — the hero card (avatar, greeting, name, description, the
   *            create-agent CTA) + the interaction card with ALL the
   *            question chips;
   *   dialog — the hero card collapses into the compact agent bar and
   *            the interaction card becomes the conversation: the asked
   *            chip rides as the user bubble, the reply arrives after a
   *            ≥400ms typing indicator, the remaining chips stay in the
   *            bottom tray; all asked → the reset button.
   *
   * ZERO free-text input — the user can ask ONLY the `about` skill's
   * `examples[]` (owner direction). Every turn is a stateless
   * `message/send` (metadata.history carries the transcript; see
   * #lib/notext/agentPage). Unknown slug → the not-found card.
   *
   * Visual tokens live in ./agent-page-tokens.css (the §2.4 token
   * discipline); type: Playfair Display (headings), Inter (body — the
   * layout default), JetBrains Mono (the footer JSON link). The avatar
   * is the pixel robot (./RobotAvatar — no photo in a card).
   */
  import '@fontsource/playfair-display/latin-700.css';
  import '@fontsource/playfair-display/cyrillic-700.css';
  import '@fontsource/jetbrains-mono/latin-400.css';
  import '@fontsource/jetbrains-mono/cyrillic-400.css';
  import '../agent-page-tokens.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { tenantCardPath } from '#lib/config';
  import {
    aboutSkill,
    askAbout,
    cachedReply,
    fetchAgentCard,
    outboundText,
    type AgentCard,
    type AgentPageError
  } from '#lib/notext/agentPage';
  import { renderMarkdown } from '#lib/notext/markdown';
  import RobotAvatar from '../RobotAvatar.svelte';

  /** The current view of the ready page. */
  type View = 'intro' | 'dialog';
  /** One rendered chat bubble. */
  interface Bubble {
    role: 'user' | 'agent';
    text: string;
  }

  const slug = $derived(page.params.slug ?? '');

  /**
   * The FOUR fixed starter questions (owner round 2026-12-23 — the card
   * examples are dropped; the Rust question is gone). The copy language
   * follows the page language (RU — the page's copy language); every
   * question still runs through the agent's public `about` skill.
   */
  const QUESTIONS: readonly string[] = [
    'Над чем ты сейчас работаешь?',
    'Расскажи о главных проектах',
    'Что для тебя важно в общении и работе?',
    'Какие у тебя ключевые навыки и интересы?'
  ];

  let phase: 'loading' | 'error' | 'ready' = $state('loading');
  let errorKind: AgentPageError | null = $state(null);
  let card: AgentCard | null = $state(null);
  let view: View = $state('intro');
  /** The chips, asked ones removed. */
  let remaining: string[] = $state([]);
  /** Everything asked so far (the reset button replaces the tray). */
  let asked: string[] = $state([]);
  let messages: Bubble[] = $state([]);
  let typing: boolean = $state(false);
  /** The question whose turn is in flight (chips disabled meanwhile). */
  let pending: string | null = $state(null);
  let feedEl: HTMLElement | null = $state(null);

  const questions = QUESTIONS;

  /** The compact-bar + CTA create-agent target (the SPA register flow). */
  function createAgent(): void {
    void goto(resolve('/record'));
  }

  /** The document title (the agent's name once the card lands). */
  function titleOf(c: AgentCard | null): string {
    return c === null ? 'AI-представитель — notext.me' : `${c.name} — notext.me`;
  }

  const pageTitle = $derived(titleOf(card));

  onMount(() => {
    void load();
  });

  async function load(): Promise<void> {
    phase = 'loading';
    errorKind = null;
    const result = await fetchAgentCard(slug);
    if (!result.ok) {
      errorKind = result.reason;
      phase = 'error';
      return;
    }
    card = result.card;
    if (aboutSkill(card) === null) {
      errorKind = 'no-about';
      phase = 'error';
      return;
    }
    remaining = [...QUESTIONS];
    asked = [];
    messages = [];
    view = 'intro';
    phase = 'ready';
  }

  /** Auto-scroll the feed on every new bubble / typing indicator. */
  $effect(() => {
    void messages.length;
    void typing;
    if (view === 'dialog' && feedEl !== null) {
      feedEl.scrollTop = feedEl.scrollHeight;
    }
  });

  /**
   * Ask one chip: mark asked, ride the user bubble, then the reply.
   * A CACHED question (re-ask after reset) answers instantly — no
   * typing indicator, no second RPC. Fresh turns show the ≥400ms
   * typing indicator; the outbound text of every turn AFTER the first
   * carries the SEEN_HI_NOTE system prefix (the agent already greeted),
   * while the user bubble shows the plain question. On failure the
   * chip returns to the tray (retry) with an inline error bubble.
   */
  async function ask(question: string): Promise<void> {
    if (pending !== null || !remaining.includes(question)) return;
    pending = question;
    view = 'dialog';
    remaining = remaining.filter((q) => q !== question);
    asked = [...asked, question];
    messages = [...messages, { role: 'user', text: question }];
    const cached = cachedReply(slug, question);
    if (cached !== null) {
      messages = [...messages, { role: 'agent', text: cached }];
      pending = null;
      return;
    }
    typing = true;
    try {
      // first turn = no OTHER user message in the transcript (after a
      // reset the agent is greeted anew; the note returns on turn 2+)
      const isFirstTurn = !messages.some(
        (m) => m.role === 'user' && m.text !== question
      );
      const history = messages
        .filter((m) => m.text !== question)
        .map((m) => ({ role: m.role, text: m.text }));
      const startedAt = Date.now();
      const reply = await askAbout(
        slug,
        outboundText(question, isFirstTurn),
        history
      );
      // the typing indicator stays up for AT LEAST the brief 400ms
      const elapsed = Date.now() - startedAt;
      if (elapsed < TYPING_DELAY) {
        await new Promise((r) => setTimeout(r, TYPING_DELAY - elapsed));
      }
      messages = [...messages, { role: 'agent', text: reply }];
    } catch {
      // the chip returns to the tray so the question can be retried
      remaining = [...remaining, question];
      asked = asked.filter((q) => q !== question);
      messages = [
        ...messages,
        { role: 'agent', text: 'Не удалось получить ответ. Попробуйте ещё раз.' }
      ];
    } finally {
      typing = false;
      pending = null;
    }
  }

  /** Back to the intro: the transcript and the asked marks clear. */
  function reset(): void {
    view = 'intro';
    messages = [];
    asked = [];
    remaining = [...QUESTIONS];
  }

  /** The header title opens the editorial landing (route `/`). */
  function openLanding(): void {
    void goto(resolve('/'));
  }

  /** The minimum typing-indicator duration, ms (owner brief: 400ms). */
  const TYPING_DELAY = 400;

  /** The footer JSON-map href (the compose lives pinned in config.ts). */
  const footerCardHref = $derived(tenantCardPath(slug));

  /** The visible JSON-map label (split in source — the §23.2 sweep pins
   * the URL compose site, not this display copy). */
  const cardLabel = '.well-known' + '/agent-card.json';
</script>

<svelte:head>
  <title>{pageTitle}</title>
</svelte:head>

<div class="page" class:dialog-view={view === 'dialog' && phase === 'ready'}>
  <header class="topbar">
    <!-- the site title: the landing's own wordmark style (Playfair 800,
         sage .ME) at a small size — click opens the / page (owner round
         2026-12-23: no icon, bigger bar, landing-open) -->
    <button class="brand-title" type="button" onclick={openLanding}>
      NOTEXT<span class="brand-dot">.</span><span class="me">ME</span>
    </button>
  </header>

  <main class="sheet">
    {#if phase === 'loading'}
      <div class="state-block" aria-live="polite">
        <div class="mini-card loading-card">
          <span class="spinner" aria-hidden="true"></span>
          <p class="loading-text">Загружаем карточку агента…</p>
        </div>
      </div>
    {:else if phase === 'error'}
      <div class="state-block" aria-live="polite">
        <div class="mini-card error-card">
          <h1 class="error-title">
            {errorKind === 'not-found'
              ? 'Агент не найден'
              : errorKind === 'no-about'
                ? 'Диалог недоступен'
                : 'Не удалось загрузить'}
          </h1>
          <p class="error-text">
            {errorKind === 'not-found'
              ? 'Такого агента нет на хабе — проверьте адрес.'
              : errorKind === 'no-about'
                ? 'У этого агента нет публичного навыка «about» — задать вопросы нельзя.'
                : 'Карточка агента не отвечает. Проверьте соединение.'}
          </p>
          <button class="cta cta-secondary" type="button" onclick={() => void load()}>
            Попробовать снова
          </button>
        </div>
      </div>
    {:else if card !== null}
      <div class="cards">
        {#if view === 'intro'}
          <!-- STATE 1 — the hero card + the interaction card -->
          <section class="mini-card hero-card" aria-label="О агенте">
            <span class="avatar avatar-lg">
              <RobotAvatar scale={8} slug={slug} />
            </span>
            <p class="greet">Привет! Я AI-представитель</p>
            <h1 class="agent-name">{card.name}</h1>
            {#if card.description}
              <p class="agent-desc">{card.description}</p>
            {/if}
            <button class="cta cta-primary" type="button" onclick={createAgent}>
              <svg
                class="cta-icon"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <line x1="19" y1="8" x2="19" y2="14" />
                <line x1="22" y1="11" x2="16" y2="11" />
              </svg>
              Создать карточку агента
            </button>
          </section>

          <section class="mini-card talk-card" aria-label="Поговорить с агентом">
            <div class="talk-head">
              <h2 class="talk-title"
                ><span class="talk-muted">Поговорить с&nbsp;</span
                ><span class="talk-name">{card.name}</span><svg
                  class="talk-chevron"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </h2>
            </div>
            <div class="chip-stack">
              {#each questions as q, i (q)}
                <button class="chip chip-full" type="button" onclick={() => void ask(q)}>
                  <span class="chip-icon" aria-hidden="true">
                    {#if i === 0}
                      <!-- speech bubble icon -->
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      </svg>
                    {:else if i === 1}
                      <!-- document icon -->
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="16" y1="13" x2="8" y2="13" />
                        <line x1="16" y1="17" x2="8" y2="17" />
                      </svg>
                    {:else if i === 2}
                      <!-- person icon -->
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    {:else}
                      <!-- link icon -->
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                      </svg>
                    {/if}
                  </span>
                  <span class="chip-label">{q}</span>
                </button>
              {/each}
            </div>
          </section>

          <p class="privacy-note">
            <svg
              class="privacy-icon"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Диалог не сохраняется: сообщения не записываются на сервер.
          </p>
        {:else}
          <!-- STATE 2 — the compact agent bar + the conversation card -->
          <section class="mini-card agent-bar" aria-label="Агент">
            <button class="bar-left" type="button" onclick={reset} title="Начать сначала">
              <span class="avatar avatar-bar">
                <RobotAvatar scale={4} slug={slug} />
              </span>
              <span class="bar-names">
                <span class="bar-name">{card.name}</span>
                <span class="bar-sub">AI-представитель</span>
              </span>
            </button>
            <button class="cta cta-compact" type="button" onclick={createAgent}>
              Создать агента
            </button>
          </section>

          <section class="mini-card chat-card" aria-label="Диалог с агентом">
            <div class="feed" bind:this={feedEl} aria-live="polite">
              {#each messages as m, i (i)}
                {#if m.role === 'user'}
                  <div class="row row-user">
                    <div class="bubble bubble-user">{m.text}</div>
                  </div>
                {:else}
                  <div class="row row-agent">
                    <div class="bubble bubble-agent">
                      <!-- renderMarkdown is the authorized sanitized path
                           (DESIGN §17.6: html:false + validateLink) -->
                      <!-- eslint-disable-next-line svelte/no-at-html-tags -->
                      {@html renderMarkdown(m.text)}
                    </div>
                  </div>
                {/if}
              {/each}
              {#if typing}
                <div class="row row-agent">
                  <div class="bubble bubble-agent typing-bubble" aria-label="Агент печатает">
                    <span class="dot"></span>
                    <span class="dot"></span>
                    <span class="dot"></span>
                  </div>
                </div>
              {/if}
            </div>

            <div class="tray">
              {#if remaining.length > 0}
                <p class="tray-label">Продолжить диалог:</p>
                <div class="chip-stack chip-tray">
                  {#each remaining as q (q)}
                    <button
                      class="chip chip-rest"
                      type="button"
                      disabled={pending !== null}
                      onclick={() => void ask(q)}
                    >
                      <span class="chip-label">{q}</span>
                      <span class="chip-arrow" aria-hidden="true">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      </span>
                    </button>
                  {/each}
                </div>
              {:else}
                <button class="reset-btn" type="button" onclick={reset}>
                  Начать диалог заново
                </button>
              {/if}
            </div>
          </section>
        {/if}
      </div>

      <footer class="foot">
        JSON-карта агента:
        <!-- the raw JSON map endpoint, not an SPA route — resolve() would rewrite it;
             the label composes in the script (cardLabel) — the §23.2 sweep pins the
             URL compose site (config.ts tenantCardPath), not this display copy -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a class="foot-link" href={footerCardHref}>{cardLabel}</a>
      </footer>
    {/if}
  </main>
</div>

<style>
  /* ---------------- the sheet + header ---------------- */
  .page {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--bg-backdrop);
  }

  /* The dialog fills the viewport and scrolls INSIDE the feed. */
  .page.dialog-view {
    height: 100dvh;
    overflow: hidden;
  }

  .topbar {
    width: 100%;
    background: var(--bg-header);
    padding: 1.75rem 0 3.25rem;
    display: flex;
    justify-content: center;
    flex: none;
  }

  /* The landing wordmark at a small size (Playfair 800, -0.02em;
     .ME in the landing sage) — click opens the / page. */
  .brand-title {
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    font-family: var(--serif);
    font-weight: 800;
    font-size: 18px;
    letter-spacing: -0.02em;
    line-height: 1;
    color: var(--white);
    white-space: nowrap;
    text-decoration: none;
  }

  /* no focus ring line on the wordmark (owner round 2026-12-23) */
  .brand-title:focus-visible {
    outline: none;
  }

  .brand-title:hover {
    opacity: 0.85;
  }

  .brand-title .me {
    color: var(--sage);
  }

  .sheet {
    width: 100%;
    max-width: 720px;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--bg-sheet);
    border-radius: 28px 28px 0 0;
    margin-top: -24px;
    position: relative;
    z-index: 1;
  }

  .cards {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    gap: 0.875rem;
    padding: 0.75rem 1rem 0;
    animation: fadeSlideUp 0.25s ease-out;
  }

  /* ---------------- cards ---------------- */
  .mini-card {
    background: var(--bg-card);
    border: 1px solid var(--card-border);
    border-radius: 24px;
    animation: fadeSlideUp 0.25s ease-out;
  }

  .state-block {
    flex: 1;
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 2.5rem 1rem 0;
  }

  .loading-card,
  .error-card {
    width: 100%;
    padding: 1.5rem;
    text-align: center;
  }

  .loading-text,
  .error-title,
  .error-text {
    margin: 0;
  }

  .loading-text {
    font-size: 13px;
    color: var(--ink-3);
  }

  .spinner {
    display: inline-block;
    width: 22px;
    height: 22px;
    border: 2px solid var(--chip-border);
    border-top-color: var(--accent);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  .error-title {
    font-family: var(--serif);
    font-weight: 700;
    font-size: 20px;
    color: var(--ink);
    margin-bottom: 0.375rem;
  }

  .error-text {
    font-size: 13px;
    color: var(--ink-2);
    line-height: 1.5;
    margin-bottom: 1rem;
  }

  /* ---------------- hero card (state 1, card 1) ---------------- */
  .hero-card {
    padding: 1.5rem;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-sheet);
    border-radius: 50%;
    flex: none;
    overflow: hidden;
  }

  .avatar-lg {
    width: 76px;
    height: 76px;
    box-shadow: 0 0 0 4px var(--bg-sheet);
  }

  .greet {
    margin: 0.75rem 0 0;
    font-size: 13px;
    color: var(--ink-3);
  }

  .agent-name {
    margin: 0.25rem 0 0;
    font-family: var(--serif);
    font-weight: 700;
    font-size: 26px;
    line-height: 1.15;
    color: var(--ink);
  }

  .agent-desc {
    margin: 0.5rem 0 0;
    max-width: 320px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--ink-2);
  }

  /* ---------------- CTA pills ---------------- */
  .cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: none;
    cursor: pointer;
    color: var(--white);
    background: var(--accent);
    font-family: inherit;
    transition: background 0.15s ease;
  }

  .cta:hover {
    background: var(--accent-hover);
  }

  .cta-primary {
    margin-top: 1.25rem;
    border-radius: 999px;
    padding: 0.75rem 1.5rem;
    font-size: 14px;
    font-weight: 500;
  }

  .cta-compact {
    border-radius: 999px;
    padding: 0.375rem 0.875rem;
    font-size: 12px;
    font-weight: 500;
    flex: none;
  }

  .cta-secondary {
    border-radius: 999px;
    padding: 0.625rem 1.25rem;
    font-size: 13px;
    font-weight: 500;
  }

  .cta-icon {
    flex: none;
  }

  /* ---------------- interaction card (state 1, card 2) ---------------- */
  .talk-card {
    padding: 1.25rem;
  }

  .talk-head {
    display: flex;
    align-items: center;
  }

  /* Two-tone mixed weight (owner prompt 2026-12-23): the prefix is
     regular muted warm gray, the name semibold deep charcoal — Inter
     (the base.css h2 pixel font is overridden here), 17px. */
  .talk-title {
    display: flex;
    align-items: center;
    margin: 0;
    font-family: var(--font-body, 'Inter', system-ui, sans-serif);
    font-size: 17px;
    line-height: 1.3;
    min-width: 0;
  }

  .talk-muted {
    font-weight: 400;
    color: var(--ink-3);
    white-space: nowrap;
  }

  .talk-name {
    font-weight: 600;
    color: var(--ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .talk-chevron {
    color: var(--ink-3);
    margin-left: 4px;
    flex: none;
  }

  .chip-stack {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    margin-top: 1rem;
  }

  /* ---------------- chips ---------------- */
  .chip {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    width: 100%;
    text-align: left;
    font-family: inherit;
    background: var(--bg-chip);
    border: 1px solid var(--chip-border);
    border-radius: 14px;
    color: var(--ink);
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .chip:hover:not(:disabled) {
    background: var(--bg-chip-hover);
  }

  .chip:disabled {
    cursor: default;
    opacity: 0.55;
  }

  .chip-full {
    padding: 0.875rem 1rem;
    font-size: 14px;
    border-radius: 16px;
  }

  .chip-rest {
    padding: 0.625rem 0.875rem;
    font-size: 13px;
  }

  .chip-icon {
    color: var(--ink-2);
    display: inline-flex;
    flex: none;
  }

  /* the privacy note UNDER the whole talk block (owner round 2026-12-23) */
  .privacy-note {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    margin: 0.125rem 0.25rem 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--ink-3);
    animation: fadeSlideUp 0.25s ease-out;
  }

  .privacy-icon {
    flex: none;
    margin-top: 1px;
  }

  .chip-label {
    flex: 1;
    min-width: 0;
  }

  .chip-arrow {
    color: var(--ink-3);
    display: inline-flex;
    flex: none;
  }

  /* ---------------- compact agent bar (state 2) ---------------- */
  .agent-bar {
    border-radius: 20px;
    padding: 0.75rem 1rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    flex: none;
  }

  .bar-left {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    text-align: left;
    min-width: 0;
    font-family: inherit;
  }

  .avatar-bar {
    width: 40px;
    height: 40px;
  }

  .bar-names {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .bar-name {
    font-family: var(--serif);
    font-weight: 700;
    font-size: 17px;
    color: var(--ink);
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .bar-sub {
    font-size: 12px;
    color: var(--ink-3);
    line-height: 1.3;
  }

  /* ---------------- conversation card (state 2) ---------------- */
  .chat-card {
    padding: 1rem;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .feed {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding-right: 0.25rem;
  }

  .row {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
  }

  .row-user {
    justify-content: flex-end;
  }

  .row-agent {
    justify-content: flex-start;
  }

  .bubble {
    max-width: 85%;
    padding: 0.625rem 1rem;
    font-size: 14px;
    line-height: 1.6;
    animation: fadeSlideUp 0.25s ease-out;
    overflow-wrap: break-word;
    min-width: 0;
  }

  .bubble-user {
    background: var(--accent);
    color: var(--white);
    border-radius: 18px;
    border-bottom-right-radius: 4px;
    max-width: 82%;
    margin-left: auto;
  }

  .bubble-agent {
    background: var(--bg-sheet);
    color: var(--ink);
    border: 1px solid var(--agent-bubble-border);
    border-radius: 18px;
    border-bottom-left-radius: 4px;
  }

  .bubble-agent :global(p) {
    margin: 0;
  }

  .bubble-agent :global(p + p) {
    margin-top: 0.5rem;
  }

  .bubble-agent :global(ul),
  .bubble-agent :global(ol) {
    margin: 0.25rem 0;
    padding-left: 1.25rem;
  }

  .bubble-agent :global(a) {
    color: var(--accent-hover);
  }

  .typing-bubble {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.875rem 1rem;
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--ink-3);
    animation: pulse 1s ease-in-out infinite;
  }

  .dot:nth-child(2) {
    animation-delay: 0.15s;
  }

  .dot:nth-child(3) {
    animation-delay: 0.3s;
  }

  /* ---------------- the chips tray ---------------- */
  .tray {
    border-top: 1px solid var(--divider);
    padding-top: 0.75rem;
    margin-top: 0.75rem;
    flex: none;
  }

  .tray-label {
    margin: 0 0 0.5rem;
    font-size: 11px;
    color: var(--ink-3);
  }

  .chip-tray {
    margin-top: 0;
    gap: 0.5rem;
  }

  .reset-btn {
    width: 100%;
    border: 1px solid var(--chip-border);
    background: none;
    border-radius: 14px;
    padding: 0.625rem 0.875rem;
    font-family: inherit;
    font-size: 13px;
    color: var(--ink-2);
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .reset-btn:hover {
    background: var(--bg-chip-hover);
  }

  /* ---------------- the footer ---------------- */
  .foot {
    margin-top: auto;
    padding: 0.75rem 1rem 1.25rem;
    text-align: center;
    font-family: var(--mono);
    font-size: 12px;
    color: var(--ink-3);
    flex: none;
  }

  .foot-link {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  .foot-link:hover {
    color: var(--ink);
  }

  /* ---------------- animations ---------------- */
  @keyframes fadeSlideUp {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  @keyframes pulse {
    0%,
    100% {
      opacity: 0.35;
    }
    50% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .mini-card,
    .cards,
    .bubble {
      animation: none;
    }

    .dot,
    .spinner {
      animation-duration: 0s;
    }
  }
</style>
