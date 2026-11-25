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
  import { api } from '#lib/api/client';
  import TabBar from '#lib/components/TabBar.svelte';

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

<style>
  .app-shell {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
</style>
