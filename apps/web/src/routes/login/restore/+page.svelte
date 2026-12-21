<script lang="ts">
  /**
   * /login/restore — the guest passkey restore (owner directive
   * 2026-12-21), reached from the /login link «Восстановить по
   * passkey». The typed passkey (one of the four) → POST
   * /api/auth/passkey. (The QR is a login LINK, not a scan: opening the
   * /login/passkey?p=… URL from the show-once QR logs in directly —
   * there is no in-app camera here.) The passkey is never persisted: it
   * rides the one login request and is dropped (the hub keeps hashes
   * only). After the adoption the agent-aware routing applies (no
   * agents → /record, else /harness).
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { notext } from '#lib/notext/api';
  import { adoptSession, session } from '#lib/notext/session';

  let passkeyInput = $state('');
  let working = $state(false);
  let error = $state(false);

  /** The agent-aware post-restore target (the /login rule: no agents →
   * the creation page, else the harness). */
  function target(): string {
    return (get(session)?.agents?.length ?? 0) === 0 ? resolve('/record') : resolve('/harness');
  }

  async function login(passkey: string): Promise<boolean> {
    if (!passkey || working) return false;
    working = true;
    error = false;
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
    /* THE SAME borderless construction as /login (owner directive
     * 2026-12-21): no surface, no shadow — one centered column. */
    max-width: 400px;
    width: 100%;
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-6);
    justify-items: center;
    text-align: center;
  }
  h1 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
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
    width: 100%; /* the centered card shrinks items — the row stays full-width */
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
  .back {
    justify-self: center;
    margin-top: var(--nt-space-4);
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
    text-decoration: none;
  }
  .back:hover {
    color: var(--text-primary);
  }
  .passkey-go:focus-visible,
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
  }
</style>
