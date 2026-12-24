<script lang="ts">
  /**
   * BentoPage (the owner directives 2026-12-24 — the /profile tree
   * restyle, temp/reference-profile-*.jpg): the shared page shell of
   * every /profile/* sub-page — the obsidian-slate background
   * (--nt-profile-bg, the pane is BARE there), the header (the
   * rounded-square back button + the bold white title, with the
   * optional muted subtitle under it), and the content column capped
   * by the ONE shared token (--nt-page-content-max). `headerRight`
   * hosts an optional top-right action (e.g. the agent hub's share
   * icon); `centered` renders the agent-hub's centered title variant.
   * The back `href` arrives as a resolve() result from the page.
   */
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    backLabel: string;
    /** The parent view's URL — a resolve() result. */
    backHref: string;
    subtitle?: string;
    headerRight?: Snippet;
    centered?: boolean;
    children: Snippet;
  }

  let {
    title,
    backLabel,
    backHref,
    subtitle = undefined,
    headerRight = undefined,
    centered = false,
    children
  }: Props = $props();
</script>

<section class="page">
  <header class="head" class:centered>
    <!-- backHref IS a resolve() result passed by the page; the rule
         cannot trace through the prop — disabled here. -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="back" href={backHref} aria-label={backLabel} title={backLabel}>
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        <path
          d="M10.5 3 5.5 8l5 5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </a>
    <div class="head-text">
      <h1 class="page-title">{title}</h1>
      {#if subtitle !== undefined}
        <p class="head-sub">{subtitle}</p>
      {/if}
    </div>
    <div class="head-side">
      {#if headerRight}{@render headerRight()}{/if}
    </div>
  </header>
  <div class="content">
    {@render children()}
  </div>
</section>

<style>
  /* The reference palette (the --nt-profile-* tokens): the page paints
   * the deep obsidian-slate across the bare pane. */
  .page {
    padding: var(--nt-space-4);
    min-height: 100%;
    box-sizing: border-box;
    background: var(--nt-profile-bg);
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    margin: 0 0 var(--nt-space-5);
  }
  .back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    flex: none;
    background: var(--nt-profile-back);
    border: 1px solid var(--nt-profile-border);
    border-radius: 12px;
    color: var(--text-primary);
  }
  .back:hover {
    background: var(--nt-profile-badge);
  }
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .head-text {
    flex: 1;
    min-width: 0;
  }
  .head.centered .head-text {
    text-align: center;
  }
  .head-side {
    flex: none;
    display: inline-flex;
    min-width: 44px;
    justify-content: flex-end;
  }
  .page-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 22px;
    font-weight: 700;
    color: var(--text-primary);
  }
  .head-sub {
    margin: var(--nt-space-1) 0 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--nt-profile-muted);
    line-height: 1.45;
  }
  .content {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
