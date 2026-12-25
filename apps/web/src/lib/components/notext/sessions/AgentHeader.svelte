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
    </a>
  {:else}
    <span class="agent plain">
      <span class="icon"><img src={agentIcon} alt="" width="20" height="20" /></span>
      <span class="name">{name}</span>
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
  {#if quotaPercent === null}
    <!-- 2026-12-25 owner correction (bug-example-15): the white line IS
         the token-limit bar — the separate blue strip is retired. It
         spans the WHOLE header width except the left/right padding
         intervals; with a quota the fill's width = the burned percent,
         with no quota tracking it stays the plain full line. -->
    <span class="tab-track plain" aria-hidden="true"><span class="tab-fill"></span></span>
  {:else}
    <span
      class="tab-track"
      role="progressbar"
      aria-label={translate($locale, 'nt.chat.quota.bar')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={quotaPercent}
    >
      <span
        class="tab-fill"
        style:width="{Math.min(100, Math.max(quotaPercent ?? 0, 0))}%"
      ></span>
    </span>
  {/if}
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
  }
  /* THE TOKEN-LIMIT LINE (2026-12-25 owner correction, bug-example-15):
   * the white line under the header IS the burned-limit bar — the old
   * blue strip is gone. The track spans the WHOLE header width except
   * the left/right padding intervals (the same --nt-space-4 the header
   * content is inset by); the fill's width = the token consumption
   * percent of the track, 400ms ease-out on refreshes (the old §QUOTA
   * bar's motion, now in white). */
  .tab-track {
    position: absolute;
    left: var(--nt-space-4);
    right: var(--nt-space-4);
    bottom: 0;
    height: 2px;
    pointer-events: none;
  }
  .tab-fill {
    display: block;
    height: 100%;
    background: var(--text-primary);
    border-radius: 1px 1px 0 0;
    transition: width 400ms ease-out;
  }
  /* no quota tracking → the plain full line (the references) */
  .tab-track.plain .tab-fill {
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
