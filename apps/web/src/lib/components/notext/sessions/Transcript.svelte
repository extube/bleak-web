<script lang="ts">
  /**
   * Transcript (DESIGN §10, §4.3): the active session's history —
   * `role="log"` `aria-live="polite"` (new turns announced once), scroll
   * pinned to the bottom on open and on new turns. User/agent turns render
   * through MessageTurn; tool-call rows through ToolCallRow (collapsed by
   * default). Timestamps have no per-turn source in the API — the turns
   * carry no visible time (the pane stays quiet).
   *
   * §26.1 (pass 12): `pending` renders the streaming turn AFTER the
   * transcript's turns (inside the scroller, keyed 'pending-agent') — the
   * pending streaming bubble: the plain streamed text (MessageTurn
   * streaming — identical geometry to the final row) plus the
   * ThinkingIndicator while a phase is named or nothing streamed yet.
   * `done` replaces it with the REAL row through the normal reload.
   */
  import { tick } from 'svelte';
  import type { TranscriptTurn } from '#lib/notext/toolcalls';
  import { locale, translate } from '#lib/i18n/locale';
  import MessageTurn from './MessageTurn.svelte';
  import ToolCallRow from './ToolCallRow.svelte';
  import ThinkingIndicator from './ThinkingIndicator.svelte';

  interface Props {
    turns: TranscriptTurn[];
    /** Loading state → three ghost turns (≤ one frame of emptiness). */
    loading?: boolean;
    /** §14.4.2: the active session's emptiness is KNOWN (just-created or
     * fetched-empty) — the skeleton renders ONLY for unknown emptiness;
     * whenever the emptiness is known (or turns exist) the turn list
     * renders during loading, so the skeleton never covers the empty
     * thread or the pending first bubble (§15 — no in-thread greeting). */
    knownEmpty?: boolean;
    /** §26.1: the pending streaming bubble (null = not streaming). */
    pending?: { text: string | null; label: string | null } | null;
  }

  let { turns, loading = false, knownEmpty = false, pending = null }: Props = $props();

  let scroller: HTMLDivElement | null = $state(null);
  const ariaLabel = $derived(translate($locale, 'nt.chat.log.aria'));

  // pinned to the bottom: on mount, on turn changes, after expansion —
  // and on every streamed delta (the text grows; the last line stays visible)
  $effect(() => {
    void turns.length;
    void pending?.text?.length;
    void tick().then(() => {
      if (scroller !== null) scroller.scrollTop = scroller.scrollHeight;
    });
  });
</script>

<div class="transcript" role="log" aria-live="polite" aria-label={ariaLabel}>
  <div class="scroller" bind:this={scroller}>
    {#if loading && turns.length === 0 && !knownEmpty}
      <div class="skeleton" aria-hidden="true">
        <span class="ghost user"></span>
        <span class="ghost agent"></span>
        <span class="ghost user short"></span>
      </div>
    {:else}
      {#each turns as turn (turn.id)}
        {#if turn.kind === 'user'}
          <div class="turn">
            <MessageTurn kind="user" content={turn.content} />
          </div>
        {:else if turn.kind === 'agent'}
          <div class="turn">
            <MessageTurn kind="agent" content={turn.content} />
          </div>
        {:else if turn.kind === 'tool'}
          <div class="turn rows">
            {#each turn.calls as call (call.id)}
              <ToolCallRow summary={call.summary} args={call.arguments} results={call.results} />
            {/each}
          </div>
        {:else}
          <div class="turn rows">
            <ToolCallRow summary="" fallbackRaw={turn.raw} />
          </div>
        {/if}
      {/each}
      {#if pending !== null}
        <!-- §26.1: the pending streaming bubble — the plain streamed text
         * (identical geometry to the final row; the swap never shifts
         * layout) plus the tool-naming indicator while it is on. -->
        <div class="turn pending-turn">
          {#if pending.text !== null}
            <MessageTurn kind="agent" content={pending.text} streaming />
          {/if}
          {#if pending.text === null || pending.label !== null}
            <div class="pending-indicator">
              <ThinkingIndicator label={pending.label ?? ''} />
            </div>
          {/if}
        </div>
      {/if}
    {/if}
  </div>
</div>

<style>
  .transcript {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    min-width: 0;
    /* §14.4.2: the transcript paints ABOVE the empty-state backdrop
     * (which sits at z-index 0 under it) — every turn is never covered. */
    position: relative;
    z-index: 1;
  }
  .scroller {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: var(--nt-space-3);
    padding: var(--nt-space-4);
    scroll-behavior: smooth;
    /* The transcript's edge gestures stay inside the messages area — no
     * scroll chaining into the harness pane (the second-scroll bug's
     * other door: at the transcript's top/bottom edge the chain moved
     * the whole main block). */
    overscroll-behavior: contain;
  }
  @media (prefers-reduced-motion: reduce) {
    .scroller {
      scroll-behavior: auto;
    }
  }
  .turn {
    min-width: 0;
  }
  .turn.rows {
    display: grid;
    gap: var(--nt-space-1);
  }
  /* §26.1: the pending streaming turn stacks the streamed text and the
   * tool-naming indicator vertically, left-aligned like the agent turns. */
  .pending-turn {
    display: grid;
    gap: var(--nt-space-1);
  }
  .skeleton {
    display: grid;
    gap: var(--nt-space-3);
  }
  .ghost {
    display: block;
    height: 20px;
    border-radius: var(--nt-radius-panel);
    background: color-mix(in srgb, var(--text-primary) 6%, transparent);
  }
  .ghost.user {
    margin-left: auto;
    width: 45%;
  }
  .ghost.agent {
    width: 70%;
  }
  .ghost.short {
    width: 30%;
  }
</style>
