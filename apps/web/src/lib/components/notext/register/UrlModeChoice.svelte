<script lang="ts">
  /**
   * UrlModeChoice (DESIGN §4.4 §3, §10): the explained `url_mode` choice —
   * two radio rows, "Path — recommended today" SELECTED BY DEFAULT
   * (the backend recommendation, openapi.json) and the wildcard-DNS
   * subdomain caveat. The hints interpolate the slug (never recomposed
   * URLs — these are human hint texts, not links).
   */
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    value?: 'path' | 'subdomain';
    slug?: string;
    disabled?: boolean;
  }

  let { value = $bindable('path'), slug = '', disabled = false }: Props = $props();

  const legend = $derived(translate($locale, 'nt.register.urlmode.label'));
  const pathLabel = $derived(translate($locale, 'nt.register.urlmode.path'));
  const pathHint = $derived(
    translate($locale, 'nt.register.urlmode.path.hint', { slug: slug === '' ? 'your-agent' : slug })
  );
  const subdomainLabel = $derived(translate($locale, 'nt.register.urlmode.subdomain'));
  const subdomainHint = $derived(
    translate($locale, 'nt.register.urlmode.subdomain.hint', {
      slug: slug === '' ? 'your-agent' : slug
    })
  );
</script>

<fieldset class="urlmode" {disabled}>
  <legend class="label">{legend}</legend>
  <label class="row">
    <input type="radio" name="nt-urlmode" value="path" bind:group={value} />
    <span class="row-body">
      <span class="row-label">{pathLabel}</span>
      <span class="hint">{pathHint}</span>
    </span>
  </label>
  <label class="row">
    <input type="radio" name="nt-urlmode" value="subdomain" bind:group={value} />
    <span class="row-body">
      <span class="row-label">{subdomainLabel}</span>
      <span class="hint">{subdomainHint}</span>
    </span>
  </label>
</fieldset>

<style>
  .urlmode {
    margin: 0;
    padding: 0;
    border: none;
    display: grid;
    gap: var(--nt-space-2);
  }
  .label {
    padding: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .row {
    display: flex;
    align-items: flex-start;
    gap: var(--nt-space-3);
    padding: var(--nt-space-3);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    cursor: pointer;
  }
  .row:has(input:checked) {
    border-color: var(--accent-blue);
  }
  .row:has(input:focus-visible) {
    box-shadow: var(--nt-focus-ring);
  }
  input[type='radio'] {
    flex: none;
    margin-top: 2px;
    accent-color: var(--accent-blue);
  }
  .row-body {
    display: grid;
    gap: var(--nt-space-1);
  }
  .row-label {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .hint {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
</style>
