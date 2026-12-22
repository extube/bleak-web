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
   * UI24-02 (Concept §26.1/§26.5 → §30, pass 13): UNDER the page header,
   * ABOVE the form, the SAME block as the new-chat empty state
   * (ChatEmptyState — the pixel-agent mascot + the §30.1 caption + the
   * 10 s rotating REAL agent addresses) renders in BOTH auth states
   * (Q2) as static page furniture: `displayOnly` keeps ONLY its layout
   * semantics (§27.2.4 — the faces are navigation links now, NOT
   * disabled controls; nothing is ever sent — `onask` stays a no-op),
   * the block is an in-flow element with CONSTANT surrounding spacing
   * (the rotation never shifts the form), the copy comes from
   * nt.record.block.text via lib/notext/recordBlockCopy.ts, and the
   * faces rotate over the PUBLIC AGENT DIRECTORY: the page fetches it
   * ONCE on mount alongside refreshSession() (`notext.listAgents()` —
   * already public, auth-free) into a $state slug array (TZ §I3 — the
   * component never fetches); failure → the array stays empty and the
   * rotator renders NO faces (no fallback, no retry — owner directive).
   * The page still wires no Poller of its own — the rotation rides the
   * component's pinned one (TZ §I7, the sanctioned ChatEmptyState
   * exception).
   *
   * §18.6b form survival: every form change persists the draft
   * (lib/notext/registerDraft.ts, key `notext.registerDraft` — the only
   * writer); the draft is restored BEFORE first render (the $state
   * initializers seed from it) and cleared ONLY after a successful agent
   * creation.
   *
   * §25.2 (owner §28.1): the OPTIONAL Contacts field sits ABOVE the Bio —
   * one input by default, add-another below (cap 10 = the server
   * maxItems), a trash-bin icon per row, the 64-char client cap with the
   * per-row aria-hidden counter, and the verbatim disclaimer below. It
   * NEVER gates submission; the payload rides submitRegistration (trimmed
   * rows, explicit kind on every item incl. "other", the key OMITTED when
   * nothing survives); a 400 bad_request naming contacts[i] renders the
   * server's text next to the offending row; a 5xx shows the generic card
   * with NO auto-retry. The rows join the register draft (survive step
   * navigation, cleared on success).
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession, adoptSession } from '#lib/notext/session';
  import { hasCurrentConsent, POLICY_VERSION } from '#lib/notext/consent';
  import ConsentGate from '#lib/components/notext/consent/ConsentGate.svelte';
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
    CONTACT_MAX_CHARS,
    CONTACT_MAX_ITEMS,
    FILE_SLOTS,
    areFilesComplete,
    bioCounterState,
    contactRows,
    isSlugShapeValid,
    mapContactRowError,
    mapRegisterError,
    modeUrlMode,
    submitRegistration,
    type PickedPersonaFile,
    type PersonaSlotPath
  } from '#lib/notext/registration';
  import { registrationFailure, type RegistrationResult } from '#lib/notext/registration';
  import SlugField from '#lib/components/notext/register/SlugField.svelte';
  import FileDropSlot from '#lib/components/notext/register/FileDropSlot.svelte';
  import PersonaExplainer from '#lib/components/notext/register/PersonaExplainer.svelte';
  import TokenReveal from '#lib/components/notext/register/TokenReveal.svelte';
  import GithubSignInButton from '#lib/components/notext/login/GithubSignInButton.svelte';
  import GuestSignInButton from '#lib/components/notext/login/GuestSignInButton.svelte';
  import { stageGuestPasskeys } from '#lib/notext/guestPasskeys';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import ChatEmptyState from '#lib/components/notext/sessions/ChatEmptyState.svelte';
  // 2026-12-10 owner request (round 2): the intro block's image is the
  // surfing agent artwork — imported for the hashed asset URL (the asset
  // is trimmed to its content); 384px = the owner's 2× scale
  import surfAgent from '#lib/assets/surf-agent.png';
  import { recordBlockCaptionParts } from '#lib/notext/recordBlockCopy';

  /** The pinned 401 / sign-in return path (DESIGN §18.6a — /login?next=%2Frecord). */
  const RETURN_PATH = '/record';

  /** §18.6b: restore BEFORE first render — the draft seeds the initial
   * $state values (the lib/notext module is the only storage reader). */
  const restored = readRegisterDraft();
  let slug = $state(restored?.slug ?? '');
  let displayName = $state(restored?.name ?? '');
  let description = $state(restored?.description ?? '');
  // §25.2: the contacts rows — restored from the draft (lenient read);
  // ONE blank row by default, never fewer than one rendered.
  let contacts = $state<string[]>(restoreContactRows(restored));
  let picked = $state<Record<string, PickedPersonaFile | null>>({
    'SOUL.md': restoreSlot(restored, 'SOUL.md'),
    'SKILL.md': restoreSlot(restored, 'SKILL.md'),
    'IDENTITY.md': restoreSlot(restored, 'IDENTITY.md')
  });

  /** §25.2: the contacts rows from the draft (optional, ≤10 strings of ≤64
   * chars, lenient read in the custody module); empty/absent → the single
   * blank default row. */
  function restoreContactRows(restored: ReturnType<typeof readRegisterDraft>): string[] {
    const rows = restored?.contacts;
    return rows !== undefined && rows.length > 0 ? rows : [''];
  }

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

  // §25.2: per-row server errors from a 400 bad_request naming contacts[i]
  // — one entry per UI row (null = no error); the server's human text
  // renders NEXT TO THE OFFENDING ROW (role="alert" under its input).
  // Add/remove/submit always re-align it with the current rows.
  let contactRowErrors = $state<(string | null)[]>([]);

  // The once-only reveal payload — MEMORY ONLY (a refresh never re-shows).
  let revealToken = $state<string | null>(null);
  let partialFailures = $state(0);

  // §18.6a: the session check is in flight until refreshSession() resolves —
  // the action slot stays EMPTY (a reserved row) for both audiences.
  let checkingSession = $state(true);
  // §27.3 (pass 13): the PUBLIC agent directory — fetched ONCE on mount
  // alongside the session refresh (the page-wired transport, TZ §I3);
  // the slugs drive the agents-variant rotator. Failure → the array
  // stays empty: NO faces render, no fallback, no retry (owner
  // directive — the directory is display-only).
  let directoryAgents = $state<readonly string[]>([]);
  onMount(async () => {
    void notext
      .listAgents()
      .then((agents) => {
        directoryAgents = agents.map((agent) => agent.slug);
      })
      .catch(() => {}); // failed fetch → the empty array stands
    await refreshSession();
    checkingSession = false;
  });

  const sessionReady = $derived(!checkingSession);
  const authenticated = $derived($session !== null);
  // A DEMO session (owner directive 2026-12-15) is NOT a registrant: it
  // cannot submit (the demo 403) — the action slot renders the SAME
  // two buttons as the anonymous state. Without this the demo visitor
  // saw the green «Создать агента», got 403 → /login → back to
  // /record → 403 → … an infinite loop (owner report 2026-12-21).
  const isDemo = $derived($session?.demo === true);
  const canRegister = $derived(!authenticated || isDemo);
  // task 247 (compliance P0): the consent gate before the create-agent
  // submit (the account-creating POST); the gate records the acceptance.
  let consentGiven = $state(hasCurrentConsent());
  // Demo sessions (2026-12-15) always own the hidden sandbox agent —
  // that must NOT read as "already owned": a demo is here to create a
  // REAL agent (after the GitHub sign-in the 403 branch below enforces).
  const alreadyOwned = $derived(
    $session?.demo !== true && ($session?.agents?.length ?? 0) > 0
  );
  const agentsHref = resolve('/profile/agent');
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
  // the §13.4.3 bio-counter pattern, 2026-12-10 owner request: the Agent
  // name field carries a live {n}/48 counter (48 = the hard client cap)
  const NAME_MAX_CHARS = 48;
  const nameCounterText = $derived(
    translate($locale, 'nt.register.name.counter' as MessageKey, {
      n: String(displayName.length)
    })
  );
  const nameCounterState = $derived(
    displayName.length >= NAME_MAX_CHARS
      ? 'danger'
      : NAME_MAX_CHARS - displayName.length <= 8
        ? 'warn'
        : displayName === ''
          ? 'empty'
          : 'normal'
  );
  const partialNote = $derived(
    translate($locale, 'nt.register.upload_partial' as MessageKey, {
      n: String(partialFailures)
    })
  );

  // UI24-02 / §30 (pass 13): the intro block's head/lead/outro parts —
  // the §30.1 verbatim copy split at the glue lead (Например: / For
  // example:), the {link} slot collapsed (the rotator occupies it);
  // locale-reactive like the rest of the page copy.
  const blockParts = $derived(recordBlockCaptionParts($locale));

  // §25.2: the Contacts field's copy (nt.register.contacts.* — §25.4).
  const contactsLabel = $derived(translate($locale, 'nt.register.contacts.label' as MessageKey));
  const contactsPlaceholder = $derived(
    translate($locale, 'nt.register.contacts.placeholder' as MessageKey)
  );
  const contactsAdd = $derived(translate($locale, 'nt.register.contacts.add' as MessageKey));
  const contactsRemove = $derived(translate($locale, 'nt.register.contacts.remove' as MessageKey));
  const contactsDisclaimer = $derived(
    translate($locale, 'nt.register.contacts.disclaimer' as MessageKey)
  );
  // §25.2: the add-another button sits BELOW the list and disables at the
  // server's maxItems (10 rows) — the hard client cap (disclosed).
  const canAddContact = $derived(contacts.length < CONTACT_MAX_ITEMS && !submitting);

  /** The per-row {n}/64 counter (aria-hidden — the bio-counter pattern). */
  function contactCounter(length: number): string {
    return translate($locale, 'nt.register.contacts.counter' as MessageKey, {
      n: String(length)
    });
  }

  /** §25.2: add a row (the cap is enforced by canAddContact too). */
  function addContactRow(): void {
    if (contacts.length >= CONTACT_MAX_ITEMS) return;
    contacts = [...contacts, ''];
    contactRowErrors = contacts.map(() => null); // the submitted set changed
  }

  /** §25.2: the list NEVER renders fewer than ONE row — trashing the last
   * row clears it to empty. Any add/remove resets the per-row errors. */
  function removeContactRow(index: number): void {
    contacts = contacts.length <= 1 ? [''] : contacts.filter((_, i) => i !== index);
    contactRowErrors = contacts.map(() => null);
  }

  /** Editing a row clears that row's server error (it described the
   * previous value). */
  function clearContactRowError(index: number): void {
    if (contactRowErrors[index] === null) return;
    contactRowErrors = contactRowErrors.map((error, i) => (i === index ? null : error));
  }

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
    saveRegisterDraft({ slug, name: displayName, description, contacts, files });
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
    if (submitting) return;
    // The create path speaks too (the same owner bug report): the
    // disabled button blocks the pointer, but an implicit Enter
    // submission surfaces the invalid-slug card for the empty slug —
    // never a mute vanish (a non-empty invalid slug already shows the
    // SlugField's inline shape-error).
    if (!isSlugShapeValid(slug)) {
      if (slug === '') submitError = { key: 'nt.errors.invalid_slug' as MessageKey };
      return;
    }
    const files = preSubmitFiles();
    if (files === null) return;
    submitting = true;
    submitError = null;
    contactRowErrors = contacts.map(() => null); // §25.2: a fresh attempt
    const result = await submitRegistration(
      {
        register: (body) => notext.registerMyAgent(body),
        saveToken: saveAgentToken,
        uploadFile: async (agentId, path, content, kind, token) => {
          await notext.putFile(agentId, path, { content, kind }, token);
        }
      },
      { slug, name: displayName, description, contacts, urlMode: modeUrlMode(MODE), files }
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
    await applyRegistrationFailure(result);
  }

  /** The shared pre-submit validation (§13.4.2 the REQUIRED files +
   * the phone gate, owner directive 2026-12-18): null blocks the submit
   * with the SAME inline states as before (NO API call); the picked
   * files ride on for both submit paths. */
  function preSubmitFiles(): PickedPersonaFile[] | null {
    const files = FILE_SLOTS.map((slot) => picked[slot.path]).filter(
      (file): file is PickedPersonaFile => file !== null
    );
    if (files.length < FILE_SLOTS.length) {
      filesRequiredShown = true;
      return null;
    }
    filesRequiredShown = false;
    const phoneRows = contactRows(contacts).filter((row) => row.kind === 'phone');
    if (phoneRows.length > 0) {
      contactRowErrors = contacts.map((_, i) =>
        phoneRows.some((row) => row.uiIndex === i)
          ? translate($locale, 'nt.register.contacts.error.phone' as MessageKey)
          : null
      );
      return null;
    }
    return files;
  }

  /** The shared submit-failure tail (the 401/403 login redirect, the
   * per-row 400 mapping, the mapped area) — BOTH submit paths route
   * through it. */
  async function applyRegistrationFailure(result: RegistrationResult): Promise<void> {
    if (result.kind === 'http' && result.error.status === 401) {
      // Session expired mid-form → the login redirect (guard semantics).
      // The return literal is '/record' (DESIGN §18.6a).
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(`${resolve('/login')}?next=${encodeURIComponent(RETURN_PATH)}`);
      return;
    }
    if (result.kind === 'http' && result.error.status === 403) {
      // A DEMO session (owner directive 2026-12-15): registration is a
      // real-account act — the demo form submit sends the visitor to
      // GitHub login; the safeNext return lands them back here as a
      // real user to register for real (the sandbox agent is not
      // adopted — Q1).
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      await goto(`${resolve('/login')}?next=${encodeURIComponent(RETURN_PATH)}`);
      return;
    }
    // §25.2: a 400 bad_request naming contacts[i] renders the server's
    // human text NEXT TO THE OFFENDING ROW (the surviving rows' remembered
    // UI indices keep i aligned after blank-dropping); an unparsable
    // message falls through to the general area. NO auto-retry anywhere —
    // a 5xx takes the generic card (the slug may already exist).
    const rowError = mapContactRowError(result, contacts);
    if (rowError !== null) {
      contactRowErrors = contacts.map((_, i) => (i === rowError.uiIndex ? rowError.message : null));
      return;
    }
    const mapped = mapRegisterError(result, slug);
    submitError = {
      key: mapped.key as MessageKey,
      ...(mapped.params !== undefined ? { params: mapped.params } : {}),
      ...(result.kind === 'http' ? { code: result.error.code } : {})
    };
  }

  // --- the guest path (owner directive 2026-12-21) -----------------------

  let guestWorking = $state(false);

  /** The guest submit: the SAME /record validation as the create-agent
   * submit, then POST /api/auth/guest — the guest account AND its agent
   * are created together (the required agent body; a guest never
   * exists without an agent). The session is adopted, the a2h_ token
   * custody saved, the persona files uploaded best-effort, and the
   * flow opens the show-once passkeys page (the passkeys, not the
   * token reveal, are the critical show-once artifact here).
   *
   * The pressed button is NEVER a silent no-op (owner bug report
   * 2026-12-22): an absent or shape-invalid slug — the one REQUIRED
   * address field — speaks, and NO API call happens. An EMPTY slug
   * shows NO inline error in SlugField (its empty state renders the
   * «your»-domain placeholder) — the mapped nt.errors.invalid_slug
   * card surfaces it; a non-empty invalid slug ALREADY shows the red
   * shape-error under the field (no duplicate card). The files check
   * runs next (preSubmitFiles) — incomplete slots show the
   * nt.register.files.required alert the same way. */
  async function submitAsGuest(): Promise<void> {
    if (guestWorking || submitting) return;
    if (!isSlugShapeValid(slug)) {
      if (slug === '') submitError = { key: 'nt.errors.invalid_slug' as MessageKey };
      return;
    }
    const files = preSubmitFiles();
    if (files === null) return;
    guestWorking = true;
    submitting = true;
    submitError = null;
    contactRowErrors = contacts.map(() => null); // §25.2: a fresh attempt
    try {
      const surviving = contactRows(contacts);
      const res = await notext.guestCreate({
        ...(consentGiven ? { policy_version: POLICY_VERSION } : {}),
        agent: {
          slug,
          ...(displayName !== '' ? { name: displayName } : {}),
          ...(description !== '' ? { description } : {}),
          ...(surviving.length > 0
            ? { contacts: surviving.map((row) => ({ kind: row.kind, value: row.value })) }
            : {}),
          url_mode: modeUrlMode(MODE)
        }
      });
      await adoptSession(res.token);
      // The adoption MUST have produced a live session before the flow
      // continues: a failed /api/me would clear the store and the
      // passkeys page would route the user into the /record dead-end
      // (the reported redirect bug). Surface the failure instead.
      if (get(session) === null) {
        throw new Error('session adoption failed');
      }
      saveAgentToken(res.agent.id, res.agent_token); // the shown-once custody
      let failed = 0;
      for (const file of files) {
        try {
          await notext.putFile(res.agent.id, file.path, { content: file.content, kind: file.kind }, res.agent_token);
        } catch {
          failed += 1; // the agent exists — never block the passkeys page
        }
      }
      clearRegisterDraft(); // §18.6b: success is the clearing event
      partialFailures = failed;
      setActiveAgent(res.agent.id);
      // (no extra store refresh here — the adoption's /api/me fetch was
      // made AFTER the creation and already includes the new agent)
      stageGuestPasskeys({ login: res.user.login, passkeys: res.passkeys });
      await goto(resolve('/login/guest'));
    } catch (error) {
      await applyRegistrationFailure(registrationFailure(error));
    } finally {
      guestWorking = false;
      submitting = false;
    }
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
    <h1 class="page-title">{translate($locale, 'nt.record.title' as MessageKey)}</h1>
    <!-- UI24-02 (Concept §30, pass 13): the SAME block as the new-chat
      * empty state — image + text + the 10 s rotating REAL agent
      * addresses — under the header, ABOVE the form content, in BOTH
      * auth states (Q2: it is static page furniture of the form view).
      * `variant="agents"` + the directory slugs turn the faces into
      * REAL anchors ({slug}.notext.me, mode-composed hrefs, opening in
      * a new tab); `displayOnly` keeps ONLY its layout semantics (the
      * in-flow root, the constant surrounding spacing — the links stay
      * live, §27.2.4) and `onask` is the no-op (nothing is ever sent
      * from /record). The spacing around the block is CONSTANT (the
      * .record-block rule below) and the rotation never shifts the form
      * (the faces grid's max-of-two-heights cell). The copy is the
      * §30.1 verbatim text (nt.record.block.text); an empty/failed
      * directory renders NO faces (no fallback, no retry). -->
    <div class="record-block">
      <ChatEmptyState
        head={blockParts.head}
        lead={blockParts.lead}
        outro={blockParts.outro}
        variant="agents"
        agents={directoryAgents}
        displayOnly
        image={surfAgent}
        imageSize={192}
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
        <div class="field name-field">
          <label class="label" for="nt-register-name">
            {translate($locale, 'nt.register.name.label' as MessageKey)
            }<span class="req" aria-hidden="true">*</span>
          </label>
          <!-- the owner field order (2026-12-18): title → description →
               input with the {n}/48 limit INSIDE at its far-right edge
               (aria-hidden, decorative) -->
          <p class="helper" id="nt-register-name-helper">
            {translate($locale, 'nt.register.name.helper' as MessageKey)}
          </p>
          <div class="control">
            <input
              id="nt-register-name"
              class="input"
              type="text"
              autocomplete="off"
              maxlength={NAME_MAX_CHARS}
              bind:value={displayName}
              disabled={submitting}
              aria-describedby="nt-register-name-helper"
            />
            <span
              class="counter"
              class:empty={nameCounterState === 'empty'}
              class:normal={nameCounterState === 'normal'}
              class:warn={nameCounterState === 'warn'}
              class:danger={nameCounterState === 'danger'}
              aria-hidden="true"
            >
              {nameCounterText}
            </span>
          </div>
        </div>
        <!-- §25.2 (owner §28.1): the Contacts field — OPTIONAL, NEVER gating
             (not in canSubmit, not in the files check); the owner field
             order (2026-12-18): title → description (the disclaimer) →
             input + trash IN ONE LINE, the {n}/64 limit INSIDE the input
             at its far-right edge (aria-hidden, decorative). ONE input by
             default, the add-another button (a full-width blue dotted
             border with a "+" glyph) BELOW the list (disabled at 10
             rows = the server maxItems), a trash-bin icon button per row,
             the 64-char client cap. The fieldset groups the rows; the
             visible label is its legend. -->
        <fieldset class="field contacts-field">
          <legend class="label">{contactsLabel}</legend>
          <p class="disclaimer">{contactsDisclaimer}</p>
          <div class="contact-rows">
            {#each contacts as contact, i (i)}
              <div class="contact-row">
                <div class="contact-main">
                  <input
                    class="input"
                    type="text"
                    autocomplete="off"
                    maxlength={CONTACT_MAX_CHARS}
                    placeholder={contactsPlaceholder}
                    bind:value={contacts[i]}
                    disabled={submitting}
                    aria-label={contactsLabel}
                    oninput={() => {
                      // §25.2: the 64-char cap — maxlength covers real
                      // typing/paste; the clamp also bounds any
                      // programmatic over-set. Editing clears the row's
                      // server error (it described the previous value).
                      const row = contacts[i] ?? '';
                      if (row.length > CONTACT_MAX_CHARS) {
                        contacts[i] = row.slice(0, CONTACT_MAX_CHARS);
                      }
                      clearContactRowError(i);
                    }}
                  />
                  {#if contactRowErrors[i]}
                    <p class="contact-error" role="alert">{contactRowErrors[i]}</p>
                  {/if}
                  <!-- the owner layout (2026-12-18): the {n}/64 limit
                       lives INSIDE the input, far right (decorative) -->
                  <span class="contact-counter" aria-hidden="true">
                    {contactCounter(contact.length)}
                  </span>
                </div>
                <button
                  type="button"
                  class="contact-remove"
                  aria-label={contactsRemove}
                  onclick={() => removeContactRow(i)}
                  disabled={submitting}
                >
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                    <path
                      d="M3 4.5h10M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.6a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.6M6.7 7v4.5M9.3 7v4.5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.3"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </button>
              </div>
            {/each}
          </div>
          <!-- §25.2: add-another — the owner layout (2026-12-18): instead
               of the link, a FULL-WIDTH button with blue DOTTED borders,
               the input's height and a "+" glyph to add a new contact
               (aria-label keeps the nt.register.contacts.add name for
               AT); disabled at 10 rows = the server maxItems. -->
          <button
            type="button"
            class="add-contact"
            onclick={addContactRow}
            disabled={!canAddContact}
            aria-label={contactsAdd}
          >
            <span class="plus" aria-hidden="true">+</span>
          </button>
        </fieldset>
        <!-- §13.4.3: the Bio (API field `description` unchanged) — hard
             120-char cap; the owner layout (2026-12-18): the {n}/120
             limit lives INSIDE the textarea at its right-bottom corner
             (aria-hidden; the helper carries the limit for AT). -->
        <div class="field bio-field">
          <label class="label" for="nt-register-description">
            {translate($locale, 'nt.register.description.label' as MessageKey)}
          </label>
          <p class="helper" id="nt-register-bio-helper">{bioHelper}</p>
          <textarea
            id="nt-register-description"
            class="input area"
            rows="3"
            maxlength={BIO_MAX_CHARS}
            bind:value={description}
            disabled={submitting}
            aria-describedby="nt-register-bio-helper"
          ></textarea>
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
        <span class="label"
          >{filesLabel}<span class="req" aria-hidden="true">*</span></span
        >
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
      {:else if canRegister && !consentGiven}
        <!-- task 247 (compliance P0): the consent gate precedes the
             account-creating requests here too — the guest submit (the
             white button, owner directive 2026-12-21) AND the GitHub
             navigation. The acceptance records and re-renders the slot. -->
        <ConsentGate onaccept={() => (consentGiven = true)} />
      {:else if canRegister}
        <!-- §18.6a: the unauthenticated (or DEMO — a demo cannot
             submit) action — the GitHub button (the sign-in round-trip
             preserves the form draft) AND the white guest button (owner
             directive 2026-12-21: the guest account + its agent are
             created together FROM THIS FORM — the fields above are the
             required agent payload). Same width, one row rhythm. -->
        <div class="sign-in">
          <GithubSignInButton onclick={signIn} />
          <GuestSignInButton onclick={() => void submitAsGuest()} disabled={guestWorking} />
        </div>
      {:else if !consentGiven}
        <!-- task 247 (compliance P0): the entry consent gate — precedes
             the create-agent submit (POST /api/me/agents). The session
             may exist (e.g. an old demo or a pre-gate login); the
             registration cannot proceed without the consent. -->
        <ConsentGate onaccept={() => (consentGiven = true)} />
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

  <!-- Owner directive 2026-12-18 (amended 2026-12-18, owner restyle): the
       legal documents live in the PAGE FOOTER — below the form/reveal,
       outside the card, rendered in EVERY state (before the sign-in,
       beside the consent gate, for consented users, and after the token
       reveal). The same three dedicated paths as /login, current locale,
       new tabs. -->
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
    /* §26.5 completion (owner directive 2026-12-09): the form column
     * fills the shared page column — the old 560px inner cap is retired
     * so the record blocks render the SAME width as the
     * agents/settings blocks on the computer; the phone keeps the
     * full-width adaptable block (the reveal rides the same column). */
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
    border-radius: var(--nt-radius-card);
  }
  .meta {
    display: grid;
    /* the owner spacing rule (2026-12-18, bug-example-9): the interval
     * between a block's LAST object and the next block's title is EQUAL
     * for every block — the form column's 16px rhythm (the .card grid
     * gap), applied inside .meta too; intra-field spacing stays 8px */
    gap: var(--nt-space-4);
  }
  .files {
    display: grid;
    gap: var(--nt-space-2);
  }
  .field {
    display: grid;
    gap: var(--nt-space-2);
  }
  /* the field is the positioning context for the in-corner О себе limit */
  .bio-field {
    position: relative;
  }
  /* the required-field mark (2026-12-10 owner request: no «Необязательно»
   * wording — required fields carry the red asterisk instead); a REAL
   * span — deterministic in every browser, no ::after reliance */
  .req {
    color: var(--danger);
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
    border: none;
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    /* 16px+: iOS Safari auto-zooms the viewport when an input under
     * 16px takes focus — the owner fix (2026-12-18) */
    font-size: 16px;
  }
  /* the owner layout (2026-12-18): the {n}/NN limit lives INSIDE the
   * control at its far-right edge (aria-hidden) — the .control wrapper
   * is the positioning context and the input reserves trailing space */
  .control {
    position: relative;
    min-width: 0;
  }
  .control .input {
    width: 100%;
    padding-right: 48px;
  }
  .counter {
    position: absolute;
    top: 50%;
    right: 10px;
    transform: translateY(-50%);
    pointer-events: none;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    line-height: 1.4;
    color: var(--text-secondary); /* normal state (the default) */
  }
  /* the О себе variant: the limit sits at the textarea's RIGHT-BOTTOM
   * corner (8px inset) — the textarea reserves the bottom line */
  .bio-field .counter {
    top: auto;
    right: 8px;
    bottom: 6px;
    transform: none;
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
    /* 16px — same iOS focus-zoom guard as .input */
    font-size: 16px;
    line-height: 1.5;
    /* no resize grip in the corner (the owner directive 2026-12-18,
     * bug-example-10) — the counter occupies that corner */
    resize: none;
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
  /* §25.2: the Contacts field — the fieldset resets to the plain grid the
   * other .field groups use (no native frame/padding); the legend keeps
   * the .label look. */
  .contacts-field {
    border: none;
    padding: 0;
    margin: 0;
    min-width: 0;
  }
  .contacts-field legend {
    padding: 0;
  }
  .contact-rows {
    display: grid;
    gap: var(--nt-space-2);
  }
  /* the owner field order (2026-12-18): input + trash IN ONE LINE —
   * the trash top-aligned to the 40px input (28px button + 6px offset
   * = the input's vertical center); the {n}/64 counter sits BELOW the
   * input, right-aligned (inside .contact-main) */
  .contact-row {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: start;
    gap: var(--nt-space-2);
  }
  /* the owner layout (2026-12-18): the counter lives INSIDE the input,
   * far right — the .contact-main is the positioning context and the
   * input reserves trailing space so text never runs under the counter */
  .contact-main {
    position: relative;
    display: grid;
    gap: var(--nt-space-1);
    min-width: 0;
  }
  .contact-main .input {
    padding-right: 48px;
  }
  .contact-counter {
    position: absolute;
    top: 50%;
    right: 10px;
    transform: translateY(-50%);
    pointer-events: none;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    line-height: 1.4;
    color: var(--text-secondary);
  }
  /* §25.2: the per-row server error (400 bad_request naming contacts[i])
   * — the server's human text under the offending row's input. */
  .contact-error {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
    line-height: 1.5;
  }
  /* §25.2: the trash-bin icon button — the §13.0 inline ghost icon-button
   * contract (28px hit area on a 16px SVG, transparent bg, hover bg +
   * brighter text, §7 focus ring, opacity .6 disabled). */
  .contact-remove {
    width: 28px;
    height: 28px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    /* top-aligned row: 6px centers the 28px button on the 40px input */
    margin-top: 6px;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .contact-remove:hover:not(:disabled) {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .contact-remove:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .contact-remove:disabled {
    opacity: 0.6;
    cursor: default;
  }
  /* §25.2: add-another — the owner layout (2026-12-18): a FULL-WIDTH
   * button with blue DOTTED borders, the input block's height and a "+"
   * glyph; §7 ring on focus; disabled at 10 rows (the server maxItems)
   * and while submitting. */
  .add-contact {
    width: 100%;
    min-height: var(--nt-control-h);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background: transparent;
    border: 1px dotted var(--accent-blue);
    border-radius: var(--nt-radius-input);
    color: var(--accent-blue);
    cursor: pointer;
  }
  .add-contact .plus {
    font-family: var(--nt-font-sans);
    font-size: 20px;
    font-weight: 400;
    line-height: 1;
  }
  .add-contact:hover:not(:disabled) {
    background: color-mix(in srgb, var(--accent-blue) 8%, transparent);
  }
  .add-contact:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .add-contact:disabled {
    opacity: 0.6;
    cursor: default;
  }
  /* §25.2: the disclaimer — 13px text-secondary, no glyph, below the field. */
  .disclaimer {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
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
     * create button — full width, the same row rhythm. The guest button
     * sits below with its own margin (owner directive 2026-12-21). */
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

  /* The legal-links block (owner directive 2026-12-18): quiet secondary
   * copy in the PAGE FOOTER — the three documents reachable in every
   * state of the page; a quiet gap above, no divider (the 2026-12-18
   * borderless restyle). */
  .legal {
    margin-top: var(--nt-space-6);
    display: grid;
    gap: var(--nt-space-2);
    padding-top: var(--nt-space-2);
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
</style>
