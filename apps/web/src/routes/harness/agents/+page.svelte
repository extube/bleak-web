<script lang="ts">
  /**
   * /harness/agents (DESIGN §4.5, TZ §8.4, §13.1): everything about the
   * agent except the conversation. Panels in order: selector row (v1 = one
   * chip) → identity (inline edit → PUT /api/agents/{id}) → agent files
   * (inline editor; save PUT, custom-only DELETE, path-validated "New
   * file", the persona-only prompt preview; §13.1.6 puts the portability
   * export/import icon buttons in this panel's header row) → network
   * (public A2A JSON-RPC: tasks/list + tasks/get, the counterparty pin)
   * → danger zone (typed-slug delete). The standalone Portability panel
   * is gone (§13.1.6); in the no-agent state the import icon stays
   * reachable at the top-right of the no-agent card.
   *
   * §13.1.1: the "Agent files" list EXCLUDES system prompt files — the
   * page filters the file-meta load (kind === 'system', plus a defensive
   * `prompts/system-*.md` path backstop); the list component stays
   * presentational. §13.1.5: the prompt preview assembles the user's
   * persona prompt client-side (IDENTITY → SOUL → SKILL via
   * GET …/files/{path}); GET /api/agents/{id}/prompt is dropped from
   * this UI.
   *
   * Custody & degradation (TZ §I5): the agent-token surface (identity /
   * files / prompt / export) degrades to the token-invalid state with a
   * Settings link — the session-scoped panels keep rendering; a session
   * 401 clears the store and redirects to /login?next=… The `?agent=`
   * param syncs the selection (persisted to notext.activeAgent). The
   * token 'sendMessage' never appears here (TZ §I7); no Poller.
   */
  import { goto, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession } from '#lib/notext/session';
  import { activeAgent, setActiveAgent, clearActiveAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { getAgentToken, saveAgentToken, clearAgentToken } from '#lib/notext/agentTokens';
  import {
    assembleBundle,
    importBundle,
    type A2aBundle,
    type BundleImportResult
  } from '#lib/notext/bundle';
  import AgentSelector from '#lib/components/notext/agents/AgentSelector.svelte';
  import IdentityCard from '#lib/components/notext/agents/IdentityCard.svelte';
  import PersonaFiles from '#lib/components/notext/agents/PersonaFiles.svelte';
  import NetworkPanel from '#lib/components/notext/agents/NetworkPanel.svelte';
  import PortabilityPanel from '#lib/components/notext/agents/PortabilityPanel.svelte';
  import DangerZone from '#lib/components/notext/agents/DangerZone.svelte';
  import TokenReveal from '#lib/components/notext/register/TokenReveal.svelte';
  import type {
    A2aTask,
    AgentFile,
    AgentFileMeta,
    FileKind,
    NotextAgent,
    NotextApiError
  } from '@bleak/api-client/notext';
  import { MODE } from '#lib/notext/flags';

  const RETURN_PATH = '/harness/agents';
  const agentsHref = resolve('/harness/agents');
  const registerHref = resolve('/harness/register');
  const harnessHref = resolve('/harness');
  const settingsAnchor = resolve('/harness/settings') + '#token';

  const title = $derived(translate($locale, 'nt.agents.title' as MessageKey));
  const noAgent = $derived(translate($locale, 'nt.agents.no_agent' as MessageKey));
  const registerLabel = $derived(translate($locale, 'nt.harness.empty.button' as MessageKey));
  const tokenInvalid = $derived(translate($locale, 'nt.agents.token.invalid' as MessageKey));
  const tokenSuspended = $derived(translate($locale, 'nt.agents.token.suspended' as MessageKey));
  const tokenNone = $derived(translate($locale, 'nt.agents.token.none' as MessageKey));
  const settingsLink = $derived(translate($locale, 'nt.agents.token.settings' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.common.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.reveal.copied' as MessageKey));
  let revealToken = $state<string | null>(null);
  let importFailures = $state<string[]>([]);
  const partialNote = $derived(
    translate($locale, 'nt.agents.portability.imported_partial' as MessageKey, {
      paths: importFailures.join(', ')
    })
  );

  // --- agent selection (?agent= sync, persisted) ------------------------------
  const agents = $derived($session?.agents ?? []);
  const routeAgent = $derived(page.url.searchParams.get('agent'));
  const agent = $derived.by(() => {
    if (agents.length === 0) return null;
    const fromRoute = routeAgent !== null ? agents.find((a) => a.id === routeAgent) : undefined;
    return fromRoute ?? agents.find((a) => a.id === $activeAgent) ?? agents[0] ?? null;
  });
  const agentSlug = $derived(agent?.slug ?? '');

  // the just-deleted agent id — the sync effect must NOT re-persist it
  let deletedAgentId = $state<string | null>(null);

  $effect(() => {
    if (agent === null || deletedAgentId === agent.id) return;
    if ($activeAgent !== agent.id) setActiveAgent(agent.id);
    if (routeAgent !== agent.id) {
      // the ?agent= sync URL is built from the resolve()-ed route
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void replaceState(`${agentsHref}?agent=${encodeURIComponent(agent.id)}`, {});
    }
  });

  // --- the token surface ------------------------------------------------------
  type TokenState = 'ok' | 'invalid' | 'suspended' | 'none';
  let tokenState = $state<TokenState>('ok');

  // --- identity -----------------------------------------------------------------
  type DetailStatus = 'loading' | 'ready' | 'error';
  let detail = $state<NotextAgent | null>(null);
  let detailStatus = $state<DetailStatus>('loading');
  let detailError = $state<{ message: string; code: string } | null>(null);

  // --- files ------------------------------------------------------------------------
  type FilesStatus = 'loading' | 'ready' | 'error';
  let files = $state<AgentFileMeta[]>([]);
  let filesStatus = $state<FilesStatus>('loading');
  let filesError = $state<{ message: string; code: string } | null>(null);

  /**
   * §13.1.1 (pinned): a file is a system prompt iff kind === 'system'.
   * The list renders only identity | soul | skill | custom rows; the
   * defensive secondary check hides a `prompts/system-*.md` row even if
   * a future seed changed its kind. The page filters the meta load —
   * PersonaFiles receives an already-filtered array.
   */
  const SYSTEM_PATH_RE = /^prompts\/system-.*\.md$/;

  function userFileMetas(listing: AgentFileMeta[]): AgentFileMeta[] {
    return listing.filter((meta) => meta.kind !== 'system' && !SYSTEM_PATH_RE.test(meta.path));
  }

  async function loadDetail(agentId: string, agentToken: string | null): Promise<void> {
    if (agentToken === null) {
      tokenState = 'none';
      detailStatus = 'ready';
      filesStatus = 'ready';
      files = [];
      return;
    }
    detailStatus = 'loading';
    detailError = null;
    filesStatus = 'loading';
    filesError = null;
    try {
      detail = await notext.getAgent(agentId, agentToken);
      tokenState = 'ok';
      detailStatus = 'ready';
    } catch (error) {
      markTokenFailure(error);
      detailStatus = 'error';
      detailError = { message: humanMessage(error), code: apiCode(error) ?? '' };
    }
    try {
      const listing = await notext.listFiles(agentId, agentToken);
      files = userFileMetas(listing);
      filesStatus = 'ready';
    } catch (error) {
      markTokenFailure(error);
      filesStatus = 'error';
      filesError = { message: humanMessage(error), code: apiCode(error) ?? '' };
    }
  }

  /** Reload the token-scoped surface when the agent (or its token) changes. */
  $effect(() => {
    if (agent === null) return;
    const agentId = agent.id;
    const agentToken = getAgentToken(agentId);
    void loadDetail(agentId, agentToken);
  });

  function markTokenFailure(error: unknown): void {
    if (!isApiError(error)) return;
    if (error.status === 401) tokenState = 'invalid';
    else if (error.status === 403) tokenState = 'suspended';
  }

  async function saveIdentity(patch: { name?: string; description?: string }): Promise<void> {
    if (agent === null || tokenToken() === null) {
      throw new Error('no-token');
    }
    try {
      detail = await notext.updateAgent(agent.id, patch, tokenToken() as string);
      void refreshSession(); // the sidebar's name follows
    } catch (error) {
      markTokenFailure(error);
      throw error;
    }
  }

  /** The token read at call time (the custody module is the only writer). */
  function tokenToken(): string | null {
    return agent !== null ? getAgentToken(agent.id) : null;
  }

  // --- files closures (the page owns the token + degradation) -------------------
  async function filesLoadFile(path: string): Promise<AgentFile> {
    const agentToken = tokenToken();
    if (agent === null || agentToken === null) throw new Error('no-token');
    try {
      return await notext.getFile(agent.id, path, agentToken);
    } catch (error) {
      markTokenFailure(error);
      throw error;
    }
  }

  async function filesSaveFile(
    path: string,
    content: string,
    kind: string,
    language?: string
  ): Promise<void> {
    const agentToken = tokenToken();
    if (agent === null || agentToken === null) throw new Error('no-token');
    try {
      await notext.putFile(
        agent.id,
        path,
        { content, kind: kind as FileKind, ...(language !== undefined ? { language } : {}) },
        agentToken
      );
    } catch (error) {
      markTokenFailure(error);
      throw error;
    }
  }

  async function filesDeleteFile(path: string): Promise<void> {
    const agentToken = tokenToken();
    if (agent === null || agentToken === null) throw new Error('no-token');
    try {
      await notext.deleteFile(agent.id, path, agentToken);
    } catch (error) {
      markTokenFailure(error);
      throw error;
    }
  }

  // §13.1.5: the GET …/prompt endpoint is dropped from this UI — the
  // persona preview assembles client-side through filesLoadFile above.

  // --- network (public A2A, no auth) -------------------------------------------------
  async function networkListTasks(params: {
    status?: string;
    contextId?: string;
    pageSize: number;
    cursor?: string;
  }): Promise<{ tasks: A2aTask[]; nextCursor: string | null }> {
    if (agent === null) return { tasks: [], nextCursor: null };
    return notext.a2aListTasks(agent.slug, params);
  }

  async function networkGetTask(id: string): Promise<A2aTask> {
    if (agent === null) throw new Error('no-agent');
    // historyLength OMITTED — absent = full history (server semantics).
    return notext.a2aGetTask(agent.slug, { id });
  }

  // --- portability ------------------------------------------------------------------
  const owned = $derived(($session?.agents?.length ?? 0) > 0);

  async function exportBundle(): Promise<A2aBundle> {
    const agentToken = tokenToken();
    if (agent === null || agentToken === null) throw new Error('no-token');
    const [agentDetail, listing, profiles] = await Promise.all([
      notext.getAgent(agent.id, agentToken),
      notext.listFiles(agent.id, agentToken),
      notext.listProfiles(agent.id, agentToken)
    ]);
    tokenState = 'ok';
    const contents: AgentFile[] = [];
    for (const meta of listing) {
      contents.push(await notext.getFile(agent.id, meta.path, agentToken));
    }
    return assembleBundle({ agent: agentDetail, files: contents, profiles });
  }

  async function runImport(bundle: A2aBundle): Promise<BundleImportResult> {
    const result = await importBundle(
      {
        owned: () => ($session?.agents?.length ?? 0) > 0,
        register: (body) => notext.registerMyAgent(body),
        saveToken: saveAgentToken,
        putFile: async (agentId, path, content, kind, language, agentToken) => {
          await notext.putFile(
            agentId,
            path,
            { content, kind, ...(language !== undefined ? { language } : {}) },
            agentToken
          );
        },
        upsertProfile: async (agentId, kind, text, tags, agentToken) => {
          await notext.upsertProfile(
            agentId,
            { kind, text, ...(tags !== undefined ? { tags } : {}) },
            agentToken
          );
        },
        // §13.4.1: the bundle's url_mode is OVERRIDDEN by the MODE rule —
        // Path only in DEV; STAGE/PROD always Subdomain.
        urlMode: () => (MODE === 'DEV' ? 'path' : 'subdomain')
      },
      bundle
    );
    if (result.kind === 'imported') {
      void refreshSession(); // the sidebar sees the imported agent
    }
    if (result.kind === 'http' && result.error.status === 401) {
      // Session expired mid-import → the login redirect (guard semantics).
      redirectToLogin();
    }
    return result;
  }

  function handleImported(importToken: string, failedPaths: string[]): void {
    revealToken = importToken;
    importFailures = failedPaths;
  }

  // --- danger zone ------------------------------------------------------------------
  async function deleteAgent(): Promise<void> {
    if (agent === null) return;
    try {
      await notext.deleteMyAgent(agent.id);
    } catch (error) {
      if (isApiError(error) && error.status === 404) {
        void refreshSession(); // gone already — the list self-heals
      }
      if (isApiError(error) && error.status === 401) {
        session.set(null);
        redirectToLogin();
      }
      throw error; // DangerZone renders the mapped inline copy
    }
    // 204 → clear the local custody keys → /harness (state A).
    deletedAgentId = agent.id; // the sync effect must not resurrect the key
    clearAgentToken(agent.id);
    clearActiveAgent();
    void refreshSession();
    void goto(harnessHref);
  }

  // --- session 401 → login redirect (guard rule, TZ §I5) ------------------------------
  function redirectToLogin(): void {
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/login')}?next=${encodeURIComponent(RETURN_PATH)}`);
  }

  // --- shared error helpers (structural, no instanceof coupling) ----------------------
  function isApiError(error: unknown): error is NotextApiError {
    return (
      error instanceof Error &&
      error.name === 'NotextApiError' &&
      typeof (error as NotextApiError).status === 'number' &&
      typeof (error as NotextApiError).code === 'string'
    );
  }

  function apiCode(error: unknown): string | null {
    return isApiError(error) ? error.code : null;
  }

  /** The server's human message verbatim: NotextApiError composes
   * `notext-node <status> (<code>) on <endpoint>: <message>` — strip the
   * transport prefix so only the server's own text is shown. */
  function humanMessage(error: unknown): string {
    if (!isApiError(error)) return translate($locale, 'nt.common.error.generic' as MessageKey);
    const prefix = `notext-node ${error.status} (${error.code}) on ${error.endpoint}: `;
    return error.message.startsWith(prefix) ? error.message.slice(prefix.length) : error.message;
  }

  const tokenNote = $derived(
    tokenState === 'invalid'
      ? tokenInvalid
      : tokenState === 'suspended'
        ? tokenSuspended
        : tokenNone
  );
</script>

<div class="page">
  {#if revealToken !== null}
    {#if importFailures.length > 0}
      <div class="partial" role="status">{partialNote}</div>
    {/if}
    <section class="agents">
      <TokenReveal token={revealToken} dialogHref={harnessHref} />
    </section>
  {:else}
    <h1 class="page-title">{title}</h1>

    <section class="agents">
    {#if $session === null}
      <p class="note">{translate($locale, 'nt.common.loading' as MessageKey)}</p>
    {:else if agents.length === 0}
      <div class="no-agent">
        <div class="no-agent-head">
          <span></span>
          <!-- §13.1.6: the import icon stays reachable at the top-right of
               the no-agent card (export needs an agent — not offered) -->
          <PortabilityPanel
            onexport={exportBundle}
            runImport={runImport}
            owned={false}
            exportable={false}
            onimported={handleImported}
          />
        </div>
        <p class="note">{noAgent}</p>
        <a class="register-link" href={registerHref}>{registerLabel}</a>
      </div>
    {:else if agent !== null}
      <AgentSelector agents={agents} selectedId={agent.id} onselect={setActiveAgent} />

      {#if tokenState === 'ok' && detailStatus === 'ready' && detail !== null}
        <IdentityCard
          agent={detail}
          onSave={saveIdentity}
          loadCard={() => notext.agentCard(agentSlug)}
          {copyLabel}
          {copiedLabel}
        />
      {:else if tokenState !== 'ok'}
        <div class="degraded" role="status">
          <p class="note">{tokenNote}</p>
          <!-- the Settings deep link is the resolve()-ed route + the #token anchor -->
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
          <a class="settings-link" href={settingsAnchor}>{settingsLink}</a>
        </div>
      {:else if detailStatus === 'error'}
        <div class="degraded">
          <p class="note">{detailError?.message}</p>
        </div>
      {:else}
        <div class="skeleton" aria-hidden="true"></div>
      {/if}

      {#if tokenState === 'ok' && filesStatus === 'ready'}
        <PersonaFiles
          {files}
          loadFile={filesLoadFile}
          saveFile={filesSaveFile}
          deleteFile={filesDeleteFile}
          onChanged={() => {
            const agentToken = tokenToken();
            if (agent !== null) void loadDetail(agent.id, agentToken);
          }}
        >
          {#snippet actions()}
            <!-- §13.1.6: export/import icon buttons at the top of the
                 persona block (the standalone panel is gone) -->
            <PortabilityPanel
              onexport={exportBundle}
              runImport={runImport}
              {owned}
              exportable={agent !== null}
              onimported={handleImported}
            />
          {/snippet}
        </PersonaFiles>
      {:else if tokenState !== 'ok'}
        <div class="degraded" role="status">
          <p class="note">{tokenNote}</p>
          <!-- the Settings deep link is the resolve()-ed route + the #token anchor -->
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
          <a class="settings-link" href={settingsAnchor}>{settingsLink}</a>
        </div>
      {:else if filesStatus === 'error'}
        <div class="degraded">
          <p class="note">{filesError?.message}</p>
        </div>
      {:else}
        <div class="skeleton" aria-hidden="true"></div>
      {/if}

      <NetworkPanel listTasks={networkListTasks} getTask={networkGetTask} />

      {#if agent !== null}
        <DangerZone
          agentId={agent.id}
          slug={agent.slug}
          name={agent.name ?? agent.slug}
          onDelete={deleteAgent}
        />
      {/if}
    {/if}
    </section>
  {/if}
</div>

<style>
  /* §13.3.2: the Agents content column gains a left margin (64px
   * --nt-space-8 at ≥768px; 16px on mobile) and the page title gets the
   * 32px gap below it (the margin replaces the old grid-gap adjacency).
   * The token reveal rides the same column (its internals are §13.5's). */
  .page {
    padding-left: var(--nt-space-4);
  }
  .agents {
    max-width: 760px;
    width: 100%;
    display: grid;
    gap: 16px;
  }
  .page-title {
    margin: 0 0 var(--nt-space-6);
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  @media (min-width: 768px) {
    .page {
      padding-left: var(--nt-space-8);
    }
  }
  /* §13.3.3 overlap guard: scrollable page content clears the mobile dock */
  @media (max-width: 767px) {
    .page {
      padding-bottom: calc(var(--nt-space-6) + 96px);
    }
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .no-agent {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .no-agent-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }
  .register-link,
  .settings-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  /* §7 focus discipline: the links show the focus ring */
  .register-link:focus-visible,
  .settings-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  .degraded {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
    padding: var(--nt-space-4);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-left: 3px solid var(--warning);
    border-radius: var(--nt-radius-card);
  }
  .skeleton {
    height: 220px;
    background: var(--bg-surface);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-card);
  }
  .partial {
    padding: var(--nt-space-3) var(--nt-space-4);
    background: var(--bg-surface);
    border: 1px solid var(--warning);
    border-radius: var(--nt-radius-card);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--warning);
    line-height: 1.6;
  }
</style>
