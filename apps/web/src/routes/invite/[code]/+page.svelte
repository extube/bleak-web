<script lang="ts">
  /**
   * `/invite/[code]` — the room intro route (DESIGN §4.34.A route
   * map; Concept §48 item 2, owner bug batch 2026-11-23; content reworked
   * by TZ16-02 per §4.40.C/§4.40.D): the visitor's welcome surface on its
   * OWN route. The route param IS the 6-digit invite code (§4.34.F.1
   * supersedes §4.31.D's room-address value — the room address is only
   * ever a resolved value inside the page).
   *
   * - The §4.34.C contract carried: the param code is resolved on mount
   *   with the existing resolve logic (JoinFlow's intro mode — resolving
   *   treatment = shell + inline spinner, no skeleton; dead/invalid param
   *   = the existing code-error treatments with Change code back to
   *   /invite). §4.40.D-4: an ACTIVE identity for the resolved room
   *   redirects straight to /room (replaceState, no welcome flash).
   * - §4.40.C: the header QR icon-button (rendered only once the room
   *   context is present) opens /invite/[code]/qr.
   * - "Create profile" → /invite/[code]/create with NO query
   *   string (§4.34.D — the invite code travels in the path param only).
   * - /invite stays the 6-digit entry page (§31/§47: the default form
   *   ALWAYS shows) — a successful resolve there NAVIGATES here
   *   (§4.34.B), superseding §3.1's in-card Step-2 swap.
   *
   * Pre-room screen, no tab bar (layout); the §30 FormShell instantiation
   * is the one RoomPreview mounts (mascot 96 idle at top; the welcome h1 +
   * app description + room block, and the multi-button footer — create
   * profile + the inert import + change code, §4.40.D).
   */
  import { page } from '$app/state';
  import JoinFlow from '#lib/components/join/JoinFlow.svelte';

  // The param IS the invite code (the 6-digit invite code); the route
  // never reads a query string (§4.34.A/D — no query parameters on the
  // parametrized entry routes, ever).
  const introParam = $derived(page.params.code ?? null);
</script>

<div class="join">
  <JoinFlow introParam={introParam} />
</div>

<style>
  /* The page-level .join wrapper — the SAME wrapper geometry the invite
   * entry / create pages give JoinFlow (the §24–§30 gates key on
   * `.app-shell > .join:has(> .form-step)`): a flex conduit between the
   * app-shell and the flow root. */
  .join {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-5);
    padding: var(--space-7) var(--space-5) var(--space-6);
    width: 100%;
    max-width: 480px;
    margin: 0 auto;
  }
  @media (min-width: 720px) {
    .join {
      justify-content: center;
    }
  }
  /* v2.6 (Concept §12, DESIGN §4.12.1 item 5): phone (<720px) full-screen
   * forms — the wrapper drops its own gutter (the JoinFlow card keeps its
   * own chrome-dropping overrides). Desktop (min-width: 720px) is
   * unchanged. */
  @media (max-width: 719px) {
    .join {
      max-width: none;
      padding: 0;
    }
  }
</style>
