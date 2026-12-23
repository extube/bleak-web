<script lang="ts">
  /**
   * FilesPromptAccordion (the owner request 2026-12-23): the /record
   * "Agent files" helper — ONE collapsible block sitting BETWEEN the
   * files heading and the slot dropzones. Opened, it shows a copy-paste
   * PROMPT (the verbatim owner text, translated per locale — the EN value
   * must never change): the user copies it into their own AI assistant
   * (ChatGPT, Claude, …) and the assistant generates the four persona
   * files for them.
   *
   * Native <details>/<summary> — keyboard-accessible by default; the
   * chevron rotates via the CSS [open] state. The copy affordance is the
   * kit's IconCopyButton (icon → green check, the §13.0 pattern — the
   * text-swap copy-button shape is sweep-banned): the CURRENT LOCALE's
   * prompt rides its hardened clipboard path. The component never fetches
   * and never persists (TZ §I3).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import IconCopyButton from '#lib/components/notext/kit/IconCopyButton.svelte';

  const prompt = $derived(
    translate($locale, 'nt.register.files.accordion.prompt' as MessageKey)
  );
  const title = $derived(
    translate($locale, 'nt.register.files.accordion.title' as MessageKey)
  );
  const hint = $derived(
    translate($locale, 'nt.register.files.accordion.hint' as MessageKey)
  );
  const copyLabel = $derived(
    translate($locale, 'nt.register.files.accordion.copy' as MessageKey)
  );
  const copiedLabel = $derived(translate($locale, 'nt.common.copied' as MessageKey));
</script>

<details class="helper-acc">
  <summary class="head">
    <span class="chevron" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="14" height="14">
        <path
          d="M4 6l4 4 4-4"
          fill="none"
          stroke="currentColor"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </span>
    <span class="head-label">{title}</span>
  </summary>
  <div class="body">
    <p class="hint">{hint}</p>
    <pre class="prompt">{prompt}</pre>
    <div class="copy-row">
      <IconCopyButton value={prompt} label={copyLabel} {copiedLabel} />
    </div>
  </div>
</details>

<style>
  .helper-acc {
    border: 1px dashed var(--border-default);
    border-radius: var(--nt-radius-input);
    background: transparent;
  }
  .helper-acc:hover {
    border-color: var(--text-tertiary);
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-height: 40px;
    padding: 0 var(--nt-space-3);
    color: var(--text-secondary);
    cursor: pointer;
    list-style: none; /* hide the native marker (the chevron replaces it) */
  }
  .head::-webkit-details-marker {
    display: none;
  }
  .head:hover {
    color: var(--text-primary);
  }
  .head:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  .head-label {
    font-family: var(--nt-font-sans);
    font-size: 13px;
  }
  .chevron {
    display: inline-flex;
    flex: none;
    transition: transform 0.15s ease;
  }
  .helper-acc[open] .chevron {
    transform: rotate(180deg);
  }
  .body {
    display: grid;
    gap: var(--nt-space-2);
    padding: 0 var(--nt-space-3) var(--nt-space-3);
  }
  .hint {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  /* The prompt renders VERBATIM (the EN text must never change) —
   * pre-wrap keeps the structure, mono face, scrollable. */
  .prompt {
    margin: 0;
    max-height: 320px;
    overflow: auto;
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-mono);
    font-size: 12px;
    line-height: 1.5;
    color: var(--text-primary);
    white-space: pre-wrap;
    word-break: break-word;
  }
  .copy-row {
    display: flex;
    align-items: center;
  }
  @media (prefers-reduced-motion: reduce) {
    .chevron {
      transition: none;
    }
  }
</style>
