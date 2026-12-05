<script lang="ts">
  /**
   * /harness — Sessions (DESIGN §4.3): the dialog with your agent. Three
   * states keyed off GET /api/me (the session store) + GET …/chats (the
   * chatState store the layout's Poller feeds):
   *
   * - A — no agent: ONLY the centered "Create your agent" block + a single
   *   green Register button;
   * - B — agent, no sessions: gradient logo + welcome + the composer
   *   (Enter creates the first session: POST chats {title ~48 chars} →
   *   POST chats/{chat_id} {message} → refetch → state C);
   * - C — sessions exist: compact header (agent link pinned to the Agent
   *   Card's supportedInterfaces[0].url, fallback public_url — never
   *   recomposed; connection chip 200/401/403/no-token) + transcript
   *   (bubbles / agent blocks / collapsible tool-call rows) + composer.
   *
   * The page owns the transcript + send state; the sidebar list is the
   * layout's (chatState). Session switching happens via ?chat= (the
   * layout navigates, this page auto-selects the newest when the param is
   * absent). No Poller in this file (TZ §I7).
   */
  import { page } from '$app/state';
  import { goto, replaceState } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import { activeAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { NotextApiError } from '@bleak/api-client/notext';
  import { getAgentToken } from '#lib/notext/agentTokens';
  import {
    chats,
    chatsStatus,
    refreshChats,
    createChatSession,
    deleteChatSession,
    newestFirst
  } from '#lib/notext/chatState';
  import { buildTranscript, type TranscriptTurn } from '#lib/notext/toolcalls';
  import AgentHeader from '#lib/components/notext/sessions/AgentHeader.svelte';
  import Transcript from '#lib/components/notext/sessions/Transcript.svelte';
  import Composer from '#lib/components/notext/sessions/Composer.svelte';
  import ThinkingIndicator from '#lib/components/notext/sessions/ThinkingIndicator.svelte';
  import SessionChipRow from '#lib/components/notext/sessions/SessionChipRow.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import GradientLogo from '#lib/components/notext/kit/GradientLogo.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';

  const registerRoute = resolve('/harness/register');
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

  const stage = $derived.by<'A' | 'B' | 'C' | 'boot' | 'boot-error' | 'list-error'>(() => {
    if ($session === null) return 'boot-error';
    if (agent === null) return 'A';
    if ($chatsStatus === 'loading') return 'boot';
    if ($chatsStatus === 'error' && $chats.length === 0 && routeChat === null) {
      return 'list-error';
    }
    return $chats.length > 0 ? 'C' : 'B';
  });

  // no ?chat= param + sessions exist → select the newest (replaceState keeps
  // the deep link shareable); none remain → state B
  $effect(() => {
    if (stage === 'A' || stage === 'boot' || stage === 'boot-error' || stage === 'list-error') {
      return;
    }
    if (routeChat !== null) return;
    const newest = newestFirst($chats)[0];
    if (newest !== undefined) {
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void replaceState(`${resolve('/harness')}?chat=${encodeURIComponent(newest.id)}`, {});
    }
  });

  // --- transcript -----------------------------------------------------------------

  let turns = $state<TranscriptTurn[]>([]);
  let transcriptStatus = $state<'idle' | 'loading' | 'ready'>('idle');
  let transcriptError = $state(false);
  let loadedChatId = $state<string | null>(null);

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

  // --- connection chip + the pinned header link ------------------------------------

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
    // the OwnedAgent public_url is the immediate fallback; the Agent Card's
    // supportedInterfaces[0].url overrides it once fetched (both are
    // server-provided — never recomposed client-side)
    headerUrl = currentAgent.public_url ?? null;
    connection = 'none';
    void checkConnection();
    notext
      .agentCard(currentAgent.slug)
      .then((card) => {
        const pinned = card.supportedInterfaces?.[0]?.url;
        if (typeof pinned === 'string' && pinned !== '') headerUrl = pinned;
      })
      .catch(() => {
        /* the public_url fallback stands */
      });
  });

  // --- send + the state-B create flow ----------------------------------------------

  let composerValue = $state('');
  let busy = $state(false);
  let sendError = $state<'llm' | 'token' | 'generic' | null>(null);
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

  function mapSendError(error: unknown): 'llm' | 'token' | 'generic' {
    if (error instanceof NotextApiError) {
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

  async function send(message: string): Promise<void> {
    if (agent === null || busy) return;
    if (activeChatId === null) {
      await createFirst(message); // state B: Enter creates the first session
      return;
    }
    const chatId = activeChatId;
    const token = getAgentToken(agent.id);
    if (token === null) {
      connection = 'none';
      sendError = 'token';
      return;
    }
    busy = true;
    sendError = null;
    errorDetail = '';
    lastSent = message;
    // the optimistic user turn — the refetch replaces it with server truth
    turns = [...turns, { kind: 'user', id: `optimistic-${turns.length}`, content: message }];
    try {
      await notext.postChatMessage(agent.id, chatId, message, token);
      await loadTranscript(chatId); // one refetch — tool-turn reconciliation
      await refreshChats();
      composerValue = '';
      lastSent = null;
    } catch (error) {
      sendError = mapSendError(error);
      // reconcile with the server truth (the user turn may be persisted)
      await loadTranscript(chatId).catch(() => {});
    } finally {
      busy = false;
    }
  }

  function retry(): void {
    if (lastSent === null || busy) return;
    void send(lastSent); // the exact message re-sent; the text stayed in the textarea
  }

  /** State B create flow (pinned): create {title: first ~48 chars} → 201 →
   * POST the message → refetch → state C with the new session active. */
  async function createFirst(message: string): Promise<void> {
    if (agent === null || busy) return;
    const token = getAgentToken(agent.id);
    if (token === null) {
      connection = 'none';
      sendError = 'token';
      return;
    }
    busy = true;
    sendError = null;
    errorDetail = '';
    lastSent = message;
    const title = message.trim().slice(0, 48);
    try {
      const created = await createChatSession(agent.id, title);
      let posted = false;
      try {
        await notext.postChatMessage(agent.id, created.chat_id, message, token);
        posted = true;
      } catch (error) {
        // the session exists (the user turn is persisted) — fall through
        // to state C; the bubble + the preserved text carry the retry
        sendError = mapSendError(error);
      }
      await refreshChats();
      if (posted) {
        composerValue = '';
        lastSent = null;
      }
      // the create flow lands on the new session (dynamic ?chat= param)
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(`${resolve('/harness')}?chat=${encodeURIComponent(created.chat_id)}`, {
        replaceState: true
      });
    } catch (error) {
      sendError = mapSendError(error);
    } finally {
      busy = false;
    }
  }

  // --- copy -------------------------------------------------------------------------

  const emptyTitle = $derived(translate($locale, 'nt.harness.empty.title'));
  const emptyDesc = $derived(translate($locale, 'nt.harness.empty.desc'));
  const emptyButton = $derived(translate($locale, 'nt.harness.empty.button'));
  const welcome = $derived(translate($locale, 'nt.harness.welcome', { name: agentName }));
  const retryLabel = $derived(translate($locale, 'nt.chat.error.retry'));
  const transcriptErrorText = $derived(translate($locale, 'nt.chat.transcript.error'));
  const listErrorText = $derived(translate($locale, 'nt.harness.sessions.error'));
  const settingsLink = $derived(translate($locale, 'nt.shell.nav.settings'));

  function selectFromChip(id: string): void {
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/harness')}?chat=${encodeURIComponent(id)}`, { replaceState: true });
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
      // next newest becomes active (the auto-select), or state B if none remain
      void goto(resolve('/harness'), { replaceState: true });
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
{:else if stage === 'B'}
  <section class="stateB">
    <div class="welcome">
      <GradientLogo size={64} />
      <p class="welcome-text">{welcome}</p>
      {#if busy}
        <div class="thinking">
          <ThinkingIndicator />
        </div>
      {/if}
      {#if sendError !== null && sendError !== 'token'}
        <div class="bubble-error">
          <p class="bubble-text">{sendErrorText}</p>
          {#if sendError === 'llm'}
            <button type="button" class="bubble-retry" onclick={retry}>{retryLabel}</button>
          {/if}
        </div>
      {/if}
      <div class="welcome-composer">
        <Composer
          agentName={agentName}
          {busy}
          bind:value={composerValue}
          onsend={(message) => void send(message)}
        />
      </div>
    </div>
  </section>
{:else}
  <section class="dialog">
    <AgentHeader name={agentName} url={headerUrl} status={connection} />
    {#if sendError === 'token'}
      <div class="banner" role="alert">
        <p>{sendErrorText}</p>
        <!-- the #token anchor rides on a resolved route (Settings deep link) -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a href={settingsAnchor}>{settingsLink}</a>
      </div>
    {/if}
    <SessionChipRow
      chats={$chats}
      {activeChatId}
      onselect={selectFromChip}
      ondelete={requestChipDelete}
    />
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
      <Transcript {turns} loading={transcriptStatus === 'loading'} />
    {/if}
    {#if busy}
      <div class="thinking">
        <ThinkingIndicator />
      </div>
    {/if}
    {#if sendError !== null && sendError !== 'token'}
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
  .stateB {
    flex: 1;
    display: grid;
    place-items: center;
    padding: var(--nt-space-6);
  }
  .welcome {
    max-width: 480px;
    display: grid;
    gap: var(--nt-space-5);
    justify-items: center;
  }
  .welcome-text {
    margin: 0;
    max-width: 40ch;
    text-align: center;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    line-height: 1.6;
    color: var(--text-secondary);
  }
  .welcome-composer {
    width: min(480px, 100%);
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
  }
  .dialog .thinking {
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
  /* §13.3.3 overlap guard: the chat composer's bottom row keeps the 96px
   * mobile-dock clearance (the empty-state overlay is exempt — it sits
   * above the composer anyway). */
  @media (max-width: 767px) {
    .composer-area {
      padding-bottom: calc(var(--nt-space-6) + 96px);
    }
  }
</style>
