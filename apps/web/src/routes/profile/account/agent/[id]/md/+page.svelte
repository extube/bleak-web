<script lang="ts">
  /**
   * /profile/account/agent/[id]/md (owner directive 2026-12-21, the
   * 2026-12-24 amendment): the Manage-agent-files sub-view — the
   * PersonaFiles surface (the .md knowledge/instruction files; the
   * §13.1.1 user-file filter excludes system prompts) with the
   * export-only PortabilityPanel in the header row. Strictly the
   * available/allowed files: list, open/edit, save, delete (custom-kind
   * only, server-enforced). Arbitrary file creation stays deleted
   * (§18.2c), but the OWNER DIRECTIVE 2026-12-24 adds the ONE
   * page-driven creation: the optional ABOUT.md slot is creatable here
   * whenever registration left it empty (a "+ Create ABOUT.md" row;
   * changing + deleting run through the normal custom-kind editor).
   * The /record FilesPromptAccordion rides here too (the owner
   * directive 2026-12-24): the copy-paste AI prompt for generating the
   * .md files, above the files panel.
   * The <id> parameter IS the selected agent; an unknown id redirects
   * back to /profile/agent. Back navigation to /profile/agent?agent=<id>.
   * The token-scoped surface degrades with the custody mapping (TZ §I5):
   * invalid/suspended/none show the token note + the tokens deep link.
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { getAgentToken } from '#lib/notext/agentTokens';
  import { session } from '#lib/notext/session';
  import { notext } from '#lib/notext/api';
  import { userFileMetas, humanMessage, isApiError, tokenFailure } from '#lib/notext/agentSurface';
  import { assembleBundle, type A2aBundle } from '#lib/notext/bundle';
  import PersonaFiles from '#lib/components/notext/agents/PersonaFiles.svelte';
  import PortabilityPanel from '#lib/components/notext/agents/PortabilityPanel.svelte';
  import FilesPromptAccordion from '#lib/components/notext/register/FilesPromptAccordion.svelte';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';
  import type { AgentFile, AgentFileMeta, FileKind } from '@bleak/api-client/notext';

  const agentHref = resolve('/profile/agent');

  const title = $derived(translate($locale, 'nt.agents.files.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const tokenInvalid = $derived(translate($locale, 'nt.agents.token.invalid' as MessageKey));
  const tokenSuspended = $derived(translate($locale, 'nt.agents.token.suspended' as MessageKey));
  const tokenNone = $derived(translate($locale, 'nt.agents.token.none' as MessageKey));
  const settingsLink = $derived(translate($locale, 'nt.agents.token.settings' as MessageKey));
  const createLabel = $derived(translate($locale, 'nt.agents.files.create' as MessageKey));
  const tokensHref = resolve('/profile/account/tokens');

  /** The starter content of a freshly created ABOUT.md (the owner
   * directive 2026-12-24: the optional slot can be created on /md). */
  const ABOUT_STARTER = '# About\n\n';

  const tokenNote = $derived.by(() => {
    if (tokenState === 'invalid') return tokenInvalid;
    if (tokenState === 'suspended') return tokenSuspended;
    return tokenNone;
  });

  // --- the agent resolution (the <id> param) ------------------------------
  const routeId = $derived(page.params.id ?? '');
  const agent = $derived(
    ($session?.agents ?? []).find((owned) => owned.id === routeId) ?? null
  );
  const mdHref = $derived(`${agentHref}?agent=${encodeURIComponent(routeId)}`);

  onMount(() => {
    if (agent === null) void goto(agentHref, { replaceState: true });
  });

  // --- the token surface (the custody degradation, TZ §I5) --------------------
  type TokenState = 'ok' | 'invalid' | 'suspended' | 'none';

  // --- files -----------------------------------------------------------------
  type FilesStatus = 'loading' | 'ready' | 'error';
  let files = $state<AgentFileMeta[]>([]);
  let filesStatus = $state<FilesStatus>('loading');
  let filesError = $state<{ message: string; code: string } | null>(null);
  let tokenState = $state<TokenState>('ok');

  async function loadDetail(agentId: string, agentToken: string | null): Promise<void> {
    if (agentId === '') return;
    if (agentToken === null) {
      tokenState = 'none';
      files = [];
      filesStatus = 'ready';
      return;
    }
    filesStatus = 'loading';
    filesError = null;
    try {
      await notext.getAgent(agentId, agentToken);
      const listing = await notext.listFiles(agentId, agentToken);
      tokenState = 'ok';
      files = userFileMetas(listing);
      filesStatus = 'ready';
    } catch (error) {
      const fail = tokenFailure(error);
      if (fail !== null) tokenState = fail;
      filesStatus = 'error';
      filesError = { message: humanMessage(error), code: isApiError(error) ? error.code : '' };
    }
  }

  /** Mark a custody failure surfaced by a files closure. */
  function markTokenFailure(error: unknown): void {
    const fail = tokenFailure(error);
    if (fail !== null) tokenState = fail;
  }

  /** Reload the token-scoped surface when the agent changes. */
  $effect(() => {
    if (agent === null) return;
    const agentId = agent.id;
    const agentToken = getAgentToken(agentId);
    void loadDetail(agentId, agentToken);
  });

  /** The token read at call time (the custody module is the only writer). */
  function tokenToken(): string | null {
    return agent !== null ? getAgentToken(agent.id) : null;
  }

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

  // --- the ABOUT.md creation (owner directive 2026-12-24): the optional
  // --- slot is creatable on /md when registration left it empty — the
  // --- same PUT the editor's save uses (kind custom), the starter text
  // --- seeds the file. Changing + deleting already work in the editor
  // --- (custom-kind files are editable and deletable).
  const hasAbout = $derived(files.some((meta) => meta.path === 'ABOUT.md'));

  async function createAbout(): Promise<void> {
    await filesSaveFile('ABOUT.md', ABOUT_STARTER, 'custom');
  }

  // --- portability (§18.2: export-only) -----------------------------------------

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
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={mdHref} />
    <h1 class="title">{title}</h1>
  </div>
  <div class="blocks">
    {#if agent === null}
      <p class="note">{translate($locale, 'nt.common.loading' as MessageKey)}</p>
    {:else if filesStatus === 'ready' && tokenState === 'ok'}
      <!-- the owner directive 2026-12-24: the SAME AI prompt helper
           accordion /record has — open it, copy the prompt, generate the
           .md files with an external assistant -->
      <FilesPromptAccordion />
      <PersonaFiles
        {files}
        loadFile={filesLoadFile}
        saveFile={filesSaveFile}
        deleteFile={filesDeleteFile}
        create={hasAbout ? undefined : { label: createLabel, oncreate: createAbout }}
        onChanged={() => {
          const agentToken = tokenToken();
          if (agent !== null) void loadDetail(agent.id, agentToken);
        }}
      >
        {#snippet actions()}
          <PortabilityPanel onexport={exportBundle} />
        {/snippet}
      </PersonaFiles>
    {:else if tokenState !== 'ok'}
      <div class="degraded" role="status">
        <p class="note">{tokenNote}</p>
        <!-- the tokens surface is the deep link (the 2026-12-21 hub) -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a class="settings-link" href={tokensHref}>{settingsLink}</a>
      </div>
    {:else if filesStatus === 'error'}
      <div class="degraded">
        <p class="note">{filesError?.message}</p>
      </div>
    {:else}
      <div class="skeleton" aria-hidden="true"></div>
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
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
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
  .settings-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  .settings-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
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
