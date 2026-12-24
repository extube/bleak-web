<script lang="ts">
  /**
   * /profile/account/tokens (owner directive 2026-12-21): Token
   * Management — the shared SettingsView WITHOUT its session-exit block
   * (`sessionExit={false}`: the Log out button lives in the /profile
   * hub's exit block, the account danger zone in /profile/account/more).
   * The view carries the token list (mint/import/revoke — the §26.2
   * surface) + the live connection panel. Back navigation to
   * /profile/account via the title row's icon-button.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import SettingsView from '#lib/components/notext/settings/SettingsView.svelte';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';

  const accountHref = resolve('/profile/account');
  const registerHref = resolve('/record');

  // the account-menu label — «Token management» (the panel's own h2 stays "Tokens")
  const title = $derived(translate($locale, 'nt.profile.account.tokens' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const demoDesc = $derived(translate($locale, 'nt.harness.empty.desc' as MessageKey));
  const demoCreate = $derived(translate($locale, 'nt.demo.create' as MessageKey));

  const isDemo = $derived($session?.demo === true);
</script>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={accountHref} />
    <h1 class="title">{title}</h1>
  </div>
  {#if isDemo}
    <div class="demo-card">
      <p class="note">{demoDesc}</p>
      <!-- registerHref IS a resolve() result; the rule cannot trace
           through the const — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="register-link" href={registerHref}>{demoCreate}</a>
    </div>
  {:else}
    <SettingsView sessionExit={false} />
  {/if}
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
