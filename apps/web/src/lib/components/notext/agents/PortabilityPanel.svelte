<script lang="ts">
  /**
   * PortabilityPanel (DESIGN §4.5 §5, §13.1.6, §18.2): A2A bundle EXPORT
   * only — one compact icon button in the persona panel's header row
   * (§13.0 icon-button rule: 28px ghost, native-title tooltip +
   * aria-label, real <button>, §7 focus ring); the blue text buttons and
   * the standalone panel are gone. The owner pinned the export glyph as
   * the arrow-UP-out-of-tray icon (the previous iterations' export/import
   * icons were swapped; THIS one is correct — §17.2.2); the import side is
   * deleted outright (§18.2a — bundle import has NO UI entry, the §14.1
   * ratified consequence, extended to the with-agent state). A 16px
   * spinner replaces the icon while the export runs and the button
   * disables during it.
   *
   * Export: the page assembles the bundle from fresh GETs (the page owns
   * the token + degradation) → the panel downloads {slug}-a2a-bundle.json
   * via a Blob. The inline export-error message renders inside the
   * persona panel, under the icon row (role="alert" via ErrorCard). The
   * bundle import machinery (parseBundle / importBundle) lives on as
   * tested pure library code in lib/notext/bundle — zero UI importers
   * (sweep-pinned, §18.2).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { bundleFileName, type A2aBundle } from '#lib/notext/bundle';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  interface Props {
    /** Assembles the bundle from fresh GETs (page-wired; throws). */
    onexport: () => Promise<A2aBundle>;
  }

  let { onexport }: Props = $props();

  // --- i18n ------------------------------------------------------------------
  const exportLabel = $derived(translate($locale, 'nt.agents.portability.export' as MessageKey));
  const exportError = $derived(
    translate($locale, 'nt.agents.portability.export_error' as MessageKey)
  );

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
    <!-- §18.2b: the owner pinned THIS arrow-up-out-of-tray glyph for
         Export — the previous iterations' export/import icons were
         swapped; the import tray glyph died with the import button. -->
    <button
      type="button"
      class="icon-btn"
      title={exportLabel}
      aria-label={exportLabel}
      onclick={() => void exportBundle()}
      disabled={exporting}
    >
      {#if exporting}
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
  </div>

  {#if exportFailure !== null}
    <div class="messages">
      <ErrorCard message={exportFailure.message} code={exportFailure.code} />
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
</style>
