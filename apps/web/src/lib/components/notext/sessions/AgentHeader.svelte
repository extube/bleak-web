<script lang="ts">
  /**
   * AgentHeader (DESIGN §10, §4.3 state C; §18.5a; §23.5): the compact 48px
   * header — left: the agent's icon + name as ONE clickable HTTP link to
   * the agent's subdomain address https://<slug>.notext.me (recomposed by
   * the /harness page from the shared A2A_BASE_DOMAIN constant — the
   * §18.5a owner override of the §9.5 never-recompose rule;
   * target="_blank" rel="external" + the full URL as the title). Right:
   * the connection status chip (nt.chat.status.*), linked to
   * /harness/settings#token in the two problem states.
   *
   * §23.5 (pass 10): the in-app icon is the favicon's pixel agent —
   * the agent.png artwork at 20px, decorative, no plate —
   * in BOTH branches; the old gradient-disc artwork left the header.
   *
   * DEMO branch (owner directive 2026-12-15): a demo session renders a
   * "Create your agent" button in the header's top-left INSTEAD of the
   * agent name link — the sandbox agent is hidden (its public page
   * answers 404), so the name must not link anywhere; the button opens
   * /record (the create-agent flow).
   */
  import agentIcon from '#lib/assets/agent.png';
  import StatusChip from '#lib/components/notext/kit/StatusChip.svelte';
  import { resolve } from '$app/paths';
  import { locale, translate } from '#lib/i18n/locale';

  interface Props {
    name: string;
    /** The recomposed subdomain URL (§18.5a; may be null — plain block). */
    url: string | null;
    status: 'connected' | 'invalid' | 'suspended' | 'none';
    /** §QUOTA (owner request 2026-12-08): the burned daily limit in
     * percent (0–100); null = the quota is disabled → no bar. The strip
     * rides the header's bottom-border line: the same 1px height, the
     * blue accent, the width = the burned percent. */
    quotaPercent?: number | null;
    /** Demo session? → the Log in button replaces the name link. */
    demo?: boolean;
  }

  let { name, url, status, quotaPercent = null, demo = false }: Props = $props();

  const statusLabel = $derived(translate($locale, `nt.chat.status.${status}`));
  const openLabel = $derived(translate($locale, 'nt.chat.header.open', { name }));
  const registerLabel = $derived(translate($locale, 'nt.demo.create'));
</script>

<header class="header">
  {#snippet tabLine()}
    {#if quotaPercent === null}
      <!-- 2026-12-25 owner correction (bug-example-15): the white tab
           line IS the token-limit line — the separate blue strip is
           retired. With no quota tracking the line stays the plain full
           tab underline; with a quota its width = the burned percent
           (100% = the full tab underline). -->
      <span class="tab-line plain" aria-hidden="true"></span>
    {:else}
      <span
        class="tab-line"
        role="progressbar"
        aria-label={translate($locale, 'nt.chat.quota.bar')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={quotaPercent}
        style:width="{Math.min(100, Math.max(quotaPercent ?? 0, 0))}%"
      ></span>
    {/if}
  {/snippet}
  {#if demo}
    <!-- DEMO: the sandbox agent's public page is a 404 (hidden agent) —
         the name link is replaced by the register-agent button
         (→ /record, the create-agent flow). -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a class="register" href={resolve('/record')}>{registerLabel}</a>
  {:else if url !== null && url !== ''}
    <a class="agent" href={url} target="_blank" rel="external" title={url} aria-label={openLabel}>
      <span class="icon"><img src={agentIcon} alt="" width="20" height="20" /></span>
      <span class="name">{name}</span>
      {@render tabLine()}
    </a>
  {:else}
    <span class="agent plain">
      <span class="icon"><img src={agentIcon} alt="" width="20" height="20" /></span>
      <span class="name">{name}</span>
      {@render tabLine()}
    </span>
  {/if}
  <span class="status">
    {#if status === 'invalid' || status === 'suspended'}
      <!-- the #tokens anchor rides on a resolved route (the profile
           tokens deep link — the owner directive 2026-12-21) -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="status-link" href={resolve('/profile/account/tokens')}>{statusLabel}</a>
    {:else}
      <StatusChip status={status === 'connected' ? 'active' : status} label={statusLabel} />
    {/if}
  </span>
</header>

<style>
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nt-space-3);
    min-height: 48px;
    padding: 0 var(--nt-space-4);
    border-bottom: 1px solid var(--border-muted);
    min-width: 0;
    position: relative;
  }
  .agent {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-width: 0;
    text-decoration: none;
    color: var(--text-primary);
    /* the tab line anchors to the header's bottom border under the tab
     * (the stretch pins the line to the header's exact bottom edge) */
    align-self: stretch;
    position: relative;
  }
  /* THE TOKEN-LIMIT LINE (2026-12-25 owner correction, bug-example-15):
   * the white line under the agent name IS the burned-limit bar — the
   * old blue strip is gone. Width = the token consumption percent of the
   * tab's width (100% = the full tab underline); 400ms ease-out on
   * refreshes (the old §QUOTA bar's motion, now in white). */
  .tab-line {
    position: absolute;
    left: 0;
    bottom: 0;
    height: 2px;
    background: var(--text-primary);
    border-radius: 1px 1px 0 0;
    transition: width 400ms ease-out;
    pointer-events: none;
  }
  /* no quota tracking → the plain full tab underline (the references) */
  .tab-line.plain {
    width: 100%;
  }
  /* The demo branch's register-agent button (compact, the same 48px
   * header row). */
  .register {
    display: inline-flex;
    align-items: center;
    padding: 4px var(--nt-space-3);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--nt-link, var(--accent-blue)); /* white link ink on the harness */
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
  }
  .register:hover {
    border-color: var(--accent-green, var(--accent-blue));
  }
  .register:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .agent.plain {
    cursor: default;
  }
  a.agent:hover .name {
    text-decoration: underline;
  }
  a.agent:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
  .icon {
    display: inline-flex;
    flex: none;
  }
  .name {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .status {
    flex: none;
  }
  .status-link {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--nt-link, var(--accent-blue)); /* white link ink on the harness */
    text-decoration: none;
  }
  .status-link:hover {
    text-decoration: underline;
  }
  .status-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
</style>
