<script lang="ts">
  /**
   * SessionChipRow (DESIGN §10, §3.2): the mobile session switcher — a
   * horizontal chip row above the transcript inside the Sessions view
   * (same data as the sidebar list, same active highlight, delete via the
   * always-visible icon on touch). Hidden on desktop (the sidebar list is
   * the switcher there).
   */
  import type { ChatSummary } from '@bleak/api-client/notext';
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    chats: ChatSummary[];
    activeChatId: string | null;
    onselect: (id: string) => void;
    ondelete: (id: string) => void;
  }

  let { chats, activeChatId, onselect, ondelete }: Props = $props();

  const titleOf = (chat: ChatSummary): string =>
    chat.title && chat.title !== '' ? chat.title : chat.id;
</script>

<div class="chips" role="tablist" aria-label={translate($locale, 'nt.shell.sessions.label')}>
  {#each chats as chat (chat.id)}
    <span class="chip" class:active={chat.id === activeChatId}>
      <button
        type="button"
        class="select"
        aria-current={chat.id === activeChatId ? 'true' : undefined}
        onclick={() => onselect(chat.id)}
      >
        {titleOf(chat)}
      </button>
      <button
        type="button"
        class="delete"
        aria-label={translate($locale, 'nt.shell.sessions.delete', { title: titleOf(chat) })}
        onclick={(event) => {
          event.stopPropagation();
          ondelete(chat.id);
        }}
      >
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path
            d="M3 4h10M6.5 4V2.5h3V4M5 4l.7 9.5h4.6L11 4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.2"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </span>
  {/each}
</div>

<style>
  .chips {
    display: none;
    gap: var(--nt-space-2);
    overflow-x: auto;
    padding: var(--nt-space-2) var(--nt-space-4);
    border-bottom: 1px solid var(--border-muted);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    flex: none;
    max-width: 220px;
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: 999px;
  }
  .chip.active {
    background: var(--bg-overlay);
    box-shadow: inset 0 0 0 1px var(--accent-blue);
  }
  .select {
    min-width: 0;
    max-width: 180px;
    padding: 4px 4px 4px var(--nt-space-3);
    background: transparent;
    border: none;
    border-radius: 999px;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
  }
  .chip.active .select {
    color: var(--text-primary);
  }
  .select:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .delete {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-right: 4px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: 50%;
    color: var(--text-tertiary);
    cursor: pointer;
  }
  .delete:hover {
    color: var(--danger);
  }
  .delete:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* mobile only (DESIGN §3.2) — the chip row never renders on desktop */
  @media (max-width: 767px) {
    .chips {
      display: flex;
    }
  }
</style>
