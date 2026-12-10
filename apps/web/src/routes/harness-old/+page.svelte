<script lang="ts">
  /**
   * /harness — Sessions (DESIGN §4.3): the dialog with your agent. Three
   * states keyed off GET /api/me (the session store) + GET …/chats (the
   * chatState store the layout's Poller feeds):
   *
   * - A — no agent: ONLY the centered "Create your agent" block + a single
   *   green Register button;
   * - C — agent exists: the NORMAL dialog view (compact header + session
   *   chip row + transcript + composer). §14.4.1 dissolved the pass-1
   *   state-B welcome screen: with an agent and zero sessions the SAME
   *   dialog layout renders. §15 (owner follow-up, 2026-12-05): new
   *   sessions start with an EMPTY thread — NO synthetic agent greeting
   *   turn is merged into `visibleTurns` (server/pending truth only);
   *   the only in-dialog guidance is the empty-state backdrop's caption
   *   with the random question (lib/notext/emptyStateCopy.ts +
   *   lib/notext/questions.ts, passed to ChatEmptyState). Enter
   *   in the composer runs the unchanged createFirst mechanics (POST
   *   chats {title ~48 chars} → the §26.1 stream send → refetch → the
   *   session is active).
   *
   * §14.4 (owner revision pass 2, 2026-12-05) lives in the dialog's
   * transcript region: the empty-state backdrop (ChatEmptyState —
   * mascot + caption, rendered BEFORE/UNDER the transcript via the
   * knownEmpty gate), and the optimistic pendingUser driver (the user's
   * message renders immediately on send — the createFirst flight never
   * swaps the bubble for the skeleton, §14.4.3).
   *
   * §26.1 (pass 12, 2026-12-08): the send STREAMS (DESIGN §26.1,
   * Concept §29.1) — `notext.postChatStream` (the a2u_ session surface)
   * replaces the sync-first send: `phase` names the running tool in the
   * pending ThinkingIndicator, `delta` appends PLAIN text into the
   * pending bubble (markdown on COMPLETED text only — MessageTurn
   * streaming), `done` swaps the pending bubble for the REAL row via the
   * normal reload machinery, an `error` frame shows inline + the normal
   * chat reload. START failure (non-SSE content-type / 4xx / 5xx) or a
   * connection drop before `done` runs ONE automatic fallback through
   * the existing a2h_ sync sender (`postChatMessage`) — no retry loops.
   * §10/§4.3's "honest no-streaming wait" is superseded (§26.6).
   *
   * The page owns the transcript + send state; the sidebar list is the
   * layout's (chatState). Session switching happens via ?chat= (the
   * layout navigates, this page auto-selects the newest when the param is
   * absent). No Poller in this file (TZ §I7).
   */
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { SvelteSet } from 'svelte/reactivity';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, quotaUsage, refreshQuotaUsage } from '#lib/notext/session';
  import { activeAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { NotextApiError } from '@bleak/api-client/notext';
  import { getAgentToken, readStoredSessionToken } from '#lib/notext/agentTokens';
  import { agentAddressUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import {
    chats,
    chatsStatus,
    refreshChats,
    createChatSession,
    deleteChatSession
  } from '#lib/notext/chatState';
  import { buildTranscript, type TranscriptTurn } from '#lib/notext/toolcalls';
  import { emptyStateCaptionParts } from '#lib/notext/emptyStateCopy';
  import AgentHeader from '#lib/components/notext/sessions/AgentHeader.svelte';
  import Transcript from '#lib/components/notext/sessions/Transcript.svelte';
  import Composer from '#lib/components/notext/sessions/Composer.svelte';
  import ThinkingIndicator from '#lib/components/notext/sessions/ThinkingIndicator.svelte';
  import SessionChipRow from '#lib/components/notext/sessions/SessionChipRow.svelte';
  import ChatEmptyState from '#lib/components/notext/sessions/ChatEmptyState.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';

  const registerRoute = resolve('/record');
  const settingsAnchor = resolve('/harness/settings') + '#token';

  const agent = $derived(
    ($session?.agents ?? []).find((owned) => owned.id === $activeAgent) ??
      $session?.agents[0] ??
      null
  );
  const agentName = $derived(
    agent?.name && agent.name !== '' ? agent.name : (agent?.slug ?? '')
  );

  // --- the three states ---------------------------------------------------------
  // chatsStatus 'error' (e.g. the token was rejected) still lets the composer
  // through: the create flow re-runs the agent-token calls.
  const routeChat = $derived(page.url.searchParams.get('chat'));
  const activeChatId = $derived(
    routeChat !== null && $chats.some((chat) => chat.id === routeChat) ? routeChat : null
  );

  const stage = $derived.by<'A' | 'C' | 'boot' | 'boot-error' | 'list-error'>(() => {
    if ($session === null) return 'boot-error';
    if (agent === null) return 'A';
    if ($chatsStatus === 'loading') return 'boot';
    if ($chatsStatus === 'error' && $chats.length === 0 && routeChat === null) {
      return 'list-error';
    }
    // §14.4.1: the pass-1 state-B welcome screen is dissolved — with an
    // agent the NORMAL dialog view is the only conversation layout (zero
    // sessions included; §15 — the empty thread shows the backdrop only)
    return 'C';
  });

  // no ?chat= param → the NEW-CHAT dialog view by default (owner directive
  // 2026-12-09: the logged-in entry lands on a fresh chat, never a resume);
  // sessions open from the drawer list, the ?chat= deep link still opens
  // directly, and a send creates the session (createFirst) in place

  // --- transcript -----------------------------------------------------------------

  let turns = $state<TranscriptTurn[]>([]);
  let transcriptStatus = $state<'idle' | 'loading' | 'ready'>('idle');
  let transcriptError = $state(false);
  let loadedChatId = $state<string | null>(null);

  // --- the §14.4.2 known-empty mechanism ---------------------------------
  // Chat ids whose persisted history is KNOWN to be empty: createFirst
  // adds the id it just created; loadTranscript adds an id when its fetch
  // returns an empty message list and removes it when non-empty; cleared
  // on agent switch. Drives BOTH the §14.4.2 backdrop gate (the backdrop
  // renders through a just-created session's loading window too) and the
  // §14.4.2/§14.4.3 skeleton gate (the skeleton is only for UNKNOWN
  // emptiness — never over the empty thread or the pending first bubble).
  const knownEmpty = new SvelteSet<string>();

  function markKnownEmpty(chatId: string): void {
    knownEmpty.add(chatId);
  }

  function markKnownFilled(chatId: string): void {
    knownEmpty.delete(chatId);
  }

  // --- the optimistic pendingUser driver (DESIGN §14.4.3) ----------------
  // ONE mechanism for both send flows: the user's message renders
  // immediately on send, merged at render time as the transcript's last
  // turn whenever the fetched truth does not yet contain it. It clears
  // when the server truth includes the message (after the reply +
  // refetch) or on failure (the existing error/retry path — the text
  // stays in the textarea). `pendingChatId` pins the bubble to the
  // session it was sent to (null = the createFirst flight before the
  // session exists; the flow re-pins it to the created id so the bubble
  // survives the goto() and is replaced by the refetch).
  let pendingUser = $state<string | null>(null);
  let pendingChatId = $state<string | null>(null);

  // --- the §26.1 streaming pending-agent bubble ---------------------------
  // The pending agent turn that rides the stream: `phase` names the
  // running tool (the pending ThinkingIndicator's label; a later delta
  // clears it), `delta` appends PLAIN text (monotonic — previous deltas
  // are never re-rendered), `done` hands the swap to the normal reload.
  // The state lives in the MODULE-SCOPED store (lib/notext/stream.ts,
  // the 2026-12-08 switch-away fix): switching to Agents/Settings
  // unmounts this page — a component-owned state died with it (the
  // pending bubble vanished and nothing refetched the persisted reply);
  // the store survives every unmount/remount, a remounted page
  // reattaches the bubble from it, and the completion marker
  // (streamFinished) makes the LIVE page refetch the transcript.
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

  /** `phase` tool → the i18n key (§26.4); an unknown tool value → null
   * (the ThinkingIndicator's generic "thinking…"). */
  const PHASE_KEYS: Record<string, MessageKey> = {
    search_contacts: 'nt.chat.phase.search_contacts',
    networking: 'nt.chat.phase.networking',
    contact_agent: 'nt.chat.phase.contact_agent'
  };

  /** The pending bubble's Transcript payload (null = not streaming here). */
  const pendingAgent = $derived.by<{ text: string | null; label: string | null } | null>(() => {
    const stream = $streamState;
    if (!stream.sending) return null;
    if (stream.chatId !== null && activeChatId !== null && stream.chatId !== activeChatId) {
      return null; // switched away mid-stream (the bubble reattaches on return)
    }
    const key = stream.phase !== null ? PHASE_KEYS[stream.phase] : undefined;
    return {
      text: stream.text !== '' ? stream.text : null,
      label: key !== undefined ? translate($locale, key) : null
    };
  });

  /** The module-scoped busy — a send in flight anywhere on this page
   * instance AND across unmount/remount (no double-send after a tab
   * switch; the old instance's stream keeps `sending` true). */
  const busy = $derived($streamState.sending);

  // --- §QUOTA burned-limit bar (owner request 2026-12-08) ----------------
  // The AgentHeader's bottom-border line doubles as the progress strip:
  // the width = the percent of TODAY's burned daily limit (the store
  // rides GET /api/me; the header renders nothing when the quota is
  // disabled). Refreshed after every send completion below.
  const quotaPercent = $derived.by<number | null>(() => {
    const q = $quotaUsage;
    if (q === null || q.limitNano <= 0) return null;
    return Math.min(100, Math.round((q.costNano / q.limitNano) * 100));
  });

  // §15 (DESIGN §15.1): the §14.4.1 in-thread greeting is RETIRED — no
  // synthetic agent turn of ANY kind is merged into the transcript.
  // `visibleTurns` is exactly the server/pending truth (`turns` + the
  // optimistic pending bubble, unchanged merge rules); an empty session
  // renders ZERO turns, and the only in-dialog guidance is the
  // empty-state backdrop's caption (emptyStateCopy → ChatEmptyState).

  // §20.3/§22.4.4: the caption's head/lead/outro parts (the {question}
  // slot lives in the component — it picks the random question ONCE per
  // mount and rotates it every 10 s; §22.4.4 reinstates {name} — the
  // agent display name, name else slug, is filled BEFORE the split)
  const emptyParts = $derived(emptyStateCaptionParts($locale, agentName));

  const visibleTurns = $derived.by<TranscriptTurn[]>(() => {
    if (pendingUser === null) return [...turns];
    // a pending from another session never renders here (switched away);
    // with no active session yet (the createFirst flight) it always renders
    if (pendingChatId !== null && activeChatId !== null && pendingChatId !== activeChatId) {
      return [...turns];
    }
    if (turns.some((turn) => turn.kind === 'user' && turn.content === pendingUser)) {
      return [...turns]; // the server truth already includes it
    }
    return [...turns, { kind: 'user', id: 'pending-user', content: pendingUser }];
  });

  async function loadTranscript(chatId: string): Promise<void> {
    if (agent === null) return;
    const token = getAgentToken(agent.id);
    if (token === null) {
      turns = [];
      transcriptStatus = 'ready';
      transcriptError = true;
      return;
    }
    transcriptStatus = 'loading';
    transcriptError = false;
    try {
      const detail = await notext.getChat(agent.id, chatId, token);
      if (loadedChatId !== chatId) return; // the user switched away mid-flight
      turns = buildTranscript(detail.messages);
      transcriptStatus = 'ready';
      // §14.4.2: the fetched emptiness is now known (drives the backdrop
      // + skeleton gates)
      if (turns.length === 0) markKnownEmpty(chatId);
      else markKnownFilled(chatId);
      // the refetched truth contains the pending message → the driver is
      // done (this is how the createFirst bubble is replaced by the
      // refetched history after the goto())
      if (
        pendingUser !== null &&
        pendingChatId === chatId &&
        turns.some((turn) => turn.kind === 'user' && turn.content === pendingUser)
      ) {
        pendingUser = null;
        pendingChatId = null;
      }
      // §26.1 done-swap note: the pending agent bubble is replaced by the
      // REAL row through the streamFinished consumer (the completion
      // refetch) — a refetch while the stream still runs (a remount, a
      // chat switch back) must NOT clear the module-scoped stream: the
      // truth does not contain the reply yet and the bubble has to
      // reattach/survive (the 2026-12-08 switch-away fix).
    } catch {
      if (loadedChatId !== chatId) return;
      turns = [];
      transcriptStatus = 'ready';
      transcriptError = true;
    }
  }

  $effect(() => {
    const chatId = activeChatId;
    if (chatId === null) {
      if (loadedChatId !== null) {
        loadedChatId = null;
        turns = [];
        transcriptStatus = 'idle';
        transcriptError = false;
      }
      return;
    }
    if (chatId === loadedChatId) return;
    loadedChatId = chatId;
    void loadTranscript(chatId);
  });

  // --- the §14.4.2 empty-state backdrop -----------------------------------
  // State C only, rendered BEFORE/UNDER the transcript (z-index 0 — the
  // conversation paints above it). Visible iff the active session is
  // known-empty: no persisted turns, no optimistic turn, and the
  // emptiness known (loaded-ready, the knownEmpty mechanism, or no
  // session active at all — the dissolved state-B view). It hides the
  // moment any turn (persisted or optimistic) exists.
  const emptyStateVisible = $derived(
    stage === 'C' &&
      agent !== null &&
      !transcriptError &&
      pendingUser === null &&
      turns.length === 0 &&
      (activeChatId === null ||
        transcriptStatus === 'ready' ||
        (activeChatId !== null && knownEmpty.has(activeChatId)))
  );
  // §14.4.2/§14.4.3: the skeleton is only for UNKNOWN emptiness
  const transcriptKnownEmpty = $derived(
    activeChatId === null || (activeChatId !== null && knownEmpty.has(activeChatId))
  );

  // --- connection chip + the recomposed header link (§18.5a) --------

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
      // other failures keep the last known state (the chip is not a probe)
    }
  }

  $effect(() => {
    const currentAgent = agent;
    if (currentAgent === null) {
      headerUrl = null;
      connection = 'none';
      return;
    }
    // §14.4.2: the known-empty set belongs to the agent's sessions —
    // cleared on agent switch
    knownEmpty.clear();
    // §17.5 (DESIGN §18.5a, owner override of the §9.5 never-recompose
    // rule): the header link IS the agent's subdomain address — composed
    // through `agentAddressUrl(slug, MODE)`. Pass 10 (DESIGN §23.2,
    // owner §24.2): the resolver is re-pointed at the three-mode matrix
    // (DEV/LOCAL → the hub directly on localhost:8080, STAGE/DEVELOP →
    // 0.0.0.0:8080, PROD → the https root). The served public_url /
    // Agent Card URL no longer drive the header (the card stays on the
    // agents page, IdentityCard).
    headerUrl = agentAddressUrl(currentAgent.slug, MODE);
    connection = 'none';
    void checkConnection();
  });

  // --- send + the create-first flow ----------------------------------------------

  let composerValue = $state('');
  let sendError = $state<'llm' | 'token' | 'quota' | 'generic' | null>(null);
  let errorDetail = $state('');
  let lastSent = $state<string | null>(null);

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

  // §TWO-LEVEL CHAT (2026-12-09): the level 2 composer block's height is
  // MEASURED (the textarea auto-grows to 6 rows) and fed to the level 1
  // footer placeholder — the placeholder always matches the real input
  // block exactly.
  let composerLayerEl: HTMLDivElement | null = null;
  let composerBlockH = $state(0);
  $effect(() => {
    const el = composerLayerEl;
    if (el === null) return;
    const sync = (): void => {
      composerBlockH = el.offsetHeight;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  });

  // --- the §QUOTA attention line (owner request 2026-12-08): when the
  // daily limit is reached the chat shows a warning-tinted line with a
  // LIVE countdown to the midnight-UTC renewal; when the countdown hits
  // zero the line flips to the "limit renewed — continue" message. The
  // clock ticks once a second (cleared when the line is gone). ---
  let quotaClock = $state(Date.now());
  $effect(() => {
    if (sendError !== 'quota') return;
    const timer = setInterval(() => (quotaClock = Date.now()), 1000);
    return () => clearInterval(timer);
  });
  /** The ms until the next midnight UTC (0 right after it passes). */
  const quotaMsLeft = $derived.by(() => {
    const now = new Date(quotaClock);
    const next = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
    );
    return Math.max(0, next.getTime() - now.getTime());
  });
  /** HH:MM:SS countdown format (05:23:41). */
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

  /** The outcome of one §26.1 delivery (stream-first, ONE fallback). */
  type DeliverOutcome =
    | { kind: 'done' }
    | { kind: 'error-frame'; code: string; message: string }
    | { kind: 'fallback-ok' }
    | { kind: 'failed'; error: unknown };

  /**
   * §26.1: stream-first delivery with the ONE sync fallback — shared by
   * the send path and the create-first flow. The stream runs through
   * `postChatStream` (a2u_ session surface: the stored a2u_ fallback token
   * when present, the httpOnly cookie otherwise); the frames feed the
   * pending bubble. A START failure (non-SSE content-type / 4xx / 5xx
   * before the stream opens) or a connection drop before `done` runs
   * exactly ONE automatic fallback attempt through the existing a2h_ sync
   * sender (`postChatMessage`) — no retry loops. An `error` frame is NOT
   * retried (the user turn is persisted; the reply generation failed).
   */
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
      await notext.postChatStream(agentId, chatId, message, readStoredSessionToken() ?? undefined, {
        onPhase: (tool) => {
          streamPhase(tool); // the indicator names the running tool
        },
        onDelta: (text) => {
          streamDelta(text); // the phase ended — the text speaks for itself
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
      // START failure or connection drop before done — fall through to
      // the ONE sync fallback below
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
    // The completion marker rides the MODULE scope (stream.ts): this page
    // instance may be unmounted by the time the stream ends (the user
    // switched to Agents/Settings mid-stream — the reported bug) — the
    // marker is how the LIVE page learns the outcome and refetches the
    // persisted reply.
    streamFinished.set({
      chatId,
      outcome: outcome.kind,
      ...(outcome.kind === 'error-frame' ? { code: outcome.code, message: outcome.message } : {}),
      ...(outcome.kind === 'failed' ? { kind: failedKind } : {})
    });
    return outcome;
  }

  /**
   * The completion consumer (the LIVE page): when the finished chat is
   * the active one — or the user switches to it — the transcript is
   * refetched (the persisted reply replaces the pending bubble) and an
   * error-frame/failed outcome surfaces inline. Consumed → null.
   */
  $effect(() => {
    const fin: StreamFinished | null = $streamFinished;
    if (fin === null || fin.chatId !== activeChatId) return;
    streamFinished.set(null);
    // §QUOTA: the meter charged this run — the burned-limit bar refreshes
    // from GET /api/me (best-effort; the bar is never load-bearing and
    // the session store is never touched).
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
      // The fallback itself failed — the mapped inline error kind rides
      // the marker (llm/token/quota/generic; the raw error object does
      // not cross the module boundary).
      sendError = fin.kind ?? 'generic';
      pendingUser = null;
      pendingChatId = null;
      void loadTranscript(fin.chatId).catch(() => {});
      return;
    }
    // done | fallback-ok: the persisted reply replaces the pending bubble.
    void loadTranscript(fin.chatId);
    void refreshChats();
  });

    async function send(message: string): Promise<void> {
    if (agent === null || busy) return;
    if (activeChatId === null) {
      await createFirst(message); // no session yet: Enter creates the first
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
    // §13.6b: the pending user turn — merged into the transcript at
    // render time (visible immediately, before any response); the
    // refetch replaces it with server truth
    pendingUser = message;
    pendingChatId = chatId;
    // §26.1: the pending agent bubble rides the stream from the start —
    // the state is the MODULE-SCOPED store (survives unmount/remount)
    streamBegin();
    streamStart(chatId);
    const outcome = await deliver(agent.id, chatId, message, token);
    if (outcome.kind === 'done') {
      // the reply is persisted EXACTLY ONCE — the normal reload machinery
      // replaces the pending bubble with the REAL row (markdown, copy
      // icon, identical to a sync-path reply)
      await loadTranscript(chatId); // one refetch — tool-turn reconciliation
      await refreshChats();
      composerValue = '';
      lastSent = null;
      pendingUser = null;
      pendingChatId = null;
    } else if (outcome.kind === 'error-frame') {
      // mid-stream application error → INLINE + the normal chat reload
      // (the same reload machinery the sync path uses); no retry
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
      await loadTranscript(chatId); // one refetch — tool-turn reconciliation
      await refreshChats();
      composerValue = '';
      lastSent = null;
      pendingUser = null;
      pendingChatId = null;
    } else {
      sendError = mapSendError(outcome.error);
      // failure → the driver clears (the error/retry path carries the
      // text — the textarea is never cleared on failure)
      pendingUser = null;
      pendingChatId = null;
      // reconcile with the server truth (the user turn may be persisted)
      await loadTranscript(chatId).catch(() => {});
    }
    streamEnd();
  }

  function retry(): void {
    if (lastSent === null || busy) return;
    void send(lastSent); // the exact message re-sent; the text stayed in the textarea
  }

  /** The create-first flow (pinned): create {title: first ~48 chars} → 201 →
   * the §26.1 stream send → refetch → the session is active. §14.4.3: the
   * pending bubble renders in the SAME dialog view from the very start
   * (with the empty thread behind it), survives the goto() (re-pinned to
   * the created chat) and is replaced by the refetched history — the
   * skeleton gate keeps the turn list rendering through the whole flight.
   * §26.1: the message rides the stream (the pending agent bubble), with
   * the ONE fallback inside deliver(); on failure the session still
   * exists (the user turn is persisted) — the dialog view + the preserved
   * text carry the retry. */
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
    pendingUser = message; // the bubble shows immediately (no chat id yet)
    pendingChatId = null;
    // the module-scoped busy + streaming state (survives unmount/remount)
    streamBegin();
    const title = message.trim().slice(0, 48);
    try {
      const created = await createChatSession(currentAgent.id, title);
      pendingChatId = created.chat_id; // the bubble rides the goto()
      markKnownEmpty(created.chat_id); // §14.4.2: the just-created session is known-empty
      // §26.1: the SAME stream-first delivery (with its ONE fallback)
      streamStart(created.chat_id);
      const outcome = await deliver(currentAgent.id, created.chat_id, message, token);
      let posted = outcome.kind === 'done' || outcome.kind === 'fallback-ok';
      if (outcome.kind === 'error-frame') {
        // mid-stream application error → inline + the normal reload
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
        // the failed send clears the driver (the bubble + the preserved
        // text carry the retry)
        pendingUser = null;
        pendingChatId = null;
      }
      await refreshChats();
      if (posted) {
        composerValue = '';
        lastSent = null;
      }
      // the create flow lands on the new session (dynamic ?chat= param);
      // loadTranscript then clears the drivers once the truth includes
      // them (the streamed reply included — the done swap).
      // §14.4.3 with the 2026-12-08 switch-away correction: the goto
      // lands on the created session ONLY while the user still sits on
      // the no-session view — they may have switched to another chat or
      // tab while the reply streamed (the module-scoped stream kept
      // running): the goto must not hijack their navigation (the created
      // session is in the list either way).
      if (page.url.pathname === '/harness-old' && page.url.searchParams.get('chat') === null) {
        // eslint-disable-next-line svelte/no-navigation-without-resolve
        await goto(`${resolve('/harness-old')}?chat=${encodeURIComponent(created.chat_id)}`, {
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

  // --- copy -------------------------------------------------------------------------

  const emptyTitle = $derived(translate($locale, 'nt.harness.empty.title'));
  const emptyDesc = $derived(translate($locale, 'nt.harness.empty.desc'));
  const emptyButton = $derived(translate($locale, 'nt.harness.empty.button'));
  const retryLabel = $derived(translate($locale, 'nt.chat.error.retry'));
  const transcriptErrorText = $derived(translate($locale, 'nt.chat.transcript.error'));
  const listErrorText = $derived(translate($locale, 'nt.harness.sessions.error'));
  const settingsLink = $derived(translate($locale, 'nt.shell.nav.settings'));

  function selectFromChip(id: string): void {
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/harness-old')}?chat=${encodeURIComponent(id)}`, { replaceState: true });
  }

  // --- mobile chip-row delete (the layout owns the sidebar's delete) -----------

  let pendingChipDelete = $state<{ id: string; title: string } | null>(null);

  function requestChipDelete(id: string): void {
    const chat = $chats.find((entry) => entry.id === id);
    const title = chat?.title && chat.title !== '' ? chat.title : id;
    pendingChipDelete = { id, title };
  }

  async function confirmChipDelete(): Promise<void> {
    const pending = pendingChipDelete;
    const currentAgent = agent;
    pendingChipDelete = null;
    if (pending === null || currentAgent === null) return;
    const wasActive = activeChatId === pending.id;
    try {
      await deleteChatSession(currentAgent.id, pending.id);
    } catch {
      return; // the refetched list still shows the chip — honest failure
    }
    if (wasActive) {
      // next newest becomes active (the auto-select), or the empty
      // dialog view if none remain (§14.4.1 — no state B anymore)
      void goto(resolve('/harness-old'), { replaceState: true });
    }
  }
</script>

{#if stage === 'A'}
  <section class="stateA">
    <div class="card">
      <h1>{emptyTitle}</h1>
      <p class="desc">{emptyDesc}</p>
      <a class="register" href={registerRoute}>{emptyButton}</a>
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
{:else if stage === 'list-error'}
  <section class="center">
    <ErrorCard
      message={listErrorText}
      retryLabel={translate($locale, 'nt.common.retry')}
      onretry={() => void refreshChats()}
    />
  </section>
{:else}
  <!-- §14.4.1: the pass-1 state-B welcome screen is dissolved — this
   * normal dialog view is the ONLY conversation layout; with an agent
   * and zero sessions it renders with an EMPTY thread (§15 — no in-thread
   * message), the empty-state backdrop behind it, and Enter runs the
   * unchanged create-first API sequence. -->
  <section class="dialog">
    <!-- §TWO-LEVEL CHAT (owner directive 2026-12-09, the simplification
     * round): LEVEL 1 — the whole dialog except the input, ONE fixed
     * full-screen layer. The keyboard NEVER changes its height or width
     * (it simply overlays the bottom — the footer placeholder and the
     * last message may sit behind the keyboard, owner-accepted); in the
     * input's place this level carries a footer placeholder with the
     * SAME height as the input block (measured, below). -->
    <div class="chat-layer">
    <AgentHeader name={agentName} url={headerUrl} status={connection} {quotaPercent} />
    {#if sendError === 'token'}
      <div class="banner" role="alert">
        <p>{sendErrorText}</p>
        <!-- the #token anchor rides on a resolved route (Settings deep link) -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={settingsAnchor}>{settingsLink}</a>
      </div>
    {/if}
    <!-- §14.4: the chip row is a session switcher — with zero sessions
     * (the dissolved state-B view) there is nothing to switch. -->
    {#if $chats.length > 0}
      <SessionChipRow
        chats={$chats}
        {activeChatId}
        onselect={selectFromChip}
        ondelete={requestChipDelete}
      />
    {/if}
    {#if transcriptError}
      <div class="transcript-area">
        <div class="transcript-error">
          <ErrorCard
            message={transcriptErrorText}
            retryLabel={translate($locale, 'nt.common.retry')}
            onretry={() => {
              if (activeChatId !== null) void loadTranscript(activeChatId);
            }}
          />
        </div>
      </div>
    {:else}
      <!-- §21.1: the relative wrapper hosts the purely-presentational
       * empty-state backdrop — rendered BEFORE the transcript in DOM
       * order but stacked ABOVE it (z-index 2 over the transcript's
       * relative z-index 1, §21.1) so the hit test resolves to the
       * question button while the thread is known-empty; the overlay
       * unmounts the moment any turn exists. -->
      <div class="transcript-area">
        <!-- §20.3: the backdrop instance is KEYED on the active session —
         * every empty-state appearance (including a switch between two
         * empty sessions, and the no-session 'none' view) remounts the
         * component and re-rolls the random question. The onask wiring
         * is the page's NORMAL send flow (createFirst when no session is
         * active, the optimistic pendingUser path otherwise) — the
         * clicked question VERBATIM (it carries its own trailing ?,
         * §21.3) is what is sent; the composer is untouched. -->
        {#key activeChatId ?? 'none'}
          {#if emptyStateVisible}
            <ChatEmptyState
              head={emptyParts.head}
              lead={emptyParts.lead}
              outro={emptyParts.outro}
              onask={(q) => void send(q)}
            />
          {/if}
        {/key}
        <Transcript
          turns={visibleTurns}
          loading={transcriptStatus === 'loading'}
          knownEmpty={transcriptKnownEmpty}
          pending={pendingAgent}
        />
      </div>
    {/if}
    {#if busy && pendingAgent === null}
      <!-- §26.1: while the stream runs, the pending bubble INSIDE the
        transcript carries the wait (the tool-naming indicator + the
        streamed text) — this below-the-transcript indicator is only for
        the non-streaming busy windows (the create-session flight). -->
      <div class="thinking">
        <ThinkingIndicator />
      </div>
    {/if}
    {#if sendError === 'quota'}
      <!-- §QUOTA attention line (owner request 2026-12-08): the daily
        limit is reached — a warning-tinted line with a LIVE countdown to
        the midnight-UTC renewal; after midnight it flips to the "limit
        renewed" message. The HEAD is the live region (announces once +
        once more when the day flips); the ticking countdown mutates
        silently (no per-second announcements). -->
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
    <!-- the LEVEL 1 footer placeholder — the input block's spot: the
     * SAME height as the level 2 composer block (measured live — the
     * textarea auto-grows), so the layout is identical whether the
     * composer rides the keyboard or rests in place. -->
    <div class="composer-footer" aria-hidden="true" style:height="{composerBlockH}px"></div>
    </div>
    <!-- LEVEL 2 — the input block ALONE, a separate fixed layer whose
     * BOTTOM edge is pinned to the keyboard's overlap of the layout
     * viewport (--app-kb, from the §19.2 driver): the keyboard changes
     * nothing in the layout — the composer rides the keyboard's top
     * edge, above level 1 (z-index 10), and settles back onto the
     * footer placeholder when the keyboard closes. The bottom pin is
     * PAN- AND SCROLL-INDEPENDENT (a fixed element is screen-stable) —
     * no jump on the focus-time pan. -->
    <div class="composer-layer" bind:this={composerLayerEl}>
      <div class="composer-area">
        <Composer
          agentName={agentName}
          {busy}
          bind:value={composerValue}
          onsend={(message) => void send(message)}
        />
      </div>
    </div>
  </section>
{/if}

<ConfirmDialog
  open={pendingChipDelete !== null}
  title={translate($locale, 'nt.chat.delete.confirm.title')}
  body={translate($locale, 'nt.chat.delete.confirm.body')}
  confirmLabel={translate($locale, 'nt.chat.delete.confirm.confirm')}
  cancelLabel={translate($locale, 'nt.common.cancel')}
  danger
  onconfirm={() => void confirmChipDelete()}
  oncancel={() => (pendingChipDelete = null)}
/>

<style>
  .stateA {
    flex: 1;
    display: grid;
    place-items: center;
    padding: var(--nt-space-6);
  }
  .card {
    max-width: 480px;
    display: grid;
    gap: var(--nt-space-4);
    text-align: center;
  }
  .card h1 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 28px;
    color: var(--text-primary);
  }
  .desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    line-height: 1.6;
    color: var(--text-secondary);
  }
  .register {
    justify-self: center;
    display: inline-flex;
    align-items: center;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--accent-green);
    border: 1px solid transparent;
    border-radius: var(--nt-radius-input);
    color: var(--nt-on-accent);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
  }
  .register:hover {
    background: var(--accent-green-hover);
  }
  .register:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .center {
    flex: 1;
    display: grid;
    place-items: center;
    padding: var(--nt-space-6);
  }
  .spinner {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid var(--border-default);
    border-top-color: var(--text-secondary);
    animation: nt-page-spin 0.8s linear infinite;
  }
  @keyframes nt-page-spin {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation-duration: 1.6s;
    }
  }
  .thinking {
    padding: var(--nt-space-1) 0;
  }
  .dialog {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }
  /* §TWO-LEVEL CHAT (owner directive 2026-12-09) — MOBILE (<768px):
   * LEVEL 1 (.chat-layer) — the whole dialog except the input, ONE fixed
   * full-screen layer the keyboard can never resize (it just overlays
   * the bottom: the footer placeholder and possibly the last message sit
   * behind the keyboard — owner-accepted). LEVEL 2 (.composer-layer) —
   * the input block ALONE, fixed, its bottom edge pinned to the VISIBLE
   * viewport's bottom (--app-top + --app-height from the §19.2 driver):
   * the keyboard changes nothing in the layout — the composer rides the
   * keyboard's top edge (z-index 10, above level 1, below the
   * drawer/scrim 30 and the modals 40) and settles back onto the footer
   * placeholder when the keyboard closes. Both layers are opaque
   * (--bg-canvas). No viewport-fixed element here touches anything the
   * keyboard machinery needs, and NO body transform exists in this mode
   * (panCompensation: false) — the composer's `top` IS the
   * compensation. */
  .chat-layer {
    position: fixed;
    inset: 0;
    z-index: 0;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--bg-canvas);
  }
  .composer-layer {
    position: fixed;
    left: 0;
    right: 0;
    /* §APP-KB: the bottom edge = the KEYBOARD'S OVERLAP of the layout
     * viewport (clientHeight - visualViewport.height, written by the
     * §19.2 driver) — PAN- AND SCROLL-INDEPENDENT: a fixed element is
     * screen-stable, so the composer stays glued to the keyboard's top
     * edge no matter how iOS pans or scrolls underneath. The former
     * `top = --app-top + --app-height` JUMPED the composer up: the
     * focus-time offsetTop spike landed in the sum and Safari 26 reports
     * vv.height excluding the bottom safe-area. Grows UPWARD from the
     * pinned bottom (the textarea auto-grow lifts the block, never
     * detaches it from the keyboard). */
    bottom: var(--app-kb, 0px);
    z-index: 10;
    flex: none;
    background: var(--bg-canvas);
  }
  .composer-footer {
    flex: none;
  }
  /* §TWO-LEVEL CHAT — DESKTOP (≥768px): no keyboard machinery needed —
   * the plain in-flow column (the pre-two-level layout), the footer
   * placeholder hidden. */
  @media (min-width: 768px) {
    .chat-layer,
    .composer-layer {
      position: static;
      transform: none;
    }
    .composer-footer {
      display: none;
    }
  }
  /* §21.1: the transcript region's relative wrapper — the host of the
   * empty-state backdrop (absolute, z-index 2 above the transcript's
   * relative z-index 1, never shifts anything; `isolation: isolate`
   * makes this wrapper a real stacking context so the raised backdrop
   * z-index can never escape the transcript region and paint above
   * page-level chrome — header, composer, thinking indicator — under
   * future edits). */
  .transcript-area {
    position: relative;
    isolation: isolate;
    flex: 1;
    min-height: 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .banner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-3);
    padding: var(--nt-space-2) var(--nt-space-4);
    background: color-mix(in srgb, var(--warning) 12%, var(--bg-canvas));
    border-bottom: 1px solid var(--border-muted);
  }
  .banner p {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-primary);
  }
  .banner a {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--accent-blue);
    text-decoration: none;
  }
  .banner a:hover {
    text-decoration: underline;
  }
  .banner a:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  .transcript-error {
    flex: 1;
    display: grid;
    place-items: center;
    padding: var(--nt-space-6);
  }  .dialog .thinking {
    padding: var(--nt-space-1) var(--nt-space-4);
  }
  .bubble-error {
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
  /* §QUOTA attention line: the warning-tinted panel (the harness
   * banner's treatment) — the head announces, the countdown ticks. */
  .quota-note {
    display: flex;
    align-items: flex-start;
    gap: var(--nt-space-3);
    margin: 0 var(--nt-space-4) var(--nt-space-2);
    padding: var(--nt-space-3);
    background: color-mix(in srgb, var(--warning) 12%, var(--bg-canvas));
    border: 1px solid color-mix(in srgb, var(--warning) 45%, transparent);
    border-radius: var(--nt-radius-card);
    color: var(--text-primary);
  }
  .quota-glyph {
    flex: none;
    margin-top: 2px;
    color: var(--warning);
  }
  .quota-head {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
  }
  .quota-line {
    margin: var(--nt-space-1) 0 0;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .bubble-text {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    flex: 1;
  }
  .bubble-retry {
    flex: none;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .bubble-retry:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .bubble-retry:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .composer-area {
    flex: none;
    padding: var(--nt-space-3) var(--nt-space-4) var(--nt-space-4);
  }
</style>
