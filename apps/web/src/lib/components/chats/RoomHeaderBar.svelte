<script lang="ts">
  /**
   * RoomHeaderBar (DESIGN §4.41.C, TZ17-01): the SHARED fixed 56px header
   * of /chats and /notifications — one component guarantees byte-identical
   * anatomy, one a11y surface and one parity/test target (the lean ruling,
   * §4.41.C-4). Left → right: the room `name` (Handjet, truncated — the
   * page-supplied ONE-getRoom-per-mount result, public read, no token, no
   * poller), then the right-aligned cluster: the QR icon-button (→
   * /profile?tab=qr — the user's OWN persona QR, the §4.40.F ruling,
   * unchanged), the NEW Around icon-button (→ /room; the §4.41.C-2 spec:
   * the existing `radar-dot` glyph — no new registry entry, the unused
   * TAB_ICONS['/room'] entry stays — 48px `--touch-target`, 16px glyph,
   * bare ink style, press = the pixel scale-down scale(0.88) over 90ms
   * with no opacity fade, `:focus-visible` accent ring, aria-label
   * `nav.room` — RU «Рядом» / EN "Around") and the blinking live-dot —
   * pulsing accent while `healthy`, solid muted in error/backoff (the §3.2
   * family). NO notifications bell here (§4.41.C-1 — the footer
   * Notifications tab supersedes the header bell on every page, /room
   * included).
   */
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';

  /** The page-supplied room name (one getRoom per mount); the address
   * stands in until it resolves and on failure (the §4.40.F pattern). */
  let { roomName, healthy = true }: { roomName: string | null; healthy?: boolean } = $props();
</script>

<header class="top-bar">
  <h2 class="room-name">{roomName ?? ''}</h2>
  <div class="tools">
    <!-- The QR icon-button → the user's OWN persona QR (§4.40.F ruling:
         /profile?tab=qr — the live badge-QR surface, §4.29.A). -->
    <a
      class="icon-btn"
      href="{resolve('/profile')}?tab=qr"
      aria-label={translate($locale, 'profile.tab.qr')}
    >
      <PixelIcon name="qr" size={16} />
    </a>
    <!-- §4.41.C-2: the Around icon-button — the radar-dot glyph, 48px
         target, 90ms scale(0.88) press, :focus-visible accent ring,
         aria-label nav.room, → /room. -->
    <a class="around" href={resolve('/room')} aria-label={translate($locale, 'nav.room')}>
      <PixelIcon name="radar-dot" size={16} />
    </a>
    <span class="live-dot" class:stalled={!healthy} aria-hidden="true"></span>
  </div>
</header>

<style>
  /* The fixed header — the /room top-bar recipe (§3.2 family): fixed, 56px,
   * --color-surface. */
  .top-bar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: 0 var(--space-3);
    background: var(--color-surface);
    z-index: 20;
  }
  .room-name {
    font-size: 24px;
    margin: 0;
    min-width: 0;
    max-width: 60%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-shrink: 0;
  }
  /* The header icon-buttons: the shared 48px icon-button pattern (≥48px
   * targets), muted glyph, hover/active → --color-text. */
  .icon-btn {
    width: var(--touch-target);
    height: var(--touch-target);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    border-radius: var(--radius-pill);
    transition: color 120ms ease-out;
  }
  .icon-btn:hover,
  .icon-btn:active {
    color: var(--color-text);
  }
  /* §4.41.C-2: the Around button — bare ink style (no chip/shadow/border);
   * press = the pixel scale-down scale(0.88) over 90ms, no opacity fade
   * (the §4.39.C-2 precedent); :focus-visible accent ring. */
  .around {
    width: var(--touch-target);
    height: var(--touch-target);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    border-radius: var(--radius-pill);
    transition: color 120ms ease-out, transform 90ms ease-out;
  }
  .around:hover,
  .around:active {
    color: var(--color-text);
  }
  .around:active {
    transform: scale(0.88);
  }
  .around:focus-visible {
    outline: 2px solid var(--color-accent);
    outline-offset: 2px;
  }
  /* Live dot: pulsing accent while the consuming page's health signal is
   * healthy; solid muted in error/backoff (§3.2 top bar). Opacity/scale
   * only (§4.6). */
  .live-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--color-accent);
    animation: live-pulse 1.6s ease-in-out infinite;
  }
  .live-dot.stalled {
    background: var(--color-text-muted);
    animation: none;
  }
  @keyframes live-pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.4;
      transform: scale(0.75);
    }
  }
</style>
