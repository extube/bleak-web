<script lang="ts">
  /**
   * /harness/settings (DESIGN §4.6, TZ §8.5): the connection cockpit —
   * the shared SettingsView (token custody, connection, subdomain).
   * The /harness/token deep-link mounts the SAME component (RENDER,
   * never a redirect); the sidebar highlights Settings for both URLs.
   * §13.3.2: the content column's left margin + the 32px title gap.
   *
   * DEMO branch (owner directive 2026-12-15): the same treatment as
   * the agents page — the why-register description + the "Create your
   * agent" button opening /record; no settings/token controls.
   *
   * GUEST branch (owner directive 2026-12-21): ABOVE the SettingsView,
   * the passkey card — the guest mints ONE new passkey
   * (POST /api/me/passkeys); the plaintext is shown ONCE with a copy
   * action and never persisted (a reload clears it — the shown-once
   * discipline).
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import { notext } from '#lib/notext/api';
  import SettingsView from '#lib/components/notext/settings/SettingsView.svelte';

  const title = $derived(translate($locale, 'nt.shell.nav.settings' as MessageKey));
  const registerHref = resolve('/record');
  const isDemo = $derived($session?.demo === true);
  const isGuest = $derived($session?.user.kind === 'guest');
  const demoDesc = $derived(translate($locale, 'nt.harness.empty.desc' as MessageKey));
  const demoCreate = $derived(translate($locale, 'nt.demo.create' as MessageKey));

  // --- the guest passkey mint -------------------------------------------

  let minted = $state<string | null>(null);
  let minting = $state(false);
  let mintError = $state(false);
  let copied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  async function mintPasskey(): Promise<void> {
    if (minting) return;
    minting = true;
    mintError = false;
    copied = false;
    try {
      const res = await notext.createPasskey();
      minted = res.passkey; // shown ONCE — never persisted
    } catch {
      mintError = true;
    } finally {
      minting = false;
    }
  }

  async function copyMinted(): Promise<void> {
    if (minted === null) return;
    try {
      await navigator.clipboard.writeText(minted);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = minted;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copied = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied = false), 1600);
  }

  const pkSection = $derived(translate($locale, 'nt.guest.pk.section' as MessageKey));
  const pkMint = $derived(translate($locale, 'nt.guest.pk.mint' as MessageKey));
  const pkMinting = $derived(translate($locale, 'nt.guest.pk.minting' as MessageKey));
  const pkNote = $derived(translate($locale, 'nt.guest.pk.note' as MessageKey));
  const pkCopied = $derived(translate($locale, 'nt.guest.pk.copied' as MessageKey));
  const pkCopy = $derived(translate($locale, 'nt.guest.pk.copy' as MessageKey));
  const pkFailed = $derived(translate($locale, 'nt.guest.pk.mint.failed' as MessageKey));
</script>

<section class="page">
  <h1 class="page-title">{title}</h1>
  {#if isDemo}
    <div class="demo-card">
      <p class="note">{demoDesc}</p>
      <!-- registerHref IS a resolve() result; the rule cannot trace
           through the const — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="register-link" href={registerHref}>{demoCreate}</a>
    </div>
  {:else}
    {#if isGuest}
      <!-- owner directive 2026-12-21: the guest's passkey card — mint
           ONE new passkey, copy it NOW (shown once). -->
      <div class="pk-card">
        <h2 class="pk-title">{pkSection}</h2>
        <p class="pk-note">{pkNote}</p>
        {#if minted === null}
          <button class="pk-mint" type="button" onclick={() => void mintPasskey()} disabled={minting}>
            {#if minting}<span class="spinner" aria-hidden="true"></span>{/if}
            {minting ? pkMinting : pkMint}
          </button>
          {#if mintError}
            <p class="pk-fail" role="alert">{pkFailed}</p>
          {/if}
        {:else}
          <div class="pk-row">
            <code>{minted}</code>
            <button class="pk-copy" type="button" onclick={() => void copyMinted()}>
              {copied ? pkCopied : pkCopy}
            </button>
          </div>
        {/if}
      </div>
    {/if}
    <SettingsView />
  {/if}
</section>

<style>
  /* §14.2.1: the Settings content column — 16px all round below 768px;
   * 64px left AND right + 32px top and bottom at ≥768px (right = left
   * per the owner). The §13.3.2 title gap (32px below the page title)
   * stays on top of this. */
  .page {
    padding: var(--nt-space-4);
  }
  .page-title {
    margin: 0 0 var(--nt-space-6);
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  /* The demo card — the same shell as the agents page's no-agent
   * card (one shared pattern). */
  .demo-card {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .register-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  .register-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  /* --- the guest passkey card (owner directive 2026-12-21) --- */
  .pk-card {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    margin-bottom: var(--nt-space-6);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .pk-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    color: var(--text-primary);
  }
  .pk-note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-secondary);
  }
  .pk-mint {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-2);
    min-height: var(--nt-control-h);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-4);
    background: transparent;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
    cursor: pointer;
  }
  .pk-mint:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .pk-mint:not(:disabled):hover {
    filter: brightness(1.05);
  }
  .pk-mint:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .pk-row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    padding: 8px 12px;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
  }
  .pk-row code {
    font-size: 14px;
    letter-spacing: 0.04em;
    color: var(--text-primary);
  }
  .pk-copy {
    min-height: 30px;
    border: none;
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    font-family: var(--nt-font-sans);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
  }
  .pk-copy:hover {
    filter: brightness(1.08);
  }
  .pk-copy:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .pk-fail {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--danger);
  }
  .spinner {
    width: 14px;
    height: 14px;
    border: 2px solid var(--border-default);
    border-top-color: var(--accent-blue);
    border-radius: 50%;
    animation: pk-mint-spin 0.9s linear infinite;
  }
  @keyframes pk-mint-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* §7: every animation has a reduced-motion disable. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      /* §23.4 + UI24-02 (§26.5): the WHOLE page column (title + content)
       * is capped and centered as one unit — the cap composes through
       * the ONE shared token (--nt-page-content-max, 760px — the
       * process design decision disclosed in the amendment), the 64px
       * padding inside it. Desktop-only (mobile stays full-width,
       * §14.2.1); no vertical-space change (§13.3.1 pane scroll + the
       * pass-2/5 margin pins stand). */
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
