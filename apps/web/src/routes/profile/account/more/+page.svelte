<script lang="ts">
  /**
   * /profile/account/more (owner directives 2026-12-21 + the 2026-12-24
   * bento restyle): Advanced Account Actions — the BentoPage shell and
   * the danger block (AccountDangerZone, the reference danger-card
   * anatomy: the red left accent, the red heading, the outlined red
   * button, the muted caption) — the «Export data» JSON download and
   * the irreversible «Delete account» with its typed confirmation
   * modal.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import AccountDangerZone from '#lib/components/notext/settings/AccountDangerZone.svelte';
  import BentoPage from '#lib/components/notext/profile/BentoPage.svelte';

  const accountHref = resolve('/profile/account');

  const title = $derived(translate($locale, 'nt.profile.more.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
</script>

<BentoPage {title} backLabel={back} backHref={accountHref}>
  <div class="blocks">
    {#if $session !== null}
      <AccountDangerZone login={$session.user?.login ?? ''} />
    {/if}
  </div>
</BentoPage>

<style>
  .blocks {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
  }
</style>
