<script lang="ts">
  /**
   * /profile/help (owner directives 2026-12-21 + the 2026-12-24 bento
   * restyle per temp/reference-profile-help.jpg): Help & Legal — the
   * BentoPage shell (the back square + the bold title) and TWO bento
   * cards of stacked rows: the SUPPORT card (the chat-bubble FAQ row
   * + the open-book Documentation row) and the LEGAL DOCUMENTS card
   * (four document rows — privacy, terms, license, cookies — at their
   * dedicated paths /docs/<name>/<locale>, the task-246 machinery).
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import BentoPage from '#lib/components/notext/profile/BentoPage.svelte';
  import BentoCard from '#lib/components/notext/profile/BentoCard.svelte';
  import BentoRow from '#lib/components/notext/profile/BentoRow.svelte';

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

<BentoPage {title} backLabel={back} backHref={profileHref}>
  <!-- the SUPPORT card (the reference): the FAQ + Documentation rows -->
  <BentoCard rows>
    <BentoRow icon="chat" title={faqLabel} desc={faqDesc} href={faqHref} />
    <BentoRow icon="book" title={docsLabel} desc={docsDesc} href={docsHref} />
  </BentoCard>

  <!-- the LEGAL DOCUMENTS card (the reference): four document rows -->
  <BentoCard rows>
    <!-- the document paths are composed from the current locale (the
         /docs/<name>/<locale> dedicated-path machinery) — not resolve()
         route ids; the rule cannot trace the composed hrefs. -->
    <BentoRow icon="doc" title={privacyLabel} href={privacyHref} />
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <BentoRow icon="doc" title={termsLabel} href={termsHref} />
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <BentoRow icon="doc" title={licenseLabel} desc={licenseDesc} href={licenseHref} />
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <BentoRow icon="doc" title={cookiesLabel} href={cookiesHref} />
  </BentoCard>
</BentoPage>
