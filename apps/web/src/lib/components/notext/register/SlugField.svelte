<script lang="ts">
  /**
   * SlugField (DESIGN §4.4 §1, §10): the "Agent name" input — monospace,
   * lowercase-forced, the API slug rule rendered as human helper text, plus
   * the LIVE uniqueness check: a 400 ms debounce after a shape-valid value
   * → the injected availability lookup → inline checking/available/taken
   * states in an `aria-live="polite"` region. The check is advisory — it
   * NEVER blocks anything (the server is the authority at submit time).
   * The transport is injected (a component never fetches — TZ §I3).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { SlugCheckMachine, isSlugShapeValid } from '#lib/notext/registration';

  interface Props {
    /** The slug value (two-way bound; the input forces lowercase). */
    value?: string;
    /** The live-uniqueness lookup (GET slug-available → boolean). Omitting
     * it disables the live check (the field still validates the shape). */
    checkAvailability?: (slug: string) => Promise<boolean>;
    disabled?: boolean;
  }

  let { value = $bindable(''), checkAvailability, disabled = false }: Props = $props();

  const machine = new SlugCheckMachine({
    check: (slug) => checkAvailability?.(slug) ?? Promise.resolve(false),
    schedule: (fn, ms) => {
      const id = setTimeout(fn, ms);
      return () => clearTimeout(id);
    }
  });
  const checkState = machine.state;

  // Each shape-valid keystroke (re)arms the debounced check; shape-invalid
  // values fall back to idle. Without an injected check the machine stays
  // untouched (no states render).
  $effect(() => {
    if (typeof checkAvailability === 'function') machine.input(value);
  });
  // Unmount: cancel the pending debounce (no stray checks).
  $effect(() => () => machine.destroy());

  const labelText = $derived(translate($locale, 'nt.register.slug.label'));
  // the helper's static sentence; the DOMAIN is composed separately —
  // it renders accent-blue and follows the input live (2026-12-10 owner
  // request). An empty input shows the 'ваш'/'your' placeholder domain.
  const helperText = $derived(translate($locale, 'nt.register.slug.helper'));
  const domainText = $derived.by(() => {
    const slug = value !== '' ? value : translate($locale, 'nt.register.slug.domain.empty');
    return translate($locale, 'nt.register.slug.domain', { slug });
  });
  // the §13.4.3 bio-counter pattern at the field's bottom-right corner
  const SLUG_MAX_CHARS = 24;
  const counterText = $derived(
    translate($locale, 'nt.register.slug.counter' as MessageKey, { n: String(value.length) })
  );
  const counterState = $derived(
    value.length >= SLUG_MAX_CHARS
      ? 'danger'
      : SLUG_MAX_CHARS - value.length <= 4
        ? 'warn'
        : value === ''
          ? 'empty'
          : 'normal'
  );
  const shapeInvalid = $derived(value !== '' && !isSlugShapeValid(value));
  const shapeError = $derived(translate($locale, 'nt.errors.invalid_slug' as MessageKey));
  const checkingLabel = $derived(translate($locale, 'nt.register.slug.checking'));
  const availableText = $derived(
    translate($locale, 'nt.register.slug.available', { slug: value })
  );
  const takenText = $derived(translate($locale, 'nt.register.slug.taken', { slug: value }));

  function handleInput(event: Event): void {
    // lowercase-forced (DESIGN §4.4) — the slug rule only admits lowercase
    value = (event.currentTarget as HTMLInputElement).value.toLowerCase();
  }
</script>

<div class="field">
  <label class="label" for="nt-register-slug"
    >{labelText}<span class="req" aria-hidden="true">*</span></label
  >
  <!-- the owner field order (2026-12-18): title → description (the
       helper + the live blue domain) → input with the {n}/24 limit
       INSIDE at its far-right edge (aria-hidden) → the check line -->
  <p class="helper" id="nt-register-slug-helper">
    {helperText}<span class="domain">{domainText}</span>
  </p>
  <div class="control">
    <input
      id="nt-register-slug"
      class="input"
      type="text"
      autocomplete="off"
      spellcheck="false"
      maxlength={SLUG_MAX_CHARS}
      value={value}
      oninput={handleInput}
      {disabled}
      aria-describedby="nt-register-slug-helper nt-register-slug-check"
    />
    <span
      class="counter"
      class:empty={counterState === 'empty'}
      class:normal={counterState === 'normal'}
      class:warn={counterState === 'warn'}
      class:danger={counterState === 'danger'}
      aria-hidden="true"
    >
      {counterText}
    </span>
  </div>
  {#if shapeInvalid}
    <p class="shape-error">{shapeError}</p>
  {/if}
  <div class="check" id="nt-register-slug-check" aria-live="polite">
    {#if $checkState.kind === 'checking'}
      <span class="spinner" aria-hidden="true"></span>
      <span class="checking">{checkingLabel}</span>
    {:else if $checkState.kind === 'available'}
      <span class="state available">✓ {availableText}</span>
    {:else if $checkState.kind === 'taken'}
      <span class="state taken">✗ {takenText}</span>
    {/if}
  </div>
</div>

<style>
  .field {
    display: grid;
    gap: var(--nt-space-2);
  }
  /* the required-field mark — a REAL span (the 2026-12-10 owner
   * request: no «Необязательно» wording; required fields carry the red
   * asterisk); deterministic in every browser — no ::after reliance */
  .req {
    color: var(--danger);
  }
  .domain {
    color: var(--accent-blue); /* the live domain is highlighted blue */
  }
  /* the owner layout (2026-12-18): the {n}/24 limit lives INSIDE the
   * input at its far-right edge (aria-hidden; the .control is the
   * positioning context, the input reserves trailing space) */
  .control {
    position: relative;
  }
  .counter {
    position: absolute;
    top: 50%;
    right: 10px;
    transform: translateY(-50%);
    pointer-events: none;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    line-height: 1.4;
    color: var(--text-secondary);
  }
  .counter.empty {
    color: var(--text-tertiary);
  }
  .counter.warn {
    color: var(--warning);
  }
  .counter.danger {
    color: var(--danger);
  }
  .label {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .input {
    width: 100%;
    height: var(--nt-control-h);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    /* reserve the trailing space for the in-input limit */
    padding-right: 48px;
    color: var(--text-primary);
    font-family: var(--nt-font-mono);
    /* 16px: iOS Safari auto-zooms the viewport on focus when an input
     * renders under 16px — the owner fix (2026-12-18) */
    font-size: 16px;
  }
  .input:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .input:disabled {
    opacity: 0.6;
  }
  .helper {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .shape-error {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
  }
  /* the owner layout (2026-12-18): the availability message and the
   * {n}/24 limit share ONE line below the input — check left, counter
   * right (the counter is alone on the line while the check is idle) */
  .limit-line {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    gap: var(--nt-space-2);
  }
  .check {
    min-height: 18px;
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    font-family: var(--nt-font-sans);
    font-size: 13px;
  }
  .checking {
    color: var(--text-secondary);
  }
  .state.available {
    color: var(--success-text);
  }
  .state.taken {
    color: var(--danger);
  }
  .spinner {
    width: 12px;
    height: 12px;
    flex: none;
    border: 2px solid color-mix(in srgb, var(--text-secondary) 40%, transparent);
    border-top-color: var(--text-secondary);
    border-radius: 50%;
    animation: nt-register-spin 0.8s linear infinite;
  }
  @keyframes nt-register-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* §7 reduced motion: the checking spinner stills — the "checking…"
   * text carries the state (announce-once via the polite live region). */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
</style>
