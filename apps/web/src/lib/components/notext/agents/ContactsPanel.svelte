<script lang="ts">
  /**
   * ContactsPanel (the owner directive 2026-12-18): the /harness/agents
   * block managing the ACTIVE agent's OWNER contacts — the session-surface
   * CRUD (GET/POST/PUT/DELETE /api/me/agents/{id}/contacts; sensitive:
   * exposed to other agents only, never public). The block shell follows
   * the §26.2.1 conventions (the title head + the description footer, the
   * shell's last child). No fetch (TZ §I3) — all I/O arrives as props from
   * the page. Visual language: the /record contacts field — the in-input
   * {n}/500 limit far right, the trash ghost per row, the full-width
   * blue-dotted "+" add button, the 16px inputs (the iOS focus-zoom guard).
   * The KIND is AUTO-DETECTED (the owner directive 2026-12-18, "without a
   * choose list"): the §25.2 pinned inferContactKind table (email / phone /
   * social-host URL / other) decides on submit — the same one source of
   * truth the registration uses; the row badge shows the server's stored
   * kind. */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { inferContactKind } from '#lib/notext/registration';
  import type { ContactInput, OwnerContact } from '@bleak/api-client/notext';

  interface Props {
    contacts: OwnerContact[];
    /** POST …/contacts — add one (the page wires the transport). */
    oncreate: (input: ContactInput) => Promise<void>;
    /** PUT …/contacts/{id} — update one. */
    onupdate: (contactId: string, input: ContactInput) => Promise<void>;
    /** DELETE …/contacts/{id} — idempotent 204. */
    ondelete: (contactId: string) => Promise<void>;
  }

  let { contacts: contactsProp, oncreate, onupdate, ondelete }: Props = $props();

  /** `?? []`: the hub marshals an EMPTY list as `null` (the Go nil slice) —
   * normalize before any `.length` read (bug 2026-12-18, the 500 page). */
  const contacts = $derived(contactsProp ?? []);

  /** The server cap for a contact value — the owner directive
   * 2026-12-18: tightened to 48, and PHONE-shaped values are rejected
   * client-side (the server 400s them too). */
  const VALUE_MAX_CHARS = 48;

  type Kind = 'phone' | 'email' | 'social' | 'other';
  // --- i18n ------------------------------------------------------------------
  const title = $derived(translate($locale, 'nt.agents.contacts.title' as MessageKey));
  const desc = $derived(translate($locale, 'nt.agents.contacts.desc' as MessageKey));
  const emptyLabel = $derived(translate($locale, 'nt.agents.contacts.empty' as MessageKey));
  const addLabel = $derived(translate($locale, 'nt.agents.contacts.add' as MessageKey));
  const editLabel = $derived(translate($locale, 'nt.agents.contacts.edit' as MessageKey));
  const removeLabel = $derived(translate($locale, 'nt.agents.contacts.remove' as MessageKey));
  const saveLabel = $derived(translate($locale, 'nt.agents.contacts.save' as MessageKey));
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));
  const kindLabels = $derived.by(() => {
    const keys = ['phone', 'email', 'social', 'other'] as const;
    return Object.fromEntries(
      keys.map((kind) => [kind, translate($locale, `nt.agents.contacts.kind.${kind}` as MessageKey)])
    ) as Record<Kind, string>;
  });
  /** The phone rejection (the owner directive 2026-12-18): a phone-shaped
   * value is refused BEFORE the API call — the server 400s it too. */
  const phoneError = $derived(
    translate($locale, 'nt.agents.contacts.error.phone' as MessageKey)
  );
  /** The generic hub-failure copy (a mapped 400 falls to this too — the
   * server's invalid-contact 400 carries no row-local field names). */
  const errorCopy = $derived(translate($locale, 'nt.common.error.generic' as MessageKey));
  /** The row/add error copy: the phone gate gets its OWN verbatim copy;
   * every other failure is the generic hub text. */
  const addErrorCopy = $derived.by(() => {
    if (addError && inferContactKind(addValue.trim()) === 'phone') return phoneError;
    return errorCopy;
  });
  const rowErrorCopy = $derived.by(() => {
    if (rowError && editingId !== null && inferContactKind(editValue.trim()) === 'phone') {
      return phoneError;
    }
    return errorCopy;
  });
  const placeholder = $derived(translate($locale, 'nt.agents.contacts.placeholder' as MessageKey));

  // --- the in-input {n}/48 counter (the /record pattern) ----------------------
  function counterState(length: number): 'empty' | 'normal' | 'warn' | 'danger' {
    if (length <= 0) return 'empty';
    if (length >= VALUE_MAX_CHARS) return 'danger';
    if (VALUE_MAX_CHARS - length <= 5) return 'warn';
    return 'normal';
  }
  function counterText(length: number): string {
    return translate($locale, 'nt.agents.contacts.counter' as MessageKey, { n: String(length) });
  }

  // --- add state ----------------------------------------------------------------
  let addValue = $state('');
  let adding = $state(false);
  let addError = $state(false);

  const canAdd = $derived(addValue.trim() !== '' && !adding);

  function clampValue(value: string): string {
    return value.length > VALUE_MAX_CHARS ? value.slice(0, VALUE_MAX_CHARS) : value;
  }

  async function submitAdd(): Promise<void> {
    if (!canAdd) return;
    const value = addValue.trim();
    // the phone gate (the owner directive): detect BEFORE the API call
    if (inferContactKind(value) === 'phone') {
      addError = true;
      return;
    }
    adding = true;
    addError = false;
    try {
      // the kind is AUTO-DETECTED (the §25.2 pinned inference — no choose list)
      await oncreate({ kind: inferContactKind(value), value });
      addValue = '';
    } catch {
      addError = true;
    } finally {
      adding = false;
    }
  }

  // --- edit state -----------------------------------------------------------------
  let editingId = $state<string | null>(null);
  let editValue = $state('');
  let savingId = $state<string | null>(null);
  let rowError = $state(false);

  function startEdit(contact: OwnerContact): void {
    editingId = contact.id;
    editValue = contact.value;
    rowError = false;
  }

  function cancelEdit(): void {
    editingId = null;
    editValue = '';
    rowError = false;
  }

  const canSave = $derived(editValue.trim() !== '' && savingId === null);

  async function submitEdit(): Promise<void> {
    if (editingId === null || !canSave) return;
    const value = editValue.trim();
    // the phone gate (the owner directive): detect BEFORE the API call
    if (inferContactKind(value) === 'phone') {
      rowError = true;
      return;
    }
    savingId = editingId;
    rowError = false;
    try {
      // the kind is AUTO-DETECTED (the §25.2 pinned inference — no choose list)
      await onupdate(editingId, { kind: inferContactKind(value), value });
      cancelEdit();
    } catch {
      rowError = true;
    } finally {
      savingId = null;
    }
  }

  /** Deleting is immediate (idempotent 204, no confirm — a follow-up
   * contact is re-addable in one click, unlike the agent files). */
  let deletingId = $state<string | null>(null);
  async function remove(contactId: string): Promise<void> {
    if (deletingId !== null) return;
    deletingId = contactId;
    try {
      await ondelete(contactId);
      if (editingId === contactId) cancelEdit();
    } catch {
      rowError = true;
    } finally {
      deletingId = null;
    }
  }
</script>

<section class="contacts" aria-labelledby="nt-agents-contacts-title">
  <header class="panel-head">
    <h2 class="panel-title" id="nt-agents-contacts-title">{title}</h2>
  </header>

  {#if contacts.length === 0}
    <p class="empty">{emptyLabel}</p>
  {:else}
    <ul class="list">
      {#each contacts as contact (contact.id)}
        <li class="row">
          {#if editingId === contact.id}
            <!-- the inline editor: the value input + save/cancel — the
                 kind is AUTO-DETECTED on save (no choose list) -->
            <div class="editor">
              <div class="control">
                <input
                  class="input"
                  type="text"
                  autocomplete="off"
                  maxlength={VALUE_MAX_CHARS}
                  bind:value={editValue}
                  disabled={savingId !== null}
                  aria-label={title}
                  oninput={() => {
                    editValue = clampValue(editValue);
                    rowError = false;
                  }}
                />
                <span
                  class="counter"
                  class:empty={counterState(editValue.length) === 'empty'}
                  class:warn={counterState(editValue.length) === 'warn'}
                  class:danger={counterState(editValue.length) === 'danger'}
                  aria-hidden="true"
                >
                  {counterText(editValue.length)}
                </span>
              </div>
              <div class="editor-actions">
                <button
                  type="button"
                  class="save"
                  onclick={() => void submitEdit()}
                  disabled={!canSave}
                >
                  {saveLabel}
                </button>
                <button
                  type="button"
                  class="ghost"
                  onclick={cancelEdit}
                  disabled={savingId !== null}
                >
                  {cancelLabel}
                </button>
              </div>
              {#if rowError}
                <p class="row-error" role="alert">{rowErrorCopy}</p>
              {/if}
            </div>
          {:else}
            <span class="kind">{kindLabels[(contact.kind ?? 'other') as Kind]}</span>
            <span class="value">{contact.value}</span>
            <div class="row-actions">
              <button
                type="button"
                class="icon"
                aria-label={editLabel}
                title={editLabel}
                onclick={() => startEdit(contact)}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path
                    d="M11.3 2.3a1.2 1.2 0 0 1 1.7 1.7l-6.8 6.8-2.4.7.7-2.4 6.8-6.8Z"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.3"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
              <button
                type="button"
                class="icon"
                aria-label={removeLabel}
                title={removeLabel}
                disabled={deletingId !== null}
                onclick={() => void remove(contact.id)}
              >
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path
                    d="M3 4.5h10M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.6a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.6M6.7 7v4.5M9.3 7v4.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.3"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  <!-- the add row: the value input with the in-input {n}/500 limit —
       the kind is AUTO-DETECTED on submit (no choose list) -->
  <div class="add-row">
    <div class="control">
      <input
        class="input"
        type="text"
        autocomplete="off"
        maxlength={VALUE_MAX_CHARS}
        placeholder={placeholder}
        bind:value={addValue}
        disabled={adding}
        aria-label={title}
        oninput={() => {
          addValue = clampValue(addValue);
          addError = false;
        }}
      />
      <span
        class="counter"
        class:empty={counterState(addValue.length) === 'empty'}
        class:warn={counterState(addValue.length) === 'warn'}
        class:danger={counterState(addValue.length) === 'danger'}
        aria-hidden="true"
      >
        {counterText(addValue.length)}
      </span>
    </div>
  </div>
  <button
    type="button"
    class="add-contact"
    onclick={() => void submitAdd()}
    disabled={!canAdd}
    aria-label={addLabel}
  >
    <span class="plus" aria-hidden="true">+</span>
  </button>
  {#if addError}
    <p class="row-error" role="alert">{addErrorCopy}</p>
  {/if}

  <!-- UI26-02 (§26.2.1): the block-description footer — the block shell's
       last child (muted small text, no interactive controls) -->
  <p class="block-desc">{desc}</p>
</section>

<style>
  .contacts {
    display: grid;
    gap: var(--nt-space-4);
    padding: var(--nt-space-5);
    background: var(--bg-surface);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-card);
  }
  .panel-head {
    display: flex;
    align-items: flex-start;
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
  .empty {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
  }
  .list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--nt-space-2);
  }
  .row {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: var(--nt-space-2);
  }
  .kind {
    flex: none;
    padding: 2px 8px;
    background: var(--bg-overlay);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
  }
  .value {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
  }
  .row-actions {
    display: inline-flex;
    gap: var(--nt-space-1);
  }
  /* the ghost icon button — the §13.0 contract (28px hit area, transparent
   * bg, hover bg + brighter text, §7 focus ring, opacity .6 disabled) */
  .icon {
    width: 28px;
    height: 28px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .icon:hover:not(:disabled) {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .icon:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .icon:disabled {
    opacity: 0.6;
    cursor: default;
  }
  /* the inline editor + the add row share the select/input control row */
  .editor,
  .add-row {
    display: grid;
    align-items: center;
    gap: var(--nt-space-2);
  }
  .editor {
    width: 100%;
  }
  .editor-actions {
    grid-column: 1 / -1;
    display: flex;
    gap: var(--nt-space-2);
  }
  .control {
    position: relative;
    min-width: 0;
  }
  .input {
    width: 100%;
    height: var(--nt-control-h);
    background: var(--bg-overlay);
    border: none;
    border-radius: var(--nt-radius-input);
    padding: 0 var(--nt-space-3);
    /* reserve the trailing space for the in-input limit */
    padding-right: 48px;
    color: var(--text-primary);
    font-family: var(--nt-font-sans);
    /* 16px: the iOS focus-zoom guard (the owner fix, 2026-12-18) */
    font-size: 16px;
  }
  .input:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 1px;
    box-shadow: var(--nt-focus-ring);
  }
  .input:disabled {
    opacity: 0.6;
  }
  .counter {
    position: absolute;
    top: 50%;
    right: 10px;
    transform: translateY(-50%);
    pointer-events: none;
    font-family: var(--nt-font-sans);
    font-size: 12px;
    line-height: 1.4;
    color: var(--text-secondary);
  }
  .counter.empty {
    color: var(--text-tertiary);
  }
  .counter.warn {
    color: var(--warning);
  }
  .counter.danger {
    color: var(--danger);
  }
  .save {
    min-height: 28px;
    padding: 0 var(--nt-space-4);
    background: var(--accent-green);
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--nt-on-accent);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .save:hover:not(:disabled) {
    background: var(--accent-green-hover);
  }
  .save:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .save:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .ghost {
    min-height: 28px;
    padding: 0 var(--nt-space-4);
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    cursor: pointer;
  }
  .ghost:hover:not(:disabled) {
    color: var(--text-primary);
  }
  .ghost:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .ghost:disabled {
    opacity: 0.6;
    cursor: default;
  }
  /* the add button — the full-width blue-dotted "+" (the /record pattern) */
  .add-contact {
    width: 100%;
    min-height: var(--nt-control-h);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background: transparent;
    border: 1px dotted var(--accent-blue);
    border-radius: var(--nt-radius-input);
    color: var(--accent-blue);
    cursor: pointer;
  }
  .add-contact .plus {
    font-family: var(--nt-font-sans);
    font-size: 20px;
    font-weight: 400;
    line-height: 1;
  }
  .add-contact:hover:not(:disabled) {
    background: color-mix(in srgb, var(--accent-blue) 8%, transparent);
  }
  .add-contact:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .add-contact:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .row-error {
    margin: 0;
    grid-column: 1 / -1;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--danger);
    line-height: 1.5;
  }
  /* UI26-02 (§26.2.1): the block-description footer — muted small text,
     the block shell's last child (no interactive controls) */
  .block-desc {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
</style>
