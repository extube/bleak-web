<script lang="ts">
  import '@fontsource-variable/handjet';
  import '@fontsource-variable/inter';
  // DESIGN §4.15.C-3: the arcade sheet's authentic 8-bit face (owner-
  // mandated) — Press Start 2P ships Cyrillic upstream (ofl/pressstart2p
  // METADATA.pb lists the cyrillic + cyrillic-ext subsets), so ONE face
  // serves both locales with true RU/EN glyph parity. Only the used
  // subsets' bytes load (unicode-range); zero runtime JS; consumed only
  // inside the sheet scope (--sheet-font-pixel).
  import '@fontsource/press-start-2p/latin.css';
  import '@fontsource/press-start-2p/cyrillic.css';
  import '@fontsource/press-start-2p/cyrillic-ext.css';
  import '#lib/styles/base.css';
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/state';
  import { initLocale, locale, translate } from '#lib/i18n/locale';
  import { initIdentity, identity } from '#lib/stores/identity';
  import { evaluateContactsUnseen } from '#lib/stores/contactsSeen';
  import { evaluateContactEvents } from '#lib/stores/notifications';
  import { evaluateToastEvents } from '#lib/stores/toastPrefs';
  import { api } from '#lib/api/client';
  import TabBar from '#lib/components/TabBar.svelte';
  import ToastStack from '#lib/components/toast/ToastStack.svelte';

  let { children } = $props();

  onMount(() => {
    initLocale();
    initIdentity();
    // §4.14.2: ONE mount-time contacts read feeds the TabBar badge dot
    // (best-effort — a failure just leaves the dot off; /contacts marks
    // seen on visit). No dedicated badge polling: the other pages have no
    // contacts list of their own to piggyback the evaluation on (§2.2).
    // §4.40.G (TZ16-03): the same read feeds the notifications store's
    // contacts leg — the unseen dot rides the EXISTING mount read.
    const id = get(identity);
    if (id) {
      void api
        .listContactsSharedWith(id.userAddress)
        .then((contacts) => {
          evaluateContactsUnseen(id.roomAddress, id.userAddress, contacts);
          evaluateContactEvents(id.roomAddress, id.userAddress, contacts);
          // §4.40.H (TZ16-05): the SAME read feeds the toast spawner —
          // contacts shared while the app was away pop on mount. The prefs
          // gate inside spawnToast decides per type (H6/H7); no new fetch
          // rides here (§2.2).
          evaluateToastEvents({
            room: id.roomAddress,
            user: id.userAddress,
            contacts
          });
        })
        .catch(() => {
          /* badge is best-effort */
        });
    }
  });

  // Pre-room screens (tz12-02 re-homing): the landing `/`, the join
  // entry `/invite` and the creation route `/invite/[code]/create` —
  // no tab bar there. TZ13-02 (DESIGN rev. 4 §3.7.1 AC 1): the host tree
  // (`/host…`) renders no tab bar either — the entry route + the rev. 4
  // panel/invite/QR routes (§3.7 route tree chrome).
  const isJoin = $derived(
    page.url.pathname === '/' ||
      page.url.pathname.startsWith('/invite') ||
      page.url.pathname.startsWith('/host')
  );
</script>

<svelte:head>
  <!-- Concept §7.1.1: no bare app-name title; route-neutral join-flow identity. -->
  <title>{translate($locale, 'join.title')}</title>
</svelte:head>

<div class="app-shell">
  {@render children()}
  {#if !isJoin}
    <TabBar />
  {/if}
</div>

<!-- §4.40.H (TZ16-05): the root toast overlay — ONE fixed container at the
     top of the viewport (below the safe-area, full-width, content padding),
     rendering ToastStack. The layer's z-index is 60 — a NEW literal above
     the current top of the ladder (scanner 50, confirm dialogs 40, sheets
     30/31, TabBar 10) so future layers slot under it (§4.40.H ruling). -->
<div class="toast-layer">
  <ToastStack />
</div>

<style>
  .app-shell {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
  .toast-layer {
    position: fixed;
    top: env(safe-area-inset-top, 0px);
    left: 0;
    right: 0;
    /* §4.40.H: NEW-literal z-index 60 — above the scanner (50), the confirm
       dialogs (40), the sheets (30/31) and the TabBar (10). */
    z-index: 60;
    display: flex;
    flex-direction: column;
    padding: var(--space-2) var(--space-4) 0;
    /* The container never blocks the app — the scrim and the cards
       re-enable pointer events inside ToastStack. */
    pointer-events: none;
  }
</style>
