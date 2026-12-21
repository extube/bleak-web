<script lang="ts">
  /**
   * /profile/agent (owner directive 2026-12-21): Agent Management — the
   * header agent switcher (the exact AgentSelector + `?agent=` sync the
   * old /harness/agents page ran), the selected agent's persona
   * (IdentityCard), the Share-agent button (→ /profile/share?agent=…)
   * and the per-agent menu rows: Agent name / Agent files / Contacts
   * (the /profile/account/agent/<id>/{name,md,contacts} sub-views) and
   * the DangerZone delete (typed-slug confirm). The token-scoped
   * surface degrades exactly like the old page (§ TZ I5). Demos and
   * agent-less users see the register card.
   */
  import { goto, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession } from '#lib/notext/session';
  import { activeAgent, setActiveAgent, clearActiveAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { getAgentToken, clearAgentToken } from '#lib/notext/agentTokens';
  import { isApiError, tokenFailure, humanMessage } from '#lib/notext/agentSurface';
  import AgentSelector from '#lib/components/notext/agents/AgentSelector.svelte';
  import IdentityCard from '#lib/components/notext/agents/IdentityCard.svelte';
  import DangerZone from '#lib/components/notext/agents/DangerZone.svelte';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';
  import BlockCard from '#lib/components/notext/profile/BlockCard.svelte';
  import MenuRow from '#lib/components/notext/profile/MenuRow.svelte';
  import IconShare from '#lib/components/notext/profile/IconShare.svelte';
  import type { NotextAgent } from '@bleak/api-client/notext';

  const profileHref = resolve('/profile');
  const shareBase = resolve('/profile/share');
  const registerHref = resolve('/record');
  const harnessHref = resolve('/harness');
  const tokensHref = resolve('/profile/account/tokens');
  const settingsLink = $derived(translate($locale, 'nt.agents.token.settings' as MessageKey));
  const nameBase = resolve('/profile/account');
  const agentBase = `${nameBase}/agent`;
  const nameHrefPattern = (id: string) => `${agentBase}/${encodeURIComponent(id)}/name`;
  const mdHrefPattern = (id: string) => `${agentBase}/${encodeURIComponent(id)}/md`;
  const contactsHrefPattern = (id: string) => `${agentBase}/${encodeURIComponent(id)}/contacts`;

  const title = $derived(translate($locale, 'nt.agents.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const shareLabel = $derived(translate($locale, 'nt.profile.agent.share' as MessageKey));
  const noAgent = $derived(translate($locale, 'nt.agents.no_agent' as MessageKey));
  const registerLabel = $derived(translate($locale, 'nt.harness.empty.button' as MessageKey));
  const demoDesc = $derived(translate($locale, 'nt.harness.empty.desc' as MessageKey));
  const demoCreate = $derived(translate($locale, 'nt.demo.create' as MessageKey));
  const tokenInvalid = $derived(translate($locale, 'nt.agents.token.invalid' as MessageKey));
  const tokenSuspended = $derived(translate($locale, 'nt.agents.token.suspended' as MessageKey));
  const tokenNone = $derived(translate($locale, 'nt.agents.token.none' as MessageKey));
  const rowName = $derived(translate($locale, 'nt.profile.row.agent.name' as MessageKey));
  const rowNameDesc = $derived(
    translate($locale, 'nt.profile.row.agent.name.desc' as MessageKey)
  );
  const rowFiles = $derived(translate($locale, 'nt.agents.files.title' as MessageKey));
  const rowFilesDesc = $derived(translate($locale, 'nt.agents.files.desc' as MessageKey));
  const rowContacts = $derived(translate($locale, 'nt.agents.contacts.title' as MessageKey));
  const rowContactsDesc = $derived(
    translate($locale, 'nt.profile.row.agent.contacts.desc' as MessageKey)
  );

  const isDemo = $derived($session?.demo === true);

  // --- agent selection (?agent= sync, persisted — the exact old behavior) ---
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
      void replaceState(`${resolve('/profile/agent')}?agent=${encodeURIComponent(agent.id)}`, {});
    }
  });

  // --- the token surface ------------------------------------------------------
  type TokenState = 'ok' | 'invalid' | 'suspended' | 'none';
  let tokenState = $state<TokenState>('ok');

  // --- identity (the persona) ---------------------------------------------------
  type DetailStatus = 'loading' | 'ready' | 'error';
  let detail = $state<NotextAgent | null>(null);
  let detailStatus = $state<DetailStatus>('loading');
  let detailError = $state<{ message: string; code: string } | null>(null);

  async function loadDetail(agentId: string, agentToken: string | null): Promise<void> {
    if (agentToken === null) {
      tokenState = 'none';
      detailStatus = 'ready';
      detail = null;
      return;
    }
    detailStatus = 'loading';
    detailError = null;
    try {
      detail = await notext.getAgent(agentId, agentToken);
      tokenState = 'ok';
      detailStatus = 'ready';
    } catch (error) {
      const fail = tokenFailure(error);
      if (fail !== null) tokenState = fail;
      detailStatus = 'error';
      detailError = { message: humanMessage(error), code: isApiError(error) ? error.code : '' };
    }
  }

  /** Reload the token-scoped surface when the agent changes. */
  $effect(() => {
    if (agent === null) return;
    const agentId = agent.id;
    const agentToken = getAgentToken(agentId);
    void loadDetail(agentId, agentToken);
  });

  // --- share: the fresh bundle export feeds nothing here — the share
  // --- button navigates to /profile/share?agent=<id> (the share page
  // --- carries the social buttons + the copy actions).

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
    // the login deep link is built from the resolve()-ed route
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/login')}?next=${encodeURIComponent('/profile/agent')}`);
  }

  const tokenNote = $derived(
    tokenState === 'invalid'
      ? tokenInvalid
      : tokenState === 'suspended'
        ? tokenSuspended
        : tokenNone
  );
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={profileHref} />
    <h1 class="title">{title}</h1>
    {#if agent !== null && !isDemo}
      <!-- the Share-agent button → /profile/share?agent=<id> -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a
        class="share"
        href="{shareBase}?agent={encodeURIComponent(agent.id)}"
        aria-label={shareLabel}
        title={shareLabel}
      >
        <IconShare />
      </a>
    {/if}
  </div>

  <div class="blocks">
    {#if $session === null}
      <p class="note">{translate($locale, 'nt.common.loading' as MessageKey)}</p>
    {:else if isDemo}
      <div class="no-agent">
        <p class="note">{demoDesc}</p>
        <!-- registerHref IS a resolve() result; the rule cannot trace
             through the const — disabled here. -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a class="register-link" href={registerHref}>{demoCreate}</a>
      </div>
    {:else if agents.length === 0}
      <div class="no-agent">
        <p class="note">{noAgent}</p>
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a class="register-link" href={registerHref}>{registerLabel}</a>
      </div>
    {:else if agent !== null}
      <!-- the header switcher — the exact old /agents behavior -->
      <AgentSelector {agents} selectedId={agent.id} onselect={setActiveAgent} />

      {#if tokenState === 'ok' && detailStatus === 'ready' && detail !== null}
        <IdentityCard
          agent={detail}
          loadCard={() => notext.agentCard(agentSlug)}
          copyLabel={translate($locale, 'nt.common.copy' as MessageKey)}
          copiedLabel={translate($locale, 'nt.reveal.copied' as MessageKey)}
        />
      {:else if tokenState !== 'ok'}
        <div class="degraded" role="status">
          <p class="note">{tokenNote}</p>
          <!-- the tokens surface is the deep link (the 2026-12-21 hub) -->
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
          <a class="settings-link" href={tokensHref}>{settingsLink}</a>
        </div>
      {:else if detailStatus === 'error'}
        <div class="degraded">
          <p class="note">{detailError?.message}</p>
        </div>
      {:else}
        <div class="skeleton" aria-hidden="true"></div>
      {/if}

      <!-- the per-agent menu rows (the <id> rides the URL) -->
      <BlockCard>
        <MenuRow
          icon="name"
          label={rowName}
          desc={rowNameDesc}
          href={nameHrefPattern(agent.id)}
        />
        <MenuRow
          icon="files"
          label={rowFiles}
          desc={rowFilesDesc}
          href={mdHrefPattern(agent.id)}
        />
        <MenuRow
          icon="contacts"
          label={rowContacts}
          desc={rowContactsDesc}
          href={contactsHrefPattern(agent.id)}
        />
      </BlockCard>

      <DangerZone
        agentId={agent.id}
        slug={agent.slug}
        name={agent.name ?? agent.slug}
        onDelete={deleteAgent}
      />
    {/if}
  </div>
</section>

<style>
  .page {
    padding: var(--nt-space-4);
  }
  .page-title {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    margin: 0 0 var(--nt-space-6);
  }
  .title {
    margin: 0;
    flex: 1;
    min-width: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  .share {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    flex: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
  }
  .share:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .share:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .blocks {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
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
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
