<script lang="ts">
  /**
   * IdentityCard (DESIGN §4.5 §2): gradient avatar (48px) + name (20px) +
   * the inline edit (pencil ghost → name/description form → PUT via the
   * page's onSave). Meta rows: slug (monospace chip + copy), status badge
   * (green Active / warning Suspended), created date. The
   * prominent domain block ({slug}.notext.me, 18px monospace + copy) with
   * its caption; the links row: Agent Card (external) + "View JSON" (the
   * card fetched through the page's loadCard → kit JsonModal, focus-trapped
   * per §2.9). No fetch, no storage (TZ §I3) — all I/O arrives as props.
   *
   * Pass 8 (DESIGN §22.1 + §22.5.2): the caption reads "The public address
   * of your agent" and the mono address text is a real LINK — it opens the
   * agent's subdomain AT ITS ROOT (the explicit trailing `/` is part of the
   * pinned composition, §21.1.2), target=_blank rel=external (a backend-
   * served URL, exempt from the route-resolve rule — the §18.5a pattern),
   * title = the full URL, aria-label = nt.agents.domain.open. The link
   * composes through `agentAddressUrl(slug, mode)` in lib/config.ts.
   * Pass 10 (DESIGN §23.2, owner §24.2): the resolver is RE-POINTED at the
   * three-mode matrix (DEV/LOCAL → http://localhost:8080/a2a/<slug>,
   * STAGE/DEVELOP → http://0.0.0.0:8080/a2a/<slug>, PROD → the https root)
   * and the "Agent Card" link is NEWLY mode-composed through
   * `agentCardUrl(slug, mode)` (the §18.5a external-link pattern) — the
   * card link follows the same matrix. The display keeps the canonical
   * `{slug}.notext.me` text composed from the shared
   * A2A_BASE_DOMAIN literal (§18.5a one-literal rule — no inline
   * notext.me here).
   * §8.7 sweep: the post-JsonModal-refactor dead scope styles (.scrim/
   * .dialog/.card-note/.json/.dialog-actions/.dialog-close) are removed —
   * the modal renders through kit/JsonModal.svelte now. The copy buttons
   * are the kit IconCopyButton (DESIGN §18.1 sweep — icon→green-check,
   * role="status" announcement).
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { A2A_BASE_DOMAIN, agentAddressUrl, agentCardUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import type { AgentCard, NotextAgent } from '@bleak/api-client/notext';
  import IconCopyButton from '#lib/components/notext/kit/IconCopyButton.svelte';
  import StatusChip from '#lib/components/notext/kit/StatusChip.svelte';
  import ErrorCard from '#lib/components/notext/kit/ErrorCard.svelte';
  import JsonModal from '#lib/components/notext/kit/JsonModal.svelte';

  interface Props {
    agent: NotextAgent;
    /** PUT /api/agents/{id} (the page wires the token + degradation). */
    onSave: (patch: { name?: string; description?: string }) => Promise<void>;
    /** GET /a2a/{slug}/.well-known/agent-card.json (public; page-wired). */
    loadCard: () => Promise<AgentCard>;
    copyLabel: string;
    copiedLabel: string;
  }

  let { agent, onSave, loadCard, copyLabel, copiedLabel }: Props = $props();

  // --- i18n ---------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.agents.identity.title' as MessageKey));
  const editLabel = $derived(translate($locale, 'nt.agents.identity.edit' as MessageKey));
  const nameLabel = $derived(translate($locale, 'nt.agents.identity.name' as MessageKey));
  const descriptionLabel = $derived(
    translate($locale, 'nt.agents.identity.description' as MessageKey)
  );
  const saveLabel = $derived(translate($locale, 'nt.agents.identity.save' as MessageKey));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));
  const slugLabel = $derived(translate($locale, 'nt.agents.identity.slug' as MessageKey));
  const createdLabel = $derived(translate($locale, 'nt.agents.identity.created' as MessageKey));
  const domainCaption = $derived(translate($locale, 'nt.agents.domain.caption' as MessageKey));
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
  // Pass 10 (§23.2): the address link composes through `agentAddressUrl`
  // (the same source as the header link) — in LOCAL/DEVELOP its href
  // resolves to the hub form (localhost:8080 / 0.0.0.0:8080); in PROD it
  // stays the production subdomain AT ITS ROOT (the explicit trailing `/`
  // is part of the pinned composition, §21.1.2). The copy button copies
  // the same composed URL; the display keeps the canonical
  // `{slug}.notext.me` text (§22.1.2 — only the href is mode-resolved).
  const domain = $derived(`${agent.slug}.${A2A_BASE_DOMAIN}`);
  const domainUrl = $derived(agentAddressUrl(agent.slug, MODE));
  const displayName = $derived(
    agent.name !== undefined && agent.name !== '' ? agent.name : agent.slug
  );
  const status = $derived(agent.status === 'suspended' ? 'suspended' : 'active');
  const statusText = $derived(status === 'active' ? statusActive : statusSuspended);
  // Pass 10 (§23.2): the "Agent Card" link is NEWLY mode-composed through
  // `agentCardUrl(slug, MODE)` — the same three-mode matrix as the
  // address (LOCAL/DEVELOP → the hub directly on 8080; PROD → the
  // subdomain's card at the pinned `.well-known/agent-card.json` path,
  // https pinned). The JSON view's DATA path (loadCard → JsonModal) is
  // unchanged — it stays the same-origin client fetch, §23.2.5.
  const cardUrl = $derived(agentCardUrl(agent.slug, MODE));

  // --- the inline edit -------------------------------------------------------
  let editing = $state(false);
  let editName = $state('');
  let editDescription = $state('');
  let saving = $state(false);
  let saveError: { message: string; code: string } | null = $state(null);

  function openEdit(): void {
    editName = agent.name ?? '';
    editDescription = agent.description ?? '';
    saveError = null;
    editing = true;
  }

  async function submitEdit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (saving) return;
    saving = true;
    saveError = null;
    try {
      await onSave({
        name: editName,
        description: editDescription
      });
      editing = false;
    } catch (error) {
      saveError = saveCopyFrom(error);
    }
    saving = false;
  }

  /** The mapped inline copy for a failed PUT (TZ §I5): known codes reuse
   * the nt.errors.* table; everything else → the server's human message
   * verbatim + the code in tertiary. */
  function saveCopyFrom(error: unknown): { message: string; code: string } {
    const code = apiCode(error);
    if (code === 'not_found') {
      return { message: translate($locale, 'nt.errors.not_found' as MessageKey), code };
    }
    const message =
      error instanceof Error && !(error instanceof TypeError)
        ? stripTransportPrefix(error.message)
        : translate($locale, 'nt.common.error.generic' as MessageKey);
    return { message, code: code ?? '' };
  }

  function apiCode(error: unknown): string | null {
    if (
      error instanceof Error &&
      error.name === 'NotextApiError' &&
      typeof (error as unknown as { code?: unknown }).code === 'string'
    ) {
      return (error as unknown as { code: string }).code;
    }
    return null;
  }

  /** NotextApiError composes `notext-node <status> (<code>) on <endpoint>:
   * <message>` — strip the transport prefix (same as registration.ts). */
  function stripTransportPrefix(message: string): string {
    const match = /^notext-node \d+ \(([^)]*)\) on [^:]+: (.*)$/s.exec(message);
    return match !== null ? match[2] ?? message : message;
  }

  // --- the Agent Card + View JSON (the kit's focus-trapped JsonModal) -----------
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
  <h2 class="panel-title" id="nt-agents-identity-title">{title}</h2>

  <div class="head">
    <span class="avatar" aria-hidden="true">{displayName.charAt(0).toUpperCase()}</span>
    <div class="head-text">
      <h3 class="name">{displayName}</h3>
      {#if !editing}
        <button type="button" class="edit" onclick={openEdit}>{editLabel}</button>
      {/if}
    </div>
  </div>

  {#if editing}
    <form class="edit-form" onsubmit={submitEdit}>
      <div class="field">
        <label class="field-label" for="nt-agents-name">{nameLabel}</label>
        <input
          id="nt-agents-name"
          class="input"
          type="text"
          bind:value={editName}
          disabled={saving}
        />
      </div>
      <div class="field">
        <label class="field-label" for="nt-agents-description">{descriptionLabel}</label>
        <textarea
          id="nt-agents-description"
          class="input area"
          rows="3"
          bind:value={editDescription}
          disabled={saving}
        ></textarea>
      </div>
      {#if saveError !== null}
        <ErrorCard message={saveError.message} code={saveError.code} />
      {/if}
      <div class="edit-actions">
        <button type="submit" class="save" disabled={saving}>{saveLabel}</button>
        <button type="button" class="cancel" onclick={() => (editing = false)} disabled={saving}>
          {cancelLabel}
        </button>
      </div>
    </form>
  {/if}

  <dl class="meta">
    <div class="meta-row">
      <dt>{slugLabel}</dt>
      <dd>
        <span class="mono chip-slug">{agent.slug}</span>
        <IconCopyButton value={agent.slug} label={copyLabel} copiedLabel={copiedLabel} />
      </dd>
    </div>
    <div class="meta-row">
      <dt>{statusLabel}</dt>
      <dd><StatusChip status={status} label={statusText} /></dd>
    </div>
    <div class="meta-row">
      <dt>{createdLabel}</dt>
      <dd>{dateLabel(agent.created_at)}</dd>
    </div>
  </dl>

  <div class="domain">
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
    <p class="domain-caption">{domainCaption}</p>
  </div>

  <div class="links">
    <!-- backend URL (the hub / the subdomain serves it), not a client
         route — rel=external exempts it from the route-resolve rule.
         §23.2: mode-composed via agentCardUrl; the §18.5a external-link
         pattern (target=_blank rel=external, title = the full URL). -->
    <a class="link" href={cardUrl} target="_blank" rel="external" title={cardUrl}>{cardLabel}</a>
    <button type="button" class="view-json" onclick={() => void openJson()}>{viewJsonLabel}</button>
  </div>

  {#if cardError}
    <ErrorCard message={cardErrorLabel} />
  {/if}
</section>

<!-- "View JSON" — the kit's focus-trapped modal (Esc + focus return, §2.9) -->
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
  .panel-title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 16px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .head {
    display: flex;
    align-items: center;
    gap: var(--nt-space-4);
  }
  .avatar {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    font-weight: 600;
    color: var(--nt-on-accent);
    background: linear-gradient(135deg, var(--accent-purple), var(--accent-blue));
  }
  .head-text {
    display: flex;
    align-items: baseline;
    gap: var(--nt-space-3);
    flex-wrap: wrap;
  }
  .name {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  .edit {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-3);
    background: transparent;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .edit:hover {
    color: var(--text-primary);
  }
  .edit:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .edit-form {
    display: grid;
    gap: var(--nt-space-3);
  }
  .field {
    display: grid;
    gap: var(--nt-space-1);
  }
  .field-label {
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    color: var(--text-primary);
  }
  .input {
    height: var(--nt-control-h);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    font-size: 14px;
  }
  .area {
    height: auto;
    padding: var(--nt-space-2) var(--nt-space-3);
    line-height: 1.5;
    resize: vertical;
  }
  .input:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .input:disabled {
    opacity: 0.6;
  }
  .edit-actions {
    display: flex;
    gap: var(--nt-space-3);
  }
  .save {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }
  .save:hover:not(:disabled) {
    filter: brightness(1.1);
  }
  .cancel {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-5);
    background: transparent;
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    cursor: pointer;
  }
  .cancel:hover:not(:disabled) {
    color: var(--text-primary);
  }
  .save:focus-visible,
  .cancel:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .meta {
    margin: 0;
    display: grid;
    gap: var(--nt-space-2);
  }
  .meta-row {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
  }
  .meta-row dt {
    min-width: 120px;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .meta-row dd {
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
  }
  .mono {
    font-family: var(--nt-font-mono);
  }
  .chip-slug {
    padding: var(--nt-space-1) var(--nt-space-2);
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
    font-size: 13px;
    color: var(--text-primary);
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
    font-size: 18px;
    color: var(--text-primary);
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
  .domain-caption {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.5;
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
  .view-json {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    background: var(--accent-blue);
    color: var(--nt-on-accent);
    border: none;
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .view-json:hover {
    filter: brightness(1.1);
  }
  .view-json:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  @media (max-width: 600px) {
    .head {
      flex-direction: column;
      align-items: flex-start;
    }
    .meta-row dt {
      min-width: 90px;
    }
  }
</style>
