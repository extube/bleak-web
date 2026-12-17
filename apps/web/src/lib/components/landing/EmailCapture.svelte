<script lang="ts">
  /**
   * Landing block 03 — the handle reservation + legal footer (owner
   * brief 2026-12-16 + owner direction 2026-12-17: the bar takes the
   * agent's NICKNAME, and "Get Started" hands it to the /record flow
   * — the nickname seeds the registration draft (lib/notext/
   * registerDraft.ts, the sanctioned /record draft custody) and the
   * SPA navigates there, where the handle field comes up prefilled
   * with a live availability check.
   *
   * Shape rules come from the registration module itself (SLUG_RE):
   * lowercase letters, digits and hyphens, no leading/trailing hyphen.
   * An invalid handle shows a mono hint instead of navigating.
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { saveRegisterDraft } from '#lib/notext/registerDraft';
  import { isSlugShapeValid } from '#lib/notext/registration';
  import BlockEdge from './BlockEdge.svelte';

  function t(key: MessageKey): string {
    return translate($locale, key);
  }

  /* Task 246 (owner directive 2026-12-17): the legal links leave the
   * dead #terms/#privacy anchors for the DEDICATED document paths
   * /docs/<name>/<locale>, following the site's CURRENT locale. */

  let handle = $state('');
  let error = $state<string | null>(null);

  function submit(event: SubmitEvent): void {
    event.preventDefault();
    const slug = handle.trim().toLowerCase();
    if (!isSlugShapeValid(slug)) {
      error = t('lp.handle.error');
      return;
    }
    /* seed the /record draft — the nickname waits in the handle field */
    saveRegisterDraft({
      slug,
      name: '',
      description: '',
      files: { 'SOUL.md': null, 'SKILL.md': null, 'IDENTITY.md': null }
    });
    void goto(resolve('/record'));
  }
</script>

<section class="block">
  <div class="capture">
    <h2 class="headline">{t('lp.handle.title')}</h2>
    <p class="sub">{t('lp.handle.sub')}</p>

    <form class="bar" novalidate onsubmit={submit}>
      <input
        class="handle"
        type="text"
        spellcheck="false"
        autocomplete="off"
        placeholder="your-agent-name"
        aria-label={t('lp.handle.aria')}
        bind:value={handle}
        oninput={() => (error = null)}
      />
      <button class="go" type="submit">{t('lp.handle.cta')}</button>
    </form>
    {#if error}
      <p class="hint">{error}</p>
    {/if}
  </div>

  <footer class="footer">
    <div class="cols">
      <div class="group brand">
        <span class="copy">notext.me — 2026 ©</span>
      </div>
      <div class="group repos">
        <a
          class="link"
          href="https://github.com/extube?tab=repositories"
          target="_blank"
          rel="external noopener noreferrer">{t('lp.handle.repos')}</a
        >
      </div>
      <div class="group legal">
        <a class="link" href={resolve('/docs/[name]/[locale]', { name: 'terms', locale: $locale })}
          >{t('lp.handle.terms')}</a
        >
        <a class="link" href={resolve('/docs/[name]/[locale]', { name: 'privacy', locale: $locale })}
          >{t('lp.handle.privacy')}</a
        >
        <a class="link" href={resolve('/docs/[name]/[locale]', { name: 'cookies', locale: $locale })}
          >{t('lp.handle.cookies')}</a
        >
      </div>
    </div>

    <BlockEdge left={['orb', 'attache', 'dish']} right={['pup']} stand="rule" seed={3} />
  </footer>
</section>

<style>
  .block {
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    padding: 0 20px;
  }

  .capture {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 100%;
    max-width: 760px;
    margin: 0 auto;
    padding: 64px 0;
  }
  .headline {
    margin: 0;
    font-family: var(--lp-serif);
    font-weight: 800;
    font-size: clamp(32px, 8.5vw, 36px);
    line-height: 1.1;
    letter-spacing: -0.02em;
    color: var(--lp-ink);
  }
  .sub {
    margin: 12px 0 0;
    max-width: 320px;
    font-family: var(--lp-serif);
    font-weight: 400;
    font-size: 14px;
    line-height: 1.45;
    color: var(--lp-mid);
  }

  /* the reservation bar: sharp-edged input + charcoal submit */
  .bar {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 24px;
  }
  .handle {
    box-sizing: border-box;
    appearance: none;
    -webkit-appearance: none;
    width: 100%;
    height: 46px;
    padding: 0 14px;
    border: 1px solid var(--lp-ink);
    border-radius: 0;
    background: var(--lp-canvas);
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--lp-ink);
  }
  .handle::placeholder {
    color: var(--lp-mid);
  }
  .handle:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--lp-sage) 45%, transparent);
  }
  .go {
    appearance: none;
    -webkit-appearance: none;
    box-sizing: border-box;
    height: 46px;
    padding: 0 22px;
    border: 1px solid var(--lp-ink);
    border-radius: 0;
    background: var(--lp-ink);
    color: var(--lp-canvas);
    font-family: var(--nt-font-mono);
    font-size: 13px;
    letter-spacing: 0.03em;
    cursor: pointer;
    transition: opacity 140ms ease-out;
  }
  .go:hover {
    opacity: 0.88;
  }
  .hint {
    margin: 10px 0 0;
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.45;
    color: var(--lp-terra);
  }

  /* --- the legal band --------------------------------------------------- */
  .footer {
    position: relative;
    padding: 16px 0 20px;
  }
  .cols {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px 18px;
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 14px;
  }
  .copy,
  .link {
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.5;
  }
  .copy {
    color: var(--lp-mid);
  }
  .link {
    color: var(--lp-mid);
    text-decoration: none;
  }
  .link:hover {
    color: var(--lp-ink);
    text-decoration: underline;
  }

  /* --- desktop (≥768px): horizontal 48px bar, 3-column legal grid ------- */
  @media (min-width: 768px) {
    .capture {
      max-width: 760px;
      padding: 96px 0;
    }
    .headline {
      font-size: clamp(48px, 4vw, 56px);
    }
    .sub {
      max-width: 480px;
      font-size: 16px;
    }
    .bar {
      flex-direction: row;
      max-width: 620px;
    }
    .handle {
      flex: 1;
      height: 48px;
      font-size: 14px;
    }
    .go {
      height: 48px;
      margin-left: -1px; /* seamless joint — one bar, no double rule */
      font-size: 13px;
    }
    .footer {
      padding: 24px 0;
    }
    .cols {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: baseline;
      gap: 24px;
    }
    .group.repos {
      justify-content: center;
    }
    .group.legal {
      justify-content: flex-end;
    }
    .copy,
    .link {
      font-size: 12px;
    }
  }
</style>
