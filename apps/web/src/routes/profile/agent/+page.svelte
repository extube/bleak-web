<script lang="ts">
  /**
   * /profile/agent (owner directives 2026-12-21 + the 2026-12-24 bento
   * restyle per temp/reference-profile-agent.jpg): Agent Management —
   * the BentoPage shell (rounded-square back + the bold centered
   * title + the share icon top-right), the pill-shaped agent selector
   * with the muted «Ваши агенты…» line below it, the stacked-rows
   * settings card (Agent name / Agent files / Contacts — the
   * /profile/account/agent/<id>/{name,md,contacts} sub-views) and the
   * DangerZone delete (the red-accent bento card, typed-slug confirm).
   * The identity PERSONA CARD is REMOVED (owner directive 2026-12-24):
   * the hub keeps ONLY the chips for choosing the agent. Demos and
   * agent-less users see the register card.
   */
  import { goto, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession } from '#lib/notext/session';
  import { activeAgent, setActiveAgent, clearActiveAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { clearAgentToken } from '#lib/notext/agentTokens';
  import { isApiError } from '#lib/notext/agentSurface';
  import AgentSelector from '#lib/components/notext/agents/AgentSelector.svelte';
  import DangerZone from '#lib/components/notext/agents/DangerZone.svelte';
  import BentoPage from '#lib/components/notext/profile/BentoPage.svelte';
  import BentoCard from '#lib/components/notext/profile/BentoCard.svelte';
  import BentoRow from '#lib/components/notext/profile/BentoRow.svelte';
  import IconShare from '#lib/components/notext/profile/IconShare.svelte';

  const profileHref = resolve('/profile');
  const shareBase = resolve('/profile/share');
  const registerHref = resolve('/record');
  const harnessHref = resolve('/harness');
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
</script>

<BentoPage {title} backLabel={back} backHref={profileHref} centered>
  {#snippet headerRight()}
    {#if agent !== null && !isDemo}
      <!-- the Share-agent button → /profile/share?agent=<id> (the
           reference's minimalist top-right icon) -->
      <!-- href composes the resolve()-ed shareBase; the rule cannot
           trace the composed string — disabled here. -->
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
  {/snippet}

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
    <!-- the TOP SECTION: the pill selector + the muted description
         (the reference — the desc text is NOT inside a card) -->
    <AgentSelector {agents} selectedId={agent.id} onselect={setActiveAgent} />

    <!-- the MAIN SETTINGS CARD: the stacked rows with left icons and
         right chevrons (the <id> rides the URLs) -->
    <BentoCard rows>
      <BentoRow
        icon="user"
        title={rowName}
        desc={rowNameDesc}
        href={nameHrefPattern(agent.id)}
      />
      <BentoRow
        icon="file"
        title={rowFiles}
        desc={rowFilesDesc}
        href={mdHrefPattern(agent.id)}
      />
      <BentoRow
        icon="contacts"
        title={rowContacts}
        desc={rowContactsDesc}
        href={contactsHrefPattern(agent.id)}
      />
    </BentoCard>

    <DangerZone
      agentId={agent.id}
      slug={agent.slug}
      name={agent.name ?? agent.slug}
      onDelete={deleteAgent}
    />
  {/if}
</BentoPage>

<style>
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--nt-profile-muted);
    line-height: 1.6;
  }
  .no-agent {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-radius: 16px;
  }
  .register-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  .register-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  /* the reference's minimalist top-right share icon */
  .share {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex: none;
    border-radius: 12px;
    color: var(--text-primary);
  }
  .share:hover {
    background: var(--nt-profile-card);
  }
  .share:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
