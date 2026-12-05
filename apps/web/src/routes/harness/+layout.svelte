<script lang="ts">
  /**
   * Harness shell (DESIGN §3): slim left sidebar (240px → 64px icon rail
   * below 768px) + a spacious pane. The layout owns the harness entry
   * sequence — `initSession()` once per entry + the guard (unauthenticated
   * /harness/* → /login?next=…), the active-agent resolution, the saved-
   * sessions list of the active agent, session switching/deleting and the
   * 15 s session-list Poller (visible-tab only — the Poller lives in the
   * route file, TZ §I7). The pane content (`children`) is the page's job.
   *
   * §13.3.1: the `.pane` is the scroll container (`overflow-y: auto`) —
   * the fixed/sticky left panel never scrolls away with the content (the
   * sidebar keeps 240px / 100dvh and its own internal sessions scroll).
   * §13.3.3: below 768px the mobile UserDock (log-out above the avatar →
   * Settings) is bottom-centered over the content; the rail's bottom slot
   * is empty (the sidebar renders the desktop user chip only).
   */
  import { onMount, onDestroy } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate } from '#lib/i18n/locale';
  import {
    session,
    initSession,
    logoutSession,
    requireSessionOrRedirect
  } from '#lib/notext/session';
  import { activeAgent, initActiveAgent, setActiveAgent } from '#lib/notext/activeAgent';
  import {
    chats,
    chatsStatus,
    loadChats,
    refreshChats,
    deleteChatSession,
    clearChats
  } from '#lib/notext/chatState';
  import { notext } from '#lib/notext/api';
  import { NotextNetworkError } from '@bleak/api-client/notext';
  import { Poller } from '#lib/polling/poller';
  import HarnessSidebar from '#lib/components/notext/shell/HarnessSidebar.svelte';
  import UserDock from '#lib/components/notext/shell/UserDock.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  let { children } = $props();

  let ready = $state(false);
  let bootFailed = $state(false);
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

  const deleteTitle = $derived(translate($locale, 'nt.chat.delete.confirm.title'));
  const deleteBody = $derived(translate($locale, 'nt.chat.delete.confirm.body'));
  const deleteConfirm = $derived(translate($locale, 'nt.chat.delete.confirm.confirm'));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel'));
  const retryLabel = $derived(translate($locale, 'nt.common.retry'));
  const bootError = $derived(translate($locale, 'nt.common.error.generic'));

  onMount(() => {
    void boot();
  });

  onDestroy(() => {
    poller?.stop();
    document.removeEventListener('visibilitychange', onVisibility);
    clearChats();
  });

  /**
   * The harness entry sequence: init the session (one /api/me per entry),
   * guard (no session → /login?next=…), then resolve the active agent.
   * A network failure (the hub unreachable — NOT an auth failure, which
   * the guard handles) keeps the user here with an error card + Retry.
   */
  async function boot(): Promise<void> {
    bootFailed = false;
    await initSession();
    const returnPath = page.url.pathname + page.url.search;
    if (get(session) === null) {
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
    initActiveAgent();
    ready = true;
    // the 15 s session-list poll while the tab is visible (paused hidden)
    if (poller === null) {
      poller = new Poller({ intervalMs: 15000, tick: refreshChatsIfVisible });
      poller.start();
      document.addEventListener('visibilitychange', onVisibility);
    }
  }

  function refreshChatsIfVisible(): Promise<void> {
    if (document.visibilityState !== 'visible') return Promise.resolve();
    return refreshChats();
  }

  function onVisibility(): void {
    if (document.visibilityState === 'visible') void poller?.refresh();
  }

  // active agent → the session list load (re-runs after register / switch:
  // the session store or the activeAgent store changed under it)
  $effect(() => {
    const id = agent?.id ?? null;
    if (!ready || id === null || id === loadedAgentId) return;
    loadedAgentId = id;
    setActiveAgent(id);
    void loadChats(id);
  });

  // --- session switching / deletion / logout --------------------------------

  function selectChat(id: string): void {
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/harness')}?chat=${encodeURIComponent(id)}`, { replaceState: true });
  }

  function requestDelete(id: string): void {
    const chat = get(chats).find((entry) => entry.id === id);
    const title = chat?.title && chat.title !== '' ? chat.title : id;
    pendingDelete = { id, title };
  }

  async function confirmDelete(): Promise<void> {
    const pending = pendingDelete;
    const currentAgent = agent;
    pendingDelete = null;
    if (pending === null || currentAgent === null) return;
    const wasActive = page.url.searchParams.get('chat') === pending.id;
    try {
      await deleteChatSession(currentAgent.id, pending.id);
    } catch {
      return; // the refetched list still shows the row — honest failure
    }
    if (wasActive) {
      // next newest becomes active (the page auto-selects it), or state B
      void goto(resolve('/harness'), { replaceState: true });
    }
  }

  async function logout(): Promise<void> {
    await logoutSession();
    clearChats();
    loadedAgentId = null;
    void goto(resolve('/login'));
  }

  function goSettings(): void {
    void goto(resolve('/harness/settings'));
  }
</script>

<svelte:head>
  <title>{translate($locale, 'nt.shell.nav.sessions')} · notext</title>
</svelte:head>

{#if bootFailed}
  <div class="boot">
    <ErrorCard message={bootError} retryLabel={retryLabel} onretry={() => void boot()} />
  </div>
{:else if !ready}
  <div class="boot" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
  </div>
{:else}
  <div class="shell">
    <HarnessSidebar
      {user}
      {hasAgent}
      chats={$chats}
      chatsStatus={$chatsStatus}
      {activeChatId}
      onselect={selectChat}
      ondelete={requestDelete}
      onlogout={logout}
    />
    <main class="pane">
      {@render children()}
    </main>
    {#if user !== null}
      <!-- §13.3.3: mobile-only (desktop hides it) — log-out above the avatar -->
      <UserDock {user} onlogout={logout} onsettings={goSettings} />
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
  .shell {
    display: flex;
    height: 100dvh;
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
