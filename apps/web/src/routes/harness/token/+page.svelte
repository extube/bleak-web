<script lang="ts">
  /**
   * /harness/token (owner-named deep-link, DESIGN §4.6, TZ §8.5): RENDER,
   * NOT redirect — the SAME SettingsView as /harness/settings mounts
   * here with the token section scrolled into view and its paste field
   * focused; the URL stays /harness/token (honest URL, no redirect
   * flash, no double-history entry). The sidebar highlights Settings for
   * both URLs (HarnessSidebar).
   */
  import SettingsView from '#lib/components/notext/settings/SettingsView.svelte';
</script>

<SettingsView focusToken />
