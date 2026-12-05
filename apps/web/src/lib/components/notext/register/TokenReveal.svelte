<script lang="ts">
  /**
   * TokenReveal (DESIGN §4.4 reveal screen, §10, §13.5) — the SHARED
   * copy-once token reveal, page-agnostic (registration §8.3, bundle
   * import §8.4, renew §8.5): full-width --bg-overlay card; the red
   * warning line (emoji, no parenthetical — §13.5.3); the token field is
   * a CLICK-TO-COPY button wrapping the selectable monospace text
   * (overflow-wrap: anywhere) firing the same copy-once machine as the
   * green Copy button; once copied a green checkmark appears in the
   * field's bottom-right corner and PERSISTS through the masked state
   * (the field flips to a2h_•••••••••• + aria-hidden; the check sits
   * beside it). Green "Copy" → clipboard → "Copied" ~1.2 s → masked +
   * inert field, button disabled with the "copied once" label; the
   * "Already saved to this browser" note. Exactly two CTAs: Copy (green)
   * and "Go to chat" (blue — the screen's forward action; the settings
   * CTA is REMOVED, §13.5.4). Hrefs are props — the caller resolves its
   * routes. The machine (#lib/notext/reveal) holds the token in MEMORY
   * only — a refresh mid-reveal never re-shows it. The copy button is
   * the first focus target on the view swap; the reveal announces once
   * via role="status".
   */
  import { onDestroy } from 'svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { MASKED_TOKEN_TEXT, TokenRevealMachine } from '#lib/notext/reveal';

  interface Props {
    /** The once-only token (the caller received it from the API and has
     * already auto-saved it via the owning module — BEFORE any copy). */
    token: string;
    /** "Go to chat" CTA target (e.g. resolve('/harness')). */
    dialogHref: string;
  }

  let { token, dialogHref }: Props = $props();

  /* The token is a once-only value captured at mount — intentionally not
   * reactive (the reveal never re-shows a new token; a fresh caller mounts
   * a fresh machine). */
  // svelte-ignore state_referenced_locally
  const machine = new TokenRevealMachine(
    {
      copyText: (text) => navigator.clipboard.writeText(text),
      schedule: (fn, ms) => {
        const id = setTimeout(fn, ms);
        return () => clearTimeout(id);
      }
    },
    token
  );
  const st = machine.state;

  /** The copied-once flag: once the clipboard write has succeeded the
   * green checkmark appears and PERSISTS (even after the mask, §13.5.1). */
  let copiedOnce = $state(false);

  const stopCopiedOnce = machine.state.subscribe((s) => {
    if (s.kind === 'copied-flash') copiedOnce = true;
  });

  let copyBtn: HTMLButtonElement | null = $state(null);

  // The view swap moves focus to the copy button (DESIGN §4.4 a11y).
  $effect(() => {
    copyBtn?.focus();
  });
  // Unmount: drop the token from memory (copy-once is strict — the token
  // never outlives the view).
  onDestroy(() => {
    stopCopiedOnce();
    machine.destroy();
  });

  const title = $derived(translate($locale, 'nt.reveal.title' as MessageKey));
  const warnLine = $derived(translate($locale, 'nt.reveal.warn' as MessageKey));
  const savedNote = $derived(translate($locale, 'nt.reveal.saved_note' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.reveal.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.reveal.copied' as MessageKey));
  const copiedOnceLabel = $derived(translate($locale, 'nt.reveal.copied_once' as MessageKey));
  const dialogLabel = $derived(translate($locale, 'nt.reveal.cta.dialog' as MessageKey));
  const ariaText = $derived(translate($locale, 'nt.reveal.aria' as MessageKey));
</script>

<section class="reveal" aria-labelledby="nt-reveal-title">
  <!-- The once-per-view announcement to AT (Concept §4) -->
  <p class="sr-only" role="status">{ariaText}</p>
  <h2 class="title" id="nt-reveal-title">{title}</h2>
  <p class="warn">{warnLine}</p>

  <div class="token-box">
    {#if $st.kind === 'masked'}
      <!-- The token is gone: masked placeholder (the field is inert — the
           click-to-copy dies with the reveal), outside the a11y tree -->
      <span class="token-field masked" aria-hidden="true">
        <span class="token">{MASKED_TOKEN_TEXT}</span>
        {#if copiedOnce}
          <svg class="check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M3 8.5l3.5 3.5L13 4.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        {/if}
      </span>
    {:else}
      <!-- Click-to-copy: the field is a real button (Enter/Space activate,
           §13.5.2) firing the same copy-once machine as the Copy button -->
      <button type="button" class="token-field" aria-label={copyLabel} onclick={() => void machine.copy()}>
        <span class="token">{machine.tokenValue()}</span>
        {#if copiedOnce}
          <svg class="check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M3 8.5l3.5 3.5L13 4.5"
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
    <p class="saved-note">{savedNote}</p>
  </div>

  {#if $st.kind === 'masked'}
    <button type="button" class="copy copied-once" disabled>{copiedOnceLabel}</button>
  {:else if $st.kind === 'copied-flash'}
    <button type="button" class="copy copied" bind:this={copyBtn}>
      <span aria-hidden="true">✓</span>
      {copiedLabel}
    </button>
  {:else}
    <button type="button" class="copy" bind:this={copyBtn} onclick={() => void machine.copy()}>
      {copyLabel}
    </button>
  {/if}

  <div class="ctas">
    <!-- the CTA href is pre-resolved by the caller (the component is
         page-agnostic — resolve() lives with the calling page) -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="cta primary" href={dialogHref}>{dialogLabel}</a>
  </div>
</section>

<style>
  .reveal {
    width: 100%;
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
  }
  .title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 18px;
    font-weight: 600;
    color: var(--warning);
  }
  /* §13.5.3: the warning line is RED (--danger), 14px, on --bg-overlay */
  .warn {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--danger);
    line-height: 1.6;
  }
  .token-box {
    display: grid;
    gap: var(--nt-space-2);
  }
  /* the token field: a click-to-copy target wrapping the monospace text;
     the checkmark sits in the bottom-right corner (§13.5.1–13.5.2) */
  .token-field {
    position: relative;
    display: block;
    width: 100%;
    padding: var(--nt-space-3) var(--nt-space-3) 40px;
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    text-align: left;
    cursor: pointer;
  }
  button.token-field:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  span.token-field.masked {
    pointer-events: none;
  }
  .token {
    display: block;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
    user-select: text;
  }
  .token-field.masked .token {
    color: var(--text-tertiary);
  }
  .check {
    position: absolute;
    right: var(--nt-space-2);
    bottom: var(--nt-space-2);
    color: var(--success-text);
  }
  .saved-note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .copy {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-2);
    min-height: var(--nt-control-h);
    background: var(--accent-green);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    padding: var(--nt-space-2) var(--nt-space-5);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .copy:hover:not(:disabled) {
    background: var(--accent-green-hover);
  }
  .copy:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .copy.copied-once {
    background: transparent;
    border: 1px solid var(--warning);
    color: var(--warning);
    font-weight: 500;
    cursor: default;
  }
  .ctas {
    display: flex;
    flex-wrap: wrap;
    gap: var(--nt-space-3);
  }
  .cta {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: var(--nt-control-h);
    padding: var(--nt-space-2) var(--nt-space-5);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
  }
  /* §13.5.4: "Go to chat" takes the BLUE filled style — the screen's
     forward action (the ghost settings CTA is gone) */
  .cta.primary {
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
  }
  .cta.primary:hover {
    filter: brightness(1.1);
  }
  .cta:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .sr-only {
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
