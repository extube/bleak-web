<script lang="ts">
  /**
   * ChatCard (DESIGN §3.4 as amended by §4.11.5–7, then §4.12.2 /
   * Concept §11.1.2): one stacked dialog card. Presentational — the route
   * owns the polled data and passes the chat, the resolved counterpart
   * user and the «+N» extra count in as data.
   *
   * v2.4 list item (§4.11.5–7): the dialog-theme chips (phase/scenario) are
   * REMOVED. Under the name the card shows the LAST-MESSAGE PREVIEW — the
   * last message of the counterpart dialog (the route fetches each listed
   * chat's transcript per the owner's 2026-11-18 frontend-only decision and
   * feeds it in via `lastMessage`), rendered muted (with opacity) against
   * the card text and truncated with a single-line CSS ellipsis («…» via
   * `text-overflow: ellipsis`) when it overflows — plus the TIME OF THE
   * LAST MESSAGE (absolute hh:mm, §4.9.8). Until the transcript is
   * fetched the card shows without a preview (no placeholder spinner).
   *
   * §4.39.G (Concept §55.7, TZ15-04): the right side carries the FOUR-STATE
   * ICON — exactly one of (1) the §4.13.4 spinner (in-progress, the loader
   * construction kept as state #1, now a 16px circle in the 20px-high
   * state row), (2) a solid 16px disc in the counterpart's Deepa hue
   * (finished, no contacts), (3) the phone/email/bubble PixelIcon per the
   * received contact's content, (4) the `handshake` glyph (mutual). The
   * derivation lives in lib/chats/chatListState.ts (pure, the page feeds
   * it); the card derives the Chat.done-only fallback when no contacts
   * context is passed (direct-card renders). This SUPERSEDES the
   * §4.15.2.2 color dot and the §4.13.2 reminder mark — no chat card
   * renders the old §4.15.2.2 dot anymore; §4.15.3.2's size-matching
   * carries over as the disc ↔ spinner 16px pair. The right column stacks
   * the state icon ABOVE the §3.4 relative time of Chat.created_at
   * (restored from §3.4, muted) — a 16px icon in a 20px-high row, 8px
   * gap, right-aligned, vertically centered as a group. The icons are
   * aria-hidden: the card's accessible name carries the state label
   * (§4.39.I `chat.list.state.*`) instead of the old two-word status.
   *
   * §4.12.2 / Concept §11.1.2 (owner change request, 2026-11-18) — the LIST
   * role of the Deepa coding is amended (DIALOG bubbles keep their colors):
   * the card returns to the NEUTRAL surface (`--color-surface`, standard
   * `--color-text`/`--color-text-muted` text hierarchy — no Deepa
   * background, no ink pairing) and the color-coding lives on the item's
   * AVATAR, exactly like /people (PersonCard): the plain PixelAvatar whose
   * Deepa-derived art (hair hues + the dark Deepa backdrop token, both
   * deterministic from the counterpart address) carries the coding. The
   * §4.39.G disc (state #2) keeps the hue lineage — the INTERLOCUTOR'S
   * Deepa hue (`--color-deepa-<n>` via codeHue(counterpartAddress), the
   * `fnv1a(address) % 5` contract pinned by tests). A missing counterpart
   * address (degenerate 0-participant case) leaves the disc on
   * currentColor.
   *
   * §4.13.4 (owner change request, Concept §13.1.4): UNFINISHED dialogs
   * (state #1) render a muted treatment plus the ANIMATED CIRCULAR LOADER
   * (`.loader`, a small standard spinning circle, transform-only CSS;
   * reduced-motion respected by the base.css catch-all, §4.6). §4.15.8
   * owner amendment (Concept §21): the muted look is re-expressed as
   * DIMMED CONTENT — the content wrapper (`main.dimmed-content`,
   * name/preview/time) renders at reduced opacity, NOT an opacity panel
   * behind the item (the common block background is untouched).
   *
   * §4.15.8 (owner change, Concept §21): the list items share a COMMON
   * BACKGROUND BLOCK — the route's list container carries the surface
   * (`--color-surface`) behind the whole list, so the card itself is
   * TRANSPARENT (the per-item surface moved to the block). Items are
   * split by THIN DIVIDER LINES in the PAGE BACKGROUND COLOR
   * (`--color-bg`), each HORIZONTALLY CENTERED and ≤95% of the chats box
   * width (`width: 95%` + `margin-inline: auto`). The divider rides the
   * item markup (`divider` prop — the route renders it on every item
   * after the first) and is pure decoration (aria-hidden). On the
   * ≥720px multi-column grid the items are spatially separated by the
   * grid gap, so the divider is hidden there.
   */
  import { resolve } from '$app/paths';
  import type { Chat, User } from '@bleak/api-client';
  import { locale, translate } from '#lib/i18n/locale';
  import { messageTime, chatStatus } from '#lib/chats/view';
  import { chatStateFromChat, type ChatListState } from '#lib/chats/chatListState';
  import type { LastMessageEntry } from '#lib/stores/lastMessage';
  import { codeHue } from '#lib/avatar/traits';
  import { relativeTime } from '#lib/people/view';
  import PixelAvatar from '#lib/components/PixelAvatar.svelte';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';

  interface Props {
    chat: Chat;
    /** Resolved counterpart record (null → raw address shown). */
    counterpart: User | null;
    /** Counterpart address (avatar seed + §4.11.5 hue derivation). */
    counterpartAddress: string | null;
    /** Participants beyond me + the first counterpart («+N»). */
    extra?: number;
    /** Cached last message of the dialog (null → no preview row yet). */
    lastMessage?: LastMessageEntry | null;
    /**
     * §4.39.G: the four-state right icon (the page feeds the full
     * derivation from Chat.done + the contacts stores). Default: the
     * Chat.done-only fallback (finished disc / in-progress spinner).
     */
    listState?: ChatListState;
    /**
     * §4.15.8: render the thin common-block divider above this item
     * (the route sets it on every item after the first; pure decoration).
     */
    divider?: boolean;
  }

  let {
    chat,
    counterpart,
    counterpartAddress,
    extra = 0,
    lastMessage = null,
    listState,
    divider = false
  }: Props = $props();

  const name = $derived(counterpart?.name ?? counterpartAddress ?? chat.address);
  // §4.39.G: the four-state right icon — the page's derivation wins; the
  // Chat.done-only fallback (spinner/disc) covers direct-card renders.
  const state = $derived(listState ?? chatStateFromChat(chat));
  // §4.11.6: the last message's time (absolute hh:mm) lives in the preview
  // line — the right column's time is the §3.4 relative card time.
  const time = $derived(lastMessage ? messageTime(lastMessage.created_at, $locale) : '');
  // §4.39.G-4: the right column's RELATIVE time of Chat.created_at
  // («5 мин» / "5 min", §3.4 keeps the time — muted).
  const ago = $derived(relativeTime(chat.created_at, Date.now(), $locale));
  // §4.12.2: the card itself is neutral; the INTERLOCUTOR'S Deepa hue
  // (fnv1a(address) % 5, pinned by tests) colors the state #2 disc (the
  // chat's message color). The hue string IS the class name
  // (deepa-1…deepa-5); a missing counterpart address (degenerate
  // 0-participant case) leaves the disc on currentColor.
  const hueClass = $derived(counterpartAddress === null ? '' : codeHue(counterpartAddress));
  // §4.13.2 lineage: the unfinished treatment (dimmed content) keys off
  // the AUTHORITATIVE Chat.done via the pure chatStatus.
  const unfinished = $derived(chatStatus(chat) === 'active');
  const stateLabel = $derived(translate($locale, state.labelKey));
  const aria = $derived(translate($locale, 'chats.card.aria', { name, status: stateLabel }));
</script>

<li class="chat-item">
  <!-- §4.15.8: the thin common-block divider splits this item from the
       one above (the route renders it on every item after the first);
       decoration only — the accessible name carries everything -->
  {#if divider}
    <span class="divider" aria-hidden="true"></span>
  {/if}
  <a
    class="chat-card pixel-corners"
    class:unfinished={unfinished}
    href={resolve('/chats/[address]', { address: chat.address })}
    aria-label={aria}
  >
    <PixelAvatar address={counterpartAddress ?? ''} size={56} label={name} />
    <div
      class="main"
      class:dimmed-content={unfinished}
    >
      <p class="name">{name}</p>
      {#if lastMessage}
        <p class="preview-line">
          <span class="time" aria-hidden="true">{time}</span>
          <!-- §4.11.6: muted preview, single-line CSS ellipsis truncation -->
          <span class="preview" title={lastMessage.content}>{lastMessage.content}</span>
        </p>
      {/if}
      {#if extra > 0}
        <span class="extra">+{extra}</span>
      {/if}
    </div>
    <!-- §4.39.G-4: the right column — the 16px state icon in a 20px-high
         row stacked ABOVE the §3.4 relative time, 8px gap, right-aligned,
         vertically centered as a group. The icons are aria-hidden
         decoration: the accessible name carries the §4.39.I state label. -->
    <span class="side">
      <span class="state-icon" aria-hidden="true">
        {#if state.kind === 'loading'}
          <!-- state #1: the §4.13.4 spinner construction (16px circle,
               transparent top arc, loader-spin; reduced-motion freezes) -->
          <span class="loader" aria-hidden="true"></span>
        {:else if state.kind === 'finished'}
          <!-- state #2: the 16px solid disc in the counterpart's Deepa
               hue (the §4.15.2 hue coding preserved) -->
          <span class="disc {hueClass}" aria-hidden="true"></span>
        {:else if state.kind === 'contact'}
          <!-- state #3: phone/email/bubble per the received record's
               content (the TZ15-03 detector classified the glyph) -->
          <PixelIcon name={state.glyph ?? 'bubble'} size={16} />
        {:else}
          <!-- state #4: the mutual handshake glyph -->
          <PixelIcon name="handshake" size={16} />
        {/if}
      </span>
      <span class="time" aria-hidden="true">{ago}</span>
    </span>
  </a>
</li>

<style>
  .chat-item {
    list-style: none;
  }
  /* §4.15.8: the thin divider line in the PAGE BACKGROUND COLOR —
   * horizontally centered (`margin-inline: auto`) and no wider than
   * 95% of the chats box width (`width: 95%`). Pure decoration
   * (aria-hidden in the markup). On the ≥720px multi-column grid the
   * items are spatially separated by the grid gap, so the divider is
   * hidden there. */
  .divider {
    display: block;
    width: 95%;
    height: 1px;
    margin-inline: auto;
    margin-block: var(--space-2);
    background: var(--color-bg);
  }
  @media (min-width: 720px) {
    .divider {
      display: none;
    }
  }
  .chat-card {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-4);
    /* §4.15.8: the items share ONE COMMON BACKGROUND BLOCK — the route's
     * list container carries the surface behind the whole list, so the
     * item itself is transparent (no per-item background panel). */
    background: transparent;
    border-radius: var(--radius-md);
    color: var(--color-text);
    transition: opacity 120ms ease-out;
  }
  .chat-card:active {
    opacity: 0.8;
  }
  /* §4.13.4 + §4.15.8 owner amendment (Concept §21): the UNFINISHED
   * dialog's muted look is DIMMED CONTENT — the content wrapper (name,
   * preview, time) renders at reduced opacity. The common block
   * background is untouched and there is NO opacity panel behind the
   * item (the card itself is transparent). Finished items render at
   * full emphasis — no dimmed-content class. Declared after the press
   * state so the dimmed value stands. */
  .chat-card .main.dimmed-content {
    opacity: 0.6;
  }
  /* §4.12.2 / Concept §11.1.2: the LIST role of the Deepa coding is
   * amended — the card stays on the NEUTRAL surface (no Deepa background,
   * no ink pairing); the color-coding lives on the item's AVATAR (the
   * plain PixelAvatar's Deepa-derived art, exactly like PersonCard on
   * /people) and on the §4.39.G state #2 disc (the chat's message color,
   * below). Dialog bubbles (MessageBubble) keep their hues untouched. */
  .main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .name {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* §4.11.6: the preview line — muted (opacity against the card text) and
   * truncated with a single-line ellipsis when it overflows the block. */
  .preview-line {
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    min-width: 0;
    font-size: 14px;
    opacity: 0.75;
  }
  .preview-line .preview {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .extra {
    font-size: 14px;
    color: var(--color-text-muted);
  }
  /* §4.39.G-4: the right column — the state icon above the §3.4 relative
   * time, 8px gap, both right-aligned, vertically centered as a group
   * (flex column, align-items: flex-end). */
  .side {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--space-2);
  }
  /* The 16px state icon rides a 20px-high row so every glyph centers on
   * the same line regardless of its own box. */
  .state-icon {
    height: 20px;
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    color: var(--color-text);
  }
  /* §4.39.G state #2: the 16px solid disc in the counterpart's Deepa hue
   * (the §4.15.2 hue coding preserved; the §4.15.3.2 size-matching
   * carries over as the disc ↔ spinner 16px pair). Declared after the
   * base so the hue class wins. */
  .disc {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: currentColor;
  }
  .disc.deepa-1 {
    color: var(--color-deepa-1);
  }
  .disc.deepa-2 {
    color: var(--color-deepa-2);
  }
  .disc.deepa-3 {
    color: var(--color-deepa-3);
  }
  .disc.deepa-4 {
    color: var(--color-deepa-4);
  }
  .disc.deepa-5 {
    color: var(--color-deepa-5);
  }
  /* §4.39.G state #1: the §4.13.4 ANIMATED CIRCULAR LOADER — a small
   * standard spinning circle (border ring with a transparent top arc,
   * transform-only rotation, §4.6 motion rule; disabled under
   * prefers-reduced-motion by the base.css catch-all). The outer diameter
   * is 16px (border-box) — the §4.39.G icon size, matching the state #2
   * disc. */
  .loader {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid var(--color-text-muted);
    border-top-color: transparent;
    animation: loader-spin 0.9s linear infinite;
  }
  @keyframes loader-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* The §3.4 relative card time (muted) under the state icon. */
  .side .time {
    font-size: 11px;
    color: var(--color-text-muted);
    white-space: nowrap;
  }
</style>
