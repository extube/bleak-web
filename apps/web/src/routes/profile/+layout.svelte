<script lang="ts">
  /**
   * /profile (owner directive 2026-12-21 — the navigation refactor +
   * the settings/agents redesign): the profile tree renders INSIDE the
   * harness shell. The harness layout is an ordinary component (it takes
   * `children` and renders them in the pane), so this layout imports and
   * renders it — ONE shell, ZERO duplication: the same boot sequence
   * (init + auto-demo + the consent gate), the same guard, the same
   * sidebar (with its sessions list and the bottom-zone settings
   * icon-button), the same drawer mechanics and the same app-height
   * driver. The route path is /profile/* (never a template route —
   * the shell always boots here).
   */
  import HarnessLayout from '../harness/+layout.svelte';

  let { children } = $props();
</script>

<HarnessLayout>
  {@render children()}
</HarnessLayout>
