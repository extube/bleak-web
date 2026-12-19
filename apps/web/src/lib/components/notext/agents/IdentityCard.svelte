<script lang="ts">
  /**
   * IdentityCard (DESIGN §25.1, pass 11 — the reference-2.png LAYOUT
   * rebuild; /harness dark styles kept): display-only card. Top: the
   * Persona header (h2) + the top-right public-card link (16px
   * external-link glyph in the §13.0 28px ghost slot; the address AT ITS
   * ROOT through `agentAddressUrl(slug, MODE)`, target=_blank
   * rel=external, title = the full URL per §18.5a, aria =
   * nt.agents.identity.public). Below: the pixel-agent avatar LEFT (the
   * favicon/splash artwork §22.3/§23.5, 56×56, --nt-radius-card corners,
   * decorative) + a two-line text column — line 1 `@{slug}` is a real
   * <button> that opens the SAME JsonModal the removed View-JSON button
   * opened (the unchanged openJson() flow; tooltip/aria =
   * nt.agents.identity.view_json — also the modal's title; the modal's
   * pinned copy icon §17.1 is untouched) and line 2 the canonical
   * `{slug}.notext.me` domain (display text in EVERY mode, §22.1.2)
   * linking the subdomain root through the same §23.2 resolver, with the
   * kept IconCopyButton (green-check §13.0) copying the composed URL.
   * The Information section label + a two-row dl: Status (the SAME
   * green-Active/warning-Suspended StatusChip, semantics unchanged) and
   * Created (the created_at date part). The View-JSON action button, the
   * inline edit (name/description form → PUT /api/agents/{id}), the
   * Username meta row with its bare-slug copy chip and the boxed .domain
   * block with its caption are REMOVED (§25.1's disclosed removals —
   * flagged: name/description editing loses its UI anchor this pass; the
   * display name is no longer rendered). Share = the canonical
   * per-environment address itself (surfaced by the top-right link, line
   * 2 and its copy — no separate share button, §25.1.9).
   *
   * The bottom links row keeps exactly ONE item: the mode-composed Agent
   * Card external link (nt.agents.identity.card, the §23.2.3 machinery —
   * href/title/rel unchanged). A card-fetch failure renders the existing
   * ErrorCard (nt.agents.identity.card_error) under the Information rows.
   * No fetch, no storage (TZ §I3) — all I/O arrives as props. States:
   * the @{slug} click keeps the existing await-then-open flow (a re-click
   * refetches — unchanged).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { A2A_BASE_DOMAIN, agentAddressUrl, agentCardUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import type { AgentCard, NotextAgent } from '@bleak/api-client/notext';
  import agentIcon from '#lib/assets/agent.png';
  import IconCopyButton from '#lib/components/notext/kit/IconCopyButton.svelte';
  import StatusChip from '#lib/components/notext/kit/StatusChip.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import JsonModal from '#lib/components/notext/kit/JsonModal.svelte';

  interface Props {
    agent: NotextAgent;
    /** GET /a2a/{slug}/.well-known/agent-card.json (public; page-wired). */
    loadCard: () => Promise<AgentCard>;
    copyLabel: string;
    copiedLabel: string;
  }

  let { agent, loadCard, copyLabel, copiedLabel }: Props = $props();

  // --- i18n ---------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.agents.identity.title' as MessageKey));
  const infoLabel = $derived(translate($locale, 'nt.agents.identity.info' as MessageKey));
  const publicLabel = $derived(translate($locale, 'nt.agents.identity.public' as MessageKey));
  const createdLabel = $derived(translate($locale, 'nt.agents.identity.created' as MessageKey));
  const domainOpenLabel = $derived(translate($locale, 'nt.agents.domain.open' as MessageKey));
  const cardLabel = $derived(translate($locale, 'nt.agents.identity.card' as MessageKey));
  const viewJsonLabel = $derived(translate($locale, 'nt.agents.identity.view_json' as MessageKey));
  const cardErrorLabel = $derived(
    translate($locale, 'nt.agents.identity.card_error' as MessageKey)
  );
  const statusLabel = $derived(translate($locale, 'nt.agents.identity.status' as MessageKey));
  const statusActive = $derived(translate($locale, 'nt.agents.status.active' as MessageKey));
  const statusSuspended = $derived(
    translate($locale, 'nt.agents.status.suspended' as MessageKey)
  );
  // UI26-02 (§26.2.1): the block-description footer.
  const desc = $derived(translate($locale, 'nt.agents.identity.desc' as MessageKey));
  // §25.1.2/§25.1.5: both the top-right public-card link and the line-2
  // domain link compose through `agentAddressUrl(slug, MODE)` — the same
  // §23.2 matrix as before (PROD keeps the pinned trailing `/`; LOCAL /
  // DEVELOP open the hub form). The copy button copies the same composed
  // URL; the display keeps the canonical `{slug}.notext.me` text
  // (§22.1.2 — only the href is mode-resolved; the one-literal rule, §18.5a).
  const domain = $derived(`${agent.slug}.${A2A_BASE_DOMAIN}`);
  const domainUrl = $derived(agentAddressUrl(agent.slug, MODE));
  const status = $derived(agent.status === 'suspended' ? 'suspended' : 'active');
  const statusText = $derived(status === 'active' ? statusActive : statusSuspended);
  // §23.2: the "Agent Card" link stays mode-composed through
  // `agentCardUrl(slug, MODE)` — the §18.5a external-link pattern. The
  // JSON view's DATA path (loadCard → JsonModal) is unchanged.
  const cardUrl = $derived(agentCardUrl(agent.slug, MODE));

  // --- the Agent Card JSON view (the kit's focus-trapped JsonModal) ---------
  let cardOpen = $state(false);
  let card: AgentCard | null = $state(null);
  let cardError = $state(false);

  async function openJson(): Promise<void> {
    cardError = false;
    try {
      card = await loadCard();
      cardOpen = true;
    } catch {
      cardError = true;
    }
  }

  /** iso → the date part (deterministic, i18n-free). */
  function dateLabel(iso: string | undefined): string {
    return typeof iso === 'string' && iso.length >= 10 ? iso.slice(0, 10) : '';
  }
</script>

<section class="card" aria-labelledby="nt-agents-identity-title">
  <div class="top">
    <h2 class="panel-title" id="nt-agents-identity-title">{title}</h2>
    <!-- backend-served URL (the subdomain), not a client route — rel=external
         exempts it from the route-resolve rule (§18.5a pattern) -->
    <a
      class="public-link"
      href={domainUrl}
      target="_blank"
      rel="external"
      title={domainUrl}
      aria-label={publicLabel}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path
          d="M9.5 2.5h4v4M13.2 2.8 7.5 8.5M12 9.5v3.2a.8.8 0 0 1-.8.8H3.3a.8.8 0 0 1-.8-.8V4.8a.8.8 0 0 1 .8-.8h3.2"
          fill="none"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </a>
  </div>

  <div class="head">
    <!-- §25.1.3: the agent.png artwork (the 2026-12-10 mascot swap),
         display-only — no edit pencil, no photo change; decorative. -->
    <span class="avatar" aria-hidden="true"><img src={agentIcon} alt="" width="56" height="56" /></span>
    <div class="head-text">
      <h3 class="slug">
        <button
          type="button"
          class="slug-btn"
          onclick={() => void openJson()}
          title={viewJsonLabel}
          aria-label={viewJsonLabel}>@{agent.slug}</button
        >
      </h3>
      <div class="domain-row">
        <!-- backend-served URL (the subdomain), not a client route — rel=external
             exempts it from the route-resolve rule (§18.5a pattern) -->
        <a
          class="mono domain-text"
          href={domainUrl}
          target="_blank"
          rel="external"
          title={domainUrl}
          aria-label={domainOpenLabel}>{domain}</a
        >
        <IconCopyButton value={domainUrl} label={copyLabel} copiedLabel={copiedLabel} />
      </div>
    </div>
  </div>

  <p class="section-label">{infoLabel}</p>

  <dl class="info">
    <div class="row">
      <dt>{statusLabel}</dt>
      <dd><StatusChip status={status} label={statusText} /></dd>
    </div>
    <div class="row">
      <dt>{createdLabel}</dt>
      <dd>{dateLabel(agent.created_at)}</dd>
    </div>
  </dl>

  {#if cardError}
    <ErrorCard message={cardErrorLabel} />
  {/if}

  <div class="links">
    <!-- backend URL (the hub / the subdomain serves it), not a client
         route — rel=external exempts it from the route-resolve rule.
         §23.2: mode-composed via agentCardUrl; the §18.5a external-link
         pattern (target=_blank rel=external, title = the full URL). -->
    <a class="link" href={cardUrl} target="_blank" rel="external" title={cardUrl}>{cardLabel}</a>
  </div>

  <!-- UI26-02 (§26.2.1): the block-description footer — the block shell's
       last child (purely additive, muted small text) -->
  <p class="block-desc">{desc}</p>
</section>

<!-- the @{slug} entry — the kit's focus-trapped modal (Esc + focus return,
     §2.9); its pinned bottom-right copy icon (§17.1) is untouched -->
<JsonModal bind:open={cardOpen} title={viewJsonLabel} value={card} />

<style>
  .card {
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nt-space-3);
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  /* §25.1.2: the 16px external-link glyph in the §13.0 28px ghost slot —
     text-secondary → text-primary hover, §7 ring. */
  .public-link {
    width: 28px;
    height: 28px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .public-link:hover {
    color: var(--text-primary);
  }
  .public-link:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    min-width: 0;
  }
  .avatar {
    width: 56px;
    height: 56px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--nt-radius-card);
    overflow: hidden;
    background: var(--bg-overlay);
  }
  .head-text {
    display: grid;
    gap: var(--nt-space-1);
    min-width: 0;
  }
  .slug {
    margin: 0;
  }
  /* §25.1.4: a text-styled real <button> — transparent, borderless,
     cursor: pointer, 16px/600 text-primary, hover underline; the subtle
     affordance is cursor + tooltip (deliberately NOT link-blue). */
  .slug-btn {
    padding: 0;
    background: transparent;
    border: none;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-primary);
    cursor: pointer;
    overflow-wrap: anywhere;
    text-align: left;
  }
  .slug-btn:hover {
    text-decoration: underline;
  }
  .slug-btn:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .domain-row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    min-width: 0;
  }
  .mono {
    font-family: var(--nt-font-mono);
  }
  .domain-text {
    font-size: 13px;
    color: var(--text-secondary);
    overflow-wrap: anywhere;
  }
  .domain-text:hover {
    color: var(--accent-blue);
  }
  .domain-text:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .section-label {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  /* §25.1.7: the two-row Information dl — label left / value right. */
  .info {
    margin: 0;
    display: grid;
    gap: var(--nt-space-2);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--nt-space-3);
  }
  .row dt {
    min-width: 90px;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .row dd {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    text-align: right;
  }
  .links {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
    flex-wrap: wrap;
  }
  .link {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  /* UI26-02 (§26.2.1): the block-description footer — muted small text,
     the block shell's last child */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
</style>
