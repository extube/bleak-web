<script lang="ts">
  /**
   * FileEditor (DESIGN §4.5 §3): the expanded inline markdown editor —
   * monospace textarea (autosize to ~20 rows, min 12), Save (blue) → the
   * page's PUT, Cancel discards. `custom`-kind rows also show Delete
   * (danger ghost → the parent's confirm); protected kinds
   * (identity/soul/skill/system) show the tertiary lock hint instead.
   * No fetch (TZ §I3) — I/O arrives as props; the dirty state is bound to
   * the parent (the unsaved-changes guard lives there).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  interface Props {
    path: string;
    kind: string;
    content: string;
    saving: boolean;
    error: { message: string; code: string } | null;
    onSave: (content: string) => Promise<void>;
    /** Present only for custom-kind rows (danger ghost → confirm). */
    onDelete?: () => void;
    editorId: string;
  }

  let { path, kind, content = $bindable(), saving, error, onSave, onDelete, editorId }: Props =
    $props();

  const saveLabel = $derived(translate($locale, 'nt.agents.files.save' as MessageKey));
  const deleteLabel = $derived(translate($locale, 'nt.agents.files.delete' as MessageKey));
  const lockedHint = $derived(translate($locale, 'nt.agents.files.locked' as MessageKey));
  const deletable = $derived(kind === 'custom' && onDelete !== undefined);

  /** Autosize to ~20 rows, min 12 (DESIGN §4.5 §3). */
  const rows = $derived(Math.min(20, Math.max(12, content.split('\n').length)));

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (saving) return;
    await onSave(content);
  }
</script>

<form class="editor" id={editorId} onsubmit={submit}>
  <textarea
    class="area"
    bind:value={content}
    {rows}
    disabled={saving}
    aria-label={path}
  ></textarea>
  {#if error !== null}
    <ErrorCard message={error.message} code={error.code} />
  {/if}
  <div class="actions">
    <button type="submit" class="save" disabled={saving}>{saveLabel}</button>
    {#if deletable}
      <button type="button" class="delete" onclick={onDelete} disabled={saving}>
        {deleteLabel}
      </button>
    {:else}
      <span class="locked">{lockedHint}</span>
    {/if}
  </div>
</form>

<style>
  .editor {
    display: grid;
    gap: var(--nt-space-3);
  }
  .area {
    width: 100%;
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-mono);
    font-size: 13px;
    line-height: 1.5;
    color: var(--text-primary);
    resize: vertical;
  }
  .area:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .area:disabled {
    opacity: 0.6;
  }
  .actions {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .save {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .save:hover:not(:disabled) {
    filter: brightness(1.1);
  }
  .save:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .save:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .delete {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    background: transparent;
    border: 1px solid var(--danger);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--danger);
    cursor: pointer;
  }
  .delete:hover:not(:disabled) {
    background: color-mix(in srgb, var(--danger) 12%, transparent);
  }
  .delete:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .locked {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    /* tertiary = decorative-only hint (§7 — the Save row carries it) */
    color: var(--text-tertiary);
  }
</style>
