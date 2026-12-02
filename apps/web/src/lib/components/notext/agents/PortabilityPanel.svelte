<script lang="ts">
  /**
   * PortabilityPanel (DESIGN §4.5 §5): A2A JSON export / import.
   * Export: the page assembles the bundle from fresh GETs (the page owns
   * the token + degradation) → the panel downloads {slug}-a2a-bundle.json
   * via a Blob. Import: a .json file input, client-checked ≤ 2 MB,
   * validated against the PINNED schema (lib/notext/bundle), BLOCKED with
   * the clear message when the user already owns an agent (no API call),
   * then the page's runImport runs the pinned sequence and hands the
   * once-only token to the standard reveal (the page swaps the view).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import {
    bundleFileName,
    isWithinBundleLimit,
    parseBundle,
    type A2aBundle,
    type BundleImportResult
  } from '#lib/notext/bundle';
  import { mapRegisterError } from '#lib/notext/registration';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  interface Props {
    /** Assembles the bundle from fresh GETs (page-wired; throws). */
    onexport: () => Promise<A2aBundle>;
    /** The pinned import sequence (page-wired; may redirect on a 401). */
    runImport: (bundle: A2aBundle) => Promise<BundleImportResult>;
    /** True when the session user already owns an agent. */
    owned: boolean;
    /** False in the no-agent state: import-only (export needs an agent). */
    exportable?: boolean;
    /** The import created the agent → the page swaps to the reveal. */
    onimported: (token: string, failedPaths: string[]) => void;
  }

  let { onexport, runImport, owned, exportable = true, onimported }: Props = $props();

  // --- i18n ------------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.agents.portability.title' as MessageKey));
  const exportLabel = $derived(translate($locale, 'nt.agents.portability.export' as MessageKey));
  const exportError = $derived(
    translate($locale, 'nt.agents.portability.export_error' as MessageKey)
  );
  const importLabel = $derived(translate($locale, 'nt.agents.portability.import' as MessageKey));
  const blocked = $derived(translate($locale, 'nt.agents.portability.blocked' as MessageKey));

  // --- export -----------------------------------------------------------------
  let exporting = $state(false);
  let exportFailure: { message: string; code: string } | null = $state(null);

  async function exportBundle(): Promise<void> {
    exporting = true;
    exportFailure = null;
    try {
      const bundle = await onexport();
      download(bundle);
    } catch (error) {
      exportFailure = {
        message: exportError,
        code: apiCode(error) ?? ''
      };
    }
    exporting = false;
  }

  /** The Blob download ({slug}-a2a-bundle.json, application/json). */
  function download(bundle: A2aBundle): void {
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = bundleFileName(bundle.agent.slug);
    anchor.click();
    URL.revokeObjectURL(url);
  }

  // --- import ------------------------------------------------------------------
  let importing = $state(false);
  let importMessage: { kind: 'info' | 'error'; text: string; code: string } | null = $state(null);

  function rejectText(reject: string): string {
    const key = `nt.agents.portability.import.${reject}` as MessageKey;
    return translate($locale, key);
  }

  async function handleFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // the same file can be picked again
    if (file === undefined) return;
    importMessage = null;
    // the client-side size check (TZ §8.4 constraint)
    if (!isWithinBundleLimit(file.size)) {
      importMessage = {
        kind: 'error',
        text: translate($locale, 'nt.agents.portability.import.too_big' as MessageKey),
        code: ''
      };
      return;
    }
    const parsed = parseBundle(await file.text());
    if (!parsed.ok) {
      importMessage = {
        kind: 'error',
        text: rejectText(parsed.reject),
        code: ''
      };
      return;
    }
    // BLOCKED when the user already owns an agent — no API call.
    if (owned) {
      importMessage = { kind: 'error', text: blocked, code: '' };
      return;
    }
    importing = true;
    try {
      const result = await runImport(parsed.bundle);
      applyResult(result);
    } finally {
      importing = false;
    }
  }

  function applyResult(result: BundleImportResult): void {
    if (result.kind === 'imported') {
      const failed = [...result.failedFiles, ...result.failedProfiles];
      onimported(result.token, failed);
      return;
    }
    if (result.kind === 'blocked-owned') {
      importMessage = { kind: 'error', text: blocked, code: '' };
      return;
    }
    if (result.kind === 'http') {
      // Registration 409s map as §8.3 (the mapped-code table reused).
      const mapped = mapRegisterError({ kind: 'http', error: result.error } as never);
      importMessage = {
        kind: 'error',
        text: translate($locale, mapped.key as MessageKey, mapped.params),
        code: result.error.code
      };
      return;
    }
    importMessage = {
      kind: 'error',
      text: translate($locale, 'nt.common.error.generic' as MessageKey),
      code: ''
    };
  }

  function apiCode(error: unknown): string | null {
    if (
      error instanceof Error &&
      error.name === 'NotextApiError' &&
      typeof (error as unknown as { code?: unknown }).code === 'string'
    ) {
      return (error as unknown as { code: string }).code;
    }
    return null;
  }
</script>

<section class="portability" aria-labelledby="nt-agents-portability-title">
  <h2 class="panel-title" id="nt-agents-portability-title">{title}</h2>

  <div class="actions">
    {#if exportable}
      <button type="button" class="primary" onclick={() => void exportBundle()} disabled={exporting}>
        {exportLabel}
      </button>
    {/if}
    <label class="import-label">
      <input
        class="visually-hidden"
        type="file"
        accept=".json,application/json"
        onchange={handleFile}
        disabled={importing}
      />
      <span class="primary import-button" class:busy={importing}>{importLabel}</span>
    </label>
  </div>

  {#if exportFailure !== null}
    <ErrorCard message={exportFailure.message} code={exportFailure.code} />
  {/if}

  {#if importMessage !== null}
    <ErrorCard message={importMessage.text} code={importMessage.code} />
  {/if}
</section>

<style>
  .portability {
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .actions {
    display: flex;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .primary {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .primary:hover:not(:disabled) {
    filter: brightness(1.1);
  }
  .primary:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .primary:focus-visible,
  .import-button:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .import-label {
    display: inline-flex;
    cursor: pointer;
  }
  .import-button.busy {
    opacity: 0.6;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
</style>
