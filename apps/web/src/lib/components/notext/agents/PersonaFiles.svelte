<script lang="ts">
  /**
   * PersonaFiles (DESIGN §4.5 §3, §13.1, §18.2; §26.2): the list of
   * persona-file rows (the PAGE filters out system prompt files — this
   * component receives an already-filtered array and stays presentational)
   * with the inline editor, the custom-only Delete confirm (kit
   * ConfirmDialog) and the unsaved-changes guard (confirm on switching
   * rows; beforeunload on leaving). The header row still hosts the page's
   * actions snippet (the export-only PortabilityPanel, §13.1.6/§18.2).
   * Arbitrary "New file" stays DELETED (§18.2c — UI-only); the OWNER
   * DIRECTIVE 2026-12-24 adds the ONE page-driven create affordance
   * (`create`) — the /profile/account/agent/[id]/md page passes it only
   * while ABOUT.md is missing (creating the optional ABOUT.md slot is
   * the owner's ask; the page owns the PUT, the component only renders
   * the row + the in-flight pin). UI26-02 (§26.2.2): the "Preview persona
   * prompt" button and its PromptPreviewModal are DELETED — the footer
   * keeps NO interactive controls; it carries the §26.2.1
   * block-description footer only. The load-File machinery itself STAYS
   * (used by the file viewer). No fetch (TZ §I3) — all I/O arrives as
   * props from the page.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import type { Snippet } from 'svelte';
  import type { AgentFile, AgentFileMeta } from '@bleak/api-client/notext';
  import FileRow from './FileRow.svelte';
  import FileEditor from './FileEditor.svelte';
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
    /** The page-driven create affordance (the 2026-12-24 owner
     * directive): a quiet "+ label" row under the list, rendered ONLY
     * when the page passes it (the md page: ABOUT.md is missing). */
    create?: { label: string; oncreate: () => Promise<void> };
  }

  let { files, loadFile, saveFile, deleteFile, onChanged, actions, create = undefined }: Props =
    $props();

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
  const emptyLabel = $derived(translate($locale, 'nt.agents.files.empty' as MessageKey));
  // UI26-02 (§26.2.1): the block-description footer (the prompt-preview
  // button is deleted — the footer carries NO interactive controls).
  const desc = $derived(translate($locale, 'nt.agents.files.desc' as MessageKey));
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

  // --- the page-driven create row (the 2026-12-24 owner directive) ---------------
  let creating = $state(false);

  async function runCreate(): Promise<void> {
    if (create === undefined || creating) return;
    creating = true;
    try {
      await create.oncreate();
      onChanged();
    } finally {
      creating = false;
    }
  }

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

  {#if create}
    <!-- the page-driven create row (the 2026-12-24 owner directive):
         a quiet full-width "+ label" affordance under the list — the
         page passes it only while ABOUT.md is missing -->
    <button type="button" class="create-row" disabled={creating} onclick={() => void runCreate()}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      {create.label}
    </button>
  {/if}

  <!-- UI26-02 (§26.2.1): the block-description footer — the block shell's
       last child (purely additive, muted small text, NO interactive
       controls: the prompt-preview button is deleted, §26.2.2) -->
  <p class="block-desc">{desc}</p>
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
  /* the page-driven create row (the 2026-12-24 owner directive): the
     full-width quiet "+ label" surface, the MenuRow visual weight */
  .create-row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    width: 100%;
    min-height: 44px;
    padding: var(--nt-space-2) var(--nt-space-3);
    box-sizing: border-box;
    background: transparent;
    border: 1px dashed var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    text-align: left;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .create-row:hover:not(:disabled) {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .create-row:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .create-row:disabled {
    opacity: 0.6;
    cursor: default;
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
  /* UI26-02 (§26.2.1): the block-description footer — muted small text,
     the block shell's last child (no interactive controls) */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }

</style>
