<script lang="ts">
  /**
   * ConsentGate (task 247 — compliance P0, owner directive 2026-12-17):
   * the pre-entry consent step. Shown BEFORE any account-creating
   * request — the GitHub sign-in button, the /record submit, and the
   * harness boot's auto-demo all sit behind this gate. The checkbox is
   * NOT pre-checked; Continue stays disabled until it is checked; the
   * three legal documents open in new tabs — inline inside the
   * checkbox sentence ({terms}/{privacy}/{cookies} placeholders in the
   * nt.consent.checkbox template) AND in the docs row below.
   * Acceptance records {policy_version, accepted_at}
   * (lib/notext/consent) and calls the host's onaccept.
   */
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import { POLICY_VERSION, saveConsent } from '#lib/notext/consent';

  /** The host takes over once consent is recorded. */
  let { onaccept }: { onaccept: () => void } = $props();

  let checked = $state(false);

  function accept(): void {
    if (!checked) return;
    saveConsent(POLICY_VERSION);
    onaccept();
  }

  const title = $derived(translate($locale, 'nt.consent.title'));
  const notice = $derived(translate($locale, 'nt.consent.notice'));
  const checkboxLabel = $derived(translate($locale, 'nt.consent.checkbox'));
  const continueLabel = $derived(translate($locale, 'nt.consent.continue'));
  const privacyLabel = $derived(translate($locale, 'lp.handle.privacy'));
  const termsLabel = $derived(translate($locale, 'lp.handle.terms'));
  const cookiesLabel = $derived(translate($locale, 'lp.handle.cookies'));

  /** The doc-link labels inside the checkbox sentence (per-locale case
   * forms live in the nt.consent.l.* keys; the hrefs resolve inline in
   * the template — the same document pages as the docs row). */
  const checkboxDocs = $derived({
    terms: translate($locale, 'nt.consent.l.terms'),
    privacy: translate($locale, 'nt.consent.l.privacy'),
    cookies: translate($locale, 'nt.consent.l.cookies')
  } as const);

  type DocName = keyof typeof checkboxDocs;
  type CheckboxPart = { text: string; link: DocName | null };

  /** Split the nt.consent.checkbox template into plain-text segments
   * and {terms}/{privacy}/{cookies} link placeholders. */
  function splitCheckbox(tpl: string): CheckboxPart[] {
    const parts: CheckboxPart[] = [];
    const re = /\{(terms|privacy|cookies)\}/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(tpl)) !== null) {
      if (m.index > last) parts.push({ text: tpl.slice(last, m.index), link: null });
      parts.push({ text: '', link: m[1] as DocName });
      last = re.lastIndex;
    }
    if (last < tpl.length) parts.push({ text: tpl.slice(last), link: null });
    return parts;
  }

  const checkboxParts = $derived(splitCheckbox(checkboxLabel));
</script>

<div class="consent">
  <h2 class="title">{title}</h2>
  <p class="notice">{notice}</p>

  <label class="check">
    <input type="checkbox" bind:checked={checked} />
    <span>
      {#each checkboxParts as part, i (i)}{#if part.link}<a
          href={resolve('/docs/[name]/[locale]', { name: part.link, locale: $locale })}
          target="_blank"
          rel="noopener noreferrer">{checkboxDocs[part.link]}</a
        >{:else}{part.text}{/if}{/each}
    </span>
  </label>

  <div class="docs">
    <a
      href={resolve('/docs/[name]/[locale]', { name: 'privacy', locale: $locale })}
      target="_blank"
      rel="noopener noreferrer">{privacyLabel}</a
    >
    <a
      href={resolve('/docs/[name]/[locale]', { name: 'terms', locale: $locale })}
      target="_blank"
      rel="noopener noreferrer">{termsLabel}</a
    >
    <a
      href={resolve('/docs/[name]/[locale]', { name: 'cookies', locale: $locale })}
      target="_blank"
      rel="noopener noreferrer">{cookiesLabel}</a
    >
  </div>

  <button class="continue" type="button" disabled={!checked} onclick={accept}>
    {continueLabel}
  </button>
</div>

<style>
  .consent {
    display: grid;
    gap: var(--nt-space-3);
    text-align: left;
  }
  .title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    color: var(--text-primary);
  }
  .notice {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-secondary);
  }
  .check {
    display: flex;
    align-items: flex-start;
    gap: var(--nt-space-2);
    cursor: pointer;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.5;
    color: var(--text-primary);
  }
  .check input {
    margin-top: 2px;
    accent-color: var(--accent-blue);
  }
  .check span a {
    color: var(--text-primary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .check span a:hover,
  .check span a:focus-visible {
    color: var(--accent-blue);
  }
  .docs {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .docs a {
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .docs a:hover,
  .docs a:focus-visible {
    color: var(--text-primary);
  }
  .continue {
    justify-self: stretch;
    padding: 10px 16px;
    border: none;
    border-radius: var(--nt-radius-input);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .continue:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .continue:not(:disabled):hover {
    filter: brightness(1.08);
  }
  .continue:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
