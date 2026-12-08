<script lang="ts">
  /**
   * SettingsView (DESIGN §4.6, §13.2, TZ §8.5; §18.3; §23.3): the
   * connection cockpit — shared by BOTH routes (/harness/settings and the
   * /harness/token deep-link, which renders in place with no redirect).
   * Panels in order: token (custody: masked display, Export/Import/
   * Restore/Revoke — the paste-restore field and the Forget button are
   * REMOVED per §13.2.2/§18.3d) → connection (live health, entry +
   * token-change + manual only — no idle polling) → security (owner
   * §24.3: the server-stored token list + mint/revoke; the Subdomain
   * card is REMOVED entirely — §23.3) → language → the Log out button
   * (§13.2.3–13.2.4).
   *
   * Custody (TZ §I4/§I5): tokens are read/written ONLY through
   * lib/notext/agentTokens; a token never appears in an error message, a
   * URL or a log. Export (§18.3a) downloads the stored token as a
   * browser-local Blob named `a2h_<slug>-<Date.now() ms>.txt` — an
   * explicit owner decision (the §12.u override): no network call, the
   * token never logged, never in URLs, on-screen masking unchanged.
   * Import (§18.3b) trims + validates the picked file's text with the
   * SAME client-side rule the former paste field used and saves into the
   * CURRENT agent's custody — NO token reveal (import is a restore, not
   * an issuance). The renew flow auto-saves the fresh token (owning
   * module) BEFORE the §8.3 TokenReveal renders it once (a fresh reveal
   * per issuance — the copied-state resets). renew/revoke are
   * session-scoped: 401 → the store clears + the login redirect with
   * next; 404 → the gone copy + a me-refresh. The page-agnostic
   * TokenReveal receives its pre-resolved href (resolve() lives here).
   *
   * The Security block (§23.3): server-state only — the three
   * listAgentTokens/createAgentToken/revokeAgentToken calls go out
   * WITHOUT any bearer (the httpOnly cookie session flows) and NO
   * custody/`a2h_` material ever reaches them (an a2h_ token cannot
   * mint). The minted plaintext lives in `minted` — memory-only, never
   * persisted, never logged, never a custody write; it dies with the
   * mount and is never displayed again after the Done dismissal. After
   * every revoke the list re-fetches and `tokenVersion` bumps so the
   * ConnectionPanel re-checks (the revoked token may be this browser's
   * own).
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession, logoutSession } from '#lib/notext/session';
  import { activeAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { getAgentToken, saveAgentToken } from '#lib/notext/agentTokens';
  import { tokenFileName, readImportedToken } from '#lib/notext/tokenFiles';
  import { clearChats } from '#lib/notext/chatState';
  import TokenPanel from './TokenPanel.svelte';
  import ConnectionPanel, { type ConnectionStatus } from './ConnectionPanel.svelte';
  import SecurityPanel from './SecurityPanel.svelte';
  import LanguageSetting from './LanguageSetting.svelte';
  import TokenReveal from '#lib/components/notext/register/TokenReveal.svelte';
  import type { AgentToken, NotextApiError, OwnedAgent, TokenCreated } from '@bleak/api-client/notext';

  interface Props {
    /** /harness/token: scroll #token into view + focus the Restore button
     * once; the URL stays as-is (RENDER, not redirect). */
    focusToken?: boolean;
  }

  let { focusToken = false }: Props = $props();

  const RETURN_PATH = '/harness/settings';
  const dialogHref = resolve('/harness');
  const loginHref = resolve('/login');
  const registerHref = resolve('/record');

  // --- i18n -----------------------------------------------------------------
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const noAgentLabel = $derived(translate($locale, 'nt.agents.no_agent' as MessageKey));
  const registerLabel = $derived(translate($locale, 'nt.harness.empty.button' as MessageKey));
  const logoutLabel = $derived(translate($locale, 'nt.shell.user.logout' as MessageKey));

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
    void tokenVersion; // re-read after save/import/renew/revoke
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

  // --- the Security block (§23.3 — server-state only; the three calls
  // --- carry NO bearer and NO custody/`a2h_` material: the cookie flows,
  // --- the backend's session middleware accepts the a2u_ session only) ---
  let securityTokens = $state<AgentToken[]>([]);
  let securityLoading = $state(true);
  /** Non-reactive per-mount once-flag: only the FIRST fetch shows the
   * loading note (re-fetches after mint/revoke update the rows in place). */
  let securityLoadedOnce = false;
  let securityError = $state<{ message: string; code: string } | null>(null);
  let securitySeq = 0;

  async function loadAgentTokens(agentId: string): Promise<void> {
    const seq = ++securitySeq;
    if (!securityLoadedOnce) securityLoading = true;
    try {
      const tokens = await notext.listAgentTokens(agentId); // NO bearer — the cookie flows
      if (seq !== securitySeq) return; // a newer fetch superseded this one
      securityTokens = tokens;
      securityError = null;
    } catch (error) {
      if (seq !== securitySeq) return;
      mapSecurityError(error);
    } finally {
      if (seq === securitySeq) {
        securityLoading = false;
        securityLoadedOnce = true;
      }
    }
  }

  /** The Security block's error mapping (§23.3 states): 401 → the login
   * redirect; 404 → the gone copy + a me-refresh (the list self-heals);
   * network/unexpected → the block's inline ErrorCard. */
  function mapSecurityError(error: unknown): void {
    if (isApiError(error) && error.status === 401) {
      redirectToLogin();
      return;
    }
    if (isApiError(error) && error.status === 404) {
      lifecycleError = {
        message: translate($locale, 'nt.agents.danger.gone' as MessageKey),
        code: error.code
      };
      void refreshSession();
      return;
    }
    securityError = { message: humanMessage(error), code: isApiError(error) ? error.code : '' };
  }

  /** The once-only mint reveal — memory-only: never persisted, never
   * logged, never a custody write (an extra token minted for another
   * agent/device must never overwrite this browser's connection token). */
  let minted = $state<TokenCreated | null>(null);
  let minting = $state(false);
  let revokingId = $state<string | null>(null);

  async function mintToken(): Promise<void> {
    if (agent === null || minting) return;
    const agentId = agent.id;
    minting = true;
    try {
      minted = await notext.createAgentToken(agentId); // plaintext ONCE; memory only
      await loadAgentTokens(agentId); // the new row appears; deletable via its id
    } catch (error) {
      mapSecurityError(error);
    } finally {
      minting = false;
    }
  }

  /** Direct revoke (no confirm) + refresh-on-delete: the list re-fetches
   * (the 204 is idempotent — an already-revoked/unknown id lands in the
   * same refreshed view) and tokenVersion bumps so the connection
   * re-checks. */
  async function revokeToken(tokenId: string): Promise<void> {
    if (agent === null || revokingId !== null) return;
    const agentId = agent.id;
    revokingId = tokenId;
    try {
      await notext.revokeAgentToken(agentId, tokenId); // NO bearer — cookie only
      tokenVersion += 1;
      await loadAgentTokens(agentId);
    } catch (error) {
      mapSecurityError(error);
    } finally {
      revokingId = null;
    }
  }

  $effect(() => {
    if (agent === null) return;
    const agentId = agent.id;
    void loadAgentTokens(agentId);
  });

  // --- §18.3a: Export token — the browser-local custody download (NO
  // --- network call, no saving flip; the §12.u owner-discipline override:
  // --- the token goes to a plaintext LOCAL file, never logged, never in
  // --- URLs — the object URL is a blob: reference, not token material).
  function exportToken(): void {
    if (agent === null) return;
    const token = getAgentToken(agent.id); // custody read via the owning module
    if (token === null) return; // the disabled button guards this
    const blob = new Blob([token], { type: 'text/plain' }); // the RAW token, nothing else
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = tokenFileName(agent.slug); // EXACTLY a2h_<slug>-<Date.now() ms>.txt
    anchor.click();
    URL.revokeObjectURL(url);
  }

  // --- §18.3b: Import token — the file-based successor of the removed
  // --- paste field. Trim + validate with the SAME client-side rule
  // --- (readImportedToken → AGENT_TOKEN_RE), save via saveAgentToken
  // --- (the custody module validates again and is the only writer).
  // --- NO token reveal (import is a restore, not an issuance), no toast
  // --- — the masked row + the connection re-check carry the feedback.
  // --- The active agent is NOT changed by an import.
  function importToken(text: string): 'saved' | 'invalid' {
    if (agent === null) return 'invalid';
    const token = readImportedToken(text);
    if (token === null || !saveAgentToken(agent.id, token)) return 'invalid';
    tokenVersion += 1; // the masked row + the connection panel re-check update
    return 'saved';
  }

  // --- log out (§13.2.4): exactly the sidebar logout flow — POST
  // --- /api/auth/logout + clear the local session state → /login. No
  // --- confirm (session-level, non-destructive); logoutSession never
  // --- traps the user on an API failure. -------------------------------
  async function logout(): Promise<void> {
    await logoutSession();
    clearChats(); // the chats store dies with the session
    void goto(loginHref);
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
  // (the focus itself moved to the Restore button — TokenPanel focusRenew)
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
      <TokenReveal token={revealToken} {dialogHref} />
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
      onexport={exportToken}
      onimport={importToken}
      onrenew={() => void renew()}
      onrevoke={() => void revoke()}
      focusRenew={focusToken}
    />
    <ConnectionPanel
      status={connStatus}
      {checkedAt}
      oncheck={() => void checkConnection(agent.id)}
    />
    <SecurityPanel
      tokens={securityTokens}
      loading={securityLoading}
      error={securityError}
      {minted}
      busy={minting || revokingId !== null}
      {revokingId}
      onmint={() => void mintToken()}
      onrevoke={(tokenId) => void revokeToken(tokenId)}
      ondismiss={() => (minted = null)}
    />
    <LanguageSetting />
    <div class="logout-row">
      <button type="button" class="btn logout" aria-label={logoutLabel} onclick={() => void logout()}>
        {logoutLabel}
      </button>
    </div>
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
  /* §13.2.4: the Log out button — the default bordered §2.4 button, at
     the very bottom of the column */
  .logout-row {
    display: flex;
    justify-content: flex-start;
  }
  .btn.logout {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: transparent;
    border: 1px solid var(--border-default);
    color: var(--text-primary);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .btn.logout:hover {
    background: var(--bg-overlay);
  }
  .btn.logout:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
