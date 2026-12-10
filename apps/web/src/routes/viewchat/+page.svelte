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

  // §AUTOSCROLL (owner directive 2026-12-10): when the screen resizes
  // (the keyboard opens/closes — the red block's height changes), the
  // message block scrolls to the BOTTOM so the last message stays
  // visible above the keyboard.
  let redEl: HTMLDivElement | null = null;
  let messagesEl: HTMLDivElement | null = null;
  $effect(() => {
    const red = redEl;
    const msg = messagesEl;
    if (red === null || msg === null) return;
    const sync = (): void => {
      msg.scrollTop = msg.scrollHeight;
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(red);
    return () => observer.disconnect();
  });

  // §NO-SCROLL (2026-12-10): with the keyboard open the visual viewport
  // (~keyboard-top) is SHORTER than the document (the root shell's
  // min-height: 100dvh) — a scrollable range appears and a user swipe
  // pans it (the overflow lock alone does not stop iOS's keyboard-time
  // pans — the §44.4.2 quirk). Pin the document height to the visual
  // viewport (--app-height): the range disappears, a swipe moves
  // nothing. Restored on teardown.
  $effect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev: [string, string, string] = [
      html.style.height ?? '',
      body.style.height ?? '',
      body.style.minHeight ?? ''
    ];
    html.style.height = 'var(--app-height, 100dvh)';
    body.style.height = 'var(--app-height, 100dvh)';
    body.style.minHeight = '0';
    return () => {
      html.style.height = prev[0];
      body.style.height = prev[1];
      body.style.minHeight = prev[2];
    };
  });
</script>

<div class="red" bind:this={redEl}>
  <!-- the template header — white, the SAME height as the input block
       (56px) -->
  <div class="header"></div>
  <!-- the message block — transparent, vertically scrollable. Sample
       rows are placeholder content so the scroll is testable; the
       block's own overflow contains the chain (no page pan at the
       ends). -->
  <div class="messages" bind:this={messagesEl}>
    {#each Array.from({ length: 14 }, (_, i) => i + 1) as n (n)}
      <div class="msg">Message {n}</div>
    {/each}
  </div>
  <!-- the keyboard driver: the input block styled AS IN THE HARNESS —
       the rounded bg-overlay field (border-default) + the rounded
       accent-blue send button (the arrow glyph, DESIGN ONLY — the
       button does nothing). Focusing the input still opens the
       on-screen keyboard and the red block's bottom edge (var(--app-kb))
       should rise to sit exactly on the keyboard's top edge. -->
  <div class="input-row">
    <input
      class="probe"
      type="text"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      placeholder="Message Local Name…"
    />
    <button type="button" class="send" aria-label="Send" onclick={(event) => event.preventDefault()}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d="M2.5 8h10M9 4.5 12.5 8 9 11.5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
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
    display: flex;
    flex-direction: column;
    /* vertical panning stays available (the messages scroll natively);
     * the PAGE cannot pan — its scrollable range is 0 (the no-scroll
     * pin: html/body height = --app-height). */
    touch-action: pan-y;
    background: red;
  }
  .header {
    flex: none;
    height: 56px; /* the same height as the input block */
    background: white;
  }
  .messages {
    flex: 1;
    min-height: 0; /* the flex item may shrink — the overflow scrolls */
    overflow-y: auto;
    /* reaching either end must not chain into the page pan */
    overscroll-behavior: contain;
  }
  .msg {
    padding: 10px 16px;
    color: white;
    font-size: 16px;
  }
  .input-row {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
  }
  .probe {
    flex: 1;
    min-width: 0;
    height: var(--nt-control-h);
    /* the harness input colors: the overlay field on the default border,
     * rounded */
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 16px; /* <16px would make iOS zoom on focus */
    /* a swipe on the input must not pan the page either */
    touch-action: none;
  }
  .probe:focus-visible {
    outline: none;
    border-color: var(--accent-blue);
    box-shadow: var(--nt-focus-ring);
  }
  /* the harness send button — the rounded accent-blue glyph (DESIGN
   * ONLY: the button does nothing) */
  .send {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    min-width: 36px;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-3);
    background: var(--accent-blue);
    border: 1px solid transparent;
    border-radius: var(--nt-radius-input);
    color: var(--nt-on-accent);
    cursor: pointer;
  }
  .send:active {
    background: color-mix(in srgb, var(--accent-blue) 88%, var(--nt-on-accent));
  }
</style>
