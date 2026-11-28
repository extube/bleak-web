<script lang="ts">
  /**
   * ContactBubble (DESIGN §4.39.E, TZ15-03 / Concept §55.5; amended
   * §4.41.F / Concept §56, TZ17-03): the contact-as-message SPECIAL
   * bubble — distinct from agent dialog bubbles, visually tied to the
   * contact-share motif, aligned by direction exactly like regular
   * messages (mine right on --color-surface-elevated, theirs left on
   * --color-surface; .pixel-corners; max-width 80%; 15px Inter,
   * pre-wrap — one step up from the regular 14px, §4.41.F-4).
   *
   * Motif (§4.41.F-1): the candy-stripe top strip is REMOVED — the
   * header row stays: a 16px strongest-kind glyph in --color-accent +
   * the muted 11px chip label
   * `chat.contact.bubble.label`, then the content text; no border. NO
   * hover/press state on the bubble itself — the parsed matches inside
   * it (§4.39.F, the shared contactParse.ts detectors) are the
   * interactive parts, plus the outer-side action icon.
   *
   * Under the bubble: the standard speaker + relative-time caption
   * (§3.5) — speaker = the sharer's name. Accessible name =
   * `chat.contact.bubble.aria` («{name} поделился контактом: {first 60
   * chars}»), built here from the sharer + content.
   */
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';
  import { locale, translate } from '#lib/i18n/locale';
  import {
    bubbleGlyph,
    kindGlyph,
    parseSegments,
    strongestMatch,
    type ContactMatch
  } from '#lib/transcript/contactParse';

  interface Props {
    /** The card content (the bubble text). */
    content: string;
    /** mine → right-aligned elevated surface; theirs → left surface. */
    mine: boolean;
    /** The caption speaker — the sharer's display name. */
    speaker: string;
    /** The caption time (absolute hh:mm, Concept §8.1.8). */
    time: string;
  }

  let { content, mine, speaker, time }: Props = $props();

  /**
   * §4.39.F (TZ15-03): the SAME detectors run over the card content —
   * matches wrapped, the original text preserved; the malformed cases
   * render plain inside the guarded parser (no console error, no
   * broken bubble).
   */
  const parsed = $derived.by(() => {
    const segments = parseSegments(content);
    const icon = strongestMatch(
      segments.flatMap((segment) => (segment.match !== null ? [segment.match] : []))
    );
    return { segments, icon };
  });

  /** §4.39.E-3: the accessible name — the first 60 chars of the content. */
  const label = $derived(
    translate($locale, 'chat.contact.bubble.aria', {
      name: speaker,
      text: content.length > 60 ? content.slice(0, 60) : content
    })
  );

  /** The header's strongest-kind glyph (§4.39.E-2: phone/email/bubble). */
  const headerGlyph = $derived(parsed.icon !== null ? bubbleGlyph(parsed.icon.kind) : 'bubble');
</script>

<li class="row" class:mine aria-label={label}>
  <div class="body">
    {#snippet actionLink(icon: ContactMatch)}
      <!-- §4.39.F-3 as amended §4.41.F-3: the side action icon — one per
           bubble, vertically centered, INNER-opposite side (mine → LEFT
           of the bubble, theirs → RIGHT), a 48px target with the 16px
           accent glyph of the strongest kind; tapping acts on that
           strongest match. The accessible name is the verbatim match
           text (data, not a UI string — §4.39.K-4). The href is an
           external action (tel:/mailto:/https), never a SvelteKit
           route — exempted from the resolve rule. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="action" href={icon.href}
        target={icon.external ? '_blank' : undefined}
        rel={icon.external ? 'noopener noreferrer' : undefined}
        aria-label={icon.text}
      >
        <PixelIcon name={kindGlyph(icon.kind)} size={16} />
      </a>
    {/snippet}
    {#if mine && parsed.icon}
      {@render actionLink(parsed.icon)}
    {/if}
    <div class="bubble contact pixel-corners" class:mine class:theirs={!mine}>
      <p class="header" aria-hidden="true">
        <span class="glyph"><PixelIcon name={headerGlyph} size={16} /></span>
        <span class="chip">{translate($locale, 'chat.contact.bubble.label')}</span>
      </p>
      <p class="content">
        {#each parsed.segments as segment, i (i)}
          {#if segment.match}
            <!-- §4.39.F-2/4: the underlined match is itself a tap target
                 firing the same action; web URLs open in a new context
                 with rel="noopener noreferrer". The href is an external
                 action, never a SvelteKit route — exempted from resolve. -->
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
            <a class="match" href={segment.match.href}
              target={segment.match.external ? '_blank' : undefined}
              rel={segment.match.external ? 'noopener noreferrer' : undefined}
            >{segment.text}</a>
          {:else}
            {segment.text}
          {/if}
        {/each}
      </p>
    </div>
    {#if !mine && parsed.icon}
      {@render actionLink(parsed.icon)}
    {/if}
  </div>
  <p class="meta">
    <span class="speaker">{speaker}</span>
    <span class="time" title={time} aria-hidden="true">{time}</span>
  </p>
</li>

<style>
  .row {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 2px;
    max-width: 80%;
  }
  .row.mine {
    align-self: flex-end;
    align-items: flex-end;
  }
  .row:not(.mine) {
    align-self: flex-start;
    align-items: flex-start;
  }
  /* The body row: the side action icon + bubble, vertically centered
   * to the bubble (§4.39.F-3 as amended §4.41.F-3: mine → icon LEFT,
   * theirs → icon RIGHT). */
  .body {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    max-width: 100%;
  }
  .bubble.contact {
    position: relative;
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-md);
    color: var(--color-text);
    overflow: hidden;
  }
  /* §4.39.E-1: no border — the background stays the per-direction
   * surface (accent use = the shared-state motif, §2.4 discipline). */
  .bubble.contact.mine {
    background: var(--color-surface-elevated);
  }
  .bubble.contact.theirs {
    background: var(--color-surface);
  }
  /* §4.41.F-1: the §4.39.E-2 3px candy-stripe top strip is REMOVED —
   * the accent glyph + chip header row below remains the shared-state
   * motif (accent use stays §2.4-disciplined). */
  /* The header row: 16px tall, the strongest-kind glyph in the accent +
   * the muted chip label; a 6px gap to the content below. */
  .header {
    margin: 0 0 var(--space-1);
    height: 16px;
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  .header .glyph {
    display: inline-flex;
    color: var(--color-accent);
  }
  .header .chip {
    font-size: 11px;
    color: var(--color-text-muted);
    white-space: nowrap;
  }
  .content {
    margin: 0;
    font-family: var(--font-body);
    /* §4.41.F-4: contact bubble text = 15px — one step up from the
     * regular 14px agent bubble (the 14 → 15 → 16 ladder). */
    font-size: 15px;
    line-height: 1.45;
    letter-spacing: 0.02em;
    color: var(--color-text);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  /* §4.39.F-2 as amended §4.41.F-2: the underlined match — 2px
   * thickness, 3px offset, the underline ink = the bubble text ink
   * (currentColor; no accent underline remains). */
  .match {
    color: inherit;
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
    text-decoration-color: currentColor;
  }
  /* §4.39.F-3: the side action icon — a 48px hit target with a 16px
   * accent glyph (an interactive control, §2.4). */
  .action {
    flex-shrink: 0;
    width: var(--touch-target);
    height: var(--touch-target);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--color-accent);
  }
  .meta {
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    font-size: 11px;
    color: var(--color-text-muted);
  }
  .speaker {
    font-weight: 600;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 180px;
  }
</style>
