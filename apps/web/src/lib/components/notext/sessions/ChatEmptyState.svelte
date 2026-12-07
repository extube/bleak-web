<script lang="ts">
  /**
   * ChatEmptyState (DESIGN §21.1, superseding §20.3's z-order; Concept
   * §20): the empty-state BACKDROP in the state-C transcript
   * region — the BleakMascot pixel figure (96px, idle, aria-hidden
   * decorative) + the caption with the RANDOM QUESTION as its single
   * interactive element, rendered BEFORE the transcript but ABOVE it
   * in the stacking (z-index 2 over the transcript's relative
   * z-index 1, §21.1 — the pass-6 z-index 0 was the CLICK BUG's root
   * cause: the transparent-but-positioned transcript captured every
   * real hit-tested click before the pointer-events:auto button could
   * be considered) and visible only while the active session is
   * known-empty (the caller's `knownEmpty` gate). The overlay is
   * unmounted the moment any turn exists (the page's emptyStateVisible:
   * turns.length === 0 && pendingUser === null), so the raised z-index
   * can never cover a turn; `isolation: isolate` on the page's
   * .transcript-area keeps the raised z-index inside the transcript
   * region.
   *
   * The random mechanism (pinned, §20.3): the question is picked ONCE at
   * component INIT (`randomQuestion($locale)`) — each MOUNT is a fresh
   * random pick; it is NOT cached per user or session and NOT re-rolled
   * on unrelated reactive updates while the backdrop stays mounted. An
   * effect re-picks when $locale changes while mounted. The page keys
   * the backdrop instance on the active session ({#key activeChatId ??
   * 'none'}) so every empty-state appearance remounts and re-rolls.
   * The optional `question` prop is a TEST override; production callers
   * omit it.
   *
   * The caption text itself stays purely presentational — the ONLY
   * interactive element is the inline question <button> (re-enabled
   * pointer-events, §20.4 pattern): clicking it (and ONLY it) fires
   * `onask` with the question VERBATIM (it carries its own trailing ?
   * per §21.3; the template supplies NO extra ?) — the page wires that
   * into its normal send() flow. Everything else in the overlay stays
   * click-through (pointer-events: none on the wrapper).
   */
  import BleakMascot from '#lib/components/BleakMascot.svelte';
  import { randomQuestion } from '#lib/notext/questions';
  import { locale } from '#lib/i18n/locale';

  interface Props {
    /** The §21.2 intro part — everything through the opening quote plus
     * the U+2060 word-joiner glue (…To start, ask: "⁠ / …спроси: "⁠ —
     * the quote + first word are one unbreakable unit) from
     * emptyStateCaptionParts. */
    intro: string;
    /** The closing quote — the questions carry their own trailing ?
     * (§21.3), no `?` belongs to either part. */
    outro: string;
    /** Clicking the question (and ONLY it) sends it as the first
     * message through the page's normal send flow (§20.3). */
    onask: (question: string) => void;
    /** TEST override of the random pick; production callers omit it. */
    question?: string;
  }

  let { intro, outro, onask, question: questionOverride }: Props = $props();

  // ONE random pick per mount (the §20.3 pinned mechanism): the
  // override and the locale are deliberately captured at INIT only.
  // svelte-ignore state_referenced_locally
  let question = $state(questionOverride ?? randomQuestion($locale));
  let pickedLocale = $locale;

  // re-pick ONLY when the locale changes while mounted (never on
  // unrelated reactive updates; the override skips randomization)
  $effect(() => {
    const current = $locale;
    if (questionOverride !== undefined || current === pickedLocale) return;
    pickedLocale = current;
    question = randomQuestion(current);
  });
</script>

<div class="empty-overlay">
  <div class="empty-inner">
    <BleakMascot size={96} idle />
    <!-- The click sends the question VERBATIM — it already ends with ?
     * (§21.3: the questions carry their own trailing ?; the template
     * must NOT double it, §21.2a). -->
    <p class="empty-caption">{intro}<button
        type="button"
        class="empty-question"
        onclick={() => onask(question)}>{question}</button>{outro}</p>
  </div>
</div>

<style>
  /* §21.1: the centered backdrop — absolutely positioned inside the
   * transcript's relative wrapper, pointer-events none, z-index 2 (ABOVE
   * the transcript's relative z-index 1 — the pass-6 z-index 0 lost the
   * hit test to the transparent-but-positioned transcript pane, so the
   * question button was never clickable on device; the overlay mounts
   * ONLY while the thread is known-empty, has no background and is
   * pointer-events-none everywhere but the button — the raise changes no
   * visuals and cannot cover a turn); the page's .transcript-area
   * carries `isolation: isolate` so the raised z-index can never escape
   * the transcript region; the layout beneath stays pixel-identical with
   * and without it. */
  .empty-overlay {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  /* §17.4: the caption is one flowing paragraph — the gap to the bigger
   * mascot keeps --nt-space-4 (16px), max-width 480px unchanged. */
  .empty-inner {
    display: grid;
    justify-items: center;
    gap: var(--nt-space-4);
    padding: var(--nt-space-6);
    max-width: 480px;
  }
  /* §17.4 typography (carried over): body-small 14px / weight 400 /
   * line-height 1.6 / --text-secondary, centered; pre-line kept but
   * inert — the §20.3 constants carry no \n. */
  .empty-caption {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--text-secondary);
    text-align: center;
    white-space: pre-line;
  }
  /* §20.3: the question button — the ONLY interactive element in the
   * decorative overlay (pointer-events re-enabled on the control ONLY,
   * never on its container, the §20.4 pattern): a real <button>, INLINE
   * inside the flowing text, inheriting the caption metrics (font:
   * inherit — no layout impact), ACCENT TOKEN ONLY (var(--accent-blue)),
   * NEVER underlined in any state (text-decoration: none), cursor
   * pointer, and the §7 focus ring on :focus-visible. */
  .empty-question {
    pointer-events: auto;
    display: inline;
    background: none;
    border: none;
    padding: 0;
    margin: 0;
    font: inherit;
    color: var(--accent-blue);
    text-decoration: none;
    cursor: pointer;
  }
  .empty-question:focus-visible {
    outline: 2px solid var(--accent-blue);
    box-shadow: var(--nt-focus-ring);
  }
</style>
