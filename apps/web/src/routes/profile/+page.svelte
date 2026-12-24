<script lang="ts">
  /**
   * /profile (owner directive 2026-12-21): the central settings hub —
   * the reference-profile-page layout. Three distinct visual blocks:
   * «Account, agents & data» (Account / Agents / Data & sessions rows),
   * «Sharing & support» (Share / Help & legal rows) and the Session
   * exit block — the Log out button migrated from the left sidebar.
   * Every row navigates to its sub-route; the back-navigation pattern
   * lives on the sub-pages. The demo session (users.kind='demo') sees
   * the why-register card instead of the management blocks (the same
   * treatment the old agents/settings pages had).
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, logoutSession } from '#lib/notext/session';
  import { clearSessions } from '#lib/notext/chatState';
  import BlockCard from '#lib/components/notext/profile/BlockCard.svelte';
  import MenuRow from '#lib/components/notext/profile/MenuRow.svelte';

  const accountHref = resolve('/profile/account');
  const agentHref = resolve('/profile/agent');
  const dataHref = resolve('/profile/data');
  const shareHref = resolve('/profile/share');
  const helpHref = resolve('/profile/help');
  const registerHref = resolve('/record');

  const title = $derived(translate($locale, 'nt.profile.title' as MessageKey));
  const blockAccount = $derived(translate($locale, 'nt.profile.hub.account.title' as MessageKey));
  const blockShare = $derived(translate($locale, 'nt.profile.hub.share.title' as MessageKey));
  const rowAccount = $derived(translate($locale, 'nt.profile.row.account' as MessageKey));
  const rowAccountDesc = $derived(translate($locale, 'nt.profile.row.account.desc' as MessageKey));
  const rowAgents = $derived(translate($locale, 'nt.profile.row.agents' as MessageKey));
  const rowAgentsDesc = $derived(translate($locale, 'nt.profile.row.agents.desc' as MessageKey));
  const rowData = $derived(translate($locale, 'nt.profile.row.data' as MessageKey));
  const rowDataDesc = $derived(translate($locale, 'nt.profile.row.data.desc' as MessageKey));
  const rowShare = $derived(translate($locale, 'nt.profile.row.share' as MessageKey));
  const rowShareDesc = $derived(translate($locale, 'nt.profile.row.share.desc' as MessageKey));
  const rowHelp = $derived(translate($locale, 'nt.profile.row.help' as MessageKey));
  const rowHelpDesc = $derived(translate($locale, 'nt.profile.row.help.desc' as MessageKey));
  const logoutLabel = $derived(translate($locale, 'nt.shell.user.logout' as MessageKey));
  const logoutDesc = $derived(translate($locale, 'nt.settings.logout.desc' as MessageKey));
  const demoDesc = $derived(translate($locale, 'nt.harness.empty.desc' as MessageKey));
  const demoCreate = $derived(translate($locale, 'nt.demo.create' as MessageKey));

  const isDemo = $derived($session?.demo === true);

  /** §13.2.4: POST /api/auth/logout + clear the local session state →
   * the landing. No confirm (session-level, non-destructive). */
  async function logout(): Promise<void> {
    await logoutSession();
    clearSessions(); // the sessions store dies with the session
    void goto(resolve('/'));
  }
</script>

<section class="page">
  <h1 class="page-title">{title}</h1>
  {#if isDemo}
    <div class="demo-card">
      <p class="note">{demoDesc}</p>
      <!-- registerHref IS a resolve() result; the rule cannot trace
           through the const — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="register-link" href={registerHref}>{demoCreate}</a>
    </div>
  {:else}
    <div class="blocks">
      <BlockCard heading={blockAccount}>
        <MenuRow icon="account" label={rowAccount} desc={rowAccountDesc} href={accountHref} />
        <MenuRow icon="agents" label={rowAgents} desc={rowAgentsDesc} href={agentHref} />
        <MenuRow icon="data" label={rowData} desc={rowDataDesc} href={dataHref} />
      </BlockCard>
      <BlockCard heading={blockShare}>
        <MenuRow icon="share" label={rowShare} desc={rowShareDesc} href={shareHref} />
        <MenuRow icon="help" label={rowHelp} desc={rowHelpDesc} href={helpHref} />
      </BlockCard>
      <BlockCard>
        <MenuRow icon="logout" label={logoutLabel} desc={logoutDesc} onclick={() => void logout()} />
      </BlockCard>
    </div>
  {/if}
</section>

<style>
  /* §14.2.1: the content column — 16px all round below 768px; 64px
   * left AND right + 32px top and bottom at ≥768px; the §23.4 cap
   * composes through the ONE shared token. */
  .page {
    padding: var(--nt-space-4);
  }
  .page-title {
    margin: 0 0 var(--nt-space-6);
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
  .demo-card {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
    /* the ONE shared content column (the owner directive 2026-12-24:
     * every /profile/* content block carries the same 720px cap) */
    max-width: var(--nt-page-content-max);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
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
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
