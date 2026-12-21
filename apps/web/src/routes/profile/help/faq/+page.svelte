<script lang="ts">
  /**
   * /profile/help/faq (owner directive 2026-12-21): the dedicated FAQ
   * sub-page — three platform questions with their answers. Back
   * navigation to /profile/help via the title row's icon-button.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';
  import BlockCard from '#lib/components/notext/profile/BlockCard.svelte';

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

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={helpHref} />
    <h1 class="title">{title}</h1>
  </div>
  <div class="blocks">
    {#each items as item, index (index)}
      <BlockCard>
        <h2 class="q">{item.q}</h2>
        <p class="a">{item.a}</p>
      </BlockCard>
    {/each}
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
    color: var(--text-secondary);
    line-height: 1.6;
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
