<script lang="ts">
  /**
   * /profile/account/agent/[id]/contacts (owner directive 2026-12-21):
   * the Edit-contact-info sub-view — the OWNER-contacts session surface
   * (GET/POST/PUT/DELETE /api/me/agents/{id}/contacts — the cookie
   * flows, no agent token) via the shared ContactsPanel. The <id>
   * parameter IS the selected agent; an unknown id redirects back to
   * /profile/agent. Back navigation to /profile/agent?agent=<id>.
   */
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { notext } from '#lib/notext/api';
  import { session } from '#lib/notext/session';
  import { humanMessage, isApiError } from '#lib/notext/agentSurface';
  import ContactsPanel from '#lib/components/notext/agents/ContactsPanel.svelte';
  import BentoPage from '#lib/components/notext/profile/BentoPage.svelte';
  import type { ContactInput, OwnerContact } from '@bleak/api-client/notext';

  const agentHref = resolve('/profile/agent');

  const title = $derived(translate($locale, 'nt.agents.contacts.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));

  // --- the agent resolution (the <id> param) ------------------------------
  const routeId = $derived(page.params.id ?? '');
  const agent = $derived(
    ($session?.agents ?? []).find((owned) => owned.id === routeId) ?? null
  );
  const contactsHref = $derived(`${agentHref}?agent=${encodeURIComponent(routeId)}`);

  onMount(() => {
    if (agent === null) void goto(agentHref, { replaceState: true });
  });

  // --- contacts (the session surface — the cookie flows, NO bearer) ---
  type ContactsStatus = 'loading' | 'ready' | 'error';
  let contacts = $state<OwnerContact[]>([]);
  let contactsStatus = $state<ContactsStatus>('loading');
  let contactsError = $state<{ message: string; code: string } | null>(null);

  async function loadContacts(agentId: string): Promise<void> {
    contactsStatus = 'loading';
    contactsError = null;
    try {
      // ?? []: the hub marshals an EMPTY contact list as `null` (the Go nil
      // slice) — normalize before the store (bug 2026-12-18, the 500 page)
      contacts = (await notext.listMyAgentContacts(agentId)) ?? [];
      contactsStatus = 'ready';
    } catch (error) {
      contactsStatus = 'error';
      contactsError = { message: humanMessage(error), code: isApiError(error) ? error.code : '' };
    }
  }

  /** Loaded per agent change. */
  $effect(() => {
    if (agent === null) return;
    void loadContacts(agent.id);
  });

  async function contactsCreate(input: ContactInput): Promise<void> {
    if (agent === null) return;
    await notext.createMyAgentContact(agent.id, input);
    await loadContacts(agent.id);
  }

  async function contactsUpdate(contactId: string, input: ContactInput): Promise<void> {
    if (agent === null) return;
    await notext.updateMyAgentContact(agent.id, contactId, input);
    await loadContacts(agent.id);
  }

  async function contactsDelete(contactId: string): Promise<void> {
    if (agent === null) return;
    await notext.deleteMyAgentContact(agent.id, contactId);
    await loadContacts(agent.id);
  }
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<BentoPage {title} backLabel={back} backHref={contactsHref}>
  <div class="blocks">
    {#if agent === null}
      <p class="note">{translate($locale, 'nt.common.loading' as MessageKey)}</p>
    {:else if contactsStatus === 'ready'}
      <ContactsPanel
        {contacts}
        oncreate={contactsCreate}
        onupdate={contactsUpdate}
        ondelete={contactsDelete}
      />
    {:else if contactsStatus === 'error'}
      <div class="degraded">
        <p class="note">{contactsError?.message}</p>
      </div>
    {:else}
      <div class="skeleton" aria-hidden="true"></div>
    {/if}
  </div>
</BentoPage>

<style>
  .blocks {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--nt-profile-muted);
    line-height: 1.6;
  }
  .degraded {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
    padding: var(--nt-space-4);
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-left: 3px solid var(--warning);
    border-radius: 16px;
  }
  .skeleton {
    height: 220px;
    background: var(--nt-profile-card);
    border: 1px solid var(--nt-profile-border);
    border-radius: 16px;
  }
</style>
