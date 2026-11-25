<script lang="ts">
  /**
   * `/invite/[code]/qr` — the attendee invite-QR page (DESIGN §4.40.B,
   * TZ16-02). Show/hand out ONE invite code: the QR of the invite deep
   * link, the 6-digit code, and a copy-link control. Modeled on the host
   * QR page (§3.7.4): same visual language, same hard ruling — the link
   * text is NEVER rendered (no text node, no `title`, no tooltip; buttons
   * only; B4).
   *
   * - **Guard/chrome** (§4.40.B): public (no identity — the code is public
   *   data); no tab bar (the §4.40.A layout exclusion covers `/invite*`).
   *   Top bar: back (history back; fallback → /invite/[code]) + h1
   *   `invite.qr.title`.
   * - **ZERO fetches** (B1/B6): the page renders from the route param
   *   alone — no resolve, no liveness recheck, no network QR call. The QR
   *   is the client-side shared `InviteQr` (uqr renderer) of
   *   `{INVITE_URL_BASE}?code={code}` — 280px, pixel-cornered light
   *   frame. A non-6-digit param still renders (no resolve to validate
   *   against; the digits render verbatim).
   * - **Copy-only** (§4.40.B items 2–3): the 6-digit code is ONE tappable
   *   control (copies the digits); a 56×56 square icon-button copies the
   *   link. NO native Share here (§3.7.4's Share stays host-scoped).
   *   Confirmations/ failures are transient `aria-live="polite"` lines
   *   («Скопировано» reuses the existing `common.copied` key).
   */
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { backTarget } from '#lib/chats/view';
  import { locale, translate } from '#lib/i18n/locale';
  import { inviteQrPayload } from '#lib/qr/svgQr';
  import InviteQr from '#lib/components/qr/InviteQr.svelte';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';

  const code = $derived(page.params.code ?? '');

  // The invite deep link — a COPY PAYLOAD ONLY (hard ruling B4): it exists
  // only in component state and reaches the DOM solely through the
  // clipboard. Never rendered as text, never a title/tooltip value.
  const payload = $derived(code !== '' ? inviteQrPayload(code) : '');

  // --- back (§1.3 back rule): history back, fallback /invite/[code] --------
  function goBack(): void {
    if (backTarget(globalThis.history.length) === 'history') {
      globalThis.history.back();
    } else {
      void goto(resolve('/invite/[code]', { code }));
    }
  }

  // --- copy (transient confirmations/failures, polite) ----------------------
  let copiedNote = $state(false);
  let failedNote = $state(false);
  let copiedTimer: ReturnType<typeof setTimeout> | null = null;

  /** Clipboard fallback: a fixed off-screen textarea + execCommand. */
  function fallbackCopy(text: string): boolean {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'readonly');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      if (typeof document.execCommand === 'function') ok = document.execCommand('copy');
    } catch {
      ok = false;
    } finally {
      textarea.remove();
    }
    return ok;
  }

  async function copyText(value: string): Promise<void> {
    let ok = false;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(value);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = fallbackCopy(value);
    failedNote = !ok;
    copiedNote = ok;
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => {
      copiedNote = false;
      failedNote = false;
    }, 2000);
  }

  // --- derived copy ---------------------------------------------------------
  const title = $derived(translate($locale, 'invite.qr.title'));
  const qrAria = $derived(translate($locale, 'invite.qr.aria', { code }));
  const copyCodeAria = $derived(translate($locale, 'invite.qr.copy_code', { code }));
  const copyLinkLabel = $derived(translate($locale, 'invite.qr.copy_link'));
</script>

<svelte:head>
  <title>{title} — Notext</title>
</svelte:head>

<main class="qr-page">
  <header class="top-bar">
    <button type="button" class="back" aria-label={translate($locale, 'common.back')} onclick={goBack}>
      <PixelIcon name="back" size={16} />
    </button>
    <h1>{title}</h1>
    <span class="spacer" aria-hidden="true"></span>
  </header>

  <section class="card pixel-corners" aria-label={title}>
    <!-- §4.40.B item 1: the client-side QR of the invite deep link —
         ZERO fetches (renders from the param alone; B1/B6). -->
    <InviteQr {code} size={280} ariaLabel={qrAria} />

    <!-- §4.40.B item 2: the 6-digit code as ONE tappable control — the
         digits + a trailing copy glyph; the clipboard receives the
         digits. -->
    <button type="button" class="code-btn" aria-label={copyCodeAria} onclick={() => void copyText(code)}>
      <span class="code">{code}</span>
      <PixelIcon name="copy" size={16} />
    </button>

    <!-- §4.40.B item 3: the square copy-link icon-button — the clipboard
         receives the deep link; NO native Share on this page. -->
    <button
      type="button"
      class="copy-link pixel-corners"
      aria-label={copyLinkLabel}
      title={copyLinkLabel}
      onclick={() => void copyText(payload)}
    >
      <PixelIcon name="copy" size={20} />
    </button>

    <!-- §4.40.B item 4: the transient confirmation/failure lines —
         announced politely. -->
    {#if copiedNote}
      <p class="note" role="status" aria-live="polite">{translate($locale, 'common.copied')}</p>
    {:else if failedNote}
      <p class="note" role="status" aria-live="polite">{translate($locale, 'invite.qr.copy_failed')}</p>
    {/if}
  </section>
</main>

<style>
  .qr-page {
    flex: 1;
    width: 100%;
    max-width: 480px;
    margin: 0 auto;
    padding: var(--space-5) var(--space-4) var(--space-6);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  /* The §1.3-style top bar: back (48px target) + centered h1. */
  .top-bar {
    display: grid;
    grid-template-columns: 48px 1fr 48px;
    align-items: center;
  }
  .top-bar h1 {
    margin: 0;
    font-size: 32px;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .back {
    width: var(--touch-target);
    height: var(--touch-target);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    border-radius: var(--radius-pill);
    transition: color 120ms ease-out;
  }
  .spacer {
    width: 48px;
    height: var(--touch-target);
  }
  /* The centered card — a single column at every width. */
  .card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-5) var(--space-4);
    background: var(--color-surface);
    /* §4.6: the 160ms entrance — opacity + scale only; the base.css
     * reduced-motion catch-all collapses it to instant. */
    animation: qr-enter 160ms ease-out;
  }
  @keyframes qr-enter {
    from {
      opacity: 0;
      transform: scale(0.97);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
  /* The code control: the Handjet digits + the trailing copy glyph — one
     ≥48px tappable target. */
  .code-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--touch-target);
    padding: 0 var(--space-4);
    background: transparent;
    border: none;
    color: var(--color-text);
    transition: color 120ms ease-out;
  }
  .code {
    font-family: var(--font-pixel);
    font-size: 40px;
    letter-spacing: 0.2em;
  }
  /* The square copy-link button: 56×56, elevated surface, pixel corners. */
  .copy-link {
    width: 56px;
    height: 56px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--color-surface-elevated);
    border: none;
    color: var(--color-text);
    border-radius: var(--radius-md);
    transition: color 120ms ease-out;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--color-accent);
  }
</style>
