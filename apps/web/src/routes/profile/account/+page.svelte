<script lang="ts">
  /**
   * /profile/account (owner directive 2026-12-21, the 2026-12-24
   * amendment): the Account menu — the bento-style identity card rides
   * ABOVE the rows (the owner directive 2026-12-24: "a badge like the
   * Help & legal card, but above it" — the circular GitHub avatar +
   * the login + the muted «GitHub • Аккаунт» line, the reference
   * palette). The rows: Token management (/profile/account/tokens),
   * the A2U sessions (/profile/account/passkeys — GUEST ONLY: the row
   * renders for users.kind='guest') and the Advanced actions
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
  const heroAccount = $derived(translate($locale, 'nt.profile.hero.account' as MessageKey));

  /** The A2U sessions option renders ONLY for the guest user. */
  const isGuest = $derived($session?.user.kind === 'guest');
  const user = $derived($session?.user ?? null);
  const login = $derived(user?.login ?? '');
  const avatarUrl = $derived(user?.avatar_url ?? '');
  const initial = $derived(login.slice(0, 1).toUpperCase());
</script>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={profileHref} />
    <h1 class="title">{title}</h1>
  </div>
  <div class="blocks">
    {#if user !== null}
      <!-- the identity badge card (the owner directive 2026-12-24): the
           bento row-card style — the circular GitHub avatar, the login
           and the muted «GitHub • Аккаунт» line, ABOVE the rows -->
      <section class="id-card">
        {#if avatarUrl !== ''}
          <img class="id-avatar" src={avatarUrl} alt="" />
        {:else}
          <span class="id-avatar fallback" aria-hidden="true">{initial}</span>
        {/if}
        <span class="id-text">
          <span class="id-title">{login}</span>
          <span class="id-desc">{heroAccount}</span>
        </span>
      </section>
    {/if}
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
  /* the identity badge card (the owner directive 2026-12-24): the
     reference bento palette, the row-card anatomy of the hub's
     «Помощь и право» card — badge left, title + subtitle right */
  .id-card {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    box-sizing: border-box;
    width: 100%;
    padding: var(--nt-space-5);
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-radius: 16px;
  }
  .id-avatar {
    width: 52px;
    height: 52px;
    flex: none;
    border-radius: 50%;
    object-fit: cover;
  }
  .id-avatar.fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--nt-profile-badge);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 20px;
    font-weight: 600;
  }
  .id-text {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .id-title {
    font-family: var(--nt-font-sans);
    font-size: 18px;
    font-weight: 700;
    color: var(--text-primary);
  }
  .id-desc {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--nt-profile-muted);
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
