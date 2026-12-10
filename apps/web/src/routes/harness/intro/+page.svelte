<script lang="ts">
  /**
   * /harness/intro (DESIGN §22.6–§22.7, Concept §21.6–§21.7): the first-run
   * training inside the harness shell. The layout boot redirects every
   * harness entry here while the per-user `notext.introSeen.<userId>` flag
   * is absent (lib/notext/introSeen.ts — the ONLY writer of the flag;
   * this page's skip button and the finale's "Start chatting" are the two
   * exit paths that set it). The sidebar/header chrome stays (the layout
   * renders it) and this page fills the `.pane` (the pane keeps being the
   * scroll container — the Agents/Settings pattern; no page-level scroll
   * surprises, pass-5 rules).
   *
   * THREE INTERACTIVE steps, each a real interaction (not a slide):
   *   1. interest chips → a live "agent brief" preview assembles;
   *   2. an A2A match demo — three hardcoded sample cards one at a time
   *      ("Interesting"/"Next"), the result line + the stacked picks;
   *   3. question chips (verbatim from the 48-question module) "typed"
   *      into a mock composer (30 ms/char hand-rolled typewriter) with a
   *      mock reply bubble — NOTHING is sent, ZERO API calls.
   * A 3px progress bar (role="progressbar") shows step/3 above the card;
   * the ghost SKIP button sits top-right, FIRST in tab order, visible from
   * step 1. The finale is a hand-rolled CSS confetti (24 particles) +
   * fireworks (three radial bursts) celebration — the slide-v2 precedent,
   * ZERO new dependencies — with the centered "Start chatting" → /harness.
   *
   * A11y (§21.8): chips are real `<button aria-pressed>`; on every step
   * change the step's `<h2>` receives focus (`tabindex="-1"`);
   * prefers-reduced-motion collapses the progress-bar transition, the
   * typewriter (instant fill), the step fades and the celebration
   * particles (the base.css catch-all + the explicit check below); Esc
   * does nothing — the skip button is the dedicated escape hatch.
   */
  import { onDestroy, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import { markIntroSeen } from '#lib/notext/introSeen';
  import { QUESTIONS_EN, QUESTIONS_RU } from '#lib/notext/questions';
  import agentIcon from '#lib/assets/agent.png';

  /** The three steps; `3` is the finale (the progress bar stays full). */
  const TOTAL_STEPS = 3;
  let step = $state(0);

  const t = (key: MessageKey, params?: Record<string, string>): string =>
    translate($locale, key, params);

  // --- step 1: interest chips → the live agent brief -------------------------

  /** The 6-chip picker (DESIGN §22.7.1): short i18n labels
   * nt.intro.step1.chip.* — startup / marketing / investments / design /
   * hiring / international markets. */
  const CHIP_IDS = ['startup', 'marketing', 'investments', 'design', 'hiring', 'markets'] as const;
  type ChipId = (typeof CHIP_IDS)[number];

  let picked = $state<ChipId[]>([]);

  function chipLabel(id: ChipId): string {
    return t(`nt.intro.step1.chip.${id}` as MessageKey);
  }

  /** Toggle a chip: accent fill + check mark AND the brief strip assembles
   * below (the user SEES the brief their agent will work from). */
  function toggleChip(id: ChipId): void {
    picked = picked.includes(id) ? picked.filter((c) => c !== id) : [...picked, id];
  }

  // --- step 2: the A2A match demo --------------------------------------------

  /** The three sample cards are HARDCODED copy (nt.intro.step2.card.* × 3,
   * "name — tag" in one string) — no API, no real agents. */
  const CARD_COUNT = 3;
  let matchIndex = $state(0); // 0..2 = the card being shown; 3 = all decided
  let interesting = $state<boolean[]>([false, false, false]);

  function cardCopy(index: number): string {
    return t(`nt.intro.step2.card.${index + 1}` as MessageKey);
  }
  /** The combined "name — tag" key splits for the two-line card render. */
  function cardName(index: number): string {
    return cardCopy(index).split(' — ')[0] ?? '';
  }
  function cardTag(index: number): string {
    return cardCopy(index).split(' — ')[1] ?? '';
  }

  function decideCard(want: boolean): void {
    if (matchIndex >= CARD_COUNT) return;
    interesting = interesting.map((v, i) => (i === matchIndex ? want : v));
    matchIndex += 1;
  }

  // --- step 3: the typewriter mock composer ----------------------------------

  /** The 4 question chips come VERBATIM from the parity-exempt 48-question
   * module (§22.7: items 1, 2, 10, 28 — zero-based 0, 1, 9, 27) — no new
   * i18n keys, locale-aware. */
  const QUESTION_INDEXES = [0, 1, 9, 27] as const;
  const TYPE_INTERVAL_MS = 30;

  const questions = $derived($locale === 'ru' ? QUESTIONS_RU : QUESTIONS_EN);
  const questionChips = $derived(QUESTION_INDEXES.map((i) => questions[i] ?? ''));

  let chosenQuestion = $state<string | null>(null);
  let typed = $state('');
  let replied = $state(false);
  let typeTimer: ReturnType<typeof setInterval> | null = null;

  function stopTypewriter(): void {
    if (typeTimer !== null) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
  }

  function prefersReducedMotion(): boolean {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /** Tapping a question chip "types" it into the mock composer (30 ms per
   * char, hand-rolled) and the mock agent bubble answers when the fill
   * completes. NOTHING is sent — the composer is a div, the reply is a
   * styled bubble; zero API calls. Reduced motion fills instantly. */
  function chooseQuestion(question: string): void {
    stopTypewriter();
    chosenQuestion = question;
    replied = false;
    if (prefersReducedMotion()) {
      typed = question;
      replied = true;
      return;
    }
    typed = '';
    let shown = 0;
    typeTimer = setInterval(() => {
      shown += 1;
      typed = question.slice(0, shown);
      if (shown >= question.length) {
        stopTypewriter();
        replied = true;
      }
    }, TYPE_INTERVAL_MS);
  }

  onDestroy(stopTypewriter);

  // --- navigation: skip / advance / finish -----------------------------------

  /** The dedicated escape hatch (§21.7.4): available from the very
   * beginning, FIRST in tab order; writes the flag → /harness. */
  function skip(): void {
    const id = get(session)?.user.id ?? null;
    if (id !== null) markIntroSeen(id);
    void goto(resolve('/harness'));
  }

  /** The finale's exit (§21.7.3): writes the flag → /harness. */
  function finish(): void {
    const id = get(session)?.user.id ?? null;
    if (id !== null) markIntroSeen(id);
    void goto(resolve('/harness'));
  }

  /** The step's `<h2>` receives focus on every step change (§21.8 — the
   * keyboard user hears the new step). The initial render does NOT steal
   * focus — the skip button stays the first tab stop on arrival. */
  let headingEl: HTMLHeadingElement | null = $state(null);

  async function advance(): Promise<void> {
    if (step < TOTAL_STEPS) step += 1;
    await tick();
    headingEl?.focus();
  }

  function nextFromStep1(): void {
    // §22.7.1: tapping Next with 0 picks is disabled (aria-disabled) —
    // the hint line is the affordance; the guard keeps it a no-op.
    if (picked.length === 0) return;
    void advance();
  }

  const progressLabel = $derived(
    t('nt.intro.progress.label', { step: String(step + 1), total: String(TOTAL_STEPS) })
  );
  const progressPct = $derived(Math.min(step + 1, TOTAL_STEPS) * (100 / TOTAL_STEPS));
</script>

<div class="page">
  {#if step < TOTAL_STEPS}
    <header class="top">
      <!-- §22.7: the 3px loading-bar progress indicator above the card —
           the filled segment = step/3, animated width 300ms ease. -->
      <div
        class="progress"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={TOTAL_STEPS}
        aria-valuenow={step + 1}
        aria-label={progressLabel}
      >
        <div class="progress-fill" style:width={`${progressPct}%`}></div>
      </div>
      <!-- FIRST tab stop of the page (it precedes the card in DOM) — the
           escape hatch is always reachable, from step 1 on. -->
      <button type="button" class="skip" onclick={skip}>{t('nt.intro.skip')}</button>
    </header>

    {#key step}
      <section class="card">
        {#if step === 0}
          <h2 tabindex="-1" bind:this={headingEl}>{t('nt.intro.step1.title')}</h2>
          <p class="hint">{t('nt.intro.step1.hint')}</p>
          <div class="chips" role="group" aria-label={t('nt.intro.step1.title')}>
            {#each CHIP_IDS as id (id)}
              <button
                type="button"
                class="chip"
                aria-pressed={picked.includes(id)}
                onclick={() => toggleChip(id)}
              >
                <span class="check" aria-hidden="true">{picked.includes(id) ? '✓' : ''}</span>
                {chipLabel(id)}
              </button>
            {/each}
          </div>
          <div class="brief">
            <h3 class="brief-title">{t('nt.intro.step1.brief')}</h3>
            {#if picked.length === 0}
              <p class="brief-empty" aria-hidden="true">—</p>
            {:else}
              <ul class="brief-list">
                {#each picked as id (id)}
                  <li>{chipLabel(id)}</li>
                {/each}
              </ul>
            {/if}
          </div>
          <div class="actions">
            <button
              type="button"
              class="next"
              aria-disabled={picked.length === 0}
              onclick={nextFromStep1}
            >
              {t('nt.intro.step2.skip')}
            </button>
          </div>
        {:else if step === 1}
          <h2 tabindex="-1" bind:this={headingEl}>{t('nt.intro.step2.title')}</h2>
          <p class="hint">{t('nt.intro.step2.hint')}</p>
          {#if matchIndex < CARD_COUNT}
            <div class="match-card">
              <img src={agentIcon} alt="" width="32" height="32" />
              <p class="match-name">{cardName(matchIndex)}</p>
              <p class="match-tag">{cardTag(matchIndex)}</p>
            </div>
            <div class="match-actions">
              <button type="button" class="chip match-pick" onclick={() => decideCard(true)}>
                <span class="check" aria-hidden="true">✓</span>
                {t('nt.intro.step2.interesting')}
              </button>
              <button type="button" class="chip" onclick={() => decideCard(false)}>
                {t('nt.intro.step2.skip')}
              </button>
            </div>
          {:else}
            <p class="match-result">{t('nt.intro.step2.result')}</p>
            <ul class="match-stack">
              {#each Array.from({ length: CARD_COUNT }, (_, i) => i) as i (i)}
                <li class:interesting={interesting[i]}>
                  <span class="stack-mark" aria-hidden="true">
                    <img src={agentIcon} alt="" width="20" height="20" />
                  </span>
                  <span class="stack-copy">{cardCopy(i)}</span>
                </li>
              {/each}
            </ul>
            <div class="actions">
              <button type="button" class="next" onclick={advance}>
                {t('nt.intro.step2.skip')}
              </button>
            </div>
          {/if}
        {:else}
          <h2 tabindex="-1" bind:this={headingEl}>{t('nt.intro.step3.title')}</h2>
          <p class="hint">{t('nt.intro.step3.hint')}</p>
          <div class="chips" role="group" aria-label={t('nt.intro.step3.title')}>
            {#each questionChips as question, i (i)}
              <button
                type="button"
                class="chip"
                aria-pressed={chosenQuestion === question}
                onclick={() => chooseQuestion(question)}
              >
                {question}
              </button>
            {/each}
          </div>
          <!-- The mock composer: a disabled-look div, aria-hidden — the
               typewriter fill is decorative (the full question is
               announced via the chip's name). NOTHING is sent. -->
          <div class="composer" aria-hidden="true">
            <span class="composer-text">{typed}</span>
          </div>
          {#if replied}
            <!-- The mock agent bubble — a styled div, no send, no API. -->
            <div class="reply" aria-hidden="true">{t('nt.intro.step3.reply')}</div>
          {/if}
          <div class="actions">
            <button type="button" class="next" onclick={advance}>
              {t('nt.intro.step2.skip')}
            </button>
          </div>
        {/if}
      </section>
    {/key}
  {:else}
    <!-- §22.7 finale: the card is replaced by a full-pane celebration —
         hand-rolled CSS confetti (24 particles) + fireworks (three radial
         bursts), bounded to one run (~2.5s), palette tokens only; ZERO new
         dependencies. Reduced motion collapses every particle animation to
         the static end state (the base.css catch-all) — title + button
         remain. -->
    <section class="celebration">
      <div class="fireworks" aria-hidden="true">
        <span class="burst b1"></span>
        <span class="burst b2"></span>
        <span class="burst b3"></span>
      </div>
      <div class="confetti" aria-hidden="true">
        {#each Array.from({ length: 24 }, (_, i) => i) as i (i)}
          <span class="flake"></span>
        {/each}
      </div>
      <div class="celebrate-inner">
        <h2 tabindex="-1" bind:this={headingEl}>{t('nt.intro.finale.title')}</h2>
        <button type="button" class="next start" onclick={finish}>
          {t('nt.intro.finale.button')}
        </button>
      </div>
    </section>
  {/if}
</div>

<style>
  /* The intro fills the pane's scroll region (the Agents/Settings pattern
   * — the pane is the scroll container, the page adds no second scroll):
   * a centered column, max-width 480px, --nt-space-6 vertical padding,
   * harness tokens only (§22.7 shell & layout). */
  .page {
    position: relative;
    min-height: 100%;
    box-sizing: border-box;
    max-width: 480px;
    margin: 0 auto;
    padding: var(--nt-space-6) var(--nt-space-4);
  }
  .top {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    margin-bottom: var(--nt-space-5);
  }
  /* §22.7: the 3px accent bar across the pane top — the filled segment =
   * step/3, animated width 300ms ease; the track is --border-default. */
  .progress {
    flex: 1;
    height: 3px;
    border-radius: 2px;
    background: var(--border-default);
    overflow: hidden;
  }
  .progress-fill {
    height: 100%;
    border-radius: 2px;
    background: var(--accent-blue);
    transition: width 300ms ease;
  }
  /* §22.7: the ghost SKIP button pinned top-right of the pane (above the
   * card), visible from step 1, FIRST in tab order. */
  .skip {
    flex: none;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-3);
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    cursor: pointer;
  }
  .skip:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .skip:focus-visible,
  .chip:focus-visible,
  .next:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* One card per step: one heading, one hint line, one interactive cluster
   * (§22.7 minimalist). The keyed block re-mounts per step — the fade
   * replays (the step transition), collapsed to instant by the base.css
   * reduced-motion catch-all. */
  .card {
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
    padding: var(--nt-space-5);
    display: grid;
    gap: var(--nt-space-4);
    animation: nt-intro-card-in 300ms ease both;
  }
  @keyframes nt-intro-card-in {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .card h2 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 18px;
    line-height: 1.4;
    color: var(--text-primary);
  }
  .card h2:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
  }
  .hint {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--nt-space-2);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-3);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    cursor: pointer;
  }
  .chip:hover {
    border-color: var(--text-tertiary);
  }
  /* Toggled: accent fill + check mark (§22.7.1). */
  .chip[aria-pressed='true'] {
    background: var(--accent-blue);
    border-color: var(--accent-blue);
    color: var(--nt-on-accent);
  }
  .check {
    display: inline-block;
    min-width: 12px;
    font-size: 12px;
    line-height: 1;
  }
  /* The live agent-brief preview strip (§22.7.1) — small mono list. */
  .brief {
    background: var(--bg-canvas);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-card);
    padding: var(--nt-space-3);
  }
  .brief-title {
    margin: 0 0 var(--nt-space-2);
    font-family: var(--nt-font-mono);
    font-size: 12px;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--text-secondary);
  }
  .brief-empty {
    margin: 0;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-tertiary);
  }
  .brief-list {
    margin: 0;
    padding: 0;
    list-style: none;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-primary);
    display: grid;
    gap: 4px;
  }
  /* §22.7.2: the sample match card — a small --bg-surface card with the
   * pixel-agent mark. */
  .match-card {
    display: grid;
    justify-items: center;
    gap: var(--nt-space-2);
    padding: var(--nt-space-4);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
    text-align: center;
  }
  .match-name {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .match-tag {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .match-actions {
    display: flex;
    justify-content: center;
    gap: var(--nt-space-2);
  }
  /* The "Interesting" choice reads as the accent-outlined action. */
  .match-pick {
    border-color: var(--accent-blue);
    color: var(--accent-blue);
    background: transparent;
  }
  .match-pick:hover {
    background: var(--accent-blue);
    border-color: var(--accent-blue);
    color: var(--nt-on-accent);
  }
  .match-result {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    line-height: 1.6;
  }
  /* The picked cards stay stacked — the "interesting" ones accent-edged. */
  .match-stack {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--nt-space-2);
  }
  .match-stack li {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-canvas);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-card);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .match-stack li.interesting {
    border-color: var(--accent-purple);
    color: var(--text-primary);
  }
  .stack-mark {
    display: inline-flex;
    flex: none;
  }
  .stack-copy {
    overflow-wrap: anywhere;
  }
  /* §22.7.3: the disabled-look mock composer (a div — nothing is sent). */
  .composer {
    min-height: var(--nt-control-h);
    display: flex;
    align-items: center;
    padding: 0 var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    opacity: 0.9;
  }
  .composer-text {
    overflow-wrap: anywhere;
  }
  /* The mock agent bubble (agent turns are purple-accented, §2.1). */
  .reply {
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--accent-purple);
    border-radius: var(--nt-radius-panel);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
  }
  .actions {
    display: flex;
    justify-content: flex-end;
  }
  /* The default button of the §2.4 hierarchy. */
  .next {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    cursor: pointer;
  }
  .next:hover {
    background: var(--bg-overlay);
    border-color: var(--text-tertiary);
  }
  /* §22.7.1: Next with 0 picks — aria-disabled + the hint line as the
   * affordance (the click guard keeps it a no-op). */
  .next[aria-disabled='true'] {
    opacity: 0.5;
    cursor: default;
    background: var(--bg-canvas);
    border-color: var(--border-default);
  }
  /* --- the finale (§22.7): full-pane celebration layer ------------------- */
  .celebration {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: grid;
    place-items: center;
    background: var(--bg-canvas);
    overflow: hidden;
    border-radius: var(--nt-radius-card);
    animation: nt-intro-card-in 300ms ease both;
  }
  .celebrate-inner {
    position: relative;
    z-index: 2;
    display: grid;
    justify-items: center;
    gap: var(--nt-space-5);
    text-align: center;
    padding: var(--nt-space-6);
  }
  .celebrate-inner h2 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 24px;
    color: var(--text-primary);
  }
  .celebrate-inner .start {
    min-width: 200px;
    min-height: var(--nt-control-h-touch);
  }
  /* Hand-rolled CSS confetti: 24 absolutely-positioned rect particles,
   * keyframe fall/rotate, per-particle nth-child delays and durations —
   * the slide-v2 precedent, palette tokens only (the five Deepa hues +
   * accent blue/purple). Bounded: one run, ≤ ~2.5 s. */
  .confetti {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }
  .flake {
    position: absolute;
    top: -14px;
    width: 8px;
    height: 12px;
    border-radius: 1px;
    opacity: 0;
    animation: nt-intro-fall var(--fdur, 1800ms) ease-in var(--fdelay, 0ms) 1 forwards;
  }
  .flake:nth-child(7n + 1) {
    background: var(--color-deepa-1);
  }
  .flake:nth-child(7n + 2) {
    background: var(--color-deepa-2);
  }
  .flake:nth-child(7n + 3) {
    background: var(--color-deepa-3);
  }
  .flake:nth-child(7n + 4) {
    background: var(--color-deepa-4);
  }
  .flake:nth-child(7n + 5) {
    background: var(--color-deepa-5);
  }
  .flake:nth-child(7n + 6) {
    background: var(--accent-blue);
  }
  .flake:nth-child(7n) {
    background: var(--accent-purple);
  }
  .flake:nth-child(4n + 1) {
    left: 6%;
    --fx: 26px;
  }
  .flake:nth-child(4n + 2) {
    left: 32%;
    --fx: -34px;
  }
  .flake:nth-child(4n + 3) {
    left: 58%;
    --fx: 22px;
  }
  .flake:nth-child(4n) {
    left: 84%;
    --fx: -28px;
  }
  .flake:nth-child(3n + 1) {
    --fdur: 1500ms;
    --fdelay: 0ms;
  }
  .flake:nth-child(3n + 2) {
    --fdur: 1900ms;
    --fdelay: 300ms;
  }
  .flake:nth-child(3n) {
    --fdur: 2300ms;
    --fdelay: 600ms;
  }
  .flake:nth-child(6n + 5) {
    --fdelay: 450ms;
  }
  @keyframes nt-intro-fall {
    0% {
      transform: translate(0, 0) rotate(0deg);
      opacity: 1;
    }
    85% {
      opacity: 1;
    }
    100% {
      transform: translate(var(--fx, 0px), 860px) rotate(540deg);
      opacity: 0;
    }
  }
  /* Fireworks: three radial bursts, keyframe scale/fade at staggered
   * delays (≤ 0.8 s + 0.9 s — bounded, one run). */
  .fireworks {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .burst {
    position: absolute;
    width: 180px;
    height: 180px;
    border-radius: 50%;
    opacity: 0;
    background: radial-gradient(circle, var(--accent-blue) 0%, transparent 65%);
    animation: nt-intro-burst 900ms ease-out var(--bdelay, 0ms) 1 forwards;
  }
  .burst.b1 {
    left: 18%;
    top: 16%;
  }
  .burst.b2 {
    left: 56%;
    top: 28%;
    background: radial-gradient(circle, var(--accent-purple) 0%, transparent 65%);
    --bdelay: 400ms;
  }
  .burst.b3 {
    left: 36%;
    top: 54%;
    background: radial-gradient(circle, var(--success-text) 0%, transparent 65%);
    --bdelay: 800ms;
  }
  @keyframes nt-intro-burst {
    0% {
      transform: scale(0.2);
      opacity: 0;
    }
    35% {
      opacity: 0.9;
    }
    100% {
      transform: scale(1.15);
      opacity: 0;
    }
  }
</style>
