<script lang="ts">
  /**
   * HarnessSidebar (DESIGN §10, §3.1; reworked §14.2.2–§14.2.4): the
   * harness shell's collapsible left panel — desktop ≥768px: 240px
   * in-flow column (panel header row with the close arrow, three nav
   * items with the active 2px accent edge, divider, saved-sessions list
   * of the active agent, bottom user chip). Below 768px the pass-1 64px
   * icon rail is SUPERSEDED: the same full panel becomes an off-canvas
   * drawer (fixed, over the layout's scrim, closed by default) and the
   * user controls live INSIDE the panel — a mobile user block centered
   * on the panel (avatar → Settings + the log-out icon on ONE row,
   * §17.2a; the desktop UserChip is unchanged). The panel's first nav
   * item reads "New chat" (§17.2b — its own key, no key collision).
   * Presentational: the layout owns
   * the drawer state, the data, the navigation and the logout.
   */
  import type { ChatSummary, NotextUser } from '@bleak/api-client/notext';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import SessionList from './SessionList.svelte';
  import UserChip from './UserChip.svelte';

  interface Props {
    /** §14.2.2: the drawer state — the layout owns it; closed ⇒ inert. */
    open?: boolean;
    user: NotextUser | null;
    hasAgent: boolean;
    chats: ChatSummary[];
    chatsStatus: 'idle' | 'loading' | 'ready' | 'error';
    activeChatId: string | null;
    onselect: (id: string) => void;
    ondelete: (id: string) => void;
    onlogout: () => void;
    /** §14.2.4: the mobile user block's avatar → Settings. */
    onsettings?: () => void;
    /** §14.2.2: the panel header row's close arrow. */
    onclose?: () => void;
    /** §14.2.3: mobile drawer — nav/avatar taps close the overlay. */
    onnavigate?: () => void;
  }

  let {
    open = true,
    user,
    hasAgent,
    chats,
    chatsStatus,
    activeChatId,
    onselect,
    ondelete,
    onlogout,
    onsettings = () => {},
    onclose = () => {},
    onnavigate = () => {}
  }: Props = $props();

  const sessionsHref = resolve('/harness');
  const agentsHref = resolve('/harness/agents');
  const settingsHref = resolve('/harness/settings');
  const tokenHref = resolve('/harness/token');

  interface NavItem {
    href: string;
    label: string;
    icon: 'sessions' | 'agents' | 'settings';
  }

  const nav: NavItem[] = [
    { href: sessionsHref, label: translate($locale, 'nt.shell.nav.newchat'), icon: 'sessions' },
    { href: agentsHref, label: translate($locale, 'nt.shell.nav.agents'), icon: 'agents' },
    { href: settingsHref, label: translate($locale, 'nt.shell.nav.settings'), icon: 'settings' }
  ];

  const path = $derived(page.url.pathname);
  const sessionsActive = $derived(path === sessionsHref);
  const agentsActive = $derived(path === agentsHref || path.startsWith(`${agentsHref}/`));
  const settingsActive = $derived(
    path === settingsHref ||
      path.startsWith(`${settingsHref}/`) ||
      path === tokenHref
  );

  function isActive(href: string): boolean {
    return (
      (href === sessionsHref && sessionsActive) ||
      (href === agentsHref && agentsActive) ||
      (href === settingsHref && settingsActive)
    );
  }

  const ariaLabel = $derived(translate($locale, 'nt.shell.aria'));
  const listLabel = $derived(translate($locale, 'nt.shell.sessions.label'));
  const noAgent = $derived(translate($locale, 'nt.shell.sessions.empty.noagent'));
  const noChats = $derived(translate($locale, 'nt.shell.sessions.empty.nochat'));
  const listError = $derived(translate($locale, 'nt.harness.sessions.error'));
  const closeLabel = $derived(translate($locale, 'nt.shell.drawer.close'));
  const logoutLabel = $derived(translate($locale, 'nt.shell.user.logout'));
  const settingsLabel = $derived(translate($locale, 'nt.shell.nav.settings'));
  const initial = $derived(user?.login.slice(0, 1).toUpperCase() ?? '');
</script>

<!-- §14.2.2: the panel root carries id="nt-sidebar"; while closed it is
     inert (nothing inside is focusable) and slides out (closed class). -->
<aside
  id="nt-sidebar"
  class="sidebar"
  class:open={open}
  class:closed={!open}
  aria-label={ariaLabel}
  inert={!open}
>
  <!-- §14.2.2: the panel header row (40px, above the nav) with the
       close-arrow icon button at the panel's top-left. -->
  <div class="panel-head">
    <button
      type="button"
      id="nt-sidebar-close"
      class="panel-close"
      aria-controls="nt-sidebar"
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

  <nav aria-label={ariaLabel}>
    {#each nav as item (item.href)}
      <a
        class="nav-item"
        class:active={isActive(item.href)}
        href={item.href}
        aria-current={isActive(item.href) ? 'page' : undefined}
        onclick={() => onnavigate()}
      >
        <span class="icon">
          {#if item.icon === 'sessions'}
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path
                d="M2.5 3.5h11v8H6.5L3 14.5v-3H2.5z"
                fill="none"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linejoin="round"
              />
            </svg>
          {:else if item.icon === 'agents'}
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <circle cx="8" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.3" />
              <path
                d="M2.5 13.5c0-2.5 2.5-4 5.5-4s5.5 1.5 5.5 4"
                fill="none"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linecap="round"
              />
            </svg>
          {:else}
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3" />
              <path
                d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linecap="round"
              />
            </svg>
          {/if}
        </span>
        <span class="label">{item.label}</span>
      </a>
    {/each}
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

  <!-- §14.2.4 + §17.2a: the panel's bottom zone — the desktop UserChip
       is the desktop user surface (unchanged); the mobile user block
       (ONE row: avatar → Settings left, log-out right — mirroring the
       desktop chip order) is centered on the PANEL. -->
  <div class="bottom">
    {#if user !== null}
      <div class="chip-slot">
        <UserChip {user} {onlogout} />
      </div>
      <div class="user-block">
        <button
          type="button"
          class="block-avatar"
          aria-label={settingsLabel}
          title={settingsLabel}
          onclick={onsettings}
        >
          {#if user.avatar_url && user.avatar_url !== ''}
            <img src={user.avatar_url} alt="" width="36" height="36" />
          {:else}
            <span class="block-avatar-fallback" aria-hidden="true">{initial}</span>
          {/if}
        </button>
        <button
          type="button"
          class="block-logout"
          aria-label={logoutLabel}
          title={logoutLabel}
          onclick={onlogout}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M10 2.5H4.5v11H10M7 8h6.5M11 5.5 13.5 8 11 10.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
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
    height: 100dvh;
    padding: var(--nt-space-3);
    background: var(--bg-surface);
    border-right: 1px solid var(--border-default);
    box-sizing: border-box;
    /* §14.2.2: the slide — margin-left carries the 200ms ease-out
     * transition; visibility flips only after the slide-out finishes
     * (the delayed `visibility` transition term). Opening flips it
     * instantly (`.open` overrides the transition list). */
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
  @media (prefers-reduced-motion: reduce) {
    .sidebar,
    .sidebar.open {
      transition: none;
    }
  }
  /* --- the panel header row (§14.2.2) --- */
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
  .nav-item.active {
    background: var(--bg-overlay);
    color: var(--text-primary);
    box-shadow: inset 2px 0 0 0 var(--accent-blue);
  }
  .icon {
    display: inline-flex;
    flex: none;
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
  .bottom {
    flex: none;
    display: grid;
    gap: var(--nt-space-2);
  }
  /* --- the mobile user block (§14.2.4 + §17.2a): mobile-only, ONE row
       (avatar LEFT, log-out RIGHT — mirroring the desktop UserChip
       order), centered on the PANEL; the desktop UserChip stays the
       desktop surface --- */
  .user-block {
    display: none;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-2);
  }
  .block-logout,
  .block-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    flex: none;
    background: transparent;
    border: none;
    border-radius: 50%;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .block-logout:hover,
  .block-avatar:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .block-logout:focus-visible,
  .block-avatar:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .block-avatar img {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
  }
  .block-avatar-fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: 50%;
  }
  /* --- mobile <768px: the off-canvas drawer (§14.2.3) — the §3.2 64px
       icon rail is SUPERSEDED; the full panel content (nav with labels,
       sessions list, close button, user block) overlays over a scrim. --- */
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
    .chip-slot {
      display: none;
    }
    .user-block {
      display: flex;
    }
  }
  /* reduced motion: the slide is INSTANT (§14.2.2/§14.2.3) — declared
   * last so it wins the cascade over both breakpoint transitions */
  @media (prefers-reduced-motion: reduce) {
    .sidebar,
    .sidebar.open {
      transition: none;
    }
  }
</style>
