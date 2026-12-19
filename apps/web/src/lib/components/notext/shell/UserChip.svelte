<script lang="ts">
  /**
   * UserChip (DESIGN §10, §3.1): GitHub avatar (24px, radius 6px) + login
   * (ellipsis) + a ghost logout icon button. Logout itself is the layout's
   * job (session store + navigation); this component only announces.
   */
  import type { NotextUser } from '@bleak/api-client/notext';
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    user: NotextUser;
    onlogout: () => void;
  }

  let { user, onlogout }: Props = $props();

  const logoutLabel = $derived(translate($locale, 'nt.shell.user.logout'));
  const initial = $derived(user.login.slice(0, 1).toUpperCase());
</script>

<div class="chip">
  {#if user.avatar_url && user.avatar_url !== ''}
    <img class="avatar" src={user.avatar_url} alt="" width="24" height="24" />
  {:else}
    <span class="avatar fallback" aria-hidden="true">{initial}</span>
  {/if}
  <span class="login">{user.login}</span>
  <button type="button" class="logout" aria-label={logoutLabel} title={logoutLabel} onclick={onlogout}>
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
  .logout {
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
  .logout:hover {
    color: var(--text-primary);
    background: var(--bg-overlay);
  }
  .logout:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
