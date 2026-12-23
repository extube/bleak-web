<script lang="ts">
  /**
   * FilesPromptAccordion (the owner request 2026-12-23, restyled per the
   * owner's reference-accordion-1.jpg the same day): the /record "Agent
   * files" helper — ONE collapsible dark card sitting BETWEEN the files
   * heading and the slot dropzones. Opened, it shows a copy-paste PROMPT
   * (the verbatim owner text, translated per locale — the EN value must
   * never change): the user copies it into their own AI assistant
   * (ChatGPT, Claude, …) and the assistant generates the four persona
   * files for them.
   *
   * The restyle (the owner-specified palette — the --nt-acc-* tokens in
   * tokens-notext.css, the exact reference hexes): a dark card with the
   * 1px border, a clickable header row (white medium title left, a 28px
   * rounded chevron square right that rotates 180° on toggle), a 1px
   * divider, then the muted helper line, the darker monospace prompt
   * well and a labeled copy button bottom-left. A successful copy flips
   * the button to a green check + the nt.register.files.accordion.copied
   * label for 2 s (the reference's «Скопировано!»).
   *
   * Accessibility: a REAL <button> header (aria-expanded/aria-controls +
   * the inert collapsed body — the native <details> was swapped for the
   * animated grid-rows accordion); the copied state rides a role="status"
   * announce (the §13.0 copy-feedback pattern). The clipboard path is the
   * shared hardened one (#lib/clipboard — Clipboard API with the iOS
   * execCommand fallback). Collapsed by default (`defaultOpen` prop for
   * the configurable state). The component never fetches and never
   * persists (TZ §I3).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { execCommandCopy, hasClipboardApi } from '#lib/clipboard';

  interface Props {
    /** Collapsed by default (the reference state); configurable. */
    defaultOpen?: boolean;
  }

  let { defaultOpen = false }: Props = $props();

  /** The initial-value read is intentional (the prop seeds the state once,
   * it is never live) — the closure keeps the compiler warn-free. */
  function initialState(seed: boolean): boolean {
    return seed;
  }
  let open = $state(initialState(defaultOpen));
  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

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
  const copiedLabel = $derived(
    translate($locale, 'nt.register.files.accordion.copied' as MessageKey)
  );

  function toggle(): void {
    open = !open;
  }

  /** The hardened clipboard write (Clipboard API, execCommand fallback) —
   * a success flips the 2 s green-check state; a failure stays silent. */
  async function copyPrompt(): Promise<void> {
    let ok = false;
    if (hasClipboardApi()) {
      try {
        await navigator.clipboard.writeText(prompt);
        ok = true;
      } catch {
        ok = false; // clipboard blocked — silent (the CopyButton rule)
      }
    }
    if (!ok && !execCommandCopy(prompt)) return;
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 2000);
  }
</script>

<div class="acc">
  <button
    type="button"
    class="head"
    aria-expanded={open}
    aria-controls="nt-files-prompt-body"
    onclick={toggle}
  >
    <span class="head-label">{title}</span>
    <span class="chev-btn" aria-hidden="true">
      <svg class="chev" class:open viewBox="0 0 16 16" width="14" height="14">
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
  </button>
  <div class="wrap" class:open id="nt-files-prompt-body" inert={!open}>
    <div class="wrap-inner">
      <div class="body">
        <p class="hint">{hint}</p>
        <!-- The prompt renders VERBATIM (the EN text must never change) —
             pre-wrap keeps the structure, mono face, scrollable. -->
        <pre class="prompt">{prompt}</pre>
        <div class="copy-row">
          <button type="button" class="copy" class:copied onclick={() => void copyPrompt()}>
            {#if copied}
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path
                  d="M3 8.5l3.5 3.5L13 4.5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            {:else}
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <rect
                  x="5.5"
                  y="5.5"
                  width="8"
                  height="8"
                  rx="1.5"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                />
                <path
                  d="M10.5 3.5H4A1.5 1.5 0 0 0 2.5 5v6"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                />
              </svg>
            {/if}
            <span class="copy-label" aria-live="polite">
              {#if copied}
                {copiedLabel}
              {:else}
                {copyLabel}
              {/if}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  /* The accordion card — the exact owner reference palette (the
   * --nt-acc-* tokens in tokens-notext.css). */
  .acc {
    width: 100%;
    background: var(--nt-acc-surface);
    border: 1px solid var(--nt-acc-border);
    border-radius: var(--nt-radius-card); /* 8px */
    overflow: hidden;
  }
  /* Header row: clickable full-width, 16px padding, title left + the
   * 28px chevron square right (justify-between, items-center). */
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nt-space-3);
    width: 100%;
    min-height: 60px;
    padding: var(--nt-space-4);
    background: transparent;
    border: none;
    cursor: pointer;
    text-align: left;
  }
  .head:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: -2px;
    border-radius: var(--nt-radius-card);
  }
  .head-label {
    font-family: var(--nt-font-sans);
    font-size: 14px; /* the form's .label title size */
    font-weight: 600;
    color: var(--nt-acc-title);
    line-height: 1.4;
  }
  /* The 28x28 rounded chevron square (rotates 180° on toggle). */
  .chev-btn {
    width: 28px;
    height: 28px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--nt-acc-head-btn);
    border-radius: var(--nt-radius-input); /* 6px */
    color: var(--nt-acc-title);
  }
  .chev {
    transition: transform 0.2s ease;
  }
  .chev.open {
    transform: rotate(180deg);
  }
  /* The smooth expand/collapse: the 0fr→1fr grid-rows transition; the
   * divider (1px horizontal rule) is the body's top border. */
  .wrap {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 0.25s ease;
  }
  .wrap.open {
    grid-template-rows: 1fr;
    border-top: 1px solid var(--nt-acc-border);
  }
  .wrap-inner {
    overflow: hidden;
    min-height: 0;
  }
  .body {
    display: grid;
    gap: var(--nt-space-3);
    padding: var(--nt-space-4);
  }
  .hint {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px; /* the form's .helper description size */
    color: var(--nt-acc-muted);
    line-height: 1.5;
  }
  .prompt {
    margin: 0;
    max-height: 320px;
    overflow: auto;
    padding: var(--nt-space-4);
    background: var(--nt-acc-well);
    border: 1px solid var(--nt-acc-border);
    border-radius: var(--nt-radius-input); /* 6px */
    font-family: var(--nt-font-mono);
    font-size: 13px; /* the form's .helper description size */
    line-height: 1.5;
    color: var(--nt-acc-muted);
    white-space: pre-wrap;
    word-break: break-word;
  }
  /* The labeled copy button, bottom-left: copy icon + label; a success
   * flips to the green check + the copied label for 2 s. */
  .copy-row {
    display: flex;
    align-items: center;
  }
  .copy {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-height: 36px;
    padding: 0 var(--nt-space-3);
    background: transparent;
    border: 1px solid var(--nt-acc-border);
    border-radius: var(--nt-radius-input);
    color: var(--nt-acc-title);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }
  .copy:hover {
    background: var(--nt-acc-head-btn);
  }
  .copy:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .copy.copied {
    color: var(--nt-acc-copied);
    border-color: var(--nt-acc-copied);
  }
  .copy-label {
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: reduce) {
    .chev,
    .wrap {
      transition: none;
    }
  }
</style>
