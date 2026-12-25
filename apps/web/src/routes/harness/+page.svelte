<script lang="ts">
  /**
   * /harness — the ask-dialogue surface WITH THE REAL A2A INTERACTIONS
   * (owner directive 2026-12-20 — the TWO-OWNER SPLIT: the dialog list
   * + transcripts live in localStorage per agent (lib/notext/
   * dialogStore); the server task store is never the source of chat
   * content; dialog turns are STATELESS whole-history sends):
   *
   * - the boot: ensureSessionOrDemo (init + the AUTO-DEMO + the health
   *   probe) → the agent resolution (activeAgent) → loadSessions (the
   *   REGISTRY read; the one-time migration seeds it when absent) —
   *   NO 15 s list poller (the registry IS the store; nothing to poll);
   * - the states: boot / sign-in (no session — a card linking to
   *   /login?next=%2Fharness; the login's safeNext whitelist carries
   *   /harness) / A (no agent → the register card) / C (the dialog) /
   *   list-error;
   * - the LEFT PANEL: the harness shell's session sidebar (the shared
   *   SessionList rows over the registry): desktop ≥768px an in-flow
   *   240px column with the persisted open/closed preference (the SAME
   *   notext.sidebar key as the harness shell, lib/notext/sidebar); below
   *   768px the off-canvas drawer + scrim (the §14.2.3 pattern, Esc +
   *   focus trap). Select → ?chat= (the dialog id deep link), "New chat"
   *   → the no-param view (a fresh dialog id is created CLIENT-side and
   *   rides the send as contextId), delete → the kit ConfirmDialog →
   *   the TOMBSTONE delete (registry + transcript — permanent on this
   *   device; the server keeps no content to delete).
   * - the send: STREAM-FIRST (§26.1) with the ONE sync fallback —
   *   dialogStream (POST /a2a/{slug} message/stream, NO skill field,
   *   metadata.history = the WHOLE prior transcript) → phase/delta feed
   *   the pending bubble → done carries the reply in the task's
   *   history ([user, agent]) → appended to the LOCAL transcript; an
   *   error frame inline; a START failure → ONE dialogSync fallback
   *   (message/send). The state rides the MODULE-SCOPED stream store
   *   (lib/notext/stream.ts — the switch-away survival).
   * - the transcript: the LOCAL transcript store (the ONLY content
   *   source) read chronologically through buildTranscript.
   * - the quota: GET /api/me's usage block → the AgentHeader's burned-
   *   limit bar + the attention line (the live countdown) on quota
   *   errors; refreshed after every send completion.
   * - the token: getAgentToken per agent — a 401 flips the header chip
   *   invalid + the Settings deep-link banner (/harness/settings#token —
   *   the tokens live in the old harness).
   *
   * DESIGN (the template, keyboard-proven): ONE fixed surface spanning
   * visible-top → keyboard-top (top = --app-top, bottom = --app-kb, the
   * §19.2 driver in the no-transform mode + the self-heal loop), now a
   * flex ROW: the left session panel + the chat column, the
   * harness components (AgentHeader / MessageTurn / ToolCallRow /
   * ThinkingIndicator / Composer), the transparent
   * background on the harness canvas, the scroller paddings, the
   * no-scroll document pin, the overscroll lock, the resize autoscroll.
   */
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import {
    session,
    initSession,
    demoLogin,
    refreshQuotaUsage,
    quotaUsage
  } from '#lib/notext/session';
  import { hasCurrentConsent } from '#lib/notext/consent';
  import ConsentGate from '#lib/components/notext/consent/ConsentGate.svelte';
  import { activeAgent, initActiveAgent, setActiveAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import {
    NotextApiError,
    NotextNetworkError,
    type A2aHistoryEntry,
    type A2aTask,
    type AskMessage
  } from '@bleak/api-client/notext';
  import { getAgentToken } from '#lib/notext/agentTokens';
  import { agentAddressUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import { startAppHeight } from '#lib/notext/appHeight';
  import {
    sessions,
    sessionsStatus,
    loadSessions,
    refreshSessions,
    deleteDialog,
    type AgentRef
  } from '#lib/notext/chatState';
  import {
    appendMessage,
    createDialog,
    getTranscript,
    removeLastMessage
  } from '#lib/notext/dialogStore';
  import { readSidebarPref, writeSidebarPref } from '#lib/notext/sidebar';
  import HarnessSidebar from '#lib/components/notext/shell/HarnessSidebar.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';
  import { tick } from 'svelte';
  import { buildTranscript, type TranscriptTurn } from '#lib/notext/toolcalls';
  import {
    streamState,
    streamFinished,
    streamBegin,
    streamStart,
    streamPhase,
    streamDelta,
    streamEnd,
    type StreamFinished
  } from '#lib/notext/stream';
  import AgentHeader from '#lib/components/notext/sessions/AgentHeader.svelte';
  import ChatEmptyState from '#lib/components/notext/sessions/ChatEmptyState.svelte';
  // 2026-12-10 owner request (round 3): the New-chat intro's image is the
  // searching agent artwork (replacing the answer-agent) — imported for
  // the hashed asset URL (the asset is cropped to a square, 1:1 kept)
  import searchAgent from '#lib/assets/search-agent.png';
  import { emptyStateCaptionParts } from '#lib/notext/emptyStateCopy';
  import MessageTurn from '#lib/components/notext/sessions/MessageTurn.svelte';
  import ToolCallRow from '#lib/components/notext/sessions/ToolCallRow.svelte';
  import ThinkingIndicator from '#lib/components/notext/sessions/ThinkingIndicator.svelte';
  import Composer from '#lib/components/notext/sessions/Composer.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import GithubSignInButton from '#lib/components/notext/login/GithubSignInButton.svelte';

  const registerRoute = resolve('/record');
  const tokensHref = resolve('/profile/account/tokens');
  const loginHref = `${resolve('/login')}?next=${encodeURIComponent('/harness')}`;

  // --- the template machinery (the keyboard-proof surface) --------------

  $effect(() => {
    return startAppHeight({ panCompensation: false });
  });

  // §NO-SCROLL: the document height = the visual viewport (the scrollable
  // range disappears — a swipe moves nothing).
  $effect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev: [string, string, string] = [
      html.style.height ?? '',
      body.style.height ?? '',
      body.style.minHeight ?? ''
    ];
    html.style.height = 'var(--app-height, 100dvh)';
    body.style.height = 'var(--app-height, 100dvh)';
    body.style.minHeight = '0';
    return () => {
      html.style.height = prev[0];
      body.style.height = prev[1];
      body.style.minHeight = prev[2];
    };
  });

  // §AUTOSCROLL (2026-12-10 rework): the messages scroll to the BOTTOM on
  // BOTH triggers — the content growing (new turns, the streaming
  // deltas) AND the surface resizing (the keyboard open/close). The
  // ResizeObserver alone can't see content growth (the block's box
  // doesn't change when the list overflows inside), so the observer only
  // bumps a tick and the tracked effect below owns the scroll.
  let redEl: HTMLDivElement | null = null;
  let messagesEl: HTMLDivElement | null = null;
  let resizeTick = $state(0);
  $effect(() => {
    const red = redEl;
    if (red === null) return;
    const observer = new ResizeObserver(() => {
      resizeTick += 1;
    });
    observer.observe(red);
    return () => observer.disconnect();
  });
  $effect(() => {
    // the tracked reads: the resize tick + the content (the turns list,
    // the streaming text/phase) — any change scrolls to the bottom. The
    // scroll lands TWO FRAMES LATE on resize ticks: iOS's scroll
    // anchoring + the focus adjustments run right after the layout
    // change and would override a same-tick assignment (the owner's
    // report: with the keyboard open the list didn't reach the bottom).
    void resizeTick;
    const turnList = visibleTurns;
    const pending = pendingAgent;
    void turnList.length;
    void pending?.text;
    void pending?.label;
    const msg = messagesEl;
    if (msg === null) return;
    msg.scrollTop = msg.scrollHeight; // the content path: immediate
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        msg.scrollTop = msg.scrollHeight; // the resize path: post-settle
      });
    });
  });

  // --- the boot (the harness layout's boot, page-local) -----------------

  let ready = $state(false);
  let bootFailed = $state(false);
  let consentNeeded = $state(false);
  let loadedAgentId: string | null = null;
  /** The open dialogue's contextId (the transcript effect's guard) —
   * declared BEFORE the activeChatId derivation: an OPEN dialogue stays
   * open even while the sessions list reloads (the flicker guard). */
  let loadedChatId = $state<string | null>(null);

  /** The consent gate's continue: the acceptance is recorded by the
   * gate itself; re-run this boot (the demo POST now carries the
   * policy version). */
  function acceptConsent(): void {
    consentNeeded = false;
    void (async () => {
      const ensured = get(session) !== null ? true : await demoLogin();
      if (!ensured) {
        try {
          await notext.health();
        } catch (error) {
          if (error instanceof NotextNetworkError) bootFailed = true;
        }
      } else {
        initActiveAgent();
      }
      ready = true;
    })();
  }

  onMount(async () => {
    // 2026-12-15 demo mode: the boot AUTO-DEMOS — no session →
    // POST /api/auth/demo (device-bound). The sign-in card appears
    // only when even the demo login failed (capacity / limiter); the
    // health probe splits that from "the hub is unreachable" (the
    // error card).
    // Task 247 (compliance P0): the consent gate precedes the demo
    // POST — with no session AND no current consent, the gate renders
    // instead of the auto-demo; acceptance records the consent and
    // re-runs this boot.
    await initSession();
    if (get(session) === null && !hasCurrentConsent()) {
      consentNeeded = true;
      ready = true;
      return;
    }
    const ensured =
      get(session) !== null ? true : await demoLogin();
    if (!ensured) {
      try {
        await notext.health();
      } catch (error) {
        if (error instanceof NotextNetworkError) bootFailed = true;
      }
      ready = true;
      return;
    }
    initActiveAgent();
    ready = true;
    // the 15 s session-list poller is GONE (owner directive 2026-12-20):
    // the dialog list lives in the client-owned registry — the registry
    // IS the store, there is nothing to poll. (The layout's poller only
    // serves the shell routes' panels.)
  });

  // --- the agent + the three states -------------------------------------

  const agent = $derived(
    ($session?.agents ?? []).find((owned) => owned.id === $activeAgent) ??
      $session?.agents[0] ??
      null
  );
  const agentName = $derived(
    agent?.name && agent.name !== '' ? agent.name : (agent?.slug ?? '')
  );

  const routeChat = $derived(page.url.searchParams.get('chat'));
  // THE FLICKER GUARD (2026-12-19 owner report): the ?chat= deep link is
  // the dialogue handle — validated against the sessions list, but an
  // OPEN dialogue (loadedChatId) stays open even while the list reloads
  // or a hiccup momentarily drops the row. The intro only wins when
  // there is genuinely no ?chat= (the new-chat view).
  const activeChatId = $derived(
    routeChat !== null &&
      ($sessions.some((entry) => entry.id === routeChat) || loadedChatId === routeChat)
      ? routeChat
      : null
  );

  const stage = $derived.by<
    'A' | 'C' | 'boot' | 'boot-error' | 'consent' | 'sign-in' | 'list-error'
  >(() => {
    if (!ready) return 'boot';
    if (bootFailed) return 'boot-error';
    if (consentNeeded) return 'consent';
    if ($session === null) return 'sign-in';
    if (agent === null) return 'A';
    if ($sessionsStatus === 'loading') return 'boot';
    if ($sessionsStatus === 'error' && $sessions.length === 0 && routeChat === null) {
      return 'list-error';
    }
    return 'C';
  });

  // active agent → the dialogues load (re-runs after register / switch)
  $effect(() => {
    const current = agent;
    if (!ready || current === null || current.id === loadedAgentId) return;
    loadedAgentId = current.id;
    setActiveAgent(current.id);
    void loadSessions({ id: current.id, slug: current.slug });
  });

  // --- the transcript ----------------------------------------------------
  // CLIENT-OWNED (owner directive 2026-12-20): a dialogue = one dialog id
  // (the A2A contextId); the transcript is the LOCAL transcript store
  // (lib/notext/dialogStore — the ONLY content source) read
  // chronologically through buildTranscript. The server is never
  // consulted for content.

  let turns = $state<TranscriptTurn[]>([]);
  let transcriptError = $state(false);
  // loadedChatId is declared at the top (the flicker guard above)

  async function loadTranscript(contextId: string): Promise<void> {
    if (agent === null) return;
    const ref: AgentRef = { id: agent.id, slug: agent.slug };
    transcriptError = false;
    // the local transcript → AskMessage rows (buildTranscript's input)
    const merged: AskMessage[] = getTranscript(ref, contextId).map((entry, index) => ({
      id: `${contextId}-${index}`,
      role: entry.role,
      content: entry.text
    }));
    if (loadedChatId !== contextId) return; // switched away mid-flight
    turns = buildTranscript(merged);
    if (
      pendingUser !== null &&
      pendingChatId === contextId &&
      turns.some((turn) => turn.kind === 'user' && turn.content === pendingUser)
    ) {
      pendingUser = null;
      pendingChatId = null;
    }
  }

  $effect(() => {
    const chatId = activeChatId;
    if (chatId === null) {
      if (loadedChatId !== null) {
        loadedChatId = null;
        turns = [];
        transcriptError = false;
      }
      return;
    }
    if (chatId === loadedChatId) return;
    loadedChatId = chatId;
    void loadTranscript(chatId);
  });

  // --- the optimistic pendingUser driver ---------------------------------

  // THE DEMO LANDS DIRECTLY IN THE DIALOG (owner directive 2026-12-15,
  // completed 2026-12-19): a demo has NO sidebar to pick a dialogue
  // from — re-entering /harness without ?chat= used to strand them on
  // the intro between visits. Auto-open the NEWEST dialogue once per
  // mount; an explicit "New dialogue" click (the nav item, the same
  // mount) keeps the intro — the once-flag blocks the re-open.
  let demoAutoOpened = false;
  $effect(() => {
    const current = agent;
    if (!ready || current === null || $session?.demo !== true) return;
    if (routeChat !== null || pendingUser !== null || busy) return;
    if ($sessionsStatus !== 'ready' || $sessions.length === 0) return;
    if (demoAutoOpened) return;
    demoAutoOpened = true;
    const newest = $sessions[0];
    if (newest === undefined) return;
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/harness')}?chat=${encodeURIComponent(newest.id)}`, {
      replaceState: true
    });
  });

  let pendingUser = $state<string | null>(null);
  let pendingChatId = $state<string | null>(null);

  // --- the new-chat intro backdrop (the empty-state caption block) --------

  // §20.3/§22.4.4: the caption's head/lead/outro parts (the {question}
  // slot lives in the component — ONE random pick per mount, rotating
  // every 10 s). The intro renders ONLY in the New chat view (no ?chat=)
  // and hides the moment any turn (persisted or optimistic) exists.
  const emptyParts = $derived(emptyStateCaptionParts($locale, agentName));
  const introVisible = $derived(
    stage === 'C' && agent !== null && !transcriptError && pendingUser === null && activeChatId === null
  );

  // --- the §26.1 streaming pending-agent bubble --------------------------

  /** `phase` tool → the i18n key; an unknown tool value → null (the
   * generic "thinking…"). */
  const PHASE_KEYS: Record<string, MessageKey> = {
    search_contacts: 'nt.chat.phase.search_contacts',
    networking: 'nt.chat.phase.networking',
    contact_agent: 'nt.chat.phase.contact_agent'
  };

  const pendingAgent = $derived.by<{ text: string | null; label: string | null } | null>(() => {
    const stream = $streamState;
    if (!stream.sending) return null;
    if (stream.contextId !== null && activeChatId !== null && stream.contextId !== activeChatId) {
      return null; // switched away mid-stream
    }
    const key = stream.phase !== null ? PHASE_KEYS[stream.phase] : undefined;
    return {
      text: stream.text !== '' ? stream.text : null,
      label: key !== undefined ? translate($locale, key) : null
    };
  });

  const busy = $derived($streamState.sending);

  // --- §QUOTA ------------------------------------------------------------

  const quotaPercent = $derived.by<number | null>(() => {
    const q = $quotaUsage;
    if (q === null || q.limitNano <= 0) return null;
    return Math.min(100, Math.round((q.costNano / q.limitNano) * 100));
  });

  const visibleTurns = $derived.by<TranscriptTurn[]>(() => {
    if (pendingUser === null) return [...turns];
    if (pendingChatId !== null && activeChatId !== null && pendingChatId !== activeChatId) {
      return [...turns];
    }
    if (turns.some((turn) => turn.kind === 'user' && turn.content === pendingUser)) {
      return [...turns];
    }
    return [...turns, { kind: 'user', id: 'pending-user', content: pendingUser }];
  });

  // --- connection + the header link --------------------------------------

  type Connection = 'connected' | 'invalid' | 'suspended' | 'none';
  let connection = $state<Connection>('none');
  let headerUrl = $state<string | null>(null);

  async function checkConnection(): Promise<void> {
    if (agent === null) {
      connection = 'none';
      return;
    }
    const token = getAgentToken(agent.id);
    if (token === null) {
      connection = 'none';
      return;
    }
    try {
      await notext.getAgent(agent.id, token);
      connection = 'connected';
    } catch (error) {
      if (error instanceof NotextApiError && error.status === 401) connection = 'invalid';
      else if (error instanceof NotextApiError && error.status === 403) connection = 'suspended';
    }
  }

  $effect(() => {
    const currentAgent = agent;
    if (currentAgent === null) {
      headerUrl = null;
      connection = 'none';
      return;
    }
    headerUrl = agentAddressUrl(currentAgent.slug, MODE);
    connection = 'none';
    void checkConnection();
  });

  // --- the left panel (the harness shell's session sidebar, template-     ---
  // --- scoped): desktop ≥768px an in-flow 240px column; below 768px the   ---
  // --- same panel is an off-canvas drawer closed by default (§14.2.3).    ---

  const DESKTOP_QUERY = '(min-width: 768px)';
  function isDesktop(): boolean {
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia(DESKTOP_QUERY).matches;
    }
    return window.innerWidth >= 768;
  }

  /** The persisted desktop preference (§14.2.2, the SAME notext.sidebar
   * key as the harness shell): default OPEN; the stored "closed" wins.
   * On mobile the value is IGNORED — the drawer always starts closed. */
  let sidebarOpen = $state(isDesktop() && readSidebarPref() !== 'closed');

  /** The open toggle lives at the chat header's left while the panel is
   * closed; focus returns here on every close (§14.2.2). */
  let openToggle: HTMLButtonElement | null = $state(null);

  async function openDrawer(): Promise<void> {
    sidebarOpen = true;
    // written on every toggle — DESKTOP ONLY (mobile never writes)
    if (isDesktop()) writeSidebarPref('open');
    await tick();
    document.getElementById('nt-sidebar-close')?.focus();
  }

  async function closeDrawer(): Promise<void> {
    sidebarOpen = false;
    if (isDesktop()) writeSidebarPref('closed');
    await tick();
    openToggle?.focus();
  }

  /** The mobile drawer overlays the content — selecting from inside it
   * closes it so the dialog is visible. Desktop keeps the panel open. */
  function onPanelNavigate(): void {
    if (!isDesktop() && sidebarOpen) sidebarOpen = false;
  }

  /** Esc closes the panel while focus is inside it (desktop) — and from
   * anywhere on mobile (the drawer overlays all). */
  function onPageKeydown(event: KeyboardEvent): void {
    if (!sidebarOpen) return;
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

  /** The mobile drawer TRAPS focus — Tab cycles within the panel. */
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

  // --- the panel actions: select / confirm-guarded delete / logout -------

  function selectChat(id: string): void {
    onPanelNavigate();
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/harness')}?chat=${encodeURIComponent(id)}`, { replaceState: true });
  }

  let pendingDelete: { id: string; title: string } | null = $state(null);
  const deleteTitle = $derived(translate($locale, 'nt.chat.delete.confirm.title'));
  const deleteBody = $derived(translate($locale, 'nt.chat.delete.confirm.body'));
  const deleteConfirm = $derived(translate($locale, 'nt.chat.delete.confirm.confirm'));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel'));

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
    // CLIENT-OWNED (2026-12-20): the delete is REAL on this device — the
    // registry tombstone + the transcript removal (dialogStore), so the
    // dialog never reappears across reloads. The server data is
    // untouched (the stateless server keeps no content to delete).
    const wasActive = routeChat === pending.id;
    deleteDialog({ id: currentAgent.id, slug: currentAgent.slug }, pending.id);
    if (wasActive) {
      // next newest becomes active (no ?chat= → the new-chat view)
      void goto(resolve('/harness'), { replaceState: true });
    }
  }

  /**
   * NAV REFACTOR (owner directive 2026-12-21): the panel's bottom-zone
   * settings icon-button → /profile (the unified hub; the Log out
   * button lives in the hub's session-exit block).
   */
  function goProfile(): void {
    onPanelNavigate();
    void goto(resolve('/profile'));
  }

  // --- the errors ---------------------------------------------------------

  let sendError = $state<'llm' | 'token' | 'quota' | 'generic' | null>(null);
  let errorDetail = $state('');
  let lastSent: string | null = null;
  let composerValue = $state('');

  const sendErrorText = $derived.by(() => {
    if (sendError === 'llm') return translate($locale, 'nt.chat.error.llm');
    if (sendError === 'token') return translate($locale, 'nt.chat.error.token');
    if (sendError === 'generic') {
      return errorDetail !== ''
        ? translate($locale, 'nt.common.error.unexpected', { message: errorDetail })
        : translate($locale, 'nt.common.error.generic');
    }
    return '';
  });

  // §QUOTA attention line (the live countdown to the midnight-UTC renewal)
  let quotaClock = $state(Date.now());
  $effect(() => {
    if (sendError !== 'quota') return;
    const timer = setInterval(() => (quotaClock = Date.now()), 1000);
    return () => clearInterval(timer);
  });
  const quotaMsLeft = $derived.by(() => {
    const now = new Date(quotaClock);
    const next = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
    );
    return Math.max(0, next.getTime() - now.getTime());
  });
  const quotaCountdown = $derived.by(() => {
    const total = Math.floor(quotaMsLeft / 1000);
    const hh = String(Math.floor(total / 3600)).padStart(2, '0');
    const mm = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
    const ss = String(total % 60).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  });
  const quotaHead = $derived(
    quotaMsLeft > 0
      ? translate($locale, 'nt.chat.error.quota.head')
      : translate($locale, 'nt.chat.error.quota.day')
  );
  const quotaLine = $derived(
    quotaMsLeft > 0
      ? translate($locale, 'nt.chat.error.quota.line', { time: quotaCountdown })
      : ''
  );

  /**
   * The A2A ask-failure classification (2026-12-19): the ask loop surfaces
   * everything as the internal RPC code — the distinguishing signal is the
   * MESSAGE ("daily token quota exceeded — renews at midnight UTC" /
   * "LLM reply failed: …" / "model returned an empty reply"). Transport
   * failures keep the HTTP mapping (401 → the token banner).
   */
  function classifyAskFailure(message: string): 'llm' | 'quota' | null {
    if (/daily token quota exceeded/i.test(message)) return 'quota';
    if (/LLM reply failed|model returned an empty reply|model is unreachable/i.test(message)) {
      return 'llm';
    }
    return null;
  }

  function mapSendError(error: unknown): 'llm' | 'token' | 'quota' | 'generic' {
    if (error instanceof NotextApiError) {
      if (error.status === 401) {
        connection = 'invalid';
        return 'token';
      }
      const byMessage = classifyAskFailure(error.message);
      if (byMessage !== null) return byMessage;
      if (error.status === 502) return 'llm';
      errorDetail = error.message;
      return 'generic';
    }
    errorDetail = '';
    return 'generic';
  }

  type DeliverOutcome =
    | { kind: 'done'; contextId: string; taskId: string | null; reply: string | null }
    | { kind: 'error-frame'; code: string; message: string; contextId: string | null }
    | { kind: 'fallback-ok'; contextId: string; taskId: string | null; reply: string | null }
    | { kind: 'failed'; error: unknown; contextId: string | null };

  /**
   * Extract the agent reply from the completed task's response history —
   * the stateless server builds the pair [user question, agent reply] in
   * memory and returns it in `history`; the LAST agent entry's text is
   * the reply. null when the task carries no agent turn (a failed
   * generation) — nothing is appended locally then.
   */
  function replyFromHistory(task: A2aTask): string | null {
    const history = task.history ?? [];
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const entry = history[i];
      if (entry === undefined || entry.role !== 'agent') continue;
      const text = (entry.parts ?? [])
        .filter((part) => part.kind === 'text' && typeof part.text === 'string')
        .map((part) => part.text ?? '')
        .join('\n')
        .trim();
      return text !== '' ? text : null;
    }
    return null;
  }

  /**
   * The stream-first deliver (DESIGN §26.1, the STATELESS dialog turn —
   * owner directive 2026-12-20): dialogStream → phase/delta feed the
   * pending bubble; the `done` task carries the dialogue's contextId AND
   * the reply ([user, agent] in its history). ONE dialogSync fallback on
   * a START failure (non-2xx / not-SSE) or a drop before done — no
   * retry loops. `history` = the ENTIRE prior transcript, oldest first,
   * EXCLUDING the current message ([] for a fresh dialog).
   */
  async function deliver(
    agentSlug: string,
    agentToken: string,
    message: string,
    history: A2aHistoryEntry[],
    contextId: string | undefined
  ): Promise<DeliverOutcome> {
    let finished = false;
    let appErrorCode: string | null = null;
    let appErrorMessage = '';
    /** The done-task capture — a holder object (a `let x: T | null = null`
     * would flow-narrow to `never`: TS can't see the callback assignment). */
    const captured: { contextId?: string; taskId?: string; reply?: string | null } = {};
    let failedKind: 'llm' | 'token' | 'quota' | 'generic' = 'generic';
    try {
      await notext.dialogStream(agentSlug, agentToken, message, history, contextId, {
        onPhase: (tool) => {
          streamPhase(tool);
        },
        onDelta: (text) => {
          streamDelta(text);
        },
        onDone: (task) => {
          finished = true;
          captured.contextId = task.contextId;
          captured.taskId = task.id;
          captured.reply = replyFromHistory(task);
        },
        onError: (code, message) => {
          appErrorCode = code;
          appErrorMessage = message;
        }
      });
    } catch {
      // START failure or a drop before done — the ONE sync fallback below
    }
    let outcome: DeliverOutcome;
    if (finished && captured.contextId !== undefined) {
      outcome = {
        kind: 'done',
        contextId: captured.contextId,
        taskId: captured.taskId ?? null,
        reply: captured.reply ?? null
      };
    } else if (appErrorCode !== null) {
      outcome = {
        kind: 'error-frame',
        code: appErrorCode,
        message: appErrorMessage,
        contextId: contextId ?? null
      };
    } else {
      try {
        const task = await notext.dialogSync(agentSlug, agentToken, message, history, contextId);
        outcome = {
          kind: 'fallback-ok',
          contextId: task.contextId,
          taskId: task.id,
          reply: replyFromHistory(task)
        };
      } catch (error) {
        outcome = { kind: 'failed', error, contextId: contextId ?? null };
        failedKind = mapSendError(error);
      }
    }
    streamFinished.set({
      contextId:
        outcome.kind === 'done' || outcome.kind === 'fallback-ok'
          ? outcome.contextId
          : contextId ?? null,
      outcome: outcome.kind,
      ...(outcome.kind === 'error-frame' ? { code: outcome.code, message: outcome.message } : {}),
      ...(outcome.kind === 'failed' ? { kind: failedKind } : {})
    });
    return outcome;
  }

  $effect(() => {
    const fin: StreamFinished | null = $streamFinished;
    if (fin === null) return;
    // The fresh-dialogue flight (contextId null) handles its own reload —
    // the context only exists once `done` arrived. The effect serves the
    // ACTIVE dialogue (including the switched-back-while-streaming case).
    if (fin.contextId === null || fin.contextId !== activeChatId) return;
    streamFinished.set(null);
    void refreshQuotaUsage();
    if (fin.outcome === 'error-frame') {
      const byMessage = classifyAskFailure(fin.message ?? '');
      sendError =
        byMessage === 'quota' ? 'quota' : byMessage === 'llm' ? 'llm' : 'generic';
      errorDetail = fin.message ?? '';
      pendingUser = null;
      pendingChatId = null;
      void loadTranscript(fin.contextId).catch(() => {});
      refreshSessionsFromRegistry();
      return;
    }
    if (fin.outcome === 'failed') {
      sendError = fin.kind ?? 'generic';
      pendingUser = null;
      pendingChatId = null;
      void loadTranscript(fin.contextId).catch(() => {});
      return;
    }
    void loadTranscript(fin.contextId);
    refreshSessionsFromRegistry();
  });

  /** The registry IS the store — a finished flight's list refresh is a
   * local re-read (no refetch exists). */
  function refreshSessionsFromRegistry(): void {
    const current = agent;
    if (current === null) return;
    refreshSessions({ id: current.id, slug: current.slug });
  }

  /**
   * The send into an OPEN dialog (CLIENT-OWNED, 2026-12-20): the user
   * message is appended to the LOCAL transcript FIRST; the ENTIRE prior
   * transcript rides metadata.history (EXCLUDING the current message);
   * the reply comes from the response history and is appended locally
   * immediately. A failed send rolls the optimistic append back (the
   * retry re-appends cleanly).
   */
  async function send(message: string): Promise<void> {
    if (agent === null || busy) return;
    if (activeChatId === null) {
      await createFirst(message);
      return;
    }
    const currentAgent = agent;
    const contextId = activeChatId;
    const token = getAgentToken(currentAgent.id);
    if (token === null) {
      connection = 'none';
      sendError = 'token';
      return;
    }
    const ref: AgentRef = { id: currentAgent.id, slug: currentAgent.slug };
    sendError = null;
    errorDetail = '';
    lastSent = message;
    pendingUser = message;
    pendingChatId = contextId;
    streamBegin();
    streamStart(contextId);
    const prior = getTranscript(ref, contextId).map((entry) => ({
      role: entry.role,
      text: entry.text
    }));
    appendMessage(ref, contextId, { role: 'user', text: message, at: Date.now() });
    const outcome = await deliver(currentAgent.slug, token, message, prior, contextId);
    if (outcome.kind === 'done' || outcome.kind === 'fallback-ok') {
      if (outcome.reply !== null) {
        appendMessage(ref, outcome.contextId, {
          role: 'agent',
          text: outcome.reply,
          at: Date.now()
        });
      }
      await loadTranscript(outcome.contextId);
      refreshSessionsFromRegistry();
      composerValue = '';
      lastSent = null;
      pendingUser = null;
      pendingChatId = null;
    } else if (outcome.kind === 'error-frame') {
      const byMessage = classifyAskFailure(outcome.message);
      sendError =
        byMessage === 'quota' ? 'quota' : byMessage === 'llm' ? 'llm' : 'generic';
      errorDetail = outcome.message;
      removeLastMessage(ref, contextId, 'user'); // the optimistic append rolls back
      pendingUser = null;
      pendingChatId = null;
      await loadTranscript(contextId).catch(() => {});
    } else {
      sendError = mapSendError(outcome.error);
      removeLastMessage(ref, contextId, 'user'); // the optimistic append rolls back
      pendingUser = null;
      pendingChatId = null;
      await loadTranscript(contextId).catch(() => {});
    }
    streamEnd();
  }

  function retry(): void {
    if (lastSent === null || busy) return;
    void send(lastSent);
  }

  /**
   * The fresh-dialogue flight (CLIENT-OWNED, 2026-12-20): the dialog id
   * is created CLIENT-SIDE (crypto.randomUUID) and rides the request as
   * the contextId — the response's contextId CONFIRMS it. No server
   * call up front; the reply is appended to the local transcript on
   * done and the page lands on ?chat=<dialogId>.
   */
  async function createFirst(message: string): Promise<void> {
    if (agent === null || busy) return;
    const currentAgent = agent;
    const token = getAgentToken(currentAgent.id);
    if (token === null) {
      connection = 'none';
      sendError = 'token';
      return;
    }
    const ref: AgentRef = { id: currentAgent.id, slug: currentAgent.slug };
    sendError = null;
    errorDetail = '';
    lastSent = message;
    pendingUser = message;
    pendingChatId = null;
    streamBegin();
    const dialogId = createDialog(ref);
    appendMessage(ref, dialogId, { role: 'user', text: message, at: Date.now() });
    streamStart(dialogId);
    pendingChatId = dialogId;
    let freshContext: string | null = null;
    try {
      const outcome = await deliver(currentAgent.slug, token, message, [], dialogId);
      if (outcome.kind === 'done' || outcome.kind === 'fallback-ok') {
        freshContext = outcome.contextId;
        if (freshContext !== dialogId) {
          // the server assigned a different contextId: the local dialog
          // moves under the confirmed id (the request's id is dropped)
          const entries = getTranscript(ref, dialogId);
          deleteDialog(ref, dialogId);
          for (const entry of entries) {
            appendMessage(ref, freshContext, entry);
          }
          pendingChatId = freshContext;
          streamStart(freshContext);
        }
        if (outcome.reply !== null) {
          appendMessage(ref, freshContext, {
            role: 'agent',
            text: outcome.reply,
            at: Date.now()
          });
        }
        await loadTranscript(freshContext);
        refreshSessionsFromRegistry();
        composerValue = '';
        lastSent = null;
        if (page.url.pathname === '/harness' && page.url.searchParams.get('chat') === null) {
          // eslint-disable-next-line svelte/no-navigation-without-resolve
          await goto(`${resolve('/harness')}?chat=${encodeURIComponent(freshContext)}`, {
            replaceState: true
          });
        }
      } else if (outcome.kind === 'error-frame') {
        const byMessage = classifyAskFailure(outcome.message);
        sendError =
          byMessage === 'quota' ? 'quota' : byMessage === 'llm' ? 'llm' : 'generic';
        errorDetail = outcome.message;
      } else {
        sendError = mapSendError(outcome.error);
      }
      if (freshContext === null) {
        // the flight failed — the pending bubble goes and the never-used
        // dialog is removed entirely (tombstone + transcript)
        pendingUser = null;
        pendingChatId = null;
        removeLastMessage(ref, dialogId, 'user');
        deleteDialog(ref, dialogId);
        refreshSessions(ref);
      }
    } catch (error) {
      sendError = mapSendError(error);
      pendingUser = null;
      pendingChatId = null;
      removeLastMessage(ref, dialogId, 'user');
      deleteDialog(ref, dialogId);
      refreshSessions(ref);
    } finally {
      streamEnd();
    }
  }

  // --- the chip row -------------------------------------------------------

  const retryLabel = $derived(translate($locale, 'nt.chat.error.retry'));
  const transcriptErrorText = $derived(translate($locale, 'nt.chat.transcript.error'));
  const listErrorText = $derived(translate($locale, 'nt.harness.sessions.error'));
  const settingsLink = $derived(translate($locale, 'nt.shell.nav.settings'));

</script>

<svelte:window onkeydown={onPageKeydown} />

{#if stage === 'A'}
  <section class="stateA nt-obsidian">
    <div class="card">
      <h1>{translate($locale, 'nt.harness.empty.title')}</h1>
      <p class="desc">{translate($locale, 'nt.harness.empty.desc')}</p>
      <a class="register" href={registerRoute}>{translate($locale, 'nt.harness.empty.button')}</a>
    </div>
  </section>
{:else if stage === 'boot'}
  <section class="center nt-obsidian" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
  </section>
{:else if stage === 'boot-error'}
  <section class="center nt-obsidian">
    <ErrorCard
      message={translate($locale, 'nt.common.error.generic')}
      retryLabel={translate($locale, 'nt.common.retry')}
      onretry={() => window.location.reload()}
    />
  </section>
{:else if stage === 'sign-in'}
  <section class="center nt-obsidian">
    <div class="card">
      <h1>{translate($locale, 'nt.login.title')}</h1>
      <div class="sign-in">
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a class="sign-in-link" href={loginHref}>
          <GithubSignInButton />
        </a>
      </div>
    </div>
  </section>
{:else if stage === 'consent'}
  <!-- task 247 (compliance P0): the entry consent gate — precedes the
       demo POST (the acceptance rides {policy_version}); acceptance
       re-runs this boot. -->
  <section class="center nt-obsidian">
    <div class="card">
      <ConsentGate onaccept={acceptConsent} />
    </div>
  </section>
{:else if stage === 'list-error'}
  <section class="center nt-obsidian">
    <ErrorCard
      message={listErrorText}
      retryLabel={translate($locale, 'nt.common.retry')}
      onretry={() => {
        if (agent !== null) void loadSessions({ id: agent.id, slug: agent.slug });
      }}
    />
  </section>
{:else if stage === 'C'}
  <div class="red nt-obsidian" bind:this={redEl}>
    <!-- the open control — absolute at the surface's top-left, rendered
         ONLY while the panel is closed (§14.2.2 pattern); the header row
         stays FULL WIDTH — its bottom line runs edge to edge, and the
         header CONTENT shifts right of the toggle while closed. -->
    {#if !sidebarOpen}
      <button
        type="button"
        class="pane-toggle"
        aria-controls="nt-sidebar"
        aria-expanded="false"
        aria-label={translate($locale, 'nt.shell.drawer.open')}
        title={translate($locale, 'nt.shell.drawer.open')}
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
    <HarnessSidebar
        open={sidebarOpen}
        user={$session?.user ?? null}
        hasAgent
        sessions={$sessions}
        sessionsStatus={$sessionsStatus}
        {activeChatId}
        onselect={selectChat}
        ondelete={requestDelete}
        onsettings={goProfile}
        onclose={closeDrawer}
        onnavigate={onPanelNavigate}
      />
      <div class="chat">
        <!-- the header row of the chat column (the agents/settings
             shape: the panel is at the LEFT of the header, full height) -->
        <div class="chat-head" class:closed={!sidebarOpen}>
          <AgentHeader
            name={agentName}
            url={headerUrl}
            status={connection}
            {quotaPercent}
            demo={$session?.demo === true}
          />
        </div>
        <div class="messages" bind:this={messagesEl} role="log" aria-live="polite">
        <!-- the New-chat intro backdrop (the empty-state caption block):
             mascot + caption with the rotating example questions; the
             clicked question is sent verbatim (the createFirst flight).
             The overlay is absolute z-2 INSIDE the isolated .messages —
             the composer (z-3) always paints ABOVE it. -->
        {#if introVisible}
          <ChatEmptyState
            head={emptyParts.head}
            lead={emptyParts.lead}
            outro={emptyParts.outro}
            image={searchAgent}
            imageSize={160}
            onask={(q) => void send(q)}
          />
        {/if}
          {#if transcriptError}
            <div class="transcript-error">
              <ErrorCard
                message={transcriptErrorText}
                retryLabel={translate($locale, 'nt.common.retry')}
                onretry={() => {
                  if (activeChatId !== null) void loadTranscript(activeChatId);
                }}
              />
            </div>
          {:else}
            {#each visibleTurns as turn (turn.id)}
              {#if turn.kind === 'user'}
                <div class="turn"><MessageTurn kind="user" content={turn.content} /></div>
              {:else if turn.kind === 'agent'}
                <div class="turn"><MessageTurn kind="agent" content={turn.content} /></div>
              {:else if turn.kind === 'tool'}
                <div class="turn rows">
                  {#each turn.calls as call (call.id)}
                    <ToolCallRow
                      summary={call.summary}
                      args={call.arguments}
                      results={call.results}
                    />
                  {/each}
                </div>
              {:else}
                <div class="turn rows"><ToolCallRow summary="" fallbackRaw={turn.raw} /></div>
              {/if}
            {/each}
            {#if pendingAgent !== null}
              <div class="turn pending-turn">
                {#if pendingAgent.text !== null}
                  <MessageTurn kind="agent" content={pendingAgent.text} streaming />
                {/if}
                {#if pendingAgent.text === null || pendingAgent.label !== null}
                  <div class="pending-indicator">
                    <ThinkingIndicator label={pendingAgent.label ?? ''} />
                  </div>
                {/if}
              </div>
            {/if}
          {/if}
        </div>
        {#if sendError === 'token'}
          <div class="banner" role="alert">
            <p>{sendErrorText}</p>
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
            <a href={tokensHref}>{settingsLink}</a>
          </div>
        {/if}
        {#if sendError === 'quota'}
          <div class="quota-note">
            <svg class="quota-glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.3" />
              <path
                d="M8 4.5V8l2.5 1.5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.3"
                stroke-linecap="round"
              />
            </svg>
            <div class="quota-text">
              <p class="quota-head" role="status">{quotaHead}</p>
              {#if quotaMsLeft > 0}
                <p class="quota-line">{quotaLine}</p>
              {/if}
            </div>
          </div>
        {:else if sendError !== null && sendError !== 'token'}
          <div class="bubble-error">
            <p class="bubble-text">{sendErrorText}</p>
            {#if sendError === 'llm'}
              <button type="button" class="bubble-retry" onclick={retry}>{retryLabel}</button>
            {/if}
          </div>
        {/if}
        <div class="composer-area">
          <Composer
            agentName={agentName}
            {busy}
            bind:value={composerValue}
            onsend={(message) => void send(message)}
          />
        </div>
      </div>
    {#if sidebarOpen}
      <!-- the mobile scrim — INSIDE the fixed surface: the drawer's
           z-index lives inside .red's stacking context, so the scrim must
           live there too (a sibling of .red would stack ABOVE the drawer
           and swallow every tap). display:none ≥768px — the desktop
           panel is in-flow and needs no scrim; §14.2.3 pattern. -->
      <button
        type="button"
        class="scrim"
        aria-label={translate($locale, 'nt.shell.drawer.close')}
        onclick={closeDrawer}
      >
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
  /* §TWO-LEVEL-STYLE SURFACE (the template, keyboard-proven): ONE layer
   * spanning visible-top (--app-top) → keyboard-top (--app-kb), on the
   * harness canvas — a flex ROW like the agents/settings shell: the
   * left session panel FULL HEIGHT at the left of the header (desktop
   * in-flow; mobile off-canvas drawer) + the chat column (header row,
   * messages, composer). */
  .red {
    /* §SAFARI CHROME TINT (2026-12-10, the /harness route swap): the
     * canvas must NOT be position:fixed. A FIXED full-bleed element at
     * the viewport's top edge engages iOS 26 Safari's top-bar tint
     * extension on SPA re-entry (first load paints the chrome straight
     * from theme-color; after navigating Agents→back the extension
     * repaints it from the fixed element UNDER the translucent black
     * veil — the chrome turns DARKER than the chat). The shell pages
     * (agents/settings/token) have no fixed edge element and never show
     * it. Absolute positions identically (the page is unscrollable —
     * the §NO-SCROLL pin below), but doesn't qualify as
     * viewport-constrained, so the chrome stays on the theme-color path
     * (= the chat canvas on every route).
     *
     * §ABSOLUTE BOX (2026-12-11, bug-record-5.mp4): absolute does NOT
     * position "identically" when the keyboard opens — the containing
     * block here is the INITIAL containing block, and on iOS that box
     * does NOT track the keyboard-shrunk visible viewport the way the
     * fixed-position layout viewport did (the §APP-KB comment in the
     * driver: "a fixed element is screen-stable"). `bottom: --app-kb`
     * resolved against that stale box left the surface ~150px too short
     * — the composer floated mid-screen above a dead gap and .messages
     * collapsed to a sliver. The fix is the §CHAT VIEW MIRROR contract
     * itself (appHeight.ts header): `top: --app-top` (the visible top —
     * scrollY is pinned to 0, so the layout offsetTop ≡ document
     * coords) + `height: --app-height` (visualViewport.height — the
     * EXACT visible px). The box no longer depends on ANY
     * containing-block semantics: identical rendering absolute or
     * fixed, keyboard or not; --app-kb stays reserved for level-2
     * composer surfaces. */
    position: absolute;
    left: 0;
    right: 0;
    top: var(--app-top, 0px);
    height: var(--app-height, 100dvh);
    display: flex;
    touch-action: pan-y;
    background: var(--bg-canvas);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
  }
  .chat {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .chat-head {
    flex: none;
    display: flex;
    align-items: center;
  }
  .chat-head :global(.header) {
    flex: 1;
    min-width: 0;
  }
  /* the closed clearance (the harness shell's pattern): while the panel
   * is closed the header CONTENT shifts right of the absolute toggle —
   * the header row itself (and its bottom line) spans the chat column. */
  .chat-head.closed :global(.header) {
    padding-left: calc(var(--nt-space-4) + 40px);
  }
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
  .messages {
    /* the intro backdrop's positioning context + the z-order isolation:
     * the overlay's z-2 can never escape .messages, and the composer
     * (z-3 below) always paints ABOVE the intro (the owner's z-order
     * requirement: the intro sits UNDER the input block). */
    position: relative;
    isolation: isolate;
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    /* the browser's scroll anchoring adjusts the position when the
     * container resizes (the keyboard) — it would fight the autoscroll */
    overflow-anchor: none;
    overscroll-behavior: contain;
    /* the harness transcript's paddings (the §19.2 .scroller values) */
    display: flex;
    flex-direction: column;
    gap: var(--nt-space-3);
    padding: var(--nt-space-4);
  }
  .turn {
    min-width: 0;
  }
  .turn.rows {
    display: grid;
    gap: var(--nt-space-1);
  }
  .pending-indicator {
    padding: var(--nt-space-2) 0;
  }
  .composer-area {
    /* ABOVE the intro backdrop (z-2 inside the isolated .messages) — the
     * owner's z-order requirement for the New-chat intro */
    position: relative;
    z-index: 3;
    flex: none;
    padding: var(--nt-space-3) var(--nt-space-4) var(--nt-space-4);
  }
  .banner {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    margin: 0 var(--nt-space-4) var(--nt-space-2);
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-left: 3px solid var(--danger);
    border-radius: var(--nt-radius-card);
  }
  .banner p {
    margin: 0;
    font-size: 14px;
  }
  .banner a {
    /* the harness link ink — WHITE on the obsidian skin (owner
     * directive 2026-12-24 "instead blue links -> white links"); the
     * fallback keeps the §6 blue for any out-of-scope render. */
    color: var(--nt-link, var(--accent-blue));
    font-size: 14px;
  }
  .quota-note {
    flex: none;
    display: flex;
    align-items: flex-start;
    gap: var(--nt-space-3);
    margin: 0 var(--nt-space-4) var(--nt-space-2);
    padding: var(--nt-space-3);
    background: color-mix(in srgb, var(--warning) 12%, var(--bg-canvas));
    border: 1px solid color-mix(in srgb, var(--warning) 45%, transparent);
    border-radius: var(--nt-radius-card);
  }
  .quota-glyph {
    flex: none;
    margin-top: 2px;
    color: var(--warning);
  }
  .quota-head {
    margin: 0;
    font-size: 14px;
    font-weight: 600;
  }
  .quota-line {
    margin: var(--nt-space-1) 0 0;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .bubble-error {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    margin: 0 var(--nt-space-4) var(--nt-space-2);
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-left: 3px solid var(--danger);
    border-radius: var(--nt-radius-card);
  }
  .bubble-text {
    margin: 0;
    font-size: 14px;
  }
  .bubble-retry {
    background: none;
    border: none;
    color: var(--nt-link, var(--accent-blue)); /* white link ink on the harness */
    font-size: 14px;
    cursor: pointer;
  }
  .transcript-error {
    padding: var(--nt-space-4);
  }
  /* the non-C states — centered cards on the canvas (absolute, not
   * fixed — the §SAFARI CHROME TINT rule above: no fixed element at the
   * viewport's top edge). The box is the §CHAT VIEW MIRROR pair (see
   * .red's §ABSOLUTE BOX note): top + height, never the ICB's bottom. */
  .stateA,
  .center {
    position: absolute;
    left: 0;
    right: 0;
    top: var(--app-top, 0px);
    height: var(--app-height, 100dvh);
    display: grid;
    place-items: center;
    padding: var(--nt-space-6);
    background: var(--bg-canvas);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
  }
  .card {
    max-width: 420px;
    width: 100%;
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
    text-align: center;
  }
  .card h1 {
    margin: 0;
    font-size: 20px;
  }
  .card .desc {
    margin: 0;
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .register,
  .sign-in-link {
    justify-self: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--accent-green);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
  }
  .sign-in-link {
    background: var(--accent-blue);
  }
  .sign-in {
    display: grid;
  }
  .spinner {
    width: 24px;
    height: 24px;
    border: 2px solid color-mix(in srgb, var(--text-primary) 30%, transparent);
    border-top-color: var(--text-primary);
    border-radius: 50%;
    animation: nt-spin 0.8s linear infinite;
  }
  @keyframes nt-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* §7 a11y: the spinner is motion — reduced motion spins nothing */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
</style>
