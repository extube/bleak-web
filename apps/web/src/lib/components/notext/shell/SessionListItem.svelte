<script lang="ts">
  /**
   * SessionListItem (DESIGN §10, §3.1): one saved-dialogue row — title
   * (single-line ellipsis) + `last_message` preview (tertiary, ellipsis),
   * the active dialogue highlighted (bg overlay + 2px left accent edge +
   * aria-current), hover reveals the session-delete action (always visible
   * on touch, `hover: none`). Clicking navigates to `/harness?chat=<id>`
   * (the id is the dialogue's A2A contextId; the layout owns the
   * navigation). Copy from nt.shell.sessions.*.
   */
  import type { AskSessionSummary } from '@bleak/api-client/notext';
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    session: AskSessionSummary;
    active: boolean;
    onselect: (id: string) => void;
    ondelete: (id: string) => void;
  }

  let { session, active, onselect, ondelete }: Props = $props();

  const title = $derived(
    session.title && session.title !== '' ? session.title : session.id
  );
  const preview = $derived(session.last_message ?? '');
  const deleteLabel = $derived(translate($locale, 'nt.shell.sessions.delete', { title }));
</script>

<li class="item" class:active>
  <button
    type="button"
    class="row"
    class:active
    aria-current={active ? 'true' : undefined}
    onclick={() => onselect(session.id)}
  >
    <span class="title">{title}</span>
    {#if preview !== ''}
      <span class="preview">{preview}</span>
    {/if}
  </button>
  <button
    type="button"
    class="delete"
    aria-label={deleteLabel}
    title={deleteLabel}
    onclick={(event) => {
      event.stopPropagation();
      ondelete(session.id);
    }}
  >
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M3 4h10M6.5 4V2.5h3V4M5 4l.7 9.5h4.6L11 4M6.8 6.5v5M9.2 6.5v5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.2"
        stroke-linecap="round"
      />
    </svg>
  </button>
</li>

<style>
  .item {
    position: relative;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    border-radius: var(--nt-radius-input);
  }
  .item.active {
    /* 2026-12-25 owner correction (bug-example-15): NOT a white fill —
     * the chosen row keeps the subtle active tint and ONLY the left
     * border turns WHITE (was the blue accent edge). */
    background: color-mix(in srgb, var(--text-primary) 5%, transparent);
    box-shadow: inset 2px 0 0 0 var(--text-primary);
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
    min-height: 32px;
    padding: 2px var(--nt-space-2);
    padding-right: var(--nt-space-5);
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    text-align: left;
    cursor: pointer;
    font-family: var(--nt-font-sans);
    min-width: 0;
  }
  .row:hover {
    background: color-mix(in srgb, var(--text-primary) 5%, transparent);
  }
  .row:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .item.active .row {
    color: var(--text-primary);
  }
  .item.active .row:hover {
    background: color-mix(in srgb, var(--text-primary) 5%, transparent);
  }
  .title {
    font-size: 14px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .preview {
    font-size: 12px;
    color: var(--text-tertiary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .delete {
    display: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .delete:hover {
    color: var(--danger);
    background: color-mix(in srgb, var(--danger) 12%, transparent);
  }
  .delete:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .item:hover .delete,
  .delete:focus-visible {
    display: inline-flex;
  }
  /* touch devices: the delete action is always visible (DESIGN §3.1) */
  @media (hover: none) {
    .delete {
      display: inline-flex;
    }
  }
</style>
