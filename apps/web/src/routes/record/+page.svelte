<script lang="ts">
  /**
   * /record (DESIGN §18.6, Concept §17.6 — the /harness/register page
   * implementation MOVED here, top-level OUTSIDE the harness shell: no
   * drawer, no guard — the standalone --bg-canvas page pattern's sibling;
   * the registration form itself rides the §13.3.2/§14.2.1 column below).
   *
   * The one-agent registration — slug (live check, never gating), agent
   * name, bio, three REQUIRED .md slots, the SoulGen/OpenClaw explainer →
   * the PINNED submit sequence (POST /api/me/agents → auto-save the token
   * BEFORE any copy → sequential persona-file PUTs with the issued token →
   * the reveal view). §13.4.1: the submitted url_mode follows the
   * deployment MODE (Path in DEV, Subdomain in STAGE/PROD). §13.4.2: the
   * files are REQUIRED. §13.4.3: the bio is hard-capped at 120 chars with
   * the live aria-hidden counter. The 409/400 map is nt.errors.*; a 401
   * redirects to /login?next=%2Frecord (the return literal updated with
   * the move, §18.6a). The reveal is memory-only — a refresh never
   * re-shows the token. The page wires no Poller of its own (TZ §I7) —
   * the UI24-02 intro block rides the ChatEmptyState rotation (the
   * pinned component exception).
   *
   * §18.6a accessibility by default: on mount the page runs
   * `refreshSession()` and reads the session store (the exact /login
   * pattern); `session === null` → the unauthenticated view (the full
   * agent form PLUS the extracted GithubSignInButton in the submit slot →
   * /login?next=%2Frecord), `session !== null` → the create-agent submit
   * button. While the check is in flight the form renders fully and the
   * ACTION SLOT is empty (a reserved row — no wrong-button flash).
   *
   * UI24-02 (Concept §26.1/§26.5): UNDER the page header, ABOVE the
   * form, the SAME block as the new-chat empty state (ChatEmptyState —
   * the pixel-agent mascot + the §26.1 caption + the 10 s rotating
   * questions) renders in BOTH auth states (Q2) as static page furniture:
   * `displayOnly` — the questions are inert (Q3: no send, no
   * accent-click, no focus steal), the block is an in-flow element with
   * CONSTANT surrounding spacing (the rotation never shifts the form),
   * and the copy comes from nt.record.block.text via
   * lib/notext/recordBlockCopy.ts (the /harness instance keeps its own
   * copy untouched). The page still wires no Poller of its own — the
   * rotation rides the component's pinned one (TZ §I7, the sanctioned
   * ChatEmptyState exception).
   *
   * §18.6b form survival: every form change persists the draft
   * (lib/notext/registerDraft.ts, key `notext.registerDraft` — the only
   * writer); the draft is restored BEFORE first render (the $state
   * initializers seed from it) and cleared ONLY after a successful agent
   * creation.
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession } from '#lib/notext/session';
  import { setActiveAgent } from '#lib/notext/activeAgent';
  import { notext } from '#lib/notext/api';
  import { saveAgentToken } from '#lib/notext/agentTokens';
  import { MODE } from '#lib/notext/flags';
  import {
    clearRegisterDraft,
    readRegisterDraft,
    saveRegisterDraft,
    type RegisterDraftFile
  } from '#lib/notext/registerDraft';
  import {
    BIO_MAX_CHARS,
    FILE_SLOTS,
    areFilesComplete,
    bioCounterState,
    isSlugShapeValid,
    mapRegisterError,
    modeUrlMode,
    submitRegistration,
    type PickedPersonaFile,
    type PersonaSlotPath
  } from '#lib/notext/registration';
  import SlugField from '#lib/components/notext/register/SlugField.svelte';
  import FileDropSlot from '#lib/components/notext/register/FileDropSlot.svelte';
  import PersonaExplainer from '#lib/components/notext/register/PersonaExplainer.svelte';
  import TokenReveal from '#lib/components/notext/register/TokenReveal.svelte';
  import GithubSignInButton from '#lib/components/notext/login/GithubSignInButton.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import ChatEmptyState from '#lib/components/notext/sessions/ChatEmptyState.svelte';
  import { recordBlockCaptionParts } from '#lib/notext/recordBlockCopy';

  /** The pinned 401 / sign-in return path (DESIGN §18.6a — /login?next=%2Frecord). */
  const RETURN_PATH = '/record';

  /** §18.6b: restore BEFORE first render — the draft seeds the initial
   * $state values (the lib/notext module is the only storage reader). */
  const restored = readRegisterDraft();
  let slug = $state(restored?.slug ?? '');
  let displayName = $state(restored?.name ?? '');
  let description = $state(restored?.description ?? '');
  let picked = $state<Record<string, PickedPersonaFile | null>>({
    'SOUL.md': restoreSlot(restored, 'SOUL.md'),
    'SKILL.md': restoreSlot(restored, 'SKILL.md'),
    'IDENTITY.md': restoreSlot(restored, 'IDENTITY.md')
  });

  /** Rebuild a PickedPersonaFile from the draft slice (the slot key IS the
   * path; the kind comes from FILE_SLOTS — the page's slot authority). */
  function restoreSlot(
    draft: ReturnType<typeof readRegisterDraft>,
    path: PersonaSlotPath
  ): PickedPersonaFile | null {
    const file = draft?.files[path];
    if (!file) return null;
    const slot = FILE_SLOTS.find((candidate) => candidate.path === path);
    if (!slot) return null;
    return { path: slot.path, kind: slot.kind, content: file.content, fileName: file.fileName, size: file.size };
  }

  let submitting = $state(false);
  let submitError = $state<{
    key: MessageKey;
    params?: Record<string, string>;
    code?: string;
  } | null>(null);
  // §13.4.2: submitting with any slot empty flags this — the inline alert
  // (role=alert, above the submit button) shows nt.register.files.required
  // and NO API call happens. Cleared as soon as all three slots are filled.
  let filesRequiredShown = $state(false);

  // The once-only reveal payload — MEMORY ONLY (a refresh never re-shows).
  let revealToken = $state<string | null>(null);
  let partialFailures = $state(0);

  // §18.6a: the session check is in flight until refreshSession() resolves —
  // the action slot stays EMPTY (a reserved row) for both audiences.
  let checkingSession = $state(true);
  onMount(async () => {
    await refreshSession();
    checkingSession = false;
  });

  const sessionReady = $derived(!checkingSession);
  const authenticated = $derived($session !== null);
  const alreadyOwned = $derived(($session?.agents?.length ?? 0) > 0);
  const agentsHref = resolve('/harness/agents');
  const dialogHref = resolve('/harness');
  const canSubmit = $derived(isSlugShapeValid(slug) && !submitting);

  const submitLabel = $derived(translate($locale, 'nt.register.submit' as MessageKey));
  const ownedNote = $derived(translate($locale, 'nt.errors.agent_limit' as MessageKey));
  const filesLabel = $derived(translate($locale, 'nt.register.files.label' as MessageKey));
  const filesNote = $derived(translate($locale, 'nt.register.files.note' as MessageKey));
  const filesRequiredNote = $derived(
    translate($locale, 'nt.register.files.required' as MessageKey)
  );
  const bioHelper = $derived(translate($locale, 'nt.register.bio.helper' as MessageKey));
  const counterText = $derived(
    translate($locale, 'nt.register.bio.counter' as MessageKey, {
      n: String(description.length)
    })
  );
  const counterState = $derived(bioCounterState(description.length));
  const partialNote = $derived(
    translate($locale, 'nt.register.upload_partial' as MessageKey, {
      n: String(partialFailures)
    })
  );

  // UI24-02 (Concept §26.1): the intro block's head/lead/outro parts —
  // the §26.1 verbatim copy split at the glue lead (Например: / For
  // example:); locale-reactive like the rest of the page copy.
  const blockParts = $derived(recordBlockCaptionParts($locale));

  // §13.4.2: completing all three slots clears the required alert.
  $effect(() => {
    if (areFilesComplete(picked)) filesRequiredShown = false;
  });

  // §18.6b: saved on EVERY form change (each field input and each slot
  // pick/clear) — best-effort, a write failure never blocks the form. The
  // draft survives navigation away; it is cleared ONLY on successful
  // creation (handleSubmit's `created` branch).
  $effect(() => {
    if (revealToken !== null) return; // the form is gone — the draft stays cleared
    const files: Record<PersonaSlotPath, RegisterDraftFile | null> = {
      'SOUL.md': null,
      'SKILL.md': null,
      'IDENTITY.md': null
    };
    for (const slot of FILE_SLOTS) {
      const file = picked[slot.path];
      files[slot.path] =
        file === null || file === undefined
          ? null
          : { content: file.content, fileName: file.fileName, size: file.size };
    }
    saveRegisterDraft({ slug, name: displayName, description, files });
  });

  /** The live slug check — the transport is wired here (components never
   * fetch, TZ §I3); the page passes the lookup into SlugField. */
  function checkAvailability(candidate: string): Promise<boolean> {
    return notext.slugAvailable(candidate);
  }

  /** §18.6a: the unauthenticated action — a plain client navigation to
   * /login?next=%2Frecord; the /login page runs its full existing machine
   * and safeNext routes back here on success. No session logic duplicated. */
  async function signIn(): Promise<void> {
    // The login route IS resolve()-ed; the ?next= query rides along.
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    await goto(`${resolve('/login')}?next=${encodeURIComponent(RETURN_PATH)}`);
  }

  async function handleSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (submitting || !isSlugShapeValid(slug)) return;
    const files = FILE_SLOTS.map((slot) => picked[slot.path]).filter(
      (file): file is PickedPersonaFile => file !== null
    );
    // §13.4.2: the files are REQUIRED — any empty slot blocks the submit
    // with the inline alert and NO API call (submit stays enabled while
    // the slug is shape-valid; no disabled-with-reason machinery).
    if (files.length < FILE_SLOTS.length) {
      filesRequiredShown = true;
      return;
    }
    filesRequiredShown = false;
    submitting = true;
    submitError = null;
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
      clearRegisterDraft(); // §18.6b: success is the clearing event
      partialFailures = result.failedFiles.length;
      revealToken = result.token;
      setActiveAgent(result.agentId);
      void refreshSession(); // the sidebar sees the new agent
      return;
    }
    if (result.kind === 'http' && result.error.status === 401) {
      // Session expired mid-form → the login redirect (guard semantics).
      // The return literal is '/record' (DESIGN §18.6a).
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
    <!-- UI24-02 (Concept §26.1): the SAME block as the new-chat empty
      * state — image + text + rotating questions — under the header,
      * ABOVE the form content, in BOTH auth states (Q2: it is static
      * page furniture of the form view). `displayOnly` makes the
      * questions INERT (Q3: no send, no accent-click, no focus steal)
      * and the root an in-flow block; the spacing around it is CONSTANT
      * (the .record-block rule below) and the rotation never shifts the
      * form (the faces grid's max-of-two heights). The copy is the
      * §26.1 verbatim text (nt.record.block.text). -->
    <div class="record-block">
      <ChatEmptyState
        head={blockParts.head}
        lead={blockParts.lead}
        outro={blockParts.outro}
        displayOnly
        onask={() => {}}
      />
    </div>
    <section class="register">
    {#if sessionReady && alreadyOwned}
      <div class="owned" role="status">
        <p class="owned-note">{ownedNote}</p>
        <a class="owned-link" href={agentsHref}>Agents →</a>
      </div>
    {/if}
    <form class="card" onsubmit={handleSubmit}>
      <SlugField bind:value={slug} checkAvailability={checkAvailability} disabled={submitting} />

      <div class="meta">
        <div class="field">
          <label class="label" for="nt-register-name">
            {translate($locale, 'nt.register.name.label' as MessageKey)}
          </label>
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
        <!-- §13.4.3: the Bio (API field `description` unchanged) — hard
             120-char cap + the live aria-hidden counter at the field's
             bottom-right corner; the helper line carries the limit for AT. -->
        <div class="field bio-field">
          <label class="label" for="nt-register-description">
            {translate($locale, 'nt.register.description.label' as MessageKey)}
          </label>
          <textarea
            id="nt-register-description"
            class="input area"
            rows="3"
            maxlength={BIO_MAX_CHARS}
            bind:value={description}
            disabled={submitting}
            aria-describedby="nt-register-bio-helper"
          ></textarea>
          <p class="helper" id="nt-register-bio-helper">{bioHelper}</p>
          <span
            class="counter"
            class:empty={counterState === 'empty'}
            class:normal={counterState === 'normal'}
            class:warn={counterState === 'warn'}
            class:danger={counterState === 'danger'}
            aria-hidden="true"
          >
            {counterText}
          </span>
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

      {#if filesRequiredShown}
        <!-- §13.4.2: the required-files alert — inline, above the submit
             button (announced once; no API call happened). -->
        <p class="files-required" role="alert">{filesRequiredNote}</p>
      {/if}

      {#if submitError !== null}
        <ErrorCard
          message={translate($locale, submitError.key, submitError.params)}
          code={submitError.code}
        />
      {/if}

      {#if !sessionReady}
        <!-- §18.6a: the session check is in flight — the ACTION SLOT is a
             reserved empty row (no wrong-button flash for either audience). -->
      {:else if !authenticated}
        <!-- §18.6a: the unauthenticated action — the extracted /login
             button; the sign-in round-trip preserves the form (the draft). -->
        <div class="sign-in">
          <GithubSignInButton onclick={signIn} />
        </div>
      {:else}
        <button type="submit" class="submit" disabled={!canSubmit}>
          {#if submitting}
            <span class="spinner" aria-hidden="true"></span>
          {/if}
          {submitLabel}
        </button>
      {/if}
    </form>
  </section>
  {/if}
</div>

<style>
  /* §14.2.1: the Register content column — 16px all round below 768px;
   * 64px left AND right + 32px top and bottom at ≥768px (right = left
   * per the owner). The §13.3.2 title gap stays on top of this. The
   * token reveal rides the same column (its internals are §13.5's). */
  .page {
    padding: var(--nt-space-4);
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
  /* UI24-02 (Concept §26.1): the intro block's CONSTANT spacing — the
   * §13.3.2 title gap (--nt-space-6) repeated BELOW the block, before
   * the form. CONSTANT only: the block itself is static page furniture
   * (rendered in both auth states), so its height is part of the
   * page's settled layout and the rotation never moves the form (the
   * faces grid keeps the max-of-two-heights cell). Disclosed constant:
   * the 32px gap below the block. */
  .record-block {
    margin: 0 0 var(--nt-space-6);
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      /* §23.4 + UI24-02 (§26.5): the WHOLE page column (title + intro
       * block + content) is capped and centered as one unit — the cap
       * composes through the ONE shared token (760px, the process
       * design decision disclosed in the amendment):
       * var(--nt-page-content-max). /record has no left panel, so the
       * rule centers it in the viewport; the intro block centers with
       * the page content (the component's own centered grid). Desktop-
       * only (mobile stays full-width, §14.2.1); no vertical-space
       * change (§13.3.1 pane scroll + the pass-2/5 margin pins stand). */
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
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
  /* §13.4.3: the bio field is the positioning context for the live
    * counter — absolutely placed at the field's bottom-right (8px inset,
    * 12px sans); the counter is decorative (aria-hidden; the helper line
    * carries the limit for AT). */
  .bio-field {
    position: relative;
  }
  .counter {
    position: absolute;
    right: 8px;
    bottom: 8px;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    line-height: 1.4;
    color: var(--text-secondary); /* normal state (the default) */
  }
  .counter.empty {
    color: var(--text-tertiary); /* decorative "0/120" on an empty field */
  }
  .counter.warn {
    color: var(--warning); /* ≤20 remaining */
  }
  .counter.danger {
    color: var(--danger); /* at exactly 120 */
  }
  /* §13.4.2: the required-files alert — inline above the submit button. */
  .files-required {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
    line-height: 1.5;
  }
  .slots {
    display: grid;
    gap: var(--nt-space-3);
  }
  .sign-in {
    /* §18.6a: the GitHub button occupies the SAME action slot as the
     * create button — full width, the same row rhythm. */
    display: grid;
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
