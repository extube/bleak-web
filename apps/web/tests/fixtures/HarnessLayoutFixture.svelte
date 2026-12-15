<script>
  /**
   * Test fixture: mounts the REAL harness layout with a child, so a
   * test can exercise the layout's boot + effect lifecycle (mount →
   * unmount) and assert the document-lock restoration.
   */
  import Layout from '../../src/routes/harness/+layout.svelte';
</script>

<Layout>
  <div data-testid="layout-child">CHILD</div>
</Layout>
