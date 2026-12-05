<script lang="ts">
  /**
   * ChatEmptyState (DESIGN §17.4, superseding §14.4.2/§15.2): the
   * empty-state BACKDROP in the state-C transcript region — the
   * BleakMascot pixel figure (96px per §17.4, idle, aria-hidden
   * decorative) + the single-paragraph caption, rendered BEFORE/UNDER
   * the transcript (z-index 0 under the transcript's relative z-index 1
   * — every turn paints above it) and visible only while the active
   * session is known-empty (the caller's `knownEmpty` gate).
   *
   * Purely presentational: the wrapper is absolutely positioned
   * (`inset: 0`, `pointer-events: none`) and never shifts or reflows any
   * other element. §16.4/§17.4: the caption explains what this chat is
   * for, comes from lib/notext/emptyStateCopy.ts via the required
   * `caption` prop (the page interpolates the agent name; this component
   * carries no interactive content and reads no i18n table).
   */
  import BleakMascot from '#lib/components/BleakMascot.svelte';

  interface Props {
    /** The §17.4 caption copy, computed by the page via
     * emptyStateCaption(agentName, $locale) — real readable text (not
     * aria-hidden), one cohesive paragraph (pre-line is inert without
     * breaks). */
    caption: string;
  }

  let { caption }: Props = $props();
</script>

<div class="empty-overlay">
  <div class="empty-inner">
    <BleakMascot size={96} idle />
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
  /* §17.4: the caption is one flowing paragraph — the gap to the bigger
   * mascot keeps --nt-space-4 (16px), max-width 480px unchanged. */
  .empty-inner {
    display: grid;
    justify-items: center;
    gap: var(--nt-space-4);
    padding: var(--nt-space-6);
    max-width: 480px;
  }
  /* §17.4 typography (carried over from §15.2 except the line
   * structure): body-small 14px / weight 400 / line-height 1.6 /
   * --text-secondary, centered; pre-line kept but inert — the §17.4
   * constants carry no \n. */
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
