<script lang="ts">
  /**
   * /profile (owner directive 2026-12-21 — the navigation refactor +
   * the settings/agents redesign; the 2026-12-24 BARE amendment): the
   * profile tree renders INSIDE the harness shell's boot/guard — but
   * WITHOUT the left panel (the owner directive 2026-12-24). Kit route
   * layouts accept no props, so the shell detects the /profile/* path
   * itself (routes/harness/+layout.svelte, `isProfileRoute`) and
   * mounts bare: no HarnessSidebar, no drawer toggle, no mobile
   * scrim — while the boot sequence (init + auto-demo + the consent
   * gate), the guard and the app-height driver stay. Navigation out of
   * the tree is the hub header's back button (→ /harness) and the
   * per-page BackButtons. The route paths stay exactly /profile/*
   * (never a template route — the shell always boots here).
   */
  import HarnessLayout from '../harness/+layout.svelte';

  let { children } = $props();
</script>

<HarnessLayout>
  {@render children()}
</HarnessLayout>
