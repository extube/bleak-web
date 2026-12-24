<script lang="ts">
  /**
   * MenuRow (owner directive 2026-12-21, the /profile hub): one row of a
   * reference-profile-page menu block — a full-width quiet surface link
   * or button (icon + label, the label may carry a muted description
   * line, the chevron at the right edge). Navigating rows take `href`
   * (a resolve() result); action rows take `onclick` and render a real
   * <button>. Danger rows (the typed-danger accents) set `danger`.
   */
    interface Props {
    /** The row label. */
    label: string;
    /** The muted description line (optional). */
    desc?: string;
    /** Navigation target — a resolve() result. Absent ⇒ action row. */
    href?: string;
    /** Action-row callback. */
    onclick?: () => void;
    /** Danger accent (delete rows). */
    danger?: boolean;
    /** The 16px glyph id (the profile icon set). */
    icon: 'account' | 'agents' | 'data' | 'share' | 'help' | 'tokens' | 'passkeys' | 'more' | 'name' | 'files' | 'contacts' | 'logout' | 'faq' | 'license' | 'docs' | 'link';
  }

  let { label, desc = undefined, href = undefined, onclick = undefined, danger = false, icon }: Props = $props();
</script>

{#if href !== undefined}
  <!-- href is a resolve() result passed by the page; the rule cannot
       trace through the prop — disabled here. -->
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
  <a class="row" class:danger {href}>
    {@render ProfileIcon(icon)}
    <span class="text">
      <span class="label">{label}</span>
      {#if desc !== undefined}<span class="desc">{desc}</span>{/if}
    </span>
    <svg class="chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </a>
{:else}
  <button type="button" class="row" class:danger {onclick}>
    {@render ProfileIcon(icon)}
    <span class="text">
      <span class="label">{label}</span>
      {#if desc !== undefined}<span class="desc">{desc}</span>{/if}
    </span>
    <svg class="chevron" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </button>
{/if}

{#snippet ProfileIcon(kind: Props['icon'])}
  <span class="icon" aria-hidden="true">
    <!-- BUG 2026-12-24 (temp/bug-example-14.png): the glyphs drew raw
         circle/path elements WITHOUT an <svg> parent — browsers render
         nothing outside the SVG namespace, so every tile was a blank
         square. The 16px svg wrapper is the fix. -->
    <svg viewBox="0 0 16 16" width="16" height="16">
      {#if kind === 'account'}
        <circle cx="8" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.3" />
        <path d="M2.5 13.5c0-2.5 2.5-4 5.5-4s5.5 1.5 5.5 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
      {:else if kind === 'agents'}
        <circle cx="6.5" cy="5.5" r="2" fill="none" stroke="currentColor" stroke-width="1.3" />
        <path d="M2 13c0-2.2 2-3.5 4.5-3.5S11 10.8 11 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        <circle cx="11.5" cy="6.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.1" />
        <path d="M11.5 9.5c1.8 0 3 1 3 2.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
      {:else if kind === 'data'}
        <ellipse cx="8" cy="4" rx="5" ry="2" fill="none" stroke="currentColor" stroke-width="1.3" />
        <path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2" fill="none" stroke="currentColor" stroke-width="1.3" />
      {:else if kind === 'share'}
        <circle cx="12" cy="3.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.2" />
        <circle cx="4" cy="8" r="1.8" fill="none" stroke="currentColor" stroke-width="1.2" />
        <circle cx="12" cy="12.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.2" />
        <path d="M5.6 7.1 10.4 4.4M5.6 8.9l4.8 2.7" stroke="currentColor" stroke-width="1.2" />
      {:else if kind === 'help'}
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.3" />
        <path d="M6.4 6.2c.2-1 1-1.6 2-1.5 1 .1 1.7.8 1.7 1.7 0 1.2-1.7 1.3-1.7 2.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        <circle cx="8.4" cy="11.4" r="0.9" fill="currentColor" />
      {:else if kind === 'tokens'}
        <rect x="1.5" y="4" width="13" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
        <path d="M1.5 6.5h13M4.5 9.5h3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
      {:else if kind === 'passkeys'}
        <rect x="4" y="1.5" width="8" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
        <circle cx="8" cy="6.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.2" />
        <path d="M6 11.5h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
      {:else if kind === 'more'}
        <circle cx="3.5" cy="8" r="1.2" fill="currentColor" />
        <circle cx="8" cy="8" r="1.2" fill="currentColor" />
        <circle cx="12.5" cy="8" r="1.2" fill="currentColor" />
      {:else if kind === 'name'}
        <path d="M3 13.5c0-2.5 2.2-4 5-4s5 1.5 5 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        <circle cx="8" cy="5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.3" />
      {:else if kind === 'files'}
        <path d="M4 1.5h5.5L13 5v9.5H4z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
        <path d="M9.5 1.5V5H13M6 8h4M6 10.5h4" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
      {:else if kind === 'contacts'}
        <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
        <circle cx="8" cy="7" r="1.8" fill="none" stroke="currentColor" stroke-width="1.1" />
        <path d="M4.8 12.5c.4-1.6 1.7-2.4 3.2-2.4s2.8.8 3.2 2.4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" />
      {:else if kind === 'logout'}
        <path d="M10 2.5H4.5v11H10M7 8h6.5M11 5.5 13.5 8 11 10.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
      {:else if kind === 'faq'}
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.3" />
        <path d="M6.4 6.2c.2-1 1-1.6 2-1.5 1 .1 1.7.8 1.7 1.7 0 1.2-1.7 1.3-1.7 2.6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        <circle cx="8.4" cy="11.4" r="0.9" fill="currentColor" />
      {:else if kind === 'license'}
        <path d="M8 1.5 13 3v5c0 3.5-2.2 5.6-5 6.5-2.8-.9-5-3-5-6.5V3z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
        <path d="m5.8 8 1.6 1.6L10.4 6" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
      {:else if kind === 'docs'}
        <path d="M4 1.5h5.5L13 5v9.5H4z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
        <path d="M9.5 1.5V5H13" fill="none" stroke="currentColor" stroke-width="1.1" />
      {:else}
        <!-- link -->
        <path d="M6.5 9.5 9.5 6.5M7 4.5 8.6 2.9a2.6 2.6 0 0 1 3.7 3.7L10.7 8.2M9 11.5 7.4 13.1a2.6 2.6 0 0 1-3.7-3.7L5.3 7.8" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
      {/if}
    </svg>
  </span>
{/snippet}

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    width: 100%;
    min-height: 52px;
    padding: var(--nt-space-2) var(--nt-space-4);
    box-sizing: border-box;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    text-decoration: none;
    text-align: left;
    font-family: var(--nt-font-sans);
    cursor: pointer;
  }
  .row:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .row:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .icon {
    display: inline-flex;
    flex: none;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    border-radius: var(--nt-radius-input);
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
  }
  .label {
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .desc {
    font-size: 12px;
    color: var(--text-tertiary);
  }
  .chevron {
    flex: none;
    color: var(--text-tertiary);
  }
  .row.danger .label,
  .row.danger:hover {
    color: var(--danger);
  }
</style>
