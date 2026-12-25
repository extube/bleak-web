<script lang="ts">
  /**
   * Harness shell (DESIGN §3; reworked §14.2): a collapsible left panel
   * (240px in-flow drawer at ≥768px — default open, persisted via
   * `notext.sidebar`; an off-canvas scrim drawer below 768px — always
   * starts closed) + a spacious pane. The layout owns the harness entry
   * sequence — `ensureSessionOrDemo()` once per entry (init + the
   * 2026-12-15 AUTO-DEMO) + the guard
   * (unauthenticated /harness/* → /login?next=…), the active-agent
   * resolution, the saved-sessions list of the active agent, session
   * switching/deleting and the 15 s session-list Poller (visible-tab
   * only — the Poller lives in the route file, TZ §I7). The pane content
   * (`children`) is the page's job.
   *
   * §13.3.1: the `.pane` is the scroll container (`overflow-y: auto`) —
   * the fixed/sticky left panel never scrolls away with the content (the
   * sidebar keeps 240px / 100dvh and its own internal sessions scroll).
   * §14.2.2: the drawer — an open icon button at the pane's top-left
   * slides the panel open (rendered only while closed); the panel's
   * close arrow slides it closed; Esc closes while focus is inside the
   * panel; the closed panel is inert; the mobile drawer traps focus and
   * closes on scrim click/Esc (§14.2.3). The pass-1 mobile bottom dock is
   * DELETED (§14.2.5) — the panel's bottom zone renders the desktop
   * UserChip at BOTH breakpoints (§18.4b).
   */
  import { onMount, onDestroy, tick, type Snippet } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate } from '#lib/i18n/locale';
  import {
    session,
    initSession,
    demoLogin,
    requireSessionOrRedirect
  } from '#lib/notext/session';
  import { hasCurrentConsent } from '#lib/notext/consent';
  import ConsentGate from '#lib/components/notext/consent/ConsentGate.svelte';
  import { activeAgent, initActiveAgent, setActiveAgent } from '#lib/notext/activeAgent';
  import {
    sessions,
    sessionsStatus,
    loadSessions,
    deleteDialog,
    clearSessions
  } from '#lib/notext/chatState';
  import { notext } from '#lib/notext/api';
  import { NotextNetworkError } from '@bleak/api-client/notext';
  import { Poller } from '#lib/polling/poller';
  import { readSidebarPref, writeSidebarPref } from '#lib/notext/sidebar';
 import { startAppHeight } from '#lib/notext/appHeight';
  import HarnessSidebar from '#lib/components/notext/shell/HarnessSidebar.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  let { children }: { children: Snippet } = $props();

  /**
   * BARE mode (the owner directive 2026-12-24): the /profile tree
   * mounts the shell WITHOUT the left panel — no HarnessSidebar, no
   * drawer toggle, no mobile scrim. Kit route layouts accept no props,
   * so bare mode keys on the ROUTE PATH: every /profile/* pathname
   * runs the shell bare. The boot sequence, the guard, the session
   * poller and the app-height driver stay (the pages depend on the
   * session); navigation out of the tree is the hub header's back
   * button (→ /harness) plus the per-page BackButtons. The path
   * mapping of /profile/* is untouched.
   */
  const PROFILE_ROOT = resolve('/profile');
  const isProfileRoute = $derived(
    page.url.pathname === PROFILE_ROOT || page.url.pathname.startsWith(`${PROFILE_ROOT}/`)
  );
  const isBare = $derived(isProfileRoute);

  // The 2026-12-10 route swap: /harness IS the template page now (the
  // §22-era /viewchat sandbox, self-booting, fixed-surface — it renders
  // its own HarnessSidebar). The shell (boot + guard + sidebar + pane)
  // wraps ONLY the content pages (agents / settings / token); on the
  // template route the layout renders children BARE — no boot, no poller,
  // no driver (the page owns all three). The shell boots reactively when
  // the user navigates onto a content page later in the session.
  const TEMPLATE_ROUTE = resolve('/harness');
  const isTemplateRoute = $derived(page.url.pathname === TEMPLATE_ROUTE);
  const isShellRoute = $derived(!isTemplateRoute);

  let ready = $state(false);
  let booted = $state(false);
  let bootFailed = $state(false);
  /** task 247 (compliance P0): the boot's consent gate state — true when
   * the harness entry needs the consent BEFORE the demo POST. */
  let consentNeeded = $state(false);
  let loadedAgentId = $state<string | null>(null);
  let pendingDelete = $state<{ id: string; title: string } | null>(null);

  let poller: Poller | null = null;

  const user = $derived($session?.user ?? null);
  const agent = $derived(
    ($session?.agents ?? []).find((owned) => owned.id === $activeAgent) ??
      $session?.agents[0] ??
      null
  );
  const hasAgent = $derived(agent !== null);
  const activeChatId = $derived(page.url.searchParams.get('chat'));

  /**
   * The Session (chat with agent) screen (the exact `/harness` route —
   * the `?chat=` selection rides the search params): it is a
   * fixed-viewport chat, so the pane must NOT be a scroll surface there.
   * The transcript's own `.scroller` is the ONE vertical scroll; when the
   * keyboard-shrunk shell cannot fit the fixed-height chrome (header +
   * chip row + the ≤135px composer), the overflow is clipped instead of
   * becoming a second, gesture-chainable scrollbar (the reported bug:
   * scrolling the composer scrolled the whole main block via scroll
   * chaining into the §13.3.1 pane container). Every other /harness/*
   * page (Agents, Settings, Token, Register) keeps the pane scroll — the
   * lock is route-scoped, not global. */
  const sessionsRoute = $derived(page.url.pathname === resolve('/harness'));

  const deleteTitle = $derived(translate($locale, 'nt.chat.delete.confirm.title'));
  const deleteBody = $derived(translate($locale, 'nt.chat.delete.confirm.body'));
  const deleteConfirm = $derived(translate($locale, 'nt.chat.delete.confirm.confirm'));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel'));
  const retryLabel = $derived(translate($locale, 'nt.common.retry'));
  const bootError = $derived(translate($locale, 'nt.common.error.generic'));
  const drawerOpenLabel = $derived(translate($locale, 'nt.shell.drawer.open'));
  const drawerCloseLabel = $derived(translate($locale, 'nt.shell.drawer.close'));

  // --- the collapsible drawer (DESIGN §14.2) ---------------------------------

  const DESKTOP_QUERY = '(min-width: 768px)';

  function isDesktop(): boolean {
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia(DESKTOP_QUERY).matches;
    }
    return window.innerWidth >= 768;
  }

  /**
   * The persisted desktop preference (§14.2.2): default OPEN; the stored
   * "closed" wins. On mobile the value is IGNORED and the drawer always
   * starts closed (§14.2.3). Reads once at layout init (SPA — client-only).
   */
  let sidebarOpen = $state(isDesktop() && readSidebarPref() !== 'closed');

  /** The open toggle lives at the pane's top-left while the panel is
   * closed; focus returns here on every close (§14.2.2). */
  let openToggle: HTMLButtonElement | null = $state(null);

  async function openDrawer(): Promise<void> {
    sidebarOpen = true;
    // §14.2.2: written on every toggle — DESKTOP ONLY (mobile never writes)
    if (isDesktop()) writeSidebarPref('open');
    // §14.2.2: on open, focus moves to the panel's close button
    await tick();
    document.getElementById('nt-sidebar-close')?.focus();
  }

  async function closeDrawer(): Promise<void> {
    sidebarOpen = false;
    if (isDesktop()) writeSidebarPref('closed');
    // §14.2.2: on close, focus returns to the open toggle
    await tick();
    openToggle?.focus();
  }

  /** §14.2.3: the mobile drawer overlays the content — navigation from
   * inside it (nav items, session select) must close
   * it so the destination page is visible. Desktop keeps the panel open. */
  function onShellNavigate(): void {
    if (!isDesktop() && sidebarOpen) sidebarOpen = false;
  }

  /** Esc closes the panel while focus is inside it (desktop, §14.2.2) —
   * and from anywhere on mobile (§14.2.3, the drawer overlays all). */
  function onShellKeydown(event: KeyboardEvent): void {
    if (!isShellRoute || !sidebarOpen) return;
    if (event.key === 'Escape') {
      const panel = document.getElementById('nt-sidebar');
      const focusInPanel = panel !== null && panel.contains(document.activeElement);
      if (focusInPanel || !isDesktop()) {
        event.preventDefault();
        void closeDrawer();
      }
      return;
    }
    if (event.key === 'Tab') trapTab(event);
  }

  /** §14.2.3: the mobile drawer TRAPS focus — Tab cycles within the panel. */
  function trapTab(event: KeyboardEvent): void {
    if (isDesktop()) return;
    const panel = document.getElementById('nt-sidebar');
    if (panel === null) return;
    const focusables = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    );
    if (focusables.length === 0) return;
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    const active = document.activeElement;
    if (active === null || !panel.contains(active)) {
      event.preventDefault();
      first.focus();
      return;
    }
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }


  onMount(() => {
    // the boot is REACTIVE (the $effect below): a session that lands on
    // the template route first boots only when it navigates onto a
    // content page later.
    if (isShellRoute) void boot();
  });

  // reactive shell boot: entering a content page mid-session (template →
  // agents/settings/token) boots the shell then.
  $effect(() => {
    if (!isShellRoute || booted || bootFailed) return;
    booted = true;
    void boot();
  });

  onDestroy(() => {
    poller?.stop();
    document.removeEventListener('visibilitychange', onVisibility);
    clearSessions();
  });

  /**
   * The harness entry sequence: init the session (one /api/me per entry),
   * guard (no session → /login?next=…), then resolve the active agent.
   * A network failure (the hub unreachable — NOT an auth failure, which
   * the guard handles) keeps the user here with an error card + Retry.
   */
  async function boot(): Promise<void> {
    bootFailed = false;
    // 2026-12-15 demo mode: the boot AUTO-DEMOS — no session →
    // POST /api/auth/demo (device-bound); the sign-in card appears
    // only when even the demo login failed.
    // Task 247 (compliance P0): the consent gate precedes the demo
    // POST — with no session AND no current consent, the gate renders
    // instead of the auto-demo; acceptance records the consent and
    // re-runs the boot (the POST then carries {policy_version}).
    await initSession();
    if (get(session) === null && !hasCurrentConsent()) {
      consentNeeded = true;
      return;
    }
    const ensured =
      get(session) !== null ? true : await demoLogin();
    const returnPath = page.url.pathname + page.url.search;
    if (!ensured || get(session) === null) {
      // The session is unusable — distinguish "unauthenticated" (the
      // guard redirects to /login) from "the hub is unreachable" (the
      // error card + Retry): one public health probe.
      try {
        await notext.health();
      } catch (error) {
        if (error instanceof NotextNetworkError) {
          bootFailed = true;
          return;
        }
      }
      requireSessionOrRedirect(returnPath);
      return;
    }
    // The demo route policy: demos own the sandbox agent already —
    // register/token pages are not theirs (the profile pages render
    // the demo states instead). register → the /record
    // create-agent flow; token → the profile tokens demo state.
    if (get(session)?.demo === true) {
      if (page.url.pathname === resolve('/harness/register')) {
        void goto(resolve('/record'));
        return;
      }
      if (page.url.pathname === resolve('/harness/token')) {
        void goto(resolve('/profile/account/tokens'));
        return;
      }
    }
    initActiveAgent();
    ready = true;
    // --- §22.11 (DESIGN): the intro funnel is DISABLED ------------------------
    // The pass-8 first-run intro redirect was REMOVED (owner §12.z): no
    // harness entry (post-registration landing, harness open, deep link)
    // ever navigates to the intro route — the harness behaves exactly as
    // before pass 8 in this respect. The intro code stays in the repo
    // inert (the flag module no longer drives any navigation); the route
    // itself redirects to /harness (routes/harness/intro/+page.ts).
    // Then the 15 s session-list refresh while the tab is visible (paused
    // hidden) — the shell routes' list is the CLIENT-OWNED registry
    // (owner directive 2026-12-20): a tick is a local re-read, no server
    // traffic.
    if (poller === null) {
      poller = new Poller({ intervalMs: 15000, tick: refreshSessionsIfVisible });
      poller.start();
      document.addEventListener('visibilitychange', onVisibility);
    }
  }

  /** The AgentRef the A2A surface needs (token per agent id, tenant per
   * slug) — read at tick time. */
  function agentRef(): { id: string; slug: string } | null {
    const current = agent;
    return current !== null ? { id: current.id, slug: current.slug } : null;
  }

  function refreshSessionsIfVisible(): Promise<void> {
    // the template route polls its own list (page-local) — no double poll
    if (document.visibilityState !== 'visible' || isTemplateRoute) return Promise.resolve();
    const ref = agentRef();
    if (ref === null) return Promise.resolve();
    return loadSessions(ref, { silent: true });
  }

  function onVisibility(): void {
    if (document.visibilityState === 'visible') void poller?.refresh();
  }

  // active agent → the dialogue list load (re-runs after register / switch:
  // the session store or the activeAgent store changed under it)
  $effect(() => {
    const current = agent;
    if (!ready || current === null || current.id === loadedAgentId) return;
    loadedAgentId = current.id;
    setActiveAgent(current.id);
    void loadSessions({ id: current.id, slug: current.slug });
  });

  // --- §19.2 (DESIGN §19.2, Concept §18.2): the shared --app-height driver
  // runs while the harness SHELL is mounted (the boot screens don't key the
  // gate below). The visualViewport listener writes the currently visible
  // viewport px into --app-height on the document root; the
  // `.app-shell:has(> .shell)` height gate consumes it — on a phone the
  // shell is EXACTLY the visible viewport, so when the composer keyboard
  // opens the shell shrinks to the remaining height, the composer stays
  // visible above the keyboard and the document has no overflow to pan
  // (the reported second vertical scroll disappears structurally). On
  // desktop — and whenever no keyboard is present — visualViewport.height
  // equals the layout viewport height: the rendering is byte-identical to
  // the plain 100dvh. The driver also carries the task-134 pan-suppression
  // locks (body + documentElement overflow hidden, the window pinned
  // §TWO-LEVEL CHAT (2026-12-09): the harness runs the driver in the
  // fixed-shell... no — the NO-TRANSFORM mode (`panCompensation: false`):
  // the body `translateY` compensation is RETIRED for the chat — the
  // level 2 composer's `top` (= --app-top + --app-height, the visible
  // viewport's bottom edge) IS the compensation, driven per-frame by the
  // §SELF-HEAL loop. A body transform would double-count the offset (the
  // fixed layers would anchor to the transformed body box).
  $effect(() => {
    if (bootFailed || !ready || isTemplateRoute) return;
    return startAppHeight({ panCompensation: false });
  });

  // --- session switching / deletion / settings navigation --------------------

  function selectChat(id: string): void {
    onShellNavigate();
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/harness')}?chat=${encodeURIComponent(id)}`, { replaceState: true });
  }

  function requestDelete(id: string): void {
    const entry = get(sessions).find((session) => session.id === id);
    const title =
      entry?.title && entry.title !== '' ? entry.title : id;
    pendingDelete = { id, title };
  }

  async function confirmDelete(): Promise<void> {
    const pending = pendingDelete;
    const currentAgent = agent;
    pendingDelete = null;
    if (pending === null || currentAgent === null) return;
    // CLIENT-OWNED (owner directive 2026-12-20): the tombstone delete —
    // the registry row + the transcript go (permanent on this device); a
    // reload never resurrects the dialog. Server data untouched.
    const wasActive = page.url.searchParams.get('chat') === pending.id;
    deleteDialog({ id: currentAgent.id, slug: currentAgent.slug }, pending.id);
    if (wasActive) {
      // next newest becomes active (the page auto-selects it), or state B
      void goto(resolve('/harness'), { replaceState: true });
    }
  }

  /**
   * NAV REFACTOR (owner directive 2026-12-21): the sidebar's bottom-zone
   * settings icon-button → /profile (the unified hub; the Log out button
   * lives in the hub's session-exit block).
   */
  function goProfile(): void {
    onShellNavigate();
    void goto(resolve('/profile'));
  }
</script>

<svelte:head>
  <title>{translate($locale, 'nt.shell.nav.sessions')} · notext</title>
</svelte:head>

<svelte:window onkeydown={onShellKeydown} />

{#if isTemplateRoute}
  <!-- the template route: children BARE (the page is self-booting and
       owns its own sidebar + driver + poller) -->
  {@render children()}
{:else if bootFailed}
  <div class="boot" class:nt-obsidian={!isBare}>
    <ErrorCard message={bootError} retryLabel={retryLabel} onretry={() => void boot()} />
  </div>
{:else if consentNeeded}
  <!-- task 247 (compliance P0): the entry consent gate — precedes the
       demo POST (the acceptance rides {policy_version}); acceptance
       re-runs the boot. -->
  <div class="boot" class:nt-obsidian={!isBare}>
    <ConsentGate onaccept={() => { consentNeeded = false; void boot(); }} />
  </div>
{:else if !ready}
  <div class="boot" class:nt-obsidian={!isBare} role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
  </div>
{:else}
  <!-- §14.2.2 + §18.4: the shell carries sidebar-closed so the chat
       view's header, the mobile chip row and the content pages' title
       rows can clear the open toggle (their closed clearance lives in
       this component's styles). -->
  <!-- the OBSIDIAN SKIN scopes to the harness routes only: the bare
       /profile tree (isBare) runs its own --nt-profile-* palette and
       must never inherit the remapped section-6 tokens (owner directive
       2026-12-24: "change only the /harness spaces and codes"). -->
  <div class="shell" class:nt-obsidian={!isBare} class:sidebar-closed={!sidebarOpen && !isBare}>
    {#if !isBare}
      <HarnessSidebar
        open={sidebarOpen}
        {user}
        {hasAgent}
        sessions={$sessions}
        sessionsStatus={$sessionsStatus}
        {activeChatId}
        onselect={selectChat}
        ondelete={requestDelete}
        onsettings={goProfile}
        onclose={closeDrawer}
        onnavigate={onShellNavigate}
      />
    {/if}
    <main class="pane" class:sessions={sessionsRoute} class:bare={isBare}>
      {#if !isBare && !sidebarOpen}
        <!-- §14.2.2: the open control — top-left corner of the main
             screen, rendered ONLY while the panel is closed. -->
        <button
          type="button"
          class="pane-toggle"
          aria-controls="nt-sidebar"
          aria-expanded="false"
          aria-label={drawerOpenLabel}
          title={drawerOpenLabel}
          bind:this={openToggle}
          onclick={openDrawer}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M2.5 3.5h11v9h-11zM6.5 3.5v9"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      {/if}
      {@render children()}
    </main>
    {#if !isBare && sidebarOpen}
      <!-- §14.2.3: the mobile scrim (display:none ≥768px in CSS — the
           desktop drawer is in-flow and needs no scrim). -->
      <button type="button" class="scrim" aria-label={drawerCloseLabel} onclick={closeDrawer}>
      </button>
    {/if}
  </div>
  <ConfirmDialog
    open={pendingDelete !== null}
    title={deleteTitle}
    body={deleteBody}
    confirmLabel={deleteConfirm}
    {cancelLabel}
    danger
    onconfirm={confirmDelete}
    oncancel={() => (pendingDelete = null)}
  />
{/if}

<style>
  /* §19.2 (DESIGN §19.2, Concept §18.2): the dynamic-viewport shell gate —
   * the harness root page wrapper is EXACTLY the currently visible
   * viewport. The trio is the keyboard-viewport.test.ts ordering pin
   * pattern (the later supported declaration wins): `100vh` for engines
   * without dvh, then `100dvh` (the dynamic viewport unit), then the
   * visualViewport-driven `--app-height` px the shared driver
   * (lib/notext/appHeight.ts) writes on the document root — the
   * keyboard-shrunk bound; unset elsewhere → the dvh fallback stands.
   * `min-height: 0` is the 2026-11-23 iOS correction (the layout pins
   * .app-shell { min-height: 100dvh } in routes/+layout.svelte and height
   * computes as max(min-height, height): iOS does NOT resize the layout
   * viewport on keyboard, so the pin would keep the shell un-shrunk and
   * the keyboard-shrunk --app-height would never apply).
   * The gate keys on `> .shell`, so it covers every /harness/* page
   * uniformly — it changes only the SHELL's height KEYING, not any page's
   * scroll containers (Agents/Settings keep scrolling the pane; the
   * Sessions messages area keeps its own scroller). The join flow
   * (`.app-shell > .join`) does not match it. */
  :global(.app-shell:has(> .shell)) {
    min-height: 0;
    height: 100vh;
    height: 100dvh;
    height: var(--app-height, 100dvh);
  }
  .shell {
    display: flex;
    /* §19.2 (DESIGN §19.2): the shell is EXACTLY the currently visible
     * viewport — the same trio ordering as the :has(> .shell) gate above
     * (and the join flow's wrapper gate, the repo precedent): the
     * keyboard-shrunk --app-height px wins when present; the plain 100dvh
     * is byte-identical whenever no keyboard is present (desktop and
     * devtools emulation — dvh ≡ vh there). Without this consumption the
     * shell's own 100dvh would stay full-height on iOS (the layout
     * viewport does not resize on keyboard — the exact mechanism the
     * min-height: 0 correction addresses) and the shrunk app-shell could
     * not shrink the shell (min-height: auto floors it at the content). */
    height: 100vh;
    height: 100dvh;
    height: var(--app-height, 100dvh);
    background: var(--bg-canvas);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
  }
  .pane {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    /* §13.3.1: the pane is the scroll container — the sidebar (100dvh,
     * flex: none) never scrolls away with the content. */
    overflow-y: auto;
    /* §14.2.2: the pane hosts the absolutely-positioned open toggle. */
    position: relative;
  }
  /* The Session screen's pane lock (route-scoped, see the
   * `sessionsRoute` derived): the pane is the scroll container for the
   * content pages, but the chat view owns its full height — overflow
   * clip here removes the second vertical scroll (the transcript's
   * `.scroller` remains the only one). */
  .pane.sessions {
    overflow: hidden;
  }
  /* The BARE pane (the owner directive 2026-12-24): /profile mounts the
   * shell without the left panel — the pane paints the reference
   * obsidian-slate across its full width (outside the centered column). */
  .pane.bare {
    background: var(--nt-profile-bg);
  }
  /* §14.2.2: the open toggle — top-left corner of the main screen
   * (28×28px ghost icon button per §13.0; above page content, below
   * modals). Rendered only while the panel is closed. */
  .pane-toggle {
    position: absolute;
    top: var(--nt-space-3);
    left: var(--nt-space-3);
    z-index: 20;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .pane-toggle:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .pane-toggle:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* §14.2.3: the mobile scrim under the off-canvas drawer (the
   * documented rgba exception, §2.3). Hidden ≥768px — the desktop
   * drawer is in-flow and needs no scrim. */
  .scrim {
    position: fixed;
    inset: 0;
    padding: 0;
    background: rgba(0, 0, 0, 0.5);
    border: none;
    z-index: 30;
    cursor: pointer;
    display: none;
  }
  @media (max-width: 767px) {
    .scrim {
      display: block;
    }
  }
  /* §14.2.2 + §18.4 closed-panel clearance: the chat view's AgentHeader,
   * the mobile chip row AND the content pages' title rows (.page
   * .page-title — Agents and Settings, the Sessions header mechanism
   * replicated page-agnostically) shift right of the open toggle ONLY
   * while the panel is closed, at BOTH breakpoints (the desktop 40px
   * shift mirrors the §14.2.2 asymmetry — the title row reserves the
   * toggle slot, the body keeps the §14.2.1 margins). /record is exempt
   * by construction (§18.6 — outside the harness shell). */
  .shell.sidebar-closed :global(.dialog .header),
  .shell.sidebar-closed :global(.dialog .chips),
  .shell.sidebar-closed :global(.page .page-title) {
    padding-left: calc(var(--nt-space-4) + 40px);
  }
  .boot {
    min-height: 100dvh;
    display: grid;
    place-items: center;
    padding: var(--nt-space-6);
    background: var(--bg-canvas);
    color: var(--text-primary);
  }
  .boot :global(.card) {
    max-width: 420px;
  }
  .spinner {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--border-default);
    border-top-color: var(--text-secondary);
    animation: nt-boot-spin 0.8s linear infinite;
  }
  @keyframes nt-boot-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 1.6s;
    }
  }
</style>
