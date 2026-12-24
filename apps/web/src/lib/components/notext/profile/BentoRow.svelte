<script lang="ts">
  /**
   * BentoRow (the owner directives 2026-12-24 — the /profile tree
   * restyle): one stacked row of a bento card — the thin-line icon at
   * the left, the white title (with the optional muted description
   * line) and the muted chevron at the right edge. Navigation rows
   * take `href` (a resolve() result); action rows take `onclick` and
   * render a real <button>. Danger rows (the --nt-profile-danger reference accent) set
   * `danger` — the icon + the title tint red. The root class is
   * `.brow` — BentoCard's rows variant draws the hairline dividers
   * between siblings.
   */
  interface Props {
    title: string;
    desc?: string;
    /** Navigation target — a resolve() result. Absent ⇒ action row. */
    href?: string;
    onclick?: () => void;
    danger?: boolean;
    chevron?: boolean;
    icon:
      | 'user'
      | 'file'
      | 'contacts'
      | 'db'
      | 'doc-md'
      | 'import'
      | 'trash'
      | 'chat'
      | 'book'
      | 'doc'
      | 'dots'
      | 'tokens'
      | 'passkeys'
      | 'exit';
  }

  let { title, desc = undefined, href = undefined, onclick = undefined, danger = false, chevron = true, icon }: Props = $props();
</script>

{#snippet Glyph(kind: Props['icon'])}
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
    {#if kind === 'user'}
      <circle cx="12" cy="8" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6" />
      <path d="M5 19c0-3.3 3-5.2 7-5.2s7 1.9 7 5.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    {:else if kind === 'file'}
      <path d="M7 2.5h7l4 4v15H7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M14 2.5v4h4" fill="none" stroke="currentColor" stroke-width="1.4" />
    {:else if kind === 'contacts'}
      <circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.6" />
      <path d="M3 19c0-3.2 2.7-5 6-5s6 1.8 6 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      <circle cx="17" cy="9.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.4" />
      <path d="M17.5 14.5c2.2.3 3.5 1.7 3.5 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    {:else if kind === 'db'}
      <ellipse cx="12" cy="5.5" rx="7.5" ry="3" fill="none" stroke="currentColor" stroke-width="1.6" />
      <path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" fill="none" stroke="currentColor" stroke-width="1.6" />
    {:else if kind === 'doc-md'}
      <path d="M6 2.5h8l4 4v15H6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M14 2.5v4h4M9 11v6l2.6-3.4L14 17v-6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
    {:else if kind === 'import'}
      <path d="M12 15V4M8.5 11.5 12 15l3.5-3.5M4.5 18.5v2h15v-2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    {:else if kind === 'trash'}
      <path d="M4.5 6.5h15M9.5 6.5V4.6a1.2 1.2 0 0 1 1.2-1.2h2.6a1.2 1.2 0 0 1 1.2 1.2v1.9M6.5 6.5l.9 13a1.3 1.3 0 0 0 1.3 1.2h6.6a1.3 1.3 0 0 0 1.3-1.2l.9-13M9.7 10v6.5M14.3 10v6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    {:else if kind === 'chat'}
      <path d="M3.5 5.5h17v11h-11L5 20v-3.5H3.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
      <circle cx="8.5" cy="11" r="1" fill="currentColor" />
      <circle cx="12" cy="11" r="1" fill="currentColor" />
      <circle cx="15.5" cy="11" r="1" fill="currentColor" />
    {:else if kind === 'book'}
      <path d="M12 6c-1.8-1.6-4.2-2-7-2v14c2.8 0 5.2.4 7 2 1.8-1.6 4.2-2 7-2V4c-2.8 0-5.2.4-7 2zM12 6v14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
    {:else if kind === 'doc'}
      <path d="M7 2.5h7l4 4v15H7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
      <path d="M14 2.5v4h4M10 11h5M10 14.5h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    {:else if kind === 'dots'}
      <circle cx="5.5" cy="12" r="1.4" fill="currentColor" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
      <circle cx="18.5" cy="12" r="1.4" fill="currentColor" />
    {:else if kind === 'tokens'}
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.6" />
      <path d="M2.5 10h19M6 14.5h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    {:else if kind === 'passkeys'}
      <rect x="7" y="2.5" width="10" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" />
      <circle cx="12" cy="8.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4" />
      <path d="M9.5 15h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
    {:else}
      <!-- exit -->
      <path d="M14.5 3.5H6v17h8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
    {/if}
  </svg>
{/snippet}

{#if href !== undefined}
  <!-- href is a resolve() result passed by the page; the rule cannot
       trace through the prop — disabled here. -->
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
  <a class="brow" class:danger {href}>
    {@render Glyph(icon)}
    <span class="b-text">
      <span class="b-title">{title}</span>
      {#if desc !== undefined}<span class="b-desc">{desc}</span>{/if}
    </span>
    {#if chevron}
      <svg class="chev" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    {/if}
  </a>
{:else}
  <button type="button" class="brow" class:danger {onclick}>
    {@render Glyph(icon)}
    <span class="b-text">
      <span class="b-title">{title}</span>
      {#if desc !== undefined}<span class="b-desc">{desc}</span>{/if}
    </span>
    {#if chevron}
      <svg class="chev" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    {/if}
  </button>
{/if}

<style>
  .brow {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    width: 100%;
    min-height: 64px;
    padding: var(--nt-space-4) var(--nt-space-5);
    box-sizing: border-box;
    background: transparent;
    border: none;
    color: var(--text-primary);
    text-decoration: none;
    text-align: left;
    font-family: var(--nt-font-sans);
    cursor: pointer;
  }
  .brow:hover {
    background: color-mix(in srgb, var(--nt-profile-card) 86%, var(--nt-profile-border));
  }
  .brow:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: -2px;
    box-shadow: var(--nt-focus-ring);
  }
  .b-text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
  }
  .b-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .b-desc {
    font-size: 13px;
    color: var(--nt-profile-muted);
    line-height: 1.45;
  }
  .chev {
    flex: none;
    color: var(--nt-profile-muted);
  }
  /* the reference danger rows: the icon + the title tint red */
  .brow.danger svg,
  .brow.danger .b-title {
    color: var(--nt-profile-danger);
  }
</style>
