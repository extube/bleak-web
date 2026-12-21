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
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import jsQR from 'jsqr';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { notext } from '#lib/notext/api';
  import { adoptSession, session } from '#lib/notext/session';
  import { firstPasskeyFromQr } from '#lib/notext/guestRestore';

  let passkeyInput = $state('');
  let working = $state(false);
  let error = $state(false);
  let cameraFailed = $state(false);
  let videoEl = $state<HTMLVideoElement | null>(null);

  /** The camera scan (owner directive 2026-12-21): the page JUST SCANS
   * — the stream starts on mount, every 250ms a frame goes through
   * jsQR, the first decoded passkey line logs the user in (no typing).
   * The stream stops on decode, on login and on unmount; when the
   * camera is unavailable/denied the typed-passkey path remains. */
  let cameraActive = $state(false);
  let scanTimer: ReturnType<typeof setInterval> | undefined;
  let stream: MediaStream | null = null;

  async function startScan(): Promise<void> {
    if (cameraActive) return;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      if (videoEl !== null) {
        videoEl.srcObject = stream;
        await videoEl.play();
      }
      cameraActive = true;
      cameraFailed = false;
      scanTimer = setInterval(() => void scanFrame(), 250);
    } catch {
      cameraFailed = true; // the typed-passkey path remains
    }
  }

  function stopScan(): void {
    if (scanTimer !== undefined) clearInterval(scanTimer);
    scanTimer = undefined;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    cameraActive = false;
  }

  onMount(() => {
    void startScan();
    return () => stopScan();
  });

  async function scanFrame(): Promise<void> {
    const video = videoEl;
    if (video === null || working || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx === null) return;
    ctx.drawImage(video, 0, 0);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(image.data, image.width, image.height);
    const text = code?.data ?? null;
    if (text === null) return; // no QR in this frame — keep scanning
    const passkey = firstPasskeyFromQr(text);
    if (passkey === null) return; // a foreign QR — keep scanning
    stopScan();
    const ok = await login(passkey);
    if (!ok) void startScan(); // a stale QR / transient failure — scan on
  }

  /** The agent-aware post-restore target (the /login rule: no agents →
   * the creation page, else the harness). */
  function target(): string {
    return (get(session)?.agents?.length ?? 0) === 0 ? resolve('/record') : resolve('/harness');
  }

  async function login(passkey: string): Promise<boolean> {
    if (!passkey || working) return false;
    working = true;
    error = false;
    cameraFailed = false;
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

    <!-- The QR path: the page JUST SCANS — the camera starts on mount,
         the first decoded passkey line logs the user in (no typing). -->
    <div class="qr-scan">
      <video class="scan" bind:this={videoEl} muted playsinline></video>
      <p class="qr-note" aria-live="polite">
        {cameraFailed ? qrFailed : qrLabel}
      </p>
    </div>
    {#if error}
      <p class="fail" role="alert">{invalid}</p>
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
  .qr-scan {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: center;
  }
  .scan {
    width: 100%;
    aspect-ratio: 4 / 3;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    object-fit: cover;
    background: var(--bg-overlay);
  }
  .qr-note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
    text-align: center;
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
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
  }
</style>
