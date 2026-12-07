<script lang="ts">
  /**
   * Test fixture (notext-intro-page tests): the harness layout with the
   * INTRO page as the pane child — the §22.6 layout-boot redirect and the
   * skip exit path are exercised through the real composition (the implicit
   * children snippet is compiled properly here, like HarnessPaneFixture).
   */
  import Layout from '../../src/routes/harness/+layout.svelte';
  import IntroPage from '../../src/routes/harness/intro/+page.svelte';
</script>

<Layout>
  <IntroPage />
</Layout>
