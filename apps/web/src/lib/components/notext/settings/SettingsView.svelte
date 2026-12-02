<script lang="ts">
  /**
   * SettingsView (DESIGN §4.6, TZ §8.5): the connection cockpit — shared
   * by BOTH routes (/harness/settings and the /harness/token deep-link,
   * which renders in place with no redirect). Three panels in order:
   * token (custody: masked display, paste-restore, renew/revoke/forget)
   * → connection (live health, entry + token-change + manual only — no
   * idle polling) → subdomain (address + Agent Card URL).
   *
   * Custody (TZ §I4/§I5): tokens are read/written ONLY through
   * lib/notext/agentTokens; a token never appears in an error message,
   * a URL or a log. The renew flow auto-saves the fresh token (owning
   * module) BEFORE the §8.3 TokenReveal renders it once (a fresh reveal
   * per issuance — the copied-state resets). renew/revoke are
   * session-scoped: 401 → the store clears + the login redirect with
   * next; 404 → the gone copy + a me-refresh. The page-agnostic
   * TokenReveal receives pre-resolved hrefs (resolve() lives here).
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession } from '#lib/notext/session';
  import { activeAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import {
    getAgentToken,
    saveAgentToken,
    clearAgentToken
  } from '#lib/notext/agentTokens';
  import TokenPanel from './TokenPanel.svelte';
  import ConnectionPanel, { type ConnectionStatus } from './ConnectionPanel.svelte';
  import SubdomainPanel from './SubdomainPanel.svelte';
  import TokenReveal from '#lib/components/notext/register/TokenReveal.svelte';
  import type { NotextApiError, OwnedAgent } from '@bleak/api-client/notext';

  interface Props {
    /** /harness/token: scroll #token into view + focus the paste field
     * once; the URL stays as-is (RENDER, not redirect). */
    focusToken?: boolean;
  }

  let { focusToken = false }: Props = $props();

  const RETURN_PATH = '/harness/settings';
  const dialogHref = resolve('/harness');
  const settingsHref = resolve('/harness/settings');
  const registerHref = resolve('/harness/register');

  // --- i18n -----------------------------------------------------------------
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const noAgentLabel = $derived(translate($locale, 'nt.agents.no_agent' as MessageKey));
  const registerLabel = $derived(translate($locale, 'nt.harness.empty.button' as MessageKey));

  // --- agent resolution (the active selection, else the first owned) ------------
  const agents = $derived($session?.agents ?? []);
  const agent = $derived.by<OwnedAgent | null>(() => {
    if (agents.length === 0) return null;
    return agents.find((a) => a.id === $activeAgent) ?? agents[0] ?? null;
  });

  // --- token custody state (reads/writes only via agentTokens) ------------------
  /** Bumped after every custody mutation — re-reads the key + re-checks
   * the connection. */
  let tokenVersion = $state(0);
  const tokenPresent = $derived.by(() => {
    void tokenVersion; // re-read after save/renew/revoke/forget
    return agent !== null && getAgentToken(agent.id) !== null;
  });
  let serverInvalidated = $state(false);
  let revealToken = $state<string | null>(null);
  let saving = $state(false);
  let lifecycleError = $state<{ message: string; code: string } | null>(null);

  // reset the per-agent revoked flag when the selection changes
  $effect(() => {
    void agent?.id;
    serverInvalidated = false;
  });

  // --- paste-restore ------------------------------------------------------------
  function pasteSave(token: string): void {
    if (agent === null) return;
    saveAgentToken(agent.id, token); // the owning module validates again
    serverInvalidated = false; // a pasted token is a live one
    lifecycleError = null;
    tokenVersion += 1; // the connection re-checks (TZ §8.5)
  }

  // --- the shared error helpers (structural, no instanceof coupling) -------------
  function isApiError(error: unknown): error is NotextApiError {
    return (
      error instanceof Error &&
      error.name === 'NotextApiError' &&
      typeof (error as NotextApiError).status === 'number' &&
      typeof (error as NotextApiError).code === 'string'
    );
  }

  function isNetworkError(error: unknown): boolean {
    return error instanceof Error && error.name === 'NotextNetworkError';
  }

  /** The server's human message verbatim — NotextApiError composes
   * `notext-node <status> (<code>) on <endpoint>: <message>`; strip the
   * transport prefix so only the server's own text is shown. */
  function humanMessage(error: unknown): string {
    if (isNetworkError(error)) {
      return translate($locale, 'nt.common.error.generic' as MessageKey);
    }
    if (!isApiError(error)) {
      return translate($locale, 'nt.common.error.generic' as MessageKey);
    }
    const prefix = `notext-node ${error.status} (${error.code}) on ${error.endpoint}: `;
    return error.message.startsWith(prefix) ? error.message.slice(prefix.length) : error.message;
  }

  /** A session-scoped 401 mid-settings: clear the store + the login
   * redirect (guard semantics, TZ §I5). */
  function redirectToLogin(): void {
    session.set(null);
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    void goto(`${resolve('/login')}?next=${encodeURIComponent(RETURN_PATH)}`);
  }

  /** renew/revoke 404 → the gone copy + a me-refresh (the list self-heals). */
  function mapLifecycleError(error: unknown): void {
    if (isApiError(error) && error.status === 404) {
      lifecycleError = {
        message: translate($locale, 'nt.agents.danger.gone' as MessageKey),
        code: error.code
      };
      void refreshSession();
      return;
    }
    if (isApiError(error) && error.status === 401) {
      redirectToLogin();
      return;
    }
    lifecycleError = { message: humanMessage(error), code: isApiError(error) ? error.code : '' };
  }

  // --- the live lifecycle (TZ §8.5 — all LIVE, no disabled phase) ----------------
  async function renew(): Promise<void> {
    if (agent === null || saving) return;
    const agentId = agent.id;
    saving = true;
    lifecycleError = null;
    try {
      const token = await notext.renewAgentToken(agentId);
      saveAgentToken(agentId, token); // auto-save BEFORE the once-only reveal
      tokenVersion += 1;
      revealToken = token; // a fresh reveal → the copied-state resets
    } catch (error) {
      mapLifecycleError(error);
    } finally {
      saving = false;
    }
  }

  async function revoke(): Promise<void> {
    if (agent === null || saving) return;
    const agentId = agent.id;
    saving = true;
    lifecycleError = null;
    try {
      await notext.invalidateAgentToken(agentId); // 204, idempotent
      serverInvalidated = true; // the masked line flips; the local copy is dead
      tokenVersion += 1; // the connection re-checks (401 expected)
    } catch (error) {
      mapLifecycleError(error);
    } finally {
      saving = false;
    }
  }

  function forget(): void {
    if (agent === null) return;
    clearAgentToken(agent.id); // local only — NEVER the API
    serverInvalidated = false;
    tokenVersion += 1;
  }

  // --- connection (entry + token change + manual; NO idle polling) ---------------
  let connStatus = $state<ConnectionStatus>('loading');
  let checkedAt = $state<Date | null>(null);
  let checkSeq = 0;

  async function checkConnection(agentId: string): Promise<void> {
    const agentToken = getAgentToken(agentId); // read at call time (custody)
    const seq = ++checkSeq;
    if (agentToken === null) {
      connStatus = 'none';
      checkedAt = new Date();
      return;
    }
    connStatus = 'loading';
    try {
      await notext.getAgent(agentId, agentToken);
      if (seq !== checkSeq) return; // a newer check superseded this one
      connStatus = 'ok';
      checkedAt = new Date();
    } catch (error) {
      if (seq !== checkSeq) return;
      if (isApiError(error) && error.status === 401) connStatus = 'invalid';
      else if (isApiError(error) && error.status === 403) connStatus = 'suspended';
      else connStatus = 'error';
      checkedAt = new Date();
    }
  }

  $effect(() => {
    if (agent === null) return;
    const agentId = agent.id;
    void tokenVersion; // a token change re-checks
    void checkConnection(agentId);
  });

  // --- deep-link: scroll #token into view once (/harness/token) -------------------
  onMount(() => {
    if (!focusToken) return;
    document.getElementById('token')?.scrollIntoView({ block: 'start' });
  });
</script>

<div class="settings">
  {#if revealToken !== null}
    <!-- the §8.3 reveal (shared with registration/import): the token was
         already auto-saved by the owning module — shown ONCE here -->
    {#key revealToken}
      <TokenReveal token={revealToken} {dialogHref} {settingsHref} />
    {/key}
  {:else if $session === null}
    <p class="note">{loadingLabel}</p>
  {:else if agents.length === 0}
    <div class="no-agent">
      <p class="note">{noAgentLabel}</p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="register-link" href={registerHref}>{registerLabel}</a>
    </div>
  {:else if agent !== null}
    <TokenPanel
      {tokenPresent}
      {serverInvalidated}
      {saving}
      error={lifecycleError}
      onpaste={pasteSave}
      onrenew={() => void renew()}
      onrevoke={() => void revoke()}
      onforget={forget}
      focusPaste={focusToken}
    />
    <ConnectionPanel
      status={connStatus}
      {checkedAt}
      oncheck={() => void checkConnection(agent.id)}
    />
    <SubdomainPanel slug={agent.slug} />
  {/if}
</div>

<style>
  .settings {
    max-width: 640px;
    width: 100%;
    display: grid;
    gap: 16px;
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .no-agent {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .register-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  /* §7 focus discipline: every interactive element shows the focus ring */
  .register-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
</style>
