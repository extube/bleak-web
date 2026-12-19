<script lang="ts">
  /**
   * /harness/settings (DESIGN §4.6, TZ §8.5): the connection cockpit —
   * the shared SettingsView (token custody, connection, subdomain).
   * The /harness/token deep-link mounts the SAME component (RENDER,
   * never a redirect); the sidebar highlights Settings for both URLs.
   * §13.3.2: the content column's left margin + the 32px title gap.
   *
   * GUEST branch (owner directive 2026-12-15): the same treatment as
   * the agents page — the why-register description + the "Create your
   * agent" button opening /record; no settings/token controls.
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import SettingsView from '#lib/components/notext/settings/SettingsView.svelte';

  const title = $derived(translate($locale, 'nt.shell.nav.settings' as MessageKey));
  const registerHref = resolve('/record');
  const isGuest = $derived($session?.guest === true);
  const guestDesc = $derived(translate($locale, 'nt.harness.empty.desc' as MessageKey));
  const guestCreate = $derived(translate($locale, 'nt.guest.create' as MessageKey));
</script>

<section class="page">
  <h1 class="page-title">{title}</h1>
  {#if isGuest}
    <div class="guest-card">
      <p class="note">{guestDesc}</p>
      <!-- registerHref IS a resolve() result; the rule cannot trace
           through the const — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="register-link" href={registerHref}>{guestCreate}</a>
    </div>
  {:else}
    <SettingsView />
  {/if}
</section>

<style>
  /* §14.2.1: the Settings content column — 16px all round below 768px;
   * 64px left AND right + 32px top and bottom at ≥768px (right = left
   * per the owner). The §13.3.2 title gap (32px below the page title)
   * stays on top of this. */
  .page {
    padding: var(--nt-space-4);
  }
  .page-title {
    margin: 0 0 var(--nt-space-6);
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  /* The guest card — the same shell as the agents page's no-agent
   * card (one shared pattern). */
  .guest-card {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .register-link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  .register-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      /* §23.4 + UI24-02 (§26.5): the WHOLE page column (title + content)
       * is capped and centered as one unit — the cap composes through
       * the ONE shared token (--nt-page-content-max, 760px — the
       * process design decision disclosed in the amendment), the 64px
       * padding inside it. Desktop-only (mobile stays full-width,
       * §14.2.1); no vertical-space change (§13.3.1 pane scroll + the
       * pass-2/5 margin pins stand). */
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
