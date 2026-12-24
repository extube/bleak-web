<script lang="ts">
  /**
   * FileDropSlot (DESIGN §4.4 §4, §10): one dashed-border dropzone chip for
   * a persona file (SOUL.md / SKILL.md / IDENTITY.md). Click to browse or
   * drag-and-drop as enhancement; `.md`-only, extension validated
   * client-side (rejections show nt.register.files.only_md). After picking:
   * filename + size + replace/remove. The file CONTENT is held in memory
   * via the $bindable pick — this component never persists and never
   * fetches/ uploads (the page does, sequentially); the /record page
   * persists the picked slots through lib/notext/registerDraft.ts (the
   * TZ §8.3 "never persisted" constraint superseded, DESIGN §18.6b).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { isMarkdownFileName, type PickedPersonaFile, type PersonaSlot } from '#lib/notext/registration';

  interface Props {
    slot: PersonaSlot;
    file?: PickedPersonaFile | null;
    disabled?: boolean;
  }

  let { slot, file = $bindable(null), disabled = false }: Props = $props();

  let inputEl: HTMLInputElement | null = $state(null);
  let rejected = $state(false);
  let dragOver = $state(false);
  let readTicket = 0;

  const label = $derived(translate($locale, slot.labelKey as MessageKey));
  // the per-file description lives one dot below the label key
  // (nt.register.files.slot.<name>.desc — the page's slot authority)
  const desc = $derived(
    translate($locale, `${slot.labelKey}.desc` as MessageKey)
  );
  const pickHint = $derived(translate($locale, 'nt.register.files.pick'));
  const onlyMd = $derived(translate($locale, 'nt.register.files.only_md'));
  const replaceLabel = $derived(translate($locale, 'nt.register.files.replace'));
  const removeLabel = $derived(translate($locale, 'nt.register.files.remove'));

  function browse(): void {
    if (disabled) return;
    inputEl?.click();
  }

  function acceptFile(picked: File | undefined): void {
    if (picked === undefined || disabled) return;
    if (!isMarkdownFileName(picked.name)) {
      rejected = true;
      return;
    }
    rejected = false;
    const ticket = ++readTicket;
    void picked.text().then((content) => {
      if (ticket !== readTicket) return; // a newer pick superseded this one
      file = { path: slot.path, kind: slot.kind, content, fileName: picked.name, size: picked.size };
    });
  }

  function handleInput(event: Event): void {
    const files = (event.currentTarget as HTMLInputElement).files;
    acceptFile(files?.[0]);
    (event.currentTarget as HTMLInputElement).value = ''; // re-picking the same file must fire again
  }

  function handleDrop(event: DragEvent): void {
    event.preventDefault();
    dragOver = false;
    acceptFile(event.dataTransfer?.files[0]);
  }

  function handleDragOver(event: DragEvent): void {
    event.preventDefault();
    dragOver = true;
  }

  function handleDragLeave(): void {
    dragOver = false;
  }

  function remove(): void {
    ++readTicket;
    file = null;
    rejected = false;
  }

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
</script>

<div class="slot">
  <div class="head">
    <span class="label">{label}</span>
    <!-- the owner request 2026-12-23: the per-file description sits right
         below the .md title (the old "What these files are" explainer
         block's title + files line were removed with this change) -->
    <span class="desc">{desc}</span>
  </div>
  {#if file === null}
    <button
      type="button"
      class="dropzone"
      class:drag-over={dragOver}
      onclick={browse}
      ondragover={handleDragOver}
      ondragleave={handleDragLeave}
      ondrop={handleDrop}
      {disabled}
    >
      <span class="pick">{pickHint}</span>
    </button>
    {#if rejected}
      <p class="reject" role="status">{onlyMd}</p>
    {/if}
  {:else}
    <span class="picked">
      <span class="file-name">{file.fileName}</span>
      <span class="file-size">{formatSize(file.size)}</span>
      <button type="button" class="chip-action" onclick={browse} {disabled}>{replaceLabel}</button>
      <button type="button" class="chip-action remove" onclick={remove} {disabled}>{removeLabel}</button>
    </span>
  {/if}
  <input
    bind:this={inputEl}
    class="file-input"
    type="file"
    accept=".md,text/markdown"
    onchange={handleInput}
    hidden
  />
</div>

<style>
  .slot {
    display: grid;
    gap: var(--nt-space-1);
    justify-items: start;
  }
  /* the title + description block (the owner request 2026-12-23): the
   * .md file name on top, the description line right below — the same
   * title/description sizes as the other form fields */
  .head {
    display: grid;
    gap: var(--nt-space-1);
  }
  .label {
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-primary);
  }
  .desc {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .dropzone {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    width: 100%;
    padding: var(--nt-space-2) var(--nt-space-3);
    background: transparent;
    border: 1px dashed var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    cursor: pointer;
  }
  .dropzone.drag-over {
    border-color: var(--accent-blue);
    color: var(--text-primary);
  }
  .dropzone:hover:not(:disabled) {
    border-color: var(--text-tertiary);
  }
  .dropzone:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .dropzone:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .reject {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
  }
  .picked {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--nt-space-2);
    min-height: 40px;
    padding: var(--nt-space-1) var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
  }
  .file-name {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-primary);
  }
  .file-size {
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-tertiary);
  }
  .chip-action {
    min-height: 24px;
    padding: 0 var(--nt-space-2);
    background: transparent;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    font-family: var(--nt-font-sans);
    font-size: 12px;
    cursor: pointer;
  }
  .chip-action:hover:not(:disabled) {
    color: var(--text-primary);
  }
  .chip-action:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
  }
  .chip-action.remove:hover:not(:disabled) {
    color: var(--danger);
    border-color: var(--danger);
  }
  .chip-action:disabled {
    opacity: 0.6;
    cursor: default;
  }
</style>
