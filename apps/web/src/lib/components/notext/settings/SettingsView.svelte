<script lang="ts">
  /**
   * SettingsView (DESIGN §4.6; §26.2–§26.4): the connection cockpit —
   * shared by BOTH routes (/harness/settings and the /harness/token
   * deep-link, which renders in place with no redirect). Panels in order:
   * tokens (the server-stored token list: masked rows, import + "+" mint
   * in the head, confirm-guarded delete, the once-only mint reveal) →
   * connection (live health, entry + token-change + manual only — no idle
   * polling) → the Log out button. The legacy "Agent token"
   * custody panel is DELETED (§26.2): the custody pair is written by the
   * owning module at registration/import/mint — no custody UI controls
   * remain (the legacy renew/invalidate endpoints keep their server
   * semantics with NO UI controls).
   *
   * Custody (TZ §I4/§I5): tokens are read/written ONLY through
   * lib/notext/agentTokens — now the ONE `{token, id}` pair per agent
   * (§26.3): mint saves the full pair (id from the 201), import saves the
   * plaintext with an unknown id (id: null), and every save REPLACES the
   * old pair. A token never appears in an error message, a URL or a log.
   * Import (§26.2) trims + validates the picked file's text with the
   * SAME client-side rule (readImportedToken → AGENT_TOKEN_RE) and saves
   * into the CURRENT agent's custody — NO token reveal (import is a
   * restore, not an issuance). The minted plaintext lives in `minted` —
   * memory-only, never persisted beyond the pair custody write (the
   * token itself is in the pair), never logged; it dies with the mount
   * and is never displayed again after the Done dismissal.
   *
   * The Tokens block (§26.2): server-state only — the three
   * listAgentTokens/createAgentToken/revokeAgentToken calls go out
   * WITHOUT any bearer (the httpOnly cookie session flows) and NO
   * custody/`a2h_` material ever reaches them (an a2h_ token cannot
   * mint). After every delete the list re-fetches and re-sorts (the
   * current row back on top) and `tokenVersion` bumps so the
   * ConnectionPanel re-checks (the revoked token may be this browser's
   * own).
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession, logoutSession } from '#lib/notext/session';
  import AccountDangerZone from '#lib/components/notext/settings/AccountDangerZone.svelte';
  import { activeAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import {
    getAgentToken,
    getAgentTokenPair,
    saveAgentTokenPair,
    maskAgentLine
  } from '#lib/notext/agentTokens';
  import { readImportedToken } from '#lib/notext/tokenFiles';
  import { clearSessions } from '#lib/notext/chatState';
  import ConnectionPanel, { type ConnectionStatus } from './ConnectionPanel.svelte';
  import TokensPanel from './TokensPanel.svelte';
  import type { AgentToken, NotextApiError, OwnedAgent, TokenCreated } from '@bleak/api-client/notext';

  interface Props {
    /** /harness/token: scroll the Tokens block (#tokens) into view + focus
     * its Import action once; the URL stays as-is (RENDER, not redirect). */
    focusToken?: boolean;
    /** The session-exit block (the Log out button + the account danger
     * zone). ON by default; the /profile/account/tokens page mounts the
     * view with it OFF — the Log out button lives in the /profile hub's
     * session-exit block and the danger zone in /profile/account/more
     * (owner directive 2026-12-21). */
    sessionExit?: boolean;
  }

  let { focusToken = false, sessionExit = true }: Props = $props();

  const RETURN_PATH = '/profile/account/tokens';
  const registerHref = resolve('/record');

  // --- i18n -----------------------------------------------------------------
  const loadingLabel = $derived(translate($locale, 'nt.common.loading' as MessageKey));
  const noAgentLabel = $derived(translate($locale, 'nt.agents.no_agent' as MessageKey));
  const registerLabel = $derived(translate($locale, 'nt.harness.empty.button' as MessageKey));
  const logoutLabel = $derived(translate($locale, 'nt.shell.user.logout' as MessageKey));
  // UI26-02 (§26.3.1): the logout row's description footer.
  const logoutDesc = $derived(translate($locale, 'nt.settings.logout.desc' as MessageKey));

  // --- agent resolution (the active selection, else the first owned) ------------
  const agents = $derived($session?.agents ?? []);
  const agent = $derived.by<OwnedAgent | null>(() => {
    if (agents.length === 0) return null;
    return agents.find((a) => a.id === $activeAgent) ?? agents[0] ?? null;
  });

  // --- token custody state (reads/writes only via agentTokens) ------------------
  /** Bumped after every custody mutation — re-reads the pair + re-checks
   * the connection. */
  let tokenVersion = $state(0);
  /** The browser-stored pair's id (the CURRENT row — the Tokens block
   * highlights + sorts it top); null when none/legacy/imported. */
  const currentTokenId = $derived.by<string | null>(() => {
    void tokenVersion; // re-read after import/mint/delete
    if (agent === null) return null;
    return getAgentTokenPair(agent.id)?.id ?? null;
  });
  /** The CONSTANT masked line (a2h_ + dots) — built here from the owning
   * custody module; the Tokens panel never imports it. */
  const maskedLine = $derived(maskAgentLine());
  /** UI26-02 (§26.3.2/§26.3.3): the block's agent's STORED custody pair
   * token (read via the owning custody module; the panel never touches
   * storage). null = no stored pair → the panel shows the Issue-token
   * body instead of the list and never renders the Export button. */
  const storedToken = $derived.by<string | null>(() => {
    void tokenVersion; // re-read after import/mint/delete
    if (agent === null) return null;
    return getAgentTokenPair(agent.id)?.token ?? null;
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

  /** The Tokens block's error mapping (§26.2 states): 401 → the login
   * redirect; 404 → the gone copy + a me-refresh (the list self-heals);
   * network/unexpected → the block's inline ErrorCard. */
  function mapSecurityError(error: unknown): void {
    if (isApiError(error) && error.status === 401) {
      redirectToLogin();
      return;
    }
    if (isApiError(error) && error.status === 404) {
      securityError = {
        message: translate($locale, 'nt.agents.danger.gone' as MessageKey),
        code: error.code
      };
      void refreshSession();
      return;
    }
    securityError = { message: humanMessage(error), code: isApiError(error) ? error.code : '' };
  }

  /** The once-only mint reveal — the plaintext is memory-only (never
   * logged, never re-displayed after dismissal); the CUSTODY write is
   * the pair (§26.3): the minted token + its id REPLACE the old pair
   * (exactly one saved pair per agent). */
  let minted = $state<TokenCreated | null>(null);
  let minting = $state(false);
  let revokingId = $state<string | null>(null);

  async function mintToken(): Promise<void> {
    if (agent === null || minting) return;
    const agentId = agent.id;
    minting = true;
    securityError = null;
    try {
      minted = await notext.createAgentToken(agentId); // plaintext ONCE; memory only
      saveAgentTokenPair(agentId, { token: minted.token, id: minted.id }); // the pair replaces the old one
      tokenVersion += 1; // the connection re-checks with the fresh token
      await loadAgentTokens(agentId); // the new row appears; deletable via its id
    } catch (error) {
      mapSecurityError(error);
    } finally {
      minting = false;
    }
  }

  /** Confirm-guarded delete (the panel owns the ConfirmDialog) +
   * refresh-on-delete: the list re-fetches and re-sorts (the 204 is
   * idempotent — an already-revoked/unknown id lands in the same
   * refreshed view) and tokenVersion bumps so the connection re-checks. */
  async function revokeToken(tokenId: string): Promise<void> {
    if (agent === null || revokingId !== null) return;
    const agentId = agent.id;
    revokingId = tokenId;
    securityError = null;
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

  // --- §26.2: Import token — the file-based custody restore. Trim +
  // --- validate with the SAME client-side rule (readImportedToken →
  // --- AGENT_TOKEN_RE), save via saveAgentTokenPair (the custody module
  // --- validates again and is the only writer) — the file carries the
  // --- plaintext ONLY, so the pair's id is UNKNOWN (id: null). NO token
  // --- reveal (import is a restore, not an issuance), no toast — the
  // --- refreshed rows + the connection re-check carry the feedback.
  // --- The active agent is NOT changed by an import.
  function importToken(text: string): 'saved' | 'invalid' {
    if (agent === null) return 'invalid';
    const token = readImportedToken(text);
    if (token === null) return 'invalid';
    if (!saveAgentTokenPair(agent.id, { token, id: null })) return 'invalid';
    tokenVersion += 1; // the current-row + connection re-reads bump
    return 'saved';
  }

  // --- log out (§13.2.4): POST /api/auth/logout + clear the local
  // --- session state → the landing (/). No confirm (session-level,
  // --- non-destructive); logoutSession never traps the user on an API
  // --- failure. -------------------------------
  async function logout(): Promise<void> {
    await logoutSession();
    clearSessions(); // the sessions store dies with the session
    void goto(resolve('/'));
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

  // --- deep-link: scroll the Tokens block (#tokens) into view once
  // --- (/harness/token); the focus itself moved to the block's Import
  // --- action (TokensPanel focusImport)
  onMount(() => {
    if (!focusToken) return;
    document.getElementById('tokens')?.scrollIntoView({ block: 'start' });
  });
</script>

<div class="settings">
  {#if $session === null}
    <p class="note">{loadingLabel}</p>
  {:else if agents.length === 0}
    <div class="no-agent">
      <p class="note">{noAgentLabel}</p>
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="register-link" href={registerHref}>{registerLabel}</a>
    </div>
  {:else if agent !== null}
    <TokensPanel
      tokens={securityTokens}
      currentId={currentTokenId}
      masked={maskedLine}
      loading={securityLoading}
      error={securityError}
      {minted}
      busy={minting || revokingId !== null}
      {revokingId}
      onmint={() => void mintToken()}
      ondelete={(tokenId) => void revokeToken(tokenId)}
      onimport={importToken}
      ondismiss={() => (minted = null)}
      {storedToken}
      exportSlug={agent.slug}
      focusImport={focusToken}
    />
    <ConnectionPanel
      status={connStatus}
      {checkedAt}
      oncheck={() => void checkConnection(agent.id)}
    />
    {#if sessionExit}
      <div class="logout-row">
        <button type="button" class="btn logout" aria-label={logoutLabel} onclick={() => void logout()}>
          {logoutLabel}
        </button>
        <!-- UI26-02 (§26.3.1): the row's description footer — purely
             additive, below the button -->
        <p class="block-desc">{logoutDesc}</p>
      </div>
      <!-- task 249 (compliance P0): the account danger zone — the data
           export + the irreversible account deletion (typed confirmation,
           full local cleanup, landing redirect). -->
      {#if $session !== null}
        <AccountDangerZone login={$session.user?.login ?? ''} />
      {/if}
    {/if}
  {/if}
</div>

<style>
  .settings {
    /* §26.5 completion (owner directive 2026-12-09): the block fills the
     * shared page column — the old 640px inner cap is retired so the
     * settings blocks render the SAME width as the agents/record blocks
     * on the computer; the phone keeps the full-width adaptable block. */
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
     the very bottom of the column. UI26-02 (§26.3.1): the row grew the
     description footer below the button (grid, purely additive). */
  .logout-row {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
  }
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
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
