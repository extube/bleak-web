<script lang="ts">
  /**
   * /docs (the documents index — the /profile/help Documentation link,
   * owner directive 2026-12-21): the four legal documents at their
   * dedicated paths (/docs/<name>/<locale> — the task-246 machinery).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';

  // the current site locale for the document paths (ru → RU, else EN)
  const docLocale = $derived($locale === 'ru' ? 'ru' : 'en');

  const title = $derived(translate($locale, 'nt.profile.help.docs' as MessageKey));
  const privacyLabel = $derived(translate($locale, 'nt.consent.l.privacy' as MessageKey));
  const termsLabel = $derived(translate($locale, 'nt.consent.l.terms' as MessageKey));
  const cookiesLabel = $derived(translate($locale, 'nt.consent.l.cookies' as MessageKey));
  const licenseLabel = $derived(translate($locale, 'nt.profile.help.license' as MessageKey));

  const docs = $derived([
    { name: 'privacy', label: privacyLabel, href: `/docs/privacy/${docLocale}` },
    { name: 'terms', label: termsLabel, href: `/docs/terms/${docLocale}` },
    { name: 'cookies', label: cookiesLabel, href: `/docs/cookies/${docLocale}` },
    { name: 'license', label: licenseLabel, href: `/docs/license/${docLocale}` }
  ]);
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<section class="page">
  <h1 class="page-title">{title}</h1>
  <div class="blocks">
    <ul class="list">
      {#each docs as doc (doc.name)}
        <!-- the document paths are composed from the current locale (the
             /docs/<name>/<locale> dedicated-path machinery) — not resolve()
             route ids. -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <li><a class="doc-link" href={doc.href}>{doc.label}</a></li>
      {/each}
    </ul>
  </div>
</section>

<style>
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
    max-width: 760px;
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--nt-space-3);
  }
  .doc-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  .doc-link:focus-visible {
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
