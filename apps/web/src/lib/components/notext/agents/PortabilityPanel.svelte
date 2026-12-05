<script lang="ts">
  /**
   * PortabilityPanel (DESIGN §4.5 §5, §13.1.6): A2A JSON export / import —
   * shrunk into the persona panel's header row as two compact icon
   * buttons (§13.0 icon-button rule: 28px ghost, native-title tooltip +
   * aria-label, real <button>, §7 focus ring); the blue text buttons and
   * the standalone panel are gone. Export = download-tray icon, import =
   * upload-tray icon (16px inline SVG, the sidebar icon set's style); a
   * 16px spinner replaces the icon while its operation runs and BOTH
   * buttons disable during either operation.
   *
   * Export: the page assembles the bundle from fresh GETs (the page owns
   * the token + degradation) → the panel downloads {slug}-a2a-bundle.json
   * via a Blob. Import: a real button opens the hidden .json file input,
   * client-checked ≤ 2 MB, validated against the PINNED schema
   * (lib/notext/bundle), BLOCKED with the clear message when the user
   * already owns an agent (no API call), then the page's runImport runs
   * the pinned sequence and hands the once-only token to the standard
   * reveal (the page swaps the view). The inline messages (blocked,
   * invalid, export error) render inside the persona panel, under the
   * icon row (role="alert" via ErrorCard — all keys unchanged).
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
  let fileInput: HTMLInputElement | null = $state(null);

  /** §13.1.6: both icon buttons disable while either operation runs. */
  const busy = $derived(exporting || importing);

  /** The real button opens the hidden file input (§13.0: Enter/Space). */
  function pickFile(): void {
    fileInput?.click();
  }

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

<div class="portability">
  <div class="icons">
    {#if exportable}
      <button
        type="button"
        class="icon-btn"
        title={exportLabel}
        aria-label={exportLabel}
        onclick={() => void exportBundle()}
        disabled={busy}
      >
        {#if exporting}
          <span class="spinner" aria-hidden="true"></span>
        {:else}
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M8 2v7M5 6.5l3 3 3-3M2.5 10.5v3h11v-3"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        {/if}
      </button>
    {/if}
    <button
      type="button"
      class="icon-btn"
      title={importLabel}
      aria-label={importLabel}
      onclick={pickFile}
      disabled={busy}
    >
      {#if importing}
        <span class="spinner" aria-hidden="true"></span>
      {:else}
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path
            d="M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3"
            fill="none"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      {/if}
    </button>
    <!-- the hidden .json input — the button above opens it -->
    <input
      class="visually-hidden"
      type="file"
      accept=".json,application/json"
      tabindex="-1"
      aria-hidden="true"
      bind:this={fileInput}
      onchange={handleFile}
      disabled={importing}
    />
  </div>

  {#if exportFailure !== null}
    <div class="messages">
      <ErrorCard message={exportFailure.message} code={exportFailure.code} />
    </div>
  {/if}

  {#if importMessage !== null}
    <div class="messages">
      <ErrorCard message={importMessage.text} code={importMessage.code} />
    </div>
  {/if}
</div>

<style>
  .portability {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--nt-space-2);
  }
  .icons {
    display: flex;
    align-items: center;
    gap: var(--nt-space-1);
  }
  .icon-btn {
    width: 28px;
    height: 28px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .icon-btn:hover:not(:disabled) {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .icon-btn:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .icon-btn:disabled {
    opacity: 0.6;
    cursor: default;
  }
  /* §13.1.6: the 16px in-flight spinner replaces the icon */
  .spinner {
    width: 16px;
    height: 16px;
    border: 2px solid color-mix(in srgb, var(--text-secondary) 40%, transparent);
    border-top-color: var(--text-secondary);
    border-radius: 50%;
    animation: nt-portability-spin 0.8s linear infinite;
  }
  @keyframes nt-portability-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* §7 reduced motion: the spinner stills — the disabled state carries the wait */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
  .messages {
    width: 100%;
    max-width: 340px;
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
