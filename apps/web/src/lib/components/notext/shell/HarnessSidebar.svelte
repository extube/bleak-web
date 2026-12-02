<script lang="ts">
  /**
   * HarnessSidebar (DESIGN §10, §3.1/§3.2): the harness shell's sidebar —
   * desktop ≥768px: 240px column (three nav items with the active 2px
   * accent edge, divider, saved-sessions list of the active agent, bottom
   * user chip). Below 768px it collapses to a 64px icon rail (nav icons +
   * avatar → Settings; the sessions list is not on the rail — the Sessions
   * pane's chip row is the mobile switcher). Presentational: the layout
   * owns the data, the navigation and the logout.
   */
  import type { ChatSummary, NotextUser } from '@bleak/api-client/notext';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import SessionList from './SessionList.svelte';
  import UserChip from './UserChip.svelte';

  interface Props {
    user: NotextUser | null;
    hasAgent: boolean;
    chats: ChatSummary[];
    chatsStatus: 'idle' | 'loading' | 'ready' | 'error';
    activeChatId: string | null;
    onselect: (id: string) => void;
    ondelete: (id: string) => void;
    onlogout: () => void;
    onsettings: () => void;
  }

  let {
    user,
    hasAgent,
    chats,
    chatsStatus,
    activeChatId,
    onselect,
    ondelete,
    onlogout,
    onsettings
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
    { href: sessionsHref, label: translate($locale, 'nt.shell.nav.sessions'), icon: 'sessions' },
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
</script>

<aside class="sidebar" aria-label={ariaLabel}>
  <nav aria-label={ariaLabel}>
    {#each nav as item (item.href)}
      <a
        class="nav-item"
        class:active={isActive(item.href)}
        href={item.href}
        aria-current={isActive(item.href) ? 'page' : undefined}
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

  <div class="bottom">
    {#if user !== null}
      <div class="chip-slot">
        <UserChip {user} {onlogout} />
      </div>
      <button type="button" class="rail-avatar" aria-label={translate($locale, 'nt.shell.nav.settings')} onclick={onsettings}>
        {#if user.avatar_url && user.avatar_url !== ''}
          <img src={user.avatar_url} alt="" width="28" height="28" />
        {:else}
          <span class="rail-avatar-fallback" aria-hidden="true">{user.login.slice(0, 1).toUpperCase()}</span>
        {/if}
      </button>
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
  }
  .rail-avatar {
    display: none;
  }
  /* --- mobile: the 64px icon rail (DESIGN §3.2) --- */
  @media (max-width: 767px) {
    .sidebar {
      width: 64px;
      padding: var(--nt-space-2);
    }
    .label {
      display: none;
    }
    .nav-item {
      justify-content: center;
      padding: 0;
    }
    .sessions-area,
    .chip-slot {
      display: none;
    }
    .rail-avatar {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      margin: 0 auto;
      padding: 0;
      background: transparent;
      border: none;
      border-radius: 6px;
      cursor: pointer;
    }
    .rail-avatar:hover {
      background: var(--bg-overlay);
    }
    .rail-avatar:focus-visible {
      outline: 2px solid var(--accent-blue);
      outline-offset: 2px;
      box-shadow: var(--nt-focus-ring);
    }
    .rail-avatar img {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      object-fit: cover;
    }
    .rail-avatar-fallback {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      font-family: var(--nt-font-sans);
      font-size: 12px;
      color: var(--text-secondary);
      background: var(--bg-overlay);
      border: 1px solid var(--border-default);
      border-radius: 6px;
    }
  }
</style>
