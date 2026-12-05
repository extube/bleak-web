<script lang="ts">
  /**
   * ChatEmptyState (DESIGN §13.6a/c, Concept §13.6 items 1+3): the
   * brand-new-session overlay in the state-C transcript region — the
   * BleakMascot pixel figure (56px, idle, aria-hidden decorative) + the
   * one-line caption, and — gated on "no persisted messages at all" (the
   * caller passes `onboarding` = empty active history + the
   * notext.onboarded.<agentId> flag absent) — the local onboarding block:
   * an agent-voice greeting (styled like an agent turn — the 20px
   * gradient-logo avatar with the purple ring; NOT persisted, NOT sent to
   * the API, NOT part of the transcript's data) + the three
   * suggested-question chips (real <button>s; clicking one sends its text
   * as the user's own message through the normal flow).
   *
   * Purely presentational (§13.6 intro): the wrapper is absolutely
   * positioned over the transcript area (`inset: 0`,
   * `pointer-events: none`) and never shifts or reflows any other element;
   * only the chips re-enable pointer events. The greeting is rendered
   * inline (NOT via MessageTurn — the transcript-honesty sweep pins that
   * component to the transcript renderer).
   */
  import { locale, translate } from '#lib/i18n/locale';
  import BleakMascot from '#lib/components/BleakMascot.svelte';
  import GradientLogo from '#lib/components/notext/kit/GradientLogo.svelte';

  interface Props {
    agentName: string;
    /** §13.6c gate (the caller's empty-history + onboarded-flag check). */
    onboarding?: boolean;
    onchip: (question: string) => void;
  }

  let { agentName, onboarding = false, onchip }: Props = $props();

  const caption = $derived(translate($locale, 'nt.chat.empty.caption'));
  const greeting = $derived(
    translate($locale, 'nt.chat.onboard.greeting', { name: agentName })
  );
  const questions = $derived([
    translate($locale, 'nt.chat.onboard.chip.1'),
    translate($locale, 'nt.chat.onboard.chip.2'),
    translate($locale, 'nt.chat.onboard.chip.3')
  ]);
</script>

<div class="empty-overlay">
  <div class="empty-inner">
    <BleakMascot size={56} idle />
    <p class="empty-caption">{caption}</p>
    {#if onboarding}
      <div class="onboard-greeting">
        <span class="avatar">
          <GradientLogo size={20} />
        </span>
        <p class="text">{greeting}</p>
      </div>
      <div class="onboard-chips">
        {#each questions as question, qi (qi)}
          <button type="button" class="onboard-chip" onclick={() => onchip(question)}>
            {question}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>

<style>
  /* §13.6a: the centered overlay — absolutely positioned inside the
   * transcript's relative wrapper; pointer-events none (only the chips
   * re-enable); the layout beneath stays pixel-identical with and
   * without it (including the mobile dock clearance — the overlay sits
   * above the composer region anyway). */
  .empty-overlay {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  .empty-inner {
    display: grid;
    justify-items: center;
    gap: var(--nt-space-3);
    padding: var(--nt-space-6);
    max-width: 480px;
  }
  .empty-caption {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    text-align: center;
  }
  /* §13.6c: the greeting — the MessageTurn agent styling (the 20px
   * gradient-logo avatar with the purple ring + text, transparent
   * background), rendered inline (presentational, not transcript data). */
  .onboard-greeting {
    display: flex;
    align-items: flex-start;
    gap: var(--nt-space-2);
    min-width: 0;
    text-align: left;
  }
  .onboard-greeting .avatar {
    flex: none;
    margin-top: 2px;
    display: inline-flex;
    border-radius: 50%;
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-purple) 55%, transparent);
  }
  .onboard-greeting .text {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    line-height: 1.5;
    color: var(--text-primary);
  }
  /* §13.6c: the suggested-question chips — pill 32px, tokens only; the
   * row re-enables pointer events (the overlay wrapper is none). */
  .onboard-chips {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--nt-space-2);
    pointer-events: auto;
  }
  .onboard-chip {
    display: inline-flex;
    align-items: center;
    height: 32px;
    padding: 0 14px;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: 999px;
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    cursor: pointer;
  }
  .onboard-chip:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .onboard-chip:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
