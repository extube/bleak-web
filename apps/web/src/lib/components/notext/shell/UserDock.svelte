<script lang="ts">
  /**
   * UserDock (DESIGN §13.3.3): the shell's mobile-only bottom-centered
   * dock — a vertical pill fixed above the viewport bottom with the
   * log-out icon button on top and the user avatar below it (tap →
   * Settings, preserving the rail-avatar's navigation). The dock renders
   * below 768px only; on desktop the sidebar's user chip is the user
   * surface. Presentational: the layout owns the logout and navigation.
   * i18n: reuses `nt.shell.user.logout` (§13.8 — no new keys).
   */
  import type { NotextUser } from '@bleak/api-client/notext';
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    user: NotextUser;
    onlogout: () => void;
    onsettings: () => void;
  }

  let { user, onlogout, onsettings }: Props = $props();

  const logoutLabel = $derived(translate($locale, 'nt.shell.user.logout'));
  const settingsLabel = $derived(translate($locale, 'nt.shell.nav.settings'));
  const initial = $derived(user.login.slice(0, 1).toUpperCase());
</script>

<div class="dock">
  <button
    type="button"
    class="dock-logout"
    aria-label={logoutLabel}
    title={logoutLabel}
    onclick={onlogout}
  >
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d="M10 2.5H4.5v11H10M7 8h6.5M11 5.5 13.5 8 11 10.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
  <button
    type="button"
    class="dock-avatar"
    aria-label={settingsLabel}
    title={settingsLabel}
    onclick={onsettings}
  >
    {#if user.avatar_url && user.avatar_url !== ''}
      <img src={user.avatar_url} alt="" width="36" height="36" />
    {:else}
      <span class="dock-avatar-fallback" aria-hidden="true">{initial}</span>
    {/if}
  </button>
</div>

<style>
  .dock {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--nt-space-2);
    position: fixed;
    bottom: var(--nt-space-4);
    left: 50%;
    transform: translateX(-50%);
    z-index: 30;
    padding: var(--nt-space-2);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: 20px;
    box-sizing: border-box;
  }
  .dock-logout,
  .dock-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    flex: none;
    background: transparent;
    border: none;
    border-radius: 50%;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .dock-logout:hover,
  .dock-avatar:hover {
    background: var(--bg-overlay);
  }
  .dock-logout:focus-visible,
  .dock-avatar:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .dock-avatar img {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
  }
  .dock-avatar-fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: 50%;
  }
  /* §13.3.3: mobile-only — desktop keeps the sidebar's user chip */
  @media (min-width: 768px) {
    .dock {
      display: none;
    }
  }
</style>
