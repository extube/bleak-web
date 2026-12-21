<script lang="ts">
  /**
   * /login/passkey?p=… — the QR login LINK target (owner directive
   * 2026-12-21): the show-once QR encodes THIS URL with one of the
   * guest's passkeys; opening the link logs straight into the guest
   * session — no typing, no scanning UI. The page reads the passkey,
   * STRIPS it from the address bar immediately (it must not linger in
   * history), auto-POSTs /api/auth/passkey, adopts the session and
   * routes (no agents → /record, else /harness). Bad/missing passkey →
   * the manual-restore pointer (/login/restore).
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { notext } from '#lib/notext/api';
  import { adoptSession, session } from '#lib/notext/session';

  let state = $state<'working' | 'failed'>('working');

  /** The agent-aware post-login target (the /login rule: no agents →
   * the creation page, else the harness). */
  function target(): string {
    return (get(session)?.agents?.length ?? 0) === 0 ? resolve('/record') : resolve('/harness');
  }

  onMount(async () => {
    const raw = page.url.searchParams.get('p') ?? '';
    // the passkey leaves the address bar AT ONCE — history keeps no
    // credential
    history.replaceState(history.state, '', page.url.pathname);
    const passkey = raw.trim();
    if (passkey === '') {
      state = 'failed';
      return;
    }
    try {
      const res = await notext.passkeyLogin(passkey);
      await adoptSession(res.token);
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(target());
    } catch {
      state = 'failed';
    }
  });

  const title = $derived(translate($locale, 'nt.guest.pklink.title' as MessageKey));
  const working = $derived(translate($locale, 'nt.guest.pklink.working' as MessageKey));
  const failed = $derived(translate($locale, 'nt.guest.pklink.failed' as MessageKey));
  const restoreLabel = $derived(translate($locale, 'nt.guest.restore.link' as MessageKey));
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<main class="pklink">
  <div class="card">
    <h1>{title}</h1>
    {#if state === 'working'}
      <p class="note" aria-live="polite">{working}</p>
      <span class="spinner" aria-hidden="true"></span>
    {:else}
      <p class="fail" role="alert">{failed}</p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="back" href={resolve('/login/restore')}>{restoreLabel}</a>
    {/if}
  </div>
</main>

<style>
  .pklink {
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: var(--nt-space-5);
  }
  .card {
    width: min(460px, 100%);
    display: grid;
    gap: var(--nt-space-3);
    justify-items: center;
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
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .fail {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    line-height: 1.55;
    color: var(--danger);
    text-align: center;
  }
  .spinner {
    width: 18px;
    height: 18px;
    border: 2px solid var(--border-default);
    border-top-color: var(--accent-blue);
    border-radius: 50%;
    animation: pklink-spin 0.9s linear infinite;
  }
  @keyframes pklink-spin {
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
  .back {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-primary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
