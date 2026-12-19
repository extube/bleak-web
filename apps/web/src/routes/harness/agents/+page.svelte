<script lang="ts">
  /**
   * /harness/agents (DESIGN §4.5, TZ §8.4, §13.1, §18.2, §25.1; §26.2):
   * everything about the agent except the conversation. Panels in order:
   * selector row (v1 = one chip) → identity (display-only card, §25.1 —
   * the inline edit retires with it) → agent files (inline editor; save
   * PUT, custom-only DELETE; the persona-only prompt preview is REMOVED,
   * §26.2.2 — the button and its modal are gone; §13.1.6/§18.2 puts the
   * portability EXPORT icon button in this panel's header row — import
   * and "New file" are deleted, the §18.2 rules) → the OWNER-contacts
   * block (the owner directive 2026-12-18: the session-surface CRUD
   * GET/POST/PUT/DELETE /api/me/agents/{id}/contacts — list, add with
   * the kind select + the blue-dotted "+" button, inline edit, delete;
   * the cookie flows — no agent token) → danger zone (typed-slug
   * delete). Every block carries the §26.2.1 description
   * footer (muted small text, the block shell's last child). The network
   * panel itself is DELETED (Concept §19.1, DESIGN §20.1 — the whole agent↔agent
   * A2A section); the a2aView layer stays a tested pure library with zero
   * UI importers (sweep-pinned). The
   * standalone Portability panel is gone (§13.1.6); in the no-agent state
   * the card carries NO portability controls at all (§14.1.2 — export is
   * meaningless without an agent; the icon renders only with an agent).
   * Bundle import has NO UI entry anywhere (§18.2a — the §14.1 ratified
   * consequence); the machinery lives on as tested pure library code in
   * lib/notext/bundle (zero UI importers, sweep-pinned).
   *
   * §13.1.1: the "Agent files" list EXCLUDES system prompt files — the
   * page filters the file-meta load (kind === 'system', plus a defensive
   * `prompts/system-*.md` path backstop); the list component stays
   * presentational. §13.1.5/§26.2.2: the prompt preview is REMOVED (the
   * button + PromptPreviewModal are gone; the per-file load machinery
   * STAYS — the file viewer uses it); GET /api/agents/{id}/prompt is
   * dropped from this UI.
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
  import { getAgentToken, clearAgentToken } from '#lib/notext/agentTokens';
  import { assembleBundle, type A2aBundle } from '#lib/notext/bundle';
  import AgentSelector from '#lib/components/notext/agents/AgentSelector.svelte';
  import IdentityCard from '#lib/components/notext/agents/IdentityCard.svelte';
  import PersonaFiles from '#lib/components/notext/agents/PersonaFiles.svelte';
  import ContactsPanel from '#lib/components/notext/agents/ContactsPanel.svelte';
  import PortabilityPanel from '#lib/components/notext/agents/PortabilityPanel.svelte';
  import DangerZone from '#lib/components/notext/agents/DangerZone.svelte';
  import TokenReveal from '#lib/components/notext/register/TokenReveal.svelte';
  import type {
    AgentFile,
    AgentFileMeta,
    ContactInput,
    FileKind,
    NotextAgent,
    NotextApiError,
    OwnerContact
  } from '@bleak/api-client/notext';

  const RETURN_PATH = '/harness/agents';
  const agentsHref = resolve('/harness/agents');
  const registerHref = resolve('/record');
  const harnessHref = resolve('/harness');
  const settingsAnchor = resolve('/harness/settings') + '#token';

  const title = $derived(translate($locale, 'nt.agents.title' as MessageKey));
  const noAgent = $derived(translate($locale, 'nt.agents.no_agent' as MessageKey));
  const registerLabel = $derived(translate($locale, 'nt.harness.empty.button' as MessageKey));
  // Guest state (owner directive 2026-12-15): the why-register copy is
  // the empty-state description; the button opens /record.
  const isGuest = $derived($session?.guest === true);
  const guestDesc = $derived(translate($locale, 'nt.harness.empty.desc' as MessageKey));
  const guestCreate = $derived(translate($locale, 'nt.guest.create' as MessageKey));
  const tokenInvalid = $derived(translate($locale, 'nt.agents.token.invalid' as MessageKey));
  const tokenSuspended = $derived(translate($locale, 'nt.agents.token.suspended' as MessageKey));
  const tokenNone = $derived(translate($locale, 'nt.agents.token.none' as MessageKey));
  const settingsLink = $derived(translate($locale, 'nt.agents.token.settings' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.common.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.reveal.copied' as MessageKey));
  let revealToken = $state<string | null>(null);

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
    // the contacts are the SESSION surface (the cookie flows — no agent
    // token): loaded on every agent change, independent of the custody
    void loadContacts(agentId);
  });

  function markTokenFailure(error: unknown): void {
    if (!isApiError(error)) return;
    if (error.status === 401) tokenState = 'invalid';
    else if (error.status === 403) tokenState = 'suspended';
  }

  // --- contacts (the owner directive 2026-12-18): the session-surface CRUD
  // --- (GET/POST/PUT/DELETE /api/me/agents/{id}/contacts) — NO bearer (the
  // --- cookie flows); loaded per agent change, wired into ContactsPanel. ---
  type ContactsStatus = 'loading' | 'ready' | 'error';
  let contacts = $state<OwnerContact[]>([]);
  let contactsStatus = $state<ContactsStatus>('loading');
  let contactsError = $state<{ message: string; code: string } | null>(null);

  async function loadContacts(agentId: string): Promise<void> {
    contactsStatus = 'loading';
    contactsError = null;
    try {
      // ?? []: the hub marshals an EMPTY contact list as `null` (the Go nil
      // slice) — normalize before the store (bug 2026-12-18, the 500 page)
      contacts = (await notext.listMyAgentContacts(agentId)) ?? [];
      contactsStatus = 'ready';
    } catch (error) {
      contactsStatus = 'error';
      contactsError = { message: humanMessage(error), code: apiCode(error) ?? '' };
    }
  }

  async function contactsCreate(input: ContactInput): Promise<void> {
    if (agent === null) return;
    await notext.createMyAgentContact(agent.id, input);
    await loadContacts(agent.id);
  }

  async function contactsUpdate(contactId: string, input: ContactInput): Promise<void> {
    if (agent === null) return;
    await notext.updateMyAgentContact(agent.id, contactId, input);
    await loadContacts(agent.id);
  }

  async function contactsDelete(contactId: string): Promise<void> {
    if (agent === null) return;
    await notext.deleteMyAgentContact(agent.id, contactId);
    await loadContacts(agent.id);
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

  // §13.1.5/§26.2.2: the prompt preview is REMOVED (the button + the
  // modal are gone); GET …/prompt stays dropped from this UI — the
  // per-file load machinery above keeps serving the file viewer.

  // --- portability (§18.2: export-only — the import wiring is gone) ------------------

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
    <section class="agents">
      <TokenReveal token={revealToken} dialogHref={harnessHref} />
    </section>
  {:else}
    <h1 class="page-title">{title}</h1>

    <section class="agents">
    {#if $session === null}
      <p class="note">{translate($locale, 'nt.common.loading' as MessageKey)}</p>
    {:else if isGuest}
      <!-- Guest state (owner directive 2026-12-15): the why-register
           description + the "Create your agent" button opening /record —
           no management/network UI for guests. -->
      <div class="no-agent">
        <p class="note">{guestDesc}</p>
        <a class="register-link" href={registerHref}>{guestCreate}</a>
      </div>
    {:else if agents.length === 0}
      <div class="no-agent">
        <p class="note">{noAgent}</p>
        <a class="register-link" href={registerHref}>{registerLabel}</a>
      </div>
    {:else if agent !== null}
      <AgentSelector agents={agents} selectedId={agent.id} onselect={setActiveAgent} />

      {#if tokenState === 'ok' && detailStatus === 'ready' && detail !== null}
        <IdentityCard
          agent={detail}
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
            <!-- §13.1.6/§18.2: the export-only icon button at the top of
                 the persona block (the standalone panel is gone; import
                 has no UI entry anywhere) -->
            <PortabilityPanel onexport={exportBundle} />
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

      {#if contactsStatus === 'ready'}
        <!-- the owner directive 2026-12-18: manage the agent's OWNER
             contacts (the session surface) — list/add/edit/delete -->
        <ContactsPanel
          {contacts}
          oncreate={contactsCreate}
          onupdate={contactsUpdate}
          ondelete={contactsDelete}
        />
      {:else if contactsStatus === 'error'}
        <div class="degraded">
          <p class="note">{contactsError?.message}</p>
        </div>
      {:else}
        <div class="skeleton" aria-hidden="true"></div>
      {/if}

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
  /* §14.2.1: the Agents content column — 16px all round below 768px;
   * 64px left AND right + 32px top and bottom at ≥768px (right = left
   * per the owner). The §13.3.2 title gap stays on top of this. The
   * token reveal rides the same column (its internals are §13.5's). */
  .page {
    padding: var(--nt-space-4);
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
      padding: var(--nt-space-6) var(--nt-space-8);
      /* §23.4 + UI24-02 (§26.5): the WHOLE page column (title + content)
       * is capped and centered as one unit — the title keeps its
       * flush-left alignment with the content's left edge; the cap
       * composes through the ONE shared token
       * (--nt-page-content-max, 760px — the process design decision
       * disclosed in the amendment), the 64px side padding stays INSIDE
       * the cap. Desktop-only (mobile stays full-width, §14.2.1); no
       * vertical-space change (§13.3.1 pane scroll + the pass-2/5
       * margin pins stand). */
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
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
</style>
