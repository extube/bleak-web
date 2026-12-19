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
  // notext design tokens (DESIGN §2, TZ §I1): declared once, on :root.
  import '#lib/components/notext/tokens-notext.css';
  import { onMount } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import { clearDocumentLocks } from '#lib/notext/appHeight';
  import { initLocale, locale, translate } from '#lib/i18n/locale';
  import VvDebug from '#lib/components/notext/VvDebug.svelte';

  let { children } = $props();

  onMount(() => {
    initLocale();
  });

  // The harness document-lock invariant (owner bug report 2026-12-15:
  // /harness or /harness/agents → /record left /record vertically
  // unscrollable until a reload). The harness owns the document-level
  // locks; they must NEVER leak outside /harness/*. After EVERY
  // navigation to a non-harness route, clear whatever the outgoing
  // harness tree left behind — a no-op when the teardown ran cleanly,
  // a repair when the real-flush ordering leaked it (the isolated
  // teardowns are provably clean; the leak lives only in the live SPA
  // flush). Never fires inside /harness/*, so it can never fight the
  // active driver. (afterNavigate is a client hook; clearDocumentLocks
  // additionally guards the document itself.)
  afterNavigate(({ to }) => {
    if (to?.url.pathname.startsWith('/harness')) return;
    clearDocumentLocks();
  });
</script>

<svelte:head>
  <!-- Concept §7.1.1: no bare app-name title; route-neutral join-flow identity. -->
  <title>{translate($locale, 'join.title')}</title>
</svelte:head>

<div class="app-shell">
  {@render children()}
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

<style>
  .app-shell {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }
</style>
