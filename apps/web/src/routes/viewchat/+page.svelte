<script lang="ts">
  /**
   * /viewchat — the chat-template sandbox (owner directive 2026-12-10).
   * Step 1 (owner directive 2026-12-10): ONE red block that fills the
   * screen from the top DOWN TO THE KEYBOARD (when the keyboard is
   * open) and the full screen when it is not.
   *
   * The block pins its bottom edge to `--app-kb` — the keyboard's
   * overlap of the layout viewport (clientHeight - visualViewport
   * .height), written by the shared §19.2 driver, which this page mounts
   * ITSELF (the driver lives only in the harness layout otherwise). The
   * no-transform mode (panCompensation: false): a fixed element is
   * screen-stable, so the block stays glued to the keyboard's top edge
   * regardless of any iOS focus pan or document scroll.
   */
  import { startAppHeight } from '#lib/notext/appHeight';

  $effect(() => {
    return startAppHeight({ panCompensation: false });
  });
</script>

<div class="red"></div>

<style>
  .red {
    position: fixed;
    inset: 0;
    bottom: var(--app-kb, 0px);
    background: red;
  }
</style>
