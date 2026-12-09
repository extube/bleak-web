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
  // notext design tokens (DESIGN §2, TZ §I1): declared once, on :root, from
  // the root layout — the gated bleak pages and the landing are unaffected
  // by construction (the name sets are disjoint, pinned by the tokens test).
  import '#lib/components/notext/tokens-notext.css';
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import { page } from '$app/state';
  import { initLocale, locale, translate } from '#lib/i18n/locale';
  import { initIdentity, identity } from '#lib/stores/identity';
  import { evaluateContactEvents } from '#lib/stores/notifications';
  import { evaluateToastEvents } from '#lib/stores/toastPrefs';
  import { api } from '#lib/api/client';
  import TabBar from '#lib/components/TabBar.svelte';
  import VvDebug from '#lib/components/notext/VvDebug.svelte';
  import ToastStack from '#lib/components/toast/ToastStack.svelte';
  // notext pivot (Concept §3/§7): legacy routes are gated behind the
  // PUBLIC_PRODUCT flag; in notext mode they render a short "this product
  // has changed" notice — the bleak code stays, untouched, behind the gate.
  import ProductChangedNotice from '#lib/components/notext/ProductChangedNotice.svelte';
  import { PRODUCT, isLegacyRoute } from '#lib/notext/flags';

  let { children } = $props();

  onMount(() => {
    initLocale();
    initIdentity();
    // §4.40.G (TZ16-03): ONE mount-time contacts read feeds the
    // notifications store's contacts leg (and the TZ16-05 toast spawner
    // below). The §4.14.2 TabBar badge dot this read used to feed is
    // REMOVED (§4.39.H, TZ15-04 — the Contacts tab carries no badge), but
    // the read itself stays: the notifications leg and the toasts consume
    // it. No dedicated polling: the other pages have no contacts list of
    // their own to piggyback the evaluation on (§2.2).
    const id = get(identity);
    if (id) {
      void api
        .listContactsSharedWith(id.userAddress)
        .then((contacts) => {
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
          /* the notifications leg is best-effort */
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

  // notext mode: legacy routes render the change notice; the tab bar (a
  // bleak-product chrome) never appears in notext mode at all.
  const gated = $derived(PRODUCT === 'notext' && isLegacyRoute(page.url.pathname));
</script>

<svelte:head>
  <!-- Concept §7.1.1: no bare app-name title; route-neutral join-flow identity. -->
  <title>{translate($locale, 'join.title')}</title>
</svelte:head>

<div class="app-shell">
  {#if gated}
    <ProductChangedNotice />
  {:else}
    {@render children()}
  {/if}
  {#if PRODUCT === 'bleak' && !isJoin}
    <TabBar />
  {/if}
</div>

<!-- (§SAFARI-26 CHROME TINT — REVERTED, owner directive 2026-12-09: the
     fixed edge strips flipped iOS 26 Safari into its solid-chrome mode
     (a viewport-constrained element near an edge triggers the "top bar
     tint" extension with DIFFERENT keyboard/pan semantics) and broke
     the §PAN-COMPENSATION keyboard flow — the whole chat slid out of
     view on keyboard open, bug-record-2.mp4. With the strips gone the
     sampler finds no qualifying element and the bars stay
     transparent-ish, showing the uniformly dark page beneath — the
     chrome matches by itself; the theme-color meta still covers
     Safari ≤ 18 / Chrome / installed apps.) -->

<!-- §VV DEBUG (temporary diagnostic): the live viewport readout,
     active only with ?vvdebug=1 in the URL (see the component header). -->
<VvDebug />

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
