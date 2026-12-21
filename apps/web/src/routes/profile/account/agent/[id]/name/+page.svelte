<script lang="ts">
  /**
   * /profile/account/agent/[id]/name (owner directive 2026-12-21): the
   * Edit-agent-name sub-view. The <id> parameter IS the selected agent
   * (the header switcher of /profile/agent syncs it); an unknown id
   * redirects back to /profile/agent. The rename runs PUT
   * /api/agents/{id} {name} with the agent token (the custody module),
   * then refreshes the session so the selector label follows. Back
   * navigation to /profile/agent?agent=<id>.
   */
  import { onMount } from 'svelte';
  import { goto, replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { session, refreshSession } from '#lib/notext/session';
  import { getAgentToken } from '#lib/notext/agentTokens';
  import { notext } from '#lib/notext/api';
  import { humanMessage } from '#lib/notext/agentSurface';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';

  const agentHref = resolve('/profile/agent');

  const title = $derived(translate($locale, 'nt.profile.row.agent.name' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const nameLabel = $derived(translate($locale, 'nt.register.name.label' as MessageKey));
  const saveLabel = $derived(translate($locale, 'nt.agents.contacts.save' as MessageKey));
  const savedLabel = $derived(translate($locale, 'nt.profile.name.saved' as MessageKey));
  const badLabel = $derived(translate($locale, 'nt.profile.name.bad' as MessageKey));

  // --- the agent resolution (the <id> param) ------------------------------
  const routeId = $derived(page.params.id ?? '');
  const agent = $derived(
    ($session?.agents ?? []).find((owned) => owned.id === routeId) ?? null
  );
  const nameHref = $derived(`${agentHref}?agent=${encodeURIComponent(routeId)}`);

  // an unknown id → back to the agent hub (replaceState — no history spam)
  onMount(() => {
    if (agent === null) void goto(agentHref, { replaceState: true });
  });

  // --- the rename form -----------------------------------------------------
  let name = $state('');
  let seededFrom = $state<string | null>(null);
  let saving = $state(false);
  let saved = $state(false);
  let error = $state<string | null>(null);

  /** Seed the field from the route agent exactly once per agent. */
  $effect(() => {
    const current = agent;
    if (current === null) return;
    if (seededFrom !== current.id) {
      seededFrom = current.id;
      name = current.name ?? current.slug;
      saved = false;
      error = null;
    }
  });

  const valid = $derived(name.trim().length > 0 && name.trim().length <= 48);

  async function save(): Promise<void> {
    if (agent === null || !valid || saving) return;
    saving = true;
    saved = false;
    error = null;
    const agentToken = getAgentToken(agent.id);
    try {
      if (agentToken === null) throw new Error('no-token');
      await notext.updateAgent(agent.id, { name: name.trim() }, agentToken);
      await refreshSession(); // the selector label follows
      saved = true;
      // the <id> stays the agent id — keep the URL in sync (built from
      // the resolve()-ed route)
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      void replaceState(`${agentHref}?agent=${encodeURIComponent(agent.id)}`, {});
    } catch (e) {
      error = humanMessage(e);
      if (error === '' ) error = badLabel;
    } finally {
      saving = false;
    }
  }
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={nameHref} />
    <h1 class="title">{title}</h1>
  </div>
  {#if agent !== null}
    <form
      class="card"
      onsubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label class="field-label" for="nt-profile-agent-name">{nameLabel}</label>
      <input
        id="nt-profile-agent-name"
        class="field"
        type="text"
        bind:value={name}
        maxlength={48}
        autocomplete="off"
      />
      {#if saved}
        <p class="ok" role="status">{savedLabel}</p>
      {:else if error !== null}
        <p class="fail" role="alert">{error}</p>
      {/if}
      <div class="actions">
        <button class="save" type="submit" disabled={!valid || saving}>
          {saveLabel}
        </button>
      </div>
    </form>
  {/if}
</section>

<style>
  .page {
    padding: var(--nt-space-4);
  }
  .page-title {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    margin: 0 0 var(--nt-space-6);
  }
  .title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  .card {
    display: grid;
    gap: var(--nt-space-3);
    justify-items: start;
    width: 100%;
    max-width: var(--nt-page-content-max);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .field-label {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .field {
    width: 100%;
    box-sizing: border-box;
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-3);
    background: var(--bg-canvas);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
  }
  .field:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .actions {
    display: flex;
    gap: var(--nt-space-3);
  }
  .save {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--accent-blue);
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--nt-on-accent);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .save:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .save:not(:disabled):hover {
    filter: brightness(1.08);
  }
  .save:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .ok {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--ok, var(--text-secondary));
  }
  .fail {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
