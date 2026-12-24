<script lang="ts">
  /**
   * /profile/help/faq (owner directive 2026-12-21, the 2026-12-24
   * bento restyle): the dedicated FAQ sub-page — three platform
   * questions with their answers, the BentoPage shell (the reference
   * palette). Back navigation to /profile/help.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import BentoPage from '#lib/components/notext/profile/BentoPage.svelte';
  import BentoCard from '#lib/components/notext/profile/BentoCard.svelte';

  const helpHref = resolve('/profile/help');

  const title = $derived(translate($locale, 'nt.profile.faq.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));

  const items = $derived([
    {
      q: translate($locale, 'nt.profile.faq.q1' as MessageKey),
      a: translate($locale, 'nt.profile.faq.a1' as MessageKey)
    },
    {
      q: translate($locale, 'nt.profile.faq.q2' as MessageKey),
      a: translate($locale, 'nt.profile.faq.a2' as MessageKey)
    },
    {
      q: translate($locale, 'nt.profile.faq.q3' as MessageKey),
      a: translate($locale, 'nt.profile.faq.a3' as MessageKey)
    }
  ]);
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<BentoPage {title} backLabel={back} backHref={helpHref}>
  <div class="blocks">
    {#each items as item, index (index)}
      <BentoCard>
        <h2 class="q">{item.q}</h2>
        <p class="a">{item.a}</p>
      </BentoCard>
    {/each}
  </div>
</BentoPage>

<style>
  .blocks {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
  }
  .q {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    color: var(--text-primary);
  }
  .a {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--nt-profile-muted);
    line-height: 1.6;
  }
</style>
