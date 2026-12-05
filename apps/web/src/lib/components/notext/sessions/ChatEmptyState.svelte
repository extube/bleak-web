<script lang="ts">
  /**
   * ChatEmptyState (DESIGN §14.4.2, superseding §13.6a): the empty-state
   * BACKDROP in the state-C transcript region — the BleakMascot pixel
   * figure (56px, idle, aria-hidden decorative) + the one-line caption,
   * rendered BEFORE/UNDER the transcript (z-index 0 under the
   * transcript's relative z-index 1 — the conversation always paints
   * above it, including the §14.4.1 greeting) and visible only while the
   * active session is known-empty (the caller's `knownEmpty` gate).
   *
   * Purely presentational: the wrapper is absolutely positioned
   * (`inset: 0`, `pointer-events: none`) and never shifts or reflows any
   * other element. The §13.6c inline greeting + suggested-question-chip
   * block is DISSOLVED — the greeting moved into the regular transcript
   * path (lib/notext/greeting.ts) and the chips into its copy; this
   * component carries no interactive content anymore.
   */
  import { locale, translate } from '#lib/i18n/locale';
  import BleakMascot from '#lib/components/BleakMascot.svelte';

  const caption = $derived(translate($locale, 'nt.chat.empty.caption'));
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
   * the transcript's relative z-index 1 — the greeting and every turn
   * paint above it); the layout beneath stays pixel-identical with and
   * without it. */
  .empty-overlay {
    position: absolute;
    inset: 0;
    z-index: 0;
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
</style>
