<script lang="ts">
  /**
   * FileRow (DESIGN §4.5 §3): one collapsed persona-file row — path
   * (monospace), kind chip, updated date. A disclosure button
   * (aria-expanded); no fetch (TZ §I3) — the parent loads the content.
   */
  import type { AgentFileMeta } from '@bleak/api-client/notext';

  interface Props {
    meta: AgentFileMeta;
    expanded: boolean;
    ontoggle: () => void;
  }

  let { meta, expanded, ontoggle }: Props = $props();

  /** iso → the date part (deterministic, i18n-free). */
  function dateLabel(iso: string | undefined): string {
    return typeof iso === 'string' && iso.length >= 10 ? iso.slice(0, 10) : '';
  }
</script>

<button
  type="button"
  class="row"
  aria-expanded={expanded}
  aria-controls={`nt-file-editor-${meta.path}`}
  onclick={ontoggle}
>
  <!-- the doc glyph (the owner directive 2026-12-24: every settings
       item carries an icon — the file rows included) -->
  <svg class="glyph" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M4 1.5h5.5L13 5v9.5H4z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
    <path d="M9.5 1.5V5H13" fill="none" stroke="currentColor" stroke-width="1.1" />
  </svg>
  <span class="path">{meta.path}</span>
  <span class="kind">{meta.kind}</span>
  {#if dateLabel(meta.updated_at) !== ''}
    <span class="updated">{dateLabel(meta.updated_at)}</span>
  {/if}
</button>

<style>
  .row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    width: 100%;
    min-height: var(--nt-control-h);
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    cursor: pointer;
    text-align: left;
  }
  .row:hover {
    border-color: var(--border-default);
  }
  .row:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .glyph {
    flex: none;
    color: var(--text-secondary);
  }
  .path {
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
  }
  .kind {
    margin-left: auto;
    flex: none;
    padding: var(--nt-space-1) var(--nt-space-2);
    background: var(--bg-surface);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-mono);
    font-size: 12px;
    color: var(--text-secondary);
  }
  .updated {
    flex: none;
    font-size: 13px;
    color: var(--text-secondary);
  }
</style>
