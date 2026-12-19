<script lang="ts">
  /**
   * Test fixture (notext-shell tests): the harness layout with a static
   * pane child — the implicit children snippet is compiled properly here
   * (programmatic snippets passed via props trip the dev-mode render-tag
   * validation in this Svelte/testing-library combination).
   */
  import Layout from '../../src/routes/harness/+layout.svelte';
</script>

<Layout>
  <div class="pane-child">pane</div>
</Layout>
