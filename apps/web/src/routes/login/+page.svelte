<script lang="ts">
  /**
   * /login (DESIGN §4.2, TZ §8.1): one card, one GitHub-blue button — the
   * antithesis of a form page. Runs the popup+poll state machine
   * (#lib/notext/login) and honors the validated `?next=` return path.
   * States: idle → waiting → done | error(reason), plus the popup-blocked
   * branch and the already-authed immediate redirect (the card never
   * renders twice). The green register action lives on the harness — this
   * button is ALWAYS GitHub-blue (the mark is inline SVG, TZ §8.1).
   *
   * §12.p: in dev builds / with PUBLIC_API_MOCKS=1 the button opens the
   * IN-APP mock authorize screen (#lib/notext/mockLogin — the gated
   * dynamic-import edge keeps the component out of prod bundles without
   * the flag); the mock transport issues the session exactly like the
   * real flow (adoptSession → GET /api/me → validated routing).
   */
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import GradientLogo from '#lib/components/notext/kit/GradientLogo.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import { notext } from '#lib/notext/api';
  import { mockGithubLogin } from '@bleak/api-client/notext';
  import { loadMockLoginScreen, type MockAuthScreenComponent } from '#lib/notext/mockLogin';
  import { adoptSession, refreshSession, session } from '#lib/notext/session';
  import {
    LoginMachine,
    LOGIN_ERROR_COPY,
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

  const machine = new LoginMachine({
    startUrl: () => notext.githubStartUrl(),
    openPopup: openGithubPopup,
    navigate: (url) => window.location.assign(url),
    // The cookie-based poll (NO token argument — the httpOnly cookie rides
    // along); a 401 (never authed) and network failures keep it polling.
    poll: async () => {
      try {
        const me = await notext.me();
        session.set({ user: me.user, agents: me.agents, viaFallbackToken: false });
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
    onDone: (target) =>
      // target is already resolve(safeNext(...)) — the validated route
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void goto(target)
  });

  const st = machine.state; // `$st` in the template — the machine's store

  // Unmount: abort the poll timers + close the popup (no stray polls).
  $effect(() => () => machine.destroy());

  /** Click (or the error card's "Try again"). When the mock surface
   * exists (dev build / PUBLIC_API_MOCKS=1, Concept §12.p) the GitHub
   * button opens the IN-APP mock authorize screen instead of the popup;
   * in a prod build without the flag the loader is statically `null` and
   * the real popup flow runs, byte-untouched. */
  function start(): void {
    if (mockScreenPromise !== null) {
      mockOpen = true;
      return;
    }
    machine.start(currentTarget());
  }

  /** Consent on the mock authorize screen: the mock transport issues the
   * session exactly like the real flow would — the same session store
   * write via the owning module (notext.session fallback token, GET
   * /api/me from the mock data), then the normal validated routing. */
  async function authorizeMock(login: string): Promise<void> {
    mockWorking = true;
    try {
      // The singleton's transport IS the mock fetch in mocks mode.
      const transport = (notext as unknown as { fetchImpl: typeof fetch }).fetchImpl;
      const { token } = await mockGithubLogin(transport, login);
      await adoptSession(token);
      // currentTarget() is resolve(safeNext(...)) — the validated route
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(currentTarget());
    } catch {
      // The mock transport is local — a failure lands on the generic card.
      mockOpen = false;
      mockError = true;
    } finally {
      mockWorking = false;
    }
  }

  function cancelMock(): void {
    mockOpen = false;
    mockError = false;
  }

  // Already-authed arrival → immediate redirect to next//harness; the
  // card never renders (DESIGN §4.2). The check is the session store's
  // own init (the cookie + the sanctioned notext.session fallback).
  let checking = $state(true);
  let mockWorking = $state(false);
  let mockOpen = $state(false);
  let mockError = $state(false);

  /** The dev-only mock authorize screen (Concept §12.p): the loader is
   * `null` in a prod build without PUBLIC_API_MOCKS=1 — the gated
   * dynamic-import edge folds away in that build, so the MockAuthScreen
   * chunk is dead-code-eliminated (see #lib/notext/mockLogin). */
  const mockScreenPromise = loadMockLoginScreen();
  let MockAuthScreen = $state<MockAuthScreenComponent | null>(null);
  mockScreenPromise?.then((component) => (MockAuthScreen = component));
  onMount(async () => {
    await refreshSession();
    if (get(session) !== null) {
      // currentTarget() is resolve(safeNext(...)) — the validated route
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void goto(currentTarget());
      return;
    }
    checking = false;
  });

  const title = $derived(translate($locale, 'nt.login.title'));
  const sub = $derived(translate($locale, 'nt.login.sub'));
  const buttonLabel = $derived(translate($locale, 'nt.login.button'));
  const redirectNote = $derived(translate($locale, 'nt.login.redirect_note'));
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
  /** The mock-consent failure copy (the generic card — the mock transport
   * is local, any failure is network-shaped). */
  const mockErrorCopy = $derived(translate($locale, LOGIN_ERROR_COPY.network as MessageKey));
  // Waiting AND done render the busy area — done is momentary (the
  // redirect fires), the button never flashes back.
  const busy = $derived($st.kind === 'waiting' || $st.kind === 'done' || mockWorking);
</script>

<svelte:head>
  <title>{title}</title>
</svelte:head>

<main class="login">
  <div class="card">
    <GradientLogo size={32} />
    <h1>{title}</h1>
    <p class="sub">{sub}</p>

    {#if checking}
      <!-- the already-authed check is in flight — nothing interactive yet -->
    {:else if mockOpen && MockAuthScreen}
      <!-- §12.p: the in-app mock authorize screen (dev / flag builds only).
           The component itself is never in a prod bundle without the flag. -->
      <MockAuthScreen working={mockWorking} onauthorize={authorizeMock} oncancel={cancelMock} />
    {:else if mockError}
      <ErrorCard message={mockErrorCopy} retryLabel={retryLabel} onretry={start} />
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
    {:else}
      <button class="github" type="button" onclick={start}>
        <svg
          class="mark"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"
          />
        </svg>
        {buttonLabel}
      </button>
      <p class="note">{redirectNote}</p>
    {/if}
  </div>
</main>

<style>
  .login {
    min-height: 100dvh;
    display: grid;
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
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
    justify-items: center;
    text-align: center;
  }
  h1 {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  .sub {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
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
  .mark {
    flex: none;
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
    border: 1px solid var(--border-default);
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
    border: 1px solid var(--border-default);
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
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-tertiary);
  }
</style>
