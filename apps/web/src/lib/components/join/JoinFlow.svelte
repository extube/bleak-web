<script lang="ts">
  /**
   * JoinFlow (TZ-03 + TZ2-06 Part B) — the Step 1 → 3a/3b state machine
   * for the join flow (DESIGN §3.1 rev. 3; tz12-02 re-homing, Concept
   * §31: the entry steps run on `/invite`, the persona (wizard) step on
   * `/invite/[code]/create` — seeded via `codeParam`). The
   * route page passes deep-link values; this
   * component owns the steps, the mount-time API calls (NO Poller,
   * §2.2), the scanner mount point (context *a*, QrScanner public API
   * only) and every §3.1 interaction state.
   *
   * v2 (Concept §6.2 / ARCHITECTURE §10.6): persona creation generates the
   * client-side token and sends `invite_code` + the raw token in the body
   * (no auth header); identity + the device token vault are written ONLY
   * after a 2xx; the §2.9 invite-code rejection is a first-class inline
   * state.
   *
   * v2.4 (Concept §10.1.1, DESIGN §4.11.1 — amends §6.2 import semantics):
   * the vault screen is RETURN TO EVENT — reachable from Step 1 when the
   * device vault is non-empty (the path back after "join another event").
   * Picking a saved persona validates its stored token (one credentialed
   * read) and enters THAT room: identity restore via saveIdentity → the
   * same post-join `/room` path a normal join takes. No re-creation, no
   * persona POST. A dead/stale entry (404/401/403) shows the dead-note on
   * the row and does not enter (a 401 also trips the global §2.8 gate).
   *
   * v3.9 (Concept §22.3 item 2, DESIGN §4.16.2): the single-form persona
   * step is replaced by the chat-style CreationWizard; the interview's
   * selected interests are flushed through ONE bulk addUserInterests call
   * AFTER the persona 2xx (identity saved first — the auto-injected
   * persona credential carries the Bearer; §13.1.1). A flush failure does
   * not undo the creation: the flow still enters the room, no mirror row
   * is written, and interests stay editable later in /profile.
   *
   * §23.2 5.9 (owner amendment, Concept §23.2.5.9 / DESIGN §4.15.6.4): the
   * fade treatment covers EVERY step boundary of the creation path — the
   * join card's content fades in on every flow-step swap (form → wizard
   * intro included) and fades out into /room after the creation 2xx.
   *
   * tz12-02 route re-homing (Concept §31): the creation process lives
   * under its own route — `/invite/[code]/create` (the param
   * `[room]` → `[code]`, Concept §44.3 — and, per §4.34.F.1
   * (Concept §48, owner bug batch), the param now carries the 6-DIGIT
   * INVITE CODE on both parametrized routes — the room address is only
   * ever a resolved value inside the page). The entry flow (this
   * component on `/invite`) navigates there when "Create profile" is
   * chosen; the route page mounts this same component with
   * `codeParam`, seeding the flow directly into the persona (wizard)
   * step — the room context is RESOLVED from the param on mount (§4.34.D;
   * no query parameters, ever). The forms and the machine (lib/join.ts)
   * are unchanged — only the routing wiring moved.
   *
   * §4.34 (Concept §48, owner bug batch, 2026-11-23) — the entry-flow
   * route map: /invite (6-digit entry) → /invite/[code] (room
   * intro, NEW route — this component's `introParam` mode) →
   * /invite/[code]/create (wizard, seeded from the path param).
   * 1. Auto-advance (§4.34.B, CodeEntry): after the 6th digit the resolve
   *    fires automatically; a successful resolve on /invite NAVIGATES to
   *    the intro route (the §3.1 in-card Step-2 swap is superseded,
   *    §4.34.F.4); the submit button stays as the redundant affordance.
   * 2. Intro mode (§4.34.C): mounted at /invite/[code] the flow
   *    starts AT the room (intro) step and resolves the param code on
   *    mount — resolving spinner (no skeleton), the existing code-error
   *    treatments (inline 404 / banner / gone card) with Change code back
   *    to /invite, and BOTH footer actions once the room is resolved.
   * 3. Seeded create mode (§4.34.D): the 6-digit code is not a room
   *    address, so the seeded shortcut (Room from the param) is replaced
   *    by a resolve on mount; an unresolvable param → /invite
   *    (replaceState, the §4.31.D rule) and a network/API failure may
   *    show the banner with retry instead (no dead-end blank shell).
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import { identity, initIdentity, saveIdentity } from '#lib/stores/identity';
  import { saveContactCard } from '#lib/stores/contactCard';
  import { saveInterests } from '#lib/stores/interests';
  // §23.2 5.5: the stored title is the THEMES composition
  // `'<theme slug>:<topic slug>'` (e.g. `sport:hockey`) — the numeric
  // (group, key) pair keeps the server contract.
  import { interestApiTitle, INTEREST_CATALOG } from '#lib/interests/catalog';
  import { api } from '#lib/api/client';
  import { appendVaultEntry, listVaultEntries, type VaultEntry } from '#lib/stores/tokenVault';
  import {
    codeErrorOf,
    createPersona,
    initialJoinState,
    isValidInviteCode,
    personaErrorOf,
    reduce,
    resolveRoomByCode,
    vaultErrorOf,
    verifyVaultEntry,
    type JoinState,
    type PersonaDraft,
    type PersonaError
  } from '#lib/join';
  import ErrorBanner from '#lib/components/ErrorBanner.svelte';
  import QrScanner from '#lib/components/QrScanner.svelte';
  import BleakMascot from '#lib/components/BleakMascot.svelte';
  import FormShell from './FormShell.svelte';
  import CodeEntry from './CodeEntry.svelte';
  import RoomPreview from './RoomPreview.svelte';
  import CreationWizard from './CreationWizard.svelte';
  import VaultList from './VaultList.svelte';

  interface Props {
    /** ?code=NNNNNN deep link (invite QR / link): prefill + auto-submit —
     * scoped to the ENTRY surface (/invite) per §4.34.D; the create route
     * never receives one (no query parameters, ever). */
    deepLinkCode?: string | null;
    /** /invite/[code]/create route param (§4.34.D): the 6-DIGIT
     * invite code (§4.34.F.1 supersedes the room-address value) — seed the
     * flow directly into the persona (wizard) step and resolve the code on
     * mount. */
    codeParam?: string | null;
    /** /invite/[code] route param (§4.34.C, the NEW intro route):
     * the 6-digit invite code — seed the flow into the room (intro) step
     * and resolve it on mount. */
    introParam?: string | null;
  }

  let { deepLinkCode = null, codeParam = null, introParam = null }: Props = $props();

  // Deep-link prefill (?code=NNNNNN): captured once — the auto-submit runs
  // via the CodeEntry auto-advance (§4.34.B: the mount-time completion
  // fires the resolve — the deep link shares the typed-entry path).
  const initialCode: string =
    deepLinkCode !== null && isValidInviteCode(deepLinkCode) ? deepLinkCode : '';

  // Intro mode (§4.34.C): mounted at /invite/[code] — the flow
  // starts AT the room (intro) step; the param IS the 6-digit invite code,
  // resolved on mount (see resolveIntro below).
  const intro: boolean = typeof introParam === 'string' && introParam !== '';

  // Seeded entry (§4.34.D): mounted at /invite/[code]/create — the
  // flow starts AT the creation wizard step. The 6-digit code is not a
  // room address, so the room context is resolved on mount (the old
  // seededRoom-from-path-param shortcut is superseded, §4.34.F.2).
  const seeded: boolean = typeof codeParam === 'string' && codeParam !== '';

  let flow: JoinState = $state(
    intro
      ? { ...initialJoinState, step: 'room', code: introParam ?? '' }
      : seeded
        ? { ...initialJoinState, step: 'persona', code: codeParam ?? '', room: null }
        : { ...initialJoinState, code: initialCode }
  );

  let resolving = $state(false);
  let creating = $state(false);
  let codeError = $state<'not_found' | 'malformed' | null>(null);
  let shakeKey = $state(0);
  let banner = $state<{ kind: 'network' | 'api'; text: string | null } | null>(null);
  let gone = $state(false);
  let personaError = $state<{ kind: PersonaError; text: string | null } | null>(null);
  let vaultEntries = $state<VaultEntry[]>([]);
  let vaultLoading = $state(false);
  let vaultDead = $state<{ address: string; text: string | null } | null>(null);
  let scannerOpen = $state(false);
  // §23.2 5.9 (owner amendment, DESIGN §4.15.6.4): the boundary OUT of the
  // loading step — the card fades out (the same opacity treatment) before
  // the route hand-off into /room. The /room page mount itself is outside
  // this card's scope; the fade-out IS the join-side treatment.
  let enteringRoom = $state(false);
  // §24 item 5: the step fades run slower (the 1.5s opacity treatment —
  // owner amendment recorded in Concept §24 item 5; the goto waits out
  // the fade so the boundary stays one motion).
  const FADE_MS = 1500;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let codeEntry: { focusCode(): void } | null = $state(null);

  function flashShake(): void {
    shakeKey += 1;
  }

  function backToStep1(): void {
    if (seeded || intro) {
      // The gone card on the create/intro routes: back to the ENTRY page
      // (the code is dead — Step 1 opens empty there; §4.34.C: on the
      // intro route the Change code action goes back to /invite).
      void goto(resolve('/invite'));
      return;
    }
    gone = false;
    banner = null;
    codeError = null;
    flow = reduce(flow, { type: 'change-code' });
  }

  // --- Step 1: code resolution (the auto-advance target, §4.34.B) ----------

  async function submitCode(code: string): Promise<void> {
    if (resolving || gone) return;
    if (!isValidInviteCode(code)) {
      codeError = 'malformed';
      flashShake();
      return;
    }
    codeError = null;
    banner = null;
    resolving = true;
    try {
      // The resolve itself is the §3.1 seam (resolveInviteCode → room →
      // member count); the entered digits and the CTA spinner state are
      // handled by CodeEntry + the `resolving` guard.
      await resolveRoomByCode(code);
      // §4.34.A/§4.34.B (Concept §48): on /invite a successful resolve
      // NAVIGATES to the room intro route — the param IS the 6-digit
      // invite code (nothing in the query). The §3.1 in-card Step-2 swap
      // is superseded (§4.34.F.4); the intro route re-resolves on its own
      // mount (§4.34.C).
      void goto(resolve('/invite/[code]', { code }));
    } catch (err) {
      handleError(err);
    } finally {
      resolving = false;
    }
  }

  /** §3.1 error mapping for resolution: inline 400/404, banner network/api,
   * gone-card on a deleted room. Digits survive every failure (AC 4/5). */
  function handleError(err: unknown): void {
    const mapped = codeErrorOf(err);
    if (mapped.kind === 'gone') {
      gone = true;
      return;
    }
    if (mapped.kind === 'network' || mapped.kind === 'api') {
      banner = { kind: mapped.kind, text: mapped.text };
      return;
    }
    codeError = mapped.kind;
    flashShake();
  }

  // --- Intro mode (§4.34.C): the room intro route /invite/[code] ---

  // The resolving DISPLAY: on at mount (the param is about to be resolved)
  // and re-set for every attempt; `introInFlight` is the plain (non-
  // reactive) re-entrance guard. §4.40.D-4: `redirecting` holds the
  // resolving treatment through the /room hand-off (the welcome content
  // never renders on the redirect path).
  let introResolving = $state(intro);
  let introInFlight = false;
  let introStarted = false;
  let redirecting = $state(false);

  /** The intro route resolves the param code with the existing resolve
   * logic (§4.34.C): invite-resolve → room → member count, public reads.
   * A malformed-looking param shows the same code-not-found state with no
   * API call (there is no digit field here — no shake).
   *
   * §4.40.D-4 (TZ16-02): in the success branch — AFTER initIdentity() has
   * run and the code resolved — an ACTIVE identity for the resolved room
   * redirects straight to /room (replaceState). The store is synchronous
   * localStorage-backed (the root layout initializes it before route
   * render; the defensive re-init here is idempotent). A tokenVault-only
   * presence is NOT an active session (no redirect — the vault import path
   * stays inside the create wizard) and a different-room identity sees the
   * welcome normally. The welcome content renders ONLY in the branch where
   * no redirect fires (the resolving treatment stays up through the
   * hand-off — no flash). */
  async function resolveIntro(code: string): Promise<void> {
    if (introInFlight) return;
    introInFlight = true;
    codeError = null;
    if (!isValidInviteCode(code)) {
      codeError = 'not_found';
      introResolving = false;
      introInFlight = false;
      return;
    }
    introResolving = true;
    try {
      const { room, members } = await resolveRoomByCode(code);
      initIdentity();
      if ($identity !== null && $identity.roomAddress === room.address) {
        redirecting = true;
        void goto(resolve('/room'), { replaceState: true });
        return;
      }
      flow = { ...flow, room, members };
    } catch (err) {
      handleError(err);
    } finally {
      introInFlight = false;
      if (!redirecting) introResolving = false;
    }
  }

  // Resolve on mount (and on re-entry — each navigation to the route
  // remounts the page). The retry affordance on the banner re-runs it.
  $effect(() => {
    if (!intro || introStarted) return;
    introStarted = true;
    void resolveIntro(introParam ?? '');
  });

  // --- Seeded create mode (§4.34.D): resolve the param code on mount -------

  let seedResolving = $state(seeded);
  let seedInFlight = false;
  let seedStarted = false;

  /** The create route's param is the 6-digit invite code — not a room
   * address — so the persona step's room context comes from a resolve on
   * mount (§4.34.D; the seeded Room-from-param shortcut is superseded).
   * Resolve failures route as today: anything that cannot resolve →
   * /invite (replaceState, the §4.31.D rule); a network/API failure MAY
   * show the ErrorBanner with retry instead (no dead-end blank shell). */
  async function seedResolve(): Promise<void> {
    if (seedInFlight) return;
    seedInFlight = true;
    banner = null;
    seedResolving = true;
    try {
      const { room, members } = await resolveRoomByCode(codeParam ?? '');
      flow = { ...flow, room, members };
    } catch (err) {
      const mapped = codeErrorOf(err);
      if (mapped.kind === 'network' || mapped.kind === 'api') {
        banner = { kind: mapped.kind, text: mapped.text };
      } else {
        void goto(resolve('/invite'), { replaceState: true });
      }
    } finally {
      seedResolving = false;
      seedInFlight = false;
    }
  }

  $effect(() => {
    if (!seeded || seedStarted) return;
    seedStarted = true;
    void seedResolve();
  });

  // --- Step 2: room options -------------------------------------------------

  function chooseCreate(): void {
    const room = flow.room;
    if (!room) return;
    personaError = null;
    // §4.34.D (Concept §48) — the CLEAN create redirect: the invite code
    // (the 6-digit invite code) travels in the PATH PARAM only — the
    // ?code= builder append is REMOVED; the create route seeds from the
    // param (resolve on mount, §4.34.D).
    void goto(resolve('/invite/[code]/create', { code: flow.code }));
  }

  /** Wizard back: on the create route the room intro is re-reached via
   * the INTRO route (param-only — §4.34.D; the /invite?code=… round-trip
   * is superseded — the intro route re-resolves the preview on mount,
   * §4.34.C); inline (unseeded) the machine's own back step applies. */
  function wizardBack(): void {
    if (seeded) {
      void goto(resolve('/invite/[code]', { code: flow.code }));
      return;
    }
    flow = reduce(flow, { type: 'back' });
  }

  // --- The return screen (Step 1 entry point, Concept §10.1.1) --------------

  /** The Step-1 "return to event" entry: shown only when the device vault
   * holds at least one saved persona (the path BACK after "join another
   * event"). Read once at mount — the vault is append-only and every write
   * is followed by navigation away from `/`. */
  const canReturn: boolean = listVaultEntries().length > 0;

  function chooseReturn(): void {
    vaultDead = null;
    // The vault is read from localStorage fresh every visit (entries are
    // appended by creation and never removed — append-only).
    vaultEntries = listVaultEntries();
    flow = reduce(flow, { type: 'choose-return' });
  }

  // --- Return flow: one credentialed validation read per selection ----------

  async function pickVaultEntry(entry: VaultEntry): Promise<void> {
    if (vaultLoading) return;
    vaultLoading = true;
    vaultDead = null;
    try {
      // The stored token is validated with the documented explicit-token
      // read (§10.6); a stale token's 401 goes through the global §2.8 gate.
      await verifyVaultEntry(entry);
      // Identity restore — NO re-creation (Concept §10.1.1): the vault
      // entry IS the credential; the same post-join path a normal join
      // takes. The vault entry itself is untouched (already stored).
      saveIdentity({
        roomAddress: entry.roomAddress,
        userAddress: entry.userAddress,
        token: entry.token
      });
      void goto(resolve('/room'));
    } catch (err) {
      const mapped = vaultErrorOf(err);
      if (mapped.kind === 'network') {
        banner = { kind: 'network', text: null };
        return;
      }
      // Dead/stale entry (404/401/403): the existing dead-note treatment on
      // the row — the entry stays listed (append-only) and we do NOT enter.
      vaultDead = { address: entry.userAddress, text: mapped.text };
    } finally {
      vaultLoading = false;
    }
  }

  // --- Step 3a/3b submit: create the persona --------------------------------

  async function submitPersona(draft: PersonaDraft): Promise<void> {
    const room = flow.room;
    if (!room || creating) return;
    personaError = null;
    creating = true;
    try {
      // generateTokenSecret() → POST createRoomUser (invite_code + raw
      // token in the body, NO auth header; the wizard draft adds NOTHING
      // to the wire — same request shape as before the wizard).
      const { user, token } = await createPersona(room.address, flow.code, draft);
      // Identity + vault entry written ONLY after the 2xx (§10.6).
      saveIdentity({ roomAddress: room.address, userAddress: user.address, token });
      // §4.14.3 (Concept §14.1.3): the contact field is client-LOCAL —
      // persisted to the contactCard store (room|user scope) only after
      // the 2xx; a failed creation persists nothing. The store clamps to
      // the 255 cap again; never sent to the backend.
      saveContactCard(room.address, user.address, draft.contact ?? '');
      appendVaultEntry({
        roomAddress: room.address,
        userAddress: user.address,
        token,
        name: user.name,
        savedAt: new Date().toISOString()
      });
      // §13.1.1 + §23.2 5.5: the interview's topics are flushed AFTER the
      // 2xx — one bulk addUserInterests (the just-saved identity carries
      // the auto-injected Bearer) with the THEMES title composition; the
      // 201 FULL list mirrors into the local store. A flush failure does
      // not undo the creation: the flow still enters the room, no mirror
      // row is written (interests are creation-only per §23.2 5.6 — the
      // badge renders whatever was mirrored).
      const keys = draft.interests ?? [];
      if (keys.length > 0) {
        const rows = keys.flatMap((key) => {
          const entry = INTEREST_CATALOG.find((e) => e.key === key);
          return entry
            ? [{ title: interestApiTitle(entry), group: entry.group, key: entry.key }]
            : [];
        });
        if (rows.length > 0) {
          try {
            const list = await api.addUserInterests(room.address, user.address, rows);
            saveInterests(room.address, user.address, list);
          } catch {
            /* interests are optional — the creation stands */
          }
        }
      }
      // §23.2 5.9: the loading → /room boundary — the card fades out with
      // the SAME 1.5s opacity treatment (§24 item 5), then the route
      // hands off into
      // /room. Under prefers-reduced-motion the base.css catch-all
      // collapses the fade, so the navigation is immediate.
      enteringRoom = true;
      if (!reducedMotion) await new Promise((r) => setTimeout(r, FADE_MS));
      void goto(resolve('/room'));
    } catch (err) {
      const mapped = personaErrorOf(err);
      if (mapped.kind === 'gone') {
        gone = true;
      } else {
        personaError = mapped;
      }
    } finally {
      creating = false;
    }
  }

  /** Scanner mount (context *a*, QrScanner public API only) ---------------
   * A detected invite code enters Step 1 exactly as if typed (§3.1 AC 18):
   * the scanner closes by itself, the digits fill the cells, and the
   * §4.34.B auto-advance takes over from here — the completion event
   * fires the resolve (the same path typed entry takes). */
  function handleInviteCode(code: string): void {
    flow = reduce(flow, { type: 'code-input', code });
  }

  function handleScannerClosed(): void {
    // X / Escape / manual fallback (AC 18): back to Step 1, digits intact,
    // focus returns to the cells.
    scannerOpen = false;
    codeEntry?.focusCode();
  }

  // --- §44.4.2 (owner amendment, 2026-11-23, DESIGN §4.31.1): the mobile
  // keyboard viewport fix — CREATION-SCOPED ----------------------------------
  // The persona step IS the creation wizard (the seeded create route
  // /invite/[code]/create opens the flow directly in it), so the
  // dynamic viewport behavior below runs ONLY while the creation chat is
  // mounted: a window.visualViewport RESIZE listener tracks the on-screen
  // keyboard — every visualViewport.height change (keyboard opens/closes)
  // writes the remaining visible px into the --app-height custom property
  // on the document root, which the wrapper/shell height gates in the
  // stylesheet consume as `height: var(--app-height, 100dvh)` (the
  // fallback-then-dvh pair stays). The DOCUMENT scroll is locked
  // (body overflow hidden) while the creation flow runs, so the browser
  // can never push the page upward off-screen when the keyboard opens —
  // the container shrinks to the remaining visible viewport instead,
  // keeping BOTH the top area (messages) and the bottom area (input)
  // visible (the §24–§29 two-fixed-areas contract, now bound to the
  // dynamic visualViewport height). iOS correction (2026-11-23 bug
  // round, DESIGN §4.31.2): iOS does NOT resize the layout viewport on
  // keyboard, so the shell gates carry min-height: 0 (the layout's
  // 100dvh min-height would pin the shell un-shrunk), the
  // documentElement overflow is locked TOO (body-only does not stop the
  // iOS panning) and the window is pinned during the pan (a viewport
  // scroll listener scrolls the window back to the top). SSR-safe: no
  // window/document access at module init — everything is wired inside
  // this effect; the listeners, the locks and the variable are fully
  // restored on teardown (no leaks).
  // /chats never mounts JoinFlow (and no other surface runs the persona
  // step) — behavior-neutral shared components (negative-tested).
  $effect(() => {
    if (flow.step !== 'persona') return;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const viewport = window.visualViewport;
    const root = document.documentElement;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevRootOverflow = root.style.overflow;
    const prevAppHeight = root.style.getPropertyValue('--app-height');
    const applyAppHeight = (): void => {
      if (viewport) root.style.setProperty('--app-height', `${viewport.height}px`);
    };
    applyAppHeight();
    viewport?.addEventListener('resize', applyAppHeight);
    body.style.overflow = 'hidden';
    // §44.4.2 iOS correction (2026-11-23 bug round): the BODY lock alone
    // does not stop iOS keyboard panning — the documentElement is locked
    // too, and the window is pinned during the pan (every visualViewport
    // scroll event scrolls the window back to the top; iOS pans the
    // document up to reveal the focused input instead of resizing the
    // layout viewport). Both restored on teardown, same no-leaks contract.
    root.style.overflow = 'hidden';
    const pinWindow = (): void => window.scrollTo(0, 0);
    viewport?.addEventListener('scroll', pinWindow);
    return () => {
      viewport?.removeEventListener('resize', applyAppHeight);
      viewport?.removeEventListener('scroll', pinWindow);
      if (prevAppHeight === '') root.style.removeProperty('--app-height');
      else root.style.setProperty('--app-height', prevAppHeight);
      body.style.overflow = prevOverflow;
      root.style.overflow = prevRootOverflow;
    };
  });
</script>

<!-- Concept §30 (DESIGN §4.19): the non-chat join forms (code/room/vault)
     mount the three-block FormShell — the root carries the form-step key
     that engages the §29 viewport-bounded wrapper gate below (the
     persona gate above stays the §24–§29 contract). -->
<div
  class="join"
  class:persona-step={flow.step === 'persona'}
  class:form-step={flow.step !== 'persona'}
>
  {#if gone}
    <section class="card pixel-corners gone-card">
      <h2>{translate($locale, 'join.error.gone')}</h2>
      <button type="button" class="cta" onclick={backToStep1}>
        {translate($locale, 'join.change_code')}
      </button>
    </section>
  {:else}
    {#if banner}
      <ErrorBanner
        kind={banner.kind}
        message={banner.text}
        onretry={() => {
          if (seeded) void seedResolve();
          else if (intro) void resolveIntro(flow.code);
          else if (flow.step === 'code') void submitCode(flow.code);
        }}
      />
    {/if}

    {#if flow.step !== 'code' && !(flow.step === 'room' && flow.room)}
      <!-- The page's vh h1 for the shell-only treatments. The intro
           welcome (§4.40.D) renders its own VISIBLE welcome h1
           (RoomPreview) — the hidden duplicate is suppressed there so
           the resolved intro page has exactly one main heading. -->
      <h1 class="vh">{translate($locale, 'join.title')}</h1>
    {/if}

    <!-- §23.2 5.2: the wizard's persona card is a flex column — the
         composer pins to its bottom and the chat log scrolls. -->
    <section
      class="card pixel-corners"
      class:composer-card={flow.step === 'persona'}
      class:form-card={flow.step !== 'persona'}
      class:leaving={enteringRoom}
    >
      <!-- §23.2 5.9 (owner amendment, DESIGN §4.15.6.4): the card content
           mounts fresh on every join-step swap (code ⇄ preview ⇄ wizard ⇄
           vault) and replays the fade there. -->
      {#key flow.step}
        <div class="stage">
        {#if flow.step === 'code'}
          <CodeEntry
            bind:this={codeEntry}
            bind:code={flow.code}
            disabled={resolving}
            error={codeError}
            {shakeKey}
            onsubmit={(code) => void submitCode(code)}
            onscan={() => (scannerOpen = true)}
            onreturn={canReturn ? chooseReturn : undefined}
          />
        {:else if flow.step === 'room'}
          {#if flow.room}
            <!-- §4.40.D: the intro welcome content; `onqr` opens the
                 §4.40.B QR page (/invite/[code]/qr) — the code travels in
                 the path param only. -->
            <RoomPreview
              room={flow.room}
              oncreate={chooseCreate}
              onchange={backToStep1}
              onqr={() => void goto(resolve('/invite/[code]/qr', { code: flow.code }))}
            />
          {:else if introResolving}
            <!-- §4.34.C resolving treatment (the intro route resolves the
                 param on mount): the shell renders normally (header/locale
                 + mascot + title), the content region shows the small
                 inline spinner ONLY — no new copy, no skeleton (§3.1's
                 "skeleton not used" rule); the footer actions are
                 disabled until the room context is present. -->
            <FormShell>
              <div class="body">
                <div class="mascot-row">
                  <BleakMascot size={96} idle />
                </div>
                <h2 class="intro-title">{translate($locale, 'join.title')}</h2>
                <div class="intro-spinner-row">
                  <span class="spinner" aria-hidden="true"></span>
                </div>
              </div>
              {#snippet footer()}
                <button type="button" class="cta" disabled>
                  {translate($locale, 'join.create_persona')}
                </button>
                <button type="button" class="link" disabled>
                  {translate($locale, 'join.change_code')}
                </button>
              {/snippet}
            </FormShell>
          {:else if codeError}
            <!-- §4.34.C dead/invalid param: the SAME code-error treatments
                 as §3.1, relocated to this route — the code-not-found
                 inline treatment (no shake, since there is no digit field
                 here); the Change code action remains available and goes
                 back to /invite. -->
            <FormShell>
              <div class="body">
                <div class="mascot-row">
                  <BleakMascot size={96} idle />
                </div>
                <p class="intro-error" role="alert" aria-live="polite">
                  {codeError === 'not_found'
                    ? translate($locale, 'join.error.unknown')
                    : translate($locale, 'join.code.malformed')}
                </p>
              </div>
              {#snippet footer()}
                <button type="button" class="link" onclick={backToStep1}>
                  {translate($locale, 'join.change_code')}
                </button>
              {/snippet}
            </FormShell>
          {/if}
        {:else if flow.step === 'persona'}
          {#if flow.room}
            <CreationWizard
              error={personaError}
              pending={creating}
              onsubmit={(draft) => void submitPersona(draft)}
              onback={wizardBack}
            />
          {:else if seedResolving || !banner}
            <!-- §4.34.D/§4.34.I.3: the create route resolves the param code
                 on mount (a 6-digit code is not a room address) — the
                 §4.34.C spinner contract applied to the create shell:
                 spinner only, no skeleton, no new copy. A banner failure
                 keeps the card clear (the banner above carries the state;
                 retry re-runs the seed resolve). -->
            <div class="seed-resolving">
              <span class="spinner" aria-hidden="true"></span>
            </div>
          {/if}
        {:else if flow.step === 'vault'}
          <VaultList
            entries={vaultEntries}
            loading={vaultLoading}
            dead={vaultDead}
            onpick={(entry) => void pickVaultEntry(entry)}
            onback={() => (flow = reduce(flow, { type: 'back' }))}
          />
        {/if}
        </div>
      {/key}
    </section>
  {/if}
</div>

{#if !gone}
  <!-- Scanner overlay, context (a) — the invite-QR flow; the persona
       deep-link routine is NOT the scanner (DeepLinkHandshake on the route). -->
  <QrScanner
    bind:open={scannerOpen}
    context="invite"
    onInviteCode={handleInviteCode}
    onClosed={handleScannerClosed}
  />
{/if}

<style>
  .join {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-5);
    padding: var(--space-7) var(--space-5) var(--space-6);
    width: 100%;
    /* Concept §30 geometry unification (owner amendment): the width is
     * the SHARED FormShell constant (the canonical container geometry). */
    max-width: var(--form-shell-max-width);
    margin: 0 auto;
  }
  .card {
    width: 100%;
    padding: var(--space-5);
  }
  /* tz11-06 bug round (task 107, DESIGN §4.16.1 item 12): the persona chat
   * bounds its height to the viewport. `.join` is a flex item of the
   * min-height:100dvh app-shell — without min-height: 0 its automatic
   * minimum size grows with the chat's content, so the PAGE scrolled (the
   * log's flex:1 never engaged, logEl.scrollTo was a no-op) and the sticky
   * composer overlayed the newest bubble. Scoped to the persona step only:
   * the other join steps keep their content-driven block layout. */
  .join.persona-step {
    min-height: 0;
  }
  /* Concept §30 (DESIGN §4.19): the non-chat join forms (code/room/vault)
   * are viewport-bounded too — the JoinFlow root is the flex link between
   * the definite-height route wrapper and the form card; min-height: 0
   * keeps its automatic minimum size from growing with the form's
   * content (the task-107 lesson, applied to the §30 steps). */
  .join.form-step {
    min-height: 0;
  }
  /* tz11-08 (task 109, bug round 2 — the task-107 RECURRENCE): task 107
   * bounded this component's own flex links (above), but the real rendered
   * app has ONE more flex item above this component: routes/+page.svelte
   * renders JoinFlow inside its own <div class="join"> wrapper (flex: 1,
   * max-width: 480px, vertical paddings — no min-height). That wrapper's
   * automatic minimum size still grew with the transcript, so the
   * min-height: 100dvh app-shell resolved taller than the viewport, the
   * PAGE was the scroll container, the log's flex: 1 + overflow-y never
   * engaged and logEl.scrollTo stayed a visual no-op (scrollHeight ==
   * clientHeight) — the owner saw the bug again. The wrapper is outside
   * this component's DOM and :has() is the only parent-reach a child
   * stylesheet has; the persona-step gate keeps the OTHER join steps'
   * content-driven wrapper geometry untouched (code/vault/resume). This
   * also frees the Concept §25 conduit: the wrapper's 480px cap + desktop
   * vertical paddings were clipping the 750–850px full-height column. */
  :global(.app-shell > .join:has(> .persona-step)) {
    min-height: 0;
    max-width: none;
    padding: 0;
    /* tz11-10 (bug round 3, task 111 — Concept §27, THE STRUCTURAL ORDER):
     * the owner's TWO FIXED AREAS need the region geometry to resolve
     * against the available screen area ITSELF — min-height: 0 above still
     * left the wrapper's main size content-driven (a min-height alone
     * never makes a flex chain definite), so a transcript taller than the
     * screen could still grow the shell and hand scrolling back to the
     * PAGE. The wrapper (the creation-chat screen root) now carries the
     * DEFINITE viewport height — `100dvh`, the dynamic viewport (the
     * area left after the keyboard), with the `100vh` fallback for
     * engines without dvh (the later supported declaration wins):
     * every flex: 1 link below it resolves against a definite height,
     * the messages area becomes the ONLY scrollable region with its own
     * scroll-port, and the form area (flex: none) sits fixed at the
     * bottom of that area — geometry from the layout itself, no
     * measuring JS.
     *
     * tz11-12 (task 113 — Concept §28, DESIGN §4.17.1): this wrapper IS
     * the MAIN BLOCK (the space between the bottom/keyboard and the
     * header — nothing sits above it on the creation screen): a
     * fixed-height flex container holding EXACTLY two inner blocks —
     * the MESSENGER (the log: flex: 1 + min-height: 0, the single
     * scroll-port) and the USER-INPUT-FORM BLOCK (the composer:
     * flex: none, pinned at the block's bottom; ALL step-specific
     * forms — answer input, contact choices, theme badges, topic
     * chips — live in it, so SWITCHING STEPS NEVER SCROLLS THE MAIN).
     * The overflow clip below closes the last hand-off path: content
     * that cannot shrink into the two inner regions (the messenger
     * absorbs the growth; the form block keeps its height — it cannot
     * scroll) is CLIPPED at the main block instead of growing the shell
     * and handing scrolling back to the PAGE.
     *
     * tz11-13 (task 114 — Concept §29, DESIGN §4.17.2, the clip
     * reconciliation): the clip stays as the outer GUARD only. The form
     * block (the composer, flex: none below) keeps its full content
     * height — the messenger (flex: 1, min-height: 0) absorbs ALL the
     * shrinkage first, and the wizard's stage packs its two regions at
     * the END, so a form block taller than the stage overflows UPWARD:
     * the form's bottom edge stays flush with the main block's bottom
     * (the viewport bottom / the keyboard top — see the shell lock
     * below) and the clip cuts the excess at the main block's TOP,
     * never at the form block's bottom edge. The form block itself is
     * never clipped at its bottom and never scrolls (no overflow of its
     * own). */
    height: 100vh;
    height: 100dvh;
    /* §44.4.2 (DESIGN §4.31.1): the visualViewport-driven --app-height —
     * the keyboard-shrunk px the creation-scoped listener writes on the
     * document root; unset elsewhere → the dvh fallback stands. */
    height: var(--app-height, 100dvh);
    overflow-x: hidden;
    overflow-y: hidden;
  }
  /* tz11-13 (task 114 — Concept §29, DESIGN §4.17.2 item 1): the ROOT
   * PAGE WRAPPER is locked to the viewport too, while the creation chat
   * is mounted — the app-shell's min-height alone leaves it
   * content-growable in principle; a definite height closes that path.
   * Same 100vh fallback + 100dvh pair as the main block above: dvh IS
   * the keyboard/visualViewport handling — the dynamic viewport unit
   * tracks the visible screen area (below the fixed header, above the
   * virtual keyboard when it is open), so the bound follows the
   * keyboard without any measuring JS (the later supported declaration
   * wins). :has-gated on the persona step: /chats, /room and the other
   * join steps keep the content-driven shell. */
  :global(.app-shell:has(> .join > .persona-step)) {
    /* §44.4.2 iOS correction (2026-11-23 bug round): min-height must be
     * lifted — the layout pins .app-shell to a 100dvh min-height, and
     * height computes as max(min-height, height): iOS does NOT resize
     * the layout viewport on keyboard, so 100dvh stays full-height and
     * the pin would keep the shell un-shrunk — the keyboard-shrunk
     * --app-height would never apply. */
    min-height: 0;
    height: 100vh;
    height: 100dvh;
    /* §44.4.2 (DESIGN §4.31.1): the visualViewport-driven --app-height —
     * see the main-block gate above. */
    height: var(--app-height, 100dvh);
  }
  /* Concept §30 (DESIGN §4.19): the §29 viewport rule generalized to the
   * non-chat join forms — the SAME wrapper gate geometry as the persona
   * gate above, keyed on the form-step (code/room/vault): the
   * route wrapper carries the DEFINITE viewport height (100vh fallback +
   * 100dvh — the dynamic viewport, i.e. the keyboard/visualViewport
   * handling), the no-scroll clip, and the full-width gutter-free
   * conduit; the app-shell is height-locked while a form step is
   * mounted. The form never overlays beyond the area between the top of
   * the screen and the bottom/keyboard and never grows content-driven —
   * the FormShell middle is the ONLY scroll region inside the bounded
   * card. The persona gate above stays the untouched §24–§29 contract. */
  :global(.app-shell > .join:has(> .form-step)) {
    min-height: 0;
    max-width: none;
    padding: 0;
    height: 100vh;
    height: 100dvh;
    /* §44.4.2 (DESIGN §4.31.1): the visualViewport-driven --app-height —
     * the §30 forms on the creation path share the dynamic height (the
     * var is only ever SET by the creation-scoped listener, so non-join
     * surfaces are untouched). */
    height: var(--app-height, 100dvh);
    overflow-x: hidden;
    overflow-y: hidden;
  }
  :global(.app-shell:has(> .join > .form-step)) {
    /* §44.4.2 iOS correction (2026-11-23 bug round): min-height lifted —
     * see the persona gate above (the layout's 100dvh min-height would
     * pin the shell un-shrunk on iOS). */
    min-height: 0;
    height: 100vh;
    height: 100dvh;
    /* §44.4.2 (DESIGN §4.31.1): the visualViewport-driven --app-height —
     * see the form-step gate above. */
    height: var(--app-height, 100dvh);
  }
  /* §23.2 5.9 (owner amendment, DESIGN §4.15.6.4): the card content
   * mounts fresh on every join-step swap (code ⇄ preview ⇄ wizard ⇄
   * vault) and replays the ONE fade treatment — 1.5s opacity-only
   * (§24 item 5, owner amendment: the concrete slower-fade value), the
   * sheets' established fade (base.css reduced-motion catch-all). */
  .stage {
    animation: fade-in 1.5s ease-out;
    min-width: 0;
  }
  /* §23.2 5.9: the boundary OUT of the loading step — the card fades out
   * with the same 1.5s opacity treatment before the route hand-off into
   * /room (JoinFlow delays the goto by the fade duration; reduced motion
   * navigates immediately — see submitPersona). */
  .card.leaving {
    animation: fade-out 1.5s ease-out forwards;
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes fade-out {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
  /* §23.2 5.2: the wizard's card is a flex column — the CreationWizard
   * fills it (flex: 1), the chat log scrolls and the composer sticks to
   * the bottom. Only the persona step gets the treatment (the other join
   * steps keep their content-driven block layout). tz11-06 (task 107):
   * flex: 1 + min-height: 0 — the card FILLS the viewport height the
   * bounded .join gives it instead of growing with the transcript, so the
   * log (not the page) scrolls and the composer sits BELOW it in normal
   * flow (never overlaying the newest bubble). */
  .card.composer-card {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  /* §23.2 5.2: the §23.2 5.9 stage wrapper carries the flex column into
   * the wizard — the chat log scrolls and the composer pins to the card
   * bottom exactly as before the wrapper existed. */
  .card.composer-card .stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  /* Concept §30 (DESIGN §4.19): the form steps fill the bounded card the
   * same way the composer-card does (flex: 1 + min-height: 0) — the
   * FormShell inside is then a three-region flex column: fixed header,
   * the middle as the only scroll-port, fixed footer. */
  .card.form-card {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }
  .card.form-card .stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .gone-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    text-align: center;
  }
  .gone-card h2 {
    font-size: 28px;
    /* Room names are user data — a long unbroken word must not overflow. */
    overflow-wrap: anywhere;
  }
  .vh {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  /* §4.34.C (Concept §48): the intro route's resolving / code-error stages
   * and the §4.34.D seeded-create resolving stage — the treatments reuse
   * the §3.1 copy keys and the CodeEntry spinner (token-only, no new
   * palette; the shell is the shared FormShell). */
  .body {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
  }
  .mascot-row {
    display: flex;
    justify-content: center;
  }
  .intro-title {
    font-size: 28px;
    /* Room/event titles are user data at runtime — a long word wraps. */
    overflow-wrap: anywhere;
  }
  .intro-error {
    margin: 0;
    color: var(--color-accent);
    font-size: 14px;
    text-align: center;
  }
  .intro-spinner-row {
    display: flex;
    justify-content: center;
  }
  .link {
    align-self: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    min-height: var(--touch-target);
    font-size: 14px;
    text-decoration: underline;
  }
  .spinner {
    width: 16px;
    height: 16px;
    border: 2px solid var(--color-accent-ink);
    border-right-color: transparent;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  .seed-resolving {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
  }
  @media (min-width: 720px) {
    .join {
      justify-content: center;
      /* Concept §30 geometry unification (owner amendment): the width is
       * the SHARED FormShell constant — every screen in the join/intro/
       * creation flow is dimensioned and positioned identically. */
      max-width: var(--form-shell-max-width);
    }
    /* §24 item 7b → §25 → Concept §30 geometry unification (owner
     * amendment, 2026-11-21): the persona desktop width is NO LONGER its
     * own 750–850px rule — the creation chat and the mascot intro adopt
     * the SHARED FormShell container geometry (the same width, centering
     * and viewport bounding as the unified forms; the exact geometry is
     * whatever the shared shell defines). It still spans the FULL screen
     * height (no vertical gutter; the flex: 1 card fills the bounded
     * height and the composer anchors at the bottom edge). Phone (<720px)
     * keeps the §12 full-screen treatment; size/proportions only — every
     * visual style is untouched. The §24–§29 INTERNAL layout contracts
     * (two fixed areas, main block, messenger-only scroll, viewport
     * rule, 1.5s fades) are unchanged. */
    .join.persona-step {
      max-width: var(--form-shell-max-width);
      padding: 0;
    }
  }
  /* v2.6 (Concept §12, DESIGN §4.12.1 item 5): phone (<720px) full-screen
   * forms — the card becomes the page: full width/height, no rounded
   * floating chrome (the pixel-corner clip is dropped too). One treatment
   * covers every surface rendered in this card — enter-code, import
   * profile and return-to-event (§10.1.1 vault screen); the card's own
   * --space-5 padding is the content gutter. Desktop (min-width: 720px)
   * is unchanged — these overrides live only inside the 719px query. */
  @media (max-width: 719px) {
    .join {
      max-width: none;
      padding: 0;
    }
    .card {
      border-radius: 0;
      clip-path: none;
      flex: 1;
    }
  }
</style>
