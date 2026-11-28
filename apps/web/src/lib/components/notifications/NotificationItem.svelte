<script lang="ts">
  /**
   * NotificationItem (DESIGN §4.40.G as amended by §4.42.A): one row of the
   * /notifications feed — ITEM STYLE = the FORMER /people PAGE ITEM
   * (recovered from git history: PersonCard.svelte, removed in 6a2713a;
   * TZ-06 people list / TZ4-06 bright list cards lineage): a surface card
   * with `radius-md` (the pixel-corner treatment is DROPPED), a leading
   * 56px PixelAvatar keyed
   * by the address, the 16px/600 name, the 14px muted secondary line and
   * the right-aligned relative-time meta.
   *
   * Modes:
   *   plain     — contact rows: the outline open-chat pill (the /people
   *               open-chat pattern) in the meta column links to the
   *               sharer's dialog when one exists, else /chats;
   *   actions   — an incoming handshake: accent «Хендшейк!» + outline
   *               «Скрыть» (Decline collapses the action row locally only —
   *               nothing is sent, no copy implies a server rejection, the
   *               §3.3 ruling-2 semantics; the recovered expanded-actions
   *               pill pattern);
   *   income    — the §2.9 income-rule (403) state inline, aria-live polite,
   *               the action row STAYS (a retry is allowed after the user
   *               receives handshakes);
   *   chatting  — the item morphed to the «Общаемся» link state (hs.chatting
   *               reused) once the pair is mutual — the outline pill;
   *   declined  — the action row collapsed (local only).
   */
  import { resolve } from '$app/paths';
  import PixelAvatar from '#lib/components/PixelAvatar.svelte';

  /** A typed in-app link: the dialog (/chats/[address]) or the list (/chats). */
  export type NotificationLink = { kind: 'dialog'; address: string } | { kind: 'chats' };

  interface Props {
    /** The PixelAvatar seed — the item's person address (§4.42.A). */
    avatar: string;
    title: string;
    description: string;
    /** Preformatted relative time (the page renders it). */
    time: string;
    /**
     * The outline open-chat pill in the meta column (the /people pattern):
     * contact rows (Open chat) and the chatting morph state («Общаемся»).
     */
    link?: NotificationLink | null;
    linkLabel?: string;
    mode?: 'plain' | 'actions' | 'chatting' | 'declined' | 'income';
    acceptLabel?: string;
    declineLabel?: string;
    /** The §2.9 income-rule copy (hs.income_limit reused). */
    incomeLimit?: string;
    /** Server text appended muted when present (§2.9). */
    incomeText?: string | null;
    sending?: boolean;
    onaccept?: () => void;
    ondecline?: () => void;
  }

  let {
    avatar,
    title,
    description,
    time,
    link = null,
    linkLabel = '',
    mode = 'plain',
    acceptLabel = '',
    declineLabel = '',
    incomeLimit = '',
    incomeText = null,
    sending = false,
    onaccept,
    ondecline
  }: Props = $props();
</script>

<li class="item">
  <div class="row">
    <!-- §4.42.A: the 56px PixelAvatar keyed by the address; the item
         person's name is its accessible name. -->
    <PixelAvatar address={avatar} size={56} label={title} />
    <div class="main">
      <p class="name">{title}</p>
      <p class="description">{description}</p>
    </div>
    <div class="meta">
      {#if link}
        <!-- The /people open-chat outline pill: contact rows and the
             chatting morph state navigate the same way. -->
        <a
          class="open-chat"
          href={link.kind === 'dialog'
            ? resolve('/chats/[address]', { address: link.address })
            : resolve('/chats')}
        >
          {linkLabel}
        </a>
      {/if}
      {#if time}
        <!-- time is decoration: title fallback, hidden from AT (§3.3 a11y) -->
        <span class="time" title={time} aria-hidden="true">{time}</span>
      {/if}
    </div>
  </div>

  {#if mode === 'actions' || mode === 'income'}
    <!-- The recovered expanded-actions pattern: two flex pill buttons. -->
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
  {/if}
  <!-- mode 'declined': the action row collapsed locally — nothing rendered,
       nothing sent, no rejection copy (§4.40.G ruling). -->
</li>

<style>
  /* §4.42.A: the recovered /people item card — surface, radius-md, the
   * pixel-corner treatment dropped. */
  .item {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-4);
    min-width: 0;
  }
  .row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }
  .main {
    flex: 1;
    min-width: 0;
  }
  .name {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--color-text);
  }
  .description {
    margin: 2px 0 0;
    font-size: 14px;
    color: var(--color-text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--space-1);
    flex-shrink: 0;
  }
  .time {
    font-size: 14px;
    color: var(--color-text-muted);
  }
  /* The recovered /people open-chat outline pill (PersonCard .open-chat). */
  .open-chat {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--touch-target);
    padding: 0 var(--space-3);
    background: transparent;
    border: 1px solid var(--color-accent);
    color: var(--color-accent);
    border-radius: var(--radius-pill);
    font-size: 13px;
    font-weight: 600;
    text-decoration: none;
    white-space: nowrap;
    transition: opacity 120ms ease-out;
  }
  .open-chat:hover,
  .open-chat:focus-visible {
    opacity: 0.85;
  }
  /* The recovered expanded-actions pattern (PersonCard .expanded-actions):
   * two flex pill buttons — accent Handshake! + outline Decline. */
  .actions {
    display: flex;
    gap: var(--space-3);
  }
  .actions button {
    flex: 1;
    min-height: var(--touch-target);
    border-radius: var(--radius-pill);
    font-size: 14px;
    font-weight: 600;
    transition: opacity 120ms ease-out;
  }
  .accept {
    background: var(--color-accent);
    border: none;
    color: var(--color-accent-ink);
  }
  .accept:disabled {
    opacity: 0.6;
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
  }
  .income-detail {
    display: block;
    font-size: 12px;
    color: var(--color-text-muted);
    overflow-wrap: anywhere;
  }
</style>
