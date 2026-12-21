<script lang="ts">
  /**
   * /profile/account/passkeys (owner directive 2026-12-21): the A2U
   * sessions — GUEST ONLY (the route renders for users.kind='guest';
   * any other user is redirected back to /profile/account). The guest
   * mints ONE new passkey (POST /api/me/passkeys); the plaintext is
   * shown ONCE with a copy action and never persisted (a reload clears
   * it — the shown-once discipline; the owner directive 2026-12-21).
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import { notext } from '#lib/notext/api';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';

  const accountHref = resolve('/profile/account');

  const title = $derived(translate($locale, 'nt.profile.passkeys.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const pkSection = $derived(translate($locale, 'nt.guest.pk.section' as MessageKey));
  const pkMint = $derived(translate($locale, 'nt.guest.pk.mint' as MessageKey));
  const pkMinting = $derived(translate($locale, 'nt.guest.pk.minting' as MessageKey));
  const pkNote = $derived(translate($locale, 'nt.guest.pk.note' as MessageKey));
  const pkCopied = $derived(translate($locale, 'nt.guest.pk.copied' as MessageKey));
  const pkCopy = $derived(translate($locale, 'nt.guest.pk.copy' as MessageKey));
  const pkFailed = $derived(translate($locale, 'nt.guest.pk.mint.failed' as MessageKey));

  // --- the guest guard: non-guests never see this route -------------------
  onMount(() => {
    if ($session !== null && $session.user.kind !== 'guest') {
      void goto(accountHref, { replaceState: true });
    }
  });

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
</script>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={accountHref} />
    <h1 class="title">{title}</h1>
  </div>
  <div class="blocks">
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
  </div>
</section>

<style>
  .page {
    padding: var(--nt-space-4);
  }
  .page-title {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    margin: 0 0 var(--nt-space-6);
  }
  .title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  .blocks {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
  }
  .pk-card {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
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
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
