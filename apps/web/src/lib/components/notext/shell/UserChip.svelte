<script lang="ts">
  /**
   * UserChip (DESIGN §10, §3.1): GitHub avatar (24px, radius 6px) + login
   * (ellipsis) + a ghost SETTINGS icon button. NAV REFACTOR (owner
   * directive 2026-12-21): the old ghost Log out button is REPLACED —
   * the gear icon-button navigates to /profile (the unified settings
   * hub; the Log out button lives in the hub's session-exit block now).
   * The navigation itself is the layout's job (this component only
   * announces).
   */
  import type { NotextUser } from '@bleak/api-client/notext';
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    user: NotextUser;
    /** The settings icon-button → /profile. */
    onsettings: () => void;
  }

  let { user, onsettings }: Props = $props();

  const settingsLabel = $derived(translate($locale, 'nt.shell.nav.settings'));
  const initial = $derived(user.login.slice(0, 1).toUpperCase());
</script>

<div class="chip">
  {#if user.avatar_url && user.avatar_url !== ''}
    <img class="avatar" src={user.avatar_url} alt="" width="24" height="24" />
  {:else}
    <span class="avatar fallback" aria-hidden="true">{initial}</span>
  {/if}
  <span class="login">{user.login}</span>
  <button type="button" class="settings" aria-label={settingsLabel} title={settingsLabel} onclick={onsettings}>
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3" />
      <path
        d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M12.6 3.4l-1.4 1.4M4.8 11.2l-1.4 1.4"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linecap="round"
      />
    </svg>
  </button>
</div>

<style>
  .chip {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-width: 0;
  }
  .avatar {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    flex: none;
    object-fit: cover;
  }
  .fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    color: var(--text-secondary);
    font-family: var(--nt-font-sans);
    font-size: 12px;
  }
  .login {
    flex: 1;
    min-width: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .settings {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    flex: none;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .settings:hover {
    color: var(--text-primary);
    background: var(--bg-overlay);
  }
  .settings:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
