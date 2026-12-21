<script lang="ts">
  /**
   * BackButton (owner directive 2026-12-21): the nested-route back
   * navigation of the /profile tree — the §13.0 icon-button pattern
   * (28px ghost, native title + aria-label, real <button>… as a LINK —
   * the §7 focus ring). The arrow-left glyph matches the sidebar
   * panel-close arrow (the same §13.0 visual family). `href` arrives
   * as a resolve() result from the page.
   */
  interface Props {
    /** The accessible name (the i18n "Back" copy). */
    label: string;
    /** The parent view's URL — a resolve() result. */
    href: string;
  }

  let { label, href }: Props = $props();
</script>

<!-- href IS a resolve() result passed by the page; the rule cannot
     trace through the prop — disabled here. -->
<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
<a class="back" {href} aria-label={label} title={label}>
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path
      d="M10 3.5 5.5 8l4.5 4.5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</a>

<style>
  .back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
  }
  .back:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
