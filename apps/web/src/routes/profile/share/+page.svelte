<script lang="ts">
  /**
   * /profile/share (owner directives 2026-12-21 + the 2026-12-24 bento
   * restyle): the Sharing block — the BentoPage shell (the back square
   * + the bold title + the muted subtitle) and, when an agent is
   * selected (the ?agent= param from /profile/agent's Share button,
   * else the active agent), the agent's public address card above the
   * platform link card — each with the copy icon-button and the social
   * share buttons (X / Telegram / WhatsApp / LinkedIn / Email — the
   * standard web-share intent URLs).
   */
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session } from '#lib/notext/session';
  import { activeAgent } from '#lib/notext/activeAgent';
  import { agentAddressUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import IconCopyButton from '#lib/components/notext/kit/IconCopyButton.svelte';
  import BentoPage from '#lib/components/notext/profile/BentoPage.svelte';
  import BentoCard from '#lib/components/notext/profile/BentoCard.svelte';

  const profileHref = resolve('/profile');

  const title = $derived(translate($locale, 'nt.profile.share.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const desc = $derived(translate($locale, 'nt.profile.share.desc' as MessageKey));
  const appLabel = $derived(translate($locale, 'nt.profile.share.app' as MessageKey));
  const agentLabel = $derived(translate($locale, 'nt.profile.share.agent' as MessageKey));
  const xLabel = $derived(translate($locale, 'nt.profile.share.x' as MessageKey));
  const tgLabel = $derived(translate($locale, 'nt.profile.share.telegram' as MessageKey));
  const waLabel = $derived(translate($locale, 'nt.profile.share.whatsapp' as MessageKey));
  const liLabel = $derived(translate($locale, 'nt.profile.share.linkedin' as MessageKey));
  const emailLabel = $derived(translate($locale, 'nt.profile.share.email' as MessageKey));

  const isDemo = $derived($session?.demo === true);

  // --- the agent resolution (?agent= → the active agent → the first owned) ---
  const agents = $derived($session?.agents ?? []);
  const routeAgent = $derived(page.url.searchParams.get('agent'));
  const agent = $derived.by(() => {
    if (agents.length === 0) return null;
    const fromRoute = routeAgent !== null ? agents.find((a) => a.id === routeAgent) : undefined;
    return fromRoute ?? agents.find((a) => a.id === $activeAgent) ?? agents[0] ?? null;
  });

  // --- the two shareable links ---------------------------------------------
  const appUrl = $derived(page.url.origin);
  const agentUrl = $derived(
    agent !== null ? agentAddressUrl(agent.slug, MODE) : null
  );

  type Social = { label: string; href: string; icon: 'x' | 'telegram' | 'whatsapp' | 'linkedin' | 'email' };

  /** The standard web-share intent URLs (the text carries the link). */
  function socials(url: string, text: string): Social[] {
    const u = encodeURIComponent(url);
    const t = encodeURIComponent(text);
    return [
      { label: xLabel, href: `https://twitter.com/intent/tweet?url=${u}&text=${t}`, icon: 'x' },
      { label: tgLabel, href: `https://t.me/share/url?url=${u}&text=${t}`, icon: 'telegram' },
      { label: waLabel, href: `https://wa.me/?text=${t}%20${u}`, icon: 'whatsapp' },
      { label: liLabel, href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, icon: 'linkedin' },
      {
        label: emailLabel,
        href: `mailto:?subject=${encodeURIComponent('notext')}&body=${t}%20${u}`,
        icon: 'email'
      }
    ];
  }
</script>

<BentoPage {title} backLabel={back} backHref={profileHref} subtitle={desc}>
  {#if isDemo}
    <p class="note">{translate($locale, 'nt.harness.empty.desc' as MessageKey)}</p>
  {:else}
    {#if agent !== null && agentUrl !== null}
      <BentoCard>
        <div class="link-row">
          <div class="link-text">
            <span class="link-label">{agentLabel}</span>
            <span class="link-value">{agentUrl}</span>
          </div>
          <IconCopyButton value={agentUrl} />
        </div>
        <div class="socials">
          {#each socials(agentUrl, agentLabel) as item (item.href)}
            <!-- the external intent URL is composed here, not a resolve()
                 route — the navigation rule cannot trace it. -->
            <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
            <a class="social" href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} title={item.label}>
              {@render SocialIcon(item.icon)}
            </a>
          {/each}
        </div>
      </BentoCard>
    {/if}
    <BentoCard>
      <div class="link-row">
        <div class="link-text">
          <span class="link-label">{appLabel}</span>
          <span class="link-value">{appUrl}</span>
        </div>
        <IconCopyButton value={appUrl} />
      </div>
      <div class="socials">
        {#each socials(appUrl, appLabel) as item (item.href)}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
          <a class="social" href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} title={item.label}>
            {@render SocialIcon(item.icon)}
          </a>
        {/each}
      </div>
    </BentoCard>
  {/if}
</BentoPage>

{#snippet SocialIcon(icon: 'x' | 'telegram' | 'whatsapp' | 'linkedin' | 'email')}
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    {#if icon === 'x'}
      <path d="M2.5 2.5 13.5 13.5M13.5 2.5 2.5 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
    {:else if icon === 'telegram'}
      <path d="M14 2.5 1.5 7.5l4 1.5 1.5 4.5 2.5-3 3 2z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
    {:else if icon === 'whatsapp'}
      <path d="M8 1.5A6.5 6.5 0 0 0 2.6 11.8L1.5 14.5l2.8-.9A6.5 6.5 0 1 0 8 1.5z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
      <path d="M5.8 5.4c.4 2.4 2.4 4.4 4.8 4.8l.9-1.2-1.7-.8-.8.6c-.8-.4-1.4-1-1.8-1.8l.6-.8-.8-1.7z" fill="currentColor" />
    {:else if icon === 'linkedin'}
      <rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
      <path d="M5 7v4M5 5v.5M8 11V8.5c0-.8.7-1.5 1.5-1.5S11 7.7 11 8.5V11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
    {:else}
      <rect x="1.5" y="3" width="13" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
      <path d="m2 4 6 4.5L14 4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" />
    {/if}
  </svg>
{/snippet}

<style>
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--nt-profile-muted);
    line-height: 1.6;
  }
  .link-row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    width: 100%;
    padding: 0 0 var(--nt-space-2);
  }
  .link-text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 2px;
  }
  .link-label {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .link-value {
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--nt-profile-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .socials {
    display: flex;
    gap: var(--nt-space-2);
    padding-top: var(--nt-space-2);
  }
  .social {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 1px solid var(--nt-profile-border);
    border-radius: var(--nt-radius-input);
    color: var(--nt-profile-muted);
  }
  .social:hover {
    background: var(--nt-profile-badge);
    color: var(--text-primary);
  }
  .social:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
