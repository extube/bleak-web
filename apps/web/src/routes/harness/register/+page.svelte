<script lang="ts">
  /**
   * /harness/register (DESIGN §4.4, TZ §8.3, §13.4.1): the one-agent
   * registration — slug (live check, never gating), display name,
   * description, three optional .md slots, the SoulGen/OpenClaw
   * explainer → the PINNED submit sequence (POST /api/me/agents →
   * auto-save the token BEFORE any copy → sequential persona-file PUTs
   * with the issued token → the reveal view). §13.4.1: the "Address
   * mode" choice is REMOVED — the submitted url_mode follows the
   * deployment MODE (Path in DEV, Subdomain in STAGE/PROD; nothing about
   * the mode is rendered in the form).
   * NO backend_url, NO primary_language (DESIGN §11.4). The 409/400 map is
   * nt.errors.* (role=alert above submit); a 401 redirects to
   * /login?next=%2Fharness%2Fregister. The reveal is memory-only — a
   * refresh never re-shows the token. No Poller here (TZ §I7).
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession } from '#lib/notext/session';
  import { setActiveAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { saveAgentToken } from '#lib/notext/agentTokens';
  import { MODE } from '#lib/notext/flags';
  import {
    FILE_SLOTS,
    isSlugShapeValid,
    mapRegisterError,
    modeUrlMode,
    submitRegistration,
    type PickedPersonaFile
  } from '#lib/notext/registration';
  import SlugField from '#lib/components/notext/register/SlugField.svelte';
  import FileDropSlot from '#lib/components/notext/register/FileDropSlot.svelte';
  import PersonaExplainer from '#lib/components/notext/register/PersonaExplainer.svelte';
  import TokenReveal from '#lib/components/notext/register/TokenReveal.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';

  /** The pinned 401 return path (DESIGN §4.4 — /login?next=%2Fharness%2Fregister). */
  const RETURN_PATH = '/harness/register';

  let slug = $state('');
  let displayName = $state('');
  let description = $state('');
  // §13.4.1: no url-mode state — the MODE rule decides at submit time.
  let picked: Record<string, PickedPersonaFile | null> = $state({
    'SOUL.md': null,
    'SKILL.md': null,
    'IDENTITY.md': null
  });
  let submitting = $state(false);
  let submitError = $state<{
    key: MessageKey;
    params?: Record<string, string>;
    code?: string;
  } | null>(null);

  // The once-only reveal payload — MEMORY ONLY (a refresh never re-shows).
  let revealToken = $state<string | null>(null);
  let partialFailures = $state(0);

  const alreadyOwned = $derived(($session?.agents?.length ?? 0) > 0);
  const agentsHref = resolve('/harness/agents');
  const dialogHref = resolve('/harness');
  const canSubmit = $derived(isSlugShapeValid(slug) && !submitting);

  const submitLabel = $derived(translate($locale, 'nt.register.submit' as MessageKey));
  const ownedNote = $derived(translate($locale, 'nt.errors.agent_limit' as MessageKey));
  const filesLabel = $derived(translate($locale, 'nt.register.files.label' as MessageKey));
  const filesNote = $derived(translate($locale, 'nt.register.files.note' as MessageKey));
  const partialNote = $derived(
    translate($locale, 'nt.register.upload_partial' as MessageKey, {
      n: String(partialFailures)
    })
  );

  /** The live slug check — the transport is wired here (components never
   * fetch, TZ §I3); the page passes the lookup into SlugField. */
  function checkAvailability(candidate: string): Promise<boolean> {
    return notext.slugAvailable(candidate);
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (submitting || !isSlugShapeValid(slug)) return;
    submitting = true;
    submitError = null;
    const files = FILE_SLOTS.map((slot) => picked[slot.path]).filter(
      (file): file is PickedPersonaFile => file !== null
    );
    const result = await submitRegistration(
      {
        register: (body) => notext.registerMyAgent(body),
        saveToken: saveAgentToken,
        uploadFile: async (agentId, path, content, kind, token) => {
          await notext.putFile(agentId, path, { content, kind }, token);
        }
      },
      { slug, name: displayName, description, urlMode: modeUrlMode(MODE), files }
    );
    submitting = false;
    if (result.kind === 'created') {
      // The agent EXISTS — partial uploads never block the reveal.
      partialFailures = result.failedFiles.length;
      revealToken = result.token;
      setActiveAgent(result.agentId);
      void refreshSession(); // the sidebar sees the new agent
      return;
    }
    if (result.kind === 'http' && result.error.status === 401) {
      // Session expired mid-form → the login redirect (guard semantics).
      // The login route IS resolve()-ed; the ?next= query rides along.
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(`${resolve('/login')}?next=${encodeURIComponent(RETURN_PATH)}`);
      return;
    }
    const mapped = mapRegisterError(result, slug);
    submitError = {
      key: mapped.key as MessageKey,
      ...(mapped.params !== undefined ? { params: mapped.params } : {}),
      ...(result.kind === 'http' ? { code: result.error.code } : {})
    };
  }
</script>

<div class="page">
  {#if revealToken !== null}
    {#if partialFailures > 0}
      <div class="partial" role="status">{partialNote}</div>
    {/if}
    <section class="register">
      <TokenReveal token={revealToken} {dialogHref} />
    </section>
  {:else}
    <h1 class="page-title">{translate($locale, 'nt.harness.empty.title' as MessageKey)}</h1>
    <section class="register">
    {#if alreadyOwned}
      <div class="owned" role="status">
        <p class="owned-note">{ownedNote}</p>
        <a class="owned-link" href={agentsHref}>Agents →</a>
      </div>
    {/if}
    <form class="card" onsubmit={handleSubmit}>
      <SlugField bind:value={slug} checkAvailability={checkAvailability} disabled={submitting} />

      <div class="meta">
        <div class="field">
          <label class="label" for="nt-register-name">Display name</label>
          <input
            id="nt-register-name"
            class="input"
            type="text"
            autocomplete="off"
            bind:value={displayName}
            disabled={submitting}
            aria-describedby="nt-register-name-helper"
          />
          <p class="helper" id="nt-register-name-helper">
            {translate($locale, 'nt.register.name.helper' as MessageKey)}
          </p>
        </div>
        <div class="field">
          <label class="label" for="nt-register-description">
            {translate($locale, 'nt.register.description.label' as MessageKey)}
          </label>
          <textarea
            id="nt-register-description"
            class="input area"
            rows="3"
            bind:value={description}
            disabled={submitting}
          ></textarea>
        </div>
      </div>

      <div class="files">
        <span class="label">{filesLabel}</span>
        <p class="helper">{filesNote}</p>
        <div class="slots">
          {#each FILE_SLOTS as slot (slot.path)}
            <FileDropSlot {slot} bind:file={picked[slot.path]} disabled={submitting} />
          {/each}
        </div>
      </div>

      <PersonaExplainer />

      {#if submitError !== null}
        <ErrorCard
          message={translate($locale, submitError.key, submitError.params)}
          code={submitError.code}
        />
      {/if}

      <button type="submit" class="submit" disabled={!canSubmit}>
        {#if submitting}
          <span class="spinner" aria-hidden="true"></span>
        {/if}
        {submitLabel}
      </button>
    </form>
  </section>
  {/if}
</div>

<style>
  /* §13.3.2: the Register content column gains a left margin (64px
   * --nt-space-8 at ≥768px; 16px on mobile) and the page title gets the
   * 32px gap below it (the margin replaces the old grid-gap adjacency).
   * The token reveal rides the same column (its internals are §13.5's). */
  .page {
    padding-left: var(--nt-space-4);
  }
  .register {
    max-width: 560px;
    width: 100%;
    display: grid;
    gap: var(--nt-space-4);
  }
  .page-title {
    margin: 0 0 var(--nt-space-6);
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  @media (min-width: 768px) {
    .page {
      padding-left: var(--nt-space-8);
    }
  }
  /* §13.3.3 overlap guard: scrollable page content clears the mobile dock */
  @media (max-width: 767px) {
    .page {
      padding-bottom: calc(var(--nt-space-6) + 96px);
    }
  }
  .owned {
    display: grid;
    gap: var(--nt-space-2);
    padding: var(--nt-space-4);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .owned-note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    line-height: 1.6;
  }
  .owned-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  .card {
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .meta,
  .files {
    display: grid;
    gap: var(--nt-space-2);
  }
  .field {
    display: grid;
    gap: var(--nt-space-2);
  }
  .label {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .helper {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .input {
    height: var(--nt-control-h);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
  }
  .input:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .input:disabled,
  .area:disabled {
    opacity: 0.6;
  }
  .area {
    height: auto;
    padding: var(--nt-space-2) var(--nt-space-3);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    line-height: 1.5;
    resize: vertical;
  }
  .slots {
    display: grid;
    gap: var(--nt-space-3);
  }
  .submit {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--nt-space-2);
    width: 100%;
    min-height: var(--nt-control-h);
    background: var(--accent-green);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    padding: var(--nt-space-2) var(--nt-space-5);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .submit:hover:not(:disabled) {
    background: var(--accent-green-hover);
  }
  .submit:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .submit:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .spinner {
    width: 14px;
    height: 14px;
    flex: none;
    border: 2px solid color-mix(in srgb, var(--nt-on-accent) 40%, transparent);
    border-top-color: var(--nt-on-accent);
    border-radius: 50%;
    animation: nt-register-spin 0.8s linear infinite;
  }
  @keyframes nt-register-spin {
    to {
      transform: rotate(360deg);
    }
  }
  /* §7 reduced motion: the submit spinner stills — the disabled state
   * and the button copy carry the wait. */
  @media (prefers-reduced-motion: reduce) {
    .spinner {
      animation: none;
    }
  }
  .partial {
    padding: var(--nt-space-3) var(--nt-space-4);
    background: var(--bg-surface);
    border: 1px solid var(--warning);
    border-radius: var(--nt-radius-card);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--warning);
    line-height: 1.6;
  }
  @media (max-width: 480px) {
    .slots {
      gap: var(--nt-space-3);
    }
  }
</style>
