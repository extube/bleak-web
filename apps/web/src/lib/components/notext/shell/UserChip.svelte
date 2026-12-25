<script lang="ts">
  /**
   * UserChip (DESIGN §10, §3.1): GitHub avatar (24px, radius 6px) + login
   * (ellipsis) + a ghost SETTINGS icon button. NAV REFACTOR (owner
   * directive 2026-12-21): the old ghost Log out button is REPLACED —
   * the icon-button navigates to /profile (the unified settings
   * hub; the Log out button lives in the hub's session-exit block now).
   * Owner directive 2026-12-24: the glyph is the PROFILE-ACCOUNT person
   * icon (not the old gear). The navigation itself is the layout's job
   * (this component only announces).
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
    <!-- the profile-account glyph (the owner directive 2026-12-24: the
         bottom-zone button shows the person icon, not the gear) -->
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="5.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.3" />
      <path
        d="M2.5 13.5c0-2.5 2.5-4 5.5-4s5.5 1.5 5.5 4"
        fill="none"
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
    /* the reference footer's CIRCULAR avatar badge (2026-12-24) */
    border-radius: 50%;
    flex: none;
    object-fit: cover;
  }
  .fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--nt-profile-badge);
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
    background: color-mix(in srgb, var(--text-primary) 6%, transparent);
  }
  .settings:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
