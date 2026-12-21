<script lang="ts">
  /**
   * /login (DESIGN §4.2, TZ §8.1): one borderless card, one GitHub-blue
   * button — the antithesis of a form page. Runs the popup+poll state
   * machine (#lib/notext/login) and honors the validated `?next=` return
   * path. States: idle → waiting → done | error(reason), plus the
   * popup-blocked branch and the already-authed immediate redirect (the
   * card never renders twice). The green register action lives on the
   * harness — this button is ALWAYS GitHub-blue (the mark is inline SVG,
   * TZ §8.1); the idle button is the extracted kit component (DESIGN
   * §18.6a — /record renders the same construction).
   *
   * §12.p→2026-12-03: in DEV mode (PUBLIC_NODE_ENV=DEV) the button opens
   * the IN-APP simulated GitHub authorize screen (#lib/notext/devLogin —
   * the gated dynamic-import edge keeps the component out of STAGE/PROD
   * bundles); the consent calls the hub's REAL, env-gated `POST
   * /api/auth/dev-login`, which issues a real session exactly like the
   * OAuth callback (adoptSession → GET /api/me → validated routing).
   * Without DEV the real popup flow runs, byte-untouched.
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import GithubSignInButton from '#lib/components/notext/login/GithubSignInButton.svelte';
  import GuestSignInButton from '#lib/components/notext/login/GuestSignInButton.svelte';
  import { notext } from '#lib/notext/api';
  import { stageGuestPasskeys } from '#lib/notext/guestPasskeys';
  import { saveAgentTokenPair, getAgentTokenPair } from '#lib/notext/agentTokens';
  import { loadDevLoginScreen, type DevAuthScreenComponent } from '#lib/notext/devLogin';
  import { adoptSession, refreshSession, session } from '#lib/notext/session';
  import ConsentGate from '#lib/components/notext/consent/ConsentGate.svelte';
  import { hasCurrentConsent, POLICY_VERSION } from '#lib/notext/consent';
  import type { OwnedAgent } from '@bleak/api-client/notext';
  import {
    LoginMachine,
    LOGIN_ERROR_COPY,
    acceptsNext,
    loginErrorReason,
    safeNext,
    type HarnessRoute,
    type LoginPopup
  } from '#lib/notext/login';

  /** The validated, resolved return target — read lazily at event time
   * (`?next=` outside ^/harness(/|$) falls back to /harness, TZ §I6). */
  function currentTarget(): string {
    return resolve(safeNext(page.url.searchParams.get('next')) as HarnessRoute);
  }

  /** The popup handle: window.open's Window + the ONE same-origin read of
   * the final body (error-detection pragmatics, TZ §8.1 — never blocking;
   * the poll is the source of truth for success). */
  function openGithubPopup(): LoginPopup | null {
    const win = window.open(notext.githubStartUrl(), 'notext-login', 'width=680,height=720');
    if (win === null) return null;
    return {
      get closed() {
        return win.closed;
      },
      close: () => win.close(),
      probeError: async () => {
        try {
          if (win.location.origin !== window.location.origin) return null; // mid-GitHub
          const text = win.document.body?.textContent ?? '';
          let code: string | null = null;
          try {
            code = (JSON.parse(text) as { error?: { code?: string } }).error?.code ?? null;
          } catch {
            return null; // not an error body (the success JSON / GitHub HTML)
          }
          return code === null ? null : loginErrorReason(code);
        } catch {
          return null; // cross-origin / unreadable → the generic card
        }
      }
    };
  }

  /** §25.3 login-token REUSE (supersedes §26.4's mint-per-login): after
   * `session.set` with ≥1 agent, run the reuse-or-mint decision for the
   * FIRST owned agent. An ACTIVE stored pair (its server id present in the
   * SESSION-ONLY list `GET /api/me/agents/{id}/tokens`) is REUSED — no
   * POST (the no-double-create invariant). An absent/revoked id, a null
   * id (legacy plaintext / imported / invalid shape) or no stored pair
   * mints (POST → the pair save REPLACES — exactly one stored pair per
   * agent, §26.3). The cross-check call FAILING → NO mint this login: a
   * transient failure must never produce a double-create (the next
   * successful login re-evaluates). BEST-EFFORT — a failure never breaks
   * the login; server tokens are never deleted by the browser. */
  async function reuseOrMintLoginToken(agents: OwnedAgent[]): Promise<void> {
    const first = agents[0];
    if (first === undefined) return;
    // §25.3.3: the tokens-list cross-check — only validatable pairs (a
    // pair with a server id) can be REUSED; the list carries no plaintext
    // to compare a null-id pair against.
    const pair = getAgentTokenPair(first.id);
    if (pair !== null && pair.id !== null) {
      try {
        const tokens = await notext.listAgentTokens(first.id); // NO bearer — the cookie flows
        const active = tokens.some((token) => token.id === pair.id);
        if (active) return; // REUSE: the pair is untouched, nothing saved
      } catch {
        return; // §25.3.5: the cross-check failed → conservative no-op
      }
    }
    try {
      const created = await notext.createAgentToken(first.id);
      saveAgentTokenPair(first.id, { token: created.token, id: created.id });
    } catch {
      /* best-effort: the mint is skipped, the login carries on */
    }
  }

  const machine = new LoginMachine({
    startUrl: () => openGithubStartUrl(),
    openPopup: openGithubPopup,
    navigate: (url) => window.location.assign(url),
    // The cookie-based poll (NO token argument — the httpOnly cookie rides
    // along); a 401 (never authed) and network failures keep it polling.
    poll: async () => {
      try {
        const me = await notext.me();
        session.set({ user: me.user, agents: me.agents, viaFallbackToken: false, demo: false });
        void reuseOrMintLoginToken(me.agents); // §25.3 — best-effort, never blocks the routing
        return true;
      } catch {
        return false;
      }
    },
    schedule: (fn, ms) => {
      const id = setTimeout(fn, ms);
      return () => clearTimeout(id);
    },
    now: () => Date.now(),
    onDone: () =>
      // the post-login destination (owner directive 2026-12-15): the
      // accepted ?next= or the agent-aware default (/record for an
      // unregistered user) — resolved NOW, when the session is set
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void goto(postLoginTarget())
  });

  /** The post-login destination (owner directive 2026-12-15): an
   * ACCEPTED `?next=` (a harness path or /record — acceptsNext) is
   * honored as-is; an ABSENT or out-of-scope next falls to the
   * agent-aware default: a user with no agent is not registered yet —
   * they land on /record (the create-agent form), a registered user on
   * /harness (the dialog). A demo session never reaches the
   * authenticated branches: /login treats demos as unauthenticated
   * (the sign-in card shows — the upgrade path; the old
   * bounce-to-/harness swallowed the login page). */
  function postLoginTarget(): string {
    const raw = page.url.searchParams.get('next');
    if (acceptsNext(raw)) return resolve(safeNext(raw) as HarnessRoute);
    if ((get(session)?.agents?.length ?? 0) === 0) return recordRoute;
    return currentTarget();
  }

  const recordRoute = resolve('/record');

  /* Task 246 (owner directive 2026-12-17): a legal-links block visible
   * BEFORE consent — the three dedicated document paths, the CURRENT
   * locale, each in a new tab (the login state stays intact). The hrefs
   * resolve inline in the template. */

  const st = machine.state; // `$st` in the template — the machine's store

  // Unmount: abort the poll timers + close the popup (no stray polls).
  $effect(() => () => machine.destroy());

  /** Click (or the error card's "Try again"). In DEV mode (the simulated
   * GitHub auth, owner directive 2026-12-03) the GitHub button opens the
   * IN-APP dev authorize screen; the loader is statically `null` in
   * STAGE/PROD and the real popup flow runs, byte-untouched. */
  function start(): void {
    if (devScreenPromise !== null) {
      devOpen = true;
      return;
    }
    machine.start(currentTarget());
  }

  /* Task 247 (compliance P0): the consent gate precedes the GitHub
   * sign-in — the button (and the DEV simulated authorize screen) render
   * only AFTER acceptance; the acceptance rides with the account-creating
   * request (the start URL `?consent=` param / the dev-login body). */
  let consentGiven = $state(hasCurrentConsent());

  // --- the guest entry (owner directive 2026-12-21) ----------------------

  let guestWorking = $state(false);
  let guestError = $state(false);

  /** The guest account creation: POST /api/auth/guest (the consent
   * rides, like every account-creating request) → the session is
   * adopted → the four passkeys are STAGED in-memory (never persisted —
   * the show-once custody) → the /login/guest page shows them once. */
  async function startGuest(): Promise<void> {
    guestWorking = true;
    guestError = false;
    try {
      const res = await notext.guestCreate(
        consentGiven ? { policy_version: POLICY_VERSION } : undefined
      );
      await adoptSession(res.token);
      stageGuestPasskeys({ login: res.user.login, passkeys: res.passkeys });
      await goto(resolve('/login/guest'));
    } catch {
      guestError = true;
    } finally {
      guestWorking = false;
    }
  }

  /** The passkey re-entry: a returning guest logs in with ONE saved
   * passkey — the standard session tail, the validated ?next= routing. */
  let passkeyInput = $state('');
  let passkeyWorking = $state(false);
  let passkeyError = $state(false);

  async function loginWithPasskey(event?: SubmitEvent): Promise<void> {
    event?.preventDefault();
    const pk = passkeyInput.trim();
    if (!pk || passkeyWorking) return;
    passkeyWorking = true;
    passkeyError = false;
    try {
      const res = await notext.passkeyLogin(pk);
      await adoptSession(res.token);
      // the agent-aware post-login destination (see postLoginTarget)
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(postLoginTarget());
    } catch {
      passkeyError = true;
    } finally {
      passkeyWorking = false;
    }
  }

  function openGithubStartUrl(): string {
    return notext.githubStartUrl(consentGiven ? POLICY_VERSION : undefined);
  }

  /** Consent on the dev authorize screen: the hub's REAL, env-gated
   * `POST /api/auth/dev-login` issues the session exactly like the real
   * OAuth callback would — the same session store write via the owning
   * module (notext.session fallback token), then GET /api/me (real data),
   * then the normal validated routing. NO client-side mocking: the
   * simulated step is the GitHub auth only. */
  async function authorizeDev(login: string): Promise<void> {
    devWorking = true;
    try {
      const { token } = await notext.devLogin(login, consentGiven ? POLICY_VERSION : undefined);
      await adoptSession(token);
      void reuseOrMintLoginToken(get(session)?.agents ?? []); // §25.3 — best-effort
      // the agent-aware post-login destination (see postLoginTarget)
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(postLoginTarget());
    } catch {
      // The hub refused the dev login (flag off / rate limit / bad
      // login): the generic card, with the server code when shaped.
      devOpen = false;
      devError = true;
    } finally {
      devWorking = false;
    }
  }

  function cancelDev(): void {
    devOpen = false;
    devError = false;
  }

  // Already-authed arrival → immediate redirect to next//harness; the
  // card never renders (DESIGN §4.2). The check is the session store's
  // own init (the cookie + the sanctioned notext.session fallback).
  let checking = $state(true);
  let devWorking = $state(false);
  let devOpen = $state(false);
  let devError = $state(false);

  /** The dev-only simulated GitHub authorize screen (DEV mode only):
   * the loader is `null` in STAGE/PROD — the gated dynamic-import edge
   * folds away there, so the DevAuthScreen chunk is dead-code-eliminated
   * (see #lib/notext/devLogin). */
  const devScreenPromise = loadDevLoginScreen();
  let DevAuthScreen = $state<DevAuthScreenComponent | null>(null);
  devScreenPromise?.then((component) => (DevAuthScreen = component));
  onMount(async () => {
    await refreshSession();
    // Already-authed arrival → immediate redirect (DESIGN §4.2) — but a
    // DEMO session is NOT authenticated here (owner directive
    // 2026-12-15): demos must see the GitHub sign-in card (the upgrade
    // path); the old bounce-to-/harness swallowed the login page.
    if (get(session) !== null && get(session)?.demo !== true) {
      // the agent-aware post-login destination (see postLoginTarget)
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void goto(postLoginTarget());
      return;
    }
    checking = false;
  });

  const title = $derived(translate($locale, 'nt.login.title'));
  const waitingLabel = $derived(translate($locale, 'nt.login.waiting'));
  const waitingHint = $derived(translate($locale, 'nt.login.waiting.hint'));
  const cancelLabel = $derived(translate($locale, 'nt.login.cancel'));
  const popupBlocked = $derived(translate($locale, 'nt.login.popup_blocked'));
  const openGithub = $derived(translate($locale, 'nt.login.popup_blocked.open'));
  const retryLabel = $derived(translate($locale, 'nt.login.retry'));
  const errorCopy = $derived.by(() => {
    const s = $st;
    return s.kind === 'error' ? translate($locale, LOGIN_ERROR_COPY[s.reason] as MessageKey) : '';
  });
  /** The dev-consent failure copy (the generic card — the dev login is
   * refused by the hub when the flag is off / rate-limited / bad login). */
  const devErrorCopy = $derived(translate($locale, LOGIN_ERROR_COPY.network as MessageKey));  // Waiting AND done render the busy area — done is momentary (the
  // redirect fires), the button never flashes back.
  const busy = $derived($st.kind === 'waiting' || $st.kind === 'done' || devWorking);
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<main class="login">
  <div class="card">
    <h1>{title}</h1>

    {#if checking}
      <!-- the already-authed check is in flight — nothing interactive yet -->
    {:else if devOpen && DevAuthScreen}
      <!-- DEV mode only: the in-app simulated GitHub authorize screen.
           The component itself is never in a STAGE/PROD bundle. -->
      <DevAuthScreen working={devWorking} onauthorize={authorizeDev} oncancel={cancelDev} />
    {:else if devError}
      <ErrorCard message={devErrorCopy} retryLabel={retryLabel} onretry={start} />
    {:else if $st.kind === 'popup-blocked'}
      <p class="notice">{popupBlocked}</p>
      <button class="default" type="button" onclick={() => machine.openSameWindow()}>
        {openGithub}
      </button>
    {:else if $st.kind === 'error'}
      <ErrorCard message={errorCopy} retryLabel={retryLabel} onretry={start} />
    {:else if busy}
      <!-- Waiting: disabled button + spinner, Cancel ghost, hint line —
           announced politely (DESIGN §4.2 a11y). -->
      <div class="waiting" aria-live="polite">
        <button class="github" type="button" disabled>
          <span class="spinner" aria-hidden="true"></span>
          {waitingLabel}
        </button>
        <button class="cancel" type="button" onclick={() => machine.cancel()}>
          {cancelLabel}
        </button>
        <p class="hint">{waitingHint}</p>
      </div>
    {:else if !consentGiven}
      <!-- task 247: the entry consent gate — precedes the account-creating
           request (the GitHub start URL / the dev login); the sign-in
           button renders only after acceptance. -->
      <ConsentGate onaccept={() => (consentGiven = true)} />
    {:else}
      <GithubSignInButton onclick={start} />
      <!-- Owner directive 2026-12-21: the guest entry — the WHITE button
           below the GitHub-blue one (the same kit construction); creates
           a FULL anonymous account with four passkeys (the show-once
           page follows the adoption). -->
      <div class="guest-zone">
        <GuestSignInButton onclick={startGuest} disabled={guestWorking || $st.kind === 'waiting'} />
        {#if guestError}
          <p class="guest-error" role="alert">
            {translate($locale, 'nt.guest.error' as MessageKey)}
          </p>
        {/if}
        <!-- The passkey re-entry: a returning guest logs in with ONE
             saved passkey (nothing is persisted server-side beyond the
             hashes). -->
        <form
          class="passkey"
          onsubmit={(e) => {
            e.preventDefault();
            void loginWithPasskey(e);
          }}
        >
          <input
            class="passkey-input"
            type="text"
            autocomplete="off"
            bind:value={passkeyInput}
            placeholder={translate($locale, 'nt.guest.pk.entry' as MessageKey)}
            aria-label={translate($locale, 'nt.guest.pk.entry' as MessageKey)}
          />
          <button class="passkey-go" type="submit" disabled={!passkeyInput.trim() || passkeyWorking}>
            {translate($locale, 'nt.guest.pk.login' as MessageKey)}
          </button>
        </form>
        {#if passkeyError}
          <p class="passkey-error" role="alert">
            {translate($locale, 'nt.guest.pk.invalid' as MessageKey)}
          </p>
        {/if}
      </div>
    {/if}
  </div>

  {#if !checking}
    <!-- Owner directive 2026-12-18: the legal documents live at the
         BOTTOM OF THE PAGE — below the card, page-level footer (not
         card furniture); the same three dedicated paths as /record,
         current locale, new tabs. -->
    <footer class="legal">
      <div class="legal-row">
        <a
          href={resolve('/docs/[name]/[locale]', { name: 'privacy', locale: $locale })}
          target="_blank"
          rel="noopener noreferrer">{translate($locale, 'lp.handle.privacy')}</a
        >
        <a
          href={resolve('/docs/[name]/[locale]', { name: 'terms', locale: $locale })}
          target="_blank"
          rel="noopener noreferrer">{translate($locale, 'lp.handle.terms')}</a
        >
        <a
          href={resolve('/docs/[name]/[locale]', { name: 'cookies', locale: $locale })}
          target="_blank"
          rel="noopener noreferrer">{translate($locale, 'lp.handle.cookies')}</a
        >
      </div>
    </footer>
  {/if}
</main>

<style>
  .login {
    min-height: 100dvh;
    display: grid;
    /* rows: the card fills + centers in row 1, the legal footer sits at
     * the viewport bottom in row 2 (the 2026-12-18 owner restyle) */
    grid-template-rows: 1fr auto;
    place-items: center;
    padding: var(--nt-space-6);
    background: var(--bg-canvas);
  }
  .card {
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
  /* GitHub-blue filled (DESIGN §2.4 — the green fill is reserved for
   * registration, never the sign-in action). */
  .github {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-2);
    width: 100%;
    min-height: var(--nt-control-h);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    padding: var(--nt-space-2) var(--nt-space-5);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .github:hover:not(:disabled) {
    filter: brightness(1.1);
  }
  .github:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .github:disabled {
    opacity: 0.8;
    cursor: default;
  }
  .spinner {
    width: 14px;
    height: 14px;
    flex: none;
    border: 2px solid color-mix(in srgb, var(--nt-on-accent) 40%, transparent);
    border-top-color: var(--nt-on-accent);
    border-radius: 50%;
    animation: nt-login-spin 0.8s linear infinite;
  }
  @keyframes nt-login-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* §7 reduced motion: the waiting spinner stills — the "Waiting for
   * GitHub…" copy (role="status") carries the state. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
  .waiting {
    width: 100%;
    display: grid;
    gap: var(--nt-space-3);
    justify-items: center;
  }
  .cancel {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    cursor: pointer;
  }
  .cancel:hover {
    color: var(--text-primary);
  }
  .cancel:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .hint {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  /* The popup-blocked degradation: inline notice + the same-window
   * default button (DESIGN §4.2). */
  .notice {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    line-height: 1.6;
  }
  .default {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--bg-overlay);
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .default:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .default:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* The legal-links block (owner directive 2026-12-18, the page-footer
   * move): quiet, secondary copy at the BOTTOM OF THE PAGE — below the
   * card, pinned to the viewport bottom by the .login row template. */
  .legal {
    grid-column: 1;
    justify-self: center;
    align-self: end;
    display: grid;
    gap: var(--nt-space-2);
    text-align: center;
  }
  .legal-row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
  }
  .legal-row a {
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .legal-row a:hover,
  .legal-row a:focus-visible {
    color: var(--text-primary);
  }
  /* --- the guest zone (owner directive 2026-12-21): the white guest
   * button + the passkey re-entry form, below the GitHub button. --- */
  .guest-zone {
    display: grid;
    gap: var(--nt-space-2);
  }
  .guest-error,
  .passkey-error {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    line-height: 1.5;
    color: var(--danger);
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
  .passkey-go:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
