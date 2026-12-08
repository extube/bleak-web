<script lang="ts">
  /**
   * MessageTurn (DESIGN §10, §4.3; §17.5–§17.6; §23.5): user turns render
   * as right-aligned bubbles (bg overlay, border, radius 12px, max-width
   * 70% — 85% on mobile); agent turns render as full-width left-anchored
   * blocks with a 20px pixel-agent avatar (BleakMascot, static, no plate)
   * at the left of the first line. A `timestamp` (full date-time) rides
   * on the `title` attribute only.
   *
   * §23.5 (pass 10): the avatar's artwork changed — the 20px gradient
   * disc (the kit gradient logo + the 50% radius + the purple
   * box-shadow ring) became the favicon's pixel agent:
   * `<BleakMascot size={20} idle={false} />` directly on the canvas;
   * `.agent .avatar` keeps `flex: none; margin-top: 2px` and drops the
   * disc-only styling.
   *
   * §17.5 (pass 3): the agent branch wraps text + copy icon in a
   * `.text-col` so the icon sits BELOW the text aligned with its LEFT
   * edge (the kit IconCopyButton, unchanged — 28px ghost, 16px glyph,
   * green check + one announce). `value` = the turn's RAW SOURCE string
   * (`content`, never a DOM read-back, never the rendered HTML). Agent
   * messages ONLY — user turns get no copy icon.
   *
   * §17.6 (pass 3): BOTH branches' text renders Markdown via
   * renderMarkdown() (lib/notext/markdown.ts — the ONE authorized
   * dependency, markdown-it ^14, escape-by-construction) into
   * `.text.md` with {@html}. Bubble geometry untouched. The Composer
   * input stays plain text. The deliberate style delta: the old
   * pre-wrap is REMOVED on the markdown container — `breaks: true`
   * replaces it (a single \n breaks, a blank line starts a new
   * paragraph).
   *
   * §17.5 (pass 4, mobile <768px — DESIGN §18.5b/§18.5c): the agent
   * avatar leaves the row (avatar + gap dropped) so the message text
   * starts flush at the turn's left content edge — the avatar's former
   * x; and `.md pre` gains max-width: 100% so a fenced block never
   * exceeds the screen (the code scrolls inside it). Desktop unchanged.
   *
   * §26.1 (pass 12): `streaming` renders the agent turn's text as PLAIN
   * text with NO markdown and NO copy icon — the pending bubble's
   * live-streamed content (markdown on COMPLETED text only, never per
   * delta: partial fences would flicker and regress the mobile code-block
   * fixes). Geometry is IDENTICAL to the final row (same .text container,
   * same metrics) so the pending→final swap never shifts layout; the
   * streamed text keeps its own newlines via pre-wrap.
   */
  import BleakMascot from '#lib/components/BleakMascot.svelte';
  import IconCopyButton from '#lib/components/notext/kit/IconCopyButton.svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { renderMarkdown } from '#lib/notext/markdown';

  interface Props {
    kind: 'user' | 'agent';
    content: string;
    timestamp?: string;
    /** §26.1: the pending streaming bubble — plain text, no copy icon. */
    streaming?: boolean;
  }

  let { kind, content, timestamp = '', streaming = false }: Props = $props();

  const copyLabel = $derived(translate($locale, 'nt.chat.copy_message' as MessageKey));
  const html = $derived(streaming ? '' : renderMarkdown(content));
</script>

{#if kind === 'user'}
  <div class="user" title={timestamp || undefined}>
    <!-- the HTML comes from renderMarkdown() — escape-by-construction
         (html: false + validateLink + image override), §17.6 -->
    <div class="text md">{@html html}</div>
  </div>
{:else}
  <div class="agent" title={timestamp || undefined}>
    <span class="avatar">
      <BleakMascot size={20} idle={false} />
    </span>
    <div class="text-col">
      {#if streaming}
        <!-- §26.1: the streamed text is PLAIN (no markdown per delta); the
             same .text container + metrics keep the pending→final swap
             layout-stable; pre-wrap preserves the streamed newlines. -->
        <div class="text md plain">{content}</div>
      {:else}
        <!-- the HTML comes from renderMarkdown() — escape-by-construction
             (html: false + validateLink + image override), §17.6 -->
        <div class="text md">{@html html}</div>
        <span class="copy-row">
          <IconCopyButton value={content} label={copyLabel} />
        </span>
      {/if}
    </div>
  </div>
{/if}

<style>
  .user {
    display: flex;
    justify-content: flex-end;
    min-width: 0;
  }
  .user .text.md {
    margin: 0;
    max-width: 70%;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
    padding: var(--nt-space-2) var(--nt-space-3);
    font-family: var(--nt-font-sans);
    font-size: 15px;
    line-height: 1.5;
    color: var(--text-primary);
    /* §17.6: the old pre-wrap is REMOVED — `breaks: true` in the
     * renderer replaces it (single \n → <br>, blank line → new <p>);
     * deliberate style delta, recorded in DESIGN §17.6. */
    white-space: normal;
    /* §19.1 (pass 5): `anywhere` — unlike `break-word` — reduces the
     * min-content INTRINSIC size (break-word's break opportunities are
     * not considered when calculating min-content), so no unbreakable
     * string (URL, token, code span) can inflate intrinsic widths up the
     * chain. Normal-text wrapping behavior is unchanged. */
    overflow-wrap: anywhere;
    min-width: 0;
  }
  .agent {
    display: flex;
    align-items: flex-start;
    gap: var(--nt-space-2);
    min-width: 0;
  }
  .agent .avatar {
    flex: none;
    margin-top: 2px;
    display: inline-flex;
    /* §23.5: no plate — the pixel figure carries itself directly on the
     * canvas; the gradient disc's radius + purple ring are gone. */
  }
  /* §17.5: the agent turn's text column — the copy icon left-aligns with
   * the TEXT edge (not the avatar), purely additive (no geometry change
   * to the text or neighboring turns). */
  .text-col {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }
  .agent .text.md {
    margin: 0;
    /* §19.1 (pass 5): the DEFINITE width kills the fit-content/min-content
     * flooring at the source — .text-col's align-items: flex-start makes
     * this a NON-stretched flex item whose cross size is its fit-content
     * width, flooring at the min-content width (inflated by a fenced
     * pre's longest line and by any unbreakable string, because
     * overflow-wrap: break-word does not reduce min-content). width: 100%
     * pins the container to .text-col's width (bounded by the
     * .agent/.turn/.scroller min-width: 0 chain): every paragraph wraps at
     * the real width, and the fenced pre (a width: auto block) becomes
     * EXACTLY the screen's inner width with its code scrolling INSIDE via
     * the standing overflow-x: auto. Universal — both viewports (desktop
     * has the same latent mechanism); the visible desktop delta is none
     * (agent text has no box/background: a full-width text container
     * starts at the same left edge; the copy icon stays under the text).
     * The mobile pre cap (§18.5c) is retained below — now truly relative
     * to a bounded container. */
    width: 100%;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    line-height: 1.5;
    color: var(--text-primary);
    white-space: normal; /* §17.6 — pre-wrap removed, breaks:true replaces it */
    /* §19.1 (pass 5): `anywhere` — the min-content upgrade, see the user
     * bubble above. */
    overflow-wrap: anywhere;
    min-width: 0;
  }
  /* §17.5: the icon's own hit area supplies the visual padding. */
  .copy-row {
    display: inline-flex;
    margin-top: var(--nt-space-1);
  }
  /* §26.1: the streamed plain text — same container/metrics as the final
   * row (the .text md head above carries font/line-height/width/anywhere);
   * pre-wrap keeps the streamed newlines visible. */
  .agent .text.md.plain {
    white-space: pre-wrap;
  }
  @media (max-width: 767px) {
    .user .text.md {
      max-width: 85%;
    }
    /* §17.5 (DESIGN §18.5b): on mobile the agent avatar LEAVES the row —
     * the message text starts flush at the turn's left content edge, the
     * exact x-position the 20px avatar occupied (the text cannot start at
     * the avatar's x while the avatar stays in the flex row). Desktop is
     * UNCHANGED: avatar + gap stay. Tool rows already start at that edge. */
    .agent .avatar {
      display: none;
    }
    .agent {
      gap: 0;
    }
    /* §17.5 (DESIGN §18.5c): a fenced code block never exceeds the screen —
     * it narrows to 100% and the CODE scrolls horizontally INSIDE the
     * block (overflow-x: auto is already on the pre; nothing else
     * changes). Desktop untouched. */
    .md :global(pre) {
      max-width: 100%;
    }
  }

  /* --- §17.6 scoped .md styles (Svelte-scoped container; the rendered
   * --- elements arrive via {@html} so the inner element selectors go
   * --- through :global, gated by the scoped .md head — notext tokens
   * --- only, the §2 guard). --- */

  /* margin normalization + paragraph spacing (--nt-space-2, 8px) */
  .md :global(p) {
    margin: 0 0 var(--nt-space-2);
  }
  .md :global(p:last-child) {
    margin-bottom: 0;
  }

  /* headings h1–h6 ALL capped at 15px / weight 600 — at or below the
   * 15px bubble scale (semibold distinguishes it from the 400 body) */
  .md :global(h1),
  .md :global(h2),
  .md :global(h3),
  .md :global(h4),
  .md :global(h5),
  .md :global(h6) {
    margin: 0 0 var(--nt-space-2);
    font-family: var(--nt-font-sans);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.5;
    color: var(--text-primary);
  }
  .md :global(h1:last-child),
  .md :global(h2:last-child),
  .md :global(h3:last-child),
  .md :global(h4:last-child),
  .md :global(h5:last-child),
  .md :global(h6:last-child) {
    margin-bottom: 0;
  }

  /* inline code: mono 13px on --bg-canvas, 1px --border-muted */
  .md :global(code) {
    font-family: var(--nt-font-mono);
    font-size: 13px;
    background: var(--bg-canvas);
    border: 1px solid var(--border-muted);
    border-radius: 4px;
    padding: 0 4px;
  }
  /* fenced blocks: mono 12.5px, overflow-x auto — long lines scroll
   * INSIDE the block, they can never widen the bubble */
  .md :global(pre) {
    margin: 0 0 var(--nt-space-2);
    font-family: var(--nt-font-mono);
    font-size: 12.5px;
    background: var(--bg-canvas);
    border: 1px solid var(--border-muted);
    border-radius: 4px;
    padding: var(--nt-space-2);
    overflow-x: auto;
  }
  .md :global(pre:last-child) {
    margin-bottom: 0;
  }
  .md :global(pre code) {
    font-size: inherit;
    background: none;
    border: none;
    border-radius: 0;
    padding: 0;
  }

  /* blockquote: 1px left border, secondary text */
  .md :global(blockquote) {
    margin: 0 0 var(--nt-space-2);
    border-left: 1px solid var(--border-default);
    color: var(--text-secondary);
    padding-left: 12px;
  }
  .md :global(blockquote:last-child) {
    margin-bottom: 0;
  }
  .md :global(blockquote p) {
    margin: 0;
  }

  /* links: accent blue, underlined */
  .md :global(a) {
    color: var(--accent-blue);
    text-decoration: underline;
  }

  /* lists: native markers, pinned 20px padding-left */
  .md :global(ul),
  .md :global(ol) {
    margin: 0 0 var(--nt-space-2);
    padding-left: 20px;
  }
  .md :global(ul:last-child),
  .md :global(ol:last-child) {
    margin-bottom: 0;
  }

  /* a horizontal rule gets the muted hairline treatment */
  .md :global(hr) {
    border: none;
    border-top: 1px solid var(--border-muted);
    margin: 0 0 var(--nt-space-2);
  }
  .md :global(hr:last-child) {
    margin-bottom: 0;
  }
</style>