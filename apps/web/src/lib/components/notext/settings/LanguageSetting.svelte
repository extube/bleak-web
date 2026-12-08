<script lang="ts">
  /**
   * LanguageSetting (DESIGN §13.2.3): the site-language compact panel —
   * a two-option segmented control (EN | RU; the literals ARE the labels,
   * no keys) wired to the EXISTING locale store: `setLocale(next)` from
   * #lib/i18n/locale — which persists to localStorage `bleak.locale`,
   * updates the `locale` store and syncs <html lang>. Applied instantly,
   * no reload (the landing's LocaleControl behavior). Keyboard: a
   * radiogroup of real radios (arrow keys + Enter/Space native), focus
   * ring per §7. No fetch, no storage of its own (TZ §I3).
   */
  import { locale, setLocale, translate, type MessageKey } from '#lib/i18n/locale';

  /** Render order EN→RU (the DESIGN's "EN / RU" order). */
  const options: Array<{ value: 'en' | 'ru'; label: string }> = [
    { value: 'en', label: 'EN' },
    { value: 'ru', label: 'RU' }
  ];

  const title = $derived(translate($locale, 'nt.settings.language.title' as MessageKey));
  // UI26-02 (§26.3.1): the block-description footer.
  const desc = $derived(translate($locale, 'nt.settings.language.desc' as MessageKey));
</script>

<section class="panel" id="language" aria-labelledby="nt-settings-language-title">
  <h2 class="panel-title" id="nt-settings-language-title">{title}</h2>
  <div class="segmented" role="radiogroup" aria-labelledby="nt-settings-language-title">
    {#each options as option (option.value)}
      <label class="seg">
        <input
          class="visually-hidden"
          type="radio"
          name="nt-settings-language"
          value={option.value}
          checked={$locale === option.value}
          onchange={() => setLocale(option.value)}
        />
        <span class="face" class:selected={$locale === option.value}>{option.label}</span>
      </label>
    {/each}
  </div>
  <!-- UI26-02 (§26.3.1): the block-description footer — the block shell's
       last child (purely additive, muted small text) -->
  <p class="block-desc">{desc}</p>
</section>

<style>
  .panel {
    display: grid;
    gap: var(--nt-space-3);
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
  .segmented {
    display: inline-flex;
    gap: var(--nt-space-1);
    padding: var(--nt-space-1);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    width: fit-content;
  }
  .seg {
    display: inline-flex;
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
  .seg input:focus-visible + .face {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* 36px segments: selected = bg-overlay + primary text, unselected =
     secondary text (DESIGN §13.2.3) */
  .face {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 36px;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    font-weight: 600;
    color: var(--text-secondary);
    cursor: pointer;
    user-select: none;
  }
  .face:hover {
    color: var(--text-primary);
  }
  .face.selected {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  /* UI26-02 (§26.3.1): the block-description footer — muted small text,
     the block shell's last child */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
</style>
