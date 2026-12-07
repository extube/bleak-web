<script lang="ts">
  /**
   * SubdomainPanel (DESIGN §4.6 §3, §10, TZ §8.5; §18.5a; §22.5.2): the
   * address card — the agent address (18px monospace + copy, composed
   * through the ONE §22.5.2 resolver: the LOCAL form
   * `localhost:5173/a2a/<slug>` in DEV, the canonical `slug.notext.me`
   * form in STAGE/PROD — byte-identical to the §18.5a display), the
   * Agent Card URL (absolute, 13px monospace + copy + external Open) and
   * the caption. Settings keeps address actions only — no url_mode
   * display anywhere (the identity card's chip is removed by DESIGN
   * §14.1.1). No fetch, no storage (TZ §I3); the copy buttons are the kit
   * IconCopyButton (DESIGN §18.1 sweep — icon→green-check, role="status"
   * announcement).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import IconCopyButton from '#lib/components/notext/kit/IconCopyButton.svelte';
  import { agentAddressUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';

  interface Props {
    slug: string;
  }

  let { slug }: Props = $props();

  const title = $derived(translate($locale, 'nt.settings.subdomain.title' as MessageKey));
  const caption = $derived(translate($locale, 'nt.settings.subdomain.caption' as MessageKey));
  const cardUrlLabel = $derived(
    translate($locale, 'nt.settings.subdomain.card_url' as MessageKey)
  );
  const openLabel = $derived(translate($locale, 'nt.settings.subdomain.open' as MessageKey));
  const copyLabel = $derived(translate($locale, 'nt.common.copy' as MessageKey));
  const copiedLabel = $derived(translate($locale, 'nt.settings.copied' as MessageKey));

  /** §22.5.2: the address composes through the ONE resolver (the same
   * source as the Sessions header link and the IdentityCard link).
   * Display/copy carry the scheme-free form — the resolver URL minus the
   * `http(s)://` prefix: `localhost:5173/a2a/<slug>` in LOCAL (the
   * address the user can actually open locally), the canonical
   * `slug.notext.me` form in STAGE/PROD. */
  const address = $derived(agentAddressUrl(slug, MODE));
  const domain = $derived(address.replace(/^https?:\/\//, ''));
  /** The hub serves the card at the canonical path — the absolute URL
   * (same origin) is what the user copies and opens elsewhere. */
  const cardPath = $derived(`/a2a/${encodeURIComponent(slug)}/.well-known/agent-card.json`);
  const cardUrl = $derived(
    typeof location !== 'undefined' && location.origin !== ''
      ? new URL(cardPath, location.origin).href
      : cardPath
  );
</script>

<section class="panel" id="subdomain" aria-labelledby="nt-settings-subdomain-title">
  <h2 class="panel-title" id="nt-settings-subdomain-title">{title}</h2>

  <div class="domain">
    <div class="domain-row">
      <span class="domain-text">{domain}</span>
      <IconCopyButton value={domain} label={copyLabel} copiedLabel={copiedLabel} />
    </div>
    <p class="caption">{caption}</p>
  </div>

  <div class="card-row">
    <span class="row-label">{cardUrlLabel}</span>
    <span class="card-url">{cardUrl}</span>
  </div>
  <div class="card-actions">
    <IconCopyButton value={cardUrl} label={copyLabel} copiedLabel={copiedLabel} />
    <!-- backend URL (the hub serves it), not a client route — rel=external
         exempts it from the route-resolve rule -->
    <a class="open" href={cardUrl} rel="external" target="_blank">{openLabel}</a>
  </div>
</section>

<style>
  .panel {
    display: grid;
    gap: var(--nt-space-3);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .domain {
    display: grid;
    gap: var(--nt-space-2);
    padding: var(--nt-space-4);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .domain-row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .domain-text {
    font-family: var(--nt-font-mono);
    font-size: 18px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
  }
  .caption {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
  }
  .card-row {
    display: flex;
    align-items: baseline;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .row-label {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .card-url {
    font-family: var(--nt-font-mono);
    font-size: 13px;
    color: var(--text-primary);
    overflow-wrap: anywhere;
  }
  .card-actions {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .open {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--accent-blue);
  }
  /* §7 focus discipline: the external Open link shows the focus ring too */
  .open:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
    border-radius: var(--nt-radius-input);
  }
</style>
