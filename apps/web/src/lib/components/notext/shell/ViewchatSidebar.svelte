<script lang="ts">
  /**
   * ViewchatSidebar (2026-12-10 owner request): the /viewchat template's
   * left panel — the harness sidebar's session half, scoped to the
   * template. Desktop ≥768px: a 240px in-flow column (panel header row
   * with the close arrow, the "New chat" action, divider, the active
   * agent's saved-sessions list). Below 768px the same panel becomes an
   * off-canvas drawer (fixed, over the page's scrim, closed by default —
   * the §14.2.3 pattern). NO nav items and NO user chip: the template is
   * the dialog alone; the panel owns the session switching only.
   *
   * Presentational: the page owns the drawer state, the data (chatState),
   * the navigation (?chat=), the delete confirmation and the sidebar
   * preference (lib/notext/sidebar — the same notext.sidebar key as the
   * harness shell). Session rows are the shared SessionList/SessionListItem.
   */
  import type { ChatSummary } from '@bleak/api-client/notext';
  import { locale, translate } from '#lib/i18n/locale';
  import SessionList from './SessionList.svelte';

  interface Props {
    /** The drawer state — the page owns it; closed ⇒ inert. */
    open?: boolean;
    hasAgent: boolean;
    chats: ChatSummary[];
    chatsStatus: 'idle' | 'loading' | 'ready' | 'error';
    activeChatId: string | null;
    /** §2026-12-10 round 2: the nav links — Agents + Settings live in
     * the old harness; the page resolves both routes. */
    agentsHref: string;
    settingsHref: string;
    onselect: (id: string) => void;
    ondelete: (id: string) => void;
    /** The "New chat" action — the page clears the ?chat= param. */
    onnewchat: () => void;
    /** The panel header row's close arrow. */
    onclose?: () => void;
    /** Mobile drawer — a nav tap closes the overlay (§14.2.3). */
    onnavigate?: () => void;
  }

  let {
    open = true,
    hasAgent,
    chats,
    chatsStatus,
    activeChatId,
    agentsHref,
    settingsHref,
    onselect,
    ondelete,
    onnewchat,
    onclose = () => {},
    onnavigate = () => {}
  }: Props = $props();

  const agentsLabel = $derived(translate($locale, 'nt.shell.nav.agents'));
  const settingsLabel = $derived(translate($locale, 'nt.shell.nav.settings'));

  const ariaLabel = $derived(translate($locale, 'nt.shell.aria'));
  const newChatLabel = $derived(translate($locale, 'nt.shell.nav.newchat'));
  const listLabel = $derived(translate($locale, 'nt.shell.sessions.label'));
  const noAgent = $derived(translate($locale, 'nt.shell.sessions.empty.noagent'));
  const noChats = $derived(translate($locale, 'nt.shell.sessions.empty.nochat'));
  const listError = $derived(translate($locale, 'nt.harness.sessions.error'));
  const closeLabel = $derived(translate($locale, 'nt.shell.drawer.close'));
</script>

<!-- The panel root carries id="vc-sidebar"; while closed it is inert
     (nothing inside is focusable) and slides out (closed class). -->
<aside id="vc-sidebar" class="sidebar" class:open={open} class:closed={!open} aria-label={ariaLabel} inert={!open}>
  <div class="panel-head">
    <button
      type="button"
      id="vc-sidebar-close"
      class="panel-close"
      aria-controls="vc-sidebar"
      aria-expanded="true"
      aria-label={closeLabel}
      title={closeLabel}
      onclick={onclose}
    >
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
    </button>
  </div>

  <button type="button" class="new-chat" onclick={onnewchat}>
    <span class="icon" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="16" height="16">
        <path
          d="M2.5 3.5h11v8H6.5L3 14.5v-3H2.5z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linejoin="round"
        />
      </svg>
    </span>
    <span class="label">{newChatLabel}</span>
  </button>

  <!-- the harness nav: Agents + Settings live in the old harness shell;
       the panel links there (the same items + icons as HarnessSidebar). -->
  <nav aria-label={ariaLabel}>
    <!-- item.href IS a resolve() result passed by the page; the rule
         cannot trace through the prop — disabled here. -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="nav-item" href={agentsHref} onclick={() => onnavigate()}>
      <span class="icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="16" height="16">
          <circle cx="8" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.3" />
          <path
            d="M2.5 13.5c0-2.5 2.5-4 5.5-4s5.5 1.5 5.5 4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
          />
        </svg>
      </span>
      <span class="label">{agentsLabel}</span>
    </a>
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="nav-item" href={settingsHref} onclick={() => onnavigate()}>
      <span class="icon" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="16" height="16">
          <circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3" />
          <path
            d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
          />
        </svg>
      </span>
      <span class="label">{settingsLabel}</span>
    </a>
  </nav>

  <div class="divider" role="presentation"></div>

  <div class="sessions-area">
    <p class="area-label">{listLabel}</p>
    {#if !hasAgent}
      <p class="muted">{noAgent}</p>
    {:else if chats.length === 0 && chatsStatus === 'loading'}
      <div class="skeleton" aria-hidden="true">
        <span class="ghost"></span>
        <span class="ghost"></span>
        <span class="ghost"></span>
      </div>
    {:else if chats.length === 0 && chatsStatus === 'error'}
      <p class="muted">{listError}</p>
    {:else if chats.length === 0}
      <p class="muted">{noChats}</p>
    {:else}
      <SessionList {chats} {activeChatId} {onselect} {ondelete} />
    {/if}
  </div>
</aside>

<style>
  .sidebar {
    display: flex;
    flex-direction: column;
    gap: var(--nt-space-3);
    width: 240px;
    flex: none;
    height: 100%;
    padding: var(--nt-space-3);
    background: var(--bg-surface);
    border-right: 1px solid var(--border-default);
    box-sizing: border-box;
    /* the slide — margin-left carries the 200ms ease-out transition;
     * visibility flips only after the slide-out finishes (the delayed
     * `visibility` transition term). Opening flips it instantly. */
    transition:
      margin-left 200ms ease-out,
      visibility 0s 200ms;
  }
  .sidebar.open {
    visibility: visible;
    transition: margin-left 200ms ease-out;
  }
  .sidebar.closed {
    margin-left: -240px;
    visibility: hidden;
  }
  .panel-head {
    display: flex;
    align-items: center;
    flex: none;
    height: 40px;
    /* bleed across the panel's padding so the border spans the panel */
    margin: 0 calc(var(--nt-space-3) * -1);
    padding: 0 var(--nt-space-3);
    border-bottom: 1px solid var(--border-muted);
  }
  .panel-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    flex: none;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .panel-close:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .panel-close:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .new-chat {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-height: 36px;
    padding: 0 var(--nt-space-2);
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    text-align: left;
  }
  .new-chat:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .new-chat:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .icon {
    display: inline-flex;
    flex: none;
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: var(--nt-space-1);
  }
  .nav-item {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-height: 36px;
    padding: 0 var(--nt-space-2);
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    text-decoration: none;
    font-family: var(--nt-font-sans);
    font-size: 14px;
  }
  .nav-item:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .nav-item:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .divider {
    height: 1px;
    flex: none;
    background: var(--border-muted);
  }
  .sessions-area {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    display: grid;
    gap: var(--nt-space-2);
    align-content: start;
  }
  .area-label {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-tertiary);
  }
  .muted {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .skeleton {
    display: grid;
    gap: var(--nt-space-2);
  }
  .ghost {
    display: block;
    height: 24px;
    border-radius: var(--nt-radius-input);
    background: color-mix(in srgb, var(--text-primary) 6%, transparent);
  }
  /* --- mobile <768px: the off-canvas drawer — the full panel content
   * (new-chat action, sessions list, close button) overlays over the
   * page's scrim (§14.2.3 pattern). --- */
  @media (max-width: 767px) {
    .sidebar {
      position: fixed;
      left: 0;
      top: 0;
      bottom: 0;
      width: min(280px, 84vw);
      height: 100dvh;
      z-index: 40;
      transform: translateX(-100%);
      transition:
        transform 200ms ease-out,
        visibility 0s 200ms;
    }
    .sidebar.open {
      transform: translateX(0);
      transition: transform 200ms ease-out;
    }
    .sidebar.closed {
      margin-left: 0;
    }
  }
  /* reduced motion: the slide is INSTANT — declared last so it wins the
   * cascade over both breakpoint transitions */
  @media (prefers-reduced-motion: reduce) {
    .sidebar,
    .sidebar.open {
      transition: none;
    }
  }
</style>
