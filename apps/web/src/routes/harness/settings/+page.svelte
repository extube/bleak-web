<script lang="ts">
  /**
   * /harness/settings (DESIGN §4.6, TZ §8.5): the connection cockpit —
   * the shared SettingsView (token custody, connection, subdomain).
   * The /harness/token deep-link mounts the SAME component (RENDER,
   * never a redirect); the sidebar highlights Settings for both URLs.
   * §13.3.2: the content column's left margin + the 32px title gap.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import SettingsView from '#lib/components/notext/settings/SettingsView.svelte';

  const title = $derived(translate($locale, 'nt.shell.nav.settings' as MessageKey));
</script>

<section class="page">
  <h1 class="page-title">{title}</h1>
  <SettingsView />
</section>

<style>
  /* §13.3.2: the Settings content column gains a left margin (64px
   * --nt-space-8 at ≥768px; 16px on mobile) and the page title gets the
   * 32px gap below it (the margin replaces the old adjacency). */
  .page {
    padding-left: var(--nt-space-4);
  }
  .page-title {
    margin: 0 0 var(--nt-space-6);
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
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
