<script lang="ts">
  /**
   * /harness/settings (DESIGN §4.6, TZ §8.5): the connection cockpit —
   * the shared SettingsView (token custody, connection, subdomain).
   * The /harness/token deep-link mounts the SAME component (RENDER,
   * never a redirect); the sidebar highlights Settings for both URLs.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import SettingsView from '#lib/components/notext/settings/SettingsView.svelte';

  const title = $derived(translate($locale, 'nt.shell.nav.settings' as MessageKey));
</script>

<h1 class="page-title">{title}</h1>
<SettingsView />

<style>
  .page-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
</style>
