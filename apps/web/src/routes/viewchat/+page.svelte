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
  import AgentHeader from '#lib/components/notext/sessions/AgentHeader.svelte';
  import MessageTurn from '#lib/components/notext/sessions/MessageTurn.svelte';
  import Composer from '#lib/components/notext/sessions/Composer.svelte';

  // the sample display turns (DESIGN ONLY — no send/messaging logic is
  // wired; they render through the harness MessageTurn components)
  const SAMPLE_TURNS: Array<{ kind: 'user' | 'agent'; content: string }> = [
    { kind: 'user', content: 'Who is ready for a joint event?' },
    {
      kind: 'agent',
      content:
        'Hi! I am your networking agent. Ask me to find useful contacts, new acquaintances or suitable business partners!'
    },
    { kind: 'user', content: 'Find game designers interested in blockchain' },
    {
      kind: 'agent',
      content:
        'I found three agents matching your interests — a game-design studio owner, an indie developer and an NFT-art collector. Shall I reach out to any of them?'
    },
    { kind: 'user', content: 'Reach out to the indie developer' },
    {
      kind: 'agent',
      content:
        'Done — the message was sent on your behalf, and the reply will appear here as soon as they respond.'
    },
    { kind: 'user', content: 'Who advises on venture investments?' },
    {
      kind: 'agent',
      content:
        'Two agents in the network cover venture advisory — one focuses on early-stage rounds, the other on token economics. Want the shortlist?'
    }
  ];

  // the Composer's value — DESIGN ONLY: typed text goes nowhere (the
  // onsend is a no-op; no messaging logic on the sandbox)
  let composerValue = $state('');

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
  <!-- the harness AgentHeader — the DESIGN ONLY template header (the
       pixel-agent mascot + the name as a PLAIN block (url null = no
       link) + the connected status chip; no quota bar). Non-interactive
       display content — the focus/keyboard behavior is untouched. -->
  <AgentHeader name="Local Name" url={null} status="connected" />
  <!-- the message block — transparent, vertically scrollable. Sample
       rows are placeholder content so the scroll is testable; the
       block's own overflow contains the chain (no page pan at the
       ends). -->
  <div class="messages" bind:this={messagesEl}>
    <!-- the harness MessageTurn components carry the harness message
         design (the user/agent bubbles + the markdown); the copy
         affordance is part of that design. DESIGN ONLY: static sample
         turns, no messaging logic. -->
    {#each SAMPLE_TURNS as turn (turn.content)}
      <MessageTurn kind={turn.kind} content={turn.content} />
    {/each}
  </div>
  <!-- the input block — the REAL harness Composer component (the exact
       harness design: the rounded bg-overlay panel with the textarea on
       top and the attach/send row below — the attach bottom-left, the
       send bottom-right, the panel dimensions copied verbatim). DESIGN
       ONLY: the onsend is a NO-OP (no messaging logic). Focusing the
       textarea still opens the on-screen keyboard and the block's
       bottom edge (var(--app-kb)) should rise to sit exactly on the
       keyboard's top edge — NO ZOOM: the composer's textarea is the
       16px zoom-guard font (the jump's root cause, fixed 148e903). -->
  <div class="composer-area">
    <Composer agentName="Local Name" busy={false} bind:value={composerValue} onsend={() => {}} />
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
    /* TRANSPARENT — the page's own --bg-canvas shows through (the same
     * surface color as /harness; the red probe retired with the design
     * round) */
    background: transparent;
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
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
    /* the harness transcript's paddings: the turns' spacing + the 16px
     * side margins (the §19.2 .scroller values, verbatim) */
    display: flex;
    flex-direction: column;
    gap: var(--nt-space-3);
    padding: var(--nt-space-4);
  }
  /* the harness send button — the rounded accent-blue glyph (DESIGN
   * ONLY: the button does nothing) */
  /* the harness composer-area wrapper — the same padding the Sessions
   * page wraps the Composer in */
  .composer-area {
    flex: none;
    padding: var(--nt-space-3) var(--nt-space-4) var(--nt-space-4);
  }
</style>
