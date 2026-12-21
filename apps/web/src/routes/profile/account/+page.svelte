<script lang="ts">
  /**
   * /profile/account (owner directive 2026-12-21): the Account menu —
   * rows to Token management (/profile/account/tokens), the A2U
   * sessions (/profile/account/passkeys — GUEST ONLY: the row renders
   * for users.kind='guest') and the Advanced actions
   * (/profile/account/more — export data + delete account). Back
   * navigation to /profile via the title row's icon-button.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import BlockCard from '#lib/components/notext/profile/BlockCard.svelte';
  import MenuRow from '#lib/components/notext/profile/MenuRow.svelte';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';

  const tokensHref = resolve('/profile/account/tokens');
  const passkeysHref = resolve('/profile/account/passkeys');
  const moreHref = resolve('/profile/account/more');
  const profileHref = resolve('/profile');

  const title = $derived(translate($locale, 'nt.profile.account.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const rowTokens = $derived(translate($locale, 'nt.profile.account.tokens' as MessageKey));
  const rowTokensDesc = $derived(translate($locale, 'nt.profile.account.tokens.desc' as MessageKey));
  const rowPasskeys = $derived(translate($locale, 'nt.profile.account.passkeys' as MessageKey));
  const rowPasskeysDesc = $derived(
    translate($locale, 'nt.profile.account.passkeys.desc' as MessageKey)
  );
  const rowMore = $derived(translate($locale, 'nt.profile.account.more' as MessageKey));
  const rowMoreDesc = $derived(translate($locale, 'nt.profile.account.more.desc' as MessageKey));

  /** The A2U sessions option renders ONLY for the guest user. */
  const isGuest = $derived($session?.user.kind === 'guest');
</script>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={profileHref} />
    <h1 class="title">{title}</h1>
  </div>
  <div class="blocks">
    <BlockCard>
      <MenuRow icon="tokens" label={rowTokens} desc={rowTokensDesc} href={tokensHref} />
      {#if isGuest}
        <MenuRow icon="passkeys" label={rowPasskeys} desc={rowPasskeysDesc} href={passkeysHref} />
      {/if}
      <MenuRow icon="more" label={rowMore} desc={rowMoreDesc} href={moreHref} />
    </BlockCard>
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
