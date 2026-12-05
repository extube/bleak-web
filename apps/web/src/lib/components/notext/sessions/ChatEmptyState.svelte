<script lang="ts">
  /**
   * ChatEmptyState (DESIGN §14.4.2, superseding §13.6a; caption per
   * §15.1–15.2): the empty-state BACKDROP in the state-C transcript
   * region — the BleakMascot pixel figure (56px, idle, aria-hidden
   * decorative) + the multi-line caption, rendered BEFORE/UNDER the
   * transcript (z-index 0 under the transcript's relative z-index 1 —
   * every turn paints above it) and visible only while the active
   * session is known-empty (the caller's `knownEmpty` gate).
   *
   * Purely presentational: the wrapper is absolutely positioned
   * (`inset: 0`, `pointer-events: none`) and never shifts or reflows any
   * other element. §15 (owner follow-up, 2026-12-05): the caption is the
   * ONLY guidance surface — the pass-2 in-thread greeting is retired,
   * and the caption copy comes from lib/notext/emptyStateCopy.ts via the
   * required `caption` prop (the page interpolates the agent name; this
   * component carries no interactive content and reads no i18n table).
   */
  import BleakMascot from '#lib/components/BleakMascot.svelte';

  interface Props {
    /** The §15.2 caption copy, computed by the page via
     * emptyStateCaption(agentName, $locale) — real readable text (not
     * aria-hidden), rendered with pre-line line breaks. */
    caption: string;
  }

  let { caption }: Props = $props();
</script>

<div class="empty-overlay">
  <div class="empty-inner">
    <BleakMascot size={56} idle />
    <p class="empty-caption">{caption}</p>
  </div>
</div>

<style>
  /* §14.4.2: the centered backdrop — absolutely positioned inside the
   * transcript's relative wrapper, pointer-events none, z-index 0 (UNDER
   * the transcript's relative z-index 1 — every turn paints above it);
   * the layout beneath stays pixel-identical with and without it. */
  .empty-overlay {
    position: absolute;
    inset: 0;
    z-index: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  /* §15.2: the caption is a multi-line block — the gap to the mascot
   * widened --nt-space-3 → --nt-space-4 (16px). */
  .empty-inner {
    display: grid;
    justify-items: center;
    gap: var(--nt-space-4);
    padding: var(--nt-space-6);
    max-width: 480px;
  }
  /* §15.2 typography: body-small 14px / weight 400 / line-height 1.6 /
   * --text-secondary, centered, pre-line (the ONE string renders its
   * explicit \n line breaks — no margins between the lines). */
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
</style>
