<script lang="ts">
  /**
   * TokenReveal (DESIGN §4.4 reveal screen, §10, §14.3) — the SHARED
   * token reveal, page-agnostic (registration §8.3, bundle import §8.4,
   * renew §8.5): full-width --bg-overlay card; the red warning line
   * (emoji, no parenthetical — §13.5.3); the token field is an INLINE
   * ROW (§14.3: the monospace text — the flexible item — plus a 16px
   * icon at the row's right end, vertically centered) at the FULL
   * width of the form column — the same width as every other element
   * in the card (the pass-2 width cap is REVERTED, §17.3). The whole
   * field is a
   * CLICK-TO-COPY button (§13.5.2 kept: aria-label, Enter/Space, §7
   * focus ring) firing the same machine as the green Copy button; the
   * icon is a copy glyph at rest (the click-to-copy affordance) that
   * swaps to the green checkmark on the first successful copy and stays
   * for as long as the form is open. NO in-view masking (§14.3 owner
   * override): after a copy the token stays fully visible and
   * selectable, the Copy button reads "Copied" (green check) and STAYS
   * ENABLED — re-copy allowed; the token becomes unviewable ONLY by
   * leaving the form (the machine's destroy() on unmount — the token is
   * memory-only). The "Already saved to this browser" note. Exactly two
   * CTAs on ONE flex row (§17.3: Copy (green) and "Go to chat" (blue —
   * the screen's forward action; the settings CTA is REMOVED, §13.5.4);
   * natural widths ≥480px, an equal-width stack <480px). Hrefs are
   * props — the caller resolves its routes. The machine
   * (#lib/notext/reveal)
   * holds the token in MEMORY only — a refresh mid-reveal never
   * re-shows it. The copy button is the first focus target on the view
   * swap; the reveal announces once via role="status".
   */
  import { onDestroy } from 'svelte';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { TokenRevealMachine } from '#lib/notext/reveal';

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

  /** The copied flag: after the first SUCCESSFUL clipboard write the
   * field icon swaps to the green checkmark and PERSISTS while the form
   * is open (§14.3); a clipboard failure leaves the copy glyph. */
  const copied = $derived($st.kind !== 'revealed');

  let copyBtn: HTMLButtonElement | null = $state(null);

  // The view swap moves focus to the copy button (DESIGN §4.4 a11y).
  $effect(() => {
    copyBtn?.focus();
  });
  // Unmount (leaving the form): drop the token from memory — the token
  // never outlives the view (memory-only, §14.3).
  onDestroy(() => {
    machine.destroy();
  });

  const title = $derived(translate($locale, 'nt.reveal.title' as MessageKey));
  const warnLine = $derived(translate($locale, 'nt.reveal.warn' as MessageKey));
  const savedNote = $derived(translate($locale, 'nt.reveal.saved_note' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.reveal.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.reveal.copied' as MessageKey));
  const dialogLabel = $derived(translate($locale, 'nt.reveal.cta.dialog' as MessageKey));
  const ariaText = $derived(translate($locale, 'nt.reveal.aria' as MessageKey));
  // UI26-02 (§26.3.4): the caption below the reveal.
  const caption = $derived(translate($locale, 'nt.reveal.caption' as MessageKey));
</script>

<section class="reveal" aria-labelledby="nt-reveal-title">
  <!-- The once-per-view announcement to AT (Concept §4) -->
  <p class="sr-only" role="status">{ariaText}</p>
  <h2 class="title" id="nt-reveal-title">{title}</h2>
  <p class="warn">{warnLine}</p>

  <div class="token-box">
    <!-- Click-to-copy: the field is a real button (Enter/Space activate,
         §13.5.2) firing the same machine as the Copy button; the inline
         row puts the icon on the SAME LINE as the token (§14.3) -->
    <button type="button" class="token-field" aria-label={copyLabel} onclick={() => void machine.copy()}>
      <span class="token">{machine.tokenValue()}</span>
      {#if copied}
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
      {:else}
        <!-- the §13.0-style copy glyph: the click-to-copy affordance -->
        <svg class="copy-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
          <path
            d="M10.5 3.5H4A1.5 1.5 0 0 0 2.5 5v6"
            fill="none"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      {/if}
    </button>
    <p class="saved-note">{savedNote}</p>
  </div>

  <!-- §17.3: both CTAs share ONE flex row (the green Copy button is no
       longer a direct grid child of .reveal; the old .ctas wrapper is
       replaced) — "Copy" first in DOM order, so it sits on top in the
       narrow-screen stack -->
  <div class="actions">
    {#if $st.kind === 'revealed'}
      <button type="button" class="copy" bind:this={copyBtn} onclick={() => void machine.copy()}>
        {copyLabel}
      </button>
    {:else}
      <!-- §14.3: the green button reads "Copied" and STAYS ENABLED — a
           second click re-copies the same value (harmless: memory-only) -->
      <button type="button" class="copy" bind:this={copyBtn} onclick={() => void machine.copy()}>
        <span aria-hidden="true">✓</span>
        {copiedLabel}
      </button>
    {/if}

    <!-- the CTA href is pre-resolved by the caller (the component is
         page-agnostic — resolve() lives with the calling page) -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="cta primary" href={dialogHref}>{dialogLabel}</a>
  </div>

  <!-- UI26-02 (§26.3.4): the caption below the reveal — muted small text,
       the reveal card's last child (purely additive) -->
  <p class="caption">{caption}</p>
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
    justify-items: start;
  }
  /* §14.3 + §17.3: the token field is an INLINE ROW — the monospace
     token text (the flexible item) and the 16px icon at the row's right
     end, vertically centered (the same visual line as the token, never
     a bottom corner); the field is FULL WIDTH — the same width of the
     form column as every other element in the reveal card (the pass-2
     width cap is REVERTED, §17.3). The whole field is the
     click-to-copy button. */
  .token-field {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    width: 100%;
    padding: var(--nt-space-3);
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
  .token {
    display: block;
    flex: 1 1 auto;
    min-width: 0;
    font-family: var(--nt-font-mono);
    font-size: 12.5px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
    user-select: text;
  }
  /* the 16px row-end icon: the copy glyph at rest, the green checkmark
     after the first successful copy (--success-text) — it stays for as
     long as the form is open */
  .copy-icon,
  .check {
    flex: 0 0 auto;
  }
  .check {
    color: var(--success-text);
  }
  .copy-icon {
    color: var(--text-secondary);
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
  .copy:hover {
    background: var(--accent-green-hover);
  }
  .copy:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* §17.3: both CTAs on ONE flex row — natural content widths ≥480px
     (each button sizes to its label, left-aligned); <480px the row
     stacks one under the other ("Copy" on top, DOM order) and BOTH
     buttons take width: 100% — EQUAL widths */
  .actions {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
  }
  @media (max-width: 479px) {
    .actions {
      flex-direction: column;
      align-items: stretch;
    }
    .actions > * {
      width: 100%;
    }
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
  /* UI26-02 (§26.3.4): the caption below the reveal — muted small text,
     the reveal card's last child */
  .caption {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
</style>
