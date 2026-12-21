<script lang="ts">
  /**
   * /profile/help (owner directive 2026-12-21): Help & Legal — the legal
   * documents at their dedicated paths (/docs/privacy|terms|cookies|
   * license/<locale> — the task-246 machinery, extended with the license
   * document), the dedicated FAQ sub-page (/profile/help/faq) and the
   * Documentation link (/docs — the documents index). Back navigation
   * to /profile via the title row's icon-button.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';
  import BlockCard from '#lib/components/notext/profile/BlockCard.svelte';
  import MenuRow from '#lib/components/notext/profile/MenuRow.svelte';

  const profileHref = resolve('/profile');
  const faqHref = resolve('/profile/help/faq');
  const docsHref = resolve('/docs');

  // the current site locale for the document paths (ru → RU, else EN)
  const docLocale = $derived($locale === 'ru' ? 'ru' : 'en');
  const privacyHref = $derived(`/docs/privacy/${docLocale}`);
  const termsHref = $derived(`/docs/terms/${docLocale}`);
  const cookiesHref = $derived(`/docs/cookies/${docLocale}`);
  const licenseHref = $derived(`/docs/license/${docLocale}`);

  const title = $derived(translate($locale, 'nt.profile.help.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const privacyLabel = $derived(translate($locale, 'nt.consent.l.privacy' as MessageKey));
  const termsLabel = $derived(translate($locale, 'nt.consent.l.terms' as MessageKey));
  const cookiesLabel = $derived(translate($locale, 'nt.consent.l.cookies' as MessageKey));
  const faqLabel = $derived(translate($locale, 'nt.profile.help.faq' as MessageKey));
  const faqDesc = $derived(translate($locale, 'nt.profile.help.faq.desc' as MessageKey));
  const licenseLabel = $derived(translate($locale, 'nt.profile.help.license' as MessageKey));
  const licenseDesc = $derived(
    translate($locale, 'nt.profile.help.license.desc' as MessageKey)
  );
  const docsLabel = $derived(translate($locale, 'nt.profile.help.docs' as MessageKey));
  const docsDesc = $derived(translate($locale, 'nt.profile.help.docs.desc' as MessageKey));
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={profileHref} />
    <h1 class="title">{title}</h1>
  </div>
  <div class="blocks">
    <BlockCard>
      <MenuRow icon="help" label={faqLabel} desc={faqDesc} href={faqHref} />
      <MenuRow icon="docs" label={docsLabel} desc={docsDesc} href={docsHref} />
    </BlockCard>
    <BlockCard>
      <!-- the document paths are composed from the current locale (the
           /docs/<name>/<locale> dedicated-path machinery) — not resolve()
           route ids; the rule cannot trace the composed hrefs. -->
      <MenuRow icon="docs" label={privacyLabel} href={privacyHref} />
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <MenuRow icon="docs" label={termsLabel} href={termsHref} />
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <MenuRow icon="docs" label={licenseLabel} desc={licenseDesc} href={licenseHref} />
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <MenuRow icon="docs" label={cookiesLabel} href={cookiesHref} />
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
