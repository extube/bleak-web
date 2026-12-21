<script lang="ts">
  /**
   * /login/restore — the guest passkey restore (owner directive
   * 2026-12-21), reached from the /login link «Восстановить по
   * passkey». TWO ways in, one endpoint behind both:
   *  - the typed passkey (one of the four) → POST /api/auth/passkey;
   *  - the QR screenshot: the file is decoded client-side (jsQR) and
   *    its first valid passkey line logs the user in — no typing.
   * The passkey is never persisted: it rides the one login request and
   * is dropped (the hub keeps hashes only). After the adoption the
   * agent-aware routing applies (no agents → /record, else /harness).
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { notext } from '#lib/notext/api';
  import { adoptSession, session } from '#lib/notext/session';
  import { decodeQrFile, firstPasskeyFromQr } from '#lib/notext/guestRestore';

  let passkeyInput = $state('');
  let working = $state(false);
  let error = $state(false);
  let qrError = $state(false);
  let fileInput = $state<HTMLInputElement | null>(null);

  /** The agent-aware post-restore target (the /login rule: no agents →
   * the creation page, else the harness). */
  function target(): string {
    return (get(session)?.agents?.length ?? 0) === 0 ? resolve('/record') : resolve('/harness');
  }

  async function login(passkey: string): Promise<boolean> {
    if (!passkey || working) return false;
    working = true;
    error = false;
    qrError = false;
    try {
      const res = await notext.passkeyLogin(passkey);
      await adoptSession(res.token);
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(target());
      return true;
    } catch {
      return false;
    } finally {
      working = false;
    }
  }

  async function submitPasskey(event?: SubmitEvent): Promise<void> {
    event?.preventDefault();
    const ok = await login(passkeyInput.trim());
    if (!ok) error = true;
  }

  /** The QR path: decode the chosen screenshot, take its first valid
   * passkey line and log in — without entering anything by hand. */
  async function submitQr(): Promise<void> {
    const file = fileInput?.files?.[0];
    if (file === undefined || working) return;
    working = true;
    error = false;
    qrError = false;
    try {
      const text = await decodeQrFile(file);
      const passkey = text === null ? null : firstPasskeyFromQr(text);
      if (passkey === null) {
        qrError = true;
        return;
      }
      const ok = await login(passkey);
      if (!ok) qrError = true;
    } catch {
      qrError = true;
    } finally {
      working = false;
      if (fileInput !== null) fileInput.value = ''; // re-choosable
    }
  }

  const title = $derived(translate($locale, 'nt.guest.restore.title' as MessageKey));
  const hint = $derived(translate($locale, 'nt.guest.restore.hint' as MessageKey));
  const entry = $derived(translate($locale, 'nt.guest.pk.entry' as MessageKey));
  const goLabel = $derived(translate($locale, 'nt.guest.pk.login' as MessageKey));
  const invalid = $derived(translate($locale, 'nt.guest.pk.invalid' as MessageKey));
  const qrLabel = $derived(translate($locale, 'nt.guest.restore.qr' as MessageKey));
  const qrFailed = $derived(translate($locale, 'nt.guest.restore.qr.failed' as MessageKey));
  const backLabel = $derived(translate($locale, 'nt.guest.pk.back' as MessageKey));
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<main class="restore">
  <div class="card">
    <h1>{title}</h1>
    <p class="hint">{hint}</p>

    <form
      class="passkey"
      onsubmit={(e) => {
        e.preventDefault();
        void submitPasskey(e);
      }}
    >
      <input
        class="passkey-input"
        type="text"
        autocomplete="off"
        bind:value={passkeyInput}
        placeholder={entry}
        aria-label={entry}
      />
      <button class="passkey-go" type="submit" disabled={!passkeyInput.trim() || working}>
        {goLabel}
      </button>
    </form>
    {#if error}
      <p class="fail" role="alert">{invalid}</p>
    {/if}

    <!-- The QR path: the screenshot the user saved at creation carries
         all four passkeys — one decoded line is enough to log in. -->
    <label class="qr-zone">
      <input
        class="sr"
        type="file"
        accept="image/*"
        bind:this={fileInput}
        onchange={() => void submitQr()}
      />
      <span class="qr-label">{qrLabel}</span>
    </label>
    {#if qrError}
      <p class="fail" role="alert">{qrFailed}</p>
    {/if}

    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="back" href={resolve('/login')}>{backLabel}</a>
  </div>
</main>

<style>
  .restore {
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
  .hint {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.55;
    color: var(--text-secondary);
  }
  .passkey {
    display: flex;
    gap: var(--nt-space-2);
  }
  .passkey-input {
    flex: 1;
    min-width: 0;
    min-height: var(--nt-control-h);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-primary);
    background: transparent;
  }
  .passkey-input:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
  }
  .passkey-go {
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
  .passkey-go:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .passkey-go:not(:disabled):hover {
    filter: brightness(1.05);
  }
  .fail {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    line-height: 1.5;
    color: var(--danger);
  }
  .qr-zone {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-2);
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    border: 1px dashed var(--border-default);
    border-radius: var(--nt-radius-input);
    cursor: pointer;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .qr-zone:hover {
    color: var(--text-primary);
  }
  /* The file input is the invisible engine of the dashed drop zone. */
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .back {
    justify-self: start;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-primary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .passkey-go:focus-visible,
  .qr-zone:focus-within,
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
  }
</style>
