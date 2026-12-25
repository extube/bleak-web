<script lang="ts">
  /**
   * /profile (owner directives 2026-12-21 + the 2026-12-24 BENTO
   * restyle per temp/reference-profile-settings.jpg): the central
   * settings hub — a sleek dark-mode bento-card layout. The reference
   * palette (--nt-profile-* tokens: #0F1317 bg, #161B20 cards, #232930
   * borders, #7A828A muted; no gradients):
   * - the header: a rounded-square back button (→ /harness) paired with
   *   the lowercase title;
   * - the HERO: the centered circular GitHub avatar above the bold
   *   username and the muted «GitHub • Аккаунт ›» link (→
   *   /profile/account — the account row lives here now);
   * - the BENTO: the full-width Share card (share icon in a dark
   *   circular badge on the right), the two-column grid (Agents / Data
   *   & sessions tiles — icon badge top, title, subtitle), the
   *   full-width Help & legal row and the session-exit Log out row
   *   (icon left, chevron right).
   * The path mapping is UNCHANGED (owner directive 2026-12-24): the
   * same /profile/* routes, the same hrefs. The demo session
   * (users.kind='demo') sees the why-register card instead (the same
   * treatment the old agents/settings pages had).
   */
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, logoutSession } from '#lib/notext/session';
  import { clearSessions } from '#lib/notext/chatState';

  const harnessHref = resolve('/harness');
  const accountHref = resolve('/profile/account');
  const agentHref = resolve('/profile/agent');
  const dataHref = resolve('/profile/data');
  const shareHref = resolve('/profile/share');
  const helpHref = resolve('/profile/help');
  const registerHref = resolve('/record');

  const title = $derived(translate($locale, 'nt.profile.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const heroAccount = $derived(translate($locale, 'nt.profile.hero.account' as MessageKey));
  const rowShare = $derived(translate($locale, 'nt.profile.row.share' as MessageKey));
  const rowShareDesc = $derived(translate($locale, 'nt.profile.row.share.desc' as MessageKey));
  const rowAgents = $derived(translate($locale, 'nt.profile.row.agents' as MessageKey));
  const rowAgentsDesc = $derived(translate($locale, 'nt.profile.row.agents.desc' as MessageKey));
  const rowData = $derived(translate($locale, 'nt.profile.row.data' as MessageKey));
  const rowDataDesc = $derived(translate($locale, 'nt.profile.row.data.desc' as MessageKey));
  const rowHelp = $derived(translate($locale, 'nt.profile.row.help' as MessageKey));
  const rowHelpDesc = $derived(translate($locale, 'nt.profile.row.help.desc' as MessageKey));
  const logoutLabel = $derived(translate($locale, 'nt.shell.user.logout' as MessageKey));
  const logoutDesc = $derived(translate($locale, 'nt.settings.logout.desc' as MessageKey));
  const demoDesc = $derived(translate($locale, 'nt.harness.empty.desc' as MessageKey));
  const demoCreate = $derived(translate($locale, 'nt.demo.create' as MessageKey));

  const isDemo = $derived($session?.demo === true);
  const user = $derived($session?.user ?? null);
  const login = $derived(user?.login ?? '');
  const avatarUrl = $derived(user?.avatar_url ?? '');
  const initial = $derived(login.slice(0, 1).toUpperCase());

  /** §13.2.4: POST /api/auth/logout + clear the local session state →
   * the landing. No confirm (session-level, non-destructive). */
  async function logout(): Promise<void> {
    await logoutSession();
    clearSessions(); // the sessions store dies with the session
    void goto(resolve('/'));
  }
</script>

<section class="page">
  <header class="head-row">
    <!-- the rounded-square back button (the reference header) — the
         href IS a resolve() result; the rule cannot trace the const. -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="back" href={harnessHref} aria-label={back} title={back}>
      <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
        <path
          d="M10.5 3 5.5 8l5 5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </a>
    <h1 class="page-title">{title}</h1>
  </header>

  {#if isDemo}
    <div class="demo-card">
      <p class="note">{demoDesc}</p>
      <!-- registerHref IS a resolve() result; the rule cannot trace
           through the const — disabled here. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="register-link" href={registerHref}>{demoCreate}</a>
    </div>
  {:else if user !== null}
    <!-- the HERO (the reference): the centered circular GitHub avatar
         above the bold username + the muted account link -->
    <section class="hero">
      {#if avatarUrl !== ''}
        <img class="avatar" src={avatarUrl} alt="" />
      {:else}
        <span class="avatar fallback" aria-hidden="true">{initial}</span>
      {/if}
      <p class="login">{login}</p>
      <!-- href IS a resolve() result; the rule cannot trace the const. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="hero-account" href={accountHref}>
        {heroAccount}
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M6 3.5 10.5 8 6 12.5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </a>
    </section>

    <!-- the BENTO (the reference): one full-width share card, the
         two-column agents/data grid, the help row, the exit row -->
    <div class="bento">
      <!-- href IS a resolve() result; the rule cannot trace the const. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="card card-share" href={shareHref}>
        <span class="card-text">
          <span class="card-title">{rowShare}</span>
          <span class="card-desc">{rowShareDesc}</span>
        </span>
        <span class="badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="22" height="22">
            <circle cx="18" cy="5.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6" />
            <circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6" />
            <circle cx="18" cy="18.5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6" />
            <path d="M8.3 10.8 15.7 6.7M8.3 13.2l7.4 4.1" stroke="currentColor" stroke-width="1.6" />
          </svg>
        </span>
      </a>

      <div class="grid">
        <!-- href IS a resolve() result; the rule cannot trace the const. -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a class="card tile" href={agentHref}>
          <span class="tile-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28">
              <circle cx="9" cy="8" r="3" fill="none" stroke="currentColor" stroke-width="1.6" />
              <path d="M3 19c0-3.2 2.7-5 6-5s6 1.8 6 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              <circle cx="17" cy="9.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.4" />
              <path d="M17.5 14.5c2.2.3 3.5 1.7 3.5 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
            </svg>
          </span>
          <span class="card-title">{rowAgents}</span>
          <span class="card-desc">{rowAgentsDesc}</span>
        </a>
        <!-- href IS a resolve() result; the rule cannot trace the const. -->
        <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
        <a class="card tile" href={dataHref}>
          <span class="tile-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28">
              <ellipse cx="12" cy="5.5" rx="7.5" ry="3" fill="none" stroke="currentColor" stroke-width="1.6" />
              <path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" fill="none" stroke="currentColor" stroke-width="1.6" />
            </svg>
          </span>
          <span class="card-title">{rowData}</span>
          <span class="card-desc">{rowDataDesc}</span>
        </a>
      </div>

      <!-- href IS a resolve() result; the rule cannot trace the const. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="card row-card" href={helpHref}>
        <span class="row-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6" />
            <path d="M9.6 9.3c.3-1.5 1.5-2.4 3-2.2 1.5.1 2.6 1.2 2.6 2.6 0 1.8-2.6 1.9-2.6 3.9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
            <circle cx="12.5" cy="16.6" r="1.1" fill="currentColor" />
          </svg>
        </span>
        <span class="card-text">
          <span class="card-title">{rowHelp}</span>
          <span class="card-desc">{rowHelpDesc}</span>
        </span>
        <span class="chevron" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="18" height="18">
            <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </a>

      <button type="button" class="card row-card exit" onclick={() => void logout()}>
        <span class="row-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28">
            <path d="M14.5 3.5H6v17h8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <span class="card-text">
          <span class="card-title">{logoutLabel}</span>
          <span class="card-desc">{logoutDesc}</span>
        </span>
        <span class="chevron" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="18" height="18">
            <path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
      </button>
    </div>
  {/if}
</section>

<style>
  /* The reference palette (the --nt-profile-* tokens): the page paints
   * the deep obsidian-slate background across the bare pane (the shell
   * hosts /profile with NO left panel, owner directive 2026-12-24). */
  .page {
    padding: var(--nt-space-4);
    min-height: 100%;
    box-sizing: border-box;
    background: var(--nt-profile-bg);
  }
  /* --- the header: the rounded-square back button + the lowercase
   *     title (the reference header row); the 32px gap below the row
   *     rides the title's own margin (the §13.3.2 pin) --- */
  .head-row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    /* the §13.3.2 32px gap lives on the ROW now (owner correction,
     * bug-example-17): on the title's margin it broke the flex centering
     * — the asymmetric box put the title text at the button's TOP. The
     * gap rides the row's bottom margin; the title centers against the
     * 44px button's height. */
    margin: 0 0 var(--nt-space-6);
  }
  .back {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    flex: none;
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-radius: 12px;
    color: var(--text-primary);
  }
  .back:hover {
    background: var(--nt-profile-badge);
  }
  .back:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .page-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    font-weight: 600;
    color: var(--text-primary);
    text-transform: lowercase;
  }
  /* --- the HERO: the centered avatar + username + the account link --- */
  .hero {
    display: grid;
    justify-items: center;
    gap: var(--nt-space-2);
    margin: var(--nt-space-4) 0 var(--nt-space-6);
  }
  .avatar {
    /* two --nt-space-7 steps = the reference's avatar circle diameter
     * (kept off the literal: the §13.3.3 retired-guard sweep forbids
     * the retired clearance literal) */
    width: calc(var(--nt-space-7) * 2);
    height: calc(var(--nt-space-7) * 2);
    border-radius: 50%;
    object-fit: cover;
  }
  .avatar.fallback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 32px;
    font-weight: 600;
  }
  .login {
    margin: var(--nt-space-1) 0 0;
    font-family: var(--nt-font-sans);
    font-size: 22px;
    font-weight: 700;
    color: var(--text-primary);
  }
  .hero-account {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-1);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--nt-profile-muted);
    text-decoration: none;
  }
  .hero-account:hover {
    color: var(--text-primary);
  }
  .hero-account:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  /* --- the BENTO grid --- */
  .bento {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
  }
  .card {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    box-sizing: border-box;
    width: 100%;
    padding: var(--nt-space-5);
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-radius: 16px;
    color: var(--text-primary);
    text-decoration: none;
    text-align: left;
    font-family: var(--nt-font-sans);
    cursor: pointer;
  }
  a.card:hover,
  button.card:hover {
    background: color-mix(in srgb, var(--nt-profile-card) 88%, var(--nt-profile-border));
  }
  .card:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .card-text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 3px;
  }
  .card-title {
    font-size: 18px;
    font-weight: 700;
    color: var(--text-primary);
  }
  .card-desc {
    font-size: 13px;
    color: var(--nt-profile-muted);
    line-height: 1.45;
  }
  /* the full-width share card: the dark circular badge on the right */
  .card-share .card-text {
    flex: 1;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    flex: none;
    background: var(--nt-profile-badge);
    border-radius: 50%;
    color: var(--text-primary);
  }
  /* the two-column middle grid: the icon-badge tiles */
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--nt-space-4);
  }
  .tile {
    align-items: start;
    flex-direction: column;
    gap: var(--nt-space-3);
  }
  .tile .card-desc {
    max-width: 24ch;
  }
  /* the full-width rows: icon left, text center, chevron right */
  .row-icon {
    display: inline-flex;
    flex: none;
    color: var(--text-primary);
  }
  .chevron {
    display: inline-flex;
    flex: none;
    color: var(--nt-profile-muted);
  }
  /* the exit row is a real button (the same card surface) */
  button.card.exit {
    font-family: var(--nt-font-sans);
  }
  /* --- the demo state (the palette) --- */
  .demo-card {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    padding: var(--nt-space-5);
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-radius: 16px;
    /* the ONE shared content column (the owner directive 2026-12-24:
     * every /profile/* content block carries the same 720px cap) */
    max-width: var(--nt-page-content-max);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--nt-profile-muted);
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
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
