<script lang="ts">
  /**
   * Test fixture (notext-intro-page tests): the harness layout with the
   * INTRO page as the pane child — the §22.11 DISABLE state is exercised
   * through the real composition (NO navigation to /harness/intro fires
   * on harness open, flag absent or present; the skip exit path still
   * writes the flag and lands on /harness). The implicit children snippet
   * is compiled properly here, like HarnessPaneFixture.
   */
  import Layout from '../../src/routes/harness/+layout.svelte';
  import IntroPage from '../../src/routes/harness/intro/+page.svelte';
</script>

<Layout>
  <IntroPage />
</Layout>
