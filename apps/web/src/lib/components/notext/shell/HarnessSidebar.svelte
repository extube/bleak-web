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
   * DEMO branch (owner directive 2026-12-15): a demo session
   * (users.kind='demo') gets NO sessions place — the saved-sessions
   * section is not rendered (the dialog is one ongoing conversation;
   * the chats persist server-side and TTL out) — and the bottom zone
   * renders a "Log in" button instead of the UserChip (opens /login;
   * after login the safeNext default returns to /harness).
   *
   * NAV REFACTOR (owner directive 2026-12-21): the Agents and Settings
   * nav items are REMOVED from the top area — the whole management
   * surface lives in the /profile hub now, and the panel's bottom zone
   * renders a SETTINGS icon-button (the UserChip's gear, navigating to
   * /profile) instead of the old Log out button (Log out moved into the
   * hub's session-exit block). The panel keeps ONE nav item ("New
   * dialogue") + the saved-sessions list + the bottom zone.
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
    /** NAV REFACTOR (owner directive 2026-12-21): the bottom zone's
     * settings icon-button → /profile (the layout navigates). */
    onsettings: () => void;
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
    onsettings,
    onclose = () => {},
    onnavigate = () => {}
  }: Props = $props();

  const sessionsHref = resolve('/harness');
  const loginHref = resolve('/login');
  const loginLabel = $derived(translate($locale, 'nt.demo.login'));
  /** Demo session? → no sessions place + the Log in bottom zone. */
  const isDemo = $derived(user?.kind === 'demo');

  interface NavItem {
    href: string;
    label: string;
    icon: 'sessions';
  }

  /**
   * REACTIVE nav labels (the locale-switch bug fix): a plain `const`
   * captured `translate($locale, …)` ONCE at mount, so switching the
   * language left «Новый Чат» untranslated until a page reload.
   * `$derived` re-runs on every `$locale` write — the labels follow the
   * switch live, like every other label in the shell.
   */
  const nav = $derived<NavItem[]>([
    { href: sessionsHref, label: translate($locale, 'nt.shell.nav.newchat'), icon: 'sessions' }
  ]);

  const path = $derived(page.url.pathname);
  const sessionsActive = $derived(path === sessionsHref);

  function isActive(href: string): boolean {
    return href === sessionsHref && sessionsActive;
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
    {#each nav as item (item.href)}
      <!-- item.href IS a resolve() result (sessionsHref above); the rule
           cannot trace through the $derived — disabled here. -->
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
          {/if}
        </span>
        <span class="label">{item.label}</span>
      </a>
    {/each}
  </nav>

  <div class="divider" role="presentation"></div>

  {#if !isDemo}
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
       icon-only mobile block is deleted). NAV REFACTOR (owner directive
       2026-12-21): the chip's button is the SETTINGS icon-button
       (→ /profile) — the Log out button lives in the hub's session-exit
       block. DEMO branch: a "Log in" button instead of the chip (opens
       /login; after login the safeNext default returns to /harness). -->
  <div class="bottom">
    {#if user?.kind === 'demo'}
      <!-- item.href IS a resolve() result (loginHref above); the rule
           cannot trace through the $derived — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="login-link" href={loginHref} onclick={() => onnavigate()}>{loginLabel}</a>
    {:else if user !== null}
      <UserChip {user} {onsettings} />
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
    /* the obsidian skin: --bg-overlay equals the sidebar surface, so the
     * hover reads on a white mix (§6's overlay hover is invisible here) */
    background: color-mix(in srgb, var(--text-primary) 6%, transparent);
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
    /* the reference's full-width OUTLINED button (2026-12-24): the
     * --nt-profile-back fill + the 1px border — the palette
     * rides the /profile tokens, the shape is unchanged. */
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-height: 36px;
    padding: 0 var(--nt-space-2);
    background: var(--nt-profile-back);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    text-decoration: none;
    font-family: var(--nt-font-sans);
    font-size: 14px;
  }
  .nav-item:hover {
    background: var(--nt-profile-badge);
    color: var(--text-primary);
  }
  .nav-item:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* the active route keeps the button's own look — the reference shows
   * NO accent edge on the outlined button (the blue inset edge is
   * retired with the skin) */
  .nav-item.active {
    color: var(--text-primary);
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
    /* the reference renders «Запросы» in sentence case — no uppercase
     * transform (owner directive 2026-12-24: ASK-Диалоги → Запросы) */
    letter-spacing: 0.04em;
    color: var(--text-secondary);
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
  /* The demo branch's bottom-zone Log in button (the same visual
   * weight as the UserChip row: full-width quiet surface link). */
  .login-link {
    display: block;
    padding: var(--nt-space-2) var(--nt-space-3);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--nt-link, var(--accent-blue)); /* white link ink on the harness */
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
