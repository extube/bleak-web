<script lang="ts">
  /**
   * PersonaFiles (DESIGN §4.5 §3, §13.1, §18.2): the list of persona-file
   * rows (the PAGE filters out system prompt files — this component
   * receives an already-filtered array and stays presentational) with the
   * inline editor, the custom-only Delete confirm (kit ConfirmDialog),
   * the unsaved-changes guard (confirm on switching rows; beforeunload on
   * leaving) and the "Preview persona prompt" footer (the persona-only
   * modal fed by the page's per-file loader). The header row still hosts
   * the page's actions snippet (the export-only PortabilityPanel,
   * §13.1.6/§18.2). "New file" is DELETED
   * (§18.2c — UI-only; the backend files API is untouched): the footer
   * keeps exactly ONE control, the ghost preview button. No fetch (TZ
   * §I3) — all I/O arrives as props from the page.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import type { Snippet } from 'svelte';
  import type { AgentFile, AgentFileMeta } from '@bleak/api-client/notext';
  import FileRow from './FileRow.svelte';
  import FileEditor from './FileEditor.svelte';
  import PromptPreviewModal from './PromptPreviewModal.svelte';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';

  interface Props {
    files: AgentFileMeta[];
    /** GET …/files/{path} — content included. */
    loadFile: (path: string) => Promise<AgentFile>;
    /** PUT …/files/{path} (kind preserved; the page adds the token). */
    saveFile: (path: string, content: string, kind: string, language?: string) => Promise<void>;
    /** DELETE …/files/{path} — custom-kind only (server-enforced). */
    deleteFile: (path: string) => Promise<void>;
    /** The list changed — the parent refetches the meta. */
    onChanged: () => void;
    /** The header-row actions snippet — the export-only PortabilityPanel
     * (§13.1.6/§18.2), page-wired. */
    actions?: Snippet;
  }

  let { files, loadFile, saveFile, deleteFile, onChanged, actions }: Props = $props();

  // --- i18n ------------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.agents.files.title' as MessageKey));
  const deleteTitle = $derived(translate($locale, 'nt.agents.files.delete_title' as MessageKey));
  const deleteBody = $derived(translate($locale, 'nt.agents.files.delete_body' as MessageKey));
  const deleteConfirm = $derived(translate($locale, 'nt.agents.files.delete_confirm' as MessageKey));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));
  const unsavedTitle = $derived(translate($locale, 'nt.agents.files.unsaved_title' as MessageKey));
  const unsavedBody = $derived(translate($locale, 'nt.agents.files.unsaved_body' as MessageKey));
  const unsavedConfirm = $derived(
    translate($locale, 'nt.agents.files.unsaved_confirm' as MessageKey)
  );
  const promptLabel = $derived(translate($locale, 'nt.agents.files.prompt' as MessageKey));
  const emptyLabel = $derived(translate($locale, 'nt.agents.files.empty' as MessageKey));

  // --- expansion + the editor state --------------------------------------------
  let expandedPath: string | null = $state(null);
  let editorContent = $state('');
  let editorOriginal = $state('');
  let editorKind = $state('');
  let editorLanguage: string | undefined = $state(undefined);
  let loadingPath: string | null = $state(null);
  let saving = $state(false);
  let editorError: { message: string; code: string } | null = $state(null);

  const dirty = $derived(expandedPath !== null && editorContent !== editorOriginal);

  async function toggleRow(path: string): Promise<void> {
    if (expandedPath === path) {
      collapse();
      return;
    }
    if (dirty) {
      pendingPath = path; // the confirm decides
      confirmLeave = true;
      return;
    }
    await expand(path);
  }

  async function expand(path: string): Promise<void> {
    expandedPath = path;
    loadingPath = path;
    editorError = null;
    try {
      const file = await loadFile(path);
      editorKind = file.kind;
      editorContent = file.content;
      editorOriginal = file.content;
      editorLanguage = file.language;
    } catch (error) {
      editorError = { message: errorMessage(error), code: errorCode(error) ?? '' };
      editorContent = '';
      editorOriginal = '';
    }
    loadingPath = null;
  }

  function collapse(): void {
    expandedPath = null;
    editorContent = '';
    editorOriginal = '';
    editorKind = '';
    editorError = null;
  }

  async function saveEditor(): Promise<void> {
    if (expandedPath === null) return;
    saving = true;
    editorError = null;
    try {
      await saveFile(expandedPath, editorContent, editorKind, editorLanguage);
      editorOriginal = editorContent; // saved — the guard resets
      onChanged();
    } catch (error) {
      editorError = { message: errorMessage(error), code: errorCode(error) ?? '' };
    }
    saving = false;
  }

  // --- the unsaved-changes guard (row switching) ---------------------------------
  let confirmLeave = $state(false);
  let pendingPath: string | null = $state(null);

  function confirmStay(): void {
    confirmLeave = false;
    pendingPath = null;
  }

  function confirmGo(): void {
    confirmLeave = false;
    const target = pendingPath;
    pendingPath = null;
    collapse();
    if (target !== null) void expand(target);
  }

  // Leaving the page with unsaved changes: the standard guard.
  const handleBeforeUnload = (event: BeforeUnloadEvent): void => {
    if (!dirty) return;
    event.preventDefault();
  };

  $effect(() => {
    if (!dirty) return;
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  });

  // --- delete (custom-kind only, confirmed) ---------------------------------------
  let confirmDelete = $state(false);
  let deleteTarget: string | null = $state(null);

  function askDelete(): void {
    if (expandedPath === null) return;
    deleteTarget = expandedPath;
    confirmDelete = true;
  }

  function cancelDelete(): void {
    confirmDelete = false;
    deleteTarget = null;
  }

  async function runDelete(): Promise<void> {
    confirmDelete = false;
    const target = deleteTarget;
    deleteTarget = null;
    if (target === null) return;
    try {
      await deleteFile(target);
      if (expandedPath === target) collapse();
      onChanged();
    } catch (error) {
      editorError = { message: errorMessage(error), code: errorCode(error) ?? '' };
      expandedPath = target; // the error shows inside the editor
      editorOriginal = editorContent;
    }
  }

  // --- the prompt preview ----------------------------------------------------------
  let promptOpen = $state(false);

  /** The mapped inline copy (TZ §I5): known codes reuse the nt.errors.*
   * table; everything else → the server's human message verbatim. */
  function errorMessage(error: unknown): string {
    const code = errorCode(error);
    if (code === 'not_found') return translate($locale, 'nt.errors.not_found' as MessageKey);
    if (
      error instanceof Error &&
      !(error instanceof TypeError) &&
      error.name === 'NotextApiError'
    ) {
      return stripTransportPrefix(error.message);
    }
    return translate($locale, 'nt.common.error.generic' as MessageKey);
  }

  function errorCode(error: unknown): string | null {
    if (
      error instanceof Error &&
      error.name === 'NotextApiError' &&
      typeof (error as unknown as { code?: unknown }).code === 'string'
    ) {
      return (error as unknown as { code: string }).code;
    }
    return null;
  }

  function stripTransportPrefix(message: string): string {
    const match = /^notext-node \d+ \(([^)]*)\) on [^:]+: (.*)$/s.exec(message);
    return match !== null ? match[2] ?? message : message;
  }
</script>

<section class="files" aria-labelledby="nt-agents-files-title">
  <header class="panel-head">
    <h2 class="panel-title" id="nt-agents-files-title">{title}</h2>
    {#if actions}
      <div class="head-actions">{@render actions()}</div>
    {/if}
  </header>

  {#if files.length === 0}
    <p class="empty">{emptyLabel}</p>
  {:else}
    <ul class="list">
      {#each files as meta (meta.path)}
        <li class="item">
          <FileRow
            meta={meta}
            expanded={expandedPath === meta.path}
            ontoggle={() => void toggleRow(meta.path)}
          />
          {#if expandedPath === meta.path}
            <div class="editor-slot" id={`nt-file-editor-${meta.path}`}>
              {#if loadingPath === meta.path}
                <p class="note">{translate($locale, 'nt.common.loading' as MessageKey)}</p>
              {:else}
                <FileEditor
                  path={meta.path}
                  kind={editorKind}
                  bind:content={editorContent}
                  {saving}
                  error={editorError}
                  onSave={saveEditor}
                  onDelete={editorKind === 'custom' ? askDelete : undefined}
                  editorId={`nt-file-editor-inner-${meta.path}`}
                />
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  <div class="footer">
    <button type="button" class="ghost" onclick={() => (promptOpen = true)}>
      {promptLabel}
    </button>
  </div>
</section>

<!-- custom-only delete confirm (kit ConfirmDialog) -->
<ConfirmDialog
  bind:open={confirmDelete}
  title={deleteTitle}
  body={deleteBody}
  confirmLabel={deleteConfirm}
  cancelLabel={cancelLabel}
  danger
  onconfirm={() => void runDelete()}
  oncancel={cancelDelete}
/>

<!-- unsaved-changes guard (kit ConfirmDialog) -->
<ConfirmDialog
  bind:open={confirmLeave}
  title={unsavedTitle}
  body={unsavedBody}
  confirmLabel={unsavedConfirm}
  cancelLabel={cancelLabel}
  danger
  onconfirm={confirmGo}
  oncancel={confirmStay}
/>

<PromptPreviewModal bind:open={promptOpen} load={loadFile} />

<style>
  .files {
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .panel-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--nt-space-3);
  }
  .head-actions {
    flex: none;
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .empty {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
  }
  .list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--nt-space-2);
  }
  .item {
    display: grid;
    gap: var(--nt-space-2);
  }
  .editor-slot {
    padding: var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .ghost {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--border-default);
    color: var(--text-secondary);
  }
  .ghost:hover:not(:disabled) {
    color: var(--text-primary);
  }
  .ghost:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .footer {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
</style>
