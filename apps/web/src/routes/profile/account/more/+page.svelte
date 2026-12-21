<script lang="ts">
  /**
   * /profile/account/more (owner directive 2026-12-21): Advanced
   * Account Actions — the task-249 danger block («Export data» + the
   * irreversible «Delete account» with its typed confirmation modal),
   * migrated verbatim via the shared AccountDangerZone component. Back
   * navigation to /profile/account via the title row's icon-button.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import AccountDangerZone from '#lib/components/notext/settings/AccountDangerZone.svelte';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';

  const accountHref = resolve('/profile/account');

  const title = $derived(translate($locale, 'nt.profile.more.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
</script>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={accountHref} />
    <h1 class="title">{title}</h1>
  </div>
  <div class="blocks">
    {#if $session !== null}
      <AccountDangerZone login={$session.user?.login ?? ''} />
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
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
