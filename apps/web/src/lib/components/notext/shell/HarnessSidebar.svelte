<script lang="ts">
  /**
   * HarnessSidebar (DESIGN §10, §3.1; reworked §14.2.2–§14.2.4): the
   * harness shell's collapsible left panel — desktop ≥768px: 240px
   * in-flow column (panel header row with the close arrow, three nav
   * items with the active 2px accent edge, divider, saved-sessions list
   * of the active agent, bottom user chip). Below 768px the pass-1 64px
   * icon rail is SUPERSEDED: the same full panel becomes an off-canvas
   * drawer (fixed, over the layout's scrim, closed by default) and the
   * user controls live INSIDE the panel — the bottom zone renders the
   * SAME `UserChip` at BOTH breakpoints (§18.4b — the exact desktop
   * copy; the pass-4 §16.2 icon-only mobile block is deleted). The
   * panel's first nav item reads "New chat" (§17.2b — its own key, no
   * key collision). Presentational: the layout owns
   * the drawer state, the data, the navigation and the logout.
   *
   * GUEST branch (owner directive 2026-12-15): a guest session
   * (users.kind='guest') gets NO sessions place — the saved-sessions
   * section is not rendered (the dialog is one ongoing conversation;
   * the chats persist server-side and TTL out) — and the bottom zone
   * renders a "Log in" button instead of the UserChip (opens /login;
   * after login the safeNext default returns to /harness).
   */
  import type { AskSessionSummary, NotextUser } from '@bleak/api-client/notext';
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
    /** The saved ask dialogues (A2A contexts, chatState grouping). */
    sessions: AskSessionSummary[];
    sessionsStatus: 'idle' | 'loading' | 'ready' | 'error';
    activeChatId: string | null;
    onselect: (id: string) => void;
    ondelete: (id: string) => void;
    onlogout: () => void;
    /** §14.2.2: the panel header row's close arrow. */
    onclose?: () => void;
    /** §14.2.3: mobile drawer — nav/avatar taps close the overlay. */
    onnavigate?: () => void;
  }

  let {
    open = true,
    user,
    hasAgent,
    sessions,
    sessionsStatus,
    activeChatId,
    onselect,
    ondelete,
    onlogout,
    onclose = () => {},
    onnavigate = () => {}
  }: Props = $props();

  const sessionsHref = resolve('/harness');
  const agentsHref = resolve('/harness/agents');
  const settingsHref = resolve('/harness/settings');
  const tokenHref = resolve('/harness/token');
  const loginHref = resolve('/login');
  const loginLabel = $derived(translate($locale, 'nt.guest.login'));
  /** Guest session? → no sessions place + the Log in bottom zone. */
  const isGuest = $derived(user?.kind === 'guest');

  interface NavItem {
    href: string;
    label: string;
    icon: 'sessions' | 'agents' | 'settings';
  }

  /**
   * REACTIVE nav labels (the locale-switch bug fix): a plain `const`
   * captured `translate($locale, …)` ONCE at mount, so switching the
   * language left «Новый Чат» / «Агенты» / «Настройки» untranslated
   * until a page reload. `$derived` re-runs on every `$locale` write —
   * the labels follow the switch live, like every other label in the
   * shell.
   */
  const nav = $derived<NavItem[]>([
    { href: sessionsHref, label: translate($locale, 'nt.shell.nav.newchat'), icon: 'sessions' },
    { href: agentsHref, label: translate($locale, 'nt.shell.nav.agents'), icon: 'agents' },
    { href: settingsHref, label: translate($locale, 'nt.shell.nav.settings'), icon: 'settings' }
  ]);

  const path = $derived(page.url.pathname);
  /** GUEST branch (owner directive 2026-12-15): the Agents/Settings nav
   * items are REMOVED — guests see only "New chat" (their agents and
   * settings pages render the guest card anyway, and the header's
   * register-agent button is their create-agent entry). */
  const visibleNav = $derived(
    user?.kind === 'guest' ? nav.filter((item) => item.icon === 'sessions') : nav
  );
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
    {#each visibleNav as item (item.href)}
      <!-- item.href IS a resolve() result (sessionsHref/agentsHref/settingsHref
           above); the rule cannot trace through the $derived — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="nav-item" class:active={isActive(item.href)} href={item.href}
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

  {#if !isGuest}
    <div class="sessions-area">
      <p class="area-label">{listLabel}</p>
      {#if !hasAgent}
        <p class="muted">{noAgent}</p>
      {:else if sessions.length === 0 && sessionsStatus === 'loading'}
        <div class="skeleton" aria-hidden="true">
          <span class="ghost"></span>
          <span class="ghost"></span>
          <span class="ghost"></span>
        </div>
      {:else if sessions.length === 0 && sessionsStatus === 'error'}
        <p class="muted">{listError}</p>
      {:else if sessions.length === 0}
        <p class="muted">{noChats}</p>
      {:else}
        <SessionList {sessions} {activeChatId} {onselect} {ondelete} />
      {/if}
    </div>
  {/if}

  <!-- §18.4b: the panel's bottom zone — the SAME UserChip component at
       BOTH breakpoints (the exact desktop copy; the pass-4 §16.2
       icon-only mobile block is deleted). GUEST branch: a "Log in"
       button instead of the chip (opens /login; after login the
       safeNext default returns to /harness). -->
  <div class="bottom">
    {#if user?.kind === 'guest'}
      <!-- item.href IS a resolve() result (loginHref above); the rule
           cannot trace through the $derived — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="login-link" href={loginHref} onclick={() => onnavigate()}>{loginLabel}</a>
    {:else if user !== null}
      <UserChip {user} {onlogout} />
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
  }
  /* The guest branch's bottom-zone Log in button (the same visual
   * weight as the UserChip row: full-width quiet surface link). */
  .login-link {
    display: block;
    padding: var(--nt-space-2) var(--nt-space-3);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
    text-align: center;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
  }
  .login-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* --- mobile <768px: the off-canvas drawer (§14.2.3) — the §3.2 64px
       icon rail is SUPERSEDED; the full panel content (nav with labels,
       sessions list, close button, the UserChip bottom zone) overlays
       over a scrim. --- */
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
  /* reduced motion: the slide is INSTANT (§14.2.2/§14.2.3) — declared
   * last so it wins the cascade over both breakpoint transitions */
  @media (prefers-reduced-motion: reduce) {
    .sidebar,
    .sidebar.open {
      transition: none;
    }
  }
</style>
