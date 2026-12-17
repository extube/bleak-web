<script lang="ts">
  /**
   * /harness — the chat template WITH THE REAL API INTERACTIONS (owner
   * directive 2026-12-10): the same interactions as /harness, in the
   * template design (no left panel). The machinery is PORTED from the
   * harness Sessions page (routes/harness/+page.svelte — the reference):
   *
   * - the boot: ensureSessionOrGuest (init + the AUTO-GUEST + the health
   *   probe) → the agent resolution
   *   (activeAgent) → loadChats + the 15s chats Poller (visibility-aware);
   * - the states: boot / sign-in (no session — a card linking to
   *   /login?next=%2Fharness; the login's safeNext whitelist carries
   *   /harness) / A (no agent → the register card) / C (the dialog) /
   *   list-error;
   * - the LEFT PANEL (2026-12-10 owner request): the harness shell's
   *   session sidebar — the harness shell's own HarnessSidebar (the shared
   *   SessionList rows): desktop ≥768px an in-flow 240px column with
   *   the persisted open/closed preference (the SAME notext.sidebar
   *   key as the harness shell, lib/notext/sidebar); below 768px the
   *   off-canvas drawer + scrim (the §14.2.3 pattern, Esc + focus
   *   trap). Select → ?chat=, "New chat" → the no-param view, delete →
   *   the kit ConfirmDialog (the harness's nt.chat.delete.confirm.*
   *   copy); the ?chat= deep link and the ?chat=-less new-chat view
   *   stay.
   * - the send: STREAM-FIRST (§26.1) with the ONE sync fallback —
   *   postChatStream (the a2h_ agent surface since the 2026-12-15
   *   restructure) → phase/delta feed the
   *   pending bubble → done swaps via the reload machinery; an error
   *   frame inline + the reload; a START failure → ONE postChatMessage
   *   fallback. The state rides the MODULE-SCOPED stream store
   *   (lib/notext/stream.ts — the switch-away survival).
   * - createFirst: POST chats {title ~48} → the stream send → refetch →
   *   the session is active (lands on ?chat= only when still here).
   * - the chats: the ?chat= deep link; NO ?chat= → the NEW-CHAT view
   *   (owner directive 2026-12-09); the chip row switches + deletes
   *   (confirm-guarded).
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
    import { Poller } from '#lib/polling/poller';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import {
    session,
    initSession,
    guestLogin,
    refreshQuotaUsage,
    quotaUsage,
    logoutSession
  } from '#lib/notext/session';
  import { hasCurrentConsent } from '#lib/notext/consent';
  import ConsentGate from '#lib/components/notext/consent/ConsentGate.svelte';
  import { activeAgent, initActiveAgent, setActiveAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { NotextApiError, NotextNetworkError } from '@bleak/api-client/notext';
  import { getAgentToken } from '#lib/notext/agentTokens';
  import { agentAddressUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import { startAppHeight } from '#lib/notext/appHeight';
  import {
    chats,
    chatsStatus,
    refreshChats,
    loadChats,
    createChatSession,
    deleteChatSession,
    clearChats
  } from '#lib/notext/chatState';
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
  const settingsAnchor = resolve('/harness/settings') + '#token';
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
  let poller: Poller | null = null;
  let loadedAgentId: string | null = null;

  /** The consent gate's continue: the acceptance is recorded by the
   * gate itself; re-run this boot (the guest POST now carries the
   * policy version). */
  function acceptConsent(): void {
    consentNeeded = false;
    void (async () => {
      const ensured = get(session) !== null ? true : await guestLogin();
      if (!ensured) {
        try {
          await notext.health();
        } catch (error) {
          if (error instanceof NotextNetworkError) bootFailed = true;
        }
      } else {
        initActiveAgent();
        if (poller === null) {
          poller = new Poller({ intervalMs: 15000, tick: refreshChatsIfVisible });
          poller.start();
          document.addEventListener('visibilitychange', onVisibility);
        }
      }
      ready = true;
    })();
  }

  async function refreshChatsIfVisible(): Promise<void> {
    if (document.visibilityState !== 'visible') return;
    await refreshChats();
  }

  function onVisibility(): void {
    if (document.visibilityState === 'visible') void poller?.refresh();
  }

  onMount(async () => {
    // 2026-12-15 guest mode: the boot AUTO-GUESTS — no session →
    // POST /api/auth/guest (device-bound). The sign-in card appears
    // only when even the guest login failed (capacity / limiter); the
    // health probe splits that from "the hub is unreachable" (the
    // error card).
    // Task 247 (compliance P0): the consent gate precedes the guest
    // POST — with no session AND no current consent, the gate renders
    // instead of the auto-guest; acceptance records the consent and
    // re-runs this boot.
    await initSession();
    if (get(session) === null && !hasCurrentConsent()) {
      consentNeeded = true;
      ready = true;
      return;
    }
    const ensured =
      get(session) !== null ? true : await guestLogin();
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
    // the 15s session-list poll while the tab is visible
    if (poller === null) {
      poller = new Poller({ intervalMs: 15000, tick: refreshChatsIfVisible });
      poller.start();
      document.addEventListener('visibilitychange', onVisibility);
    }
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
  const activeChatId = $derived(
    routeChat !== null && $chats.some((chat) => chat.id === routeChat) ? routeChat : null
  );

  const stage = $derived.by<
    'A' | 'C' | 'boot' | 'boot-error' | 'consent' | 'sign-in' | 'list-error'
  >(() => {
    if (!ready) return 'boot';
    if (bootFailed) return 'boot-error';
    if (consentNeeded) return 'consent';
    if ($session === null) return 'sign-in';
    if (agent === null) return 'A';
    if ($chatsStatus === 'loading') return 'boot';
    if ($chatsStatus === 'error' && $chats.length === 0 && routeChat === null) {
      return 'list-error';
    }
    return 'C';
  });

  // active agent → the chats load (re-runs after register / switch)
  $effect(() => {
    const id = agent?.id ?? null;
    if (!ready || id === null || id === loadedAgentId) return;
    loadedAgentId = id;
    setActiveAgent(id);
    void loadChats(id);
  });

  // --- the transcript ----------------------------------------------------

  let turns = $state<TranscriptTurn[]>([]);
  let transcriptError = $state(false);
  let loadedChatId = $state<string | null>(null);

  async function loadTranscript(chatId: string): Promise<void> {
    if (agent === null) return;
    const token = getAgentToken(agent.id);
    if (token === null) {
      turns = [];
      transcriptError = true;
      return;
    }
    transcriptError = false;
    try {
      const detail = await notext.getChat(agent.id, chatId, token);
      if (loadedChatId !== chatId) return; // switched away mid-flight
      turns = buildTranscript(detail.messages);
      if (
        pendingUser !== null &&
        pendingChatId === chatId &&
        turns.some((turn) => turn.kind === 'user' && turn.content === pendingUser)
      ) {
        pendingUser = null;
        pendingChatId = null;
      }
    } catch {
      if (loadedChatId !== chatId) return;
      turns = [];
      transcriptError = true;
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

  let pendingUser = $state<string | null>(null);
  let pendingChatId = $state<string | null>(null);

  // --- the new-chat intro backdrop (the harness-old empty state) ----------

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
    if (stream.chatId !== null && activeChatId !== null && stream.chatId !== activeChatId) {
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
    const chat = get(chats).find((entry) => entry.id === id);
    const title = chat?.title && chat.title !== '' ? chat.title : id;
    pendingDelete = { id, title };
  }

  async function confirmDelete(): Promise<void> {
    const pending = pendingDelete;
    const currentAgent = agent;
    pendingDelete = null;
    if (pending === null || currentAgent === null) return;
    const wasActive = routeChat === pending.id;
    try {
      await deleteChatSession(currentAgent.id, pending.id);
    } catch {
      return; // the refetched list still shows the row — honest failure
    }
    if (wasActive) {
      // next newest becomes active (no ?chat= → the new-chat view)
      void goto(resolve('/harness'), { replaceState: true });
    }
  }

  /** The panel's user chip logout (the harness shell's handler). */
  async function logout(): Promise<void> {
    await logoutSession();
    clearChats();
    loadedAgentId = null;
    void goto(resolve('/login'));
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

  function mapSendError(error: unknown): 'llm' | 'token' | 'quota' | 'generic' {
    if (error instanceof NotextApiError) {
      if (error.code === 'quota_exceeded') return 'quota';
      if (error.status === 502) return 'llm';
      if (error.status === 401) {
        connection = 'invalid';
        return 'token';
      }
      errorDetail = error.message;
      return 'generic';
    }
    errorDetail = '';
    return 'generic';
  }

  type DeliverOutcome =
    | { kind: 'done' }
    | { kind: 'error-frame'; code: string; message: string }
    | { kind: 'fallback-ok' }
    | { kind: 'failed'; error: unknown };

  async function deliver(
    agentId: string,
    chatId: string,
    message: string,
    agentToken: string
  ): Promise<DeliverOutcome> {
    let finished = false;
    let appErrorCode: string | null = null;
    let appErrorMessage = '';
    let failedKind: 'llm' | 'token' | 'quota' | 'generic' = 'generic';
    try {
      await notext.postChatStream(agentId, chatId, message, agentToken, {
        onPhase: (tool) => {
          streamPhase(tool);
        },
        onDelta: (text) => {
          streamDelta(text);
        },
        onDone: () => {
          finished = true;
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
    if (finished) {
      outcome = { kind: 'done' };
    } else if (appErrorCode !== null) {
      outcome = { kind: 'error-frame', code: appErrorCode, message: appErrorMessage };
    } else {
      try {
        await notext.postChatMessage(agentId, chatId, message, agentToken);
        outcome = { kind: 'fallback-ok' };
      } catch (error) {
        outcome = { kind: 'failed', error };
        failedKind = mapSendError(error);
      }
    }
    streamFinished.set({
      chatId,
      outcome: outcome.kind,
      ...(outcome.kind === 'error-frame' ? { code: outcome.code, message: outcome.message } : {}),
      ...(outcome.kind === 'failed' ? { kind: failedKind } : {})
    });
    return outcome;
  }

  $effect(() => {
    const fin: StreamFinished | null = $streamFinished;
    if (fin === null || fin.chatId !== activeChatId) return;
    streamFinished.set(null);
    void refreshQuotaUsage();
    if (fin.outcome === 'error-frame') {
      sendError =
        fin.code === 'quota_exceeded'
          ? 'quota'
          : fin.code === 'llm_unavailable' || fin.code === 'llm_error'
            ? 'llm'
            : 'generic';
      errorDetail = fin.message ?? '';
      pendingUser = null;
      pendingChatId = null;
      void loadTranscript(fin.chatId).catch(() => {});
      void refreshChats().catch(() => {});
      return;
    }
    if (fin.outcome === 'failed') {
      sendError = fin.kind ?? 'generic';
      pendingUser = null;
      pendingChatId = null;
      void loadTranscript(fin.chatId).catch(() => {});
      return;
    }
    void loadTranscript(fin.chatId);
    void refreshChats();
  });

  async function send(message: string): Promise<void> {
    if (agent === null || busy) return;
    if (activeChatId === null) {
      await createFirst(message);
      return;
    }
    const chatId = activeChatId;
    const token = getAgentToken(agent.id);
    if (token === null) {
      connection = 'none';
      sendError = 'token';
      return;
    }
    sendError = null;
    errorDetail = '';
    lastSent = message;
    pendingUser = message;
    pendingChatId = chatId;
    streamBegin();
    streamStart(chatId);
    const outcome = await deliver(agent.id, chatId, message, token);
    if (outcome.kind === 'done') {
      await loadTranscript(chatId);
      await refreshChats();
      composerValue = '';
      lastSent = null;
      pendingUser = null;
      pendingChatId = null;
    } else if (outcome.kind === 'error-frame') {
      sendError =
        outcome.code === 'quota_exceeded'
          ? 'quota'
          : outcome.code === 'llm_unavailable' || outcome.code === 'llm_error'
            ? 'llm'
            : 'generic';
      errorDetail = outcome.message;
      pendingUser = null;
      pendingChatId = null;
      await loadTranscript(chatId).catch(() => {});
      await refreshChats().catch(() => {});
    } else if (outcome.kind === 'fallback-ok') {
      await loadTranscript(chatId);
      await refreshChats();
      composerValue = '';
      lastSent = null;
      pendingUser = null;
      pendingChatId = null;
    } else {
      sendError = mapSendError(outcome.error);
      pendingUser = null;
      pendingChatId = null;
      await loadTranscript(chatId).catch(() => {});
    }
    streamEnd();
  }

  function retry(): void {
    if (lastSent === null || busy) return;
    void send(lastSent);
  }

  async function createFirst(message: string): Promise<void> {
    if (agent === null || busy) return;
    const token = getAgentToken(agent.id);
    if (token === null) {
      connection = 'none';
      sendError = 'token';
      return;
    }
    const currentAgent = agent;
    sendError = null;
    errorDetail = '';
    lastSent = message;
    pendingUser = message;
    pendingChatId = null;
    streamBegin();
    const title = message.trim().slice(0, 48);
    try {
      const created = await createChatSession(currentAgent.id, title);
      pendingChatId = created.chat_id;
      streamStart(created.chat_id);
      const outcome = await deliver(currentAgent.id, created.chat_id, message, token);
      let posted = outcome.kind === 'done' || outcome.kind === 'fallback-ok';
      if (outcome.kind === 'error-frame') {
        sendError =
          outcome.code === 'quota_exceeded'
            ? 'quota'
            : outcome.code === 'llm_unavailable' || outcome.code === 'llm_error'
              ? 'llm'
              : 'generic';
        errorDetail = outcome.message;
      } else if (outcome.kind === 'failed') {
        sendError = mapSendError(outcome.error);
      }
      if (!posted) {
        pendingUser = null;
        pendingChatId = null;
      }
      await refreshChats();
      if (posted) {
        composerValue = '';
        lastSent = null;
      }
      if (page.url.pathname === '/harness' && page.url.searchParams.get('chat') === null) {
        // eslint-disable-next-line svelte/no-navigation-without-resolve
        await goto(`${resolve('/harness')}?chat=${encodeURIComponent(created.chat_id)}`, {
          replaceState: true
        });
      }
    } catch (error) {
      sendError = mapSendError(error);
      pendingUser = null;
      pendingChatId = null;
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
  <section class="stateA">
    <div class="card">
      <h1>{translate($locale, 'nt.harness.empty.title')}</h1>
      <p class="desc">{translate($locale, 'nt.harness.empty.desc')}</p>
      <a class="register" href={registerRoute}>{translate($locale, 'nt.harness.empty.button')}</a>
    </div>
  </section>
{:else if stage === 'boot'}
  <section class="center" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
  </section>
{:else if stage === 'boot-error'}
  <section class="center">
    <ErrorCard
      message={translate($locale, 'nt.common.error.generic')}
      retryLabel={translate($locale, 'nt.common.retry')}
      onretry={() => window.location.reload()}
    />
  </section>
{:else if stage === 'sign-in'}
  <section class="center">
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
       guest POST (the acceptance rides {policy_version}); acceptance
       re-runs this boot. -->
  <section class="center">
    <div class="card">
      <ConsentGate onaccept={acceptConsent} />
    </div>
  </section>
{:else if stage === 'list-error'}
  <section class="center">
    <ErrorCard
      message={listErrorText}
      retryLabel={translate($locale, 'nt.common.retry')}
      onretry={() => {
        if (agent !== null) void loadChats(agent.id);
      }}
    />
  </section>
{:else if stage === 'C'}
  <div class="red" bind:this={redEl}>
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
        chats={$chats}
        chatsStatus={$chatsStatus}
        {activeChatId}
        onselect={selectChat}
        ondelete={requestDelete}
        onlogout={logout}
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
            guest={$session?.guest === true}
          />
        </div>
        <div class="messages" bind:this={messagesEl} role="log" aria-live="polite">
        <!-- the New-chat intro backdrop (the harness-old empty state):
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
            <a href={settingsAnchor}>{settingsLink}</a>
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
     * fixed, keyboard or not; --app-kb stays for the harness-old
     * level-2 composer. */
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
    color: var(--accent-blue);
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
    color: var(--accent-blue);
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
