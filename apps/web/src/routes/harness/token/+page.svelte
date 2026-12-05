<script lang="ts">
  /**
   * /harness/token (owner-named deep-link, DESIGN §4.6, TZ §8.5): RENDER,
   * NOT redirect — the SAME SettingsView as /harness/settings mounts
   * here with the token section scrolled into view and its paste field
   * focused; the URL stays /harness/token (honest URL, no redirect
   * flash, no double-history entry). The sidebar highlights Settings for
   * both URLs (HarnessSidebar). §13.3.2: the Settings content column's
   * left margin applies here too (the deep link is the Settings page).
   */
  import SettingsView from '#lib/components/notext/settings/SettingsView.svelte';
</script>

<section class="page">
  <SettingsView focusToken />
</section>

<style>
  .page {
    padding-left: var(--nt-space-4);
  }
  @media (min-width: 768px) {
    .page {
      padding-left: var(--nt-space-8);
    }
  }
  /* §13.3.3 overlap guard: scrollable page content clears the mobile dock */
  @media (max-width: 767px) {
    .page {
      padding-bottom: calc(var(--nt-space-6) + 96px);
    }
  }
</style>
