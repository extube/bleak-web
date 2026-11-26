<script lang="ts">
  /**
   * TabBar (DESIGN §1.2 as amended by §4.41.B, TZ17-01): fixed bottom bar
   * with THREE tabs in the final order Notifications · Chats · Profile.
   * §4.41.A: the Contacts tab died with its route (the `contact-card` GLYPH
   * entry stays in the registry — the §4.40.G feed's contact items consume
   * it). §4.41.B: the Around tab left the bar (the /room route STAYS — the
   * §4.41.C header Around button + URL; the TAB_ICONS['/room'] entry stays
   * unused, append-only) and the Notifications tab joins ICON-ONLY: the
   * 16px `bell` glyph, no visible label; the accessible name is the new
   * `nav.notifications` key («Уведомления»/"Notifications") as the
   * visually-hidden label, gaining the existing `notif.dot_aria` clause
   * («есть новые уведомления»/"new notifications") while the 8px accent
   * badge-dot (top: -2px; right: -6px on the icon) is up — the dot mirrors
   * `$notificationsUnseen` (lib/stores/notifications.ts) and clears on
   * visiting /notifications (the §4.40.G-3 semantics, unchanged). Active =
   * `--color-accent` with the 2px accent active-dot UNDER THE ICON (no
   * label exists — the dot's anchor moved from under-label to under-icon).
   * Chats keeps icon + visible label + the `bleak.chatsSeen` dot
   * (`nav.chats.dot_aria`); Profile is unchanged. Bar chrome unchanged:
   * fixed bottom, 64px (`--bottom-tabbar-height`), `--color-surface`,
   * `.pixel-corners`, `nav` aria-label `nav.aria`, z-index 10. Targets ≥
   * 48px (`--touch-target`); `aria-current="page"` on the active tab;
   * /room and /notifications render the bar with NO active tab.
   */
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';
  import { chatsUnseen } from '#lib/stores/chatsSeen';
  import { notificationsUnseen } from '#lib/stores/notifications';
  import { TAB_ICONS, type IconName } from '#lib/components/icons/registry';

  type TabRoute = '/notifications' | '/chats' | '/profile';

  interface Tab {
    route: TabRoute;
    label: string;
    icon: IconName;
    active: boolean;
    /** §4.41.B-2: the Notifications tab is icon-only — no visible label. */
    iconOnly?: boolean;
    badge?: boolean;
    dotAria?: string;
  }

  // §4.41.B (TZ17-01): the final three-tab order — Notifications · Chats ·
  // Profile (§1.2's four-tab table and §4.40.E-1/E2's four-tab enumeration
  // superseded). The Notifications tab carries the notificationsUnseen dot;
  // the Chats dot (§1.2) is UNTOUCHED.
  const tabs = $derived<Array<Tab>>([
    {
      route: '/notifications',
      label: translate($locale, 'nav.notifications'),
      icon: TAB_ICONS['/notifications'],
      active: page.url.pathname.startsWith('/notifications'),
      iconOnly: true,
      badge: $notificationsUnseen,
      dotAria: translate($locale, 'notif.dot_aria')
    },
    {
      route: '/chats',
      label: translate($locale, 'nav.chats'),
      icon: TAB_ICONS['/chats'],
      active: page.url.pathname.startsWith('/chats'),
      badge: $chatsUnseen,
      dotAria: translate($locale, 'nav.chats.dot_aria')
    },
    {
      route: '/profile',
      label: translate($locale, 'nav.profile'),
      icon: TAB_ICONS['/profile'],
      active: page.url.pathname.startsWith('/profile')
    }
  ]);

  const navLabel = $derived(translate($locale, 'nav.aria'));
</script>

<nav class="tabbar pixel-corners" aria-label={navLabel}>
  {#each tabs as tab (tab.route)}
    <a
      href={resolve(tab.route)}
      class:active={tab.active}
      aria-current={tab.active ? 'page' : undefined}
    >
      <span class="icon" aria-hidden="true">
        <PixelIcon name={tab.icon} size={16} />
        {#if tab.badge}
          <span class="badge-dot"></span>
        {/if}
      </span>
      {#if tab.iconOnly}
        <!-- §4.41.B-2: the icon-only tab's accessible name is the
             visually-hidden nav.notifications label — it gains the
             notif.dot_aria clause while the badge dot is up (the §4.14.2
             dot-aria pattern). -->
        <span class="label sr-label">
          {tab.label}{#if tab.badge}&nbsp;<span class="dot-aria">{tab.dotAria}</span>{/if}
        </span>
      {:else}
        <span class="label">
          {tab.label}
          {#if tab.badge}<span class="dot-aria">{tab.dotAria}</span>{/if}
        </span>
      {/if}
      {#if tab.active}
        <!-- §4.41.B-2: with no label on the icon-only tab the 2px accent
             active-dot anchors UNDER THE ICON (same dot, moved anchor). -->
        <span class="active-dot" aria-hidden="true"></span>
      {/if}
    </a>
  {/each}
</nav>

<style>
  .tabbar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: var(--bottom-tabbar-height);
    display: flex;
    background: var(--color-surface);
    z-index: 10;
  }
  .tabbar a {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    color: var(--color-text-muted);
    min-height: var(--touch-target);
    font-size: 12px;
    letter-spacing: 0.02em;
    transition: color 120ms ease-out;
  }
  /* Three tabs (DESIGN §4.41.B): labels stay on one line at phone widths —
   * the label shrinks below the base size before it may wrap. */
  .tabbar .label {
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
  }
  @media (max-width: 380px) {
    .tabbar a {
      font-size: 11px;
      letter-spacing: 0;
    }
  }
  .tabbar a.active {
    color: var(--color-accent);
  }
  .icon {
    position: relative;
    display: inline-flex;
  }
  .badge-dot {
    position: absolute;
    top: -2px;
    right: -6px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--color-accent);
  }
  /* Visually-hidden text (§4.14.2 pattern): the badge dot is decoration —
   * the accessible name carries the unseen state instead; on the
   * icon-only Notifications tab the sr-label IS the accessible name. */
  .dot-aria,
  .sr-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .active-dot {
    width: 2px;
    height: 2px;
    border-radius: 50%;
    background: var(--color-accent);
  }
</style>
