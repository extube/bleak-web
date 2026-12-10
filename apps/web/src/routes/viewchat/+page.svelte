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

<div class="red">
  <!-- the keyboard driver: an unstyled input at the bottom of the red
       block — focusing it opens the on-screen keyboard and the red
       block's bottom edge (var(--app-kb)) should rise to sit exactly on
       the keyboard's top edge. -->
  <input class="probe" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" />
</div>

<style>
  .red {
    position: fixed;
    left: 0;
    right: 0;
    /* the TOP mirrors the visible top (--app-top = scrollY + offsetTop —
       the iOS focus pan) and the BOTTOM stays pinned to the keyboard
       (--app-kb): the block always spans exactly visible-top → keyboard-
       top, so the focus pan cannot slide it up and expose the page. */
    top: var(--app-top, 0px);
    bottom: var(--app-kb, 0px);
    /* the user's swipe must not chain into a page pan/rubber-band —
     * gestures ON the block are not scroll gestures (the input's taps
     * and typing are unaffected). */
    touch-action: none;
    background: red;
  }
  .probe {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 56px;
    border: none;
    padding: 0 16px;
    font-size: 16px; /* <16px would make iOS zoom on focus */
    background: white;
    color: black;
  }
</style>
