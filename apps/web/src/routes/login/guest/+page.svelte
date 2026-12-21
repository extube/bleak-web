<script lang="ts">
  /**
   * /login/guest — the show-once passkeys page (owner directive
   * 2026-12-21): the FOUR passkeys of a freshly created guest account,
   * the ONLY plaintext delivery (hashes only at rest). The page reads
   * the in-memory custody (guestPasskeys.consume — never persisted, a
   * reload finds nothing) and shows: the attention copy (write / copy /
   * screenshot NOW — without a passkey there is no re-entry), the four
   * copyable passkey rows, ONE QR code whose content is the LOGIN LINK
   * (/login/passkey?p=<first passkey> — opening it logs straight into
   * the guest session), and the continue action into the harness
   * (agent-aware: no agents → /record, the creation page).
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import QRCode from 'qrcode';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { consumeGuestPasskeys, type GuestPasskeys } from '#lib/notext/guestPasskeys';
  import { session } from '#lib/notext/session';

  let ready = $state(false);
  let data = $state<GuestPasskeys | null>(null);

  /** The QR's inline SVG (generated from all four passkeys,
   * newline-joined) — pure-string output, no canvas. */
  let qrSvg = $state('');

  /** The last copied row's index (-1 = none), reset shortly after. */
  let copied = $state(-1);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    data = consumeGuestPasskeys();
    if (data !== null) {
      // The QR content is the LOGIN LINK (owner directive 2026-12-21):
      // opening it (any phone camera) logs straight into the guest
      // session — the first passkey rides the URL, the /login/passkey
      // page consumes it.
      const link = `${page.url.origin}${resolve('/login/passkey')}?p=${encodeURIComponent(data.passkeys[0] ?? '')}`;
      QRCode.toString(link, {
        type: 'svg',
        margin: 1,
        errorCorrectionLevel: 'M'
      })
        .then((svg) => (qrSvg = svg))
        .catch(() => (qrSvg = ''));
    }
    ready = true;
  });

  /** Copy one passkey: the async clipboard API with the legacy
   * textarea fallback (hardened / non-secure contexts). */
  async function copy(i: number, passkey: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(passkey);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = passkey;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copied = i;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied = -1), 1600);
  }

  /** The agent-aware continue target: a fresh guest owns no agents →
   * the creation page; otherwise the harness. */
  function target(): string {
    return (get(session)?.agents?.length ?? 0) === 0 ? resolve('/record') : resolve('/harness');
  }

  const title = $derived(translate($locale, 'nt.guest.pk.title' as MessageKey));
  const attention = $derived(translate($locale, 'nt.guest.pk.attention' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.guest.pk.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.guest.pk.copied' as MessageKey));
  const qrHint = $derived(translate($locale, 'nt.guest.pk.qr' as MessageKey));
  const continueLabel = $derived(translate($locale, 'nt.guest.pk.continue' as MessageKey));
  const missing = $derived(translate($locale, 'nt.guest.pk.missing' as MessageKey));
  const backLabel = $derived(translate($locale, 'nt.guest.pk.back' as MessageKey));
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<main class="pk">
  {#if !ready}
    <!-- the custody consume is in flight — nothing yet -->
  {:else if data === null}
    <!-- Reloaded (or a direct arrival): the custody is consumed — the
         passkeys are GONE by design (the show-once discipline). -->
    <div class="card">
      <h1>{title}</h1>
      <p class="missing">{missing}</p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="back" href={resolve('/login')}>{backLabel}</a>
    </div>
  {:else}
    <div class="card">
      <h1>{title}</h1>
      <p class="attention" role="alert">{attention}</p>

      <div class="keys">
        {#each data.passkeys as passkey, i (i)}
          <div class="key">
            <code>{passkey}</code>
            <button class="copy" type="button" onclick={() => copy(i, passkey)}>
              {copied === i ? copiedLabel : copyLabel}
            </button>
          </div>
        {/each}
      </div>

      {#if qrSvg !== ''}
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        <div class="qr">{@html qrSvg}</div>
      {/if}
      <p class="qr-hint">{qrHint}</p>

      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <button class="continue" type="button" onclick={() => void goto(target())}>
        {continueLabel}
      </button>
    </div>
  {/if}
</main>

<style>
  .pk {
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: var(--nt-space-5);
  }
  .card {
    width: min(460px, 100%);
    display: grid;
    gap: var(--nt-space-3);
    padding: var(--nt-space-5);
    border-radius: var(--nt-radius-card);
    background: var(--bg-surface);
    box-shadow: var(--nt-shadow-modal);
  }
  h1 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 18px;
    color: var(--text-primary);
  }
  .attention {
    margin: 0;
    padding: var(--nt-space-3);
    border: 2px solid var(--attention-orange);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.55;
    font-weight: 600;
    color: var(--attention-orange);
  }
  .missing {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-secondary);
  }
  .keys {
    display: grid;
    gap: var(--nt-space-2);
  }
  .key {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nt-space-2);
    padding: 8px 12px;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
  }
  .key code {
    font-size: 14px;
    letter-spacing: 0.04em;
    color: var(--text-primary);
  }
  .copy {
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
  .copy:hover {
    filter: brightness(1.08);
  }
  .continue:hover {
    filter: brightness(1.08);
  }
  .copy:focus-visible,
  .continue:focus-visible,
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .qr {
    justify-self: center;
    width: 200px;
  }
  .qr :global(svg) {
    width: 100%;
    height: auto;
    display: block;
  }
  .qr-hint {
    margin: 0;
    text-align: center;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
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
  .continue:hover {
    filter: brightness(1.08);
  }
  .back {
    justify-self: start;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-primary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
