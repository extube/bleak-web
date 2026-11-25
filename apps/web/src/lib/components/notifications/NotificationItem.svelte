<script lang="ts">
  /**
   * NotificationItem (DESIGN §4.40.G): one row of the /notifications feed —
   * a `pixel-corners` surface card, the §3.3 card footprint: a leading 16px
   * type glyph (existing glyphs only — contact-share / contact-card /
   * dialog-lines / status-finished), the 16px/600 title, the 14px muted
   * description and the relative time on the right.
   *
   * Modes:
   *   plain     — contact/dialog rows; href → the whole card is a link;
   *   actions   — an incoming handshake: accent «Хендшейк!» + outline
   *               «Скрыть» (Decline collapses the action row locally only —
   *               nothing is sent, no copy implies a server rejection, the
   *               §3.3 ruling-2 semantics);
   *   income    — the §2.9 income-rule (403) state inline, aria-live polite,
   *               the action row STAYS (a retry is allowed after the user
   *               receives handshakes);
   *   chatting  — the item morphed to the «Общаемся» link state (hs.chatting
   *               reused) once the pair is mutual;
   *   declined  — the action row collapsed (local only).
   */
  import { resolve } from '$app/paths';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';
  import type { IconName } from '#lib/components/icons/registry';

  /** A typed in-app link: the dialog (/chats/[address]) or the list (/chats). */
  export type NotificationLink = { kind: 'dialog'; address: string } | { kind: 'chats' };

  interface Props {
    glyph: IconName;
    title: string;
    description: string;
    /** Preformatted relative time (the page renders it). */
    time: string;
    /** Present → the whole card navigates (dialog/contact rows). */
    link?: NotificationLink | null;
    /** The «Общаемся» pill target (chatting mode — the card itself stays a non-link). */
    chattingLink?: NotificationLink | null;
    mode?: 'plain' | 'actions' | 'chatting' | 'declined' | 'income';
    acceptLabel?: string;
    declineLabel?: string;
    chattingLabel?: string;
    /** The §2.9 income-rule copy (hs.income_limit reused). */
    incomeLimit?: string;
    /** Server text appended muted when present (§2.9). */
    incomeText?: string | null;
    sending?: boolean;
    onaccept?: () => void;
    ondecline?: () => void;
  }

  let {
    glyph,
    title,
    description,
    time,
    link = null,
    chattingLink = null,
    mode = 'plain',
    acceptLabel = '',
    declineLabel = '',
    chattingLabel = '',
    incomeLimit = '',
    incomeText = null,
    sending = false,
    onaccept,
    ondecline
  }: Props = $props();
</script>

<li class="item pixel-corners">
  {#if link}
    <a
      class="card"
      href={link.kind === 'dialog'
        ? resolve('/chats/[address]', { address: link.address })
        : resolve('/chats')}
    >
      <span class="glyph" aria-hidden="true"><PixelIcon name={glyph} size={16} /></span>
      <span class="texts">
        <span class="title">{title}</span>
        <span class="description">{description}</span>
      </span>
      <span class="time">{time}</span>
    </a>
  {:else}
    <div class="card">
      <span class="glyph" aria-hidden="true"><PixelIcon name={glyph} size={16} /></span>
      <span class="texts">
        <span class="title">{title}</span>
        <span class="description">{description}</span>
      </span>
      <span class="time">{time}</span>
    </div>
  {/if}

  {#if mode === 'actions' || mode === 'income'}
    <div class="actions">
      <button
        type="button"
        class="accept"
        disabled={sending}
        onclick={() => onaccept?.()}
      >{acceptLabel}</button>
      <button
        type="button"
        class="decline"
        disabled={sending}
        onclick={() => ondecline?.()}
      >{declineLabel}</button>
    </div>
    {#if mode === 'income'}
      <!-- §2.9: the income-rule state inline, announced politely; the copy
           never implies the sender was rejected — a retry is allowed. -->
      <p class="income" role="status" aria-live="polite">
        {incomeLimit}
        {#if incomeText}<span class="income-detail">{incomeText}</span>{/if}
      </p>
    {/if}
  {:else if mode === 'chatting' && chattingLink}
    <a
      class="chatting"
      href={chattingLink.kind === 'dialog'
        ? resolve('/chats/[address]', { address: chattingLink.address })
        : resolve('/chats')}
    >{chattingLabel}</a>
  {/if}
  <!-- mode 'declined': the action row collapsed locally — nothing rendered,
       nothing sent, no rejection copy (§4.40.G ruling). -->
</li>

<style>
  .item {
    background: var(--color-surface);
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .card {
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    min-width: 0;
  }
  a.card {
    color: inherit;
    text-decoration: none;
  }
  .glyph {
    display: inline-flex;
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--color-text-muted);
  }
  .texts {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .title {
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text);
    overflow-wrap: anywhere;
  }
  .description {
    font-size: 14px;
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
  .time {
    flex-shrink: 0;
    font-size: 12px;
    color: var(--color-text-muted);
  }
  .actions {
    display: flex;
    gap: var(--space-2);
    padding-left: calc(16px + var(--space-3));
  }
  .accept,
  .decline {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--touch-target);
    padding: 0 var(--space-4);
    border-radius: var(--radius-pill);
    font-size: 14px;
    font-weight: 600;
    transition: opacity 120ms ease-out;
  }
  .accept {
    border: none;
    background: var(--color-accent);
    color: var(--color-accent-ink);
  }
  .decline {
    background: transparent;
    border: 1px solid var(--color-text-disabled-strong);
    color: var(--color-text);
  }
  .income {
    margin: 0;
    font-size: 14px;
    color: var(--color-text);
    padding-left: calc(16px + var(--space-3));
  }
  .income-detail {
    display: block;
    font-size: 12px;
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
  .chatting {
    display: inline-flex;
    align-items: center;
    min-height: var(--touch-target);
    padding: 0 var(--space-4);
    border-radius: var(--radius-pill);
    background: var(--color-accent);
    color: var(--color-accent-ink);
    text-decoration: none;
    font-size: 14px;
    font-weight: 600;
    margin-left: calc(16px + var(--space-3));
    transition: opacity 120ms ease-out;
  }
</style>
